import os from 'os';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { buildMatchingParameterRows } from './matchingParameters';
import { buildMatchingProtokollMarkdown } from './protocolMarkdown';
import { buildProtocolPdf } from './protocolPdf';
import { createPackTestInstance } from '../i18n/testI18n';
import dePack from '../locales/de/locale';
import enPack from '../locales/en/locale';

const i18next = createPackTestInstance();

// buildProtocolData delivers numbers as preformatted strings and the balance status translated.
const protocolData = {
    parameterRows: [
        ['Matching-Methode', 'Propensity Score Matching'],
        ['Gruppenindikator', 'Größenwert'],
        ['Übereinstimmung des Propensity-Scores', '±0.2'],
    ],
    tableColumn: ['Variable', 'BPMeds=0', 'BPMeds=1', 'Differenz', 'BPMeds=0', 'BPMeds=1', 'Differenz', 'Balance'],
    tableRows: [
        ['age', '0.5000', '0.4500', '0.0500', '0.4800', '0.4700', '0.0100', 'Balanciert'],
        ['Größenwert', '1.0000', '0.0000', '1.0000', '0.9000', '0.9000', '0.0000', 'Nicht balanciert'],
    ],
    counts: {
        preMatchingVariableCount: 5,
        postMatchingVariableCount: 3,
        preCases: 500,
        preControls: 734,
        postCases: 500,
        postControls: 500,
    },
};

const parameterContext = {
    isMatchingMethod: 'Propensity Score',
    isGroupIndicator: 'BPMeds',
    isVariableGroupIndicator: 'defaultVariableGroupIndicator',
    isAllCovariates: [{ var: 'age' }, 'BMI'],
    isAllMatchingVariables: [],
    isRatio: '1',
    isScoreMethod: 'Logistische Regression',
    isAlgorithm: 'nearest',
    isReplacement: 'TRUE',
    isCaliper: '0.2',
    isMatchingTolerances: '',
};

describe('matching protocol parameter rows', () => {
    afterEach(async () => {
        await i18next.changeLanguage('de');
    });

    test('uses the decisioned German export wording', async () => {
        await i18next.changeLanguage('de');
        const rows = buildMatchingParameterRows({ t: i18next.t, ...parameterContext });
        expect(rows).toEqual([
            ['Matching-Methode', 'Propensity Score Matching'],
            ['Gruppenindikator', 'BPMeds'],
            ['Zu balancierende Variablen', 'age, BMI'],
            ['Methode zur Scoreberechnung', 'Logistische Regression'],
            ['Matching-Algorithmus', 'Nearest Neighbor'],
            // Not „Toleranzwert": the caliper row must stay distinct from matching tolerances
            ['Übereinstimmung des Propensity-Scores', '±0.2'],
            ['Ersetzung bzw. Mehrfachverwendung der Kontrollen', 'Ja'],
            ['Matching-Verhältnis', '1:1'],
        ]);
    });

    test('uses the decisioned English export wording', async () => {
        await i18next.changeLanguage('en');
        const rows = buildMatchingParameterRows({ t: i18next.t, ...parameterContext });
        expect(rows).toEqual([
            ['Matching method', 'Propensity Score Matching'],
            ['Group indicator', 'BPMeds'],
            ['Variables to balance', 'age, BMI'],
            ['Method for score estimation', 'Logistic Regression'],
            ['Matching algorithm', 'Nearest Neighbor'],
            ['Caliper', '±0.2'],
            ['Replacement / reuse of controls', 'Yes'],
            ['Matching ratio', '1:1'],
        ]);
    });

    test('localizes the variable-matching rows and keeps dataset names raw', async () => {
        await i18next.changeLanguage('de');
        const rows = buildMatchingParameterRows({
            t: i18next.t,
            isMatchingMethod: 'Exaktes Matching',
            isGroupIndicator: 'defaultGroupIndicator',
            isVariableGroupIndicator: 'Größenwert',
            isAllCovariates: [],
            isAllMatchingVariables: [{ var: 'age' }, 'BMI'],
            isRatio: '2',
            isScoreMethod: 'defaultScoreMethod',
            isAlgorithm: 'defaultAlgorithm',
            isReplacement: 'FALSE',
            isCaliper: 'defaultCaliper',
            isMatchingTolerances: ['0.1', '0.5'],
        });
        expect(rows).toEqual([
            ['Matching-Methode', 'Variablen-Matching'],
            ['Vergleichsgruppen', 'Größenwert'],
            ['Matching-Variablen', 'age, BMI'],
            ['Matching-Toleranz', 'age: ±0.1, BMI: ±0.5'],
            ['Matching-Verhältnis', '1:2'],
        ]);
    });

    test('keeps the export namespace DE/EN key parity', () => {
        const collectKeys = (object, prefix = '') =>
            Object.entries(object).flatMap(([key, value]) =>
                Array.isArray(value)
                    ? [prefix + key]
                    : (typeof value === 'object' && value !== null
                        ? collectKeys(value, `${prefix}${key}.`)
                        : [prefix + key]));
        expect(collectKeys(enPack.namespaces.export)).toEqual(collectKeys(dePack.namespaces.export));
    });
});

