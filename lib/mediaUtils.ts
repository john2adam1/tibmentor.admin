/**
 * Helper to get the full media URL.
 * Rules:
 * - If url starts with "http", return as is.
 * - Otherwise prepend the API host from NEXT_PUBLIC_API_URL.
 */
const getMediaBaseUrl = (): string => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://dev.imedteam.uz/web';
    try {
        return new URL(apiUrl).origin;
    } catch {
        return 'https://dev.imedteam.uz';
    }
};

export const getMediaUrl = (path?: string | null): string => {
    if (!path) return '';

    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }

    const baseUrl = getMediaBaseUrl();
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${baseUrl}${normalizedPath}`;
};
