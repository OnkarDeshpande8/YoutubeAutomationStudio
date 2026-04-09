import React, { useEffect, useState } from 'react';
import useProfileStore from '../store/profileStore';

const ProfileEditor = () => {
    const { profiles, fetchProfiles, addProfile, updateProfile, deleteProfile, loading } = useProfileStore();
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [newProfile, setNewProfile] = useState({
        label: '', icon: 'movie', tone: '', system_prompt: ''
    });

    useEffect(() => {
        fetchProfiles();
    }, [fetchProfiles]);

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await updateProfile(editingId, newProfile);
            } else {
                await addProfile(newProfile);
            }
            setShowModal(false);
            setEditingId(null);
            setNewProfile({ label: '', icon: 'movie', tone: '', system_prompt: '' });
        } catch (err) { }
    };

    const handleEdit = (p) => {
        if (!p.is_custom) {
            alert("System defaults cannot be edited. Create a custom profile instead.");
            return;
        }
        setNewProfile({ label: p.label, icon: p.icon, tone: p.tone, system_prompt: p.system_prompt });
        setEditingId(p.id);
        setShowModal(true);
    };

    return (
        <div className="p-8 space-y-8 max-w-[1200px] mx-auto min-h-[calc(100vh-4rem)] relative z-10">
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-on-surface">Story Profiles</h2>
                    <p className="text-sm text-on-surface-variant">Presets defining script tones, system prompts, visual aesthetics, and sound engineering logic.</p>
                </div>
                <button 
                  onClick={() => {
                      setEditingId(null);
                      setNewProfile({ label: '', icon: 'movie', tone: '', system_prompt: '' });
                      setShowModal(true);
                  }}
                  className="bg-secondary text-on-secondary font-semibold px-4 py-2 rounded text-sm flex items-center gap-2 hover:scale-95 active:scale-90 transition-transform shadow-lg shadow-secondary/20"
                >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Create Profile
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? <p className="text-on-surface-variant">Loading...</p> : null}
                {profiles.map(p => (
                    <div key={p.id} className="bg-surface-container p-5 rounded-lg border border-outline-variant/10 hover:border-primary/20 transition-all flex flex-col justify-between h-56 relative group">
                        <div>
                            <div className="flex justify-between items-start mb-3">
                                <span className="p-3 bg-surface-container-highest rounded text-on-surface-variant">
                                    <span className="material-symbols-outlined">{p.icon || 'video_camera'}</span>
                                </span>
                                {p.is_custom === 1 && (
                                     <button onClick={() => deleteProfile(p.id)} className="opacity-0 group-hover:opacity-100 text-error hover:bg-error/10 p-1.5 rounded transition">
                                         <span className="material-symbols-outlined text-[18px]">delete</span>
                                     </button>
                                )}
                            </div>
                            <h3 className="font-bold text-on-surface text-lg mb-1">{p.label}</h3>
                            <p className="text-xs text-on-surface-variant line-clamp-2">{p.tone}</p>
                        </div>
                        <div className="pt-4 border-t border-outline-variant/10 flex justify-between items-center">
                            <span className="text-[10px] text-on-surface-variant uppercase font-bold tracking-widest">{p.is_custom ? 'Custom' : 'System Default'}</span>
                            <button onClick={() => handleEdit(p)} className="text-xs font-bold text-primary hover:underline">Edit Prompt</button>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-surface-container-high rounded-xl p-6 w-full max-w-2xl border border-outline-variant/30 shadow-2xl h-[80vh] flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-bold text-on-surface text-[17px]">{editingId ? 'Edit Creative Profile' : 'Create Creative Profile'}</h3>
                        <button onClick={() => { setShowModal(false); setEditingId(null); }} className="text-on-surface-variant hover:text-on-surface">
                            <span className="material-symbols-outlined">close</span>
                        </button>
                        </div>
                        <form onSubmit={handleSave} className="flex-1 flex flex-col overflow-hidden">
                            <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-on-surface-variant mb-1">Genre Label</label>
                                        <input required type="text" className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50" value={newProfile.label} onChange={e => setNewProfile({...newProfile, label: e.target.value})} placeholder="Cyberpunk History" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-on-surface-variant mb-1">Icon string</label>
                                        <input type="text" className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50" value={newProfile.icon} onChange={e => setNewProfile({...newProfile, icon: e.target.value})} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">Pacing and Tone</label>
                                    <input required type="text" className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50" value={newProfile.tone} onChange={e => setNewProfile({...newProfile, tone: e.target.value})} placeholder="Fast-paced, neon glowing, mysterious..." />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">Director's System Prompt</label>
                                    <textarea required rows={8} className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50 resize-none font-mono text-[13px]" value={newProfile.system_prompt} onChange={e => setNewProfile({...newProfile, system_prompt: e.target.value})} placeholder="You are a seasoned blockbuster director scripting an AI generated short film..." />
                                </div>
                            </div>
                            <div className="pt-4 mt-2 border-t border-outline-variant/10 flex justify-end gap-3 z-10 bg-surface-container-high">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-on-surface-variant hover:text-on-surface">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm font-semibold bg-primary text-on-primary rounded hover:bg-primary/90">Save Profile</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfileEditor;
