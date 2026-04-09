import os
import asyncio
from typing import List, Dict, Any
from ..config.settings import settings
import aiosqlite
from ..db.database import DB_PATH

import subprocess
import json
import tempfile
from ..socket_manager import emit_log

async def assemble_final_video(project_id: str, scenes: List[Dict[str, Any]]):
    """
    Combines AI images and mixed audio into scene clips, then concatenates them.
    Requires FFmpeg installed on the system.
    """
    output_dir = os.path.join(settings.output_dir, project_id)
    temp_dir = os.path.join(output_dir, "temp_clips")
    os.makedirs(temp_dir, exist_ok=True)
    
    final_output_path = os.path.join(output_dir, "output.mp4")
    clips_list_path = os.path.join(temp_dir, "clips.txt")
    
    await emit_log(project_id, "INFO", "Initializing FFmpeg assembly engine...", step="video_assembly")
    
    try:
        clips_to_concat = []
        
        for i, scene in enumerate(scenes):
            img_path = scene.get("image_path")
            audio_path = scene.get("audio_3d_path")
            
            if not img_path or not os.path.exists(img_path):
                await emit_log(project_id, "WARN", f"Missing image for scene {i+1}, skipping clip.", step="video_assembly")
                continue
            if not audio_path or not os.path.exists(audio_path):
                await emit_log(project_id, "WARN", f"Missing audio for scene {i+1}, skipping clip.", step="video_assembly")
                continue
            
            clip_path = os.path.normpath(os.path.join(temp_dir, f"scene_{i}.mp4"))
            
            # FFmpeg Command to create a clip from image and audio
            # We use -shortest to match audio duration
            cmd = [
                'ffmpeg', '-y',
                '-loop', '1', '-i', img_path,
                '-i', audio_path,
                '-c:v', 'libx264', '-tune', 'stillimage',
                '-c:a', 'aac', '-b:a', '192k',
                '-pix_fmt', 'yuv420p',
                '-shortest',
                clip_path
            ]
            
            await emit_log(project_id, "DEBUG", f"Rendering clip for Scene {i+1}...", step="video_assembly")
            
            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            await process.wait()
            
            if process.returncode == 0:
                clips_to_concat.append(clip_path)
            else:
                stderr = await process.stderr.read()
                await emit_log(project_id, "ERROR", f"Clip render failed for scene {i+1}: {stderr.decode()}", step="video_assembly")

        if not clips_to_concat:
            raise RuntimeError("No valid clips generated to concatenate.")

        # Create concat list file
        with open(clips_list_path, "w") as f:
            for cp in clips_to_concat:
                # FFmpeg concat file requires escaped paths or just filenames if in same dir
                f.write(f"file '{os.path.basename(cp)}'\n")

        # Concatenate clips
        await emit_log(project_id, "INFO", "Stitching all clips together...", step="video_assembly")
        concat_cmd = [
            'ffmpeg', '-y',
            '-f', 'concat', '-safe', '0', '-i', clips_list_path,
            '-c', 'copy',
            final_output_path
        ]
        
        # Run from temp_dir to make relative paths in clips.txt work
        process = await asyncio.create_subprocess_exec(
            *concat_cmd,
            cwd=temp_dir,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        await process.wait()
        
        if process.returncode != 0:
            stderr = await process.stderr.read()
            raise RuntimeError(f"Concatenation failed: {stderr.decode()}")

        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("UPDATE projects SET output_path = ? WHERE id = ?", (final_output_path, project_id))
            await db.commit()
            
        await emit_log(project_id, "SUCCESS", f"Final video ready: {os.path.basename(final_output_path)}", step="video_assembly")
        return final_output_path

    except Exception as e:
        await emit_log(project_id, "ERROR", f"Final assembly failed: {str(e)}", step="video_assembly")
        raise e

