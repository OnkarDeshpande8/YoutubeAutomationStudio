from fastapi import APIRouter
from typing import List
import uuid
import aiosqlite
from ..db.models import Profile, ProfileCreate
from ..db.database import DB_PATH

router = APIRouter()

@router.get("/", response_model=List[Profile])
async def list_profiles():
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM profiles ORDER BY created_at DESC") as cursor:
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]

@router.post("/", response_model=Profile)
async def create_profile(profile: ProfileCreate):
    prof_id = str(uuid.uuid4())
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """INSERT INTO profiles 
               (id, label, icon, description, system_prompt, tone, is_custom) 
               VALUES (?, ?, ?, ?, ?, ?, 1)""",
            (prof_id, profile.label, profile.icon, profile.description, profile.system_prompt, profile.tone)
        )
        await db.commit()
    
    return {
        **profile.model_dump(),
        "id": prof_id,
        "is_custom": 1,
        "created_at": None
    }

@router.delete("/{profile_id}")
async def delete_profile(profile_id: str):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("DELETE FROM profiles WHERE id = ?", (profile_id,))
        await db.commit()
    return {"status": "deleted"}

@router.put("/{profile_id}", response_model=Profile)
async def update_profile(profile_id: str, profile: ProfileCreate):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """UPDATE profiles 
               SET label = ?, icon = ?, description = ?, system_prompt = ?, tone = ?
               WHERE id = ?""",
            (profile.label, profile.icon, profile.description, profile.system_prompt, profile.tone, profile_id)
        )
        await db.commit()
    return {
        **profile.model_dump(),
        "id": profile_id,
        "is_custom": 1,
        "created_at": None
    }
