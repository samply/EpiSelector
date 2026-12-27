import Papa from 'papaparse';
import { buildResultCsv, escapeCsvCell, resultCsvHeaders } from './resultCsv';
import { columnNamesFromHeader } from './csvUpload';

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

    test('exports a padded upload header as one column in its original position', () => {
        const upload = Papa.parse('group, name ,age\n0,Plain,30\n1,Other,31\n', { skipEmptyLines: true });
        const columnNames = columnNamesFromHeader(upload.data[0]);
        const rows = [
            { group: 0, name: 'Plain', age: 30, 'propensity score': 0.4, MatchingID: 1 },
            { group: 1, name: 'Other', age: 31, 'propensity score': 0.6, MatchingID: 1 },
        ];

        const headers = resultCsvHeaders(columnNames, rows);

        expect(headers).toEqual(['group', 'name', 'age', 'propensity score', 'MatchingID']);
        expect(parseCsv(buildResultCsv(headers, rows))[1]).toEqual(['0', 'Plain', '30', '0.4', '1']);
    });

    test('falls back to result key order without upload column names', () => {
        const rows = [{ b: 1, a: 2 }, { b: 3, a: 4, extra: 5 }];
        expect(resultCsvHeaders([], rows)).toEqual(['b', 'a', 'extra']);
        expect(resultCsvHeaders(undefined, rows)).toEqual(['b', 'a', 'extra']);
    });
});
