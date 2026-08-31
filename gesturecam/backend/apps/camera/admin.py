"""
Admin registrations for Camera app models.
"""
from django.contrib import admin
from .models import CapturedPhoto, RecordedVideo, EditedMedia


@admin.register(CapturedPhoto)
class CapturedPhotoAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "captured_at",
        "capture_mode",
        "filter_applied",
        "gesture_trigger",
        "width",
        "height",
    ]
    list_filter = ["capture_mode", "gesture_trigger", "filter_applied"]
    search_fields = ["id"]
    readonly_fields = ["id", "captured_at"]
    ordering = ["-captured_at"]


@admin.register(RecordedVideo)
class RecordedVideoAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "recorded_at",
        "capture_mode",
        "duration_seconds",
        "file_size_bytes",
    ]
    list_filter = ["capture_mode", "filter_applied"]
    readonly_fields = ["id", "recorded_at"]
    ordering = ["-recorded_at"]


@admin.register(EditedMedia)
class EditedMediaAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "edit_type",
        "created_at",
        "processing_time_ms",
        "width",
        "height",
    ]
    list_filter = ["edit_type"]
    readonly_fields = ["id", "created_at"]
    ordering = ["-created_at"]
