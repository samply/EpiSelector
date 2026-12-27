// User-visible text must come from the language packs; each exception below states its reason.
const userVisibleAttributes = [
    'aria-label',
    'aria-description',
    'aria-placeholder',
    'aria-roledescription',
    'aria-valuetext',
    'alt',
    'description',
    'headerName',
    'helperText',
    'label',
    'loadingText',
    'noOptionsText',
    'placeholder',
    'primary',
    'secondary',
    'title',
    'tooltip',
];

const languageNeutralWords = [
    // No letters at all: numbers, punctuation, separators such as "| --- |" or "±".
    /^[^\p{L}]*$/u,
    // Upper-case constants and codes.
    '[A-Z_-]+',
    // Product name.
    'EpiSelector',
    // Algorithm acronyms shown under the translated algorithm name.
    'Matching \\(NNM\\)',
    '\\(OM\\)',
];

module.exports = {
    extends: ['react-app', 'react-app/jest'],
    plugins: ['i18next'],
    rules: {
        'i18next/no-literal-string': ['error', {
            mode: 'jsx-only',
            'should-validate-template': true,
            'jsx-attributes': { include: userVisibleAttributes, exclude: [] },
            words: { exclude: languageNeutralWords },
        }],
    },
    overrides: [
        {
            // Non-React output builders (charts, PDF, Markdown, CSV, error texts): every string literal counts.
            files: ['src/model/**/*.js'],
            excludedFiles: ['**/*.test.js'],
            rules: {
                'i18next/no-literal-string': ['error', {
                    mode: 'all',
                    'should-validate-template': true,
                    words: {
                        exclude: [
                            ...languageNeutralWords,
                            // Highcharts format templates whose letters are all inside {placeholders} or <tags>.
                            /^(?:\{[^}]*\}|<\/?[a-z]+>|[^\p{L}])*$/u,
                            /^#[0-9a-fA-F]{3,8}$/,
                            // jsPDF-autoTable column alignments.
                            'left|right|center',
                            // Chart type and series id, identical in every language.
                            'Boxplot',
                        ],
                    },
                    // Layout and chart-engine options, never rendered as text.
                    'object-properties': {
                        exclude: ['type', 'stacking', 'color', 'lineColor', 'fillColor', 'cursor', 'theme', 'fontStyle', 'halign', 'property'],
                    },
                    callees: { exclude: ['t', 'require', '\\w+\\.setFont'] },
                }],
            },
        },
        {
            // Language packs are the translation source; tests and fixtures assert on literal text.
            files: ['src/locales/**', '**/*.test.js', 'src/setupTests.js', 'src/i18n/testI18n.js', 'src/i18n/packGate.js'],
            rules: { 'i18next/no-literal-string': 'off' },
        },
    ],
};
