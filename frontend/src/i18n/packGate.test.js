import * as React from 'react';
import de from '../locales/de/locale';
import en from '../locales/en/locale';
import { checkPack, REFERENCE_TAG } from './packGate';
import { discoverPacks } from './testI18n';

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function mapStrings(node, transform) {
    if (typeof node === 'string') {
        return transform(node);
    }
    if (Array.isArray(node)) {
        return node.map((value) => mapStrings(value, transform));
    }
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, mapStrings(value, transform)]));
}

// French needs a `many` plural form, so every `_other` key gains a `_many` sibling.
function addManyForms(node) {
    if (typeof node === 'string' || Array.isArray(node)) {
        return node;
    }
    const result = {};
    for (const [key, value] of Object.entries(node)) {
        result[key] = addManyForms(value);
        if (key.endsWith('_other')) {
            result[key.replace(/_other$/, '_many')] = value;
        }
    }
    return result;
}

function makeThirdPack() {
    const namespaces = mapStrings(addManyForms(clone(en.namespaces)), (value) => `« ${value} »`);
    return { ...en, tag: 'fr', name: 'Français', namespaces };
}

function withNamespaces(pack, edit) {
    const namespaces = clone(pack.namespaces);
    edit(namespaces);
    return { ...pack, namespaces };
}

describe('enabled language packs', () => {
    const discovered = discoverPacks();
    const reference = discovered.find(({ pack }) => pack.tag === REFERENCE_TAG)?.pack;

    test('German and English are discovered', () => {
        expect(discovered.map(({ folder }) => folder)).toEqual(expect.arrayContaining(['de', 'en']));
        expect(reference).toBeDefined();
    });

    test.each(discovered.map(({ folder, pack }) => [folder, pack]))('%s passes the translation gate', (folder, pack) => {
        expect(checkPack(reference, pack, { folder })).toEqual([]);
    });
});

describe('translation gate fixtures', () => {
    test('a complete third-language pack passes', () => {
        expect(checkPack(de, makeThirdPack(), { folder: 'fr' })).toEqual([]);
    });

    test('a third-language pack without its plural forms fails', () => {
        const pack = { ...makeThirdPack(), namespaces: mapStrings(clone(en.namespaces), (value) => `« ${value} »`) };
        expect(checkPack(de, pack, { folder: 'fr' }).join('\n')).toMatch(/lacks plural forms \[many\] required for "fr"/);
    });

    test('an English pack missing a key fails', () => {
        const pack = withNamespaces(en, (namespaces) => { delete namespaces.workflow.caliper; });
        expect(checkPack(de, pack, { folder: 'en' }).join('\n')).toMatch(/^workflow:caliper\.\S+ is missing in "en"$/m);
    });

    test('an extra key fails', () => {
        const pack = withNamespaces(en, (namespaces) => { namespaces.common.unexpected = 'Unexpected'; });
        expect(checkPack(de, pack, { folder: 'en' })).toContain('common:unexpected exists in "en" but not in "de"');
    });

    test('a changed interpolation variable fails', () => {
        const pack = withNamespaces(en, (namespaces) => {
            namespaces.workflow.covariates.chipCount_one = '{{total}} variable';
        });
        expect(checkPack(de, pack, { folder: 'en' }).join('\n')).toMatch(/workflow:covariates\.chipCount interpolation variables differ/);
    });

    test('a dropped plural form fails', () => {
        const pack = withNamespaces(en, (namespaces) => { delete namespaces.workflow.covariates.chipCount_one; });
        expect(checkPack(de, pack, { folder: 'en' })).toContain('workflow:covariates.chipCount lacks plural forms [one] required for "en"');
    });

    test('a leaked key name and an empty value fail', () => {
        const pack = withNamespaces(en, (namespaces) => {
            namespaces.common.languageSwitch.label = 'common:languageSwitch.label';
            namespaces.errors.generic = ' ';
        });
        const errors = checkPack(de, pack, { folder: 'en' });
        expect(errors.join('\n')).toMatch(/common:languageSwitch\.label leaks a translation key/);
        expect(errors).toContain('errors:generic is empty');
    });

    test('invalid sections fail: changed link target, missing section, non-element leaf', () => {
        const sections = {
            ...en.sections,
            mainpage: { disclaimer: { body: en.sections.mainpage.disclaimer.body, citations: <a href="https://example.org">x</a> } },
            infoBox: { ...en.sections.infoBox, home: { ...en.sections.infoBox.home, tips: 'plain text' } },
        };
        delete sections.infoBox.caliper;
        const errors = checkPack(de, { ...en, sections }, { folder: 'en' }).join('\n');
        expect(errors).toMatch(/section mainpage\.disclaimer\.citations markup differs/);
        expect(errors).toMatch(/section infoBox\.caliper\.overview is missing in "en"/);
        expect(errors).toMatch(/section infoBox\.home\.tips must be a React element/);
    });

    test('invalid pack metadata fails', () => {
        const errors = checkPack(de, { ...en, tag: 'EN', pdf: {} }, { folder: 'en' }).join('\n');
        expect(errors).toMatch(/tag must be a lowercase BCP-47 language tag/);
        expect(errors).toMatch(/pdf must provide/);
    });
});
