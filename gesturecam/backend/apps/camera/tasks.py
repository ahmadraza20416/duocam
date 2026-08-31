"""
Celery tasks for async/batch processing of AI operations.
"""
import base64
import io
import logging
import time

import cv2
import numpy as np
from PIL import Image
from celery import shared_task
from django.core.files.base import ContentFile

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=2, time_limit=30)
def process_gender_swap_frame(self, frame_b64: str) -> str:
    """
    Celery task for async gender-swap processing.
    Input: base64-encoded JPEG frame
    Output: base64-encoded JPEG result
    Used for batch/offline processing — not the real-time WebSocket path.
    """
    try:
        from apps.ai_models.registry import ModelRegistry

        # Decode input
        frame_bytes = base64.b64decode(frame_b64)
        np_arr = np.frombuffer(frame_bytes, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if frame is None:
            raise ValueError("Failed to decode frame")

        # Process
        registry = ModelRegistry.get()
        result = registry.gender_swap(frame)

        # Encode output
        _, result_jpg = cv2.imencode(".jpg", result, [cv2.IMWRITE_JPEG_QUALITY, 85])
        return base64.b64encode(result_jpg.tobytes()).decode("utf-8")

    except Exception as exc:
        logger.exception(f"Gender swap task failed: {exc}")
        raise self.retry(exc=exc, countdown=5)


@shared_task(bind=True, max_retries=2, time_limit=60)
def process_ai_edit(self, image_id: str, edit_type: str, params: dict) -> str:
    """
    Celery task for async AI edit processing.
    Returns the ID of the created EditedMedia object.
    """
    try:
        from apps.camera.models import CapturedPhoto, EditedMedia
        from apps.ai_models.registry import ModelRegistry

        photo = CapturedPhoto.objects.get(id=image_id)
        registry = ModelRegistry.get()

        img = Image.open(photo.image)
        frame = np.array(img)
        if frame.shape[2] == 4:
            frame = cv2.cvtColor(frame, cv2.COLOR_RGBA2RGB)

        start_time = time.time()

        # Route to appropriate model
        if edit_type == "style_transfer":
            result = registry.style_transfer(frame, params.get("style", "oil_painting"))
        elif edit_type == "super_resolution":
            result = registry.super_resolve(frame, params.get("scale", 2))
        elif edit_type == "object_remove":
            mask = np.array(params.get("mask", []), dtype=np.uint8)
            result = registry.inpaint(frame, mask)
        elif edit_type == "bg_remove":
            result = registry.remove_background(frame)
        elif edit_type == "auto_enhance":
            result = registry.enhance(frame)
        else:
            raise ValueError(f"Unsupported edit type: {edit_type}")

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
        edited.save()

        return str(edited.id)

    except Exception as exc:
        logger.exception(f"AI edit task failed: {exc}")
        raise self.retry(exc=exc, countdown=5)


@shared_task(bind=True, max_retries=1, time_limit=120)
def process_style_transfer(self, image_id: str, style: str) -> str:
    """Dedicated task for style transfer (can be slow)."""
    return process_ai_edit(image_id, "style_transfer", {"style": style})


@shared_task(bind=True, max_retries=1, time_limit=120)
def process_super_resolution(self, image_id: str, scale: int = 2) -> str:
    """Dedicated task for super resolution upscaling."""
    return process_ai_edit(image_id, "super_resolution", {"scale": scale})


@shared_task(bind=True, max_retries=1, time_limit=60)
def process_object_removal(self, image_id: str, mask_data: list) -> str:
    """Dedicated task for object removal via inpainting."""
    return process_ai_edit(image_id, "object_remove", {"mask": mask_data})


@shared_task(bind=True, max_retries=1, time_limit=300)
def generate_batch_export(
    self, image_ids: list, fmt: str = "jpeg", quality: int = 90
) -> str:
    """
    Generate a ZIP archive of multiple exported images.
    Returns the path to the generated ZIP file.
    """
    import os
    import zipfile
    from django.conf import settings

    try:
        from apps.camera.models import CapturedPhoto

        export_dir = os.path.join(settings.MEDIA_ROOT, "exports")
        os.makedirs(export_dir, exist_ok=True)

        zip_path = os.path.join(export_dir, f"batch_export_{self.request.id}.zip")

        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for idx, img_id in enumerate(image_ids):
                try:
                    photo = CapturedPhoto.objects.get(id=img_id)
                    img = Image.open(photo.image)

                    buffer = io.BytesIO()
                    if img.mode == "RGBA" and fmt == "jpeg":
                        img = img.convert("RGB")

                    format_map = {"png": "PNG", "jpeg": "JPEG", "webp": "WebP"}
                    save_kwargs = {}
                    if fmt in ("jpeg", "webp"):
                        save_kwargs["quality"] = quality

                    img.save(
                        buffer,
                        format=format_map.get(fmt, "PNG"),
                        **save_kwargs,
                    )
                    buffer.seek(0)

                    filename = f"GestureCAM_{idx + 1:03d}.{fmt}"
                    zf.writestr(filename, buffer.read())
                except CapturedPhoto.DoesNotExist:
                    continue

        return zip_path

    except Exception as exc:
        logger.exception(f"Batch export failed: {exc}")
        raise self.retry(exc=exc, countdown=10)
