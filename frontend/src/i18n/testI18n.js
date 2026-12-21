// i18next instance with the shipped packs; require.context is unavailable under jest.
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from '../locales/de/locale';
import en from '../locales/en/locale';

export function createPackTestInstance() {
    const instance = i18next.createInstance();
    instance.use(initReactI18next);
    instance.init({
        resources: { de: de.namespaces, en: en.namespaces },
        supportedLngs: ['de', 'en'],
        load: 'languageOnly',
        nonExplicitSupportedLngs: true,
        fallbackLng: 'de',
        defaultNS: 'common',
        interpolation: { escapeValue: false },
        react: { useSuspense: false },
        initImmediate: false,
    });
    return instance;
}
