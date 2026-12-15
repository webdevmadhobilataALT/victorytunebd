import io
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path
from unittest import skipUnless

from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from .admin import SongForm
from .audio import validate_clip
from .models import Song


def wav_data(seconds):
    buffer = io.BytesIO()
    rate = 44100
    with wave.open(buffer, "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        wav.writeframes(bytes(2 * rate * seconds))
    return buffer.getvalue()


@override_settings(ROOT_URLCONF="victory_music.urls")
class SongTests(TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        config = override_settings(MEDIA_ROOT=root.name, MEDIA_URL="/media/")
        config.enable()
        self.addCleanup(config.disable)

    def test_seeded_catalog_is_pending_and_not_playable(self):
        self.assertEqual(Song.objects.count(), 30)
        self.assertTrue(Song.objects.filter(title="ওরা ১১ জন").exists())
        self.assertFalse(
            any(song.uploaded or song.active for song in Song.objects.all())
        )
        self.assertEqual(
            self.client.get("/quiz/").json(), {"available": 0, "questions": []}
        )
        form = SongForm(
            data={"title": "আমার সোনার বাংলা", "active": True},
            instance=Song.objects.first(),
        )
        self.assertIn("audio", form.errors)

    @skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg required")
    def test_validation_and_uploaded_catalog(self):
        valid = wav_data(10)
        self.assertEqual(validate_clip(SimpleUploadedFile("clip.wav", valid)), 10)
        for invalid in (
            SimpleUploadedFile("clip.wav", wav_data(9)),
            SimpleUploadedFile("clip.wav", wav_data(11)),
            SimpleUploadedFile("clip.mp3", valid),
            SimpleUploadedFile("clip.wav", b"not audio"),
        ):
            with self.assertRaises(ValidationError):
                validate_clip(invalid)
        with tempfile.TemporaryDirectory() as directory:
            mp3 = Path(directory) / "clip.mp3"
            subprocess.run(
                ["ffmpeg", "-v", "error", "-f", "wav", "-i", "pipe:0", str(mp3)],
                input=valid,
                check=True,
            )
            self.assertEqual(
                validate_clip(SimpleUploadedFile("clip.mp3", mp3.read_bytes())), 10
            )

        tracks = list(Song.objects.all()[:22])
        for index, song in enumerate(tracks):
            form = SongForm(
                data={"title": song.title, "artist": "পরীক্ষা", "active": index < 21},
                files={"audio": SimpleUploadedFile("clip.wav", valid)},
                instance=song,
            )
            self.assertTrue(form.is_valid(), form.errors)
            form.save()
        missing = tracks[0]
        missing.audio.storage.delete(missing.audio.name)
        eligible = {song.pk: song for song in tracks[1:21]}
        response = self.client.get("/quiz/").json()
        self.assertEqual(response["available"], 20)
        self.assertEqual(
            {item["songId"] for item in response["questions"]}, set(eligible)
        )
        self.assertEqual(len(response["questions"]), 20)
        for question in response["questions"]:
            correct = eligible[question["correctId"]]
            self.assertEqual(question["songId"], correct.pk)
            self.assertTrue(question["audioUrl"].endswith(correct.audio.url))
            self.assertEqual(question["duration"], 10)
            self.assertEqual(len({choice["id"] for choice in question["choices"]}), 4)
            self.assertIn(
                {"id": correct.pk, "title": correct.title}, question["choices"]
            )
            self.assertTrue(
                all(
                    choice["title"] == eligible[choice["id"]].title
                    for choice in question["choices"]
                )
            )
        Song.objects.filter(pk=tracks[1].pk).update(active=False)
        self.assertEqual(
            self.client.get("/quiz/").json(), {"available": 19, "questions": []}
        )
