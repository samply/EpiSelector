// i18next instance with the shipped packs; require.context is unavailable under jest.
import React, { useEffect, useState } from 'react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from '../locales/de/locale';
import en from '../locales/en/locale';
import LocaleContext from './LocaleContext';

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

const PACKS_BY_TAG = { de, en };

// Mirrors I18nProvider's LocaleContext for components that consume pack
// sections; re-renders on language change like the app provider does.
export function PackLocaleProvider({ instance, children }) {
    const [tag, setTag] = useState(instance.language ?? 'de');

    useEffect(() => {
        const onLanguageChanged = (next) => setTag(next);
        instance.on('languageChanged', onLanguageChanged);
        return () => instance.off('languageChanged', onLanguageChanged);
    }, [instance]);

    const pack = PACKS_BY_TAG[tag];
    const value = {
        language: tag,
        supportedLanguages: Object.values(PACKS_BY_TAG).map(({ tag: languageTag, name }) => ({ tag: languageTag, name })),
        sections: pack?.sections ?? {},
        highcharts: pack?.highcharts ?? null,
        pdf: pack?.pdf ?? null,
    };

    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
