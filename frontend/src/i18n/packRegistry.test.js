import de from '../locales/de/locale';
import en from '../locales/en/locale';
import { buildRegistry } from './packRegistry';

// Intentionally incomplete fixture: discovered, but rejected by validation.
function makeIncompleteFixturePack() {
    return {
        tag: 'fr',
        name: 'Français',
        namespaces: { common: { languageSwitch: { label: 'Langue' } } },
        sections: {},
        mui: { core: {}, grid: {} },
        highcharts: { lang: {} },
        pdf: { font: 'helvetica' },
    };
}

function makeCompleteThirdPack() {
    const namespaces = {};
    for (const namespace of ['common', 'workflow', 'results', 'export', 'auth', 'profile', 'errors', 'home', 'help']) {
        namespaces[namespace] = {};
    }
    return { ...makeIncompleteFixturePack(), namespaces };
}

function fakeContext(entries) {
    const modules = new Map(entries);
    const context = (key) => modules.get(key)();
    context.keys = () => entries.map(([key]) => key);
    return context;
}

describe('buildRegistry', () => {
    it('enables the discovered DE and EN packs and derives i18next inputs from them', () => {
        const registry = buildRegistry(fakeContext([
            ['./de/locale.js', () => ({ default: de })],
            ['./en/locale.js', () => ({ default: en })],
        ]));
        expect(registry.supportedLngs).toEqual(['de', 'en']);
        expect(Object.keys(registry.resources)).toEqual(['de', 'en']);
        expect(registry.resources.de).toBe(de.namespaces);
        expect(registry.packs.every((entry) => entry.valid)).toBe(true);
    });

    it('disables an incomplete discovered pack while keeping valid ones', () => {
        const registry = buildRegistry(fakeContext([
            ['./de/locale.js', () => ({ default: de })],
            ['./en/locale.js', () => ({ default: en })],
            ['./fr/locale.js', () => ({ default: makeIncompleteFixturePack() })],
        ]));
        expect(registry.supportedLngs).toEqual(['de', 'en']);
        expect(registry.resources.fr).toBeUndefined();
        const rejected = registry.packs.find((entry) => entry.folder === 'fr');
        expect(rejected.valid).toBe(false);
        expect(rejected.errors.join(' ')).toMatch(/namespaces\.\w+ is missing/);
    });

    it('enables a complete third pack with no shared-code edit', () => {
        const fr = makeCompleteThirdPack();
        const registry = buildRegistry(fakeContext([
            ['./de/locale.js', () => ({ default: de })],
            ['./en/locale.js', () => ({ default: en })],
            ['./fr/locale.js', () => ({ default: fr })],
        ]));
        expect(registry.supportedLngs).toEqual(['de', 'en', 'fr']);
        expect(registry.resources.fr).toBe(fr.namespaces);
    });

    it('rejects a pack whose tag does not match its folder', () => {
        const registry = buildRegistry(fakeContext([
            ['./xx/locale.js', () => ({ default: makeCompleteThirdPack() })],
        ]));
        expect(registry.enabledPacks).toEqual([]);
        expect(registry.packs[0].errors.join(' ')).toMatch(/folder name "xx"/);
    });

    it('reports a pack module that cannot be imported', () => {
        const registry = buildRegistry(fakeContext([
            ['./de/locale.js', () => ({ default: de })],
            ['./en/locale.js', () => { throw new Error('bundle exploded'); }],
        ]));
        expect(registry.supportedLngs).toEqual(['de']);
        expect(registry.packs[1].valid).toBe(false);
        expect(registry.packs[1].errors.join(' ')).toMatch(/importing the pack failed/);
    });
});
