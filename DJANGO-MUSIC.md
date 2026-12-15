# Victory Tune BD: Django music catalog

This repository contains the React frontend, a runnable Django project (`backend/` + `manage.py`), and the Django app `victory_music` that serves the song clips and the quiz API.

## Run locally

Requirements: Python 3.12+, Node 22 + pnpm, and `ffmpeg`/`ffprobe` on `PATH` (used to validate uploaded clips).

```bash
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate          # creates db.sqlite3 and the 30 song records
python manage.py createsuperuser  # login for the admin panel
python manage.py runserver        # http://127.0.0.1:8000
```

In a second terminal: `pnpm install` then `pnpm dev`. The Vite dev server proxies `/api` and `/media` to Django at `http://127.0.0.1:8000` (override with the `DJANGO_URL` env var), so the frontend needs no extra config.

- Admin: http://127.0.0.1:8000/admin/ (upload clips and activate songs here)
- Quiz API: http://127.0.0.1:8000/api/victory-music/quiz/
- Uploaded clips are stored in `media/victory-clips/` and served by Django only while `DEBUG` is on.

Production settings come from env vars: `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS=example.com`. With debug off, serve `media/` from your web server and run `python manage.py collectstatic` for the admin's static files.

## Adding the app to a different Django project

1. Place `victory_music` next to your Django project's other apps. Use Django 5.2 or newer and install `ffmpeg` and `ffprobe` on the Django host.
2. Add `"victory_music.apps.VictoryMusicConfig"` to `INSTALLED_APPS`.
3. In the host URL configuration, import `include` and add `path("api/victory-music/", include("victory_music.urls"))`. Keep your existing admin URL and permissions.
4. Run `python manage.py migrate`. This creates 30 inactive records with the exact supplied Bengali titles, and no audio or guessed credits.
5. Use Django Admin → **বিজয়ের সুরমালা → গানের তালিকা**. Enter the artist and optional source, upload an exact 10-second MP3 or PCM WAV (up to 12 MB), and mark the song active when it is ready. Review that the clip is the intended instrumental and that you have the right to use it. Validation checks decoded audio format and sample length; it cannot identify the song or confirm permission.
6. Serve the API and uploaded media through the same public HTTPS origin as React, with media hosted separately from executable application files. For a different API origin, configure allowed frontend origins on Django/the reverse proxy and build React with `VITE_QUIZ_URL` set to the full quiz endpoint URL. Ensure the media URLs returned by Django are reachable by the browser.

The quiz endpoint returns no questions until at least 20 active, validated clips exist in storage. It then returns 20 distinct randomly chosen songs, each paired with its own clip and four eligible titles. Scoring remains client-side as before; this endpoint is not intended for tamper-resistant competitive scoring. Do not bypass upload checks by bulk-writing audio fields.

Backend tests: `python manage.py test victory_music`. Tests generate temporary silent fixtures solely to check decoding and duration; no fixture audio is shipped or played by the app.
