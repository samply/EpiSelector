// Detector caching is disabled: only the explicit switch persists; otherwise browser language with German fallback.
export const STORAGE_KEY = 'episelector.language';
export const FALLBACK_LANGUAGE = 'de';
export const DEFAULT_NAMESPACE = 'common';

export function buildI18nOptions({ resources, supportedLngs }) {
    return {
        resources,
        supportedLngs,
        load: 'languageOnly',
        nonExplicitSupportedLngs: true,
        fallbackLng: FALLBACK_LANGUAGE,
        defaultNS: DEFAULT_NAMESPACE,
        detection: {
            order: ['localStorage', 'navigator'],
            caches: [],
            lookupLocalStorage: STORAGE_KEY,
        },
        interpolation: { escapeValue: false },
        react: { useSuspense: false },
        initImmediate: false,
        debug: process.env.NODE_ENV === 'development',
        saveMissing: false,
    };
}
