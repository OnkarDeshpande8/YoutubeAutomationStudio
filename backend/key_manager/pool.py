import aiosqlite
from datetime import datetime
from typing import Dict, Optional, List
from .quota import quota_manager
from ..config.model_limits import MODEL_LIMITS, SHARED_QUOTA_GROUPS
from ..db.database import DB_PATH

class QuotaExhaustedError(Exception):
    pass

class KeyPoolManager:
    async def get_best_key(self, model: str) -> Dict[str, str]:
        """Returns { 'id': <key_id>, 'api_key': <key_value> }"""
        today = datetime.now().strftime("%Y-%m-%d")
        
        # Identify limits and group
        model_group = quota_manager._get_model_group(model)
        limits = None
        
        # If it's a shared group, just get limits from the base model
        if model_group in SHARED_QUOTA_GROUPS:
            limits = MODEL_LIMITS[SHARED_QUOTA_GROUPS[model_group][0]]
        else:
            limits = MODEL_LIMITS.get(model, {})
            
        rpm_limit = limits.get("rpm", -1)
        rpd_limit = limits.get("rpd", -1)
        
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            
            # Get all enabled keys
            async with db.execute("SELECT id, api_key FROM api_keys WHERE enabled = 1") as cursor:
                keys = await cursor.fetchall()
            
            if not keys:
                raise QuotaExhaustedError("No active API keys found.")

            valid_keys = []
            
            for key in keys:
                key_id = key["id"]
                api_key_val = key["api_key"]
                
                # Check RPM
                if rpm_limit != -1:
                    current_rpm = quota_manager.get_current_rpm(key_id, model)
                    if current_rpm >= rpm_limit:
                        continue # Key exhausted for the minute
                
                # Check RPD
                current_rpd = 0
                if rpd_limit != -1:
                    # If shared group, sum requests for all models in the group
                    if model_group in SHARED_QUOTA_GROUPS:
                        models_in_group = SHARED_QUOTA_GROUPS[model_group]
                        placeholders = ','.join(['?'] * len(models_in_group))
                        query = f"SELECT SUM(req_count) as total FROM quota_usage WHERE key_id = ? AND date = ? AND model IN ({placeholders})"
                        params = [key_id, today] + models_in_group
                        async with db.execute(query, params) as cursor:
                            row = await cursor.fetchone()
                            current_rpd = row["total"] if row["total"] else 0
                    else:
                        query = "SELECT req_count FROM quota_usage WHERE key_id = ? AND date = ? AND model = ?"
                        params = [key_id, today, model_group] # use group or model
                        async with db.execute(query, params) as cursor:
                            row = await cursor.fetchone()
                            current_rpd = row["req_count"] if row else 0

                    if current_rpd >= rpd_limit:
                        continue # Key exhausted for the day

                # Key is valid
                remaining_rpd = rpd_limit - current_rpd if rpd_limit != -1 else float('inf')
                valid_keys.append({
                    "id": key_id,
                    "api_key": api_key_val,
                    "remaining_rpd": remaining_rpd
                })

            if not valid_keys:
                raise QuotaExhaustedError(f"All keys exhausted for model {model}.")

            # Sort by most remaining RPD
            valid_keys.sort(key=lambda x: x["remaining_rpd"], reverse=True)
            
            best = valid_keys[0]
            
            return {
                "id": best["id"],
                "api_key": best["api_key"]
            }

    async def report_usage(self, key_id: str, model: str):
        """Called after a successful API call to increment counters."""
        today = datetime.now().strftime("%Y-%m-%d")
        
        # 1. Update in-memory RPM tracker
        quota_manager.record_request(key_id, model)
        
        # Determine actual model string to store in DB
        # Can store actual model or the group. Let's store actual model.
        
        # 2. Update DB RPD tracker
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("""
                INSERT INTO quota_usage (key_id, model, date, req_count)
                VALUES (?, ?, ?, 1)
                ON CONFLICT(key_id, model, date) DO UPDATE SET req_count = req_count + 1
            """, (key_id, model, today))
            
            await db.execute("UPDATE api_keys SET last_used = ? WHERE id = ?", 
                             (datetime.now().strftime("%Y-%m-%d %H:%M:%S"), key_id))
            await db.commit()

key_pool_manager = KeyPoolManager()
