// Deterministic: rerunning must not change any byte.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv, uploadBody } from '../lib/upload.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(rand) {
  const u = 1 - rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const round1 = (x) => (Math.round(x * 10) / 10).toFixed(1);

function csv(header, rows, delimiter = ',') {
  return [header, ...rows].map((r) => r.join(delimiter)).join('\n') + '\n';
}

const files = {};

// Same rows as frontend/e2e/walkthrough.spec.cjs.
{
  const rows = [];
  for (let i = 0; i < 30; i++) {
    const age = 35 + (i % 10);
    const bmi = 22 + (i % 6) * 0.5;
    rows.push([0, age, bmi], [1, age, (bmi + 0.1).toFixed(1)]);
  }
  files.e2e60 = csv(['group', 'age', 'bmi'], rows);
}

// Few covariate patterns, so many propensity scores tie exactly.
{
  const rows = [];
  for (let i = 0; i < 40; i++) {
    rows.push([i < 10 ? 1 : 0, 40 + (i % 3) * 5, i % 2]);
  }
  files.ps_ties = csv(['group', 'age', 'sex'], rows);
}

// Categorical variables for exact matching plus continuous ones for tolerances.
{
  const rand = mulberry32(101);
  const rows = [];
  for (let i = 0; i < 120; i++) {
    const treated = i % 4 === 0 ? 1 : 0;
    rows.push([treated, Math.floor(rand() * 2), Math.floor(rand() * 2), Math.round(45 + 10 * normal(rand)), round1(26 + 3 * normal(rand))]);
  }
  files.exact = csv(['group', 'sex', 'smoker', 'age', 'bmi'], rows);
}

// Treated units older than controls, so calipers drop part of them.
{
  const rand = mulberry32(202);
  const rows = [];
  for (let i = 0; i < 100; i++) {
    const treated = i < 30 ? 1 : 0;
    rows.push([treated, round1((treated ? 60 : 45) + 8 * normal(rand)), round1(25 + 3 * normal(rand))]);
  }
  files.caliper = csv(['group', 'age', 'bmi'], rows);
}

// 25 treated, 100 controls for 1:k matching.
{
  const rand = mulberry32(303);
  const rows = [];
  for (let i = 0; i < 125; i++) {
    const treated = i % 5 === 0 ? 1 : 0;
    rows.push([treated, round1(50 + 10 * normal(rand) + (treated ? 3 : 0)), round1(26 + 3 * normal(rand)), Math.floor(rand() * 2)]);
  }
  files.ratio = csv(['group', 'age', 'bmi', 'sex'], rows);
}

// Blank cells; the upload drops them, so columns end up with different lengths.
{
  const rows = [];
  for (let i = 0; i < 30; i++) {
    const age = 35 + (i % 10);
    const bmi = (22 + (i % 6) * 0.5).toFixed(1);
    rows.push([0, i % 7 === 3 ? '' : age, bmi], [1, age, i % 5 === 2 ? '' : bmi]);
  }
  files.missing = csv(['group', 'age', 'bmi'], rows);
}

// RFC 4180 quoting: delimiters, escaped quotes and line breaks inside cells, padded headers.
{
  const rows = [];
  const names = ['"Müller, Hans"', '"O\'Brien ""Bob"""', '"Zeile\nzwei"', 'Plain', '" padded "'];
  for (let i = 0; i < 40; i++) {
    rows.push([i % 2, names[i % names.length], 30 + (i % 8), (21 + (i % 5) * 0.7).toFixed(1)]);
  }
  files.quoted = csv(['group', ' name ', 'age', 'bmi'], rows);
}

// Semicolon separator and decimal commas, as Excel writes CSV in German locales.
{
  const rows = [];
  for (let i = 0; i < 40; i++) {
    rows.push([i % 2, 30 + (i % 9), (21 + (i % 6) * 0.5).toFixed(1).replace('.', ',')]);
  }
  files.german_decimal = csv(['gruppe', 'alter', 'bmi'], rows, ';');
}

// About 2,000 rows for optimal matching.
{
  const rand = mulberry32(404);
  const rows = [];
  for (let i = 0; i < 2000; i++) {
    const age = 55 + 12 * normal(rand);
    const bmi = 27 + 4 * normal(rand);
    const sex = Math.floor(rand() * 2);
    const logit = -1.6 + 0.04 * (age - 55) + 0.05 * (bmi - 27) + 0.3 * sex;
    const treated = rand() < 1 / (1 + Math.exp(-logit)) ? 1 : 0;
    rows.push([treated, round1(age), round1(bmi), sex]);
  }
  files.large2000 = csv(['group', 'age', 'bmi', 'sex'], rows);
}

