import React from 'react';
import { render } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import NavB from '../components/NavB';
import InfoBox from '../components/InfoBox';
import MainPage from '../components/form/Mainpage';
import { backendErrorMessage } from '../model/backendErrorMessages';
import {
    buildBalancePieChartOptions,
    buildBoxplotChartOptions,
    buildHistogramChartOptions,
} from '../model/chartOptions';
import { buildMatchingParameterRows } from '../model/matchingParameters';
import { buildMatchingProtokollMarkdown } from '../model/protocolMarkdown';
import de from '../locales/de/locale';
import { createPackTestInstance, PACK_TAGS, PackLocaleProvider } from './testI18n';

const LEAKED_KEY = /\b(common|workflow|results|export|auth|profile|errors|home|help):[A-Za-z]/;
const ERROR_CODES = Object.entries(de.namespaces.errors)
    .filter(([, value]) => typeof value === 'object')
    .flatMap(([area, codes]) => Object.keys(codes).map((code) => `${area}.${code}`));

function collectStrings(value, out = []) {
    if (typeof value === 'string') {
        out.push(value);
    } else if (Array.isArray(value)) {
        value.forEach((item) => collectStrings(item, out));
    } else if (value && typeof value === 'object') {
        Object.values(value).forEach((item) => collectStrings(item, out));
    }
    return out;
}

async function instanceFor(language) {
    const instance = createPackTestInstance();
    await instance.changeLanguage(language);
    return instance;
}

function renderWithPack(instance, element) {
    return render(
        <I18nextProvider i18n={instance}>
            <PackLocaleProvider instance={instance}>
                <MemoryRouter>{element}</MemoryRouter>
            </PackLocaleProvider>
        </I18nextProvider>,
    );
}

describe.each(PACK_TAGS)('%s pack', (language) => {
    test.each(['Propensity Score', 'Exaktes Matching'])('renders the %s navigation and every guidebook section', async (method) => {
        const instance = await instanceFor(language);
        for (const workflow of Object.keys(de.sections.infoBox)) {
            const { container, unmount } = renderWithPack(instance, <>
                <NavB isMatchingMethod={method} isAllCovariates={[]} isAllMatchingVariables={[]} setWorkflow={() => {}} />
                <InfoBox isWorkflow={workflow} />
            </>);
            expect(container.textContent).not.toMatch(LEAKED_KEY);
            unmount();
        }
    });

    test('renders the disclaimer dialog', async () => {
        const instance = await instanceFor(language);
        renderWithPack(instance, <MainPage setMatchingStart={() => {}} isDisclaimer={true} setWorkflow={() => {}} />);
        expect(document.body.textContent).not.toMatch(LEAKED_KEY);
    });

    test('translates every stable backend error code', async () => {
        const instance = await instanceFor(language);
        expect(ERROR_CODES.length).toBeGreaterThan(5);
        for (const code of ERROR_CODES) {
            const message = backendErrorMessage({ code }, instance.t);
            expect(message).not.toMatch(LEAKED_KEY);
            expect(message).not.toContain(code);
            expect(message).not.toBe(instance.t('errors:generic'));
        }
    });

    test('generates chart options and the Markdown protocol without leaked keys', async () => {
        const instance = await instanceFor(language);
        const charts = [
            buildHistogramChartOptions(instance.t, { width: 185, height: 215, showYLabels: true, pre: true }),
            buildBoxplotChartOptions(instance.t, { width: 185, height: 215, showYLabels: true, pre: false }),
            buildBalancePieChartOptions(instance.t, ['#b11b18', '#1c4189']),
        ];
        const parameterRows = buildMatchingParameterRows({
            t: instance.t,
            isMatchingMethod: 'Propensity Score',
            isGroupIndicator: 'BPMeds',
            isVariableGroupIndicator: 'defaultVariableGroupIndicator',
            isAllCovariates: [{ var: 'age' }],
            isAllMatchingVariables: [],
            isRatio: '1',
            isScoreMethod: 'Logistische Regression',
            isAlgorithm: 'nearest',
            isReplacement: 'FALSE',
            isCaliper: '0.2',
            isMatchingTolerances: '',
        });
        const markdown = buildMatchingProtokollMarkdown({
            t: instance.t,
            locale: language,
            parameterRows,
            tableColumn: ['Variable', 'A', 'B', 'D', 'A', 'B', 'D', 'Balance'],
            tableRows: [['age', '0.5', '0.4', '0.1', '0.5', '0.5', '0.0', instance.t('results:status.balanced')]],
            counts: { preMatchingVariableCount: 2, postMatchingVariableCount: 1, preCases: 10, preControls: 20, postCases: 10, postControls: 10 },
        });
        for (const text of [...collectStrings(charts), ...collectStrings(parameterRows), markdown]) {
            expect(text).not.toMatch(LEAKED_KEY);
        }
    });
});
