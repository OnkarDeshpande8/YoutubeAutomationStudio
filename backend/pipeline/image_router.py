from typing import List, Dict, Any
import aiosqlite
import os
import asyncio
from ..key_manager.pool import key_pool_manager
from ..db.database import DB_PATH
from ..config.settings import settings

# Track models that fail (e.g. 403/404 on free tier) so we don't keep burning quota on them
failed_models_cache = set()

async def generate_images_for_project(project_id: str, scenes: List[Dict[str, Any]], thumbnail_prompt: str):
    """
    Routes and generates all images for the project prioritizing quality and quota.
    """
    output_dir = os.path.join(settings.output_dir, project_id, "images")
    os.makedirs(output_dir, exist_ok=True)
    
    # 1. Thumbnail uses imagen-4.0-ultra-generate-001
    if thumbnail_prompt:
        thumb_path = os.path.join(output_dir, "thumbnail.png")
        await _generate_single_image(project_id, thumbnail_prompt, "imagen-4.0-ultra-generate-001", thumb_path)
        # Update db
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("UPDATE projects SET thumbnail_path = ? WHERE id = ?", (thumb_path, project_id))
            await db.commit()

    # 2. Scenes use imagen-4.0-generate-001
    for scene in scenes:
        prompt = scene.get("image_prompt")
        scene_id = scene.get("id")
        if prompt:
            scene_path = os.path.join(output_dir, f"scene_{scene_id}.png")
            # Retry mechanism fallback to fast
            try:
                 await _generate_single_image(project_id, prompt, "imagen-4.0-generate-001", scene_path)
            except Exception as e:
                 print(f"Fallback to fast for scene {scene_id} due to {e}")
                 await _generate_single_image(project_id, prompt, "imagen-4.0-fast-generate-001", scene_path)
                 
            async with aiosqlite.connect(DB_PATH) as db:
                await db.execute("UPDATE scenes SET image_path = ? WHERE id = ?", (scene_path, scene_id))
                await db.commit()


async def _generate_single_image(project_id: str, prompt: str, target_model: str, output_path: str):
    import base64
    import httpx
    from ..socket_manager import emit_log

    # 1. Skip if known fail
    if target_model in failed_models_cache:
        # We manually raise an exception to trigger the fallback logic in the caller loop
        raise RuntimeError(f"Model {target_model} is cached as failed.")

    # 2. Get Key
    try:
        key_info = await key_pool_manager.get_best_key(target_model)
    except Exception as e:
        failed_models_cache.add(target_model)
        raise e

    api_key = key_info["api_key"]
    key_id = key_info["id"]

    await emit_log(project_id, "DEBUG", f"Generating image with {target_model}...", detail=prompt, step="image_generation")

    # 3. Try Imagen Model
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:predict?key={api_key}"
    payload = {
        "instances": [{"prompt": prompt}],
        "parameters": {
            "sampleCount": 1,
            "aspectRatio": "9:16",
            "safetyFilterLevel": "BLOCK_MEDIUM_AND_ABOVE"
        }
    }

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(url, json=payload)
            if response.status_code == 200:
                data = response.json()
                if "predictions" in data and data["predictions"]:
                    pred = data["predictions"][0]
                    img_data = pred.get("bytesBase64Encoded") or pred.get("image", {}).get("bytesBase64Encoded")
                    if img_data:
                        with open(output_path, "wb") as f:
                            f.write(base64.b64decode(img_data))
                        await key_pool_manager.report_usage(key_id, target_model)
                        await emit_log(project_id, "SUCCESS", f"Created image: {os.path.basename(output_path)}", step="image_generation")
                        return
                    
            # API returned error or no data - mark model as failed
            if response.status_code in [403, 404, 400]:
                print(f"Marking {target_model} as failed due to status {response.status_code}")
                failed_models_cache.add(target_model)
            
            # If we reach here, Imagen failed. Fallback to Gemini 2.5 Flash Image.
            fb_msg = f"Imagen {target_model} failed (Status {response.status_code}). Trying Gemini 2.5 Flash fallback..."
            await emit_log(project_id, "WARN", fb_msg, step="image_generation")
            
            fallback_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key={api_key}"
            fallback_payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseModalities": ["IMAGE"]}
            }
            
            fb_resp = await client.post(fallback_url, json=fallback_payload)
            fb_resp.raise_for_status()
            fb_data = fb_resp.json()
            
            parts = fb_data["candidates"][0]["content"]["parts"]
            img_part = next((p["inlineData"] for p in parts if "inlineData" in p), None)
            if img_part:
                with open(output_path, "wb") as f:
                    f.write(base64.b64decode(img_part["data"]))
                await key_pool_manager.report_usage(key_id, target_model)
                await emit_log(project_id, "SUCCESS", f"Created image (fallback): {os.path.basename(output_path)}", step="image_generation")
            else:
                raise RuntimeError("No image data in fallback response")
                
    except Exception as e:
        await emit_log(project_id, "ERROR", f"Image generation failed: {str(e)}", step="image_generation")
        # Ensure we don't try this model again if it's a model-not-found error
        if "not found" in str(e).lower() or "404" in str(e):
            failed_models_cache.add(target_model)
        raise e



