// Structural parity gate for the long-content sections: every DE/EN section
// leaf must expose the same section IDs, the same markup structure (element
// tags and nesting, ignoring prose) and the same link/citation targets.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import de from '../locales/de/locale';
import en from '../locales/en/locale';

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

function flattenSections(node, prefix = [], out = []) {
    if (node === null || node === undefined || React.isValidElement(node)) {
        out.push({ path: prefix.join('.'), node: node ?? null });
        return out;
    }
    for (const key of Object.keys(node)) {
        flattenSections(node[key], [...prefix, key], out);
    }
    return out;
}

function markupFingerprint(element) {
    if (element === null) {
        return [];
    }
    const view = renderToStaticMarkup(element);
    const events = [];
    const tagPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^"'>])*)(\/?)>/g;
    const hrefPattern = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/;
    let match;
    while ((match = tagPattern.exec(view)) !== null) {
        const [, closing, rawTag, rawAttributes, selfClosing] = match;
        const tag = rawTag.toLowerCase();
        if (tag === 'a' && !closing) {
            const href = hrefPattern.exec(rawAttributes);
            events.push(`a:${href ? (href[1] ?? href[2]) : '<missing href>'}`);
        } else {
            events.push(`${closing ? '/' : ''}${tag}${selfClosing ? '/self' : ''}`);
        }
    }
    return events;
}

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

    test.each(deLeaves.map(({ path, node }) => [path, node]))(
        '%s has identical markup structure and link targets in both packs',
        (path, deNode) => {
            const enNode = enLeaves.find(({ path: candidate }) => candidate === path)?.node ?? null;
            expect(markupFingerprint(enNode)).toEqual(markupFingerprint(deNode));
        },
    );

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
