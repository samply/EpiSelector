import React, { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import LanguageSwitch from '../components/LanguageSwitch';
import LocaleContext from './LocaleContext';
import { buildI18nOptions, STORAGE_KEY } from './i18nConfig';

const SUPPORTED_LANGUAGES = [
    { tag: 'de', name: 'Deutsch' },
    { tag: 'en', name: 'English' },
];

async function createTestI18n(initialLanguage) {
    const instance = i18next.createInstance();
    instance.use(LanguageDetector);
    await instance.init(buildI18nOptions({
        resources: {
            de: { common: { languageSwitch: { label: 'Sprache' } } },
            en: { common: { languageSwitch: { label: 'Language' } } },
        },
        supportedLngs: ['de', 'en'],
    }));
    if (initialLanguage) {
        await instance.changeLanguage(initialLanguage);
    }
    return instance;
}

function StatefulHarness() {
    const [value, setValue] = useState('typed-input');
    return (
        <LocaleContext.Provider value={{ language: 'de', supportedLanguages: SUPPORTED_LANGUAGES }}>
            <input
                aria-label="workflow field"
                value={value}
                onChange={(event) => setValue(event.target.value)}
            />
            <output>{value}</output>
            <LanguageSwitch />
        </LocaleContext.Provider>
    );
}

afterEach(() => {
    window.localStorage.clear();
});

describe('LanguageSwitch', () => {
    it('renders every supported language by autonym and marks the active one', async () => {
        const instance = await createTestI18n('de');
        render(<I18nextProvider i18n={instance}><StatefulHarness /></I18nextProvider>);
        const group = screen.getByRole('group', { name: 'Sprache' });
        expect(group).toBeInTheDocument();
        const german = screen.getByRole('button', { name: 'Deutsch' });
        const english = screen.getByRole('button', { name: 'English' });
        expect(german).toHaveAttribute('aria-pressed', 'true');
        expect(english).toHaveAttribute('aria-pressed', 'false');
        expect(within(german).getByText('Deutsch')).toHaveAttribute('lang', 'de');
        expect(within(english).getByText('English')).toHaveAttribute('lang', 'en');
    });

    it('switches language, persists the explicit choice and updates <html lang>', async () => {
        const instance = await createTestI18n('de');
        render(<I18nextProvider i18n={instance}><StatefulHarness /></I18nextProvider>);
        fireEvent.click(screen.getByRole('button', { name: 'English' }));
        expect(await screen.findByRole('group', { name: 'Language' })).toBeInTheDocument();
        expect(window.localStorage.getItem(STORAGE_KEY)).toBe('en');
        expect(document.documentElement.lang).toBe('en');
        expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('preserves workflow state across the switch', async () => {
        const instance = await createTestI18n('de');
        render(<I18nextProvider i18n={instance}><StatefulHarness /></I18nextProvider>);
        fireEvent.change(screen.getByLabelText('workflow field'), { target: { value: 'beibehalten' } });
        fireEvent.click(screen.getByRole('button', { name: 'English' }));
        await screen.findByRole('group', { name: 'Language' });
        expect(screen.getByLabelText('workflow field')).toHaveValue('beibehalten');
        expect(screen.getByText('beibehalten')).toBeInTheDocument();
    });
});
