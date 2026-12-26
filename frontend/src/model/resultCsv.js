// Language-neutral on purpose; RFC 4180 quoting keeps the papaparse upload round-trip intact.

const CELL_NEEDS_QUOTES = /[",\n\r]/;

export function escapeCsvCell(value) {
    let text = value === undefined || value === null ? '' : String(value);
    if (CELL_NEEDS_QUOTES.test(text)) {
        text = '"' + text.replace(/"/g, '""') + '"';
    }
    return text;
}

export function buildResultCsv(headers, rows) {
    const lines = [headers.map(escapeCsvCell).join(',')];
    (Array.isArray(rows) ? rows : []).forEach((row) => {
        lines.push(headers.map((header) => escapeCsvCell(row[header])).join(','));
    });
    return lines.join('\n') + '\n';
}
