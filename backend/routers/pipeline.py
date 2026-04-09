from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..pipeline.orchestrator import orchestrator
import asyncio

router = APIRouter()

@router.post("/{project_id}/start")
async def api_start_pipeline(project_id: str):
    # We trigger it via asyncio to run in background
    asyncio.create_task(orchestrator.start_pipeline(project_id))
    return {"status": "accepted", "message": f"Pipeline started for {project_id}"}

@router.post("/{project_id}/stop")
async def api_stop_pipeline(project_id: str):
    """Stop a running pipeline for the given project."""
    success = orchestrator.stop_pipeline(project_id)
    if success:
        return {"status": "accepted", "message": f"Stop signal sent for {project_id}"}
    else:
        return {"status": "no_op", "message": f"No active pipeline found for {project_id}"}

@router.post("/{project_id}/restart")
async def api_restart_pipeline(project_id: str):
    """Stop any existing pipeline and start fresh."""
    # First stop if running
    orchestrator.stop_pipeline(project_id)
    # Small delay to let cancellation propagate
    await asyncio.sleep(0.5)
    # Start fresh
    asyncio.create_task(orchestrator.start_pipeline(project_id))
    return {"status": "accepted", "message": f"Pipeline restarted for {project_id}"}

@router.post("/{project_id}/pause")
async def api_pause_pipeline(project_id: str):
    # TODO: Connect to orchestrator pause mechanism
    return {"status": "accepted", "message": "Pause requested"}

@router.post("/{project_id}/resume")
async def api_resume_pipeline(project_id: str):
    # TODO: Connect to orchestrator resume mechanism
    return {"status": "accepted", "message": "Resume requested"}

import os
import json
@router.get("/{project_id}/logs")
async def get_pipeline_logs(project_id: str):
    """Retrieve historical logs for a project."""
    logs_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'logs')
    log_file = os.path.join(logs_dir, f"{project_id}.log")
    
    logs = []
    if os.path.exists(log_file):
        with open(log_file, 'r', encoding='utf-8') as f:
            for line in f:
                try:
                    logs.append(json.loads(line.strip()))
                except Exception:
                    pass # ignore lines that aren't valid JSON (might be old format)
    
    # We could also fetch status from DB here, but for now we'll just return logs
    return {"logs": logs}
