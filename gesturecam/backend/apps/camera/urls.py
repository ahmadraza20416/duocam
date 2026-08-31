"""
URL configuration for Camera app.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"captures", views.CapturedPhotoViewSet, basename="captures")
router.register(r"videos", views.RecordedVideoViewSet, basename="videos")
router.register(r"edits", views.EditedMediaViewSet, basename="edits")

urlpatterns = [
    path("", include(router.urls)),
    path("ai/edit/", views.AIEditView.as_view(), name="ai-edit"),
    path("export/", views.ExportView.as_view(), name="export"),
    path("export/batch/", views.BatchExportView.as_view(), name="batch-export"),
    path("share/", views.ShareView.as_view(), name="share"),
    path("models/status/", views.ModelStatusView.as_view(), name="model-status"),
    path(
        "presets/color-grading/",
        views.ColorGradingPresetsView.as_view(),
        name="color-grading-presets",
    ),
]
