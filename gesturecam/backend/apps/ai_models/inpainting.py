"""
Inpainting module for object removal.
Uses ONNX inpainting model with OpenCV Telea/Navier-Stokes fallback.
"""
import logging
import cv2
import numpy as np

logger = logging.getLogger(__name__)


def run_inpainting(session, frame: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Remove objects by inpainting masked regions."""
    if mask.shape[:2] != frame.shape[:2]:
        mask = cv2.resize(mask, (frame.shape[1], frame.shape[0]))
    if len(mask.shape) == 3:
        mask = cv2.cvtColor(mask, cv2.COLOR_BGR2GRAY)
    _, mask = cv2.threshold(mask, 127, 255, cv2.THRESH_BINARY)

    if session is not None:
        try:
            return _onnx_inpaint(session, frame, mask)
        except Exception as e:
            logger.error(f"ONNX inpainting failed: {e}")

    return _fallback_inpaint(frame, mask)


def _onnx_inpaint(session, frame: np.ndarray, mask: np.ndarray) -> np.ndarray:
    h, w = frame.shape[:2]
    size = (256, 256)
    frame_resized = cv2.resize(frame, size).astype(np.float32) / 255.0
    mask_resized = cv2.resize(mask, size).astype(np.float32) / 255.0

    frame_tensor = np.transpose(frame_resized, (2, 0, 1))[None]
    mask_tensor = mask_resized[None, None]

    inputs = {
        session.get_inputs()[0].name: frame_tensor,
        session.get_inputs()[1].name: mask_tensor,
    }
    output = session.run([session.get_outputs()[0].name], inputs)[0]
    result = np.transpose(output[0], (1, 2, 0))
    result = np.clip(result * 255, 0, 255).astype(np.uint8)
    return cv2.resize(result, (w, h))


def _fallback_inpaint(frame: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """OpenCV Telea inpainting fallback."""
    dilated = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2)
    return cv2.inpaint(frame, dilated, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
