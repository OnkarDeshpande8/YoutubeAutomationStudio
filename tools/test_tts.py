"""
========================================
 TOOL 2: TTS (Text-to-Speech) Test
 Tests Gemini 2.0 Flash TTS for audio generation
========================================
Usage: python tools/test_tts.py
 - Reads your API key from DB (or paste directly below)
 - Sends text to Gemini 2.0 Flash TTS
 - Saves output audio to tools/output/tts_output.wav
"""

import httpx
import json
import os
import sys
import sqlite3
import base64
import struct
import wave

# ===== CONFIGURATION =====
API_KEY = ""  # <-- Paste your Google AI Studio key here, OR leave blank to read from DB

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "studio.db")

# Test text for TTS
TEST_TEXT = "The clock struck three in the morning. A cold wind swept through the abandoned corridors. Footsteps echoed from the floor above, but no one had entered the building in years."

# Voice config - Gemini TTS voices
# Options: Puck, Charon, Kore, Fenrir, Aoede, Leda, Orus, Zephyr
VOICE_NAME = "Kore"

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


def main():
    api_key = get_api_key()
    print(f"\n{'='*50}")
    print(f"  TTS GENERATION TEST")
    print(f"{'='*50}")
    print(f"  Model:  gemini-2.5-flash-preview-tts")
    print(f"  Voice:  {VOICE_NAME}")
    print(f"  Text:   {TEST_TEXT[:60]}...")
    print(f"{'='*50}\n")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    
    payload = {
        "contents": [
            {
                "parts": [{"text": TEST_TEXT}]
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": VOICE_NAME
                    }
                }
            }
        }
    }

    print("[...] Calling Gemini TTS API...")
    
    try:
        response = httpx.post(url, json=payload, timeout=120.0)
        response.raise_for_status()
    except httpx.HTTPStatusError as e:
        print(f"\n[ERROR] API returned {e.response.status_code}")
        print(f"  Response: {e.response.text[:500]}")
        
        if e.response.status_code == 404:
            print(f"\n  [TIP] The TTS model name might have changed.")
            print(f"  Try checking: https://ai.google.dev/gemini-api/docs/models")
        elif e.response.status_code == 429:
            print(f"\n  [TIP] Rate limit hit. Wait a minute and try again.")
        elif e.response.status_code == 400:
            print(f"\n  [TIP] Bad request. The TTS endpoint may require different parameters.")
            
        sys.exit(1)
    except httpx.ConnectError:
        print(f"\n[ERROR] Could not connect to Google API. Check your internet.")
        sys.exit(1)

    data = response.json()

    if "candidates" not in data or len(data["candidates"]) == 0:
        print(f"\n[ERROR] No candidates in response!")
        print(f"  Full response: {json.dumps(data, indent=2)[:500]}")
        sys.exit(1)

    # Extract audio data
    parts = data["candidates"][0]["content"]["parts"]
    audio_part = None
    for part in parts:
        if "inlineData" in part:
            audio_part = part["inlineData"]
            break
    
    if not audio_part:
        print(f"\n[ERROR] No audio data in response!")
        print(f"  Parts received: {json.dumps(parts, indent=2)[:300]}")
        sys.exit(1)

    # Decode audio
    audio_bytes = base64.b64decode(audio_part["data"])
    mime_type = audio_part.get("mimeType", "audio/L16;rate=24000")
    
    print(f"  MIME type: {mime_type}")
    print(f"  Audio data size: {len(audio_bytes)} bytes")

    # Save output
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    # Parse sample rate from mime type
    sample_rate = 24000  # default
    if "rate=" in mime_type:
        try:
            sample_rate = int(mime_type.split("rate=")[1].split(";")[0])
        except:
            pass
    
    # If it's raw PCM (audio/L16), wrap in WAV
    if "L16" in mime_type or "pcm" in mime_type.lower():
        output_path = os.path.join(OUTPUT_DIR, "tts_output.wav")
        with wave.open(output_path, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)  # 16-bit = 2 bytes
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(audio_bytes)
    else:
        # Save as-is (mp3, wav, etc)
        ext = "mp3" if "mp3" in mime_type else "wav"
        output_path = os.path.join(OUTPUT_DIR, f"tts_output.{ext}")
        with open(output_path, "wb") as f:
            f.write(audio_bytes)

    duration_sec = len(audio_bytes) / (sample_rate * 2)  # 16-bit mono
    
    print(f"\n[SUCCESS] TTS audio generated!")
    print(f"  Output:      {os.path.abspath(output_path)}")
    print(f"  Sample rate: {sample_rate} Hz")
    print(f"  Duration:    ~{duration_sec:.1f} seconds")
    print(f"  File size:   {os.path.getsize(output_path) / 1024:.1f} KB")

    print(f"\n{'='*50}")
    print(f"  TEST PASSED ✓")
    print(f"  Open the file in any audio player to verify quality.")
    print(f"{'='*50}")


if __name__ == "__main__":
    main()
