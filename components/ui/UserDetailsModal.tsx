'use client';

import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { Switch } from './switch';
import { Badge } from './badge';
import { userService } from '@/services/user.service';
import { User } from '@/types';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/notifyReminder';

interface UserDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId: string | null;
    onUpdated?: () => void;
}

function formatDateTime(value?: string | null) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' });
}

function formatDate(value?: string | null) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric' }).format(date).replace(/\//g, '.');
}

function formatVisibilityReason(reason?: string): string {
    switch (reason) {
        case 'ok':
            return "O'zbekiston IP (ko'rsatiladi)";
        case 'foreign_ip':
            return "Hozirgi IP O'zbekistondan emas";
        case 'recent_foreign_login':
            return 'Oxirgi 3 ta kirish ichida chet el bor';
        case 'insufficient_history':
            return 'Kirishlar soni 3 tadan kam';
        default:
            return reason || '—';
    }
}

export function UserDetailsModal({ isOpen, onClose, userId, onUpdated }: UserDetailsModalProps) {
    const [loading, setLoading] = useState(false);
    const [savingUstoz, setSavingUstoz] = useState(false);
    const [user, setUser] = useState<User & { image_url?: string; language?: string } | null>(null);

    useEffect(() => {
        if (isOpen && userId) {
            loadUser();
        } else {
            setUser(null);
        }
    }, [isOpen, userId]);

    const loadUser = async () => {
        try {
            setLoading(true);
            const data = await userService.getById(userId!);
            setUser(data);
        } catch (error) {
            console.error(error);
            toast.error("Foydalanuvchi ma'lumotlarini yuklashda xatolik");
        } finally {
            setLoading(false);
        }
    };

    const handleUstozToggle = async (isUstoz: boolean) => {
        if (!user) return;
        const confirmed = confirm(
            isUstoz
                ? 'Ustoz unvonini berasizmi? Barcha kurslar doimiy ochiladi.'
                : 'Ustoz unvonini olib tashlaysizmi?'
        );
        if (!confirmed) return;

        try {
            setSavingUstoz(true);
            await userService.setUstoz(user.id, isUstoz);
            setUser({ ...user, is_ustoz: isUstoz });
            toast.success(isUstoz ? 'Ustoz unvoni berildi' : 'Ustoz unvoni olib tashlandi');
            onUpdated?.();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Ustoz unvonini o\'zgartirishda xatolik'));
        } finally {
            setSavingUstoz(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Foydalanuvchi ma'lumotlari" maxWidth="max-w-md">
            <div className="space-y-6">
                {loading ? (
                    <div className="flex justify-center p-8">
                        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                    </div>
                ) : user ? (
                    <div className="flex flex-col items-center">
                        {user.image_url ? (
                            <img src={user.image_url} alt={user.name || 'User'} className="w-24 h-24 rounded-full object-cover mb-4 shadow-sm" />
                        ) : (
                            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-background to-muted flex items-center justify-center text-muted-foreground text-3xl font-bold mb-4 shadow-sm">
                                {(user.name || user.first_name || 'U').charAt(0)}
                            </div>
                        )}
                        <h3 className="text-xl font-bold text-foreground">
                            {user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Ism kiritilmagan'}
                        </h3>
                        <div className="flex items-center gap-2 mt-2 mb-6">
                            {user.is_ustoz && <Badge variant="default">Ustoz</Badge>}
                            {user.is_premium && <Badge variant="success">Premium</Badge>}
                        </div>

                        <div className="w-full space-y-4">
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Telefon:</span>
                                <span className="text-foreground font-semibold">{user.phone_number || '—'}</span>
                            </div>
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Email:</span>
                                <span className="text-foreground font-semibold">{user.email || '—'}</span>
                            </div>
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Til:</span>
                                <span className="text-foreground font-semibold">{user.language ? user.language.toUpperCase() : '-'}</span>
                            </div>
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Birinchi kirish:</span>
                                <span className="text-foreground font-semibold">{formatDateTime(user.first_login_at || user.created_at)}</span>
                            </div>
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Oxirgi faollik:</span>
                                <span className="text-foreground font-semibold">{user.last_seen_at ? formatDateTime(user.last_seen_at) : 'Hali kirmagan'}</span>
                            </div>
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Premium muddati:</span>
                                <span className="text-foreground font-semibold">{user.is_premium ? formatDateTime(user.premium_until) : 'Yo‘q'}</span>
                            </div>
                            <div className="border-b pb-2 space-y-2">
                                <span className="text-muted-foreground text-sm font-medium">Premium (fanlar bo'yicha):</span>
                                {user.packages && user.packages.length > 0 ? (
                                    user.packages.map((pkg) => (
                                        <div key={pkg.subject_id} className="flex items-center justify-between text-sm">
                                            <span className="text-foreground">{pkg.name}</span>
                                            <span className={pkg.is_active ? 'font-semibold text-emerald-500' : 'text-muted-foreground'}>
                                                {pkg.is_active ? `Faol · ${formatDate(pkg.until)} gacha` : 'Yo\'q'}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-muted-foreground">Ma'lumot yo'q</p>
                                )}
                            </div>
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Ustoz:</span>
                                <Switch
                                    checked={!!user.is_ustoz}
                                    onCheckedChange={handleUstozToggle}
                                    className={savingUstoz ? 'opacity-50 pointer-events-none' : ''}
                                />
                            </div>
                            {(user.show_premium !== undefined ||
                                user.country ||
                                user.last_country ||
                                (user.recent_login_countries && user.recent_login_countries.length > 0) ||
                                user.premium_visibility_reason) && (
                                <div className="border-b pb-3 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground text-sm font-medium">Premium ko&apos;rinishi (GeoIP):</span>
                                        {user.show_premium !== undefined && (
                                            <Badge variant={user.show_premium ? 'success' : 'secondary'}>
                                                {user.show_premium ? "Ko'rinadi" : 'Yashirilgan'}
                                            </Badge>
                                        )}
                                    </div>
                                    {(user.country || user.last_country) && (
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-muted-foreground">Oxirgi IP davlati:</span>
                                            <span className="font-mono font-semibold">{user.country || user.last_country}</span>
                                        </div>
                                    )}
                                    {user.recent_login_countries && user.recent_login_countries.length > 0 && (
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-muted-foreground">Oxirgi kirishlar:</span>
                                            <span className="font-mono">{user.recent_login_countries.join(', ')}</span>
                                        </div>
                                    )}
                                    {user.premium_visibility_reason && (
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-muted-foreground">Sabab:</span>
                                            <span>{formatVisibilityReason(user.premium_visibility_reason)}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground text-sm font-medium">Yaratilgan vaqti:</span>
                                <span className="text-foreground font-semibold">{user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center p-8 text-muted-foreground">
                        Foydalanuvchi topilmadi
                    </div>
                )}
            </div>
        </Modal>
    );
}
