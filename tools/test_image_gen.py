"""
========================================
 TOOL 3: Image Generation Test
 Tests Imagen 3 via Gemini API for image generation
========================================
Usage: python tools/test_image_gen.py
 - Reads your API key from DB (or paste directly below)
 - Sends a prompt to Imagen via Gemini API
 - Saves output images to tools/output/
"""

import httpx
import json
import os
import sys
import sqlite3
import base64

# ===== CONFIGURATION =====
API_KEY = ""  # <-- Paste your Google AI Studio key here, OR leave blank to read from DB

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "studio.db")

# Test prompts
TEST_PROMPTS = [
    {
        "name": "scene_test",
        "prompt": "Hyper-realistic dark abandoned hospital corridor at 3AM, flickering lights, wet floor reflections, horror atmosphere, cinematic lighting, 4K quality",
        "model": "imagen-4.0-generate-001"
    },
    # Uncomment below to also test thumbnail generation:
    # {
    #     "name": "thumbnail_test", 
    #     "prompt": "YouTube thumbnail style: terrified face looking at camera, dark hospital background, red glowing text overlay space, dramatic lighting, horror genre",
    #     "model": "imagen-4.0-ultra-generate-001"
    # },
]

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


def generate_image(api_key: str, prompt: str, model: str) -> bytes:
    """
    Generate image using Gemini API with Imagen.
    Uses the generateContent endpoint with image generation config.
    """
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:predict?key={api_key}"
    
    payload = {
        "instances": [
            {"prompt": prompt}
        ],
        "parameters": {
            "sampleCount": 1,
            "aspectRatio": "9:16",  # Portrait for YouTube Shorts
            "safetyFilterLevel": "BLOCK_MEDIUM_AND_ABOVE"
        }
    }

    print(f"  [API] POST to {model}...")
    
    try:
        response = httpx.post(url, json=payload, timeout=120.0)
        response.raise_for_status()
    except httpx.HTTPStatusError as e:
        print(f"\n  [ERROR] API returned {e.response.status_code}")
        error_text = e.response.text[:500]
        print(f"  Response: {error_text}")
        
        if e.response.status_code == 404:
            print(f"\n  [TIP] Model '{model}' might not be available.")
            print(f"  Available Imagen models on free tier:")
            print(f"    - imagen-4.0-generate-001")
            print(f"    - imagen-4.0-fast-generate-001")
            print(f"    - imagen-4.0-ultra-generate-001")
            print(f"  Check: https://ai.google.dev/gemini-api/docs/imagen")
        elif e.response.status_code == 429:
            print(f"\n  [TIP] Rate limit / quota exhausted. Wait or try another key.")
        elif e.response.status_code == 400:
            print(f"\n  [TIP] Bad request. Your prompt might be getting blocked by safety filters.")
            print(f"  Try softening the prompt or check the safety filter settings.")
        
        return None
    except httpx.ConnectError:
        print(f"\n  [ERROR] Could not connect to Google API. Check your internet.")
        return None

    data = response.json()
    
    # Imagen predict API response format
    if "predictions" in data and len(data["predictions"]) > 0:
        prediction = data["predictions"][0]
        if "bytesBase64Encoded" in prediction:
            return base64.b64decode(prediction["bytesBase64Encoded"])
        elif "image" in prediction:
            return base64.b64decode(prediction["image"]["bytesBase64Encoded"])
    
    print(f"\n  [ERROR] Unexpected response format!")
    print(f"  Keys: {list(data.keys())}")
    print(f"  Response (truncated): {json.dumps(data, indent=2)[:400]}")
    return None


def generate_image_gemini(api_key: str, prompt: str) -> bytes:
    """
    Alternative: Use Gemini 2.5 Flash image generation capability.
    This uses the generateContent endpoint instead of predict.
    """
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key={api_key}"
    
    payload = {
        "contents": [
            {"parts": [{"text": prompt}]}
        ],
        "generationConfig": {
            "responseModalities": ["IMAGE"]
        }
    }

    print(f"  [API] POST to gemini-2.5-flash-image...")
    
    try:
        response = httpx.post(url, json=payload, timeout=120.0)
        response.raise_for_status()
    except httpx.HTTPStatusError as e:
        print(f"\n  [ERROR] API returned {e.response.status_code}")
        print(f"  Response: {e.response.text[:500]}")
        return None
    except httpx.ConnectError:
        print(f"\n  [ERROR] Could not connect to Google API.")
        return None

    data = response.json()
    
    if "candidates" in data and len(data["candidates"]) > 0:
        parts = data["candidates"][0]["content"]["parts"]
        for part in parts:
            if "inlineData" in part:
                return base64.b64decode(part["inlineData"]["data"])
    
    print(f"\n  [ERROR] No image in response!")
    print(f"  Response (truncated): {json.dumps(data, indent=2)[:400]}")
    return None


def main():
    api_key = get_api_key()
    print(f"\n{'='*50}")
    print(f"  IMAGE GENERATION TEST")
    print(f"{'='*50}")
    print(f"  Tests: {len(TEST_PROMPTS)} prompt(s)")
    print(f"{'='*50}\n")

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    results = []

    for i, test in enumerate(TEST_PROMPTS):
        print(f"\n--- Test {i+1}: {test['name']} ---")
        print(f"  Prompt: {test['prompt'][:70]}...")
        print(f"  Model:  {test['model']}")
        
        # Try Imagen predict API first
        image_bytes = generate_image(api_key, test["prompt"], test["model"])
        method_used = "Imagen predict"
        
        # Fallback to Gemini image generation
        if image_bytes is None:
            print(f"\n  [FALLBACK] Trying Gemini 2.0 Flash image generation...")
            image_bytes = generate_image_gemini(api_key, test["prompt"])
            method_used = "Gemini 2.0 Flash"
        
        if image_bytes:
            output_path = os.path.join(OUTPUT_DIR, f"{test['name']}.png")
            with open(output_path, "wb") as f:
                f.write(image_bytes)
            
            print(f"\n  [SUCCESS] Image generated via {method_used}!")
            print(f"  Output:    {os.path.abspath(output_path)}")
            print(f"  File size: {len(image_bytes) / 1024:.1f} KB")
            results.append({"name": test["name"], "status": "SUCCESS", "path": output_path})
        else:
            print(f"\n  [FAILED] Could not generate image for '{test['name']}'")
            results.append({"name": test["name"], "status": "FAILED", "path": None})

    # Summary
    print(f"\n{'='*50}")
    print(f"  RESULTS SUMMARY")
    print(f"{'='*50}")
    for r in results:
        status_icon = "[PASS]" if r["status"] == "SUCCESS" else "[FAIL]"
        print(f"  {status_icon} {r['name']}: {r['status']}")
    
    passed = sum(1 for r in results if r["status"] == "SUCCESS")
    total = len(results)
    print(f"\n  {passed}/{total} tests passed")
    print(f"{'='*50}")


if __name__ == "__main__":
    main()
