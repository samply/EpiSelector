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

async function shot(page, info, label, route) {
  if (route) await expect.poll(() => decodeURIComponent(new URL(page.url()).pathname)).toBe(route);
  const file = info.outputPath('stages', `${label}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // The 101vh app shell lets menu focus scroll the page ~9px, which shifts screenshots between runs.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: file, fullPage: false, animations: 'disabled',
    // The demo card displays the public demo credentials; mask it in every screenshot.
    mask: [page.locator('.MuiCard-root').filter({ hasText: 'Demo-Modus' })],
  });
  await info.attach(label, { path: file, contentType: 'image/png' });
}

async function next(page) {
  await page.getByRole('button', { name: /^Weiter/ }).click();
}

async function selectGridRow(page, name) {
  await page.getByRole('row', { name: new RegExp(name) }).getByRole('checkbox').check();
}

async function login(page, info) {
  if (!process.env.E2E_USERNAME || !process.env.E2E_PASSWORD) {
    throw new Error('Provide E2E_USERNAME and E2E_PASSWORD for a dedicated local test account.');
  }
  await page.getByRole('button', { name: 'Anmelden' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Benutzername' }).fill(process.env.E2E_USERNAME);
  await dialog.locator('input[type="password"]').fill(process.env.E2E_PASSWORD);
  await dialog.getByRole('button', { name: 'Anmelden' }).click();
  await expect(dialog).toBeHidden();
  await shot(page, info, '01-signed-in'); // Screenshot only after login: never capture the password form.
}

async function start(page, info, kind) {
  await page.goto('/');
  await shot(page, info, '00-home', '/');
  const disclaimer = page.getByRole('dialog').getByRole('button', { name: 'Verstanden' });
  if (await disclaimer.isVisible().catch(() => false)) await disclaimer.click();
  const closeDemo = page.getByRole('button', { name: 'Demo-Hinweis schließen' });
  if (await closeDemo.isVisible().catch(() => false)) await closeDemo.click();
  if (process.env.E2E_SKIP_SAVE === '1') {
    info.annotations.push({ type: 'partial-run', description: 'Authentication and saved-template checks skipped; not a full walkthrough.' });
    await shot(page, info, '01-anonymous');
  } else {
    await login(page, info);
  }
  await page.getByRole('button', { name: 'Start' }).click();
  await shot(page, info, '02-data-source', '/data-source');
  await page.getByText('Lokal', { exact: true }).last().click();
  await next(page);
  await shot(page, info, '03-upload', '/upload-data');
  await page.locator('#csvFileInput').setInputFiles(fixture);
  await expect(page.getByText('CSV erfolgreich importiert.')).toBeVisible();
  await shot(page, info, '04-uploaded');
  await next(page);
  await shot(page, info, '05-method', '/matching-method');
  await page.locator('.FormContainer').getByText(kind === 'ps' ? 'Propensity Score Matching' : /Variablen\s+Matching/).click();
  await shot(page, info, '06-method-selected');
  await next(page);
}

async function results(page, info) {
  await shot(page, info, '13-results-loading', '/matching-results');
  await expect(page.getByText(/Prä-Matching:.*60 Beobachtungen/)).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.FormContainer table').first()).toBeVisible();
  await expect(page.getByText('Lade Matching-Ergebnisse...')).toHaveCount(0, { timeout: 60_000 });
  await expect(page.getByText('Keine Daten verfügbar')).toHaveCount(0);
  await expect(page.locator('.FormContainer table tbody tr').filter({ hasText: 'age' })).toHaveCount(1);
  await expect(page.getByText(/Post-Matching:.*[1-9]\d* Beobachtungen/)).toBeVisible();
  await shot(page, info, '14-results-loaded');
  await next(page);
  await shot(page, info, '15-export', '/data-export');
}

async function downloadAndCheck(page, info, buttonName, ext, screenshot, validate) {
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

async function exports(page, info) {
  await downloadAndCheck(page, info, /Matchingprotokoll.*PDF/, /\.pdf$/i, '16-pdf-downloaded', bytes => {
    expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
  });
  await downloadAndCheck(page, info, /Matchingprotokoll.*Markdown/, /\.md$/i, '17-markdown-downloaded', bytes => {
    expect(bytes.toString()).toMatch(/Matching|Propensity/i);
  });
  await downloadAndCheck(page, info, /Datensatz.*herunterladen/, /\.csv$/i, '18-csv-downloaded', bytes => {
    expect(bytes.toString()).toMatch(/MatchingID|Matching weight/);
  });
}

async function saveAndRetrieve(page, request, info, kind) {
  const name = `E2E-${kind}-${Date.now()}`;
  const token = await page.evaluate(() => localStorage.getItem('auth_token'));
  expect(token).toBeTruthy();
  const base = new URL(page.url()).origin;
  const headers = { Authorization: `Token ${token}` };
  let savedId;
  try {
    await page.getByRole('button', { name: 'Maske speichern' }).click();
    const dialog = page.getByRole('dialog', { name: 'Maske speichern' });
    await dialog.getByRole('textbox', { name: 'Name der Maske' }).fill(name);
    await shot(page, info, '19-save-dialog');
    const responsePromise = page.waitForResponse(r => r.url().includes('/control_selection/matching-templates/') && r.request().method() === 'POST');
    const alertPromise = new Promise(resolve => page.once('dialog', d => d.accept().then(resolve)));
    await dialog.getByRole('button', { name: 'Speichern' }).click();
    const response = await responsePromise;
    await alertPromise;
    expect(response.ok()).toBeTruthy();
    savedId = (await response.json()).id;
    expect(savedId).toBeTruthy();
    await shot(page, info, '20-saved');

    // The saved name is not stored by the API; profile labels derive from method and group indicator.
    await page.locator('.TopNav button').last().click();
    await page.getByRole('menuitem', { name: 'Mein Profil' }).click();
    await shot(page, info, '21-profile', '/profile');
    const listed = await request.get(`${base}/control_selection/matching-templates/`, { headers });
    expect(listed.ok()).toBeTruthy();
    const saved = await listed.json();
    expect(saved[0].id, 'Newest profile row must be the E2E-created template').toBe(savedId);
    const row = page.locator('.MuiTableBody-root tr').first();
    await expect(row).toContainText('group');
    await shot(page, info, '22-saved-row-visible');
    await row.locator('button').first().click({ timeout: 7_000 });
    await expect(page.getByRole('dialog', { name: /Prozess Details/ })).toContainText('group');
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
  page.on('pageerror', error => console.error(`Browser error: ${error.message}`));
});

test.afterEach(async ({ page }, info) => {
  if (info.status !== 'passed' && !page.isClosed()) {
    await shot(page, info, 'FAILURE-last-reached-stage').catch(() => {});
  }
});

test.afterAll(() => {
  fs.rmSync(fixture, { force: true });
});

test('German propensity-score matching: stages, exports, saved retrieval', async ({ page, request }, info) => {
  await start(page, info, 'ps');
  await shot(page, info, '07-group-indicator', '/group-indicator');
  await page.getByRole('radio', { name: 'group' }).check();
  await next(page);
  await shot(page, info, '08-covariates', '/covariates');
  await selectGridRow(page, 'age');
  await selectGridRow(page, 'bmi');
  await next(page);
  await shot(page, info, '09-ratio', '/matching-ratio');
  await page.getByText('1:1', { exact: true }).last().click();
  await next(page);
  await shot(page, info, '10-score-method', '/score-method');
  await page.getByText('Logistische Regression', { exact: true }).last().click();
  await next(page);
  await shot(page, info, '11-algorithm', '/matching-algorithm');
  await page.locator('.FormContainer').getByText(/Nearest Neighbour.*Matching/).click();
  await page.getByText('Ohne Ersetzung', { exact: false }).last().click();
  await next(page);
  await shot(page, info, '12-caliper', '/propensity-score-caliper');
  await page.locator('.FormContainer input').fill('1');
  await page.getByRole('button', { name: /Fertig/ }).click();
  await results(page, info);
  await exports(page, info);
  if (process.env.E2E_SKIP_SAVE !== '1') await saveAndRetrieve(page, request, info, 'ps');
});

test('German variable matching: stages, exports, saved retrieval', async ({ page, request }, info) => {
  await start(page, info, 'vm');
  await shot(page, info, '07-matching-variables', '/matching-variables');
  await selectGridRow(page, 'age');
  await selectGridRow(page, 'bmi');
  await next(page);
  await shot(page, info, '08-tolerances', '/matching-tolerances');
  const bmi = page.getByRole('row', { name: /bmi/ }).getByRole('cell').last();
  await bmi.dblclick();
  await bmi.getByRole('textbox').fill('0.3');
  await bmi.getByRole('textbox').press('Enter');
  await shot(page, info, '09-tolerances-edited');
  await next(page);
  await shot(page, info, '10-comparison-groups', '/variable-group-indicator');
  await page.getByRole('radio', { name: 'group' }).check();
  await next(page);
  await shot(page, info, '11-ratio', '/matching-ratio');
  await page.getByText('1:1', { exact: true }).last().click();
  await next(page);
  await results(page, info);
  await exports(page, info);
  if (process.env.E2E_SKIP_SAVE !== '1') await saveAndRetrieve(page, request, info, 'vm');
});

test.fixme('restoring saved settings to the form is not implemented in the current profile', () => {});
