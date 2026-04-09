from fastapi import APIRouter
import aiosqlite
from datetime import datetime
from ..db.database import DB_PATH

router = APIRouter()

@router.get("/summary")
async def get_quota_summary():
    today = datetime.now().strftime("%Y-%m-%d")
    
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        
        # Get all keys to match against usage
        async with db.execute("SELECT id, label FROM api_keys WHERE enabled = 1") as cursor:
            keys = await cursor.fetchall()
            
        summary = []
        for key in keys:
            async with db.execute("SELECT model, req_count FROM quota_usage WHERE key_id = ? AND date = ?", (key["id"], today)) as cursor:
                usages = await cursor.fetchall()
                for usage in usages:
                    summary.append({
                        "key_id": key["id"],
                        "key_label": key["label"],
                        "model": usage["model"],
                        "used": usage["req_count"],
                        "date": today
                    })
        return summary
