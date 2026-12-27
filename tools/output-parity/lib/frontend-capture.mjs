import './src-loader.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { columnNames, frontendRequire, parseCsv, repoRoot, uploadBody } from './upload.mjs';

const { values: args } = parseArgs({ options: { out: { type: 'string' }, inputs: { type: 'string' }, only: { type: 'string' } } });
const only = new Set((args.only ?? 'charts,pdf,markdown,csv,papaparse').split(','));
const outDir = path.resolve(args.out);
const inputsDir = path.resolve(args.inputs ?? args.out);
const fixturesDir = path.join(repoRoot, 'tools', 'output-parity', 'fixtures');
const src = path.join(repoRoot, 'frontend', 'src');
const LANGS = ['de', 'en'];

const importSrc = (rel) => import(path.join(src, rel));
const i18next = frontendRequire('i18next');
const packs = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await importSrc(`locales/${l}/locale.js`)).default])));
const { buildI18nOptions } = await importSrc('i18n/i18nConfig.js');

function translator(lang) {
  const instance = i18next.createInstance();
  const resources = Object.fromEntries(LANGS.map((l) => [l, packs[l].namespaces]));
  instance.init({ ...buildI18nOptions({ resources, supportedLngs: LANGS }), lng: lang, debug: false });
  return instance.t.bind(instance);
}

const write = (rel, data) => {
  const file = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
};

const rApiBody = (caseId) => JSON.parse(fs.readFileSync(path.join(inputsDir, 'r', 'api', `${caseId}.body`), 'utf8'));
const csvHeaders = (fixture) => columnNames(parseCsv(fs.readFileSync(path.join(fixturesDir, 'csv', `${fixture}.csv`), 'utf8')));

if (only.has('papaparse')) {
  for (const file of fs.readdirSync(path.join(fixturesDir, 'csv')).sort()) {
    const parsed = parseCsv(fs.readFileSync(path.join(fixturesDir, 'csv', file), 'utf8'));
    write(`frontend/papaparse/${file.replace(/\.csv$/, '')}.json`, JSON.stringify({ parse: parsed, body: uploadBody(parsed) }, null, 1) + '\n');
  }
}

if (only.has('csv')) {
  const { buildResultCsv, resultCsvHeaders } = await importSrc('model/resultCsv.js');
  const exportsToCapture = [
    ['e2e60.ps-nn.result_data', 'e2e60'],
    ['e2e60.vm-tol.result_data', 'e2e60'],
    ['exact.vm-tol-replace.result_data', 'exact'],
    ['ratio.ps-opt-r3.result_data', 'ratio'],
    ['quoted.ps-nn.result_data', 'quoted'],
    ['german_decimal.ps-nn.result_data', 'german_decimal'],
  ];
  for (const [caseId, fixture] of exportsToCapture) {
    const rows = rApiBody(caseId);
    write(`frontend/csv/${caseId}.csv`, buildResultCsv(resultCsvHeaders(csvHeaders(fixture), rows), rows));
  }
}

