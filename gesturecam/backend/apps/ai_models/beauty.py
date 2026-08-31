"""
Beauty mode and portrait relighting module.
Implements skin smoothing, eye brightening, and adjustable relighting.
"""
import logging

import cv2
import numpy as np

logger = logging.getLogger(__name__)


def run_beauty(face_mesh, frame: np.ndarray, intensity: float = 0.5, **kwargs) -> np.ndarray:
    """
    Apply beauty mode to a frame.
    - Skin smoothing via bilateral filter guided by face region
    - Eye brightening
    - Subtle skin tone warming

    Args:
        face_mesh: MediaPipe FaceMesh instance
        frame: BGR input frame
        intensity: 0.0 (off) to 1.0 (max), default 0.5
    """
    if face_mesh is None or intensity <= 0:
        return frame

    try:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_mesh.process(rgb)

        if not results.multi_face_landmarks:
            return frame

        result = frame.copy()
        h, w = frame.shape[:2]
        landmarks = results.multi_face_landmarks[0]

        # Create face region mask
        face_mask = _create_face_mask(landmarks, w, h)

        # Skin smoothing
        result = _smooth_skin(result, face_mask, intensity)

        # Eye brightening
        result = _brighten_eyes(result, landmarks, w, h, intensity)

        # Subtle skin tone warming
        result = _warm_skin_tone(result, face_mask, intensity * 0.3)

        return result

    except Exception as e:
        logger.error(f"Beauty mode failed: {e}")
        return frame


def _create_face_mask(landmarks, w: int, h: int) -> np.ndarray:
    """Create a soft mask of the face region from landmarks."""
    # Face oval indices
    oval_indices = [
        10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
        397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
        172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
    ]
    points = []
    for idx in oval_indices:
        lm = landmarks.landmark[idx]
        points.append([int(lm.x * w), int(lm.y * h)])

    mask = np.zeros((h, w), dtype=np.uint8)
    cv2.fillConvexPoly(mask, np.array(points, dtype=np.int32), 255)
    mask = cv2.GaussianBlur(mask, (31, 31), 15)
    return mask


def _smooth_skin(frame: np.ndarray, mask: np.ndarray, intensity: float) -> np.ndarray:
    """Apply bilateral filter for skin smoothing, controlled by mask."""
    d = int(9 + intensity * 12)
    sigma_color = 50 + intensity * 75
    sigma_space = 50 + intensity * 75

    smoothed = cv2.bilateralFilter(frame, d, sigma_color, sigma_space)

    # Blend smoothed version with original using mask
    alpha = (mask.astype(np.float32) / 255.0 * intensity)
    alpha = np.expand_dims(alpha, axis=2)
    result = (smoothed * alpha + frame * (1 - alpha)).astype(np.uint8)

    return result


def _brighten_eyes(
    frame: np.ndarray, landmarks, w: int, h: int, intensity: float
) -> np.ndarray:
    """Brighten the eye region using landmark-guided masking."""
    # Eye landmark indices (iris area)
    left_eye_indices = [33, 7, 163, 144, 145, 153, 154, 155, 133,
                        173, 157, 158, 159, 160, 161, 246]
    right_eye_indices = [362, 382, 381, 380, 374, 373, 390, 249,
                         263, 466, 388, 387, 386, 385, 384, 398]

    result = frame.copy()

    for eye_indices in [left_eye_indices, right_eye_indices]:
        points = []
        for idx in eye_indices:
            lm = landmarks.landmark[idx]
            points.append([int(lm.x * w), int(lm.y * h)])

        eye_mask = np.zeros((h, w), dtype=np.uint8)
        cv2.fillPoly(eye_mask, [np.array(points, dtype=np.int32)], 255)
        eye_mask = cv2.GaussianBlur(eye_mask, (7, 7), 3)

        # Brighten using addWeighted
        brightened = cv2.convertScaleAbs(result, alpha=1.0 + 0.2 * intensity, beta=10 * intensity)
        alpha = (eye_mask.astype(np.float32) / 255.0)
        alpha = np.expand_dims(alpha, axis=2)
        result = (brightened * alpha + result * (1 - alpha)).astype(np.uint8)

    return result


def _warm_skin_tone(frame: np.ndarray, mask: np.ndarray, intensity: float) -> np.ndarray:
    """Add subtle warm tone to skin areas."""
    if intensity <= 0:
        return frame

    result = frame.copy()
    # Increase red/yellow slightly in masked region
    hsv = cv2.cvtColor(result, cv2.COLOR_BGR2HSV).astype(np.float32)

    alpha = mask.astype(np.float32) / 255.0 * intensity
    hsv[:, :, 0] = np.clip(hsv[:, :, 0] - alpha * 3, 0, 179)   # Shift hue slightly toward warm
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] + alpha * 10, 0, 255)   # Slight saturation boost

    hsv = hsv.astype(np.uint8)
    result = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)

    return result


def run_relight(face_mesh, frame: np.ndarray, direction: str = "front") -> np.ndarray:
    """
    Apply portrait relighting effect.
    Simulates directional lighting using face landmarks and gradient masks.

    Directions: front, left, right, top, bottom, warm, cool, dramatic
    """
    if face_mesh is None:
        return frame

    try:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_mesh.process(rgb)

        if not results.multi_face_landmarks:
            return frame

        result = frame.copy()
        h, w = frame.shape[:2]
        landmarks = results.multi_face_landmarks[0]

        # Get face center
        face_mask = _create_face_mask(landmarks, w, h)

        # Create directional light gradient
        light_map = _create_light_gradient(w, h, direction)

        # Apply light map to face region
        light_alpha = (face_mask.astype(np.float32) / 255.0)
        light_effect = (light_map * light_alpha)
        light_effect = np.expand_dims(light_effect, axis=2)

        # Blend
        result = np.clip(
            result.astype(np.float32) * (1.0 + light_effect * 0.5),
            0, 255
        ).astype(np.uint8)

        return result

    except Exception as e:
        logger.error(f"Relighting failed: {e}")
        return frame


def _create_light_gradient(w: int, h: int, direction: str) -> np.ndarray:
    """Create a directional light gradient map."""
    gradient = np.zeros((h, w), dtype=np.float32)

    if direction == "left":
        gradient = np.tile(np.linspace(0.5, -0.3, w, dtype=np.float32), (h, 1))
    elif direction == "right":
        gradient = np.tile(np.linspace(-0.3, 0.5, w, dtype=np.float32), (h, 1))
    elif direction == "top":
        gradient = np.tile(
            np.linspace(0.5, -0.3, h, dtype=np.float32).reshape(-1, 1), (1, w)
        )
    elif direction == "bottom":
        gradient = np.tile(
            np.linspace(-0.3, 0.5, h, dtype=np.float32).reshape(-1, 1), (1, w)
        )
    elif direction == "warm":
        gradient = np.ones((h, w), dtype=np.float32) * 0.15
    elif direction == "cool":
        gradient = np.ones((h, w), dtype=np.float32) * -0.1
    elif direction == "dramatic":
        # Side lighting with strong falloff
        x = np.linspace(-1, 1, w, dtype=np.float32)
        gradient = np.tile(np.abs(x) * 0.4 - 0.2, (h, 1))
    else:  # front
        # Centered radial light
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        cx, cy = w / 2, h / 2
        dist = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
        max_dist = np.sqrt(cx ** 2 + cy ** 2)
        gradient = 0.3 * (1.0 - dist / max_dist)

    return gradient
