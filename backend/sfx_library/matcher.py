import aiosqlite
from typing import Dict, Any, List
from ..db.database import DB_PATH

class SFXMatcher:
    async def match_scene_sfx(self, project_id: str, scene_id: int, sfx_tag: str, bg_tag: str, genre_id: str):
        """
        Searches the local SQlite database for the best matching SFX based on the requested tags and genre.
        Maps the result into sfx_scene_map.
        """
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            
            sfx_file_path = None
            bg_music_path = None
            
            # Find an SFX match
            if sfx_tag:
                 # Simplified match: just grab the first one that exists in the DB that shares the genre
                 # In a real app we would do LIKE matching on the JSON tags array
                 async with db.execute("SELECT filepath FROM sfx WHERE genre = ? AND category IN ('impact', 'stinger', 'vocal') LIMIT 1", (genre_id,)) as cursor:
                     row = await cursor.fetchone()
                     if row:
                         sfx_file_path = row["filepath"]

            # Find a BG match
            if bg_tag:
                 async with db.execute("SELECT filepath FROM sfx WHERE genre = ? AND category IN ('music', 'ambience') LIMIT 1", (genre_id,)) as cursor:
                     row = await cursor.fetchone()
                     if row:
                         bg_music_path = row["filepath"]
                         
            # Update the scene row with paths
            await db.execute(
                "UPDATE scenes SET sfx_path = ?, bg_music_path = ? WHERE id = ? AND project_id = ?", 
                (sfx_file_path, bg_music_path, scene_id, project_id)
            )
            await db.commit()

sfx_matcher = SFXMatcher()
