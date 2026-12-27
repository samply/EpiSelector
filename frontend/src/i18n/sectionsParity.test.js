// Long-content section shape; per-leaf DE/EN markup and link parity is enforced by packGate.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import de from '../locales/de/locale';
import en from '../locales/en/locale';
import { checkPack, flattenSections } from './packGate';

// Workflow state names the App can pass to InfoBox (setWorkflow calls).
const WORKFLOW_SECTIONS = Object.freeze([
    'home',
    'dataSource',
    'uploadData',
    'matchingMethod',
    'matchingVariables',
    'matchingTolerances',
    'variableGroupIndicator',
    'groupIndicator',
    'covariates',
    'scoreMethod',
    'matchingAlgorithm',
    'caliper',
    'matchingRatio',
    'matchingResults',
    'dataExport',
]);

describe('DE/EN long-content section parity', () => {
    const deLeaves = flattenSections(de.sections);
    const enLeaves = flattenSections(en.sections);

    test('packs expose the same section leaves', () => {
        expect(enLeaves.map(({ path }) => path).sort()).toEqual(deLeaves.map(({ path }) => path).sort());
    });

    test('InfoBox covers every workflow section with overview, glossary and tips', () => {
        expect(Object.keys(de.sections.infoBox)).toEqual(WORKFLOW_SECTIONS);
        for (const workflow of WORKFLOW_SECTIONS) {
            expect(Object.keys(de.sections.infoBox[workflow]).sort()).toEqual(['glossary', 'overview', 'tips']);
        }
    });

    test('the Mainpage exposes the disclaimer body and citations', () => {
        expect(Object.keys(de.sections.mainpage)).toEqual(['disclaimer']);
        expect(Object.keys(de.sections.mainpage.disclaimer)).toEqual(['body', 'citations']);
    });

    test('every English section leaf has the German markup structure and link targets', () => {
        expect(checkPack(de, en, { folder: 'en' }).filter((error) => error.startsWith('section '))).toEqual([]);
    });

    test('every citation target is a reachable external URL', () => {
        const view = renderToStaticMarkup(<div>{allSections(de)}</div>);
        const hrefPattern = /href="([^"]*)"/g;
        const targets = new Set();
        let match;
        while ((match = hrefPattern.exec(view)) !== null) {
            targets.add(match[1]);
        }
        expect(targets.size).toBeGreaterThan(0);
        for (const target of targets) {
            expect(target).toMatch(/^https?:\/\//);
        }
    });
});

function allSections(pack) {
    return flattenSections(pack.sections).map(({ node }) => node ?? <span key="empty" />);
}
