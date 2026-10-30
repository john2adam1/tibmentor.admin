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

export function mergePremiumSettings(raw: unknown): PremiumSettings[] {
    const list = Array.isArray(raw)
        ? raw
        : (raw as any)?.data || (raw as any)?.settings || [];

    return emptyPremiumSettings().map((fallback) => {
        const found = (list as any[]).find((item) => item?.package === fallback.package);
        return {
            package: fallback.package,
            price: Number(found?.price ?? fallback.price),
            duration_months: Number(found?.duration_months ?? fallback.duration_months),
        };
    });
}
