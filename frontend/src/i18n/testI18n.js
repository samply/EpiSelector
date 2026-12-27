// i18next instance with the shipped packs; require.context is unavailable under jest.
import fs from 'fs';
import path from 'path';
import React, { useEffect, useState } from 'react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import LocaleContext from './LocaleContext';

// Same one-level rule as packContext.js, so the gate sees exactly the packs webpack bundles.
export function discoverPacks(localesDir = path.join(__dirname, '..', 'locales')) {
    return fs.readdirSync(localesDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(localesDir, entry.name, 'locale.js')))
        .map((entry) => entry.name)
        .sort()
        .map((folder) => ({ folder, pack: require(path.join(localesDir, folder, 'locale.js')).default }));
}

const PACKS_BY_TAG = Object.fromEntries(discoverPacks().map(({ pack }) => [pack.tag, pack]));
export const PACK_TAGS = Object.keys(PACKS_BY_TAG);

const missingLookups = [];

// Any lookup that misses in the active language fails the running test, so German fallback cannot mask gaps.
if (typeof afterEach === 'function') {
    afterEach(() => {
        const missing = missingLookups.splice(0);
        expect(missing).toEqual([]);
    });
}

export function createPackTestInstance() {
    const instance = i18next.createInstance();
    instance.use(initReactI18next);
    instance.init({
        resources: Object.fromEntries(PACK_TAGS.map((tag) => [tag, PACKS_BY_TAG[tag].namespaces])),
        supportedLngs: PACK_TAGS,
        load: 'languageOnly',
        nonExplicitSupportedLngs: true,
        lng: 'de',
        fallbackLng: false,
        saveMissing: true,
        missingKeyHandler: (languages, namespace, key) => {
            missingLookups.push(`${languages.join(',')}:${namespace}:${key}`);
        },
        defaultNS: 'common',
        interpolation: { escapeValue: false },
        react: { useSuspense: false },
        initImmediate: false,
    });
    return instance;
}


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
