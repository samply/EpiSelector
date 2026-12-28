# Output parity harness

The harness captures what EpiSelector produces and compares it with frozen references: R statistics, Django API responses, chart options and renderings, the protocol PDF and Markdown, the CSV export, CSV import parsing and e2e screenshots. Run it to show that an upgrade leaves the output unchanged, or to list each difference.

## Requirements

- Docker with Compose v2. The harness runs its own stack under the compose project `episelector-parity`, with its own volume and the ports `127.0.0.1:3100` (frontend), `3421` (R API) and `3422` (R with full-precision JSON). It leaves the `episelector-*` dev stack and its volume alone.
- Python 3.10 or later (standard library only).
- Node, with `frontend/node_modules` installed by `npm ci`.
- Google Chrome, or set `E2E_BROWSER_CHANNEL=chromium`.
- poppler (`pdftotext`, `pdfinfo`, `pdftoppm`) and ImageMagick 7 (`magick`).

The harness removes `http_proxy`, `https_proxy` and `all_proxy` from the environment of every command it runs.

Chart and PDF images depend on the host's fonts, Chrome and poppler. Compare on the machine that froze the references, or re-freeze first.

## Workflow

```sh
cd tools/output-parity
python3 parity.py stack up --build          # build images from the checkout; or --tag <tag>, or --r-image/--web-image/--frontend-image
python3 parity.py check all                 # capture every surface, compare with references/, run the e2e walkthrough
python3 parity.py check r                   # one surface: r, django, charts, pdf, markdown, csv, papaparse, ui
python3 parity.py stack down                # remove the containers and the parity volume
```

`stack up` fixes the server-side times the e2e walkthrough shows. It sets the demo user's join date to 2026-01-05 08:30 UTC. A database trigger gives each new matching template the creation time 2026-01-05 09:15 UTC plus its id in microseconds, so the newest template still sorts first. The `django` surface already replaces timestamps with placeholders, so these fixed times don't change it.

`check` exits 0 when every surface matches, 1 on any difference and 2 on a harness error. It writes captures and reports to `runs/<timestamp>-<surfaces>/`, which git ignores. Open `reports/<surface>.html` for the side-by-side view: images and PDF pages with a difference image, unified diffs for text, JSON paths for API responses.

The frontend surfaces render `frontend/src` with the host's `frontend/node_modules`, so run `npm ci` after switching branches. They read their R input from `references/r/api`, so a change in the R backend shows up in the `r` surface and leaves the PDF unchanged.

## Surfaces and comparison rules

| Surface | Captured | Equal when |
| --- | --- | --- |
| `r` | Each case in `fixtures/r-cases.json`, sent twice to plumber: once to the shipped API (`r/api`) and once to a second container that serves the same `plumber.R` with 17 significant digits (`r/full`). Column endpoints use GET, the rest POST | see the rules below |
| `django` | 32 requests through nginx: runtime config, register/login/logout, language preference, matching-template CRUD, validation errors, R error classification (400, 422, 500, 405, R stopped) | status, content type, `WWW-Authenticate`, `Allow` (sorted, because Django REST Framework orders it at random) and body match after the harness replaces tokens, timestamps, ids and the generated user name with placeholders |
| `charts` | Options from `src/model/chartOptions.js` for DE and EN with fixed sample data (functions as source text), the SVG that Highcharts renders in Chrome, and a PNG of it | options and SVG byte-identical, PNG pixel-identical |
| `pdf` | `src/model/protocolPdf.js` for four protocol scenarios in DE and EN, one of them long enough to break pages: `pdftotext -layout` text, page count, page images at 100 dpi | text and page count identical, page images pixel-identical. PDF bytes appear in the report but don't decide |
| `markdown`, `csv` | Output of `protocolMarkdown.js` and `resultCsv.js` for the same inputs | byte-identical |
| `papaparse` | The `Papa.parse` result for each fixture CSV, and the request body the upload builds from it | byte-identical |
| `ui` | The DE and EN e2e walkthrough (`frontend/e2e`) against the parity stack | stage screenshots pixel-identical. One differing pixel fails |

Rules for `r`: matched sets and pair assignments stay identical, and numbers change only at floating-point precision.

- `MatchingID`, whether a `Matching weight` is zero, and the case and control counts before and after matching must match exactly.
- Any other number in `r/full` may differ by at most `1e-12 + 1e-9 × max(|a|, |b|)`. The report shows the largest difference.
- `r/api` rounds to 4 decimals, so a floating-point difference can flip the last printed digit. The check accepts that flip only if the full-precision response for the same case stays within tolerance.
- Keys, key order, array lengths, strings and HTTP status must match exactly.
- If two identical requests return different bytes, the check reports a repeatability finding and fails.

## Changing the references

`references/` holds the outputs of a known build. `references/versions/` records what produced them: image ids, `sessionInfo()` with BLAS/LAPACK, R packages, `pip freeze`, nginx, PostgreSQL, `npm ls` and host tools. Re-freeze only after the operator has accepted each difference in the reports.

```sh
python3 parity.py stack up --build
python3 parity.py freeze --force            # every data surface: r, django and the frontend surfaces
python3 parity.py freeze pdf markdown       # only the named surfaces
python3 parity.py ui run --reference parity-reference
```

A partial freeze replaces the named surface directories and their files in `references/versions/`:

- `r`: `r-sessionInfo.txt`, `r-packages.csv`
- `django`: `python.txt`, `postgres.txt`
- frontend surfaces: `npm-ls.json`, `frontend-image.txt`

Frontend surfaces read their R input from `references/r/api`, or from the fresh capture when you freeze `r` in the same run. `references/versions/surfaces.json` records the checkout, images and host tools behind each surface. `versions.json` describes the latest freeze.

`ui run --reference` runs the walkthrough and marks the archived run in `frontend/e2e/runs/` as the reference. Pruning keeps that run, and the contact sheet's Diff tab preselects it as Run A. Git ignores `frontend/e2e/runs/`, so the UI reference exists only on the machine that made it. Mark another run with `python3 parity.py ui mark-reference <run-id>`.

## Fixtures

`fixtures/generate.mjs` writes the CSV fixtures, the R request matrix, and the request bodies, which it builds from the CSVs the way `UploadData.js` does. Its output is deterministic. Rerun it only to add fixtures, then re-freeze.

| Fixture | Purpose |
| --- | --- |
| `e2e60` | The 60-row synthetic CSV of the e2e walkthrough |
| `ps_ties` | Few covariate patterns, so propensity scores tie |
| `exact` | Categorical variables for exact matching, plus tolerances |
| `caliper` | Partly overlapping groups, so calipers drop treated units |
| `ratio` | 25 treated and 100 controls for 1:2 and 1:3 |
| `missing`, `missing_na` | Blank cells as the upload sends them, and the same body built with explicit nulls |
| `quoted` | Delimiters, escaped quotes and line breaks inside cells, and a padded header |
| `german_decimal` | Semicolon separator and decimal commas |
| `large2000` | 2,000 rows for optimal matching |
