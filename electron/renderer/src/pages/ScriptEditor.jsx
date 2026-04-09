import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import usePipelineStore from '../store/pipelineStore';
import api from '../utils/api';

const ScriptEditor = () => {
    const { id } = useParams();
    const { state } = useLocation();
    const navigate = useNavigate();
    const { generateScript, activeScript, scriptLoading, startPipeline, setActiveScript } = usePipelineStore();
    const [proj, setProj] = useState(state?.proj || null);
    const [viewMode, setViewMode] = useState('visual');
    const [rawText, setRawText] = useState('');

    useEffect(() => {
        if (!proj) {
            api.get(`/projects/${id}`)
                .then(res => setProj(res.data))
                .catch(err => console.error("Failed to load project", err));
        }
    }, [id, proj]);

    const handleGenerate = async () => {
        if (!proj) {
            alert("Project data is still loading... please wait a moment.");
            return;
        }
        try {
            await generateScript(id, proj.topic, proj.profile_id, proj.scene_count || 10, proj.target_duration || 60);
        } catch (err) {
            const msg = err.response?.data?.detail || err.message || "Failed to communicate with AI Backend.";
            alert(`Generation Error: ${msg}\n\nPlease check your Key Manager to ensure you have an active Gemini API key.`);
        }
    };

    const handleDelete = async () => {
        if (confirm("Are you sure you want to permanently delete this draft project?")) {
            try {
                await api.delete(`/projects/${id}`);
                navigate('/dashboard');
            } catch (err) {
                alert("Failed to delete project.");
            }
        }
    };

    const handleStartPipeline = async () => {
        if (!activeScript) return;
        // The backend pipeline currently reads scenes from DB.
        // We will pass the JSON during the start call so orchestrator can intercept it.
        try {
            await api.post(`/script/save`, { project_id: id, script_data: activeScript });
        } catch (e) {
            console.warn("Script save might not be strictly required if orchestrator takes inline.", e);
        }
        await startPipeline(id);
        navigate(`/tracker/${id}`);
    };

    const toggleViewMode = () => {
        if (viewMode === 'visual') {
            setRawText(activeScript ? JSON.stringify(activeScript, null, 2) : '');
            setViewMode('raw');
        } else {
            try {
                const parsed = JSON.parse(rawText);
                setActiveScript(parsed);
                setViewMode('visual');
            } catch (e) {
                alert("Invalid JSON format! Please fix syntax errors before switching views.");
            }
        }
    };

    const loadSampleTemplate = () => {
        const sample = {
            meta: { title: "Sample Video", description: "Sample", thumbnail_prompt: "dark moody text", tags: ["horror"] },
            scenes: [
                {
                    tts: { text: "This is a sample script.", voice: "en-US-Journey-F", style: "" },
                    visuals: { image_prompt: "Cinematic shot of a dark room.", visual_effect: "zoom", transition: "fade" },
                    audio: { sound_effect: "heartbeat.mp3", bg_music: "ambient_horror.mp3" },
                    duration_estimate: 8
                }
            ]
        };
        setActiveScript(sample);
        setRawText(JSON.stringify(sample, null, 2));
        setViewMode('raw');
    };

    return (
        <div className="p-8 max-w-[1400px] mx-auto min-h-[calc(100vh-4rem)] flex flex-col">
            <div className="flex justify-between items-end mb-6">
                <div>
                    <div className="flex gap-2 mb-2">
                        <button onClick={() => navigate('/dashboard')} className="text-xs font-bold text-on-surface-variant hover:text-primary transition flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">arrow_back</span>Back</button>
                        <button onClick={handleDelete} className="text-xs font-bold text-error/70 hover:text-error transition flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">delete</span>Delete Project</button>
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight text-on-surface">{proj?.title || 'Script Editor'}</h2>
                    <p className="text-sm text-on-surface-variant">Review and edit the AI generated script before pushing to the pipeline.</p>
                </div>
                <div className="flex gap-4">
                    <button 
                        onClick={handleGenerate} 
                        disabled={scriptLoading}
                        className={`font-semibold px-4 py-2 rounded text-sm flex items-center gap-2 shadow-lg transition-transform hover:scale-95 ${scriptLoading ? 'bg-surface-container-highest text-on-surface-variant' : 'bg-secondary text-on-secondary shadow-secondary/20'}`}
                    >
                        <span className="material-symbols-outlined text-[18px]">temp_preferences_custom</span>
                        {scriptLoading ? 'Generating...' : 'Generate with Gemini'}
                    </button>

                    <button 
                        onClick={toggleViewMode} 
                        disabled={scriptLoading}
                        className="font-semibold px-4 py-2 rounded text-sm flex items-center gap-2 transition-transform bg-surface-container hover:bg-surface-container-high border border-outline-variant/10"
                    >
                        <span className="material-symbols-outlined text-[18px]">{viewMode === 'visual' ? 'code' : 'visibility'}</span>
                        {viewMode === 'visual' ? 'Edit Raw JSON' : 'Back to Visuals'}
                    </button>

                    <button 
                        onClick={handleStartPipeline}
                        disabled={!activeScript}
                        className={`font-bold px-4 py-2 rounded text-sm flex items-center gap-2 transition-transform ${activeScript ? 'bg-primary text-on-primary shadow-lg shadow-primary/20 hover:scale-95' : 'bg-surface-container-highest text-on-surface-variant cursor-not-allowed'}`}
                    >
                        Push to Production
                        <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                    </button>
                </div>
            </div>

            <div className="flex-1 bg-surface-container rounded-lg border border-outline-variant/10 overflow-hidden flex shadow-xl">
                {scriptLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
                        <p className="text-on-surface-variant font-medium tracking-widest uppercase text-xs animate-pulse">Consulting Gemini 2.5 Flash...</p>
                    </div>
                ) : !activeScript ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                        <span className="material-symbols-outlined text-6xl text-surface-container-highest mb-4">description</span>
                        <p className="text-on-surface-variant mb-6">No script generated yet. Click "Generate with Gemini" to begin.</p>
                        <button onClick={loadSampleTemplate} className="text-xs text-primary font-bold hover:underline mb-2">Load Example JSON Format</button>
                    </div>
                ) : viewMode === 'raw' ? (
                    <div className="flex-1 flex flex-col p-4">
                        <textarea 
                            className="flex-1 w-full bg-surface-container-lowest text-on-surface border border-outline-variant/20 rounded-lg p-4 font-mono text-[13px] resize-none focus:outline-none focus:border-primary/50"
                            value={rawText}
                            onChange={(e) => setRawText(e.target.value)}
                        />
                    </div>
                ) : (
                    <div className="flex-1 overflow-y-auto p-8 space-y-8">
                        {/* Meta */}
                        <div className="bg-surface-container-low p-6 rounded border border-outline-variant/10">
                            <h3 className="font-bold text-lg mb-2">Video Metadata</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant">Title</label>
                                    <p className="text-primary font-medium">{activeScript.meta.title}</p>
                                </div>
                                <div>
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant">Tags</label>
                                    <p className="text-sm">{activeScript.meta.tags?.join(', ')}</p>
                                </div>
                                <div className="col-span-2">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant">Thumbnail Prompt</label>
                                    <p className="text-on-surface-variant italic text-sm border-l-2 border-primary/50 pl-3 py-1 bg-surface-container-lowest">{activeScript.meta.thumbnail_prompt}</p>
                                </div>
                            </div>
                        </div>

                        {/* Scenes */}
                        <div className="space-y-4">
                            <h3 className="font-bold text-lg">Scenes Layout</h3>
                            {activeScript.scenes?.map((scene, i) => (
                                <div key={i} className="flex bg-surface-container-lowest border border-outline-variant/10 rounded-lg overflow-hidden group">
                                    <div className="w-12 bg-surface-container flex items-center justify-center font-bold text-on-surface-variant border-r border-outline-variant/10">
                                        {i+1}
                                    </div>
                                    <div className="p-4 flex-1 grid grid-cols-12 gap-6">
                                        <div className="col-span-7 space-y-2">
                                            <div className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-sm text-secondary">record_voice_over</span>
                                                <span className="text-xs font-bold uppercase text-on-surface-variant">Narration</span>
                                            </div>
                                            <p className="text-on-surface font-medium border-l border-outline-variant/20 pl-3">{scene.tts.text}</p>
                                        </div>
                                        <div className="col-span-5 space-y-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="material-symbols-outlined text-sm text-tertiary">image</span>
                                                    <span className="text-xs font-bold uppercase text-on-surface-variant">Visuals</span>
                                                </div>
                                                <p className="text-[11px] text-on-surface-variant italic">{scene.visuals.image_prompt}</p>
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="material-symbols-outlined text-sm text-primary">graphic_eq</span>
                                                    <span className="text-xs font-bold uppercase text-on-surface-variant">Audio</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="bg-surface-container-high px-2 py-0.5 rounded text-[10px] font-mono text-primary truncate max-w-[120px]">{scene.audio.sound_effect}</span>
                                                    <span className="bg-surface-container-high px-2 py-0.5 rounded text-[10px] font-mono text-secondary truncate max-w-[120px]">{scene.audio.bg_music}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-16 bg-surface-container-low flex flex-col items-center justify-center font-mono text-xs text-on-surface-variant border-l border-outline-variant/10 gap-1">
                                        <span className="material-symbols-outlined text-[16px]">schedule</span>
                                        {scene.duration_estimate}s
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ScriptEditor;