fs.mkdirSync(path.join(here, 'csv'), { recursive: true });
fs.mkdirSync(path.join(here, 'bodies'), { recursive: true });
for (const [name, text] of Object.entries(files)) {
  fs.writeFileSync(path.join(here, 'csv', `${name}.csv`), text);
  const body = uploadBody(parseCsv(text));
  fs.writeFileSync(path.join(here, 'bodies', `${name}.json`), JSON.stringify(body) + '\n');
}

// Aligned columns with explicit nulls: what R sees if a client keeps the blanks (R turns null into NA).
{
  const parsed = parseCsv(files.missing);
  const [headers, ...rows] = parsed.data;
  const body = Object.fromEntries(headers.map((h, i) => [h, rows.map((r) => (r[i] === '' ? null : Number(r[i])))]));
  fs.writeFileSync(path.join(here, 'bodies', 'missing_na.json'), JSON.stringify(body) + '\n');
}

// Every variant runs against both /result_data and /summary.
const ps = (covariates, extra = {}) => ({
  matching_method: 'propensity_score', covariates: JSON.stringify(covariates), ratio: '1', ...extra,
});
const nn = (covariates, extra = {}) => ps(covariates, { algorithm: 'nearest', replace: 'false', ...extra });
const opt = (covariates, extra = {}) => ps(covariates, { algorithm: 'optimal', ...extra });
const vm = (variables, tolerances, extra = {}) => ({
  matching_method: 'variable_matching', matching_variables: JSON.stringify(variables), replace: 'false', ratio: '1',
  ...(tolerances ? { matching_tolerances: JSON.stringify(tolerances) } : {}), ...extra,
});

const matrix = [
  ['e2e60', 'group', {
    'ps-nn': nn(['age', 'bmi']),
    'ps-nn-replace': nn(['age', 'bmi'], { replace: 'true' }),
    'ps-nn-r2': nn(['age', 'bmi'], { ratio: '2' }),
    'ps-nn-cal1': nn(['age', 'bmi'], { caliper: '1' }),
    'ps-nn-cal02': nn(['age', 'bmi'], { caliper: '0.2' }),
    'ps-opt': opt(['age', 'bmi']),
    'vm-exact': vm(['age', 'bmi']),
    'vm-tol': vm(['age', 'bmi'], { bmi: 0.3 }),
    'vm-tol-r2': vm(['age', 'bmi'], { bmi: 0.3 }, { ratio: '2' }),
  }],
  ['ps_ties', 'group', {
    'ps-nn': nn(['age', 'sex']),
    'ps-nn-r2': nn(['age', 'sex'], { ratio: '2' }),
    'ps-nn-replace': nn(['age', 'sex'], { replace: 'true' }),
    'ps-opt': opt(['age', 'sex']),
    'vm-exact': vm(['age', 'sex']),
  }],
  ['exact', 'group', {
    'vm-exact': vm(['sex', 'smoker']),
    'vm-tol': vm(['sex', 'smoker', 'age'], { age: 2 }),
    'vm-tol-r2': vm(['sex', 'smoker', 'age'], { age: 2 }, { ratio: '2' }),
    'vm-tol-replace': vm(['sex', 'smoker', 'age', 'bmi'], { age: 3, bmi: 1.5 }, { replace: 'true' }),
    'ps-nn': nn(['sex', 'smoker', 'age']),
  }],
  ['caliper', 'group', {
    'ps-nn': nn(['age', 'bmi']),
    'ps-nn-cal05': nn(['age', 'bmi'], { caliper: '0.5' }),
    'ps-nn-cal01': nn(['age', 'bmi'], { caliper: '0.1' }),
    'vm-tol': vm(['age'], { age: 1 }),
  }],
  ['ratio', 'group', {
    'ps-nn-r2': nn(['age', 'bmi', 'sex'], { ratio: '2' }),
    'ps-nn-r3': nn(['age', 'bmi', 'sex'], { ratio: '3' }),
    'ps-nn-r3-replace': nn(['age', 'bmi', 'sex'], { ratio: '3', replace: 'true' }),
    'ps-opt-r2': opt(['age', 'bmi', 'sex'], { ratio: '2' }),
    'ps-opt-r3': opt(['age', 'bmi', 'sex'], { ratio: '3' }),
    'vm-tol-r2': vm(['sex', 'age'], { age: 3 }, { ratio: '2' }),
  }],
  ['missing', 'group', { 'ps-nn': nn(['age', 'bmi']), 'vm-exact': vm(['age', 'bmi']) }],
  ['missing_na', 'group', { 'ps-nn': nn(['age', 'bmi']), 'vm-exact': vm(['age', 'bmi']) }],
  ['quoted', 'group', { 'ps-nn': nn(['age', 'bmi']), 'vm-exact': vm(['age']) }],
  ['german_decimal', 'gruppe', { 'ps-nn': nn(['alter', 'bmi']), 'vm-exact': vm(['alter']) }],
  ['large2000', 'group', {
    'ps-nn': nn(['age', 'bmi', 'sex']),
    'ps-opt': opt(['age', 'bmi', 'sex']),
    'ps-opt-r2': opt(['age', 'bmi', 'sex'], { ratio: '2' }),
    'vm-tol': vm(['sex', 'age', 'bmi'], { age: 1, bmi: 0.5 }),
  }],
];

