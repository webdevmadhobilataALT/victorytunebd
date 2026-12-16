# Django backend for Render (frontend is deployed separately on Netlify).
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# FFmpeg/ffprobe validate admin clip uploads (victory_music/audio.py).
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY manage.py gunicorn.conf.py ./
COPY backend ./backend
COPY victory_music ./victory_music

RUN DJANGO_SECRET_KEY=collectstatic-only python manage.py collectstatic --noinput

RUN useradd --create-home app
USER app

# Render's free plan has no pre-deploy step, so migrations run at start.
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn backend.wsgi:application"]
