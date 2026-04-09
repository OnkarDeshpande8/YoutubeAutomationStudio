import { create } from 'zustand';
import api from '../utils/api';
import { io } from 'socket.io-client';

const socket = io('http://127.0.0.1:8000', { autoConnect: false });

const usePipelineStore = create((set, get) => ({
    activeScript: null,
    scriptLoading: false,
    setActiveScript: (script) => set({ activeScript: script }),
    logs: [],
    currentProjectStatus: 'pending', // Track the actual project status from backend
    steps: {
        tts_batching: 'pending',
        image_generation: 'pending',
        sfx_matching: 'pending',
        audio_mix: 'pending',
        video_assembly: 'pending',
        completion: 'pending'
    },

    fetchLogs: async (project_id) => {
        try {
            const res = await api.get(`/pipeline/${project_id}/logs`);
            set((state) => ({ logs: res.data.logs || [] }));
        } catch (e) {
            console.error("Failed to fetch logs", e);
        }
    },

    connectSocket: (project_id) => {
        if (!socket.connected) socket.connect();
        
        // Reset state on new connection and fetch historical logs
        set({ logs: [], steps: {
            tts_batching: 'pending',
            image_generation: 'pending',
            sfx_matching: 'pending',
            audio_mix: 'pending',
            video_assembly: 'pending',
            completion: 'pending'
        }});
        
        // Fetch current project status to know if pipeline is actually running
        api.get(`/projects/${project_id}`)
            .then(res => {
                set({ currentProjectStatus: res.data.status || 'pending' });
            })
            .catch(err => console.error("Failed to fetch project status", err));
        
        get().fetchLogs(project_id);

        socket.off('pipeline:log');
        socket.on('pipeline:log', (data) => {
            if (data.project_id === project_id) {
                set((state) => ({ logs: [...state.logs, { ...data, timestamp: new Date().toLocaleTimeString() }] }));
            }
        });

        socket.off('pipeline:step_update');
        socket.on('pipeline:step_update', (data) => {
            if (data.project_id === project_id) {
                // Only apply step updates if the project is actually running on the backend
                const currentStatus = get().currentProjectStatus;
                if (currentStatus === 'running') {
                    set((state) => ({ 
                        steps: { ...state.steps, [data.step_name]: data.status } 
                    }));
                }
            }
        });

        // Listen for pipeline stopped event
        socket.off('pipeline:stopped');
        socket.on('pipeline:stopped', (data) => {
            if (data.project_id === project_id) {
                set((state) => ({
                    logs: [...state.logs, { level: 'WARN', message: 'Pipeline stopped by user.', timestamp: new Date().toLocaleTimeString() }]
                }));
            }
        });
    },

    disconnectSocket: () => {
        if (socket.connected) socket.disconnect();
    },

    generateScript: async (project_id, topic, profile_id, scene_count, target_duration) => {
        set({ scriptLoading: true });
        try {
            const res = await api.post('/script/generate', {
                project_id, topic, profile_id, scene_count, target_duration
            });
            set({ activeScript: res.data.script, scriptLoading: false });
            return res.data.script;
        } catch (err) {
            console.error('Script generation failed', err);
            set({ scriptLoading: false });
            throw err;
        }
    },

    startPipeline: async (project_id) => {
        try {
            get().connectSocket(project_id);
            await api.post(`/pipeline/${project_id}/start`);
        } catch (e) {
            console.error("Failed to trigger pipeline", e);
        }
    },

    stopPipeline: async (project_id) => {
        try {
            await api.post(`/pipeline/${project_id}/stop`);
            set((state) => ({
                logs: [...state.logs, { level: 'WARN', message: 'Stop signal sent to pipeline...', timestamp: new Date().toLocaleTimeString() }]
            }));
        } catch (e) {
            console.error("Failed to stop pipeline", e);
            throw e;
        }
    },

    restartPipeline: async (project_id) => {
        try {
            // Reset steps
            set({ 
                logs: [{ level: 'INFO', message: 'Restarting pipeline...', timestamp: new Date().toLocaleTimeString() }],
                steps: {
                    tts_batching: 'pending',
                    image_generation: 'pending',
                    sfx_matching: 'pending',
                    audio_mix: 'pending',
                    video_assembly: 'pending',
                    completion: 'pending'
                }
            });
            get().connectSocket(project_id);
            await api.post(`/pipeline/${project_id}/restart`);
        } catch (e) {
            console.error("Failed to restart pipeline", e);
            throw e;
        }
    }
}));

export default usePipelineStore;
