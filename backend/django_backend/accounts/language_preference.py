"""Storage for the optional account language preference (``de``/``en``, unset by default).

Backed by the ``accounts.Profile`` row created with the coordinated contract schema
(one row per user, nullable ``language_preference``; a missing row or ``None`` means
unset; writes store only explicit choices). The functions raise on storage failures,
which the views translate into the stable codes
``language.preference_read_failed``/``language.preference_write_failed``
(non-blocking for the frontend).
"""

from .models import Profile

SUPPORTED_LANGUAGES = ('de', 'en')


def get_preference(user):
    """Return ``'de'``/``'en'`` for an explicit preference, or ``None`` when unset."""
    preference = getattr(user, 'profile', None)
    return preference.language_preference if preference is not None else None


def set_preference(user, code):
    """Persist an explicit ``'de'``/``'en'`` language preference for the account."""
    if code not in SUPPORTED_LANGUAGES:
        raise ValueError(f'Unsupported language preference: {code!r}')
    Profile.objects.update_or_create(user=user, defaults={'language_preference': code})
