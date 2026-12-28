# German and English matching walkthrough

Run against a local Docker stack built from the current checkout:

```sh
# From the repository root:
docker compose up -d --build
cd frontend
npm ci
# Uses local Google Chrome; set E2E_BROWSER_CHANNEL=chromium for Playwright's Chromium.
export E2E_USERNAME='your-dedicated-test-user'
export E2E_PASSWORD='your-test-password'
npm run test:e2e
```

As the docker volume is not removed after shutting down the stack, some artifacts such as saved templates persist between runs.

Use an account dedicated to this test, not a production account. On the local development stack, take the credentials from the demo card. Never commit credentials or paste them into screenshots or logs. `E2E_BASE_URL` overrides `http://127.0.0.1:3000`.

With `E2E_SKIP_SAVE=1` the run covers matching and exports only and skips login and saving/restoring templates.

Each method uploads a synthetic 60-row CSV, screenshots every stage, validates the matching result, downloads and checks PDF, Markdown, and CSV, then (in the full run) saves a template, retrieves it, and deletes only the ID it created. A failed stage stops the test, and `FAILURE-last-reached-stage.png` captures the last screen reached. Artifacts land in `frontend/e2e/screenshots/` (with `stages/` and `downloads/` per test) and Playwright's HTML report in `frontend/e2e/report/`. Playwright empties `screenshots/` at the start of every run, so a teardown script copies each run's stage screenshots to `frontend/e2e/runs/<timestamp>/` and keeps the last 20 runs (set `E2E_KEEP_RUNS` to change that). Runs whose `run.json` carries a `reference` name (set by `tools/output-parity/parity.py ui run --reference` or `ui mark-reference`) are never pruned and are preselected as Run A in the Diff tab.
The teardown then builds the contact sheet in `frontend/e2e/contact-sheet/`: `contact-sheet.png` shows all stages of the latest run in one image, and `contact-sheet.html` links each thumbnail to its full-size file. The HTML page has three tabs: the contact sheet; a **Diff** tab where you pick two archived runs from dropdowns (labelled with time and the checked-out commit, marked `+changes` when tracked files were modified; the commit describes your checkout, not necessarily the images the stack was built from) and see each stage side by side with a difference image (black means unchanged), by default listing only stages whose files differ; and a **DE ↔ EN** tab that compares the German and English tests of one archived run stage by stage (pick the run from the dropdown), with identical/differs badges per stage. The synthetic CSV goes to the system temporary directory and is cleaned up after the run.

## Deterministic screenshots

Against the parity stack, two runs produce byte-identical stage screenshots, so `tools/output-parity/parity.py check ui` compares them exactly. The test pins everything that used to vary:

- Browser: clock at 2026-01-05 10:00 UTC, time zone `Europe/Berlin`, device scale factor 1, and `--disable-gpu --disable-partial-raster`. With GPU or partial raster, Chrome anti-aliases rounded corners and icons differently on each run.
- Saved templates get fixed names.
- The test holds the matching requests until it has captured `13-results-loading`, and the saved-template list until it has captured `21-profile`, so both stages show the loading state.
- It waits for the demo card before the first screenshot, and for the disclaimer to close before it dismisses the card.
- It retakes each screenshot until two captures in a row match.
- The demo card is the only masked element.

The profile also shows server-side times: the demo user's join date and each template's creation time. `parity.py stack up` fixes them on the parity stack. On the development stack they stay real, so the profile stages differ between runs there.
