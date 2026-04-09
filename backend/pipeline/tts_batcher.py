from typing import List, Dict, Any
import os
import aiosqlite
import httpx
import uuid
from ..key_manager.pool import key_pool_manager
from ..db.database import DB_PATH
from ..config.settings import settings

async def create_and_process_batches(project_id: str, scenes: List[Dict[str, Any]]):
    """
    Groups consecutive scenes with same voice and style into batches.
    Calls TTS api and splits the result.
    """
    batches = []
    current_batch = None

    for scene in scenes:
        voice = scene.get("tts_voice", "default-voice")
        style = scene.get("tts_style", "default-style")
        text = scene.get("tts_text", "")
        
        # We append a distinct silent pause mark (or just strong punctuation) so split_on_silence works reliably
        text_with_pause = text + " ... ... ... "

        if not current_batch:
            current_batch = {
                "voice": voice,
                "style": style,
                "scene_ids": [scene["id"]],
                "texts": [text_with_pause]
            }
        elif current_batch["voice"] == voice and current_batch["style"] == style:
            current_batch["scene_ids"].append(scene["id"])
            current_batch["texts"].append(text_with_pause)
        else:
            batches.append(current_batch)
            current_batch = {
                "voice": voice,
                "style": style,
                "scene_ids": [scene["id"]],
                "texts": [text_with_pause]
            }
    if current_batch:
        batches.append(current_batch)

    output_dir = os.path.join(settings.output_dir, project_id, "audio")
    os.makedirs(output_dir, exist_ok=True)

    # Process each batch
    for i, batch in enumerate(batches):
        batch_id = str(uuid.uuid4())
        joined_text = " ".join(batch["texts"])
        batch_label = f"Batch_{i}"
        
        model_name = "gemini-2.0-flash-tts"
        try:
            key_info = await key_pool_manager.get_best_key(model_name)
            api_key = key_info["api_key"]
            key_id = key_info["id"]
        except Exception as e:
            raise RuntimeError(f"Failed to get key for TTS: {str(e)}")

        # DB Record for batch
        async with aiosqlite.connect(DB_PATH) as db:
            import json
            await db.execute("""
                INSERT INTO tts_batches 
                (id, project_id, batch_label, voice, style, scene_ids, joined_text, status, api_key_id, model)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'calling', ?, ?)
            """, (batch_id, project_id, batch_label, batch["voice"], batch["style"], json.dumps(batch["scene_ids"]), joined_text, key_id, model_name))
            await db.commit()

        # Generate Audio
        output_path = os.path.join(output_dir, f"{batch_label}.mp3")
        from ..socket_manager import emit_log
        await emit_log(project_id, "DEBUG", f"Calling TTS for {batch_label} ({len(joined_text)} chars)", detail=joined_text[:100] + "...", step="tts_batching")
        
        try:
            await _call_tts_api(joined_text, batch["voice"], api_key, output_path)
            await emit_log(project_id, "SUCCESS", f"Generated audio: {batch_label}.mp3", step="tts_batching")
        except Exception as e:
            await emit_log(project_id, "ERROR", f"TTS failed for {batch_label}: {str(e)}", step="tts_batching")
            raise e
        
        # Report usage
        await key_pool_manager.report_usage(key_id, model_name)
        
        # Update batch completion
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("UPDATE tts_batches SET status='done', raw_audio_path=? WHERE id=?", (output_path, batch_id))
            await db.commit()

        # Call audio_splitter to slice the generated batch back to per-scene MP3s
        from .audio_splitter import split_batch
        await split_batch(output_path, batch["scene_ids"], project_id)


async def _call_tts_api(text: str, voice: str, api_key: str, output_path: str):
    import base64
    import wave

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    
    payload = {
        "contents": [
            {
                "parts": [{"text": text}]
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice if voice else "Kore"
                    }
                }
            }
        }
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(url, json=payload)
        response.raise_for_status()
        
        data = response.json()
        if "candidates" not in data or not data["candidates"]:
            raise RuntimeError("No candidates in TTS response")
            
        parts = data["candidates"][0]["content"]["parts"]
        audio_part = next((p["inlineData"] for p in parts if "inlineData" in p), None)
        
        if not audio_part:
            raise RuntimeError("No audio data found in response")
            
        audio_bytes = base64.b64decode(audio_part["data"])
        mime_type = audio_part.get("mimeType", "audio/L16;rate=24000")
        
        # Parse sample rate
        sample_rate = 24000
        if "rate=" in mime_type:
            try:
                sample_rate = int(mime_type.split("rate=")[1].split(";")[0])
            except: pass

        # Map to WAV if raw PCM
        if "L16" in mime_type or "pcm" in mime_type.lower():
            with wave.open(output_path, "wb") as wav_file:
                wav_file.setnchannels(1)
                wav_file.setsampwidth(2)
                wav_file.setframerate(sample_rate)
                wav_file.writeframes(audio_bytes)
        else:
            with open(output_path, "wb") as f:
                f.write(audio_bytes)

