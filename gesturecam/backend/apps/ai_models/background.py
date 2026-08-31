"""
Background processing module.
Implements background blur, removal (transparent), and replacement.
Uses GrabCut algorithm with skin-color prior for segmentation.
"""
import logging

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# Background replacement scenes (solid colors / gradients)
SCENE_PRESETS = {
    "blur": None,  # Just blur
    "beach": {"top": (235, 206, 135), "bottom": (194, 178, 128)},    # Sky blue to sand
    "city": {"top": (80, 80, 90), "bottom": (40, 40, 50)},           # Dark urban
    "space": {"top": (10, 5, 20), "bottom": (40, 10, 60)},           # Dark purple space
    "gradient_blue": {"top": (230, 180, 100), "bottom": (180, 120, 50)},
    "gradient_pink": {"top": (200, 150, 255), "bottom": (180, 100, 220)},
    "white": {"top": (255, 255, 255), "bottom": (240, 240, 240)},
    "green_screen": {"top": (0, 255, 0), "bottom": (0, 200, 0)},
}


def _segment_foreground(frame: np.ndarray) -> np.ndarray:
    """
    Segment the foreground (person) from the background.
    Uses a combination of GrabCut and skin color detection.
    Returns a float mask (0.0 = background, 1.0 = foreground).
    """
    h, w = frame.shape[:2]

    # Initial rectangle for GrabCut (assume person is roughly centered)
    margin_x = int(w * 0.05)
    margin_y = int(h * 0.02)
    rect = (margin_x, margin_y, w - 2 * margin_x, h - 2 * margin_y)

    mask = np.zeros((h, w), np.uint8)
    bg_model = np.zeros((1, 65), np.float64)
    fg_model = np.zeros((1, 65), np.float64)

    try:
        cv2.grabCut(frame, mask, rect, bg_model, fg_model, 5, cv2.GC_INIT_WITH_RECT)
    except cv2.error:
        # Fallback: simple threshold-based segmentation
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        return (binary / 255.0).astype(np.float32)

    # Convert GrabCut mask to binary
    fg_mask = np.where(
        (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 1.0, 0.0
    ).astype(np.float32)

    # Refine with skin color detection for better person segmentation
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    skin_lower = np.array([0, 20, 70], dtype=np.uint8)
    skin_upper = np.array([20, 255, 255], dtype=np.uint8)
    skin_mask = cv2.inRange(hsv, skin_lower, skin_upper)

    skin_lower2 = np.array([170, 20, 70], dtype=np.uint8)
    skin_upper2 = np.array([180, 255, 255], dtype=np.uint8)
    skin_mask2 = cv2.inRange(hsv, skin_lower2, skin_upper2)
    skin_mask = cv2.bitwise_or(skin_mask, skin_mask2)

    # Combine GrabCut and skin detection
    combined = np.maximum(fg_mask, skin_mask.astype(np.float32) / 255.0 * 0.5)

    # Smooth mask edges
    combined = cv2.GaussianBlur(combined, (21, 21), 10)
    combined = np.clip(combined, 0.0, 1.0)

    return combined


def blur_background(frame: np.ndarray, intensity: float = 15.0) -> np.ndarray:
    """
    Blur the background while keeping the foreground sharp.
    """
    fg_mask = _segment_foreground(frame)

    # Apply strong Gaussian blur to background
    kernel_size = int(intensity) * 2 + 1
    blurred = cv2.GaussianBlur(frame, (kernel_size, kernel_size), intensity)

    # Composite: sharp foreground + blurred background
    alpha = np.expand_dims(fg_mask, axis=2)
    result = (frame * alpha + blurred * (1 - alpha)).astype(np.uint8)

    return result


def remove_background(frame: np.ndarray) -> np.ndarray:
    """
    Remove background, returning an RGBA image with transparent background.
    """
    fg_mask = _segment_foreground(frame)

    # Convert to RGBA
    rgba = cv2.cvtColor(frame, cv2.COLOR_BGR2BGRA)

    # Set alpha channel from mask
    alpha = (fg_mask * 255).astype(np.uint8)
    rgba[:, :, 3] = alpha

    return rgba


def replace_background(frame: np.ndarray, scene: str = "blur") -> np.ndarray:
    """
    Replace the background with a preset scene.
    """
    if scene == "blur":
        return blur_background(frame, 25.0)

    fg_mask = _segment_foreground(frame)
    h, w = frame.shape[:2]

    # Create background
    preset = SCENE_PRESETS.get(scene, SCENE_PRESETS["white"])
    if preset is None:
        return blur_background(frame, 25.0)

    background = _create_gradient_bg(w, h, preset["top"], preset["bottom"])

    # Composite
    alpha = np.expand_dims(fg_mask, axis=2)
    result = (frame * alpha + background * (1 - alpha)).astype(np.uint8)

    return result


def _create_gradient_bg(
    w: int, h: int, top_color: tuple, bottom_color: tuple
) -> np.ndarray:
    """Create a vertical gradient background."""
    gradient = np.zeros((h, w, 3), dtype=np.float32)

    for i in range(3):
        gradient[:, :, i] = np.tile(
            np.linspace(top_color[i], bottom_color[i], h, dtype=np.float32).reshape(
                -1, 1
            ),
            (1, w),
        )

    return gradient.astype(np.uint8)
