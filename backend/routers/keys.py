from fastapi import APIRouter, Depends, HTTPException
import uuid
from typing import List
from ..db.models import ApiKey, ApiKeyCreate
import aiosqlite
from ..db.database import DB_PATH

router = APIRouter()

@router.get("/", response_model=List[ApiKey])
async def list_keys():
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM api_keys") as cursor:
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]

@router.post("/", response_model=ApiKey)
async def create_key(key: ApiKeyCreate):
    key_id = str(uuid.uuid4())
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT INTO api_keys (id, label, api_key, enabled, notes) VALUES (?, ?, ?, ?, ?)",
            (key_id, key.label, key.api_key, key.enabled, key.notes)
        )
        await db.commit()
    
    return {
        "id": key_id,
        "label": key.label,
        "api_key": key.api_key,
        "enabled": key.enabled,
        "notes": key.notes,
        "added_at": None,
        "last_used": None
    }

@router.patch("/{key_id}/toggle")
async def toggle_key(key_id: str, enabled: int):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("UPDATE api_keys SET enabled = ? WHERE id = ?", (enabled, key_id))
        await db.commit()
    return {"status": "success", "enabled": enabled}

@router.delete("/{key_id}")
async def delete_key(key_id: str):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("DELETE FROM api_keys WHERE id = ?", (key_id,))
        await db.commit()
    return {"status": "deleted"}
