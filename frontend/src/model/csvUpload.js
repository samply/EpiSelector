export function columnNamesFromHeader(headers) {
    return (Array.isArray(headers) ? headers : []).map(header => String(header ?? '').trim());
}
