"""
DRF Views for Camera app.
Full ViewSets with thumbnail generation, AI edit endpoints, and export functionality.
"""
import io
import os
import time
import zipfile
import logging
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from django.conf import settings
from django.core.files.base import ContentFile
from django.http import FileResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from .models import CapturedPhoto, RecordedVideo, EditedMedia
from .serializers import (
    CapturedPhotoSerializer,
    RecordedVideoSerializer,
    EditedMediaSerializer,
    AIEditRequestSerializer,
    ExportRequestSerializer,
    BatchExportRequestSerializer,
)

logger = logging.getLogger(__name__)

THUMBNAIL_SIZE = (200, 200)
RESOLUTION_MAP = {
    "4k": (3840, 2160),
    "1080p": (1920, 1080),
    "720p": (1280, 720),
}


def generate_thumbnail(image_file, size=THUMBNAIL_SIZE) -> ContentFile:
    """Generate a thumbnail from an image file and return as ContentFile."""
    img = Image.open(image_file)
    img.thumbnail(size, Image.Resampling.LANCZOS)

    if img.mode in ("RGBA", "P"):
        img = img.convert("RGB")

    buffer = io.BytesIO()
    img.save(buffer, format="JPEG", quality=80)
    buffer.seek(0)

    return ContentFile(buffer.read(), name=f"thumb_{os.path.basename(image_file.name)}")


def generate_video_thumbnail(video_file) -> tuple[ContentFile | None, float]:
    """
    Extract first frame from video as thumbnail and calculate duration.
    Returns (thumbnail_content_file, duration_seconds).
    """
    import tempfile

    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
        for chunk in video_file.chunks():
            tmp.write(chunk)
        tmp_path = tmp.name

    try:
        cap = cv2.VideoCapture(tmp_path)
        if not cap.isOpened():
            return None, 0.0

        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frame_count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
        duration = frame_count / fps if fps > 0 else 0.0

        ret, frame = cap.read()
        cap.release()

        if not ret:
            return None, duration

        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        img = Image.fromarray(frame_rgb)
        img.thumbnail(THUMBNAIL_SIZE, Image.Resampling.LANCZOS)

        buffer = io.BytesIO()
        img.save(buffer, format="JPEG", quality=80)
        buffer.seek(0)

        thumb = ContentFile(buffer.read(), name="thumb_video.jpg")
        return thumb, duration
    finally:
        os.unlink(tmp_path)


