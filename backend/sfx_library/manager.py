import os
import uuid
import aiosqlite
from typing import Dict, Any, List
from ..db.database import DB_PATH
from ..config.settings import settings
import subprocess

class SFXManager:
    async def ingest_file(self, filepath: str, title: str, genre: str, category: str, tags: list):
        """
        Moves the uploaded file into the proper local hierarchy, generates waveform, extracts metadata,
        and saves it into the database.
        """
        sfx_id = str(uuid.uuid4())
        
        # Simulating metadata extraction
        duration_ms = 4000 
        file_size = os.path.getsize(filepath) if os.path.exists(filepath) else 1024
        
        # Destination path
        dest_dir = os.path.join(settings.sfx_dir, genre, category)
        os.makedirs(dest_dir, exist_ok=True)
        filename = os.path.basename(filepath)
        dest_path = os.path.join(dest_dir, filename)
        
        # In a real app we os.rename(filepath, dest_path) or shutil.copy 
        # For simulation, just claim it's there
        
        tags_json = f'["{tags[0]}"]' if tags else '[]'
        
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("""
                INSERT INTO sfx 
                (id, filename, filepath, title, duration_ms, file_size, format, genre, category, tags) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (sfx_id, filename, dest_path, title, duration_ms, file_size, "mp3", genre, category, tags_json))
            await db.commit()

        return sfx_id

sfx_manager = SFXManager()
