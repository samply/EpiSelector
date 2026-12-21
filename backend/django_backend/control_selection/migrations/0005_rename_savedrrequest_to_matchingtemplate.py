"""Schema-only cutover from ``SavedRRequest`` to the English ``MatchingTemplate`` contract.

There is **no legacy-data migration**: the migration aborts without changing the database
when any legacy row exists (including shared anonymous-owned rows), and is a pure schema
transformation otherwise (model/field renames, removal of the persisted distance metric,
addition of the split ``caliper``/``matching_tolerances`` and ``matching_variables`` fields).
"""

from django.db import migrations, models


def abort_on_legacy_rows(apps, schema_editor):
    """Preflight guard: abort (rollback, unchanged DB) if any legacy row exists.

    Runs inside the migration's transaction, so raising leaves the database exactly
    as it was. The check counts all rows of the legacy table — a shared anonymous
    account's rows are rows like any other and stop the cutover the same way.
    """
    SavedRRequest = apps.get_model('control_selection', 'SavedRRequest')
    if SavedRRequest.objects.exists():
        raise RuntimeError(
            'Preflight failed: the legacy SavedRRequest table is not empty. '
            'No data was changed; the cutover requires operator disposition of the '
            'existing rows (no deletion, conversion or migration is performed '
            'automatically).'
        )


class Migration(migrations.Migration):

    dependencies = [
        ('control_selection', '0004_savedrrequest_mscoremethod'),
    ]

    operations = [
        migrations.RunPython(abort_on_legacy_rows, reverse_code=migrations.RunPython.noop),
        migrations.RenameModel(old_name='SavedRRequest', new_name='MatchingTemplate'),
        migrations.RenameField(
            model_name='matchingtemplate', old_name='groupindicator', new_name='group_indicator'
        ),
        migrations.RenameField(
            model_name='matchingtemplate', old_name='controllvariables', new_name='covariates'
        ),
        migrations.RenameField(
            model_name='matchingtemplate', old_name='mmethod', new_name='matching_method'
        ),
        migrations.RenameField(
            model_name='matchingtemplate', old_name='mscoremethod', new_name='score_method'
        ),
        migrations.RenameField(
            model_name='matchingtemplate', old_name='mreplace', new_name='replace'
        ),
        migrations.RenameField(model_name='matchingtemplate', old_name='mratio', new_name='ratio'),
        migrations.RenameField(
            model_name='matchingtemplate', old_name='mcaliper', new_name='matching_tolerances'
        ),
        migrations.RenameField(
            model_name='matchingtemplate', old_name='dataset_json', new_name='result_dataset_json'
        ),
        # The derived distance metric (old mdistance, e.g. 'exact'/'nearest'/'glm') is no
        # longer persisted; the R adapter derives it from the domain fields.
        migrations.RemoveField(model_name='matchingtemplate', name='mdistance'),
        # Old per-variable tolerance list; superseded by the matching_tolerances JSON object.
        migrations.RemoveField(model_name='matchingtemplate', name='mcalipervariables'),
        migrations.AddField(
            model_name='matchingtemplate',
            name='matching_variables',
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='matchingtemplate',
            name='algorithm',
            field=models.CharField(
                blank=True,
                choices=[('nearest', 'nearest'), ('optimal', 'optimal')],
                max_length=16,
                null=True,
            ),
        ),
        migrations.AddField(
            model_name='matchingtemplate',
            name='caliper',
            field=models.FloatField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name='matchingtemplate',
            name='group_indicator',
            field=models.CharField(blank=True, max_length=255, null=True),
        ),
        migrations.AlterField(
            model_name='matchingtemplate',
            name='matching_method',
            field=models.CharField(
                blank=True,
                choices=[
                    ('propensity_score', 'propensity_score'),
                    ('variable_matching', 'variable_matching'),
                ],
                max_length=32,
                null=True,
            ),
        ),
        migrations.AlterField(
            model_name='matchingtemplate',
            name='score_method',
            field=models.CharField(
                blank=True,
                choices=[
                    ('logistic_regression', 'logistic_regression'),
                    ('machine_learning', 'machine_learning'),
                ],
                max_length=32,
                null=True,
            ),
        ),
    ]
