# Language packs

Language packs discovered at build time make the frontend multingual
(German/English for now). Adding a new language only needs changes under
`src/locales/`. Discovery never ships or enables incomplete language packs.

## Layout

```
src/locales/
  <lang>/            one folder per enabled language; <lang> must equal pack.tag
    locale.js        pack manifest (see contract below)
    common.json      the nine bounded namespaces: common, workflow, results,
    workflow.json    export, auth, profile, errors, home, help. Nothing else
    ...              is accepted
  _drafts/           optional; discovery does not match nested folders, so
                     drafts never enter the bundle
```

## Pack contract (`locale.js`)

A pack default-exports an object with exactly these fields. The registry
disables any pack that fails validation and logs the reasons:

| Field | Requirement |
| --- | --- |
| `tag` | lowercase BCP-47 language tag, identical to the folder name (`de`, `en`) |
| `name` | language autonym shown in the TopNav switch (`Deutsch`, `English`) |
| `namespaces` | all nine bounded namespaces as imported JSON objects, no extras |
| `sections` | section-keyed React long-content modules, imported from `sections.js` in the pack folder: `infoBox` (guidebook: one `{ overview, glossary, tips }` entry per workflow section, `null` for empty panels) and `mainpage` (`{ disclaimer: { body, citations } }`). May be empty, but DE/EN section IDs, markup structure and link/citation targets must match exactly once present — enforced by `src/i18n/sectionsParity.test.js` |
| `mui` | `{ core, grid }` locale objects for `@mui/material` and `@mui/x-data-grid` (import a library locale or provide complete custom translations) |
| `highcharts` | `{ lang }` options applied to Highcharts globals on init and language change (at minimum `decimalPoint`, `thousandsSep`) |
| `pdf` | `{ font }` naming the jsPDF font for generated PDFs; embed a glyph-complete TTF via the pack when standard fonts do not cover the language |

Every language change rebuilds the theme from `mui`, re-applies Highcharts
globals from `highcharts.lang` (via `src/i18n/highchartsLocale.js`, consumed by
`I18nProvider` and by `DynamicResults` immediately before it destroys and
recreates the five directly constructed results charts), and exposes the
pack's `pdf.font` to the protocol PDF builder. Display number/date formatting
is centralized in `src/i18n/localeFormat.js`: helpers take the target locale
explicitly at call time, so screens re-format on switch while generated
PDF/Markdown/CSV files keep the language and timezone in effect when
generated. Export filenames use the `export:filename.*` stems plus a
language-neutral local `YYYY-MM-DD_HH-mm` timestamp; CSV content stays
comma/dot with raw headers and values (`src/model/resultCsv.js`).

## Discovery and validation

`src/i18n/packContext.js` collects `./<lang>/locale.js` one level deep via
webpack `require.context`; `src/i18n/packRegistry.js` validates each pack and
derives `resources`, `supportedLngs` and the switch options from valid packs
only. The registry disables broken packs and the UI falls back to German.

That runtime fallback is for resilience only. Shipping an incomplete pack is a
release failure, enforced by these checks:

| Check | Command | Fails on |
| --- | --- | --- |
| Translation gate (`src/i18n/packGate.js`) | `npm run check:i18n`, also run by `npm run build` as `prebuild` (so the Docker production build runs it) | metadata errors; missing or extra keys against `de`; differing `{{interpolation}}` or `$t()` nesting; plural forms missing for the pack's language (`Intl.PluralRules`); empty values; values that are key names; section IDs, markup or link targets that differ from `de` |
| Render/output test (`src/i18n/packRender.test.js`) | part of `check:i18n` | missing lookups or leaked keys when rendering navigation, every guidebook section, the disclaimer, backend errors, charts and the Markdown protocol in each discovered pack |
| Strict test instance (`src/i18n/testI18n.js`) | every unit test | any lookup missing in the active language; German fallback is off in tests |
| Literal lint (`.eslintrc.js`) | `npm run lint` and the production build | JSX text and user-visible attributes (`aria-label`, `title`, `alt`, `label`, ...) that are not translated; any text literal in `src/model/` output builders |
| Unused keys | `npm run i18n:unused` | nothing: warnings only |

Lint exceptions live in `.eslintrc.js`, each with its reason; add new ones
there instead of disabling the rule inline. Keys looked up through computed
strings must be declared in `src/i18n/dynamicKeyFamilies.json` as
`{ "<namespace>:<prefix>*": "<where the key is computed>" }` so the unused-key
report does not flag them. The parity gate never accepts such declarations.
CI runs all of the above in the `frontend-validation` job of
`.github/workflows/docker.yml`; the image jobs depend on it.

## Adding a language (resources-only procedure)

1. Create `src/locales/<lang>/` with the nine namespace JSON files and a
   `locale.js`.
2. Translate every key of every namespace; keys are semantic English
   identifiers shared with the existing packs. Keep interpolation (`{{name}}`)
   and plural (`_one`/`_other`) placeholders identical in meaning.
3. Cover `mui.core`/`mui.grid` (library locale or complete custom object),
   `highcharts.lang` and `pdf.font` for the language.
4. Mirror every React content section of the existing packs in
   `sections.js` with matching section IDs, markup structure and
   link/citation targets (the parity test fails otherwise), and
   translate the `help` namespace keys.
5. Run `npm run check:i18n`, `npm run lint`, the unit tests and a production
   build; the pack must pass the translation gate.
   The switch lists it automatically because the registry supplies the options.

Drafts stay in `src/locales/_drafts/<lang>/` until complete; moving them up one
level is the entire release step.

## Language selection semantics

Detection reads `localStorage`, then `navigator`. Detector caching is off: only
an explicit TopNav switch writes `localStorage` (key `episelector.language`).
Precedence: explicit stored choice, then browser language if DE/EN, then
German. Unsupported stored values fall through to the browser language; an
unsupported browser language falls back to German. The switch renders on login
and authenticated pages and never resets workflow state; only translated text
re-renders.

## Non-React helpers

Export, protocol and chart helpers must not import React hooks or cache strings
at module load. Pass the active translation function and locale into them at
call time (`{ t, locale }`) and generate output in the language active at
generation time. The i18n singleton (`src/i18n/i18n.js`) is the fallback for
non-React entry points that cannot receive arguments.
