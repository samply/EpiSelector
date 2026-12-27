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

// Upload columns lead because jsonlite omits NA keys, which would drop all-NA columns.
export function resultCsvHeaders(columnNames, rows) {
    const resultRows = Array.isArray(rows) ? rows : [];
    const datasetColumns = (Array.isArray(columnNames) ? columnNames : [])
        .filter(name => typeof name === 'string' && name.trim() !== '');
    const allKeys = [...new Set(resultRows.flatMap(row => Object.keys(row)))];
    const leading = datasetColumns.length > 0 ? datasetColumns : Object.keys(resultRows[0] ?? {});
    return leading.concat(allKeys.filter(key => !leading.includes(key)));
}