def apply_watermark(
    img: Image.Image,
    text: str = "GestureCAM",
    opacity: float = 0.3,
    position: str = "bottom-right",
) -> Image.Image:
    """Apply a text watermark to an image."""
    from PIL import ImageDraw, ImageFont

    watermark = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(watermark)

    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 24)
    except (OSError, IOError):
        font = ImageFont.load_default()

    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    padding = 20
    positions = {
        "bottom-right": (img.width - text_width - padding, img.height - text_height - padding),
        "bottom-left": (padding, img.height - text_height - padding),
        "top-right": (img.width - text_width - padding, padding),
        "top-left": (padding, padding),
        "center": ((img.width - text_width) // 2, (img.height - text_height) // 2),
    }

    pos = positions.get(position, positions["bottom-right"])
    alpha = int(255 * opacity)
    draw.text(pos, text, fill=(255, 255, 255, alpha), font=font)

    if img.mode != "RGBA":
        img = img.convert("RGBA")

    result = Image.alpha_composite(img, watermark)
    return result.convert("RGB")


class CapturedPhotoViewSet(viewsets.ModelViewSet):
    """CRUD ViewSet for captured photos with auto-thumbnail generation."""

    queryset = CapturedPhoto.objects.all()
    serializer_class = CapturedPhotoSerializer
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        """Auto-generate thumbnail and extract dimensions on create."""
        image_file = self.request.FILES.get("image")
        extra_data = {}

        if image_file:
            # Get dimensions
            img = Image.open(image_file)
            extra_data["width"] = img.width
            extra_data["height"] = img.height
            extra_data["file_size_bytes"] = image_file.size

            # Generate thumbnail
            image_file.seek(0)
            thumbnail = generate_thumbnail(image_file)
            extra_data["thumbnail"] = thumbnail

            image_file.seek(0)

        serializer.save(**extra_data)

    def perform_destroy(self, instance):
        """Clean up files on delete."""
        if instance.image:
            instance.image.delete(save=False)
        if instance.thumbnail:
            instance.thumbnail.delete(save=False)
        instance.delete()


class RecordedVideoViewSet(viewsets.ModelViewSet):
    """CRUD ViewSet for recorded videos with auto-thumbnail from first frame."""

    queryset = RecordedVideo.objects.all()
    serializer_class = RecordedVideoSerializer
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        """Auto-generate thumbnail and calculate duration on create."""
        video_file = self.request.FILES.get("video")
        extra_data = {}

        if video_file:
            extra_data["file_size_bytes"] = video_file.size

            thumbnail, duration = generate_video_thumbnail(video_file)
            if thumbnail:
                extra_data["thumbnail"] = thumbnail
            extra_data["duration_seconds"] = duration

            video_file.seek(0)

        serializer.save(**extra_data)

    def perform_destroy(self, instance):
        """Clean up files on delete."""
        if instance.video:
            instance.video.delete(save=False)
        if instance.thumbnail:
            instance.thumbnail.delete(save=False)
        instance.delete()


class EditedMediaViewSet(viewsets.ModelViewSet):
    """CRUD ViewSet for edited media."""

    queryset = EditedMedia.objects.all()
    serializer_class = EditedMediaSerializer
    parser_classes = [MultiPartParser, FormParser]


class AIEditView(APIView):
    """
    POST /api/ai/edit/
    Apply an AI edit operation to a captured photo.
    """

    def post(self, request):
        serializer = AIEditRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        image_id = serializer.validated_data["image_id"]
        edit_type = serializer.validated_data["edit_type"]
        params = serializer.validated_data.get("params", {})

        try:
            photo = CapturedPhoto.objects.get(id=image_id)
        except CapturedPhoto.DoesNotExist:
            return Response(
                {"error": "Photo not found"}, status=status.HTTP_404_NOT_FOUND
            )

        start_time = time.time()

        try:
            from apps.ai_models.registry import ModelRegistry

            registry = ModelRegistry.get()

            # Read image to numpy array
            img = Image.open(photo.image)
            frame = np.array(img)
            if len(frame.shape) == 2:
                frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2RGB)
            elif frame.shape[2] == 4:
                frame = cv2.cvtColor(frame, cv2.COLOR_RGBA2RGB)

            # Apply the requested edit
            result = None
            if edit_type == "auto_enhance":
                result = registry.enhance(frame)
            elif edit_type == "beauty":
                result = registry.beauty(frame, **params)
            elif edit_type == "bg_remove":
                result = registry.remove_background(frame)
            elif edit_type == "bg_replace":
                scene = params.get("scene", "blur")
                result = registry.replace_background(frame, scene)
            elif edit_type == "style_transfer":
                style = params.get("style", "oil_painting")
                result = registry.style_transfer(frame, style)
            elif edit_type == "super_resolution":
                scale = params.get("scale", 2)
                result = registry.super_resolve(frame, scale)
            elif edit_type == "object_remove":
                mask_data = params.get("mask")
                if mask_data:
                    result = registry.inpaint(frame, np.array(mask_data, dtype=np.uint8))
            elif edit_type == "gender_swap":
                result = registry.gender_swap(frame)
            elif edit_type == "color_grade":
                preset = params.get("preset", "vintage")
                result = registry.color_grade(frame, preset)
            elif edit_type == "smart_crop":
                result = registry.smart_crop(frame)
            elif edit_type == "relight":
                direction = params.get("direction", "front")
                result = registry.relight(frame, direction)

            if result is None:
                return Response(
                    {"error": f"Unsupported edit type: {edit_type}"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            processing_ms = int((time.time() - start_time) * 1000)

            # Save result
            result_img = Image.fromarray(result)
            buffer = io.BytesIO()
            result_img.save(buffer, format="PNG")
            buffer.seek(0)

            edited = EditedMedia.objects.create(
                original_photo=photo,
                edit_type=edit_type,
                edit_params=params,
                processing_time_ms=processing_ms,
                width=result.shape[1],
                height=result.shape[0],
            )
            edited.edited_image.save(
                f"edited_{edit_type}_{edited.id}.png",
                ContentFile(buffer.read()),
            )

            # Generate thumbnail
            buffer.seek(0)
            thumb = generate_thumbnail(buffer)
            edited.thumbnail.save(f"thumb_edit_{edited.id}.jpg", thumb)
            edited.save()

            return Response(
                EditedMediaSerializer(edited, context={"request": request}).data,
                status=status.HTTP_201_CREATED,
            )

        except Exception as e:
            logger.exception(f"AI edit failed: {e}")
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class ExportView(APIView):
    """
    POST /api/export/
    Export a photo in the requested format, resolution, and quality.
    """

    def post(self, request):
        serializer = ExportRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        image_id = serializer.validated_data["image_id"]
        fmt = serializer.validated_data["format"]
        resolution = serializer.validated_data["resolution"]
        quality = serializer.validated_data["quality"]
        add_watermark = serializer.validated_data.get("watermark", False)

        try:
            photo = CapturedPhoto.objects.get(id=image_id)
        except CapturedPhoto.DoesNotExist:
            # Try edited media
            try:
                edited = EditedMedia.objects.get(id=image_id)
                img = Image.open(edited.edited_image)
            except EditedMedia.DoesNotExist:
                return Response(
                    {"error": "Image not found"}, status=status.HTTP_404_NOT_FOUND
                )
        else:
            img = Image.open(photo.image)

        # Resize if needed
        if resolution != "original":
            if resolution == "custom":
                target_w = serializer.validated_data.get("custom_width", img.width)
                target_h = serializer.validated_data.get("custom_height", img.height)
            else:
                target_w, target_h = RESOLUTION_MAP[resolution]
            img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)

        # Add watermark if requested
        if add_watermark:
            img = apply_watermark(
                img,
                text=serializer.validated_data.get("watermark_text", "GestureCAM"),
                opacity=serializer.validated_data.get("watermark_opacity", 0.3),
                position=serializer.validated_data.get("watermark_position", "bottom-right"),
            )

        # Convert and save to buffer
        buffer = io.BytesIO()
        format_map = {
            "png": ("PNG", "image/png"),
            "jpeg": ("JPEG", "image/jpeg"),
            "webp": ("WebP", "image/webp"),
            "avif": ("AVIF", "image/avif"),
        }
        pil_format, content_type = format_map.get(fmt, ("PNG", "image/png"))

        if img.mode == "RGBA" and fmt == "jpeg":
            img = img.convert("RGB")

        save_kwargs = {}
        if fmt in ("jpeg", "webp"):
            save_kwargs["quality"] = quality

        img.save(buffer, format=pil_format, **save_kwargs)
        buffer.seek(0)

        filename = f"GestureCAM_{image_id}.{fmt}"
        response = FileResponse(buffer, content_type=content_type)
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response


class BatchExportView(APIView):
    """
    POST /api/export/batch/
    Export multiple images as a ZIP archive.
    """

    def post(self, request):
        serializer = BatchExportRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        image_ids = serializer.validated_data["image_ids"]
        fmt = serializer.validated_data["format"]
        quality = serializer.validated_data["quality"]
        resolution = serializer.validated_data["resolution"]

        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
            for idx, img_id in enumerate(image_ids):
                try:
                    photo = CapturedPhoto.objects.get(id=img_id)
                    img = Image.open(photo.image)
                except CapturedPhoto.DoesNotExist:
                    continue

                # Resize
                if resolution != "original" and resolution in RESOLUTION_MAP:
                    target = RESOLUTION_MAP[resolution]
                    img = img.resize(target, Image.Resampling.LANCZOS)

                # Convert
                img_buffer = io.BytesIO()
                if img.mode == "RGBA" and fmt == "jpeg":
                    img = img.convert("RGB")

                save_kwargs = {}
                if fmt in ("jpeg", "webp"):
                    save_kwargs["quality"] = quality

                format_map = {"png": "PNG", "jpeg": "JPEG", "webp": "WebP"}
                img.save(img_buffer, format=format_map.get(fmt, "PNG"), **save_kwargs)
                img_buffer.seek(0)

                filename = f"GestureCAM_{idx + 1:03d}.{fmt}"
                zf.writestr(filename, img_buffer.read())

        buffer.seek(0)
        response = FileResponse(buffer, content_type="application/zip")
        response["Content-Disposition"] = 'attachment; filename="GestureCAM_export.zip"'
        return response


class ShareView(APIView):
    """
    POST /api/share/
    Generate a shareable URL for a captured photo.
    """

    def post(self, request):
        image_id = request.data.get("image_id")
        if not image_id:
            return Response(
                {"error": "image_id is required"}, status=status.HTTP_400_BAD_REQUEST
            )

        try:
            photo = CapturedPhoto.objects.get(id=image_id)
        except CapturedPhoto.DoesNotExist:
            return Response(
                {"error": "Photo not found"}, status=status.HTTP_404_NOT_FOUND
            )

        share_url = request.build_absolute_uri(photo.image.url)

        return Response(
            {
                "share_url": share_url,
                "image_id": str(photo.id),
                "qr_data": share_url,
            }
        )


class ModelStatusView(APIView):
    """
    GET /api/models/status/
    Returns the status of loaded AI models.
    """

    def get(self, request):
        try:
            from apps.ai_models.registry import ModelRegistry

            registry = ModelRegistry.get()
            return Response(
                {
                    "enhancement": registry.has_enhancement,
                    "gender_swap": registry.has_gender_swap,
                    "beauty": registry.has_beauty,
                    "background": registry.has_background,
                    "style_transfer": registry.has_style_transfer,
                    "super_resolution": registry.has_super_resolution,
                    "inpainting": registry.has_inpainting,
                    "providers": registry.providers,
                }
            )
        except Exception as e:
            return Response(
                {
                    "enhancement": False,
                    "gender_swap": False,
                    "beauty": False,
                    "background": False,
                    "style_transfer": False,
                    "super_resolution": False,
                    "inpainting": False,
                    "providers": [],
                    "error": str(e),
                }
            )


class ColorGradingPresetsView(APIView):
    """
    GET /api/presets/color-grading/
    Returns available color grading presets.
    """

    def get(self, request):
        presets = [
            {"id": "vintage", "name": "Vintage", "description": "Warm, faded retro tones"},
            {"id": "teal_orange", "name": "Teal & Orange", "description": "Cinematic complementary colors"},
            {"id": "noir", "name": "Noir", "description": "High contrast black and white"},
            {"id": "cyberpunk", "name": "Cyberpunk", "description": "Neon pink and blue futuristic"},
            {"id": "pastel", "name": "Pastel Dream", "description": "Soft, dreamy pastel tones"},
            {"id": "sunset", "name": "Sunset", "description": "Golden hour warm glow"},
        ]
        return Response({"presets": presets})
