import de from '../locales/de/locale';
import en from '../locales/en/locale';
import { validatePack, REQUIRED_NAMESPACES } from './packValidation';

describe('validatePack', () => {
    it('accepts the shipped DE and EN packs and keeps them structurally in parity', () => {
        const deResult = validatePack(de);
        const enResult = validatePack(en);
        expect(deResult).toEqual({ valid: true, tag: 'de', errors: [] });
        expect(enResult).toEqual({ valid: true, tag: 'en', errors: [] });
        expect(Object.keys(de.namespaces).sort()).toEqual([...REQUIRED_NAMESPACES].sort());
        expect(Object.keys(en.namespaces).sort()).toEqual(Object.keys(de.namespaces).sort());
        expect(Object.keys(en.sections).sort()).toEqual(Object.keys(de.sections).sort());
    });

    it('rejects a pack missing a required namespace', () => {
        const namespaces = { ...de.namespaces };
        delete namespaces.errors;
        const result = validatePack({ ...de, namespaces });
        expect(result.valid).toBe(false);
        expect(result.errors.join(' ')).toMatch(/namespaces\.errors/);
    });

    it('rejects a pack with a namespace outside the bounded set', () => {
        const result = validatePack({ ...de, namespaces: { ...de.namespaces, extra: {} } });
        expect(result.valid).toBe(false);
        expect(result.errors.join(' ')).toMatch(/namespaces\.extra/);
    });

    it('rejects a tag that does not match its discovery folder', () => {
        const result = validatePack(de, { folder: 'xx' });
        expect(result.valid).toBe(false);
        expect(result.errors.join(' ')).toMatch(/must match its folder name "xx"/);
    });

    it('rejects malformed language tags', () => {
        expect(validatePack({ ...de, tag: 'DE' }).valid).toBe(false);
        expect(validatePack({ ...de, tag: 'deutsch!' }).valid).toBe(false);
        expect(validatePack({ ...de, tag: '' }).valid).toBe(false);
    });

    it('rejects a pack without a usable autonym', () => {
        expect(validatePack({ ...de, name: '' }).valid).toBe(false);
        expect(validatePack({ ...de, name: '   ' }).valid).toBe(false);
    });

    it('rejects packs with incomplete library configuration', () => {
        expect(validatePack({ ...de, sections: undefined }).valid).toBe(false);
        expect(validatePack({ ...de, mui: { grid: {} } }).valid).toBe(false);
        expect(validatePack({ ...de, highcharts: {} }).valid).toBe(false);
        expect(validatePack({ ...de, pdf: { font: ' ' } }).valid).toBe(false);
    });

    it('rejects modules that do not default-export a pack object', () => {
        const result = validatePack(null);
        expect(result.valid).toBe(false);
        expect(result.errors.join(' ')).toMatch(/default-export/);
    });
});
