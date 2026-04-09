from datetime import datetime
from pydantic import BaseModel
from typing import Dict, Deque
from collections import deque
import asyncio
from ..config.model_limits import MODEL_LIMITS, SHARED_QUOTA_GROUPS
from ..db.database import get_db

class QuotaManager:
    def __init__(self):
        # In-memory RPM trackers
        # key: str (api_key_id), value: Dict[str (model), Deque[datetime]]
        self._rpm_trackers: Dict[str, Dict[str, Deque[datetime]]] = {}
    
    def _clean_rpm_tracker(self, key_id: str, model_group: str):
        if key_id not in self._rpm_trackers:
            self._rpm_trackers[key_id] = {}
        if model_group not in self._rpm_trackers[key_id]:
            self._rpm_trackers[key_id][model_group] = deque()
            
        q = self._rpm_trackers[key_id][model_group]
        now = datetime.now()
        while q and (now - q[0]).total_seconds() > 60:
            q.popleft()

    def get_current_rpm(self, key_id: str, model: str) -> int:
        model_group = self._get_model_group(model)
        self._clean_rpm_tracker(key_id, model_group)
        return len(self._rpm_trackers[key_id][model_group])

    def record_request(self, key_id: str, model: str):
        model_group = self._get_model_group(model)
        if key_id not in self._rpm_trackers:
            self._rpm_trackers[key_id] = {}
        if model_group not in self._rpm_trackers[key_id]:
            self._rpm_trackers[key_id][model_group] = deque()
        self._rpm_trackers[key_id][model_group].append(datetime.now())

    def _get_model_group(self, model: str) -> str:
        # Check if model belongs to a shared quota group
        for group, models in SHARED_QUOTA_GROUPS.items():
            if model in models:
                return group
        return model

# Global instance
quota_manager = QuotaManager()
