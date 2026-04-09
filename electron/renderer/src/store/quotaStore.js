import { create } from 'zustand';
import api from '../utils/api';

const useQuotaStore = create((set) => ({
    quotaSummary: [],
    loading: false,
    
    fetchQuota: async () => {
        set({ loading: true });
        try {
            const res = await api.get('/quota/summary');
            set({ quotaSummary: res.data, loading: false });
        } catch (err) {
            console.error('Error fetching quota', err);
            set({ loading: false });
        }
    },

    updateQuotaRealtime: (updateData) => {
        // Automatically invoked via socket.io events
        set((state) => {
            const newSummary = [...state.quotaSummary];
            const existing = newSummary.find(item => item.key_id === updateData.key_id && item.model === updateData.model);
            if (existing) {
                existing.used = updateData.used;
            } else {
                newSummary.push({
                    key_id: updateData.key_id,
                    key_label: "Unknown (Live)",
                    model: updateData.model,
                    used: updateData.used,
                    date: updateData.date
                });
            }
            return { quotaSummary: newSummary };
        });
    }
}));

export default useQuotaStore;
