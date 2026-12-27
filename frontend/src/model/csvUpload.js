export function columnNamesFromHeader(headers) {
    return (Array.isArray(headers) ? headers : []).map(header => String(header ?? '').trim());
}

const PLAIN_NUMBER = /^-?\d*\.?\d+$/;

function cellValue(row, index) {
    const value = row[index] !== undefined && row[index] !== null ? String(row[index]).trim() : '';
    if (value === '') {
        return null;
    }
    return PLAIN_NUMBER.test(value) ? parseFloat(value) : value;
}

// null keeps the columns aligned; R reads it as NA.
export function uploadBody(headers, rows) {
    const body = {};
    columnNamesFromHeader(headers).forEach((name, index) => {
        body[name] = rows.map(row => cellValue(row, index));
    });
    return body;
}

export function columnsWithBlankCells(headers, rows) {
    return columnNamesFromHeader(headers)
        .filter((name, index) => name !== '' && rows.some(row => cellValue(row, index) === null));
}
