import { formatNumber, formatProfileDate, formatProfileDateTime, formatFilenameTimestamp } from './localeFormat';

describe('formatNumber', () => {
    test('localizes the decimal mark and grouping per language at pinned precision', () => {
        expect(formatNumber(1234.5, 'de', { minimumFractionDigits: 4, maximumFractionDigits: 4 })).toBe('1.234,5000');
        expect(formatNumber(1234.5, 'en', { minimumFractionDigits: 4, maximumFractionDigits: 4 })).toBe('1,234.5000');
        expect(formatNumber(12.5, 'de', { minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe('12,50');
        expect(formatNumber(12.5, 'en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe('12.50');
    });

    test('accepts numeric strings and preserves raw non-numeric values', () => {
        expect(formatNumber('0.25', 'de', { minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe('0,25');
        expect(formatNumber(' 0.25 ', 'en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe('0.25');
        expect(formatNumber('Balanced', 'de')).toBe('Balanced');
        expect(formatNumber('not-a-number', 'en')).toBe('not-a-number');
    });

    test('renders missing values as empty strings and zero as a number', () => {
        expect(formatNumber(null, 'de')).toBe('');
        expect(formatNumber(undefined, 'en')).toBe('');
        expect(formatNumber('', 'de')).toBe('');
        expect(formatNumber(0, 'de', { maximumFractionDigits: 0 })).toBe('0');
    });

    test('prints negative zero and negatives that round to zero without a minus sign', () => {
        const fourDecimals = { minimumFractionDigits: 4, maximumFractionDigits: 4 };
        expect(formatNumber(-0, 'de', fourDecimals)).toBe('0,0000');
        expect(formatNumber(-0, 'en', fourDecimals)).toBe('0.0000');
        expect(formatNumber('-0', 'de', fourDecimals)).toBe('0,0000');
        expect(formatNumber(-0.00004, 'de', fourDecimals)).toBe('0,0000');
        expect(formatNumber(-0.00004, 'en', fourDecimals)).toBe('0.0000');
        expect(formatNumber(-0.00005, 'de', fourDecimals)).toBe('-0,0001');
        expect(formatNumber(-0.00005, 'en', fourDecimals)).toBe('-0.0001');
        expect(formatNumber(-0, 'en', { maximumFractionDigits: 0 })).toBe('0');
    });
});

describe('profile dates', () => {
    test('formats date and time in the viewer local timezone per language', () => {
        const date = new Date(2026, 11, 23, 15, 44);
        const deDateTime = formatProfileDateTime(date, 'de');
        const enDateTime = formatProfileDateTime(date, 'en');
        expect(deDateTime).toMatch(/^23\.12\.2026/);
        expect(deDateTime).toContain('15:44');
        expect(enDateTime).toMatch(/^12\/23\/2026/);
    });

    test('provides a date-only variant for table cells', () => {
        const date = new Date(2026, 11, 23, 15, 44);
        expect(formatProfileDate(date, 'de')).toBe('23.12.2026');
        expect(formatProfileDate(date, 'en')).toBe('12/23/2026');
    });

    test('renders invalid dates as empty strings', () => {
        expect(formatProfileDateTime('not-a-date', 'de')).toBe('');
        expect(formatProfileDate(undefined, 'en')).toBe('');
    });
});

describe('formatFilenameTimestamp', () => {
    test('builds the language-neutral sortable local timestamp', () => {
        expect(formatFilenameTimestamp(new Date(2026, 11, 23, 15, 44))).toBe('2026-12-23_15-44');
        expect(formatFilenameTimestamp(new Date(2026, 0, 5, 8, 5))).toBe('2026-01-05_08-05');
    });

    test('uses local (not UTC) time components', () => {
        const date = new Date(2026, 5, 30, 23, 59);
        const pad = (part) => String(part).padStart(2, '0');
        const expected = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
            + `_${pad(date.getHours())}-${pad(date.getMinutes())}`;
        expect(formatFilenameTimestamp(date)).toBe(expected);
    });
});
