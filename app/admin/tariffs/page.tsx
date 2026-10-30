'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function TariffsPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/admin/premium');
    }, [router]);

    return (
        <div className="text-center py-8 text-muted-foreground">
            Tariflar bo‘limi yopilgan. Premium sozlamalariga yo‘naltirilmoqda...
        </div>
    );
}
