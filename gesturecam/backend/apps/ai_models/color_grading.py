"""
Color Grading module.
Applies LUT-based color grading presets and night vision effect.
"""
import logging
import cv2
import numpy as np

logger = logging.getLogger(__name__)


def apply_color_grading(frame: np.ndarray, preset: str = "vintage") -> np.ndarray:
    """Apply a color grading preset to the frame."""
    graders = {
        "vintage": _grade_vintage,
        "teal_orange": _grade_teal_orange,
        "noir": _grade_noir,
        "cyberpunk": _grade_cyberpunk,
        "pastel": _grade_pastel,
        "sunset": _grade_sunset,
    }
    grader = graders.get(preset, _grade_vintage)
    try:
        return grader(frame)
    except Exception as e:
        logger.error(f"Color grading '{preset}' failed: {e}")
        return frame


def _apply_vignette(frame: np.ndarray, strength: float = 0.3) -> np.ndarray:
    h, w = frame.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w / 2, h / 2
    max_dist = np.sqrt(cx**2 + cy**2)
    dist = np.sqrt((x - cx)**2 + (y - cy)**2) / max_dist
    vignette = np.clip(1.0 - dist * strength, 0, 1)
    return (frame.astype(np.float32) * vignette[:, :, None]).astype(np.uint8)


def _grade_vintage(frame: np.ndarray) -> np.ndarray:
    result = frame.astype(np.float32) * 0.85 + 30
    result[:, :, 2] = np.clip(result[:, :, 2] * 1.1 + 15, 0, 255)
    result[:, :, 0] = np.clip(result[:, :, 0] * 0.85, 0, 255)
    result = result.astype(np.uint8)
    hsv = cv2.cvtColor(result, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] *= 0.75
    result = cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)
    return _apply_vignette(result, 0.3)


def _grade_teal_orange(frame: np.ndarray) -> np.ndarray:
    b, g, r = cv2.split(frame.astype(np.float32))
    shadow_mask = (1.0 - b / 255.0) ** 2
    highlight_mask = (r / 255.0) ** 2
    b = np.clip(b + shadow_mask * 30, 0, 255)
    g = np.clip(g + shadow_mask * 15, 0, 255)
    r = np.clip(r + highlight_mask * 25, 0, 255)
    result = cv2.merge([b.astype(np.uint8), g.astype(np.uint8), r.astype(np.uint8)])
    return cv2.convertScaleAbs(result, alpha=1.15, beta=-10)


def _grade_noir(frame: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    gray = clahe.apply(gray)
    lut = np.array([max(0, min(255, int(255 * (1 / (1 + np.exp(-12 * (i / 255.0 - 0.5))))))) for i in range(256)], dtype=np.uint8)
    gray = cv2.LUT(gray, lut)
    noise = np.random.normal(0, 8, gray.shape).astype(np.float32)
    gray = np.clip(gray.astype(np.float32) + noise, 0, 255).astype(np.uint8)
    return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)


def _grade_cyberpunk(frame: np.ndarray) -> np.ndarray:
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.5, 0, 255)
    hsv[:, :, 2] = np.clip(hsv[:, :, 2] * 1.1, 0, 255)
    result = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
    b, g, r = cv2.split(result.astype(np.float32))
    hl = r / 255.0
    r = np.clip(r + hl * 30, 0, 255)
    b = np.clip(b + hl * 25, 0, 255)
    result = cv2.merge([b.astype(np.uint8), g.astype(np.uint8), r.astype(np.uint8)])
    result = cv2.convertScaleAbs(result, alpha=1.2, beta=-20)
    b2, g2, r2 = cv2.split(result)
    return cv2.merge([np.roll(b2, 2, axis=1), g2, np.roll(r2, -2, axis=1)])


def _grade_pastel(frame: np.ndarray) -> np.ndarray:
    result = (frame.astype(np.float32) * 0.6 + 100).astype(np.uint8)
    hsv = cv2.cvtColor(result, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] *= 0.5
    hsv[:, :, 2] = np.clip(hsv[:, :, 2] + 20, 0, 255)
    result = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
    soft = cv2.GaussianBlur(result, (0, 0), 3)
    return cv2.addWeighted(result, 0.7, soft, 0.3, 0)


def _grade_sunset(frame: np.ndarray) -> np.ndarray:
    result = frame.astype(np.float32)
    result[:, :, 2] = np.clip(result[:, :, 2] * 1.2 + 20, 0, 255)
    result[:, :, 1] = np.clip(result[:, :, 1] * 1.05 + 10, 0, 255)
    result[:, :, 0] = np.clip(result[:, :, 0] * 0.8, 0, 255)
    result = result.astype(np.uint8)
    hsv = cv2.cvtColor(result, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.2, 0, 255)
    result = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
    return _apply_vignette(result, 0.4)


def apply_night_vision(frame: np.ndarray) -> np.ndarray:
    """Night vision: green tint, brightness amplification, scanlines, noise."""
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    amplified = cv2.convertScaleAbs(gray, alpha=2.5, beta=30)
    clahe = cv2.createCLAHE(clipLimit=4.0, tileGridSize=(8, 8))
    amplified = clahe.apply(amplified)
    result = np.zeros_like(frame)
    result[:, :, 1] = amplified
    result[:, :, 0] = (amplified * 0.1).astype(np.uint8)
    result[:, :, 2] = (amplified * 0.05).astype(np.uint8)
    h, w = result.shape[:2]
    scanlines = np.ones((h, w, 1), dtype=np.float32)
    scanlines[::3, :] = 0.7
    result = (result.astype(np.float32) * scanlines).astype(np.uint8)
    noise = np.random.normal(0, 5, result.shape).astype(np.float32)
    return np.clip(result.astype(np.float32) + noise, 0, 255).astype(np.uint8)
