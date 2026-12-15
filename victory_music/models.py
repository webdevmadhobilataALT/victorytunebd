from pathlib import Path
from uuid import uuid4

from django.core.exceptions import ValidationError
from django.db import models

from .audio import CLIP_SECONDS, validate_clip


def clip_path(instance, filename):
    return f"victory-clips/{uuid4().hex}{Path(filename).suffix.lower()}"


class Song(models.Model):
    title = models.CharField("গানের নাম", max_length=180, unique=True)
    artist = models.CharField("শিল্পীর নাম", max_length=180, blank=True)
    audio = models.FileField(
        "১০ সেকেন্ডের যন্ত্রসংগীত", upload_to=clip_path, blank=True
    )
    source = models.TextField("মূল রেকর্ডিং বা উৎস", blank=True)
    duration = models.PositiveSmallIntegerField(
        "দৈর্ঘ্য (সেকেন্ড)", null=True, blank=True, editable=False
    )
    active = models.BooleanField("সক্রিয়", default=False)

    class Meta:
        ordering = ["id"]
        verbose_name = "গান"
        verbose_name_plural = "গানের তালিকা"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(active=False)
                | (
                    ~models.Q(audio="")
                    & models.Q(duration=CLIP_SECONDS, duration__isnull=False)
                ),
                name="victory_active_requires_validated_clip",
            )
        ]

    def __str__(self):
        return self.title

    @property
    def uploaded(self):
        return bool(
            self.audio
            and self.duration == CLIP_SECONDS
            and self.audio.storage.exists(self.audio.name)
        )

    def save(self, *args, **kwargs):
        # Don't trust a duration supplied by an API or a management command.
        fields = kwargs.get("update_fields")
        if fields is None or {"audio", "duration", "active"} & set(fields):
            previous = (
                type(self)
                .objects.filter(pk=self.pk)
                .values("audio", "duration")
                .first()
                if self.pk
                else None
            )
            if (
                fields is not None
                and "audio" not in fields
                and previous
                and (
                    self.audio.name != previous["audio"]
                    or (self.audio and not self.audio._committed)
                )
            ):
                raise ValidationError({"audio": "অডিও পরিবর্তনটি আগে সংরক্ষণ করো।"})
            if not self.audio:
                self.duration = None
                if self.active:
                    raise ValidationError({"audio": "সক্রিয় করার আগে অডিও আপলোড করো।"})
            elif (
                not self.audio._committed
                or not previous
                or previous["audio"] != self.audio.name
                or previous["duration"] != CLIP_SECONDS
            ):
                self.duration = validate_clip(self.audio)
            else:
                self.duration = previous["duration"]
                if self.active and not self.audio.storage.exists(self.audio.name):
                    raise ValidationError(
                        {"audio": "অডিও ফাইলটি পাওয়া যায়নি। আবার আপলোড করো।"}
                    )
            if fields is not None and "audio" in fields:
                kwargs["update_fields"] = set(fields) | {"duration"}
        super().save(*args, **kwargs)
