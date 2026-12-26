import { useEffect, useMemo, useState } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import LocaleContext from './LocaleContext';
import { applyHighchartsLanguage } from './highchartsLocale';
import i18next, { enabledPacks } from './i18n';

export default function I18nProvider({ children }) {
    const [language, setLanguage] = useState(() => i18next.resolvedLanguage ?? i18next.language);

    useEffect(() => {
        const onLanguageChanged = (next) => setLanguage(next);
        i18next.on('languageChanged', onLanguageChanged);
        // The detector resolves the initial language after the first render; sync it on mount.
        setLanguage(i18next.resolvedLanguage ?? i18next.language);
        return () => i18next.off('languageChanged', onLanguageChanged);
    }, []);

    const pack = useMemo(() => enabledPacks.find((candidate) => candidate.tag === language), [language]);

    const theme = useMemo(() => createTheme({}, pack?.mui?.grid, pack?.mui?.core), [pack]);

    // Only affects charts created afterwards; DynamicResults recreates its charts on a switch.
    useEffect(() => {
        applyHighchartsLanguage(pack?.highcharts?.lang);
    }, [pack]);

    const value = useMemo(() => ({
        language,
        supportedLanguages: enabledPacks.map(({ tag, name }) => ({ tag, name })),
        sections: pack?.sections ?? {},
        highcharts: pack?.highcharts ?? null,
        pdf: pack?.pdf ?? null,
    }), [language, pack]);

    return (
        <LocaleContext.Provider value={value}>
            <ThemeProvider theme={theme}>{children}</ThemeProvider>
        </LocaleContext.Provider>
    );
}
