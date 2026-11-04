'use client';

import { useEffect, useState } from 'react';
import { PremiumPackage, PremiumSettings } from '@/types';
import * as premiumModule from '@/services/premium.service';
import { premiumService } from '@/services/premium.service';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/notifyReminder';
import { emptyPremiumSettings, getPremiumPackageLabel } from '@/lib/premiumPackages';

export default function PremiumSettingsPage() {
    const [settings, setSettings] = useState<PremiumSettings[]>(emptyPremiumSettings());
    const [loading, setLoading] = useState(true);
    const [legacy, setLegacy] = useState(false);
    const [savingPackage, setSavingPackage] = useState<PremiumPackage | null>(null);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            setLoading(true);
            const data = await premiumService.getSettings();
            setSettings(data);
            setLegacy(premiumModule.lastPremiumResponseLegacy);
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Premium sozlamalarini yuklashda xatolik'));
        } finally {
            setLoading(false);
        }
    };

    const updateLocal = (pkg: PremiumPackage, field: 'price' | 'duration_months', value: number) => {
        setSettings((prev) => prev.map((item) => (
            item.package === pkg ? { ...item, [field]: value } : item
        )));
    };

    const handleSave = async (pkg: PremiumPackage) => {
        const current = settings.find((item) => item.package === pkg);
        if (!current) return;

        const price = Number(current.price);
        const durationMonths = Number(current.duration_months);

        if (Number.isNaN(price) || price < 0) {
            toast.error('Narx 0 yoki undan katta bo‘lishi kerak');
            return;
        }
        if (!Number.isInteger(durationMonths) || durationMonths < 1) {
            toast.error('Davomiylik kamida 1 oy bo‘lishi kerak');
            return;
        }

        try {
            setSavingPackage(pkg);
            const saved = await premiumService.updateSettings({
                package: pkg,
                price,
                duration_months: durationMonths,
            });
            setSettings((prev) => prev.map((item) => (
                item.package === pkg ? saved : item
            )));
            toast.success(`${getPremiumPackageLabel(pkg)} saqlandi`);
            if (saved.price === 0) {
                toast.warning('Narx 0. Shu paketni sotib olib bo‘lmaydi.');
            }
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Premium sozlamalarini saqlashda xatolik'));
        } finally {
            setSavingPackage(null);
        }
    };

    if (loading) {
        return <div className="text-center py-8">Yuklanmoqda...</div>;
    }

    return (
        <div className="max-w-4xl">
            <h1 className="text-3xl font-bold mb-2">Premium paketlari</h1>
            <p className="text-muted-foreground mb-6">
                Har paket alohida sotiladi. Narx so‘mda. 0 bo‘lsa, shu paketni sotib olib bo‘lmaydi.
                Ishga tushirishdan oldin uchala paketga narx qo‘ying.
            </p>

            {legacy && (
                <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-500">
                    <p className="font-medium">Backend hali paketlarni qo'llab-quvvatlamayapti</p>
                    <p className="mt-1">
                        Server <code>GET /web/premium/settings</code> ga bitta umumiy narx qaytaryapti (paketlarsiz).
                        Har bir paket uchun alohida narx saqlanishi uchun backend uchta paket (<code>fundamental</code>,{' '}
                        <code>preclinical</code>, <code>clinical</code>) massivini qaytarishi kerak.
                    </p>
                </div>
            )}

            <div className="grid gap-4 md:grid-cols-1">
                {settings.map((item) => (
                    <Card key={item.package}>
                        <CardHeader>
                            <CardTitle>{getPremiumPackageLabel(item.package)}</CardTitle>
                            <CardDescription>
                                Shu paketdagi fanlarning barcha kurslari ochiladi.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSave(item.package);
                                }}
                                className="grid gap-4 md:grid-cols-3 md:items-end"
                            >
                                <Input
                                    label="Narx (so‘m)"
                                    type="number"
                                    min={0}
                                    value={item.price}
                                    onChange={(e) => updateLocal(item.package, 'price', Number(e.target.value))}
                                    required
                                />
                                <Input
                                    label="Davomiyligi (oy)"
                                    type="number"
                                    min={1}
                                    value={item.duration_months}
                                    onChange={(e) => updateLocal(item.package, 'duration_months', Number(e.target.value))}
                                    required
                                />
                                <div className="mb-4">
                                    <Button type="submit" disabled={savingPackage === item.package}>
                                        {savingPackage === item.package ? 'Saqlanmoqda...' : 'Saqlash'}
                                    </Button>
                                    {item.price === 0 && (
                                        <p className="text-sm text-amber-600 mt-2">
                                            Sotib olish o‘chiq
                                        </p>
                                    )}
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
