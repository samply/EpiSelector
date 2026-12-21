// Stable backend codes to user-facing text; unknown codes get the localized generic fallback, never raw codes or diagnostics.

const ERROR_KEYS = {
    'auth.registration_failed': 'auth.registration_failed',
    'auth.invalid_credentials': 'auth.invalid_credentials',
    'auth.not_authenticated': 'auth.not_authenticated',
    'auth.access_denied': 'auth.access_denied',
    'matching_template.invalid': 'matching_template.invalid',
    'matching_template.not_found': 'matching_template.not_found',
    'matching_template.save_failed': 'matching_template.save_failed',
    'matching.invalid_input': 'matching.invalid_input',
    'matching.failed': 'matching.failed',
    'upstream.unavailable': 'upstream.unavailable',
    'internal.error': 'internal.error',
    'language.unsupported': 'language.unsupported',
    'language.preference_read_failed': 'language.preference_read_failed',
    'language.preference_write_failed': 'language.preference_write_failed',
};

export function backendErrorMessage(payload, t) {
    const code = payload && typeof payload === 'object' ? payload.code : null;
    const key = code && ERROR_KEYS[code];
    return t(`errors:${key ?? 'generic'}`);
}

export function genericBackendError(t) {
    return t('errors:generic');
}
