import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useProfileStore from '../store/profileStore';
import useProjectStore from '../store/projectStore';

const NewProject = () => {
    const navigate = useNavigate();
    const { profiles, fetchProfiles } = useProfileStore();
    const { createProject } = useProjectStore();
    
    const [title, setTitle] = useState('');
    const [topic, setTopic] = useState('');
    const [profileId, setProfileId] = useState('');
    const [sceneCount, setSceneCount] = useState(10);
    const [targetDuration, setTargetDuration] = useState(60);

    useEffect(() => {
        fetchProfiles();
    }, [fetchProfiles]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const proj = await createProject({
                title,
                topic,
                profile_id: profileId,
                genre_id: profileId,
                scene_count: sceneCount,
                target_duration: targetDuration,
                status: 'draft'
            });
            // Navigate to script editor
            navigate(`/script-editor/${proj.id}`, { state: { proj } });
        } catch (error) {
            console.error("Failed to create project");
        }
    };

    return (
        <div className="p-8 max-w-4xl mx-auto min-h-[calc(100vh-4rem)]">
            <h2 className="text-2xl font-bold tracking-tight text-on-surface mb-2">New Video Project</h2>
            <p className="text-sm text-on-surface-variant mb-8">Setup your creative direction and prompt parameters for Gemini.</p>
            
            <form onSubmit={handleSubmit} className="bg-surface-container rounded-lg p-6 border border-outline-variant/10 shadow-xl space-y-6">
                <div>
                    <label className="block text-sm font-semibold text-on-surface mb-2">Internal Project Title</label>
                    <input required type="text" className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-4 py-3 text-on-surface focus:outline-none focus:border-primary/50" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. History of Rome - Episode 1" />
                </div>
                
                <div>
                    <label className="block text-sm font-semibold text-on-surface mb-2">Content Topic / Core Idea</label>
                    <textarea required rows={4} className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-4 py-3 text-on-surface focus:outline-none focus:border-primary/50 resize-none" value={topic} onChange={e => setTopic(e.target.value)} placeholder="A terrifying ghost encounter at 3AM in an abandoned hospital..." />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-semibold text-on-surface mb-2">Creative Profile (Genre)</label>
                        <select required className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-4 py-3 text-on-surface focus:outline-none focus:border-primary/50" value={profileId} onChange={e => setProfileId(e.target.value)}>
                            <option value="" disabled>Select a profile...</option>
                            {profiles.map(p => (
                                <option key={p.id} value={p.id}>{p.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-4 border-t border-outline-variant/10">
                    <div>
                        <label className="block text-sm font-semibold text-on-surface mb-2">Target Scene Count: {sceneCount}</label>
                        <input type="range" min="5" max="30" value={sceneCount} onChange={e => setSceneCount(Number(e.target.value))} className="w-full accent-primary" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-on-surface mb-2">Est Duration (sec): {targetDuration}</label>
                        <input type="range" min="30" max="180" step="15" value={targetDuration} onChange={e => setTargetDuration(Number(e.target.value))} className="w-full accent-primary" />
                    </div>
                </div>

                <div className="flex justify-end mt-8">
                    <button type="submit" className="bg-primary text-on-primary font-bold px-6 py-3 rounded flex items-center gap-2 hover:scale-95 active:scale-90 transition-transform shadow-lg shadow-primary/20">
                        Continue to Script Generation
                        <span className="material-symbols-outlined">arrow_forward</span>
                    </button>
                </div>
            </form>
        </div>
    );
};

export default NewProject;
