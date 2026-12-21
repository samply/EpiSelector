// Mapping from stable backend error codes to user-facing text.
//
// The backend answers errors with `{"code": "area.reason", "params": {...}}`; raw
// codes/params/diagnostics are never shown. Known codes map to their message;
// unknown codes fall back to the same generic text (the backend also localizes
// unknown codes to generic text and logs them operator-side).
const MESSAGES = {
    'auth.registration_failed': 'Registrierung fehlgeschlagen. Bitte prüfen Sie Ihre Angaben.',
    'auth.invalid_credentials': 'Ungültige Anmeldedaten.',
    'auth.not_authenticated': 'Bitte melden Sie sich an, um fortzufahren.',
    'auth.access_denied': 'Sie haben keinen Zugriff auf diese Ressource.',
    'matching_template.invalid': 'Die Maske konnte nicht gespeichert werden: ungültige Daten.',
    'matching_template.not_found': 'Die gespeicherte Maske wurde nicht gefunden.',
    'matching_template.save_failed': 'Fehler beim Speichern der Maske.',
    'matching.invalid_input': 'Ungültige Matching-Parameter. Bitte prüfen Sie Ihre Angaben.',
    'matching.failed': 'Die Matching-Berechnung ist fehlgeschlagen.',
    'upstream.unavailable': 'Der Analyse-Server ist derzeit nicht erreichbar. Bitte versuchen Sie es später erneut.',
    'internal.error': 'Ein interner Fehler ist aufgetreten. Bitte versuchen Sie es erneut.',
    'language.unsupported': 'Diese Sprache wird nicht unterstützt.',
    'language.preference_read_failed': 'Die Spracheinstellung konnte nicht gelesen werden.',
    'language.preference_write_failed': 'Die Spracheinstellung konnte nicht gespeichert werden.',
};

const GENERIC_ERROR = 'Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.';

export function backendErrorMessage(payload) {
    const code = payload && typeof payload === 'object' ? payload.code : null;
    return (code && MESSAGES[code]) || GENERIC_ERROR;
}

export const GENERIC_BACKEND_ERROR = GENERIC_ERROR;
