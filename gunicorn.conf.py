"""Gunicorn settings for the Render web service."""

import os

bind = f"0.0.0.0:{os.environ.get('PORT', '8000')}"
# Free plan: 512 MB RAM. Threads cover waiting on Neon and Cloudinary.
workers = int(os.environ.get("WEB_CONCURRENCY", "2"))
threads = int(os.environ.get("GUNICORN_THREADS", "4"))
# Admin uploads run ffprobe + ffmpeg and send the clip to Cloudinary.
timeout = 60
accesslog = "-"
errorlog = "-"
forwarded_allow_ips = "*"
