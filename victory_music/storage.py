"""Django storage for song clips on Cloudinary (used when CLOUDINARY_URL is set).

A clip stored as "victory-clips/<uuid>.wav" becomes the Cloudinary asset with
public_id "victory-clips/<uuid>" (resource type "video", which covers audio)
and is delivered from Cloudinary's CDN as the original .wav/.mp3 file.
"""

import time
from pathlib import PurePosixPath

import cloudinary
import cloudinary.api
import cloudinary.uploader
import cloudinary.utils
from cloudinary.exceptions import NotFound
from django.core.files.base import ContentFile
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible

RESOURCE_TYPE = "video"
# Song.uploaded checks every clip on each quiz request. The free plan allows
# 500 Admin API calls an hour, so confirmed clips are remembered for an hour.
EXISTS_CACHE_SECONDS = 3600


@deconstructible
class CloudinaryClipStorage(Storage):
    def __init__(self):
        self._known = {}

    @staticmethod
    def _split(name):
        path = PurePosixPath(name)
        return str(path.with_suffix("")), path.suffix.lstrip(".").lower()

    def get_available_name(self, name, max_length=None):
        # Clip names are random UUIDs (models.clip_path), and asking Cloudinary
        # first would only cost an API call. Uploads never overwrite (_save).
        return name

    def _save(self, name, content):
        public_id, _ = self._split(name)
        content.seek(0)
        cloudinary.uploader.upload(
            content,
            public_id=public_id,
            asset_folder=str(PurePosixPath(public_id).parent),
            resource_type=RESOURCE_TYPE,
            overwrite=False,
            unique_filename=False,
            use_filename=False,
        )
        self._known[name] = time.monotonic()
        return name

    def _resource(self, name):
        public_id, _ = self._split(name)
        return cloudinary.api.resource(public_id, resource_type=RESOURCE_TYPE)

    def exists(self, name):
        checked = self._known.get(name)
        if checked is not None and time.monotonic() - checked < EXISTS_CACHE_SECONDS:
            return True
        try:
            self._resource(name)
        except NotFound:
            self._known.pop(name, None)
            return False
        self._known[name] = time.monotonic()
        return True

    def url(self, name):
        public_id, extension = self._split(name)
        url, _ = cloudinary.utils.cloudinary_url(
            public_id, resource_type=RESOURCE_TYPE, format=extension, secure=True
        )
        return url

    def size(self, name):
        return self._resource(name)["bytes"]

    def delete(self, name):
        public_id, _ = self._split(name)
        cloudinary.uploader.destroy(public_id, resource_type=RESOURCE_TYPE, invalidate=True)
        self._known.pop(name, None)

    def _open(self, name, mode="rb"):
        import urllib3

        response = urllib3.request("GET", self.url(name))
        if response.status != 200:
            raise FileNotFoundError(name)
        return ContentFile(response.data, name=name)
