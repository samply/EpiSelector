// Switching only translates rendered text: it persists the choice and never touches workflow state.
// A logged-in switch additionally syncs the account preference; a failed sync keeps the local
// switch and only warns (it never claims the account was updated).
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import LocaleContext from '../i18n/LocaleContext';
import { storeLanguage } from '../i18n/languageStorage';
import AuthContext from '../context/AuthContext';

export default function LanguageSwitch() {
    const { supportedLanguages } = useContext(LocaleContext);
    const auth = useContext(AuthContext);
    const { i18n, t } = useTranslation();
    const active = (i18n.resolvedLanguage ?? i18n.language ?? '').split('-')[0];

    if (!supportedLanguages || supportedLanguages.length === 0) {
        return null;
    }

    const select = (event, tag) => {
        if (!tag || tag === active) {
            return;
        }
        storeLanguage(tag);
        i18n.changeLanguage(tag);
        document.documentElement.lang = tag;
        if (auth?.isAuthenticated && auth?.saveLanguagePreference) {
            auth.saveLanguagePreference(tag);
        }
    };

    return (
        <ToggleButtonGroup
            size="small"
            exclusive
            value={active}
            onChange={select}
            aria-label={t('common:languageSwitch.label')}
        >
            {supportedLanguages.map(({ tag, name }) => (
                <ToggleButton
                    key={tag}
                    value={tag}
                    sx={{
                        color: 'white',
                        px: 1,
                        minWidth: 0,
                        '&.Mui-selected': {
                            color: 'white',
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        },
                    }}
                >
                    <span lang={tag}>{name}</span>
                </ToggleButton>
            ))}
        </ToggleButtonGroup>
    );
}
