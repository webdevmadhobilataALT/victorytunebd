"""URL configuration for the Victory Tune BD backend."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve
from django.views.generic import RedirectView

urlpatterns = [
    path("", RedirectView.as_view(url="/admin/", permanent=False)),
    path("admin/", admin.site.urls),
    path("api/victory-music/", include("victory_music.urls")),
]

# Serve uploaded song clips from Django in development only.
# In production, let the web server (nginx, etc.) serve MEDIA_ROOT.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif not settings.USE_CLOUDINARY:
    # Single-server deploy without Cloudinary: clips on local disk, served by Django.
    # With Cloudinary the quiz API returns Cloudinary URLs instead.
    urlpatterns += [
        re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT})
    ]
