"""
========================================
 TOOL 1: Script Generation Test
 Tests Gemini 2.0 Flash for JSON script generation
========================================
Usage: python tools/test_script_gen.py
 - Reads your API key from DB (or paste directly below)
 - Sends a prompt to Gemini 2.0 Flash
 - Saves output JSON to tools/output/script_output.json
"""

import httpx
import json
import os
import sys
import sqlite3

# ===== CONFIGURATION =====
# Option 1: Paste your key directly here for quick testing
API_KEY = ""  # <-- Paste your Google AI Studio key here, OR leave blank to read from DB

# Option 2: Auto-read from your studio.db
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "studio.db")

TOPIC = "A terrifying ghost encounter at an abandoned hospital at 3AM in India"
SCENE_COUNT = 5
TARGET_DURATION = 60  # seconds

SYSTEM_PROMPT = """You are a YouTube Shorts horror scriptwriter. 
Create cinematic, suspenseful horror content with:
- Short, punchy narration lines that build tension
- Detailed visual prompts for dark, moody AI-generated images
- Appropriate sound effects and background music tags
- Each scene should be 8-15 seconds"""

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "output")
# ==========================


def get_api_key():
    """Get API key from config or DB"""
    if API_KEY:
        return API_KEY
    
    if os.path.exists(DB_PATH):
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.execute("SELECT api_key FROM api_keys WHERE enabled = 1 LIMIT 1")
            row = cursor.fetchone()
            conn.close()
            if row:
                print(f"[OK] Found API key from database")
                return row[0]
        except Exception as e:
            print(f"[WARN] Could not read DB: {e}")
    
    print("[ERROR] No API key found!")
    print("  Either paste your key in API_KEY variable at top of this file,")
    print("  or add a key via the Key Manager in the app.")
    sys.exit(1)


def build_prompt():
    return f"""
{SYSTEM_PROMPT}

Topic: {TOPIC}
Target Scene Count: {SCENE_COUNT}
Target Duration: {TARGET_DURATION} seconds

Respond STRICTLY in JSON format following this schema:
{{
    "meta": {{ "title": "", "description": "", "thumbnail_prompt": "", "tags": [] }},
    "scenes": [
        {{
            "tts": {{ "text": "", "voice": "en-US-Journey-F", "style": "" }},
            "visuals": {{ "image_prompt": "", "visual_effect": "", "transition": "" }},
            "audio": {{ "sound_effect": "", "bg_music": "" }},
            "duration_estimate": 0
        }}
    ]
}}
Do NOT wrap the JSON in Markdown code blocks like ```json. Return JUST the raw JSON string.
"""


def main():
    api_key = get_api_key()
    print(f"\n{'='*50}")
    print(f"  SCRIPT GENERATION TEST")
    print(f"{'='*50}")
    print(f"  Model:    gemini-2.0-flash")
    print(f"  Topic:    {TOPIC[:50]}...")
    print(f"  Scenes:   {SCENE_COUNT}")
    print(f"  Duration: {TARGET_DURATION}s")
    print(f"{'='*50}\n")

    prompt = build_prompt()

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
    payload = {
        "contents": [
            {"parts": [{"text": prompt}]}
        ],
        "generationConfig": {
            "temperature": 0.7,
            "responseMimeType": "application/json"
        }
    }

    print("[...] Calling Gemini 2.0 Flash API...")
    
    try:
        response = httpx.post(url, json=payload, timeout=60.0)
        response.raise_for_status()
    except httpx.HTTPStatusError as e:
        print(f"\n[ERROR] API returned {e.response.status_code}")
        print(f"  Response: {e.response.text[:500]}")
        sys.exit(1)
    except httpx.ConnectError:
        print(f"\n[ERROR] Could not connect to Google API. Check your internet.")
        sys.exit(1)

    data = response.json()

    if "candidates" not in data or len(data["candidates"]) == 0:
        print(f"\n[ERROR] No candidates in response!")
        print(f"  Full response: {json.dumps(data, indent=2)[:500]}")
        sys.exit(1)

    text_response = data["candidates"][0]["content"]["parts"][0]["text"]

    try:
        script_json = json.loads(text_response)
    except json.JSONDecodeError:
        print(f"\n[ERROR] Gemini returned invalid JSON!")
        print(f"  Raw text: {text_response[:500]}")
        sys.exit(1)

    # Save output
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    output_path = os.path.join(OUTPUT_DIR, "script_output.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(script_json, f, indent=2, ensure_ascii=False)

    # Display results
    print(f"\n[SUCCESS] Script generated!")
    print(f"  Title: {script_json.get('meta', {}).get('title', 'N/A')}")
    print(f"  Scenes: {len(script_json.get('scenes', []))}")
    print(f"  Tags: {script_json.get('meta', {}).get('tags', [])}")
    print(f"\n  Saved to: {os.path.abspath(output_path)}")
    
    print(f"\n--- Scene Preview ---")
    for i, scene in enumerate(script_json.get("scenes", [])[:3]):
        tts = scene.get("tts", {})
        vis = scene.get("visuals", {})
        print(f"\n  Scene {i+1} ({scene.get('duration_estimate', '?')}s):")
        print(f"    Narration: {tts.get('text', 'N/A')[:80]}...")
        print(f"    Visual:    {vis.get('image_prompt', 'N/A')[:80]}...")
    
    if len(script_json.get("scenes", [])) > 3:
        print(f"\n  ... and {len(script_json['scenes']) - 3} more scenes")

    print(f"\n{'='*50}")
    print(f"  TEST PASSED ✓")
    print(f"{'='*50}")


if __name__ == "__main__":
    main()
