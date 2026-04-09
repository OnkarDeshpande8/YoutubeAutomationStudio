import { create } from 'zustand';
import api from '../utils/api';

const useSfxStore = create((set, get) => ({
    sfxList: [],
    loading: false,

    fetchSfxList: async () => {
        set({ loading: true });
        try {
            const res = await api.get('/sfx');
            set({ sfxList: res.data, loading: false });
        } catch (err) {
            console.error('Error fetching SFX', err);
            set({ loading: false });
        }
    },

    uploadSfx: async (sfxData) => {
        try {
            // sfxData format: { filepath, title, genre, category, tags: [str] }
            const res = await api.post('/sfx/upload', sfxData);
            await get().fetchSfxList();
            return res.data;
        } catch (err) {
            console.error('Error uploading SFX', err);
            throw err;
        }
    },

    deleteSfx: async (sfx_id) => {
        try {
            await api.delete(`/sfx/${sfx_id}`);
            set({ sfxList: get().sfxList.filter(s => s.id !== sfx_id) });
        } catch (err) {
            console.error('Error deleting SFX', err);
        }
    }
}));

export default useSfxStore;