const cases = [];
for (const [fixture, group, variants] of matrix) {
  for (const [variant, params] of Object.entries(variants)) {
    for (const endpoint of ['result_data', 'summary']) {
      cases.push({ id: `${fixture}.${variant}.${endpoint}`, endpoint, body: fixture, params: { group_indicator: group, ...params } });
    }
  }
}
cases.push(
  { id: 'e2e60.ps-nn.summary-threshold005', endpoint: 'summary', body: 'e2e60', params: { group_indicator: 'group', ...nn(['age', 'bmi']), balance_threshold: '0.05' } },
  { id: 'ratio.ps-nn-r2.summary-threshold02', endpoint: 'summary', body: 'ratio', params: { group_indicator: 'group', ...nn(['age', 'bmi', 'sex'], { ratio: '2' }), balance_threshold: '0.2' } },
);

// Validation (400), unsatisfiable (422) and unexpected (500) responses.
const errors = {
  'bad-method': { group_indicator: 'group', matching_method: 'genetic', ratio: '1' },
  'bad-algorithm': { group_indicator: 'group', ...ps(['age']), algorithm: 'full' },
  'ratio-zero': { group_indicator: 'group', ...nn(['age']), ratio: '0' },
  'ratio-missing': { group_indicator: 'group', matching_method: 'propensity_score', algorithm: 'nearest', covariates: '["age"]' },
  'covariates-not-json': { group_indicator: 'group', ...nn(['age']), covariates: 'age,bmi' },
  'covariates-empty-name': { group_indicator: 'group', ...nn(['age']), covariates: '["age",""]' },
  'caliper-not-number': { group_indicator: 'group', ...nn(['age']), caliper: 'wide' },
  'replace-not-boolean': { group_indicator: 'group', ...nn(['age']), replace: 'maybe' },
  'tolerance-unknown-variable': { group_indicator: 'group', ...vm(['age'], { bmi: 1 }) },
  'tolerance-not-number': { group_indicator: 'group', ...vm(['age', 'bmi'], { bmi: 'x' }) },
  'group-missing': { ...nn(['age']) },
  'unknown-column': { group_indicator: 'group', ...nn(['height']) },
  'unsatisfiable-caliper': { group_indicator: 'group', ...vm(['age'], { age: 0.0001 }), matching_variables: '["age","bmi"]' },
};
for (const [name, params] of Object.entries(errors)) {
  cases.push({ id: `error.${name}.result_data`, endpoint: 'result_data', body: 'e2e60', params });
}
cases.push(
  { id: 'error.threshold-negative.summary', endpoint: 'summary', body: 'e2e60', params: { group_indicator: 'group', ...nn(['age']), balance_threshold: '-1' } },
  { id: 'columns.e2e60.numeric_columns', endpoint: 'numeric_columns', method: 'GET', body: 'e2e60', params: {} },
  { id: 'columns.large2000.numeric_columns', endpoint: 'numeric_columns', method: 'GET', body: 'large2000', params: {} },
  { id: 'columns.exact.boolean_columns', endpoint: 'boolean_columns', method: 'GET', body: 'exact', params: {} },
  { id: 'columns.quoted.boolean_columns', endpoint: 'boolean_columns', method: 'GET', body: 'quoted', params: {} },
);

fs.writeFileSync(path.join(here, 'r-cases.json'), JSON.stringify(cases, null, 1) + '\n');
console.log(`${Object.keys(files).length} CSV fixtures, ${cases.length} R cases`);
