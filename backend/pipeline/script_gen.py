import json
import httpx
from typing import Dict, Any
from ..key_manager.pool import key_pool_manager

async def generate_script(topic: str, system_prompt: str, scene_count: int, target_duration: int) -> Dict[str, Any]:
    # 1. Get best API key for gemini-2.0-flash
    model_name = "gemini-2.0-flash"
    key_info = await key_pool_manager.get_best_key(model_name)
    api_key = key_info["api_key"]
    key_id = key_info["id"]

    # 2. Formulate prompt
    full_prompt = f"""
    {system_prompt}
    
    Topic: {topic}
    Target Scene Count: {scene_count}
    Target Duration: {target_duration} seconds
    
    Respond STRICTLY in JSON format following this schema structurally:
    {{
        "meta": {{ "title": "", "description": "", "thumbnail_prompt": "", "tags": [] }},
        "scenes": [
            {{
                "tts": {{ "text": "", "voice": "", "style": "" }},
                "visuals": {{ "image_prompt": "", "visual_effect": "", "transition": "" }},
                "audio": {{ "sound_effect": "", "bg_music": "" }},
                "duration_estimate": 0
            }}
        ]
    }}
    Do NOT wrap the JSON in Markdown code blocks like ```json. Return JUST the raw JSON string.
    """

    # 3. Call Google API
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [{"text": full_prompt}]
            }
        ],
        "generationConfig": {
            "temperature": 0.7,
            "responseMimeType": "application/json"
        }
    }
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(url, json=payload)
        response.raise_for_status()
        
        # 4. Report usage to quota tracked
        await key_pool_manager.report_usage(key_id, model_name)
        
        data = response.json()
        if "candidates" in data and len(data["candidates"]) > 0:
            text_response = data["candidates"][0]["content"]["parts"][0]["text"]
            try:
                script_json = json.loads(text_response)
                return script_json
            except json.JSONDecodeError:
                raise ValueError("Output from Gemini was not valid JSON.")
        else:
            raise RuntimeError("Unexpected response structure from Gemini API.")
