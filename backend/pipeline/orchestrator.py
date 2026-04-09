import asyncio
import aiosqlite
from ..db.database import DB_PATH
from ..socket_manager import emit_pipeline_update, emit_log
from .tts_batcher import create_and_process_batches
from .audio_splitter import split_batch
from .image_router import generate_images_for_project
from ..sfx_library.matcher import sfx_matcher
from .audio_mixer import spatial_mix_scene
from .video_assembler import assemble_final_video
import json

class PipelineOrchestrator:
    def __init__(self):
        self.active_tasks = {}  # mapping of project_id -> asyncio.Task
        self._cancel_flags = {}  # mapping of project_id -> bool

    def stop_pipeline(self, project_id: str) -> bool:
        """Signal a running pipeline to stop. Returns True if a pipeline was found."""
        if project_id in self.active_tasks:
            self._cancel_flags[project_id] = True
            task = self.active_tasks.get(project_id)
            if task and not task.done():
                task.cancel()
            return True
        return False

    def _check_cancelled(self, project_id: str):
        """Check if pipeline has been cancelled. Raises asyncio.CancelledError if so."""
        if self._cancel_flags.get(project_id, False):
            raise asyncio.CancelledError(f"Pipeline cancelled for {project_id}")

    async def start_pipeline(self, project_id: str):
        # 0. Check if already running
        if project_id in self.active_tasks:
            task = self.active_tasks[project_id]
            if not task.done():
                await emit_log(project_id, "WARN", "Pipeline is already active for this project. Ignoring duplicate start request.")
                return

        # Reset cancel flag
        self._cancel_flags[project_id] = False
        
        # Store reference to current task
        self.active_tasks[project_id] = asyncio.current_task()
        
        # 1. Update project status
        await self._set_project_status(project_id, "running")
        await emit_pipeline_update(project_id, "start", "running")
        
        # In a real scenario, this is where we sequentially loop over steps:
        # Steps: 1. Script (if missing), 2. TTS, 3. Image, 4. SFX, 5. Audio Mix, 6. Assemble
        # Scaffold loop:
        try:
            await emit_log(project_id, "INFO", f"Starting production for: {proj.get('title', 'Unknown')}")
            await emit_log(project_id, "INFO", f"Project has {len(scenes)} scenes to process.")
            
            # Step 1: Fetch Project Data (Already done above)

            # Step 2: TTS
            self._check_cancelled(project_id)
            await emit_pipeline_update(project_id, "tts_batching", "running")
            await emit_log(project_id, "INFO", "Step 1/5: Generating Voiceovers (TTS)...")
            await create_and_process_batches(project_id, scenes)
            await emit_pipeline_update(project_id, "tts_batching", "done")
            await emit_log(project_id, "SUCCESS", "Finished generating all voice batches.")

            # Step 3: Images
            self._check_cancelled(project_id)
            await emit_pipeline_update(project_id, "image_generation", "running")
            await emit_log(project_id, "INFO", "Step 2/5: Generating Cinematic Visuals (Imagen)...")
            await generate_images_for_project(project_id, scenes, proj.get("thumbnail_path"))
            await emit_pipeline_update(project_id, "image_generation", "done")
            await emit_log(project_id, "SUCCESS", "Finished generating all project images.")
            
            # Step 4: SFX Matching
            self._check_cancelled(project_id)
            await emit_pipeline_update(project_id, "sfx_matching", "running")
            await emit_log(project_id, "INFO", "Step 3/5: Matching SFX & Ambience metadata...")
            for i, scene in enumerate(scenes):
                self._check_cancelled(project_id)
                tag_sfx = scene.get("sound_effect_tag")
                await emit_log(project_id, "DEBUG", f"Matching Scene {i+1} SFX: {tag_sfx}", step="sfx_matching")
                await sfx_matcher.match_scene_sfx(project_id, scene["id"], tag_sfx, scene.get("bg_music_tag"), proj.get("genre_id"))
            await emit_pipeline_update(project_id, "sfx_matching", "done")
            await emit_log(project_id, "SUCCESS", "Audio metadata matching complete.")
            
            # Rehydrate scenes to get paths
            async with aiosqlite.connect(DB_PATH) as db:
                db.row_factory = aiosqlite.Row
                async with db.execute("SELECT * FROM scenes WHERE project_id = ? ORDER BY scene_order ASC", (project_id,)) as cursor:
                    scenes = [dict(r) for r in await cursor.fetchall()]
                    
            # Step 5: 3D Audio Mixing
            self._check_cancelled(project_id)
            await emit_pipeline_update(project_id, "audio_mix", "running")
            await emit_log(project_id, "INFO", "Step 4/5: Panning & 3D Spatial Mixing (Pedalboard)...")
            for i, scene in enumerate(scenes):
                self._check_cancelled(project_id)
                await emit_log(project_id, "DEBUG", f"Mixing 3D Audio for Scene {i+1}...", step="audio_mix")
                await spatial_mix_scene(project_id, scene)
            await emit_pipeline_update(project_id, "audio_mix", "done")
            await emit_log(project_id, "SUCCESS", "All scene audio tracks mixed and panned.")

            # Step 6: Video Assembly
            self._check_cancelled(project_id)
            await emit_pipeline_update(project_id, "video_assembly", "running")
            await emit_log(project_id, "INFO", "Step 5/5: Compiling Final Video (FFmpeg)...")
            await assemble_final_video(project_id, scenes)
            await emit_pipeline_update(project_id, "video_assembly", "done")
            
            await emit_log(project_id, "SUCCESS", "★ PRODUCTION COMPLETE! ★", detail=f"Output saved to: {proj.get('output_path')}")
            await self._set_project_status(project_id, "done")
            await emit_pipeline_update(project_id, "completion", "success")

        except asyncio.CancelledError:
            await self._set_project_status(project_id, "stopped")
            await emit_log(project_id, "WARN", "Pipeline was stopped by user.")
            await emit_pipeline_update(project_id, "completion", "stopped")
        except Exception as e:
            await self._set_project_status(project_id, "failed")
            await emit_log(project_id, "ERROR", f"Pipeline failed: {str(e)}")
            await emit_pipeline_update(project_id, "fatal", "failed")
        finally:
            # Cleanup
            self.active_tasks.pop(project_id, None)
            self._cancel_flags.pop(project_id, None)

    async def _set_project_status(self, project_id: str, status: str):
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("UPDATE projects SET status = ? WHERE id = ?", (status, project_id))
            await db.commit()

orchestrator = PipelineOrchestrator()
