CREATE TABLE projects (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    genre_id        TEXT NOT NULL,
    profile_id      TEXT NOT NULL,
    topic           TEXT NOT NULL,
    status          TEXT DEFAULT 'draft',
    target_duration INTEGER,
    scene_count     INTEGER,
    output_path     TEXT,
    thumbnail_path  TEXT,
    youtube_title   TEXT,
    youtube_desc    TEXT,
    youtube_tags    TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE scenes (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id          TEXT NOT NULL REFERENCES projects(id),
    scene_order         INTEGER NOT NULL,
    tts_text            TEXT,
    tts_voice           TEXT,
    tts_style           TEXT,
    image_prompt        TEXT,
    visual_effect       TEXT,
    transition          TEXT,
    sound_effect_tag    TEXT,
    audio_effect        TEXT,
    bg_music_tag        TEXT,
    duration_est        INTEGER,
    spatial_narration   TEXT,
    spatial_sfx         TEXT,
    spatial_bg          TEXT,
    image_path          TEXT,
    raw_audio_path      TEXT,
    audio_3d_path       TEXT,
    sfx_path            TEXT,
    bg_music_path       TEXT,
    status              TEXT DEFAULT 'pending'
);

CREATE TABLE tts_batches (
    id              TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL REFERENCES projects(id),
    batch_label     TEXT,
    voice           TEXT NOT NULL,
    style           TEXT NOT NULL,
    scene_ids       TEXT NOT NULL,
    joined_text     TEXT NOT NULL,
    raw_audio_path  TEXT,
    status          TEXT DEFAULT 'pending',
    api_key_id      TEXT REFERENCES api_keys(id),
    model           TEXT,
    tokens_used     INTEGER,
    created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE pipeline_steps (
    id              TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL REFERENCES projects(id),
    step_name       TEXT NOT NULL,
    step_order      INTEGER NOT NULL,
    status          TEXT DEFAULT 'pending',
    model           TEXT,
    api_key_id      TEXT REFERENCES api_keys(id),
    quota_used      INTEGER DEFAULT 0,
    started_at      TEXT,
    finished_at     TEXT,
    error_msg       TEXT,
    retry_count     INTEGER DEFAULT 0
);

CREATE TABLE pipeline_logs (
    id              TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL REFERENCES projects(id),
    step_name       TEXT,
    level           TEXT NOT NULL,
    message         TEXT NOT NULL,
    detail          TEXT,
    timestamp       TEXT DEFAULT (datetime('now'))
);

CREATE TABLE api_keys (
    id              TEXT PRIMARY KEY,
    label           TEXT NOT NULL,
    api_key         TEXT NOT NULL,
    enabled         INTEGER DEFAULT 1,
    notes           TEXT,
    added_at        TEXT DEFAULT (datetime('now')),
    last_used       TEXT
);

CREATE TABLE quota_usage (
    key_id          TEXT NOT NULL REFERENCES api_keys(id),
    model           TEXT NOT NULL,
    date            TEXT NOT NULL,
    req_count       INTEGER DEFAULT 0,
    PRIMARY KEY (key_id, model, date)
);

CREATE TABLE sfx (
    id              TEXT PRIMARY KEY,
    filename        TEXT NOT NULL,
    filepath        TEXT NOT NULL,
    title           TEXT NOT NULL,
    duration_ms     INTEGER,
    file_size       INTEGER,
    format          TEXT,
    sample_rate     INTEGER,
    genre           TEXT,
    category        TEXT,
    tags            TEXT,
    source_url      TEXT,
    source_name     TEXT,
    license         TEXT,
    waveform        TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    last_used       TEXT,
    use_count       INTEGER DEFAULT 0
);

CREATE TABLE sfx_genre_map (
    sfx_id          TEXT NOT NULL REFERENCES sfx(id),
    genre_id        TEXT NOT NULL,
    relevance       REAL DEFAULT 1.0,
    PRIMARY KEY (sfx_id, genre_id)
);

CREATE TABLE sfx_scene_map (
    id              TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL,
    scene_id        INTEGER NOT NULL,
    sfx_id          TEXT NOT NULL REFERENCES sfx(id),
    role            TEXT NOT NULL,
    volume          REAL DEFAULT 1.0,
    offset_ms       INTEGER DEFAULT 0
);

CREATE TABLE scene_audio_mix (
    id              TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL,
    scene_id        INTEGER NOT NULL,
    narration_path  TEXT,
    sfx_path        TEXT,
    bg_music_path   TEXT,
    output_path     TEXT,
    pan_config      TEXT,
    reverb_config   TEXT,
    binaural        INTEGER DEFAULT 0,
    status          TEXT DEFAULT 'pending'
);

CREATE TABLE profiles (
    id                  TEXT PRIMARY KEY,
    label               TEXT NOT NULL,
    icon                TEXT,
    description         TEXT,
    system_prompt       TEXT,
    tone                TEXT,
    scene_count_min     INTEGER DEFAULT 8,
    scene_count_max     INTEGER DEFAULT 12,
    target_dur_min      INTEGER DEFAULT 60,
    target_dur_max      INTEGER DEFAULT 90,
    default_voice       TEXT,
    default_style       TEXT,
    image_style         TEXT,
    negative_prompt     TEXT,
    thumbnail_style     TEXT,
    bg_music_style      TEXT,
    default_sfx_effect  TEXT,
    spatial_defaults    TEXT,
    title_template      TEXT,
    tags_template       TEXT,
    is_custom           INTEGER DEFAULT 0,
    created_at          TEXT DEFAULT (datetime('now'))
);

CREATE TABLE profile_character_voices (
    id              TEXT PRIMARY KEY,
    profile_id      TEXT NOT NULL REFERENCES profiles(id),
    label           TEXT NOT NULL,
    voice           TEXT NOT NULL,
    style           TEXT
);
