from fastapi import APIRouter
import aiosqlite
from ..db.database import DB_PATH

router = APIRouter()

@router.get("/")
async def get_dashboard_stats():
    stats = {
        "total_projects": 0,
        "completed_projects": 0,
        "total_api_calls_today": 0,
        "active_keys": 0,
        "recent_completions": []
    }
    
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        
        # 1. Total Projects
        async with db.execute("SELECT COUNT(*) as c FROM projects") as cursor:
            row = await cursor.fetchone()
            stats["total_projects"] = row["c"] if row else 0

        # 2. Completed Projects
        async with db.execute("SELECT COUNT(*) as c FROM projects WHERE status = 'done'") as cursor:
            row = await cursor.fetchone()
            stats["completed_projects"] = row["c"] if row else 0
            
        # 3. Active Keys
        async with db.execute("SELECT COUNT(*) as c FROM api_keys WHERE enabled = 1") as cursor:
            row = await cursor.fetchone()
            stats["active_keys"] = row["c"] if row else 0
            
        # 4. Total API Keys Today
        import datetime
        today = datetime.datetime.now().strftime("%Y-%m-%d")
        async with db.execute("SELECT SUM(req_count) as c FROM quota_usage WHERE date = ?", (today,)) as cursor:
            row = await cursor.fetchone()
            stats["total_api_calls_today"] = row["c"] if row["c"] else 0
            
        # 5. Recent completions
        async with db.execute("""
            SELECT p.id, p.title, p.topic, p.status, p.created_at, pr.label as genre_label
            FROM projects p
            LEFT JOIN profiles pr ON p.genre_id = pr.id
            ORDER BY p.created_at DESC 
            LIMIT 5
        """) as cursor:
            rows = await cursor.fetchall()
            stats["recent_completions"] = [dict(r) for r in rows]

    return stats
