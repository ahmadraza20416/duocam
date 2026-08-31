"""
Camera app models for GestureCAM.
Stores captured photos, recorded videos, and edited media metadata.
"""
import uuid
from django.db import models


class CapturedPhoto(models.Model):
    """A photo captured via gesture or manual trigger."""

    CAPTURE_MODE_CHOICES = [
        ("single", "Single"),
        ("burst", "Burst"),
        ("booth", "Photo Booth"),
        ("timelapse", "Time-lapse"),
        ("quick", "Quick Shot"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    image = models.ImageField(upload_to="captures/%Y/%m/%d/")
    thumbnail = models.ImageField(
        upload_to="thumbnails/%Y/%m/%d/", null=True, blank=True
    )
    captured_at = models.DateTimeField(auto_now_add=True)
    filter_applied = models.CharField(max_length=100, blank=True, default="")
    gesture_trigger = models.CharField(max_length=50, default="THUMBS_UP")
    capture_mode = models.CharField(
        max_length=20, choices=CAPTURE_MODE_CHOICES, default="single"
    )
    width = models.IntegerField(default=0)
    height = models.IntegerField(default=0)
    file_size_bytes = models.BigIntegerField(default=0)
    effects_applied = models.JSONField(default=list, blank=True)
    export_format = models.CharField(max_length=10, default="jpeg")
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-captured_at"]
        verbose_name = "Captured Photo"
        verbose_name_plural = "Captured Photos"

    def __str__(self):
        return f"Photo {self.id} ({self.captured_at.strftime('%Y-%m-%d %H:%M')})"


class RecordedVideo(models.Model):
    """A video recorded via gesture control."""

    CAPTURE_MODE_CHOICES = [
        ("normal", "Normal"),
        ("slowmo", "Slow Motion"),
        ("timelapse", "Time-lapse"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    video = models.FileField(upload_to="videos/%Y/%m/%d/")
    thumbnail = models.ImageField(
        upload_to="thumbnails/%Y/%m/%d/", null=True, blank=True
    )
    recorded_at = models.DateTimeField(auto_now_add=True)
    duration_seconds = models.FloatField(default=0.0)
    filter_applied = models.CharField(max_length=100, blank=True, default="")
    capture_mode = models.CharField(
        max_length=20, choices=CAPTURE_MODE_CHOICES, default="normal"
    )
    file_size_bytes = models.BigIntegerField(default=0)
    effects_applied = models.JSONField(default=list, blank=True)
    export_format = models.CharField(max_length=10, default="webm")
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-recorded_at"]
        verbose_name = "Recorded Video"
        verbose_name_plural = "Recorded Videos"

    def __str__(self):
        return f"Video {self.id} ({self.duration_seconds:.1f}s)"


class EditedMedia(models.Model):
    """Tracks AI-edited versions of captured media."""

    EDIT_TYPE_CHOICES = [
        ("auto_enhance", "AI Auto-Enhance"),
        ("bg_remove", "Background Removal"),
        ("bg_replace", "Background Replacement"),
        ("style_transfer", "Style Transfer"),
        ("object_remove", "Object Removal"),
        ("super_resolution", "Super Resolution"),
        ("gender_swap", "Gender Swap"),
        ("beauty", "Beauty Mode"),
        ("color_grade", "Color Grading"),
        ("manual", "Manual Adjustments"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    original_photo = models.ForeignKey(
        CapturedPhoto,
        on_delete=models.CASCADE,
        related_name="edits",
        null=True,
        blank=True,
    )
    original_video = models.ForeignKey(
        RecordedVideo,
        on_delete=models.CASCADE,
        related_name="edits",
        null=True,
        blank=True,
    )
    edited_image = models.ImageField(upload_to="edited/%Y/%m/%d/")
    thumbnail = models.ImageField(
        upload_to="thumbnails/%Y/%m/%d/", null=True, blank=True
    )
    edit_type = models.CharField(max_length=30, choices=EDIT_TYPE_CHOICES)
    edit_params = models.JSONField(
        default=dict,
        blank=True,
        help_text="Parameters used for this edit (e.g., style name, adjustment values)",
    )
    edit_history = models.JSONField(
        default=list,
        blank=True,
        help_text="Full edit history stack for undo/redo",
    )
    layers = models.JSONField(
        default=list,
        blank=True,
        help_text="Layer stack configuration",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    processing_time_ms = models.IntegerField(default=0)
    width = models.IntegerField(default=0)
    height = models.IntegerField(default=0)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Edited Media"
        verbose_name_plural = "Edited Media"

    def __str__(self):
        return f"Edit {self.id} ({self.edit_type})"
