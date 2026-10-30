
import api from '@/lib/api/axios';
import { PremiumSettings } from '@/types';
import { mergePremiumSettings } from '@/lib/premiumPackages';

export const premiumService = {
    getSettings: async (): Promise<PremiumSettings[]> => {
        const response = await api.get<any>('premium/settings');
        return mergePremiumSettings(response.data);
    },

    updateSettings: async (data: PremiumSettings): Promise<PremiumSettings> => {
        const payload = {
            package: data.package,
            price: Number(data.price),
            duration_months: Number(data.duration_months),
        };
        const response = await api.put<any>('premium/settings', payload);
        const raw = response.data;
        const saved = raw?.data || raw?.settings || raw;
        return {
            package: saved?.package || payload.package,
            price: Number(saved?.price ?? payload.price),
            duration_months: Number(saved?.duration_months ?? payload.duration_months),
        };
    },
};
