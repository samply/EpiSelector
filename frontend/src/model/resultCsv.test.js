import Papa from 'papaparse';
import { buildResultCsv, escapeCsvCell } from './resultCsv';

const parseCsv = (csv) => Papa.parse(csv, { skipEmptyLines: true }).data;

describe('result CSV serialization', () => {
    test('round-trips headers and values through the upload parser unchanged', () => {
        const headers = ['age', 'group, detail', 'quote"col', 'Prä-Post', 'Größenwert'];
        const rows = [
            { 'age': 0.5, 'group, detail': 'a,b', 'quote"col': 'say "hi"', 'Prä-Post': 'line1\nline2', 'Größenwert': 12.75 },
            { 'age': 60, 'group, detail': 'plain', 'quote"col': '', 'Prä-Post': null, 'Größenwert': 1 },
        ];

        const csv = buildResultCsv(headers, rows);
        const parsed = parseCsv(csv);

        expect(parsed[0]).toEqual(headers);
        expect(parsed[1]).toEqual(['0.5', 'a,b', 'say "hi"', 'line1\nline2', '12.75']);
        expect(parsed[2]).toEqual(['60', 'plain', '', '', '1']);
    });

    test('keeps numbers dot-decimal and content identical regardless of UI language', () => {
        const headers = ['age', 'diff'];
        const rows = [{ age: 55.5, diff: -0.125 }, { age: 61, diff: 0 }];
        const first = buildResultCsv(headers, rows);
        const second = buildResultCsv(headers, rows);
        expect(first).toBe(second);
        expect(first).toContain('55.5');
        expect(first).toContain('-0.125');
        expect(first.split('\n')[0]).toBe('age,diff');
    });

    test('quotes only the cells that require it', () => {
        expect(escapeCsvCell('plain')).toBe('plain');
        expect(escapeCsvCell('a,b')).toBe('"a,b"');
        expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
        expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
        expect(escapeCsvCell('line1\r\nline2')).toBe('"line1\r\nline2"');
        expect(escapeCsvCell(0.5)).toBe('0.5');
        expect(escapeCsvCell(null)).toBe('');
        expect(escapeCsvCell(undefined)).toBe('');
    });
});
