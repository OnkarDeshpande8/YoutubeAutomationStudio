import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import usePipelineStore from '../store/pipelineStore';
import api from '../utils/api';

const PipelineTracker = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { logs, steps, connectSocket, disconnectSocket, startPipeline, stopPipeline, restartPipeline } = usePipelineStore();
    const logsEndRef = useRef(null);
    const [project, setProject] = useState(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [pipelineStatus, setPipelineStatus] = useState('pending'); // running | stopped | done | failed | pending
    const [isStarting, setIsStarting] = useState(false);

    useEffect(() => {
        connectSocket(id);
        // Fetch project info
        api.get(`/projects/${id}`)
            .then(res => {
                setProject(res.data);
                // Set pipeline status based on the actual project status from backend (not reset state)
                setPipelineStatus(res.data.status || 'pending');
            })
            .catch(err => console.error("Failed to load project", err));
        return () => disconnectSocket();
    }, [id, connectSocket, disconnectSocket]);

    // Track pipeline status from steps ONLY during active pipeline execution
    useEffect(() => {
        if (!project) return;
        
        // If backend says 'running' but no steps are actually running and no logs exist, 
        // it's a stale status - override it to 'pending'
        const hasActiveSteps = Object.values(steps).some(s => s === 'running');
        const hasAnyLogs = logs && logs.length > 0;
        
        if (project.status === 'running' && !hasActiveSteps && !hasAnyLogs) {
            // Status is stale, reset to pending
            setPipelineStatus('pending');
            return;
        }
        
        // Only update status from steps if project is actually running
        if (project.status === 'running') {
            if (steps.completion === 'success') {
                setPipelineStatus('done');
            } else if (Object.values(steps).some(s => s === 'failed')) {
                setPipelineStatus('failed');
            } else if (hasActiveSteps) {
                setPipelineStatus('running');
            }
        } else {
            // Use project status if not running
            setPipelineStatus(project.status);
        }
    }, [steps, project, logs]);

    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    const handleStop = async () => {
        try {
            await stopPipeline(id);
            setPipelineStatus('stopped');
        } catch (e) {
            console.error("Failed to stop pipeline", e);
        }
    };

    const handleRestart = async () => {
        try {
            setPipelineStatus('running');
            await restartPipeline(id);
        } catch (e) {
            console.error("Failed to restart pipeline", e);
        }
    };

    const handleDelete = async () => {
        try {
            await api.delete(`/projects/${id}`);
            navigate('/dashboard');
        } catch (e) {
            console.error("Failed to delete project", e);
        }
    };

    const handleOpenFolder = async () => {
        // Try to open the output folder via backend
        try {
            await api.post(`/projects/${id}/open-output`);
        } catch (e) {
            alert("Output folder not available yet.");
        }
    };

    const getStatusIcon = (status) => {
        switch(status) {
            case 'running': return <span className="material-symbols-outlined text-primary animate-spin">refresh</span>;
            case 'done': return <span className="material-symbols-outlined text-green-400">check_circle</span>;
            case 'failed': return <span className="material-symbols-outlined text-error">error</span>;
            default: return <span className="material-symbols-outlined text-on-surface-variant">radio_button_unchecked</span>;
        }
    };

    const getStepColor = (status) => {
        if (status === 'running') return 'border-primary bg-primary/5';
        if (status === 'done') return 'border-green-400/50 bg-green-400/5';
        if (status === 'failed') return 'border-error bg-error/10';
        return 'border-outline-variant/10 bg-surface-container-low';
    };

    const stepOrder = [
        { key: 'tts_batching', label: '1. Text-to-Speech Generation' },
        { key: 'image_generation', label: '2. Visual Synthesis (Imagen)' },
        { key: 'sfx_matching', label: '3. SFX / Music Matching' },
        { key: 'audio_mix', label: '4. 3D Spatial Audio Mix' },
        { key: 'video_assembly', label: '5. Video Assembly & Render' }
    ];

    const getOverallStatusBadge = () => {
        switch (pipelineStatus) {
            case 'running':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
                        Running
                    </span>
                );
            case 'stopped':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                        <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
                        Stopped
                    </span>
                );
            case 'done':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-500/10 text-green-400 border border-green-500/20">
                        <span className="material-symbols-outlined text-[13px]">check_circle</span>
                        Complete
                    </span>
                );
            case 'failed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-error/10 text-error border border-error/20">
                        <span className="material-symbols-outlined text-[13px]">error</span>
                        Failed
                    </span>
                );
            default: return null;
        }
    };

    return (
        <div className="p-8 max-w-[1400px] mx-auto min-h-[calc(100vh-4rem)] flex flex-col">
            {/* Top Navigation & Controls Bar */}
            <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                    {/* Left: Back + Project info */}
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={() => navigate('/dashboard')} 
                            className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high border border-outline-variant/10 transition-all hover:scale-95 active:scale-90"
                            title="Back to Dashboard"
                        >
                            <span className="material-symbols-outlined text-on-surface-variant">arrow_back</span>
                        </button>
                        {project?.status === 'draft' || project?.status === 'pending' || project?.status === 'failed' ? (
                            <button 
                                onClick={() => startPipeline(id)}
                                className="flex items-center gap-2 px-5 p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-all font-medium shadow-lg shadow-indigo-500/20"
                            >
                                <span className="material-symbols-outlined text-sm">play_arrow</span>
                                Start Production
                            </button>
                        ) : null}
                        
                        <div>
                            <div className="flex items-center gap-3">
                                <h2 className="text-2xl font-bold tracking-tight text-on-surface">
                                    {project?.title || 'Pipeline Tracker'}
                                </h2>
                                {getOverallStatusBadge()}
                            </div>
                            <p className="text-sm text-on-surface-variant">Monitor live execution of AI generators and assets rendering.</p>
                        </div>
                    </div>

                    {/* Right: Action Buttons */}
                    <div className="flex items-center gap-3">
                        {/* Edit Script */}
                        <button
                            onClick={() => navigate(`/script-editor/${id}`)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-on-surface-variant bg-surface-container hover:bg-surface-container-high border border-outline-variant/10 transition-all hover:scale-95"
                            title="Edit Script"
                        >
                            <span className="material-symbols-outlined text-[18px]">edit_note</span>
                            Edit Script
                        </button>

                        {/* Stop Pipeline */}
                        {(pipelineStatus === 'running') && (
                            <button
                                onClick={handleStop}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold text-yellow-400 bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/20 transition-all hover:scale-95"
                                title="Stop Pipeline"
                            >
                                <span className="material-symbols-outlined text-[18px]">stop_circle</span>
                                Stop
                            </button>
                        )}

                        {/* Restart Pipeline */}
                        {(pipelineStatus === 'stopped' || pipelineStatus === 'failed') && (
                            <button
                                onClick={handleRestart}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 transition-all hover:scale-95"
                                title="Restart Pipeline"
                            >
                                <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                                Restart
                            </button>
                        )}

                        {/* Delete Project */}
                        <div className="relative">
                            <button
                                onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-error/70 hover:text-error bg-surface-container hover:bg-error/10 border border-outline-variant/10 hover:border-error/20 transition-all hover:scale-95"
                                title="Delete Project"
                            >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>

                            {/* Delete Confirmation Popover */}
                            {showDeleteConfirm && (
                                <div className="absolute right-0 top-full mt-2 w-72 bg-surface-container-high rounded-xl border border-error/20 shadow-2xl shadow-black/50 p-4 z-50">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="material-symbols-outlined text-error">warning</span>
                                        <p className="text-sm font-bold text-on-surface">Delete this project?</p>
                                    </div>
                                    <p className="text-xs text-on-surface-variant mb-4">This will permanently delete the project and all associated assets. This action cannot be undone.</p>
                                    <div className="flex justify-end gap-2">
                                        <button 
                                            onClick={() => setShowDeleteConfirm(false)}
                                            className="px-3 py-1.5 text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            onClick={handleDelete}
                                            className="px-3 py-1.5 text-xs font-bold bg-error text-on-error rounded hover:bg-error/80 transition-colors"
                                        >
                                            Delete Permanently
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
                {/* Steps Overview */}
                <div className="lg:col-span-4 space-y-4">
                    {stepOrder.map(s => (
                        <div key={s.key} className={`p-4 rounded-lg border flex items-center gap-4 transition-colors ${getStepColor(steps[s.key])}`}>
                            {getStatusIcon(steps[s.key])}
                            <span className={`font-semibold ${steps[s.key] === 'pending' ? 'text-on-surface-variant' : 'text-on-surface'}`}>
                                {s.label}
                            </span>
                        </div>
                    ))}

                    {steps.completion === 'success' && (
                        <div className="mt-8 p-6 bg-gradient-to-br from-green-500/20 to-emerald-600/20 rounded-xl border border-green-500/30 text-center">
                            <span className="material-symbols-outlined text-4xl text-green-400 mb-2">celebration</span>
                            <h3 className="text-xl font-bold text-white mb-1">Render Complete!</h3>
                            <button 
                                onClick={handleOpenFolder}
                                className="mt-4 bg-green-500 text-white font-bold px-6 py-2 rounded-lg hover:bg-green-400 transition-colors"
                            >
                                Open Output Folder
                            </button>
                        </div>
                    )}

                    {pipelineStatus === 'stopped' && (
                        <div className="mt-4 p-4 bg-yellow-500/10 rounded-xl border border-yellow-500/20 text-center">
                            <span className="material-symbols-outlined text-2xl text-yellow-400 mb-1">pause_circle</span>
                            <p className="text-sm font-semibold text-yellow-400">Pipeline Stopped</p>
                            <p className="text-xs text-on-surface-variant mt-1">Click Restart to resume or go back to edit the script.</p>
                        </div>
                    )}
                </div>

                {/* Live Console Logs */}
                <div className="lg:col-span-8 bg-[#0a0a0a] rounded-lg border border-outline-variant/20 overflow-hidden flex flex-col font-mono text-xs">
                    <div className="bg-surface-container-high px-4 py-2 border-b border-outline-variant/20 flex justify-between items-center text-on-surface-variant font-sans font-semibold">
                        <div className="flex items-center gap-3">
                            <span>Terminal Output</span>
                            <span className="text-[10px] font-mono text-on-surface-variant/60">{logs.length} entries</span>
                        </div>
                        <div className="flex gap-2">
                            <div className="w-3 h-3 rounded-full bg-error"></div>
                            <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                            <div className="w-3 h-3 rounded-full bg-green-400"></div>
                        </div>
                    </div>
                    <div className="flex-1 p-4 overflow-y-auto space-y-2 h-[600px] scrollbar-thin scrollbar-thumb-surface-container-highest">
                        {logs.length === 0 && (
                            <div className="flex items-center justify-center h-full text-on-surface-variant/50">
                                <div className="text-center">
                                    <span className="material-symbols-outlined text-3xl mb-2">terminal</span>
                                    <p>Waiting for pipeline output...</p>
                                </div>
                            </div>
                        )}
                        {logs.map((log, i) => (
                            <div key={i} className="flex gap-3">
                                <span className="text-on-surface-variant/50 shrink-0">[{log.timestamp || new Date().toLocaleTimeString()}]</span>
                                <span className={`font-semibold shrink-0 ${
                                    log.level === 'INFO' ? 'text-blue-400' :
                                    log.level === 'WARN' ? 'text-yellow-400' :
                                    log.level === 'ERROR' ? 'text-error' :
                                    log.level === 'SUCCESS' ? 'text-green-400' : 'text-on-surface'
                                }`}>[{log.level}]</span>
                                <span className="text-on-surface/80 leading-relaxed">{log.message}</span>
                            </div>
                        ))}
                        <div ref={logsEndRef} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PipelineTracker;
