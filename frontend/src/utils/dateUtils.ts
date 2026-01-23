/**
 * Formats an ISO string to a local time string for Ecuador (es-EC).
 * Format: HH:mm:ss (24h)
 * @param isoString The ISO date string to format.
 * @returns Formatted time string or placeholder if invalid/null.
 */
export const formatLocalTime = (isoString?: string | null): string => {
    if (!isoString || isoString === "Activo") return isoString || "--:--";

    try {
        // Basic sanitization
        let sanitized = isoString.trim();

        // If it's already a simple time string like "HH:mm" or "HH:mm:ss", return it
        if (sanitized.length <= 8 && sanitized.includes(':')) {
            return sanitized;
        }

        const date = new Date(sanitized);
        if (isNaN(date.getTime())) return isoString;

        return date.toLocaleTimeString('es-EC', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
    } catch (e) {
        console.warn("Error formatting date:", e);
        return isoString;
    }
};
