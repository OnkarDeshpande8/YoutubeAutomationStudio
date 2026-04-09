import { create } from 'zustand';
import api from '../utils/api';

const useProjectStore = create((set, get) => ({
    projects: [],
    dashboardStats: null,
    loading: false,

    fetchProjects: async () => {
        set({ loading: true });
        try {
            const res = await api.get('/projects');
            set({ projects: res.data, loading: false });
        } catch (err) {
            console.error('Error fetching projects', err);
            set({ loading: false });
        }
    },

    fetchStats: async () => {
        try {
            const res = await api.get('/stats');
            set({ dashboardStats: res.data });
        } catch (err) {
            console.error('Error fetching stats', err);
        }
    },
    
    createProject: async (projectData) => {
        try {
            const res = await api.post('/projects', projectData);
            set({ projects: [res.data, ...get().projects] });
            return res.data;
        } catch (err) {
            console.error('Error creating project', err);
            throw err;
        }
    }
}));

export default useProjectStore;
