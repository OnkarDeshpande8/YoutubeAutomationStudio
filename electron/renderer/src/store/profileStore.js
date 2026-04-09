import { create } from 'zustand';
import api from '../utils/api';

const useProfileStore = create((set, get) => ({
    profiles: [],
    loading: false,
    
    fetchProfiles: async () => {
        set({ loading: true });
        try {
            const res = await api.get('/profiles');
            set({ profiles: res.data, loading: false });
        } catch (err) {
            console.error('Error fetching profiles', err);
            set({ loading: false });
        }
    },
    
    addProfile: async (profileData) => {
        try {
            const res = await api.post('/profiles', profileData);
            set({ profiles: [res.data, ...get().profiles] });
        } catch (err) {
            console.error('Error adding profile', err);
            throw err;
        }
    },

    deleteProfile: async (id) => {
        try {
            await api.delete(`/profiles/${id}`);
            set({ profiles: get().profiles.filter(p => p.id !== id) });
        } catch (err) {
            console.error('Error deleting profile', err);
        }
    },
    
    updateProfile: async (id, profileData) => {
        try {
            const res = await api.put(`/profiles/${id}`, profileData);
            set({ profiles: get().profiles.map(p => p.id === id ? res.data : p) });
        } catch (err) {
            console.error('Error updating profile', err);
            throw err;
        }
    }
}));

export default useProfileStore;
