import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { buildI18nOptions, STORAGE_KEY } from './i18nConfig';
import { readStoredLanguage, storeLanguage } from './languageStorage';

const RESOURCES = {
    de: { common: { languageSwitch: { label: 'Sprache' } } },
    en: { common: { languageSwitch: { label: 'Language' } } },
};

async function createTestI18n() {
    const instance = i18next.createInstance();
    instance.use(LanguageDetector);
    await instance.init(buildI18nOptions({ resources: RESOURCES, supportedLngs: ['de', 'en'] }));
    return instance;
}

function setNavigatorLanguage(value) {
    // The detector reads navigator.languages first, then navigator.language.
    Object.defineProperty(window.navigator, 'languages', { value: [value], configurable: true });
    Object.defineProperty(window.navigator, 'language', { value, configurable: true });
}

afterEach(() => {
    delete window.navigator.languages;
    delete window.navigator.language;
    window.localStorage.clear();
});

describe('language selection', () => {
    it('lets an explicit stored choice win over the browser language', async () => {
        storeLanguage('en');
        setNavigatorLanguage('de-DE');
        const instance = await createTestI18n();
        expect(instance.language).toBe('en');
    });

    it('resolves region codes to the base language', async () => {
        storeLanguage('en-US');
        const instance = await createTestI18n();
        expect(instance.resolvedLanguage).toBe('en');
    });

    it('falls through to the browser language for unsupported stored values', async () => {
        storeLanguage('xx');
        setNavigatorLanguage('en-US');
        const instance = await createTestI18n();
        expect(instance.resolvedLanguage).toBe('en');
    });

    it('falls back to German when neither the stored value nor the browser language is supported', async () => {
        storeLanguage('xx');
        setNavigatorLanguage('fr-FR');
        const instance = await createTestI18n();
        expect(instance.resolvedLanguage).toBe('de');
    });

    it('uses the browser language when nothing was stored', async () => {
        setNavigatorLanguage('en-US');
        const instance = await createTestI18n();
        expect(instance.resolvedLanguage).toBe('en');
    });

    it('falls back to German for unsupported browser languages', async () => {
        setNavigatorLanguage('fr-FR');
        const instance = await createTestI18n();
        expect(instance.resolvedLanguage).toBe('de');
    });

    it('never caches an automatic or programmatic choice', async () => {
        setNavigatorLanguage('en-US');
        const instance = await createTestI18n();
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
        await instance.changeLanguage('de');
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('persists only the explicit user choice', async () => {
        setNavigatorLanguage('de-DE');
        const instance = await createTestI18n();
        expect(readStoredLanguage()).toBeNull();
        storeLanguage('en');
        await instance.changeLanguage('en');
        expect(readStoredLanguage()).toBe('en');
        expect(instance.language).toBe('en');
    });
});
