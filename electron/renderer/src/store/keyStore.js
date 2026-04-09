import { create } from 'zustand';
import api from '../utils/api';

const useKeyStore = create((set, get) => ({
    keys: [],
    loading: false,
    error: null,
    
    fetchKeys: async () => {
        set({ loading: true });
        try {
            const res = await api.get('/keys');
            set({ keys: res.data, loading: false });
        } catch (err) {
            set({ error: err.message, loading: false });
        }
    },
    
    addKey: async (keyData) => {
        try {
            const res = await api.post('/keys', keyData);
            set({ keys: [...get().keys, res.data] });
            return res.data;
        } catch (err) {
            set({ error: err.message });
            throw err;
        }
    },

    toggleKey: async (keyId, enabled) => {
        try {
            await api.patch(`/keys/${keyId}/toggle?enabled=${enabled ? 1 : 0}`);
            set({ keys: get().keys.map(k => k.id === keyId ? {...k, enabled: enabled ? 1 : 0} : k) });
        } catch (err) {
            set({ error: err.message });
        }
    },

    deleteKey: async (keyId) => {
        try {
            await api.delete(`/keys/${keyId}`);
            set({ keys: get().keys.filter(k => k.id !== keyId) });
        } catch (err) {
            set({ error: err.message });
        }
    }
}));

export default useKeyStore;
