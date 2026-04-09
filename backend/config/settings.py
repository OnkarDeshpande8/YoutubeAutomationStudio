import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_env: str = os.getenv("APP_ENV", "development")
    output_dir: str = os.getenv("OUTPUT_DIR", "./assets")
    sfx_dir: str = os.getenv("SFX_DIR", "./sfx_library/files")
    db_path: str = os.getenv("DB_PATH", "./data/studio.db")
    ffmpeg_path: str = os.getenv("FFMPEG_PATH", "ffmpeg") # Assuming ffmpeg is in path for windows typically, or specified in env
    backend_host: str = os.getenv("BACKEND_HOST", "127.0.0.1")
    backend_port: int = int(os.getenv("BACKEND_PORT", 8000))

    class Config:
        env_file = ".env"

settings = Settings()
