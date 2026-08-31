"""
Super Resolution module.
Uses Real-ESRGAN ONNX model for 2x/4x upscaling, with OpenCV fallback.
"""
import logging
import cv2
import numpy as np

logger = logging.getLogger(__name__)


def run_super_resolution(session, frame: np.ndarray, scale: int = 2) -> np.ndarray:
    """Run super resolution. Falls back to OpenCV if no ONNX session."""
    if session is not None:
        try:
            return _onnx_super_resolve(session, frame, scale)
        except Exception as e:
            logger.error(f"ONNX super resolution failed: {e}")
    return _fallback_upscale(frame, scale)


def _onnx_super_resolve(session, frame: np.ndarray, scale: int) -> np.ndarray:
    h, w = frame.shape[:2]
    max_input = 512
    if max(h, w) > max_input:
        ratio = max_input / max(h, w)
        frame = cv2.resize(frame, (int(w * ratio), int(h * ratio)))

    tensor = frame.astype(np.float32) / 255.0
    tensor = np.transpose(tensor, (2, 0, 1))[None]

    input_name = session.get_inputs()[0].name
    output_name = session.get_outputs()[0].name
    output = session.run([output_name], {input_name: tensor})[0]

    result = np.transpose(output[0], (1, 2, 0))
    result = np.clip(result * 255, 0, 255).astype(np.uint8)

    target_h, target_w = h * scale, w * scale
    if result.shape[:2] != (target_h, target_w):
        result = cv2.resize(result, (target_w, target_h), interpolation=cv2.INTER_LANCZOS4)

    return result


def _fallback_upscale(frame: np.ndarray, scale: int) -> np.ndarray:
    """OpenCV fallback: Lanczos upscale + sharpening."""
    h, w = frame.shape[:2]
    upscaled = cv2.resize(frame, (w * scale, h * scale), interpolation=cv2.INTER_LANCZOS4)
    kernel = np.array([[-0.3, -0.3, -0.3], [-0.3, 3.4, -0.3], [-0.3, -0.3, -0.3]])
    sharpened = cv2.filter2D(upscaled, -1, kernel)
    return cv2.addWeighted(upscaled, 0.6, sharpened, 0.4, 0)
