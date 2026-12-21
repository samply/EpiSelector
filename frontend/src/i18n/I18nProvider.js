// Rebuilds the MUI theme on language change so pack-provided locales apply.
import { useEffect, useMemo, useState } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import LocaleContext from './LocaleContext';
import i18next, { enabledPacks } from './i18n';

export default function I18nProvider({ children }) {
    const [language, setLanguage] = useState(i18next.language);

    useEffect(() => {
        const onLanguageChanged = (next) => setLanguage(next);
        i18next.on('languageChanged', onLanguageChanged);
        return () => i18next.off('languageChanged', onLanguageChanged);
    }, []);

    const theme = useMemo(() => {
        const pack = enabledPacks.find((candidate) => candidate.tag === language);
        return createTheme({}, pack?.mui?.grid, pack?.mui?.core);
    }, [language]);

    const value = useMemo(() => ({
        language,
        supportedLanguages: enabledPacks.map(({ tag, name }) => ({ tag, name })),
    }), [language]);

    return (
        <LocaleContext.Provider value={value}>
            <ThemeProvider theme={theme}>{children}</ThemeProvider>
        </LocaleContext.Provider>
    );
}
