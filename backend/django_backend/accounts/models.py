from django.conf import settings
from django.db import models


class Profile(models.Model):
    """Per-account profile holding the optional language preference.

    ``language_preference`` is unset (SQL NULL) by default; only explicit ``de``/``en``
    choices are ever stored (the language-switch decision: no automatic seeding values
    persisted server-side).
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile'
    )
    language_preference = models.CharField(
        max_length=2, choices=[('de', 'de'), ('en', 'en')], null=True, blank=True, default=None
    )

    def __str__(self):
        return f"Profile({self.user.username})"
