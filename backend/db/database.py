import aiosqlite
import os
import sys

# Get app directory using env var or fallback
DB_PATH = os.getenv("DB_PATH", "data/studio.db")

async def get_db():
    db = await aiosqlite.connect(DB_PATH)
    db.row_factory = aiosqlite.Row
    try:
        yield db
    finally:
        await db.close()

async def init_db():
    # Ensure directory exists
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        
        # Enable foreign keys
        await db.execute("PRAGMA foreign_keys = ON;")
        
        # Check if we need to run migrations
        async with db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='projects'") as cursor:
            table_exists = await cursor.fetchone()
            
            if not table_exists:
                # Load and execute migration script
                migration_path = os.path.join(os.path.dirname(__file__), "migrations", "001_initial.sql")
                with open(migration_path, "r", encoding="utf-8") as f:
                    migration_sql = f.read()
                
                await db.executescript(migration_sql)
                await db.commit()
                print("Database initialized successfully.")
