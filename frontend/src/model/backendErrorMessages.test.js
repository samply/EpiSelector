// Unknown codes get the localized generic fallback; raw codes, params and diagnostics never surface.
import { backendErrorMessage, genericBackendError } from './backendErrorMessages';
import { createPackTestInstance } from '../i18n/testI18n';

const i18next = createPackTestInstance();

describe('backend error translation', () => {
    afterEach(async () => {
        await i18next.changeLanguage('de');
    });

    test('translates known codes in German and English', async () => {
        await i18next.changeLanguage('de');
        expect(backendErrorMessage({ code: 'auth.invalid_credentials' }, i18next.t)).toBe('Ungültige Anmeldedaten.');
        expect(backendErrorMessage({ code: 'matching_template.not_found' }, i18next.t))
            .toBe('Die gespeicherte Matching-Vorlage wurde nicht gefunden.');
        await i18next.changeLanguage('en');
        expect(backendErrorMessage({ code: 'auth.invalid_credentials' }, i18next.t)).toBe('Invalid login details.');
        expect(backendErrorMessage({ code: 'matching_template.not_found' }, i18next.t))
            .toBe('The saved matching template was not found.');
    });

    test('falls back to the localized generic text for unknown codes and malformed payloads', async () => {
        await i18next.changeLanguage('de');
        expect(backendErrorMessage({ code: 'area.not_in_catalogue' }, i18next.t))
            .toBe('Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.');
        expect(backendErrorMessage(null, i18next.t))
            .toBe('Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.');
        expect(backendErrorMessage(undefined, i18next.t))
            .toBe('Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.');
        expect(genericBackendError(i18next.t))
            .toBe('Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.');
        await i18next.changeLanguage('en');
        expect(backendErrorMessage({ code: 'area.not_in_catalogue' }, i18next.t))
            .toBe('An error occurred. Please try again.');
    });

    test('covers the full stable error-code catalogue in both packs', async () => {
        const codes = [
            'auth.registration_failed',
            'auth.invalid_credentials',
            'auth.not_authenticated',
            'auth.access_denied',
            'matching_template.invalid',
            'matching_template.not_found',
            'matching_template.save_failed',
            'matching.invalid_input',
            'matching.failed',
            'upstream.unavailable',
            'internal.error',
            'language.unsupported',
            'language.preference_read_failed',
            'language.preference_write_failed',
        ];
        for (const language of ['de', 'en']) {
            await i18next.changeLanguage(language);
            for (const code of codes) {
                const message = backendErrorMessage({ code }, i18next.t);
                expect(message).not.toBe(code);
                expect(message.trim().length).toBeGreaterThan(0);
            }
        }
    });
});
