// Mirrors UploadData.handleFile: trimmed headers and cells, empty cells dropped, plain numbers parsed as floats.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const frontendRequire = createRequire(path.join(repoRoot, 'frontend', 'package.json'));

export function parseCsv(text) {
  const Papa = frontendRequire('papaparse');
  return Papa.parse(text, { skipEmptyLines: true });
}

export function columnNames(parsed) {
  return parsed.data[0].map((header) => String(header ?? '').trim());
}

export function uploadBody(parsed) {
  const rows = parsed.data.slice(1);
  const body = {};
  columnNames(parsed).forEach((name, index) => {
    const values = [];
    rows.forEach((row) => {
      const value = row[index] !== undefined ? row[index].trim() : '';
      if (value === '') return;
      values.push(/^-?\d*\.?\d+$/.test(value) ? parseFloat(value) : value);
    });
    body[name] = values;
  });
  return body;
}