// Mirrors Dataexport.buildProtocolData.
async function protocolInputs() {
  const { buildMatchingParameterRows } = await importSrc('model/matchingParameters.js');
  const { calculateMatchingVariableCounts } = await importSrc('model/matchingVariableCounts.js');
  const { formatNumber } = await importSrc('i18n/localeFormat.js');

  const longSummary = Array.from({ length: 45 }, (_, i) => ({
    row_names: `variable_${String(i + 1).padStart(2, '0')}`,
    unadjusted_means_treated: 10 + i * 1.234567,
    unadjusted_means_control: 9.5 + i * 1.2,
    unadjusted_mean_diff: (i % 7) * 0.0371 - 0.1,
    adjusted_means_treated: 10 + i * 1.23,
    adjusted_means_control: 10.01 + i * 1.23,
    adjusted_mean_diff: (i % 5) * 0.0213 - 0.04,
    balance_covariates_post_matching: i % 3 === 0 ? 'Not Balanced' : 'Balanced',
    prematch_cases: 1234, prematch_controls: 5678, postmatch_cases: 1200, postmatch_controls: 1200,
  }));

  const ps = (group, covariates, extra = {}) => ({
    isMatchingMethod: 'Propensity Score', isGroupIndicator: group, isVariableGroupIndicator: 'defaultVariableGroupIndicator',
    isAllCovariates: covariates.map((name) => ({ var: name })), isAllMatchingVariables: [], isRatio: '1',
    isScoreMethod: 'Logistische Regression', isAlgorithm: 'nearest', isReplacement: 'FALSE', isCaliper: 'defaultCaliper',
    isMatchingTolerances: '', ...extra,
  });
  const vm = (group, variables, tolerances, extra = {}) => ({
    isMatchingMethod: 'Exaktes Matching', isGroupIndicator: 'defaultGroupIndicator', isVariableGroupIndicator: group,
    isAllCovariates: [], isAllMatchingVariables: variables.map((name) => ({ var: name })), isRatio: '1',
    isScoreMethod: 'defaultScoreMethod', isAlgorithm: 'defaultAlgorithm', isReplacement: 'FALSE', isCaliper: 'defaultCaliper',
    isMatchingTolerances: tolerances, ...extra,
  });

  const scenarios = {
    'e2e60-ps': { summary: rApiBody('e2e60.ps-nn-cal1.summary'), columns: csvHeaders('e2e60'), context: ps('group', ['age', 'bmi'], { isCaliper: '1' }) },
    'e2e60-vm': { summary: rApiBody('e2e60.vm-tol.summary'), columns: csvHeaders('e2e60'), context: vm('group', ['age', 'bmi'], ['0', '0.3']) },
    'large2000-opt-r2': { summary: rApiBody('large2000.ps-opt-r2.summary'), columns: csvHeaders('large2000'), context: ps('group', ['age', 'bmi', 'sex'], { isAlgorithm: 'optimal', isRatio: '2' }) },
    'long-45-variables': { summary: longSummary, columns: longSummary.map((r) => r.row_names).concat(['group']), context: ps('treated', longSummary.map((r) => r.row_names), { isReplacement: 'TRUE', isCaliper: '0.25' }) },
  };

  return (lang) => {
    const t = translator(lang);
    const localizedBalance = (value) => {
      if (value === 'Balanced') return t('results:status.balanced');
      if (value === 'Not Balanced') return t('results:status.notBalanced');
      return value || t('results:status.balanced');
    };
    return Object.entries(scenarios).map(([name, { summary, columns, context }]) => {
      const group = context.isGroupIndicator === 'defaultGroupIndicator' ? context.isVariableGroupIndicator : context.isGroupIndicator;
      const tableColumn = [t('export:protocol.colVariable'), `${group}=0`, `${group}=1`, t('export:protocol.colDifference'),
        `${group}=0`, `${group}=1`, t('export:protocol.colDifference'), t('export:protocol.colBalance')];
      const fmt = (v) => formatNumber(v, lang, { minimumFractionDigits: 4, maximumFractionDigits: 4 });
      const tableRows = summary.map((v) => [v.row_names || '', fmt(v.unadjusted_means_treated), fmt(v.unadjusted_means_control),
        fmt(v.unadjusted_mean_diff), fmt(v.adjusted_means_treated), fmt(v.adjusted_means_control), fmt(v.adjusted_mean_diff),
        localizedBalance(v.balance_covariates_post_matching)]);
      const parameterRows = buildMatchingParameterRows({ t, ...context });
      const counts = calculateMatchingVariableCounts(columns, context.isMatchingMethod);
      const first = summary[0] || {};
      const numbers = [first.prematch_cases, first.prematch_controls, first.postmatch_cases, first.postmatch_controls].map(Number);
      const protocolData = {
        tableColumn, tableRows, parameterRows,
        counts: counts.preMatchingVariableCount > 0 && numbers.every(Number.isFinite)
          ? { ...counts, preCases: numbers[0], preControls: numbers[1], postCases: numbers[2], postControls: numbers[3] }
          : null,
      };
      return { name, t, protocolData };
    });
  };
}

if (only.has('markdown') || only.has('pdf')) {
  const scenariosFor = await protocolInputs();
  const { buildMatchingProtokollMarkdown } = await importSrc('model/protocolMarkdown.js');
  const { buildProtocolPdf } = await importSrc('model/protocolPdf.js');
  for (const lang of LANGS) {
    for (const { name, t, protocolData } of scenariosFor(lang)) {
      if (only.has('markdown')) {
        write(`frontend/markdown/${lang}-${name}.md`, buildMatchingProtokollMarkdown({ t, locale: lang, ...protocolData }));
      }
      if (only.has('pdf')) {
        const doc = buildProtocolPdf({ t, locale: lang, font: packs[lang].pdf.font, protocolData });
        // Fixed metadata so identical content yields identical bytes.
        doc.setCreationDate?.(new Date(Date.UTC(2026, 0, 1)));
        doc.setFileId?.('00000000000000000000000000000000');
        const base = `frontend/pdf/${lang}-${name}`;
        write(`${base}.pdf`, Buffer.from(doc.output('arraybuffer')));
        const pdfFile = path.join(outDir, `${base}.pdf`);
        write(`${base}.txt`, execFileSync('pdftotext', ['-layout', '-enc', 'UTF-8', pdfFile, '-']));
        const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [pdfFile]).toString())[1]);
        write(`${base}.pages.json`, JSON.stringify({ pages }) + '\n');
        execFileSync('pdftoppm', ['-r', '100', '-png', pdfFile, path.join(outDir, `${base}-page`)]);
      }
    }
  }
}

