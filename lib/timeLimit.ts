/** Test time limit helpers: backend stores seconds, admin UI works in minutes. */

export function secToMinStr(sec?: number | null): string {
    if (sec == null || sec <= 0) return '';
    const min = sec / 60;
    return Number.isInteger(min) ? String(min) : String(Math.round(min * 100) / 100);
}

/** '' -> null (no limit). Returns NaN for invalid input. */
export function minStrToSec(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const min = Number(trimmed.replace(',', '.'));
    if (Number.isNaN(min) || min <= 0) return NaN;
    return Math.round(min * 60);
}

export function formatTimeLimit(sec?: number | null): string {
    if (!sec || sec <= 0) return 'Vaqt cheklanmagan';
    const min = sec / 60;
    return `${Number.isInteger(min) ? min : Math.round(min * 10) / 10} daqiqa`;
}
