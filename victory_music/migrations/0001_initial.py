from django.db import migrations, models

import victory_music.models


class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [
        migrations.CreateModel(
            name="Song",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "title",
                    models.CharField(
                        max_length=180, unique=True, verbose_name="গানের নাম"
                    ),
                ),
                (
                    "artist",
                    models.CharField(
                        blank=True, max_length=180, verbose_name="শিল্পীর নাম"
                    ),
                ),
                (
                    "audio",
                    models.FileField(
                        blank=True,
                        upload_to=victory_music.models.clip_path,
                        verbose_name="১০ সেকেন্ডের যন্ত্রসংগীত",
                    ),
                ),
                (
                    "source",
                    models.TextField(blank=True, verbose_name="মূল রেকর্ডিং বা উৎস"),
                ),
                (
                    "duration",
                    models.PositiveSmallIntegerField(
                        blank=True,
                        editable=False,
                        null=True,
                        verbose_name="দৈর্ঘ্য (সেকেন্ড)",
                    ),
                ),
                ("active", models.BooleanField(default=False, verbose_name="সক্রিয়")),
            ],
            options={
                "ordering": ["id"],
                "verbose_name": "গান",
                "verbose_name_plural": "গানের তালিকা",
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(active=False)
                        | (
                            ~models.Q(audio="")
                            & models.Q(duration=10, duration__isnull=False)
                        ),
                        name="victory_active_requires_validated_clip",
                    )
                ],
            },
        ),
    ]
