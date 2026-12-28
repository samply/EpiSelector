const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Synthetic data: no private rows; overlapping groups produce a non-empty match.
const fixture = path.join(os.tmpdir(), 'episelector-e2e-overlap.csv');
const rows = ['group,age,bmi'];
for (let i = 0; i < 30; i++) {
  const age = 35 + (i % 10);
  const bmi = 22 + (i % 6) * 0.5;
  rows.push(`0,${age},${bmi}`, `1,${age},${(bmi + 0.1).toFixed(1)}`);
}
fs.writeFileSync(fixture, `${rows.join('\n')}\n`);

const blankCellsFixture = path.join(os.tmpdir(), 'episelector-e2e-blank-cells.csv');
fs.writeFileSync(blankCellsFixture, 'group,age,bmi,smoker\n0,35,22.0,1\n1,35,,0\n0,36,22.5,\n1,36,22.6,1\n');

// UI strings per language, mirroring frontend/src/locales/<lang>/*.json. The browser
// locale selects the language (detector path); routes and dataset columns are shared.
const STRINGS = {
  de: {
    demoCardTitle: 'Demo-Modus',
    demoClose: 'Demo-Hinweis schließen',
    understood: 'Verstanden',
    login: 'Anmelden',
    usernameField: 'Benutzername',
    profileMenu: 'Mein Profil',
    local: 'Lokal',
    importSuccess: 'CSV erfolgreich importiert.',
    noteBlankCells: 'Hinweis: Folgende Spalten enthalten leere Zellen: bmi, smoker.',
    tileVM: /Variablen-Matching/,
    scoreLogistic: 'Logistische Regression',
    withoutReplacement: 'Ohne Zurücklegen',
    next: /^Weiter/,
    done: /Fertig/,
    countsPre: /Prä-Matching:.*60 Beobachtungen/,
    countsPost: /Post-Matching:.*[1-9]\d* Beobachtungen/,
    loading: 'Lade Matching-Ergebnisse...',
    profileLoading: 'Lade gespeicherte Matching-Vorlagen...',
    noData: 'Keine Daten verfügbar',
    exportPdf: /Matching-Protokoll herunterladen \(PDF\)/,
    exportMd: /Matching-Protokoll herunterladen \(Markdown\)/,
    exportCsv: /Datensatz.*herunterladen/,
    saveButton: 'Matching-Vorlage speichern',
    nameField: 'Name der Matching-Vorlage',
    save: 'Speichern',
    detailsDialog: /Details der Matching-Vorlage/,
  },
  en: {
    demoCardTitle: 'Demo mode',
    demoClose: 'Close demo notice',
    understood: 'Understood',
    login: 'Log in',
    usernameField: 'Username',
    profileMenu: 'My profile',
    local: 'Local',
    importSuccess: 'CSV successfully imported.',
    noteBlankCells: 'Note: The following columns contain blank cells: bmi, smoker.',
    tileVM: 'Variable matching',
    scoreLogistic: 'Logistic Regression',
    withoutReplacement: 'Without replacement',
    next: /^Next/,
    done: /^Done/,
    countsPre: /Pre-matching:.*variables, 60 observations/,
    countsPost: /Post-matching:.*[1-9]\d* observations/,
    loading: 'Loading matching results...',
    profileLoading: 'Loading saved matching templates...',
    noData: 'No data available',
    exportPdf: /Download matching protocol \(PDF\)/,
    exportMd: /Download matching protocol \(Markdown\)/,
    exportCsv: /Download dataset/,
    saveButton: 'Save matching template',
    nameField: 'Matching template name',
    save: 'Save',
    detailsDialog: /Matching template details/,
  },
};

