# YouTube Automation Studio - Project Roadmap

This document outlines the current progress and breaks down the remaining features into structured, logical phases. This ensures all parts of the application (DB, Python Backend, React Frontend) for a specific feature work together before moving to the next.

---

## ✅ Phase 0: Project Foundation (COMPLETED)
*Laying the architectural groundwork for the application.*

- **Database Structure**: Defined SQLite schema (`001_initial.sql`), `aiosqlite` connection pool (`database.py`), and FastAPI Pydantic schemas (`models.py`).
- **FastAPI Core**: Established backend entry point (`main.py`), Socket.IO WebSocket manager for live updates (`socket_manager.py`), and config variables (`settings.py`, `model_limits.py`).
- **Electron Shell**: Built the Electron wrapper (`main.js`, `preload.js`) that automatically spawns and manages the Python FastAPI background process.
- **React Frontend Base**: Initialized Vite React app, configured Tailwind CSS using custom design tokens, integrated React Router (`App.jsx`), and built the general Layout Sidebar and Dashboard mockup (`Sidebar.jsx`, `Dashboard.jsx`).

---

## ✅ Phase 1: Core Content Management (COMPLETED)
*Building the CRUD endpoints and UI to manage Projects, API Keys, and Custom Profiles.*

- **API Key Manager Backend**: Implemented load balancing and quota tracking logic (`key_manager/pool.py`, `key_manager/quota.py`).
- **Backend Routers**: Added `routers/keys.py`, `routers/quota.py`, `routers/projects.py`, and `routers/profiles.py`.
- **React Stores**: Introduced Zustand state managers (`projectStore.js`, `quotaStore.js`).
- **React Pages**: Built `KeyManager.jsx` (for adding Gemini keys) and `ProfileEditor.jsx` (for defining genres/tones).

---

## ✅ Phase 2: Pipeline Orchestration & Script Generation (COMPLETED)
*Connecting the system to Google AI Studio to generate and store scripts.*

- **Pipeline Orchestrator Backend**: Scaffolded `pipeline/orchestrator.py` layout which will run generation tasks sequentially.
- **Script Generation Module**: Implemented `pipeline/script_gen.py` to prompt Gemini 2.5 Flash reliably for JSON script structures, dynamically using the key pool.
- **Backend Routers**: Built `routers/script.py` and `routers/pipeline.py` exposed to the frontend.
- **React Frontend**: Built `NewProject.jsx` (video wizard form) and `ScriptEditor.jsx` layout to let users review/modify the AI-generated script block visually.

---

## ✅ Phase 3: Text-to-Speech & Image Generation (COMPLETED)
*Handling the heavy AI lifting (Audio + Visuals).*

- [x] **TTS Processing**: Build `pipeline/tts_batcher.py`, `pipeline/tts_scheduler.py` and `pipeline/audio_splitter.py` to optimally call Gemini 2.5 Flash TTS while distributing quota.
- [x] **Image Generation**: Build routing logic for Imagen 4 Ultra vs Fast (`pipeline/image_router.py`, `pipeline/image_gen.py`).
- [x] **WebSocket Integration**: Connect frontend state to Socket.IO events (`pipeline:step_update`, `pipeline:log`) so users see real-time generation logs.
- [x] **React Frontend**: Build `PipelineTracker.jsx` logic to display step progress visually.

---

## ✅ Phase 4: Audio Mixing & Video Assembly (COMPLETED)
*Using local FFmpeg, Pydub, and Pedalboard to assemble the assets.*

- [x] **SFX Library Management**: Build logic to ingest, classify, and match SFX automatically (`sfx_library/manager.py`, `sfx_library/matcher.py`, `pipeline/sfx_matcher.py`).
- [x] **Backend Routers**: Add `routers/sfx.py`.
- [x] **3D Audio Mixing**: Implement `pipeline/audio_mixer.py` using Spotify pedalboard to add delays/reverbs and binaural panning per script directive per scene.
- [x] **Video Compilation**: Implement `pipeline/video_assembler.py` using `ffmpeg-python` to stitch images, zoom/pan transitions, and the 3D audio tracks together.
- [x] **React UI**: Develop `SFXLibrary.jsx` to upload/manage the offline soundboard.

---

## ✅ Phase 5: Polish & Deployment (COMPLETED)
*Finalizing UI behaviors and exporting the application.*

- [x] **Finalizing Dashboard**: Connect the Mocked Data on the Dashboard to live numbers pulled via REST.
- [x] **Testing**: Test full video pipeline end-to-end (Topic -> Final MP4).
- [x] **Electron Build**: Package the entire app into an executable using Electron builder.



The chilling true story of the Burari deaths in Delhi. What really happened to this family? 
make horror story short video in hindi