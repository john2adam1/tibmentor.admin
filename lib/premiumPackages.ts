import { PremiumPackage, PremiumSettings } from '@/types';

export const PREMIUM_PACKAGES: { value: PremiumPackage; label: string }[] = [
    { value: 'fundamental', label: 'Fundamental fanlar' },
    { value: 'preclinical', label: 'Preklinik fanlar' },
    { value: 'clinical', label: 'Klinik fanlar' },
];

export const SUBJECT_PACKAGE_OPTIONS = [
    { value: '', label: 'Paketga kirmaydi' },
    ...PREMIUM_PACKAGES,
];

export function getPremiumPackageLabel(pkg?: string | null): string {
    if (!pkg) return '';
    return PREMIUM_PACKAGES.find((item) => item.value === pkg)?.label || pkg;
}

export function emptyPremiumSettings(): PremiumSettings[] {
    return PREMIUM_PACKAGES.map((item) => ({
        package: item.value,
        price: 0,
        duration_months: 1,
    }));
}

/** Accepts: array, {data|settings|items: [...]}, or an object keyed by package name. */
function extractList(raw: unknown): any[] {
    if (Array.isArray(raw)) return raw;
    const obj = raw as any;
    if (!obj || typeof obj !== 'object') return [];
    for (const key of ['data', 'settings', 'items', 'packages', 'result']) {
        if (Array.isArray(obj[key])) return obj[key];
        if (obj[key] && typeof obj[key] === 'object') {
            const nested = extractList(obj[key]);
            if (nested.length) return nested;
        }
    }
    // keyed by package: { fundamental: {price,...}, ... }
    const keyed = PREMIUM_PACKAGES
        .filter((p) => obj[p.value] && typeof obj[p.value] === 'object')
        .map((p) => ({ package: p.value, ...obj[p.value] }));
    return keyed;
}

export function mergePremiumSettings(raw: unknown): PremiumSettings[] {
    const list = extractList(raw);
    if (list.length === 0 && typeof window !== 'undefined') {
        console.warn('[premium] Unexpected GET premium/settings response format:', raw);
    }

    return emptyPremiumSettings().map((fallback) => {
        const found = list.find((item) => (item?.package || item?.name || item?.key) === fallback.package);
        return {
            package: fallback.package,
            price: Number(found?.price ?? fallback.price),
            duration_months: Number(found?.duration_months ?? fallback.duration_months),
        };
    });
}