async function shot(page, info, label, route) {
  if (route) await expect.poll(() => decodeURIComponent(new URL(page.url()).pathname)).toBe(route);
  const file = info.outputPath('stages', `${label}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // The 101vh app shell lets menu focus scroll the page ~9px, which shifts screenshots between runs.
  await page.evaluate(() => window.scrollTo(0, 0));
  const capture = () => page.screenshot({
    fullPage: false, animations: 'disabled',
    // The demo card displays the public demo credentials; mask it in every screenshot.
    mask: [page.locator('.MuiCard-root').filter({ hasText: /Demo-Modus|Demo mode/ })],
  });
  // Wait until two consecutive captures match so late re-renders don't leak into the stage image.
  let image = await capture();
  for (let attempt = 0; attempt < 20; attempt++) {
    await page.waitForTimeout(100);
    const again = await capture();
    if (again.equals(image)) break;
    image = again;
  }
  fs.writeFileSync(file, image);
  await info.attach(label, { path: file, contentType: 'image/png' });
}

// Holds matching requests until the returned release() so the loading screen is captured every time.
async function holdRequests(page, matches) {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route(matches, async route => { await gate; await route.fallback(); });
  return release;
}

const holdResults = page => holdRequests(page, url => /\/control_selection\/(summary|result_data)/.test(url.pathname));

async function next(page, s) {
  await page.getByRole('button', { name: s.next }).click();
}

async function selectGridRow(page, name) {
  await page.getByRole('row', { name: new RegExp(name) }).getByRole('checkbox').check();
}

async function login(page, info, s) {
  if (!process.env.E2E_USERNAME || !process.env.E2E_PASSWORD) {
    throw new Error('Provide E2E_USERNAME and E2E_PASSWORD for a dedicated local test account.');
  }
  await page.getByRole('button', { name: s.login }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: s.usernameField }).fill(process.env.E2E_USERNAME);
  await dialog.locator('input[type="password"]').fill(process.env.E2E_PASSWORD);
  await dialog.getByRole('button', { name: s.login }).click();
  await expect(dialog).toBeHidden();
  await shot(page, info, '01-signed-in'); // Screenshot only after login: never capture the password form.
}

// The demo card appears once the runtime config arrives; wait for it so the mask and dismissal never race it.
async function openHome(page, s) {
  const config = page.waitForResponse(r => r.url().endsWith('/api/runtime-config/'));
  await page.goto('/');
  if ((await (await config).json()).demo) await expect(page.getByText(s.demoCardTitle)).toBeVisible();
}

async function dismissNotices(page, s) {
  const disclaimer = page.getByRole('dialog').getByRole('button', { name: s.understood });
  if (await disclaimer.isVisible().catch(() => false)) {
    await disclaimer.click();
    // While the dialog fades out the rest of the page stays aria-hidden, so the demo close button isn't found yet.
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  const closeDemo = page.getByRole('button', { name: s.demoClose });
  if (await closeDemo.isVisible().catch(() => false)) await closeDemo.click();
}

async function openUpload(page, s) {
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByText(s.local, { exact: true }).last().click();
  await next(page, s);
  await expect.poll(() => decodeURIComponent(new URL(page.url()).pathname)).toBe('/upload-data');
}

async function blankCells(page, info, s) {
  await openHome(page, s);
  await dismissNotices(page, s);
  await openUpload(page, s);
  await page.locator('#csvFileInput').setInputFiles(blankCellsFixture);
  await expect(page.getByText(s.importSuccess)).toBeVisible();
  await expect(page.getByText(s.noteBlankCells)).toBeVisible();
  await shot(page, info, '04-uploaded-blank-cells');
}

async function start(page, info, kind, s) {
  await openHome(page, s);
  await shot(page, info, '00-home', '/');
  await dismissNotices(page, s);
  if (process.env.E2E_SKIP_SAVE === '1') {
    info.annotations.push({ type: 'partial-run', description: 'Authentication and saved-template checks skipped; not a full walkthrough.' });
    await shot(page, info, '01-anonymous');
  } else {
    await login(page, info, s);
  }
  await page.getByRole('button', { name: 'Start' }).click();
  await shot(page, info, '02-data-source', '/data-source');
  await page.getByText(s.local, { exact: true }).last().click();
  await next(page, s);
  await shot(page, info, '03-upload', '/upload-data');
  await page.locator('#csvFileInput').setInputFiles(fixture);
  await expect(page.getByText(s.importSuccess)).toBeVisible();
  await shot(page, info, '04-uploaded');
  await next(page, s);
  await shot(page, info, '05-method', '/matching-method');
  await page.locator('.FormContainer').getByText(kind === 'ps' ? 'Propensity Score Matching' : s.tileVM).click();
  await shot(page, info, '06-method-selected');
  await next(page, s);
}

async function results(page, info, s, summaryResponse, release) {
  await expect(page.getByText(s.loading)).toBeVisible();
  await shot(page, info, '13-results-loading', '/matching-results');
  release();
  await expect(page.getByText(s.countsPre)).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.FormContainer table').first()).toBeVisible();
  await expect(page.getByText(s.loading)).toHaveCount(0, { timeout: 60_000 });
  await expect(page.getByText(s.noData)).toHaveCount(0);
  await expect(page.locator('.FormContainer table tbody tr').filter({ hasText: 'age' })).toHaveCount(1);
  await expect(page.getByText(s.countsPost)).toBeVisible();
  // The export page needs the parallel /summary response; leave only after it arrived.
  if (summaryResponse) await summaryResponse;
  await shot(page, info, '14-results-loaded');
  await next(page, s);
  await shot(page, info, '15-export', '/data-export');
}

async function downloadAndCheck(page, info, s, buttonName, ext, screenshot, validate) {
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: buttonName }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(ext);
  const target = info.outputPath('downloads', download.suggestedFilename());
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await download.saveAs(target);
  const contents = fs.readFileSync(target);
  expect(contents.length).toBeGreaterThan(100);
  validate(contents);
  await shot(page, info, screenshot);
}

async function exports(page, info, s) {
  await downloadAndCheck(page, info, s, s.exportPdf, /\.pdf$/i, '16-pdf-downloaded', bytes => {
    expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
  });
  await downloadAndCheck(page, info, s, s.exportMd, /\.md$/i, '17-markdown-downloaded', bytes => {
    expect(bytes.toString()).toMatch(/Matching|Propensity/i);
  });
  await downloadAndCheck(page, info, s, s.exportCsv, /\.csv$/i, '18-csv-downloaded', bytes => {
    expect(bytes.toString()).toMatch(/MatchingID|Matching weight/);
  });
}

async function saveAndRetrieve(page, request, info, kind, s) {
  const name = `E2E-${kind}`;
  const token = await page.evaluate(() => localStorage.getItem('auth_token'));
  expect(token).toBeTruthy();
  const base = new URL(page.url()).origin;
  const headers = { Authorization: `Token ${token}` };
  let savedId;
  try {
    await page.getByRole('button', { name: s.saveButton }).click();
    const dialog = page.getByRole('dialog', { name: s.saveButton });
    await dialog.getByRole('textbox', { name: s.nameField }).fill(name);
    await shot(page, info, '19-save-dialog');
    const responsePromise = page.waitForResponse(r => r.url().includes('/control_selection/matching-templates/') && r.request().method() === 'POST');
    const alertPromise = new Promise(resolve => page.once('dialog', d => d.accept().then(resolve)));
    await dialog.getByRole('button', { name: s.save }).click();
    const response = await responsePromise;
    await alertPromise;
    expect(response.ok()).toBeTruthy();
    savedId = (await response.json()).id;
    expect(savedId).toBeTruthy();
    await shot(page, info, '20-saved');

    // The saved name is not stored by the API; profile labels derive from method and group indicator.
    const releaseTemplates = await holdRequests(page, url => url.pathname.endsWith('/control_selection/matching-templates/'));
    await page.locator('.TopNav button').last().click();
    await page.getByRole('menuitem', { name: s.profileMenu }).click();
    await expect(page.getByText(s.profileLoading)).toBeVisible();
    await shot(page, info, '21-profile', '/profile');
    releaseTemplates();
    const listed = await request.get(`${base}/control_selection/matching-templates/`, { headers });
    expect(listed.ok()).toBeTruthy();
    const saved = await listed.json();
    expect(saved[0].id, 'Newest profile row must be the E2E-created template').toBe(savedId);
    const row = page.locator('.MuiTableBody-root tr').first();
    await expect(row).toContainText('group');
    await shot(page, info, '22-saved-row-visible');
    await row.locator('button').first().click({ timeout: 7_000 });
    await expect(page.getByRole('dialog', { name: s.detailsDialog })).toContainText('group');
    await shot(page, info, '23-saved-details-viewed');
    const detail = await request.get(`${base}/control_selection/matching-templates/${savedId}/`, { headers });
    expect(detail.ok()).toBeTruthy();
    const body = await detail.json();
    expect(body.group_indicator).toBe('group');
    expect(body.matching_method === 'propensity_score' || body.matching_method === 'variable_matching').toBeTruthy();
    expect(JSON.parse(body.result_dataset_json).length).toBeGreaterThan(0);
    await shot(page, info, '24-saved-dataset-retrieved');
    info.annotations.push({ type: 'not-implemented', description: 'Profile has no restore-to-workflow action; only get/view/download are available.' });
  } finally {
    if (savedId) {
      const removal = await request.delete(`${base}/control_selection/matching-templates/${savedId}/`, { headers, timeout: 10_000 });
      expect(removal.ok(), `Cleanup of E2E-only saved template ${savedId}`).toBeTruthy();
      const listed = await request.get(`${base}/control_selection/matching-templates/`, { headers });
      expect((await listed.json()).some(item => item.id === savedId)).toBeFalsy();
      if (!page.isClosed()) {
        await page.reload();
        await shot(page, info, '25-cleanup', '/profile');
      }
    }
  }
}

test.beforeEach(async ({ page }) => {
  // Server-side timestamps are pinned by the parity harness, not by this clock.
  await page.clock.install({ time: new Date('2026-01-05T10:00:00Z') });
  page.on('pageerror', error => console.error(`Browser error: ${error.message}\n${(error.stack||'').split('\n').slice(1,6).join('\n')}`));
});

test.afterEach(async ({ page }, info) => {
  if (info.status !== 'passed' && !page.isClosed()) {
    await shot(page, info, 'FAILURE-last-reached-stage').catch(() => {});
  }
});

test.afterAll(() => {
  fs.rmSync(fixture, { force: true });
  fs.rmSync(blankCellsFixture, { force: true });
});

test.describe('German walkthrough', () => {
  test.describe.configure({ mode: 'serial' });
  test.use({ locale: 'de-DE' });
  const s = STRINGS.de;

  test('German propensity-score matching: stages, exports, saved retrieval', async ({ page, request }, info) => {
    await start(page, info, 'ps', s);
    await shot(page, info, '07-group-indicator', '/group-indicator');
    await page.getByRole('radio', { name: 'group' }).check();
    await next(page, s);
    await shot(page, info, '08-covariates', '/covariates');
    await selectGridRow(page, 'age');
    await selectGridRow(page, 'bmi');
    await next(page, s);
    await shot(page, info, '09-ratio', '/matching-ratio');
    await page.getByText('1:1', { exact: true }).last().click();
    await next(page, s);
    await shot(page, info, '10-score-method', '/score-method');
    await page.getByText(s.scoreLogistic, { exact: true }).last().click();
    await next(page, s);
    await shot(page, info, '11-algorithm', '/matching-algorithm');
    await page.locator('.FormContainer').getByText(/Nearest Neighbor.*Matching/).click();
    await page.getByText(s.withoutReplacement, { exact: false }).last().click();
    await next(page, s);
    await shot(page, info, '12-caliper', '/propensity-score-caliper');
    await page.locator('.FormContainer input').fill('1');
    const release = await holdResults(page);
    const summaryResponse = page.waitForResponse(r => r.url().includes('/control_selection/summary'));
    await page.getByRole('button', { name: s.done }).click();
    await results(page, info, s, summaryResponse, release);
    await exports(page, info, s);
    if (process.env.E2E_SKIP_SAVE !== '1') await saveAndRetrieve(page, request, info, 'ps', s);
  });

  test('German variable matching: stages, exports, saved retrieval', async ({ page, request }, info) => {
    await start(page, info, 'vm', s);
    await shot(page, info, '07-matching-variables', '/matching-variables');
    await selectGridRow(page, 'age');
    await selectGridRow(page, 'bmi');
    await next(page, s);
    await shot(page, info, '08-tolerances', '/matching-tolerances');
    const bmi = page.getByRole('row', { name: /bmi/ }).getByRole('cell').last();
    await bmi.dblclick();
    await bmi.getByRole('textbox').fill('0.3');
    await bmi.getByRole('textbox').press('Enter');
    await shot(page, info, '09-tolerances-edited');
    await next(page, s);
    await shot(page, info, '10-comparison-groups', '/variable-group-indicator');
    await page.getByRole('radio', { name: 'group' }).check();
    await next(page, s);
    await shot(page, info, '11-ratio', '/matching-ratio');
    await page.getByText('1:1', { exact: true }).last().click();
    const release = await holdResults(page);
    const summaryResponse = page.waitForResponse(r => r.url().includes('/control_selection/summary'));
    await next(page, s);
    await results(page, info, s, summaryResponse, release);
    await exports(page, info, s);
    if (process.env.E2E_SKIP_SAVE !== '1') await saveAndRetrieve(page, request, info, 'vm', s);
  });

  test('German upload with blank cells: import succeeds and names the affected columns', async ({ page }, info) => {
    await blankCells(page, info, s);
  });
});

test.describe('English walkthrough', () => {
  test.describe.configure({ mode: 'serial' });
  test.use({ locale: 'en-US' });
  const s = STRINGS.en;

  test('English propensity-score matching: stages, exports, saved retrieval', async ({ page, request }, info) => {
    await start(page, info, 'ps', s);
    await shot(page, info, '07-group-indicator', '/group-indicator');
    await page.getByRole('radio', { name: 'group' }).check();
    await next(page, s);
    await shot(page, info, '08-covariates', '/covariates');
    await selectGridRow(page, 'age');
    await selectGridRow(page, 'bmi');
    await next(page, s);
    await shot(page, info, '09-ratio', '/matching-ratio');
    await page.getByText('1:1', { exact: true }).last().click();
    await next(page, s);
    await shot(page, info, '10-score-method', '/score-method');
    await page.getByText(s.scoreLogistic, { exact: true }).last().click();
    await next(page, s);
    await shot(page, info, '11-algorithm', '/matching-algorithm');
    await page.locator('.FormContainer').getByText(/Nearest Neighbor.*Matching/).click();
    await page.getByText(s.withoutReplacement, { exact: false }).last().click();
    await next(page, s);
    await shot(page, info, '12-caliper', '/propensity-score-caliper');
    await page.locator('.FormContainer input').fill('1');
    const release = await holdResults(page);
    const summaryResponse = page.waitForResponse(r => r.url().includes('/control_selection/summary'));
    await page.getByRole('button', { name: s.done }).click();
    await results(page, info, s, summaryResponse, release);
    await exports(page, info, s);
    if (process.env.E2E_SKIP_SAVE !== '1') await saveAndRetrieve(page, request, info, 'ps-en', s);
  });

  test('English variable matching: stages, exports, saved retrieval', async ({ page, request }, info) => {
    await start(page, info, 'vm', s);
    await shot(page, info, '07-matching-variables', '/matching-variables');
    await selectGridRow(page, 'age');
    await selectGridRow(page, 'bmi');
    await next(page, s);
    await shot(page, info, '08-tolerances', '/matching-tolerances');
    const bmi = page.getByRole('row', { name: /bmi/ }).getByRole('cell').last();
    await bmi.dblclick();
    await bmi.getByRole('textbox').fill('0.3');
    await bmi.getByRole('textbox').press('Enter');
    await shot(page, info, '09-tolerances-edited');
    await next(page, s);
    await shot(page, info, '10-comparison-groups', '/variable-group-indicator');
    await page.getByRole('radio', { name: 'group' }).check();
    await next(page, s);
    await shot(page, info, '11-ratio', '/matching-ratio');
    await page.getByText('1:1', { exact: true }).last().click();
    const release = await holdResults(page);
    const summaryResponse = page.waitForResponse(r => r.url().includes('/control_selection/summary'));
    await next(page, s);
    await results(page, info, s, summaryResponse, release);
    await exports(page, info, s);
    if (process.env.E2E_SKIP_SAVE !== '1') await saveAndRetrieve(page, request, info, 'vm-en', s);
  });

  test('English upload with blank cells: import succeeds and names the affected columns', async ({ page }, info) => {
    await blankCells(page, info, s);
  });
});

test.fixme('restoring saved settings to the form is not implemented in the current profile', () => {});
