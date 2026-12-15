import json
import subprocess
from tempfile import NamedTemporaryFile
from pathlib import Path

from django.core.exceptions import ValidationError

CLIP_SECONDS = 10
SAMPLE_RATE = 48000
MAX_UPLOAD = 12 * 1024 * 1024


def validate_clip(upload):
    extension = Path(upload.name).suffix.lower().lstrip(".")
    if extension not in {"mp3", "wav"}:
        raise ValidationError("শুধু MP3 ও WAV ফাইল গ্রহণযোগ্য।")
    if not 0 < upload.size <= MAX_UPLOAD:
        raise ValidationError(
            "অডিও ফাইল খালি হতে পারবে না এবং সর্বোচ্চ ১২ মেগাবাইট হতে পারবে।"
        )
    try:
        upload.seek(0)
        # delete_on_close=False + close() lets ffprobe/ffmpeg reopen the file
        # on Windows; it is still deleted when the with-block exits.
        with NamedTemporaryFile(
            suffix=f".{extension}", delete_on_close=False
        ) as source:
            source.write(upload.read(MAX_UPLOAD + 1))
            source.close()
            probe = subprocess.run(
                [
                    "ffprobe",
                    "-v",
                    "error",
                    "-protocol_whitelist",
                    "file",
                    "-f",
                    extension,
                    "-show_entries",
                    "stream=codec_name,codec_type",
                    "-of",
                    "json",
                    source.name,
                ],
                stdin=subprocess.DEVNULL,
                capture_output=True,
                timeout=6,
                check=True,
            )
            streams = [
                stream
                for stream in json.loads(probe.stdout)["streams"]
                if stream["codec_type"] == "audio"
            ]
            codec = streams[0]["codec_name"] if len(streams) == 1 else ""
            if not (codec == "mp3" if extension == "mp3" else codec.startswith("pcm_")):
                raise ValidationError("একটি MP3 বা PCM WAV অডিও ট্র্যাক আপলোড করো।")
            result = subprocess.run(
                [
                    "ffmpeg",
                    "-hide_banner",
                    "-nostdin",
                    "-v",
                    "error",
                    "-xerror",
                    "-protocol_whitelist",
                    "file",
                    "-f",
                    extension,
                    "-i",
                    source.name,
                    "-map",
                    "0:a:0",
                    "-t",
                    "10.25",
                    "-ac",
                    "1",
                    "-ar",
                    str(SAMPLE_RATE),
                    "-c:a",
                    "pcm_s16le",
                    "-f",
                    "s16le",
                    "pipe:1",
                ],
                stdin=subprocess.DEVNULL,
                capture_output=True,
                timeout=12,
                check=True,
            )
    except FileNotFoundError as exc:
        raise ValidationError("সার্ভারে FFmpeg নেই। অডিও যাচাই করা যায়নি।") from exc
    except (OSError, KeyError, ValueError, subprocess.SubprocessError) as exc:
        raise ValidationError("ফাইলটি বৈধ বা পাঠযোগ্য MP3/WAV নয়।") from exc
    finally:
        upload.seek(0)
    if len(result.stdout) != CLIP_SECONDS * SAMPLE_RATE * 2:
        raise ValidationError("অডিও ক্লিপের দৈর্ঘ্য ঠিক ১০ সেকেন্ড হতে হবে।")
    return CLIP_SECONDS
