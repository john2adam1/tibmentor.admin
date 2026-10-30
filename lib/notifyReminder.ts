'use client';

import { toast } from 'sonner';

export function remindSendNotification() {
    toast.info("Xabarnoma avtomatik yuborilmaydi. Yangilash tugagach, xabarni o'zingiz yuboring.", {
        duration: 8000,
        action: {
            label: 'Yuborish',
            onClick: () => {
                window.location.href = '/admin/notifications';
            },
        },
    });
}

export function getApiErrorMessage(error: unknown, fallback = 'Xatolik yuz berdi'): string {
    const err = error as any;
    const data = err?.response?.data;
    if (typeof data === 'string') return data;
    if (typeof data?.message === 'string') return data.message;
    if (Array.isArray(data?.message)) return data.message.join('; ');
    if (typeof data?.error === 'string') return data.error;
    if (typeof err?.message === 'string') return err.message;
    return fallback;
}
