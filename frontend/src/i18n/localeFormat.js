const LOCAL_DATE_TIME_OPTIONS = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
};

const LOCAL_DATE_OPTIONS = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
};

export function formatNumber(value, locale, options = {}) {
    if (value === null || value === undefined || value === '') return '';
    const number = typeof value === 'number' ? value : Number(String(value).trim());
    if (!Number.isFinite(number)) return String(value);
    const formatter = new Intl.NumberFormat(locale ?? undefined, options);
    // Intl keeps the minus of -0 and of negatives that round to zero ("-0,0000")
    const roundsToZero = number <= 0 && formatter.format(-number) === formatter.format(0);
    return formatter.format(roundsToZero ? 0 : number);
}

export function formatProfileDateTime(value, locale) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(locale ?? undefined, LOCAL_DATE_TIME_OPTIONS);
}

export function formatProfileDate(value, locale) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(locale ?? undefined, LOCAL_DATE_OPTIONS);
}

// Minute resolution: same-minute and DST-overlap collisions are accepted.
export function formatFilenameTimestamp(date = new Date()) {
    const pad = (part) => String(part).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
        + `_${pad(date.getHours())}-${pad(date.getMinutes())}`;
}
