from django import forms
from django.contrib import admin
from django.core.files.uploadedfile import UploadedFile

from .audio import validate_clip
from .models import Song


class SongForm(forms.ModelForm):
    class Meta:
        model = Song
        fields = "__all__"

    def clean_audio(self):
        audio = self.cleaned_data.get("audio")
        if isinstance(audio, UploadedFile):
            validate_clip(audio)
        return audio

    def clean(self):
        cleaned = super().clean()
        if cleaned.get("active") and "audio" in cleaned:
            audio = cleaned["audio"]
            if not audio or (
                not isinstance(audio, UploadedFile)
                and not audio.storage.exists(audio.name)
            ):
                self.add_error("audio", "সক্রিয় করার আগে অডিও আপলোড করো।")
        return cleaned


@admin.register(Song)
class SongAdmin(admin.ModelAdmin):
    form = SongForm
    list_display = ("title", "artist", "upload_status", "duration", "active")
    list_filter = ("active", ("duration", admin.EmptyFieldListFilter))
    search_fields = ("title", "artist", "source")
    readonly_fields = ("upload_status", "duration")
    fields = (
        "title",
        "artist",
        "audio",
        "source",
        "duration",
        "upload_status",
        "active",
    )

    @admin.display(description="আপলোডের অবস্থা")
    def upload_status(self, song):
        if song and song.uploaded:
            return "আপলোড হয়েছে"
        return "অডিও আপলোড করা হয়নি"