describe('matching protocol markdown', () => {
    afterEach(async () => {
        await i18next.changeLanguage('de');
    });

    test('renders the German document with localized counts and group prefixes', async () => {
        await i18next.changeLanguage('de');
        const markdown = buildMatchingProtokollMarkdown({ t: i18next.t, locale: 'de', ...protocolData });
        expect(markdown).toContain('# Matching-Protokoll');
        expect(markdown).toContain('## Matching-Parameter');
        expect(markdown).toContain('| Matching-Parameter | Einstellung |');
        expect(markdown).toContain('# Matching-Ergebnisse');
        expect(markdown).toContain('- **Prä-Matching: 5 Variablen, 1.234 Beobachtungen**');
        expect(markdown).toContain('- **Post-Matching: 3 Variablen, 1.000 Beobachtungen**');
        expect(markdown).toContain('| Prä: BPMeds=0 |');
        expect(markdown).toContain('| Post: BPMeds=1 |');
        expect(markdown).toContain('PS: Propensity Score');
        expect(markdown).toContain('stetige Variablen: Mittelwert bzw. standardisierte Mittelwertsdifferenz (SMD)');
    });

    test('renders the English document with lower-case export legend', async () => {
        await i18next.changeLanguage('en');
        const markdown = buildMatchingProtokollMarkdown({ t: i18next.t, locale: 'en', ...protocolData });
        expect(markdown).toContain('# Matching protocol');
        expect(markdown).toContain('## Matching parameters');
        expect(markdown).toContain('# Matching results');
        expect(markdown).toContain('- **Pre-matching: 5 variables, 1,234 observations**');
        expect(markdown).toContain('- **Post-matching: 3 variables, 1,000 observations**');
        expect(markdown).toContain('| Pre: BPMeds=0 |');
        expect(markdown).toContain('PS: propensity score');
        expect(markdown).toContain('continuous variables: mean or standardized mean difference (SMD)');
        expect(markdown).toContain('categorical variables: proportions or raw difference in proportions');
    });
});

const hasPdftotext = (() => {
    try {
        execFileSync('pdftotext', ['-v'], { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
})();

(hasPdftotext ? describe : describe.skip)('matching protocol PDF text extraction', () => {
    afterEach(async () => {
        await i18next.changeLanguage('de');
    });

    const extractText = (doc) => {
        const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'episelector-pdf-')), 'protocol.pdf');
        fs.writeFileSync(file, Buffer.from(doc.output('arraybuffer')));
        return execFileSync('pdftotext', [file, '-']).toString();
    };

    test('extracts the German document with umlauts, ß and ± from the standard font', async () => {
        await i18next.changeLanguage('de');
        const doc = buildProtocolPdf({ t: i18next.t, locale: 'de', font: 'helvetica', protocolData });
        const text = extractText(doc);
        expect(text).toContain('Matching-Protokoll');
        expect(text).toContain('Matching-Parameter');
        expect(text).toContain('Größenwert');
        expect(text).toContain('Prä-Matching: 5 Variablen, 1.234 Beobachtungen');
        expect(text).toContain('±0.2');
        expect(text).toContain('stetige Variablen: Mittelwert bzw. standardisierte Mittelwertsdifferenz (SMD)');
    });

    test('extracts the English document', async () => {
        await i18next.changeLanguage('en');
        const doc = buildProtocolPdf({ t: i18next.t, locale: 'en', font: 'helvetica', protocolData });
        const text = extractText(doc);
        expect(text).toContain('Matching protocol');
        expect(text).toContain('Matching parameters');
        expect(text).toContain('Pre-matching: 5 variables, 1,234 observations');
        expect(text).toContain('continuous variables: mean or standardized mean difference (SMD)');
    });
});
