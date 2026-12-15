from random import sample

from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from .audio import CLIP_SECONDS
from .models import Song

QUESTION_COUNT = 20


@never_cache
@require_GET
def quiz(request):
    songs = [
        song
        for song in Song.objects.filter(active=True, duration=CLIP_SECONDS).exclude(
            audio=""
        )
        if song.uploaded
    ]
    if len(songs) < QUESTION_COUNT:
        return JsonResponse({"available": len(songs), "questions": []})

    questions = []
    for answer in sample(songs, QUESTION_COUNT):
        options = sample(
            [answer, *sample([song for song in songs if song.pk != answer.pk], 3)], 4
        )
        questions.append(
            {
                "songId": answer.pk,
                "audioUrl": request.build_absolute_uri(answer.audio.url),
                "duration": CLIP_SECONDS,
                "correctId": answer.pk,
                "choices": [{"id": song.pk, "title": song.title} for song in options],
            }
        )
    return JsonResponse({"available": len(songs), "questions": questions})
