// Global teardown: assemble all stage screenshots into report/contact-sheet.html and .png.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const outputDir = path.join(__dirname, 'screenshots');
const reportDir = path.join(__dirname, 'report');

const escapeHtml = value => value.replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function collectSections() {
  const sections = [];
  for (const entry of fs.readdirSync(outputDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const stagesDir = path.join(outputDir, entry.name, 'stages');
    if (!fs.existsSync(stagesDir)) continue;
    const stages = fs.readdirSync(stagesDir).filter(name => name.endsWith('.png')).sort();
    if (stages.length === 0) continue;
    const downloadsDir = path.join(outputDir, entry.name, 'downloads');
    const downloads = fs.existsSync(downloadsDir)
      ? fs.readdirSync(downloadsDir).filter(name => fs.statSync(path.join(downloadsDir, name)).isFile()).sort()
      : [];
    sections.push({
      title: entry.name,
      downloads,
      stages: stages.map(name => ({
        name,
        file: path.join('..', 'screenshots', entry.name, 'stages', name),
      })),
    });
  }
  return sections;
}

function buildHtml(sections) {
  const total = sections.reduce((sum, section) => sum + section.stages.length, 0);
  const body = sections.map(section => `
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
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>EpiSelector walkthrough contact sheet</title>
<style>
  body { font-family: -apple-system, sans-serif; margin: 20px; background: #f5f5f5; color: #222; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  h2 { font-size: 16px; margin: 22px 0 10px; }
  .summary { color: #555; font-size: 13px; margin: 0 0 10px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  figure { margin: 0; background: white; border: 1px solid #c5c5c5; border-radius: 6px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
  figcaption { font-size: 13px; padding: 5px 8px; border-bottom: 1px solid #e5e5e5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  figure.failure figcaption { color: #b11b18; font-weight: 700; }
  img { display: block; width: 100%; height: auto; }
  .downloads { font-size: 12px; color: #555; margin: 0 0 8px; }
</style>
</head>
<body>
<h1>EpiSelector walkthrough contact sheet</h1>
<p class="summary">${total} screenshots across ${sections.length} test run(s) &middot; generated ${new Date().toISOString()} &middot; click any image for the full-size file</p>
${body}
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
    fs.mkdirSync(reportDir, { recursive: true });
    const htmlFile = path.join(reportDir, 'contact-sheet.html');
    fs.writeFileSync(htmlFile, buildHtml(sections));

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
        () => Array.from(document.images).every(img => img.complete && img.naturalWidth > 0),
        { timeout: 30_000 },
      );
      const pngFile = path.join(reportDir, 'contact-sheet.png');
      await page.screenshot({ path: pngFile, fullPage: true, animations: 'disabled' });
      const total = sections.reduce((sum, section) => sum + section.stages.length, 0);
      console.warn(`[contact-sheet] ${total} stages from ${sections.length} test run(s) -> ${pngFile} (clickable: ${htmlFile})`);
    } finally {
      await browser.close();
    }
  } catch (error) {
    // Inspection aid only: never turn a finished test run into a failure here.
    console.warn(`[contact-sheet] Contact sheet unavailable, run results are unaffected: ${error.message}`);
  }
};
