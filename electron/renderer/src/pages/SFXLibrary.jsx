import React, { useEffect, useState } from 'react';
import useSfxStore from '../store/sfxStore';
import useProfileStore from '../store/profileStore';

const SFXLibrary = () => {
    const { sfxList, fetchSfxList, uploadSfx, deleteSfx, loading } = useSfxStore();
    const { profiles, fetchProfiles } = useProfileStore();

    const [showModal, setShowModal] = useState(false);
    const [uploadData, setUploadData] = useState({
        filepath: '', title: '', genre: '', category: 'stinger', tags: ''
    });

    useEffect(() => {
        fetchSfxList();
        fetchProfiles();
    }, [fetchSfxList, fetchProfiles]);

    const handleUpload = async (e) => {
        e.preventDefault();
        try {
            const tagsArray = uploadData.tags.split(',').map(t => t.trim()).filter(t => t);
            await uploadSfx({
                ...uploadData,
                tags: tagsArray
            });
            setShowModal(false);
            setUploadData({ filepath: '', title: '', genre: '', category: 'stinger', tags: '' });
        } catch (err) { }
    };

    return (
        <div className="p-8 max-w-[1200px] mx-auto min-h-[calc(100vh-4rem)]">
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-on-surface">Offline Soundboard Library</h2>
                    <p className="text-sm text-on-surface-variant">Classify and maintain your locally sourced audio tracks for autonomous scene matching.</p>
                </div>
                <button 
                  onClick={() => setShowModal(true)}
                  className="bg-primary text-on-primary font-semibold px-4 py-2 rounded text-sm flex items-center gap-2 hover:scale-95 active:scale-90 transition-transform shadow-lg shadow-primary/20"
                >
                    <span className="material-symbols-outlined text-[18px]">upload</span>
                    Ingest Audio
                </button>
            </div>

            <div className="bg-surface-container rounded-lg border border-outline-variant/10 overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-surface-container-high text-on-surface-variant border-b border-outline-variant/10">
                        <tr>
                            <th className="px-6 py-4 font-semibold">Title</th>
                            <th className="px-6 py-4 font-semibold">Genre</th>
                            <th className="px-6 py-4 font-semibold">Category</th>
                            <th className="px-6 py-4 font-semibold">Tags</th>
                            <th className="px-6 py-4 font-semibold text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/10">
                        {loading ? (
                            <tr><td colSpan="5" className="text-center py-8 text-on-surface-variant">Loading SFX Library...</td></tr>
                        ) : sfxList.length === 0 ? (
                            <tr><td colSpan="5" className="text-center py-8 text-on-surface-variant">No sounds ingested yet. Add MP3/WAV files for AI matching.</td></tr>
                        ) : sfxList.map(s => (
                            <tr key={s.id} className="hover:bg-surface-container-high/50 transition-colors">
                                <td className="px-6 py-4 font-medium text-on-surface flex items-center gap-3">
                                    <span className="material-symbols-outlined text-primary text-[20px]">music_note</span>
                                    {s.title}
                                </td>
                                <td className="px-6 py-4 text-on-surface-variant capitalize">{s.genre}</td>
                                <td className="px-6 py-4 text-on-surface-variant capitalize">
                                    <span className="px-2 py-1 bg-surface-container-highest rounded text-xs">{s.category}</span>
                                </td>
                                <td className="px-6 py-4 font-mono text-xs text-secondary truncate max-w-[200px]">
                                    {JSON.parse(s.tags).join(', ')}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button onClick={() => deleteSfx(s.id)} className="text-error hover:text-error-container p-2 transition-colors">
                                        <span className="material-symbols-outlined text-[20px]">delete</span>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-surface-container-high rounded-xl p-6 w-full max-w-lg border border-outline-variant/30 shadow-2xl h-[80vh] flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-on-surface text-[17px]">Ingest Audio to Library</h3>
                            <button onClick={() => setShowModal(false)} className="text-on-surface-variant hover:text-on-surface">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <form onSubmit={handleUpload} className="flex-1 flex flex-col overflow-hidden">
                            <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">Local File Path</label>
                                    <input required type="text" className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface font-mono text-xs focus:outline-none focus:border-primary/50" value={uploadData.filepath} onChange={e => setUploadData({...uploadData, filepath: e.target.value})} placeholder="C:\Downloads\whoosh_01.mp3" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-on-surface-variant mb-1">Title</label>
                                        <input required type="text" className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50" value={uploadData.title} onChange={e => setUploadData({...uploadData, title: e.target.value})} placeholder="Heavy Metal Whoosh" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-on-surface-variant mb-1">Target Genre</label>
                                        <select required className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50" value={uploadData.genre} onChange={e => setUploadData({...uploadData, genre: e.target.value})}>
                                            <option value="" disabled>Select Profile...</option>
                                            <option value="global">Global (All Genres)</option>
                                            {profiles.map(p => (
                                                <option key={p.id} value={p.id}>{p.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">Classification Category</label>
                                    <select required className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50" value={uploadData.category} onChange={e => setUploadData({...uploadData, category: e.target.value})}>
                                        <option value="impact">Impact Hit</option>
                                        <option value="stinger">Stinger / Transition</option>
                                        <option value="vocal">Vocal Element</option>
                                        <option value="music">Background Music Track</option>
                                        <option value="ambience">Room Ambience</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">Theme Tags (comma separated)</label>
                                    <input type="text" className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50 font-mono text-xs" value={uploadData.tags} onChange={e => setUploadData({...uploadData, tags: e.target.value})} placeholder="cyberpunk, futuristic, heavy" />
                                </div>
                            </div>
                            <div className="pt-4 mt-2 border-t border-outline-variant/10 flex justify-end gap-3 bg-surface-container-high">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-on-surface-variant hover:text-on-surface">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm font-semibold bg-primary text-on-primary rounded hover:bg-primary/90">Ingest to Library</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SFXLibrary;
