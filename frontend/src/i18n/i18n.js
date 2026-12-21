// Invalid packs are disabled with a console error even in production; the UI falls back to German.
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import packContext from './packContext';
import { buildRegistry } from './packRegistry';
import { buildI18nOptions } from './i18nConfig';

const registry = buildRegistry(packContext);

for (const rejected of registry.packs.filter((entry) => !entry.valid)) {
    console.error(`Language pack "${rejected.folder ?? '<unknown>'}" is invalid and disabled:`, rejected.errors);
}

i18next.use(LanguageDetector).use(initReactI18next).init(buildI18nOptions(registry), () => {
    document.documentElement.lang = i18next.resolvedLanguage ?? i18next.language;
});

i18next.on('languageChanged', (language) => {
    document.documentElement.lang = language;
});

export const enabledPacks = registry.enabledPacks;
export const supportedLanguages = enabledPacks.map(({ tag, name }) => ({ tag, name }));
export default i18next;
