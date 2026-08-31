"""
DRF Serializers for Camera app models.
"""
from rest_framework import serializers
from .models import CapturedPhoto, RecordedVideo, EditedMedia


class CapturedPhotoSerializer(serializers.ModelSerializer):
    """Serializer for captured photos with thumbnail URL."""

    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = CapturedPhoto
        fields = [
            "id",
            "image",
            "image_url",
            "thumbnail",
            "thumbnail_url",
            "captured_at",
            "filter_applied",
            "gesture_trigger",
            "capture_mode",
            "width",
            "height",
            "file_size_bytes",
            "effects_applied",
            "export_format",
            "metadata",
        ]
        read_only_fields = ["id", "captured_at", "thumbnail", "file_size_bytes"]

    def get_image_url(self, obj) -> str | None:
        request = self.context.get("request")
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None

    def get_thumbnail_url(self, obj) -> str | None:
        request = self.context.get("request")
        if obj.thumbnail and request:
            return request.build_absolute_uri(obj.thumbnail.url)
        return None


class RecordedVideoSerializer(serializers.ModelSerializer):
    """Serializer for recorded videos."""

    video_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = RecordedVideo
        fields = [
            "id",
            "video",
            "video_url",
            "thumbnail",
            "thumbnail_url",
            "recorded_at",
            "duration_seconds",
            "filter_applied",
            "capture_mode",
            "file_size_bytes",
            "effects_applied",
            "export_format",
            "metadata",
        ]
        read_only_fields = [
            "id",
            "recorded_at",
            "thumbnail",
            "duration_seconds",
            "file_size_bytes",
        ]

    def get_video_url(self, obj) -> str | None:
        request = self.context.get("request")
        if obj.video and request:
            return request.build_absolute_uri(obj.video.url)
        return None

    def get_thumbnail_url(self, obj) -> str | None:
        request = self.context.get("request")
        if obj.thumbnail and request:
            return request.build_absolute_uri(obj.thumbnail.url)
        return None


class EditedMediaSerializer(serializers.ModelSerializer):
    """Serializer for AI-edited media."""

    edited_image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = EditedMedia
        fields = [
            "id",
            "original_photo",
            "original_video",
            "edited_image",
            "edited_image_url",
            "thumbnail",
            "thumbnail_url",
            "edit_type",
            "edit_params",
            "edit_history",
            "layers",
            "created_at",
            "processing_time_ms",
            "width",
            "height",
        ]
        read_only_fields = ["id", "created_at", "thumbnail", "processing_time_ms"]

    def get_edited_image_url(self, obj) -> str | None:
        request = self.context.get("request")
        if obj.edited_image and request:
            return request.build_absolute_uri(obj.edited_image.url)
        return None

    def get_thumbnail_url(self, obj) -> str | None:
        request = self.context.get("request")
        if obj.thumbnail and request:
            return request.build_absolute_uri(obj.thumbnail.url)
        return None


class AIEditRequestSerializer(serializers.Serializer):
    """Serializer for AI edit requests."""

    image_id = serializers.UUIDField(help_text="ID of the photo to edit")
    edit_type = serializers.ChoiceField(
        choices=[
            "auto_enhance",
            "bg_remove",
            "bg_replace",
            "style_transfer",
            "object_remove",
            "super_resolution",
            "gender_swap",
            "beauty",
            "color_grade",
            "smart_crop",
            "relight",
        ]
    )
    params = serializers.DictField(
        required=False,
        default=dict,
        help_text="Edit parameters (e.g., style name, mask data, bg scene)",
    )


class ExportRequestSerializer(serializers.Serializer):
    """Serializer for export requests."""

    FORMAT_CHOICES = [
        ("png", "PNG"),
        ("jpeg", "JPEG"),
        ("webp", "WebP"),
        ("avif", "AVIF"),
    ]
    RESOLUTION_CHOICES = [
        ("original", "Original"),
        ("4k", "3840x2160"),
        ("1080p", "1920x1080"),
        ("720p", "1280x720"),
        ("custom", "Custom"),
    ]

    image_id = serializers.UUIDField()
    format = serializers.ChoiceField(choices=FORMAT_CHOICES, default="png")
    resolution = serializers.ChoiceField(choices=RESOLUTION_CHOICES, default="original")
    custom_width = serializers.IntegerField(required=False, min_value=1, max_value=7680)
    custom_height = serializers.IntegerField(
        required=False, min_value=1, max_value=4320
    )
    quality = serializers.IntegerField(default=90, min_value=1, max_value=100)
    watermark = serializers.BooleanField(default=False)
    watermark_text = serializers.CharField(
        max_length=100, default="GestureCAM", required=False
    )
    watermark_opacity = serializers.FloatField(default=0.3, min_value=0.0, max_value=1.0)
    watermark_position = serializers.ChoiceField(
        choices=[
            ("bottom-right", "Bottom Right"),
            ("bottom-left", "Bottom Left"),
            ("top-right", "Top Right"),
            ("top-left", "Top Left"),
            ("center", "Center"),
        ],
        default="bottom-right",
    )


class BatchExportRequestSerializer(serializers.Serializer):
    """Serializer for batch export requests."""

    image_ids = serializers.ListField(
        child=serializers.UUIDField(), min_length=1, max_length=100
    )
    format = serializers.ChoiceField(
        choices=[("png", "PNG"), ("jpeg", "JPEG"), ("webp", "WebP")],
        default="jpeg",
    )
    quality = serializers.IntegerField(default=90, min_value=1, max_value=100)
    resolution = serializers.ChoiceField(
        choices=[
            ("original", "Original"),
            ("1080p", "1920x1080"),
            ("720p", "1280x720"),
        ],
        default="original",
    )
