import httpx
import asyncio

async def test_save():
    payload = {
        "project_id": "test_proj_123",
        "script_data": {
            "meta": { "title": "Sample Video", "description": "Sample", "thumbnail_prompt": "dark moody text", "tags": ["horror"] },
            "scenes": [
                {
                    "tts": { "text": "This is a sample script.", "voice": "en-US-Journey-F", "style": "" },
                    "visuals": { "image_prompt": "Cinematic shot of a dark room.", "visual_effect": "zoom", "transition": "fade" },
                    "audio": { "sound_effect": "heartbeat.mp3", "bg_music": "ambient_horror.mp3" },
                    "duration_estimate": 8
                }
            ]
        }
    }
    
    # ensure project exists first
    import aiosqlite
    async with aiosqlite.connect("d:/Tech_Onkar/YoutubeAutomationStudio/data/studio.db") as db:
        await db.execute("INSERT OR IGNORE INTO projects (id, title, genre_id, profile_id, topic) VALUES ('test_proj_123', 'Test', 'genre', 'prof', 'topic')")
        await db.commit()

    async with httpx.AsyncClient() as client:
        res = await client.post("http://127.0.0.1:8000/api/script/save", json=payload)
        print("Status:", res.status_code)
        print("Response:", res.text)

asyncio.run(test_save())
