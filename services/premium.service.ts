
import api from '@/lib/api/axios';
import { PremiumSettings } from '@/types';
import { mergePremiumSettings } from '@/lib/premiumPackages';

/** Old backend format: a single {price, duration_months} object without packages */
export function isLegacyPremiumResponse(raw: any): boolean {
    return !!raw && !Array.isArray(raw) && typeof raw === 'object'
        && raw.price !== undefined && raw.package === undefined
        && !raw.data && !raw.settings && !raw.items;
}

export let lastPremiumResponseLegacy = false;

export const premiumService = {
    getSettings: async (): Promise<PremiumSettings[]> => {
        const response = await api.get<any>('premium/settings');
        console.log('[premium] GET settings raw:', response.data);
        lastPremiumResponseLegacy = isLegacyPremiumResponse(response.data);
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
        console.log('[premium] PUT settings payload/response:', payload, raw);
        const saved = raw?.data || raw?.settings || raw;
        return {
            package: saved?.package || payload.package,
            price: Number(saved?.price ?? payload.price),
            duration_months: Number(saved?.duration_months ?? payload.duration_months),
        };
    },
};
