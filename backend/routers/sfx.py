from fastapi import APIRouter
from typing import List
import aiosqlite
from ..db.database import DB_PATH
from pydantic import BaseModel
from ..sfx_library.manager import sfx_manager

router = APIRouter()

class UploadSFXRequest(BaseModel):
    filepath: str
    title: str
    genre: str
    category: str
    tags: List[str]

@router.get("/")
async def list_sfx():
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM sfx ORDER BY created_at DESC") as cursor:
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]

@router.post("/upload")
async def upload_sfx(request: UploadSFXRequest):
    sfx_id = await sfx_manager.ingest_file(
        filepath=request.filepath,
        title=request.title,
        genre=request.genre,
        category=request.category,
        tags=request.tags
    )
    return {"status": "success", "id": sfx_id}

@router.delete("/{sfx_id}")
async def delete_sfx(sfx_id: str):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("DELETE FROM sfx WHERE id = ?", (sfx_id,))
        await db.commit()
    return {"status": "success"}
