"""
ModelRegistry — Singleton that manages all AI model sessions.

Loaded ONCE at Django startup via AppConfig.ready().
All inference methods are thread-safe (ONNX Runtime sessions support concurrent calls).
Methods are called from FrameConsumer via asyncio.run_in_executor().
"""
import logging
import time
from pathlib import Path
from typing import Optional

import cv2
import numpy as np
from django.conf import settings

logger = logging.getLogger(__name__)


class ModelRegistry:
    """
    Singleton registry for all AI models used in GestureCAM.

    Models loaded:
    - Enhancement: ONNX session for image enhancement (MIRNet-Lite)
    - Gender Swap: ONNX session for StarGAN v2 generator
    - Face Mesh: MediaPipe FaceMesh for face alignment
    - Style Transfer: ONNX session for neural style transfer
    - Super Resolution: ONNX session for Real-ESRGAN
    - Inpainting: ONNX session for object removal
    """

    _instance: Optional["ModelRegistry"] = None

    def __init__(self):
        self._enhancement_session = None
        self._gender_swap_session = None
        self._style_transfer_session = None
        self._super_resolution_session = None
        self._inpainting_session = None
        self._face_mesh = None
        self._female_style = None
        self.providers: list[str] = []

    @property
    def has_enhancement(self) -> bool:
        return self._enhancement_session is not None

    @property
    def has_gender_swap(self) -> bool:
        return self._gender_swap_session is not None

    @property
    def has_beauty(self) -> bool:
        return self._face_mesh is not None

    @property
    def has_background(self) -> bool:
        return True  # Uses OpenCV, always available

    @property
    def has_style_transfer(self) -> bool:
        return self._style_transfer_session is not None

    @property
    def has_super_resolution(self) -> bool:
        return self._super_resolution_session is not None

    @property
    def has_inpainting(self) -> bool:
        return self._inpainting_session is not None

    @classmethod
    def get(cls) -> "ModelRegistry":
        """Return the singleton instance."""
        if cls._instance is None:
            cls.initialize()
        return cls._instance

    @classmethod
    def initialize(cls) -> None:
        """Create singleton and load all available models."""
        if cls._instance is not None:
            return

        start = time.time()
        instance = cls()
        model_paths = getattr(settings, "MODEL_PATHS", {})

        # Determine available ONNX execution providers
        try:
            import onnxruntime as ort

            available = ort.get_available_providers()
            instance.providers = (
                ["CUDAExecutionProvider", "CPUExecutionProvider"]
                if "CUDAExecutionProvider" in available
                else ["CPUExecutionProvider"]
            )
            logger.info(f"ONNX providers: {instance.providers}")
        except ImportError:
            logger.warning("onnxruntime not installed — ONNX models unavailable")
            instance.providers = []

        # Load Enhancement model
        enhancement_path = model_paths.get("enhancement")
        if enhancement_path and Path(enhancement_path).exists():
            try:
                import onnxruntime as ort

                instance._enhancement_session = ort.InferenceSession(
                    str(enhancement_path), providers=instance.providers
                )
                logger.info(f"Enhancement model loaded: {enhancement_path}")
            except Exception as e:
                logger.warning(f"Failed to load enhancement model: {e}")

        # Load Gender Swap model
        gs_path = model_paths.get("gender_swap_generator")
        if gs_path and Path(gs_path).exists():
            try:
                import onnxruntime as ort

                instance._gender_swap_session = ort.InferenceSession(
                    str(gs_path), providers=instance.providers
                )
                # Load female style vector
                style_path = model_paths.get("female_style")
                if style_path and Path(style_path).exists():
                    instance._female_style = np.load(str(style_path))
                logger.info(f"Gender swap model loaded: {gs_path}")
            except Exception as e:
                logger.warning(f"Failed to load gender swap model: {e}")

        # Load Style Transfer model
        st_path = model_paths.get("style_transfer")
        if st_path and Path(st_path).exists():
            try:
                import onnxruntime as ort

                instance._style_transfer_session = ort.InferenceSession(
                    str(st_path), providers=instance.providers
                )
                logger.info(f"Style transfer model loaded: {st_path}")
            except Exception as e:
                logger.warning(f"Failed to load style transfer model: {e}")

        # Load Super Resolution model
        sr_path = model_paths.get("super_resolution")
        if sr_path and Path(sr_path).exists():
            try:
                import onnxruntime as ort

                instance._super_resolution_session = ort.InferenceSession(
                    str(sr_path), providers=instance.providers
                )
                logger.info(f"Super resolution model loaded: {sr_path}")
            except Exception as e:
                logger.warning(f"Failed to load super resolution model: {e}")

        # Load Inpainting model
        ip_path = model_paths.get("inpainting")
        if ip_path and Path(ip_path).exists():
            try:
                import onnxruntime as ort

                instance._inpainting_session = ort.InferenceSession(
                    str(ip_path), providers=instance.providers
                )
                logger.info(f"Inpainting model loaded: {ip_path}")
            except Exception as e:
                logger.warning(f"Failed to load inpainting model: {e}")

        # Load MediaPipe FaceMesh
        try:
            import mediapipe as mp

            instance._face_mesh = mp.solutions.face_mesh.FaceMesh(
                static_image_mode=False,
                max_num_faces=1,
                refine_landmarks=True,
                min_detection_confidence=0.5,
                min_tracking_confidence=0.5,
            )
            logger.info("MediaPipe FaceMesh loaded")
        except Exception as e:
            logger.warning(f"Failed to load MediaPipe FaceMesh: {e}")

        elapsed = time.time() - start
        logger.info(f"ModelRegistry initialized in {elapsed:.2f}s")
        cls._instance = instance

    # ─── Inference Methods ─────────────────────────────────────────

    def enhance(self, frame: np.ndarray) -> np.ndarray:
        """Run image enhancement inference."""
        from .enhancement import run_enhancement

        return run_enhancement(self._enhancement_session, frame)

    def gender_swap(self, frame: np.ndarray) -> np.ndarray:
        """Run gender swap inference with face alignment."""
        from .gender_swap import run_gender_swap

        return run_gender_swap(
            self._gender_swap_session,
            self._face_mesh,
            self._female_style,
            frame,
        )

    def beauty(self, frame: np.ndarray, **kwargs) -> np.ndarray:
        """Run beauty mode: skin smoothing + eye brightening."""
        from .beauty import run_beauty

        return run_beauty(self._face_mesh, frame, **kwargs)

    def blur_background(self, frame: np.ndarray, intensity: float = 15.0) -> np.ndarray:
        """Blur the background using segmentation."""
        from .background import blur_background

        return blur_background(frame, intensity)

    def remove_background(self, frame: np.ndarray) -> np.ndarray:
        """Remove background to transparent."""
        from .background import remove_background

        return remove_background(frame)

    def replace_background(self, frame: np.ndarray, scene: str = "blur") -> np.ndarray:
        """Replace background with a preset scene."""
        from .background import replace_background

        return replace_background(frame, scene)

    def color_grade(self, frame: np.ndarray, preset: str = "vintage") -> np.ndarray:
        """Apply color grading preset."""
        from .color_grading import apply_color_grading

        return apply_color_grading(frame, preset)

    def night_vision(self, frame: np.ndarray) -> np.ndarray:
        """Apply night vision effect."""
        from .color_grading import apply_night_vision

        return apply_night_vision(frame)

    def style_transfer(self, frame: np.ndarray, style: str = "oil_painting") -> np.ndarray:
        """Run neural style transfer."""
        from .style_transfer import run_style_transfer

        return run_style_transfer(self._style_transfer_session, frame, style)

    def super_resolve(self, frame: np.ndarray, scale: int = 2) -> np.ndarray:
        """Run super resolution upscaling."""
        from .super_resolution import run_super_resolution

        return run_super_resolution(self._super_resolution_session, frame, scale)

    def inpaint(self, frame: np.ndarray, mask: np.ndarray) -> np.ndarray:
        """Run inpainting for object removal."""
        from .inpainting import run_inpainting

        return run_inpainting(self._inpainting_session, frame, mask)

    def smart_crop(self, frame: np.ndarray) -> np.ndarray:
        """Auto-detect subject and crop to optimal composition."""
        from .smart_crop import run_smart_crop

        return run_smart_crop(frame, self._face_mesh)

    def relight(self, frame: np.ndarray, direction: str = "front") -> np.ndarray:
        """Apply portrait relighting effect."""
        from .beauty import run_relight

        return run_relight(self._face_mesh, frame, direction)