if (only.has('charts')) {
  const { buildBalancePieChartOptions, buildBoxplotChartOptions, buildHistogramChartOptions } = await importSrc('model/chartOptions.js');
  const serialize = (options) => JSON.stringify(options, (key, value) => (typeof value === 'function' ? { __function__: value.toString() } : value), 1);

  // Sizes as in DynamicResults.js; data shaped as its setHistograms/setBoxplots/setPiechart fill it in.
  const charts = (t) => {
    const categories = ['35', '36', '37', '38', '39'];
    const histogram = (pre, width, showYLabels, values) => {
      const options = buildHistogramChartOptions(t, { width, height: 215, showYLabels, pre });
      options.xAxis[0].categories = categories;
      options.xAxis[0].title.text = 'age';
      options.series[0].data = values.slice(0, 5);
      options.series[1].data = values.slice(5).map((v) => -v);
      options.series[0].name = 'group=0';
      options.series[1].name = 'group=1';
      return options;
    };
    const boxplot = (pre, width, showYLabels, boxes, outliers) => {
      const options = buildBoxplotChartOptions(t, { width, height: 251, showYLabels, pre });
      options.xAxis.categories = ['0', '1'];
      options.xAxis.title.text = 'group';
      options.yAxis.title.text = 'bmi';
      options.yAxis.min = 19.5;
      options.yAxis.max = 31.25;
      options.series[0].data = boxes;
      options.series[1].data = outliers;
      return options;
    };
    const pie = buildBalancePieChartOptions(t, ['#1c4189', '#b11b18']);
    pie.series[0].data = [{ name: t('results:chart.pieBalancedLabel', { count: 3, total: 4 }), y: 3 }, { name: '', y: 1 }];
    return {
      'histogram-pre': histogram(true, 140, false, [12.5, 25, 37.5, 15, 10, 10, 20, 30, 25, 15]),
      'histogram-post': histogram(false, 185, true, [20, 20, 20, 20, 20, 18.75, 21.25, 20, 20, 20]),
      'boxplot-pre': boxplot(true, 140, false, [[20.1, 22.5, 24.25, 26, 29.5], [19.5, 23, 25.5, 27.75, 31.25]], [[1, 30.9]]),
      'boxplot-post': boxplot(false, 185, true, [[20.1, 22.5, 24.25, 26, 29.5], [20.3, 22.7, 24.4, 26.2, 29.6]], []),
      pie,
    };
  };

  const { chromium } = frontendRequire('@playwright/test');
  const browser = await chromium.launch({ channel: process.env.E2E_BROWSER_CHANNEL || 'chrome', headless: true });
  try {
    write('frontend/charts/browser.json', JSON.stringify({ browser: browser.version() }) + '\n');
    for (const lang of LANGS) {
      for (const [name, options] of Object.entries(charts(translator(lang)))) {
        const base = `frontend/charts/${lang}-${name}`;
        const json = serialize(options);
        write(`${base}.options.json`, json + '\n');
        const page = await browser.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 1 });
        try {
          await page.setContent('<!doctype html><html><body style="margin:0"><div id="chart" style="display:inline-block"></div></body></html>');
          // Highcharts derives element ids from Math.random; a fixed sequence keeps the SVG stable.
          await page.evaluate(() => {
            let seed = 1;
            Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
          });
          await page.addScriptTag({ path: frontendRequire.resolve('highcharts/highcharts.js') });
          await page.addScriptTag({ path: frontendRequire.resolve('highcharts/highcharts-more.js') });
          const svg = await page.evaluate(({ json, lang: langOptions }) => {
            const revive = (key, value) => (value && typeof value === 'object' && typeof value.__function__ === 'string'
              ? (0, eval)(`(${value.__function__})`) : value);
            window.Highcharts.setOptions({ lang: langOptions, chart: { animation: false }, plotOptions: { series: { animation: false } } });
            const chart = window.Highcharts.chart('chart', JSON.parse(json, revive));
            return chart.container.querySelector('svg').outerHTML;
          }, { json, lang: packs[lang].highcharts.lang });
          write(`${base}.svg`, svg + '\n');
          await page.locator('#chart').screenshot({ path: path.join(outDir, `${base}.png`), animations: 'disabled' });
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}
