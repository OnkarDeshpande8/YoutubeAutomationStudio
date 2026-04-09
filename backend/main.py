from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import socketio
from contextlib import asynccontextmanager

from .db.database import init_db
from .socket_manager import sio
from .routers import projects, keys, profiles, quota, script, pipeline, sfx, stats

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting up Youtube Automation Studio backend...")
    await init_db()
    
    yield
    
    # Shutdown
    print("Shutting down...")

app = FastAPI(title="YouTube Automation Studio API", lifespan=lifespan)

# Allow CORS for local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Socket.IO app to FastAPI
socket_app = socketio.ASGIApp(sio, other_asgi_app=app)

@app.get("/api/health")
async def health_check():
    return {"status": "ok"}

app.include_router(projects.router, prefix="/api/projects", tags=["projects"])
app.include_router(pipeline.router, prefix="/api/pipeline", tags=["pipeline"])
app.include_router(script.router, prefix="/api/script", tags=["script"])
app.include_router(keys.router, prefix="/api/keys", tags=["keys"])
app.include_router(sfx.router, prefix="/api/sfx", tags=["sfx"])
app.include_router(profiles.router, prefix="/api/profiles", tags=["profiles"])
app.include_router(quota.router, prefix="/api/quota", tags=["quota"])
app.include_router(stats.router, prefix="/api/stats", tags=["stats"])

# For running via `uvicorn backend.main:socket_app`
