"""Copy the existing clips in media/ to the configured storage (Cloudinary).

Run once from your computer, with CLOUDINARY_URL set, after moving the
database to Neon. Files keep their names, so Song.audio keeps pointing at them.
"""

from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError

from victory_music.models import Song


class Command(BaseCommand):
    help = "Upload the song clips from MEDIA_ROOT to the default storage (Cloudinary)."

    def handle(self, *args, **options):
        if not settings.USE_CLOUDINARY:
            raise CommandError("CLOUDINARY_URL is not set: the clips would only be copied onto themselves.")
        uploaded = skipped = 0
        missing = []
        for song in Song.objects.exclude(audio="").order_by("pk"):
            name = song.audio.name
            if default_storage.exists(name):
                skipped += 1
                continue
            local = Path(settings.MEDIA_ROOT) / name
            if not local.is_file():
                missing.append(f"{song.pk}: {name}")
                continue
            with local.open("rb") as handle:
                saved = default_storage.save(name, File(handle, name=local.name))
            if saved != name:
                raise CommandError(f"Song {song.pk}: storage saved {saved!r} instead of {name!r}.")
            uploaded += 1
        self.stdout.write(f"Uploaded {uploaded}, already in storage {skipped}.")
        if missing:
            raise CommandError("Local file not found for songs:\n" + "\n".join(missing))
