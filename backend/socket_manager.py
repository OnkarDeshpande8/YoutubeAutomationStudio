import socketio

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')

@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"Client disconnected: {sid}")

# Event handlers for UI commands could be registered here
@sio.event
async def pipeline_pause(sid, data):
    # data: { project_id }
    print(f"Pause requested for project: {data.get('project_id')}")
    # Forward to pipeline orchestrator

@sio.event
async def pipeline_resume(sid, data):
    # data: { project_id }
    print(f"Resume requested for project: {data.get('project_id')}")
    # Forward to pipeline orchestrator

import os
from datetime import datetime

async def emit_log(project_id: str, level: str, message: str, detail: str = None, step: str = None):
    # Emit to websocket
    await sio.emit('pipeline:log', {
        'project_id': project_id,
        'level': level,
        'step': step,
        'message': message,
        'detail': detail
    })
    
    # Save to file
    try:
        import json
        logs_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'logs')
        os.makedirs(logs_dir, exist_ok=True)
        log_file = os.path.join(logs_dir, f"{project_id}.log")
        
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        log_data = {
            'timestamp': timestamp,
            'level': level,
            'message': message,
            'detail': detail,
            'step': step
        }
            
        with open(log_file, 'a', encoding='utf-8') as f:
            f.write(json.dumps(log_data) + "\n")
    except Exception as e:
        print(f"Failed to write log to file: {e}")

async def emit_pipeline_update(project_id: str, step_name: str, status: str):
    await sio.emit('pipeline:step_update', {
        'project_id': project_id,
        'step_name': step_name,
        'status': status
    })

async def emit_quota_update(key_id: str, model: str, used: int, limit: int, date: str):
    await sio.emit('quota:update', {
        'key_id': key_id,
        'model': model,
        'used': used,
        'limit': limit,
        'date': date
    })
