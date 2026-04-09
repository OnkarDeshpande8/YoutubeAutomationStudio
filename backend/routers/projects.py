from fastapi import APIRouter
from typing import List
import uuid
import aiosqlite
from ..db.models import Project, ProjectCreate
from ..db.database import DB_PATH

router = APIRouter()

@router.get("/", response_model=List[Project])
async def list_projects():
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM projects ORDER BY created_at DESC") as cursor:
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]

@router.post("/", response_model=Project)
async def create_project(project: ProjectCreate):
    proj_id = str(uuid.uuid4())
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """INSERT INTO projects 
               (id, title, genre_id, profile_id, topic, status, scene_count, target_duration) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (proj_id, project.title, project.genre_id, project.profile_id, project.topic, project.status, project.scene_count, project.target_duration)
        )
        await db.commit()
    
    return {
        **project.model_dump(),
        "id": proj_id,
        "created_at": None,
        "updated_at": None
    }

@router.get("/{project_id}", response_model=Project)
async def get_project(project_id: str):
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM projects WHERE id = ?", (project_id,)) as cursor:
            row = await cursor.fetchone()
            if row:
                return dict(row)
    return None

@router.delete("/{project_id}")
async def delete_project(project_id: str):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("DELETE FROM projects WHERE id = ?", (project_id,))
        await db.commit()
    return {"status": "deleted"}
