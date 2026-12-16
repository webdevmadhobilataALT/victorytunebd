<div align="center">

# 🇧🇩 Victory Tune BD — বিজয়ের সুরমালা

**A music quiz celebrating Bangladesh's Victory Day.**
Listen to a 10-second instrumental clip of a patriotic song and pick its name from four choices.

[**▶ Play now**](https://victorytunebd.netlify.app)

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Django](https://img.shields.io/badge/Django-5.2-0c4b33?logo=django&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169e1?logo=postgresql&logoColor=white)

</div>

---

## About

Every year on **16 December**, Bangladesh celebrates its victory in the 1971 Liberation War. The songs of that era, played on Swadhin Bangla Betar Kendra and sung ever since, are part of the national memory.

**Victory Tune BD** turns those songs into a short listening game. Each round plays an instrumental clip, and you have ten seconds to name the song. The whole interface is in Bangla.

## Features

- **20 questions per game.** Each game draws 20 different songs at random, and every question offers four choices.
- **10-second timer.** The clip and the countdown stop together. Running out of time counts as a wrong answer.
- **Fresh every time.** The server shuffles the questions and the answer order for each new game.
- **Results card.** The final score is shown with an animation and can be saved as an image to share.
- **History notes.** The About page has short facts about 1971 and Victory Day.
- **Admin panel.** Songs and clips are managed in a Bangla Django admin. Each upload is checked with FFmpeg: it must be a real MP3 or PCM WAV of exactly 10 seconds.
- **Accessible.** The game works with the keyboard, labels controls for screen readers, and respects reduced-motion settings.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion |
| Backend | Django 5.2, Gunicorn, WhiteNoise, django-cors-headers |
| Database | PostgreSQL on Neon (SQLite for local development) |
| Media storage | Cloudinary (local disk for development) |
| Audio validation | FFmpeg / ffprobe |
| Hosting | Netlify (frontend), Render with Docker (backend) |

## Architecture

```
 Browser
    │
    ├──► Netlify ─────────── React app (static build)
    │
    ├──► Render ──────────── Django: quiz API + admin
    │       │
    │       ├──► Neon ────── PostgreSQL: songs, admin users
    │       └──► Cloudinary  stores uploaded clips
    │
    └──► Cloudinary CDN ──── plays the audio clips
```

The React app asks the API for a new game. The API answers with 20 questions, each holding the clip's Cloudinary URL and four title choices. The browser streams each clip directly from Cloudinary, and the score is counted in the browser.

## Project structure

```
victory-tone-bd/
├── src/                      React frontend
│   ├── App.tsx               Pages, quiz gameplay and results
│   ├── game.ts               Quiz API client, validation and scoring
│   └── timedClip.ts          10-second audio playback with deadline
├── backend/                  Django project (settings, URLs, WSGI)
├── victory_music/            Django app
│   ├── models.py             Song model
│   ├── views.py              Quiz API
│   ├── admin.py              Bangla admin with upload checks
│   ├── audio.py              FFmpeg clip validation
│   ├── storage.py            Cloudinary storage backend
│   └── management/commands/
│       └── upload_clips.py   One-time copy of local clips to Cloudinary
├── Dockerfile                Backend image for Render (includes FFmpeg)
├── render.yaml               Render Blueprint
├── netlify.toml              Netlify build settings
├── .env.example              All environment variables, without values
└── DEPLOY.md                 Step-by-step production deployment guide
```

## Getting started

**Requirements:** Python 3.12+, Node.js 22, pnpm 10, and FFmpeg (`ffmpeg` and `ffprobe` on your `PATH`).

### 1. Backend

```bash
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate          # creates the 30 song records
python manage.py createsuperuser
python manage.py runserver        # http://127.0.0.1:8000
```

Without `DATABASE_URL` and `CLOUDINARY_URL`, the backend uses `db.sqlite3` and stores clips in `media/`. No cloud accounts are needed for local development.

### 2. Frontend

```bash
pnpm install
pnpm dev
```

The Vite dev server forwards `/api` and `/media` to Django at `http://127.0.0.1:8000`, so no extra configuration is needed.

### 3. Add songs

1. Open http://127.0.0.1:8000/admin/ and go to **বিজয়ের সুরমালা → গানের তালিকা**.
2. Upload a 10-second MP3 or WAV instrumental clip (up to 12 MB) for a song.
3. Tick **সক্রিয়** (active) and save.

The quiz starts once at least 20 songs are active.

## API

### `GET /api/victory-music/quiz/`

Returns a new random game.

```json
{
  "available": 29,
  "questions": [
    {
      "songId": 19,
      "audioUrl": "https://res.cloudinary.com/.../victory-clips/839114985ff8.wav",
      "duration": 10,
      "correctId": 19,
      "choices": [
        { "id": 4,  "title": "মোরা একটি ফুলকে বাঁচাবো বলে যুদ্ধ করি" },
        { "id": 19, "title": "আমার পরিচয়" },
        { "id": 7,  "title": "কারার ঐ লৌহকপাট" },
        { "id": 1,  "title": "আমার সোনার বাংলা" }
      ]
    }
  ]
}
```

- `available` is the number of active songs with a valid clip.
- If fewer than 20 are available, `questions` is an empty list.
- Scoring happens in the browser, so this endpoint is not meant for tamper-proof competitive scoring.

## Environment variables

Set these in the hosting dashboards, never in code. The full list is in [`.env.example`](.env.example).

| Variable | Where | Purpose |
|---|---|---|
| `DJANGO_SECRET_KEY` | Render | Django secret key (Render generates it) |
| `DJANGO_DEBUG` | Render | `0` in production |
| `DATABASE_URL` | Render | Neon PostgreSQL connection string |
| `CLOUDINARY_URL` | Render | Cloudinary credentials for clip storage |
| `CORS_ALLOWED_ORIGINS` | Render | Frontend URL allowed to call the API |
| `VITE_API_BASE_URL` | Netlify | Backend URL used by the React build |

## Deployment

The production setup uses **Netlify**, **Render**, **Neon** and **Cloudinary**, all on free plans. See **[DEPLOY.md](DEPLOY.md)** for the full step-by-step guide, including moving existing data into production.

## Tests

```bash
python manage.py test victory_music   # backend
npx tsc --noEmit                      # frontend type check
```

## Content note

The audio clips are short instrumental excerpts of well-known patriotic songs, used for a non-commercial Victory Day quiz. All rights to the original songs belong to their respective composers, lyricists, performers and rights holders.

---

<div align="center">

Copyright © 2026 • Built By: **Dev Soma Jahan Madhobilata**

</div>
