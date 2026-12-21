from django.db import models
from django.contrib.auth.models import User


class MatchingTemplate(models.Model):
    """A saved matching configuration (method, parameters and result dataset).

    Enum fields persist the stable wire codes only (see the internationalization
    spec's naming boundary); display-language labels and a derived distance metric
    are never stored. Missing values are stored as SQL NULL and serialized as JSON
    null.
    """

    MATCHING_METHOD_CODES = (
        ('propensity_score', 'propensity_score'),
        ('variable_matching', 'variable_matching'),
    )
    SCORE_METHOD_CODES = (
        ('logistic_regression', 'logistic_regression'),
        ('machine_learning', 'machine_learning'),
    )
    ALGORITHM_CODES = (
        ('nearest', 'nearest'),
        ('optimal', 'optimal'),
    )

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    group_indicator = models.CharField(max_length=255, null=True, blank=True)
    covariates = models.JSONField(null=True, blank=True)  # list of strings (propensity score)
    matching_variables = models.JSONField(null=True, blank=True)  # list of strings (variable matching)
    matching_method = models.CharField(
        max_length=32, choices=MATCHING_METHOD_CODES, null=True, blank=True
    )
    score_method = models.CharField(
        max_length=32, choices=SCORE_METHOD_CODES, null=True, blank=True
    )
    algorithm = models.CharField(
        max_length=16, choices=ALGORITHM_CODES, null=True, blank=True
    )  # propensity score only; variable matching never stores algorithm=exact
    replace = models.BooleanField(null=True, blank=True)
    ratio = models.IntegerField(null=True, blank=True)
    caliper = models.FloatField(null=True, blank=True)  # propensity-score scalar caliper
    matching_tolerances = models.JSONField(null=True, blank=True)  # {unique column name: numeric tolerance}

    result_dataset_json = models.TextField()  # full result dataset as JSON

    def __str__(self):
        return f"{self.user.username} - {self.created_at}"
