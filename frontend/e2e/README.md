# German matching walkthrough

Run against the local German Docker stack:

```sh
# From the repository root:
EPISELECTOR_IMAGE_TAG=master-de docker compose up -d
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

Each method uploads a synthetic 60-row CSV, screenshots every stage, validates the matching result, downloads and checks PDF, Markdown, and CSV, then (in the full run) saves a template, retrieves it, and deletes only the ID it created in a `finally` block. A failed stage stops the test, and `FAILURE-last-reached-stage.png` captures the last screen reached. Artifacts land in `frontend/e2e/screenshots/` (with `stages/` and `downloads/` per test) and `frontend/e2e/report/`; Git ignores both. A teardown script assembles a contact sheet after every run: `contact-sheet.png` shows all stages in one image, `contact-sheet.html` links each thumbnail to its full-size file. The synthetic CSV goes to the system temporary directory and the run deletes it afterwards.
