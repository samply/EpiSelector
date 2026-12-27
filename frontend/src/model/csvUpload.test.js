import Papa from 'papaparse';
import { columnsWithBlankCells, uploadBody } from './csvUpload';

const parse = (csv) => {
    const [headers, ...rows] = Papa.parse(csv, { skipEmptyLines: true }).data;
    return { headers, rows };
};

describe('CSV upload body', () => {
    test('sends blank cells as null so every column keeps the full row count', () => {
        const { headers, rows } = parse('group,age,bmi,note\n0,35,,a\n1,,22.1, \n0,40,23,\n');

        const body = uploadBody(headers, rows);

        expect(body).toEqual({
            group: [0, 1, 0],
            age: [35, null, 40],
            bmi: [null, 22.1, 23],
            note: ['a', null, null],
        });
        Object.values(body).forEach(values => expect(values).toHaveLength(rows.length));
    });

    test('treats cells missing from short rows as blank', () => {
        const { headers, rows } = parse('group,age,bmi\n0,35\n1,36,22\n');

        expect(uploadBody(headers, rows)).toEqual({ group: [0, 1], age: [35, 36], bmi: [null, 22] });
    });

    test('parses plain numbers as floats and keeps everything else as trimmed strings', () => {
        const { headers, rows } = parse(' group ,value\n1, -0.5 \n0,.25\n1,01.02.2024\n0,"1,5"\n');

        expect(uploadBody(headers, rows)).toEqual({ group: [1, 0, 1, 0], value: [-0.5, 0.25, '01.02.2024', '1,5'] });
    });

    test('lists the columns that contain blank cells in header order', () => {
        const { headers, rows } = parse('group,age,bmi,sex\n0,35,,m\n1,,22,f\n0,40,23,\n');

        expect(columnsWithBlankCells(headers, rows)).toEqual(['age', 'bmi', 'sex']);
        expect(columnsWithBlankCells(['group'], [['1'], ['0']])).toEqual([]);
    });
});
