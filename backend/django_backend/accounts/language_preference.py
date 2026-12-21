"""Storage seam for the optional account language preference (``de``/``en``, unset by default).

The storage functions raise :class:`PreferenceStorageUnavailable`, which the views translate
into the stable codes ``language.preference_read_failed``/``language.preference_write_failed``
(non-blocking for the frontend).

TODO(contract): replace this seam with real storage in the coordinated contract change — one
profile row per user with a nullable ``language_preference`` character field holding ``'de'`` or
``'en'`` plus a schema-only migration; a missing row or ``None`` means unset. Writes store only
explicit choices.
"""

SUPPORTED_LANGUAGES = ('de', 'en')


class PreferenceStorageUnavailable(Exception):
    """The account language-preference schema is not integrated yet."""


def get_preference(user):
    """Return ``'de'``/``'en'`` for an explicit preference, or ``None`` when unset."""
    raise PreferenceStorageUnavailable('Account language-preference storage is not available yet.')


def set_preference(user, code):
    """Persist an explicit ``'de'``/``'en'`` language preference for the account."""
    raise PreferenceStorageUnavailable('Account language-preference storage is not available yet.')
