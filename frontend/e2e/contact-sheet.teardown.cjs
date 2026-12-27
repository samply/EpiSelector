// Global teardown: assemble all stage screenshots into report/contact-sheet.html and .png.
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const outputDir = path.join(__dirname, 'screenshots');
const runsDir = path.join(__dirname, 'runs');
const reportDir = path.join(__dirname, 'contact-sheet');
const keepRuns = Math.max(1, Number.parseInt(process.env.E2E_KEEP_RUNS ?? '20', 10) || 20);

const escapeHtml = value => value.replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

const sortedDirs = dir => fs.readdirSync(dir, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
  .map(entry => entry.name)
  .sort();

function collectSections() {
  const sections = [];
  for (const name of sortedDirs(outputDir)) {
    const stagesDir = path.join(outputDir, name, 'stages');
    if (!fs.existsSync(stagesDir)) continue;
    const stages = fs.readdirSync(stagesDir).filter(file => file.endsWith('.png')).sort();
    if (stages.length === 0) continue;
    const downloadsDir = path.join(outputDir, name, 'downloads');
    const downloads = fs.existsSync(downloadsDir)
      ? fs.readdirSync(downloadsDir).filter(file => fs.statSync(path.join(downloadsDir, file)).isFile()).sort()
      : [];
    sections.push({
      title: name,
      downloads,
      stages: stages.map(file => ({ name: file, file: path.join('..', 'screenshots', name, 'stages', file) })),
    });
  }
  return sections;
}

// The checkout's commit; the stack under test may run images built from another state.
function gitCommit() {
  try {
    const git = args => execFileSync('git', args, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return { commit: git(['rev-parse', '--short', 'HEAD']), dirty: git(['status', '--porcelain', '--untracked-files=no']) !== '' };
  } catch {
    return { commit: null, dirty: false };
  }
}

function archiveRun(sections) {
  const createdAt = new Date().toISOString();
  const id = createdAt.replace(/[:.]/g, '-');
  const run = { id, createdAt, ...gitCommit(), failed: false, sections: [] };
  for (const section of sections) {
    const target = path.join(runsDir, id, section.title, 'stages');
    fs.mkdirSync(target, { recursive: true });
    const stages = [];
    for (const stage of section.stages) {
      const bytes = fs.readFileSync(path.join(outputDir, section.title, 'stages', stage.name));
      fs.writeFileSync(path.join(target, stage.name), bytes);
      stages.push({ name: stage.name, hash: crypto.createHash('sha256').update(bytes).digest('hex') });
      if (stage.name.startsWith('FAILURE')) run.failed = true;
    }
    run.sections.push({ title: section.title, stages });
  }
  fs.writeFileSync(path.join(runsDir, id, 'run.json'), JSON.stringify(run, null, 1));
}

function loadRuns() {
  if (!fs.existsSync(runsDir)) return [];
  return sortedDirs(runsDir)
    .filter(name => fs.existsSync(path.join(runsDir, name, 'run.json')))
    .map(name => JSON.parse(fs.readFileSync(path.join(runsDir, name, 'run.json'), 'utf8')))
    .reverse();
}

// Deletes only directories that carry a run.json; runs marked as a reference (run.json "reference") are kept.
function pruneRuns() {
  for (const run of loadRuns().filter(run => !run.reference).slice(keepRuns)) {
    fs.rmSync(path.join(runsDir, run.id), { recursive: true, force: true });
  }
}

function diffScript() {
  return `
const runs = JSON.parse(document.getElementById('runs-data').textContent);
const selectA = document.getElementById('run-a');
const selectB = document.getElementById('run-b');
const onlyChanged = document.getElementById('only-changed');
const boost = document.getElementById('boost');
const output = document.getElementById('diff-output');
const summary = document.getElementById('diff-summary');

for (const tab of document.querySelectorAll('[data-tab]')) {
  tab.addEventListener('click', () => {
    for (const other of document.querySelectorAll('[data-tab]')) other.classList.toggle('active', other === tab);
    for (const panel of document.querySelectorAll('.panel')) panel.hidden = panel.id !== tab.dataset.tab;
  });
}

const label = (run, index) => new Date(run.createdAt).toLocaleString()
  + (run.commit ? ' · ' + run.commit + (run.dirty ? '+changes' : '') : '')
  + (index === 0 ? ' (latest)' : '') + (run.failed ? ' (failed)' : '')
  + (run.reference ? ' (reference: ' + run.reference + ')' : '');
runs.forEach((run, index) => {
  selectA.add(new Option(label(run, index), run.id));
  selectB.add(new Option(label(run, index), run.id));
});
const referenceRun = runs.slice(1).find(run => run.reference);
selectA.value = (referenceRun || runs[1] || runs[0] || {}).id;
selectB.value = (runs[0] || {}).id;

const src = (run, section, stage) => encodeURI('../runs/' + run.id + '/' + section + '/stages/' + stage);
const stageMap = run => new Map(run.sections.flatMap(section => section.stages.map(stage => [section.title + '/' + stage.name, stage])));

function image(url, alt) {
  const img = document.createElement('img');
  img.src = url;
  img.alt = alt;
  img.loading = 'lazy';
  return img;
}

function cell(title, content) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = title;
  figure.append(caption);
  if (content) {
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noreferrer';
    if (content.tagName === 'IMG') link.href = content.src;
    link.append(content);
    figure.append(link);
  } else {
    const missing = document.createElement('p');
    missing.className = 'missing';
    missing.textContent = 'Not in this run';
    figure.append(missing);
  }
  return figure;
}

function render() {
  output.textContent = '';
  const runA = runs.find(run => run.id === selectA.value);
  const runB = runs.find(run => run.id === selectB.value);
  if (!runA || !runB) {
    summary.textContent = 'At least one archived run is needed.';
    return;
  }
  const stagesA = stageMap(runA);
  const stagesB = stageMap(runB);
  const keys = [...new Set([...stagesA.keys(), ...stagesB.keys()])].sort();
  const counts = { identical: 0, differs: 0, missing: 0 };
  let currentSection = '';
  for (const key of keys) {
    const [section, stage] = [key.slice(0, key.indexOf('/')), key.slice(key.indexOf('/') + 1)];
    const a = stagesA.get(key);
    const b = stagesB.get(key);
    const status = !a || !b ? 'missing' : a.hash === b.hash ? 'identical' : 'differs';
    counts[status] += 1;
    if (onlyChanged.checked && status === 'identical') continue;
    if (section !== currentSection) {
      currentSection = section;
      const heading = document.createElement('h2');
      heading.textContent = section;
      output.append(heading);
    }
    const row = document.createElement('div');
    row.className = 'diff-row ' + status;
    const title = document.createElement('h3');
    title.textContent = stage.replace(/\\.png$/, '') + ' ';
    const badge = document.createElement('span');
    badge.className = 'badge ' + status;
    badge.textContent = status === 'missing' ? (a ? 'only in A' : 'only in B') : status;
    title.append(badge);
    const grid = document.createElement('div');
    grid.className = 'grid diff-grid';
    grid.append(
      cell('A', a ? image(src(runA, section, stage), 'A ' + stage) : null),
      cell('B', b ? image(src(runB, section, stage), 'B ' + stage) : null),
    );
    if (a && b) {
      const blend = document.createElement('div');
      blend.className = 'blend';
      const top = image(src(runB, section, stage), 'B ' + stage);
      top.className = 'difference';
      blend.append(image(src(runA, section, stage), 'A ' + stage), top);
      const figure = cell('Difference (black = unchanged)', null);
      figure.querySelector('.missing').replaceWith(blend);
      grid.append(figure);
    } else {
      grid.append(cell('Difference', null));
    }
    row.append(title, grid);
    output.append(row);
  }
  summary.textContent = counts.identical + ' identical, ' + counts.differs + ' differ, ' + counts.missing + ' only in one run';
}

const langRun = document.getElementById('lang-run');
const langOutput = document.getElementById('lang-output');
const langSummary = document.getElementById('lang-summary');

runs.forEach((run, index) => langRun.add(new Option(label(run, index), run.id)));
langRun.value = (runs[0] || {}).id;

const splitLanguages = run => ({
  german: run.sections.filter(section => /german/i.test(section.title)),
  english: run.sections.filter(section => /english/i.test(section.title)),
});

// Pair the PS section with the PS section and VM with VM: Playwright truncates
// test titles identically for both languages, so folder names cannot be matched.
const sectionKind = section => {
  const names = (section?.stages ?? []).map(stage => stage.name);
  if (names.some(name => name.startsWith('12-caliper'))) return 'ps';
  if (names.some(name => name.startsWith('10-comparison-groups'))) return 'vm';
  return 'unknown';
};

function pairLanguageSections(run) {
  const { german, english } = splitLanguages(run);
  const byKind = sections => {
    const groups = { ps: [], vm: [], unknown: [] };
    for (const section of sections) (groups[sectionKind(section)] ??= []).push(section);
    return groups;
  };
  const de = byKind(german);
  const en = byKind(english);
  const pairs = [];
  for (const kind of ['ps', 'vm', 'unknown']) {
    for (let i = 0; i < Math.max(de[kind].length, en[kind].length); i++) {
      pairs.push({ kind, german: de[kind][i] || null, english: en[kind][i] || null });
    }
  }
  return pairs;
}

function langCell(title, run, section, stage) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = title;
  figure.append(caption);
  if (section && stage) {
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.href = encodeURI('../runs/' + run.id + '/' + section.title + '/stages/' + stage);
    const img = document.createElement('img');
    img.src = link.href;
    img.alt = title + ' ' + stage;
    img.loading = 'lazy';
    link.append(img);
    figure.append(link);
  } else {
    const missing = document.createElement('p');
    missing.className = 'missing';
    missing.textContent = 'Not in this run';
    figure.append(missing);
  }
  return figure;
}

function renderLang() {
  langOutput.textContent = '';
  const run = runs.find(run => run.id === langRun.value);
  if (!run) { langSummary.textContent = 'No archived runs.'; return; }
  const pairs = pairLanguageSections(run);
  if (pairs.length === 0) {
    langSummary.textContent = 'This run has no German/English section pair to compare.';
    return;
  }
  const counts = { identical: 0, differs: 0, missing: 0 };
  for (let i = 0; i < pairs.length; i++) {
    const { german: de, english: en, kind } = pairs[i];
    const heading = document.createElement('h2');
    heading.textContent = (kind === 'ps' ? 'Propensity score' : kind === 'vm' ? 'Variable matching' : 'Unclassified') + ' - test pair ' + (i + 1);
    langOutput.append(heading);

    const deStages = new Map((de?.stages ?? []).map(stage => [stage.name, stage.hash]));
    const enStages = new Map((en?.stages ?? []).map(stage => [stage.name, stage.hash]));
    const names = [...new Set([...deStages.keys(), ...enStages.keys()])].sort();

    for (const name of names) {
      const a = deStages.get(name);
      const b = enStages.get(name);
      const status = !a || !b ? 'missing' : a.hash === b.hash ? 'identical' : 'differs';
      counts[status] += 1;
      const row = document.createElement('div');
      row.className = 'diff-row ' + status;
      const title = document.createElement('h3');
      title.textContent = name.replace(/\.png$/, '') + ' ';
      const badge = document.createElement('span');
      badge.className = 'badge ' + status;
      badge.textContent = status === 'missing' ? (a ? 'only in German' : 'only in English') : status;
      title.append(badge);
      const grid = document.createElement('div');
      grid.className = 'grid lang-grid';
      grid.append(
        langCell('German', run, de, name),
        langCell('English', run, en, name),
      );
      row.append(title, grid);
      langOutput.append(row);
    }
  }
  langSummary.textContent = counts.identical + ' identical, ' + counts.differs + ' differ, ' + counts.missing + ' only in one language';
}

langRun.addEventListener('change', renderLang);
renderLang();

selectA.addEventListener('change', render);
selectB.addEventListener('change', render);
onlyChanged.addEventListener('change', render);
boost.addEventListener('change', () => output.classList.toggle('boost', boost.checked));
render();
`;
}

function buildHtml(sections, runs) {
  const total = sections.reduce((sum, section) => sum + section.stages.length, 0);
  const sheet = sections.map(section => `
    <section>
      <h2>${escapeHtml(section.title)}</h2>
      ${section.downloads.length ? `<p class="downloads">Downloads: ${escapeHtml(section.downloads.join(', '))}</p>` : ''}
      <div class="grid">
        ${section.stages.map(stage => `
          <figure class="${stage.name.startsWith('FAILURE') ? 'failure' : ''}">
            <figcaption>${escapeHtml(stage.name.replace(/\.png$/, ''))}</figcaption>
            <a href="${encodeURI(stage.file)}" target="_blank" rel="noreferrer">
              <img src="${encodeURI(stage.file)}" alt="${escapeHtml(stage.name)}">
            </a>
          </figure>`).join('\n')}
      </div>
    </section>`).join('\n');
  const runsJson = JSON.stringify(runs.map(run => ({
    id: run.id, createdAt: run.createdAt, commit: run.commit ?? null, dirty: run.dirty ?? false, failed: run.failed, sections: run.sections,
  }))).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>EpiSelector walkthrough contact sheet</title>
<style>
  body { font-family: -apple-system, sans-serif; margin: 20px; background: #f5f5f5; color: #222; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  h2 { font-size: 16px; margin: 22px 0 10px; }
  h3 { font-size: 14px; margin: 16px 0 8px; font-weight: 600; }
  .summary { color: #555; font-size: 13px; margin: 0 0 10px; }
  .tabs { display: flex; gap: 4px; margin: 12px 0 4px; border-bottom: 1px solid #c5c5c5; }
  .tabs button { font: inherit; font-size: 14px; padding: 6px 14px; border: 1px solid #c5c5c5; border-bottom: none; border-radius: 6px 6px 0 0; background: #e8e8e8; cursor: pointer; }
  .tabs button.active { background: white; font-weight: 600; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .diff-grid { grid-template-columns: repeat(3, 1fr); }
  .lang-grid { grid-template-columns: repeat(2, 1fr); }
  figure { margin: 0; background: white; border: 1px solid #c5c5c5; border-radius: 6px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
  figcaption { font-size: 13px; padding: 5px 8px; border-bottom: 1px solid #e5e5e5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  figure.failure figcaption { color: #b11b18; font-weight: 700; }
  img { display: block; width: 100%; height: auto; }
  .downloads { font-size: 12px; color: #555; margin: 0 0 8px; }
  .controls { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; font-size: 14px; margin: 14px 0 6px; }
  .controls select { font: inherit; padding: 3px 6px; }
  .blend { position: relative; background: black; }
  .blend img.difference { position: absolute; inset: 0; mix-blend-mode: difference; }
  .boost .blend { filter: brightness(6); }
  .missing { color: #777; font-size: 13px; padding: 24px 8px; margin: 0; text-align: center; }
  .badge { font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 10px; margin-left: 6px; }
  .badge.identical { background: #e3f1e5; color: #1e6b2e; }
  .badge.differs { background: #fff1d6; color: #8a5300; }
  .badge.missing { background: #f9dcdb; color: #b11b18; }
</style>
</head>
<body>
<h1>EpiSelector walkthrough contact sheet</h1>
<p class="summary">${total} screenshots across ${sections.length} test run(s) &middot; generated ${new Date().toISOString()} &middot; ${runs.length} archived run(s), keeping the last ${keepRuns} &middot; click any image for the full-size file</p>
<nav class="tabs">
  <button type="button" class="active" data-tab="tab-sheet">Contact sheet</button>
  <button type="button" data-tab="tab-diff">Diff</button>
  <button type="button" data-tab="tab-lang">DE &harr; EN</button>
</nav>
<div class="panel" id="tab-sheet">
${sheet}
</div>
<div class="panel" id="tab-diff" hidden>
  <div class="controls">
    <label>Run A <select id="run-a"></select></label>
    <label>Run B <select id="run-b"></select></label>
    <label><input type="checkbox" id="only-changed" checked> Only stages that differ</label>
    <label><input type="checkbox" id="boost"> Amplify differences</label>
  </div>
  <p class="summary" id="diff-summary"></p>
  <div id="diff-output"></div>
</div>
<div class="panel" id="tab-lang" hidden>
  <div class="controls">
    <label>Run <select id="lang-run"></select></label>
  </div>
  <p class="summary" id="lang-summary"></p>
  <div id="lang-output"></div>
</div>
<script type="application/json" id="runs-data">${runsJson}</script>
<script>${diffScript()}</script>
</body>
</html>`;
}

module.exports = async () => {
  try {
    if (!fs.existsSync(outputDir)) {
      console.warn('[contact-sheet] No screenshots directory; skipping.');
      return;
    }
    const sections = collectSections();
    if (sections.length === 0) {
      console.warn('[contact-sheet] No stage screenshots found; skipping.');
      return;
    }
    archiveRun(sections);
    pruneRuns();
    const runs = loadRuns();

    fs.mkdirSync(reportDir, { recursive: true });
    const htmlFile = path.join(reportDir, 'contact-sheet.html');
    fs.writeFileSync(htmlFile, buildHtml(sections, runs));

    const browser = await chromium.launch({
      channel: process.env.E2E_BROWSER_CHANNEL || 'chrome',
      headless: true,
    });
    try {
      // deviceScaleFactor 2 downsamples the 1440px stages to ~830 physical pixels per cell; at 1x they alias.
      const page = await browser.newPage({
        viewport: { width: 1720, height: 1200 },
        deviceScaleFactor: 2,
      });
      await page.goto(encodeURI(`file://${htmlFile}`));
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('#tab-sheet img')).every(img => img.complete && img.naturalWidth > 0),
        { timeout: 30_000 },
      );
      const pngFile = path.join(reportDir, 'contact-sheet.png');
      await page.screenshot({ path: pngFile, fullPage: true, animations: 'disabled' });
      const total = sections.reduce((sum, section) => sum + section.stages.length, 0);
      console.warn(`[contact-sheet] ${total} stages from ${sections.length} test run(s), ${runs.length} archived run(s) -> ${pngFile} (clickable, with diff tab: ${htmlFile})`);
    } finally {
      await browser.close();
    }
  } catch (error) {
    // Inspection aid only: never turn a finished test run into a failure here.
    console.warn(`[contact-sheet] Contact sheet unavailable, run results are unaffected: ${error.message}`);
  }
};
