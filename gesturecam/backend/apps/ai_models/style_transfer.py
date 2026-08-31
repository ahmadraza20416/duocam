"""
Style Transfer module.
Neural style transfer with ONNX model, with OpenCV fallback effects.
"""
import logging
import cv2
import numpy as np

logger = logging.getLogger(__name__)

STYLE_SIZE = (256, 256)
STYLES = ["oil_painting", "watercolor", "anime", "pencil_sketch", "pop_art", "pixel_art"]


def run_style_transfer(session, frame: np.ndarray, style: str = "oil_painting") -> np.ndarray:
    """Run style transfer. Falls back to OpenCV effects if no ONNX session."""
    if session is not None and style in ("oil_painting", "watercolor", "anime"):
        try:
            return _onnx_style_transfer(session, frame, style)
        except Exception as e:
            logger.error(f"ONNX style transfer failed: {e}")

    return _fallback_style(frame, style)


def _onnx_style_transfer(session, frame: np.ndarray, style: str) -> np.ndarray:
    original_size = (frame.shape[1], frame.shape[0])
    resized = cv2.resize(frame, STYLE_SIZE)
    tensor = resized.astype(np.float32) / 255.0
    tensor = np.transpose(tensor, (2, 0, 1))[None]

    style_idx = STYLES.index(style) if style in STYLES else 0
    style_vec = np.zeros((1, len(STYLES)), dtype=np.float32)
    style_vec[0, style_idx] = 1.0

    inputs = {session.get_inputs()[0].name: tensor}
    if len(session.get_inputs()) > 1:
        inputs[session.get_inputs()[1].name] = style_vec

    output = session.run([session.get_outputs()[0].name], inputs)[0]
    result = np.transpose(output[0], (1, 2, 0))
    result = np.clip(result * 255, 0, 255).astype(np.uint8)
    return cv2.resize(result, original_size)


def _fallback_style(frame: np.ndarray, style: str) -> np.ndarray:
    if style == "oil_painting":
        return _oil_painting(frame)
    elif style == "watercolor":
        return _watercolor(frame)
    elif style == "pencil_sketch":
        return _pencil_sketch(frame)
    elif style == "anime":
        return _anime(frame)
    elif style == "pop_art":
        return _pop_art(frame)
    elif style == "pixel_art":
        return _pixel_art(frame)
    return frame


def _oil_painting(frame: np.ndarray) -> np.ndarray:
    result = frame.copy()
    for _ in range(3):
        result = cv2.bilateralFilter(result, 9, 75, 75)
    edges = cv2.Canny(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY), 50, 150)
    edges = cv2.dilate(edges, None)
    edges_inv = cv2.bitwise_not(edges)
    return cv2.bitwise_and(result, result, mask=edges_inv)


def _watercolor(frame: np.ndarray) -> np.ndarray:
    result = cv2.edgePreservingFilter(frame, flags=2, sigma_s=60, sigma_r=0.5)
    result = cv2.stylization(result, sigma_s=60, sigma_r=0.07)
    return result


def _pencil_sketch(frame: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    inv = cv2.bitwise_not(gray)
    blur = cv2.GaussianBlur(inv, (21, 21), 0)
    sketch = cv2.divide(gray, cv2.bitwise_not(blur), scale=256.0)
    return cv2.cvtColor(sketch, cv2.COLOR_GRAY2BGR)


def _anime(frame: np.ndarray) -> np.ndarray:
    small = cv2.resize(frame, None, fx=0.5, fy=0.5)
    for _ in range(5):
        small = cv2.bilateralFilter(small, 9, 9, 7)
    result = cv2.resize(small, (frame.shape[1], frame.shape[0]))
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    gray = cv2.medianBlur(gray, 7)
    edges = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, 9, 2)
    edges_bgr = cv2.cvtColor(edges, cv2.COLOR_GRAY2BGR)
    result = cv2.bitwise_and(result, edges_bgr)
    hsv = cv2.cvtColor(result, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.4, 0, 255)
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)


def _pop_art(frame: np.ndarray) -> np.ndarray:
    result = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    _, thresh1 = cv2.threshold(result, 60, 255, cv2.THRESH_BINARY)
    _, thresh2 = cv2.threshold(result, 120, 255, cv2.THRESH_BINARY)
    _, thresh3 = cv2.threshold(result, 180, 255, cv2.THRESH_BINARY)
    colors = np.zeros_like(frame)
    colors[thresh1 == 0] = [255, 50, 50]
    colors[(thresh1 == 255) & (thresh2 == 0)] = [50, 255, 255]
    colors[(thresh2 == 255) & (thresh3 == 0)] = [255, 255, 50]
    colors[thresh3 == 255] = [255, 180, 255]
    return colors


def _pixel_art(frame: np.ndarray) -> np.ndarray:
    h, w = frame.shape[:2]
    pixel_size = 8
    small = cv2.resize(frame, (w // pixel_size, h // pixel_size), interpolation=cv2.INTER_LINEAR)
    quantized = (small // 32) * 32
    return cv2.resize(quantized, (w, h), interpolation=cv2.INTER_NEAREST)
