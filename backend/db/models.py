from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class ProjectBase(BaseModel):
    title: str
    genre_id: str
    profile_id: str
    topic: str
    status: Optional[str] = "draft"
    target_duration: Optional[int] = None
    scene_count: Optional[int] = None
    output_path: Optional[str] = None
    thumbnail_path: Optional[str] = None
    youtube_title: Optional[str] = None
    youtube_desc: Optional[str] = None
    youtube_tags: Optional[str] = None

class ProjectCreate(ProjectBase):
    pass

class Project(ProjectBase):
    id: str
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class SceneBase(BaseModel):
    project_id: str
    scene_order: int
    tts_text: Optional[str] = None
    tts_voice: Optional[str] = None
    tts_style: Optional[str] = None
    image_prompt: Optional[str] = None
    visual_effect: Optional[str] = None
    transition: Optional[str] = None
    sound_effect_tag: Optional[str] = None
    audio_effect: Optional[str] = None
    bg_music_tag: Optional[str] = None
    duration_est: Optional[int] = None
    spatial_narration: Optional[str] = None
    spatial_sfx: Optional[str] = None
    spatial_bg: Optional[str] = None
    image_path: Optional[str] = None
    raw_audio_path: Optional[str] = None
    audio_3d_path: Optional[str] = None
    sfx_path: Optional[str] = None
    bg_music_path: Optional[str] = None
    status: Optional[str] = 'pending'

class Scene(SceneBase):
    id: int

class ApiKeyBase(BaseModel):
    label: str
    api_key: str
    enabled: Optional[int] = 1
    notes: Optional[str] = None

class ApiKeyCreate(ApiKeyBase):
    pass

class ApiKey(ApiKeyBase):
    id: str
    added_at: Optional[str] = None
    last_used: Optional[str] = None

class SfxBase(BaseModel):
    filename: str
    filepath: str
    title: str
    duration_ms: Optional[int] = None
    file_size: Optional[int] = None
    format: Optional[str] = None
    sample_rate: Optional[int] = None
    genre: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    source_url: Optional[str] = None
    source_name: Optional[str] = None
    license: Optional[str] = None
    waveform: Optional[str] = None
    use_count: Optional[int] = 0

class Sfx(SfxBase):
    id: str
    created_at: Optional[str] = None
    last_used: Optional[str] = None

class ProfileBase(BaseModel):
    label: str
    icon: Optional[str] = None
    description: Optional[str] = None
    system_prompt: Optional[str] = None
    tone: Optional[str] = None
    scene_count_min: Optional[int] = 8
    scene_count_max: Optional[int] = 12
    target_dur_min: Optional[int] = 60
    target_dur_max: Optional[int] = 90
    default_voice: Optional[str] = None
    default_style: Optional[str] = None
    image_style: Optional[str] = None
    negative_prompt: Optional[str] = None
    thumbnail_style: Optional[str] = None
    bg_music_style: Optional[str] = None
    default_sfx_effect: Optional[str] = None
    spatial_defaults: Optional[str] = None
    title_template: Optional[str] = None
    tags_template: Optional[str] = None
    is_custom: Optional[int] = 0

class ProfileCreate(ProfileBase):
    pass

class Profile(ProfileBase):
    id: str
    created_at: Optional[str] = None
