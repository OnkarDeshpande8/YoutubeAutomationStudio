from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..pipeline.script_gen import generate_script
import aiosqlite
from ..db.database import DB_PATH

router = APIRouter()

class GenerateScriptRequest(BaseModel):
    project_id: str
    topic: str
    profile_id: str
    scene_count: int
    target_duration: int

@router.post("/generate")
async def api_generate_script(req: GenerateScriptRequest):
    # Fetch profile system prompt
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT system_prompt FROM profiles WHERE id = ?", (req.profile_id,)) as cursor:
            prof = await cursor.fetchone()
            if not prof:
                raise HTTPException(status_code=404, detail="Profile not found")
            system_prompt = prof["system_prompt"]
            
    # Call pipeline module
    try:
        script_json = await generate_script(
            topic=req.topic, 
            system_prompt=system_prompt,
            scene_count=req.scene_count,
            target_duration=req.target_duration
        )
        # TODO: Save script to DB and file system later
        
        return {"status": "success", "script": script_json}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class SaveScriptRequest(BaseModel):
    project_id: str
    script_data: dict

@router.post("/save")
async def save_script(req: SaveScriptRequest):
    async with aiosqlite.connect(DB_PATH) as db:
        # First clear out any existing scenes just in case
        await db.execute("DELETE FROM scenes WHERE project_id = ?", (req.project_id,))
        
        # Save meta
        meta = req.script_data.get("meta", {})
        tags = ",".join(meta.get("tags", [])) if isinstance(meta.get("tags"), list) else ""
        await db.execute(
            """UPDATE projects SET 
               youtube_title = ?, youtube_desc = ?, youtube_tags = ?, thumbnail_path = ?
               WHERE id = ?""",
            (meta.get("title", ""), meta.get("description", ""), tags, meta.get("thumbnail_prompt", ""), req.project_id)
        )

        # Save scenes
        scenes = req.script_data.get("scenes", [])
        for i, s in enumerate(scenes):
            tts = s.get("tts", {})
            vis = s.get("visuals", {})
            aud = s.get("audio", {})
            await db.execute(
                """INSERT INTO scenes 
                   (project_id, scene_order, tts_text, tts_voice, tts_style, 
                    image_prompt, visual_effect, transition, sound_effect_tag, bg_music_tag, duration_est)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (req.project_id, i+1, 
                 tts.get("text", ""), tts.get("voice", ""), tts.get("style", ""),
                 vis.get("image_prompt", ""), vis.get("visual_effect", ""), vis.get("transition", ""),
                 aud.get("sound_effect", ""), aud.get("bg_music", ""), s.get("duration_estimate", 0))
            )
        await db.commit()
    return {"status": "saved"}
