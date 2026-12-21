// Account language preference semantics: the account wins, unset accounts seed once, failures never block.
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { AuthProvider, useAuth } from './AuthContext';
import { STORAGE_KEY } from '../i18n/i18nConfig';

const PREFERENCE_URL = '/api/language-preference/';

async function createTestI18n() {
    const instance = i18next.createInstance();
    instance.use(LanguageDetector);
    await instance.init({
        resources: {
            de: { common: { languageSwitch: { label: 'Sprache' } } },
            en: { common: { languageSwitch: { label: 'Language' } } },
        },
        supportedLngs: ['de', 'en'],
        load: 'languageOnly',
        fallbackLng: 'de',
        detection: { order: ['localStorage', 'navigator'], caches: [], lookupLocalStorage: STORAGE_KEY },
    });
    await instance.changeLanguage('de');
    return instance;
}

function Probe() {
    const { login, logout, saveLanguagePreference } = useAuth();
    return (
        <div>
            <span>lang={i18next.language}</span>
            <button onClick={() => login('user', 'pass')}>login</button>
            <button onClick={() => logout()}>logout</button>
            <button onClick={() => saveLanguagePreference('en')}>save-pref</button>
        </div>
    );
}

function renderProbe(instance) {
    return render(
        <I18nextProvider i18n={instance}>
            <AuthProvider>
                <Probe />
            </AuthProvider>
        </I18nextProvider>
    );
}

const originalFetch = global.fetch;

beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('auth_token', 'token');
});

afterEach(() => {
    global.fetch = originalFetch;
    window.localStorage.clear();
});

function preferenceResponse(language) {
    return {
        ok: true,
        json: () => Promise.resolve(language === undefined ? {} : { language }),
    };
}

test('an account preference wins on login without writing to localStorage', async () => {
    const instance = await createTestI18n();
    global.fetch = jest.fn((url) => {
        if (String(url).includes(PREFERENCE_URL)) return Promise.resolve(preferenceResponse('en'));
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ code: 'auth.logged_in', token: 't', user: { id: 1 } }) });
    });

    renderProbe(instance);
    fireEvent.click(screen.getByText('login'));

    await waitFor(() => expect(instance.language).toBe('en'));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
});

test('an unset account seeds once from an explicit browser choice', async () => {
    const instance = await createTestI18n();
    window.localStorage.setItem(STORAGE_KEY, 'en');
    global.fetch = jest.fn((url, options) => {
        if (String(url).includes(PREFERENCE_URL)) {
            if (options && options.method === 'PUT') {
                return Promise.resolve({ ok: true, json: () => Promise.resolve({ code: 'language.preference_updated' }) });
            }
            return Promise.resolve(preferenceResponse(null));
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ code: 'auth.logged_in', token: 't', user: { id: 1 } }) });
    });

    renderProbe(instance);
    fireEvent.click(screen.getByText('login'));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(PREFERENCE_URL),
        expect.objectContaining({ method: 'PUT' })
    ));
    const putCall = global.fetch.mock.calls.find(([url, options]) => String(url).includes(PREFERENCE_URL) && options.method === 'PUT');
    expect(JSON.parse(putCall[1].body)).toEqual({ language: 'en' });
    // Seeding copies the explicit browser choice into the account; the local choice stays.
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('en');
});

test('without an explicit browser choice an unset account keeps browser detection', async () => {
    const instance = await createTestI18n();
    global.fetch = jest.fn((url) => {
        if (String(url).includes(PREFERENCE_URL)) return Promise.resolve(preferenceResponse(null));
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ code: 'auth.logged_in', token: 't', user: { id: 1 } }) });
    });

    renderProbe(instance);
    fireEvent.click(screen.getByText('login'));

    await waitFor(() => expect(screen.getByText(/login/)).toBeInTheDocument());
    const preferenceCalls = global.fetch.mock.calls.filter(([url]) => String(url).includes(PREFERENCE_URL));
    expect(preferenceCalls).toHaveLength(1); // read only, no seeding PUT
    expect(instance.language).toBe('de');
});

test('a failed preference read does not block login and keeps the current language', async () => {
    const instance = await createTestI18n();
    global.fetch = jest.fn((url) => {
        if (String(url).includes(PREFERENCE_URL)) {
            return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({ code: 'language.preference_read_failed' }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ code: 'auth.logged_in', token: 't', user: { id: 1 } }) });
    });

    renderProbe(instance);
    fireEvent.click(screen.getByText('login'));

    await waitFor(() => expect(screen.getByText('login')).toBeInTheDocument());
    expect(instance.language).toBe('de');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
});

test('a failed preference write keeps the local switch and does not claim success', async () => {
    const instance = await createTestI18n();
    global.fetch = jest.fn(() => Promise.reject(new Error('network down')));

    renderProbe(instance);
    fireEvent.click(screen.getByText('save-pref'));

    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(instance.language).toBe('de');
});

test('logout recalculates the language from the explicit browser choice', async () => {
    const instance = await createTestI18n();
    global.fetch = jest.fn((url, options) => {
        if (String(url).includes(PREFERENCE_URL)) return Promise.resolve(preferenceResponse('en'));
        if (String(url).includes('/api/logout/')) return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ code: 'auth.logged_in', token: 't', user: { id: 1 } }) });
    });

    renderProbe(instance);
    fireEvent.click(screen.getByText('login'));
    await waitFor(() => expect(instance.language).toBe('en'));

    window.localStorage.setItem(STORAGE_KEY, 'de');
    fireEvent.click(screen.getByText('logout'));

    await waitFor(() => expect(instance.language).toBe('de'));
});
