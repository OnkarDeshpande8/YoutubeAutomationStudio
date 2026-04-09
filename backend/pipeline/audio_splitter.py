import os
import aiosqlite
from typing import List
from ..db.database import DB_PATH
from ..config.settings import settings
from pydub import AudioSegment
from pydub.silence import split_on_silence
from ..socket_manager import emit_log

async def split_batch(batch_audio_path: str, scene_ids: List[int], project_id: str):
    """
    Splits a single concatenated TTS batch into individual scene audio files.
    Detects silences to cut the audio accurately.
    """
    output_dir = os.path.join(settings.output_dir, project_id, "audio")
    os.makedirs(output_dir, exist_ok=True)
    
    await emit_log(project_id, "DEBUG", f"Analyzing batch audio for {len(scene_ids)} scenes...", step="tts_batching")
    
    try:
        # Load the batch audio
        audio = AudioSegment.from_file(batch_audio_path)
        
        # Split on silence (we look for the 1.5s - 3s pauses we injected)
        # min_silence_len should be smaller than our injected pause
        # silence_thresh depends on the noise floor (Gemini TTS is very clean, so -40 to -50 is good)
        chunks = split_on_silence(
            audio, 
            min_silence_len=500, 
            silence_thresh=-45, 
            keep_silence=200
        )
        
        if len(chunks) < len(scene_ids):
            await emit_log(project_id, "WARN", f"Expected {len(scene_ids)} chunks but found {len(chunks)}. Falling back to equal duration splitting.", step="tts_batching")
            # If silence detection fails, split equally as a fallback
            chunk_len = len(audio) // len(scene_ids)
            chunks = [audio[i:i+chunk_len] for i in range(0, len(audio), chunk_len)]
            
        for i, scene_id in enumerate(scene_ids):
            if i >= len(chunks): break
                
            scene_output_path = os.path.join(output_dir, f"scene_{scene_id}_narr.mp3")
            chunks[i].export(scene_output_path, format="mp3")
            
            # Update scene in DB
            async with aiosqlite.connect(DB_PATH) as db:
                await db.execute("UPDATE scenes SET raw_audio_path = ? WHERE id = ?", (scene_output_path, scene_id))
                await db.commit()
                
        await emit_log(project_id, "SUCCESS", f"Successfully split batch into {len(scene_ids)} scene tracks.", step="tts_batching")
        
    except Exception as e:
        await emit_log(project_id, "ERROR", f"Audio splitting failed: {str(e)}", step="tts_batching")
        raise e

