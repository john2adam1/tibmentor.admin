'use client';

import { Switch } from '@/components/ui/switch';

interface TimeLimitFieldProps {
    /** minutes as string; '' = no limit */
    value: string;
    onChange: (value: string) => void;
}

/** Optional test timer: off by default, when on the admin enters minutes. */
export function TimeLimitField({ value, onChange }: TimeLimitFieldProps) {
    const enabled = value !== '';

    return (
        <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium leading-none">Vaqt belgilash (ixtiyoriy)</label>
                <Switch
                    checked={enabled}
                    onCheckedChange={(on) => onChange(on ? '30' : '')}
                    label={enabled ? 'Yoqilgan' : 'O\'chiq'}
                />
            </div>
            {enabled ? (
                <div className="flex items-center gap-2">
                    <input
                        type="number"
                        min={1}
                        step="any"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        className="flex h-10 w-32 rounded-lg border border-input bg-background/60 px-3 py-2 text-sm focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30"
                    />
                    <span className="text-sm text-muted-foreground">daqiqa</span>
                </div>
            ) : (
                <p className="text-xs text-muted-foreground">O'chiq: test vaqt cheklovisiz ochiladi.</p>
            )}
        </div>
    );
}
