"""
Smart Crop module.
Auto-detect subject and crop to optimal composition using rule of thirds.
"""
import logging
import cv2
import numpy as np

logger = logging.getLogger(__name__)


def run_smart_crop(frame: np.ndarray, face_mesh=None) -> np.ndarray:
    """Auto-detect subject and crop to optimal composition."""
    h, w = frame.shape[:2]
    subject_center = _find_subject_center(frame, face_mesh)

    # Target aspect ratio (4:3 for photos)
    target_ratio = 4 / 3
    current_ratio = w / h

    if current_ratio > target_ratio:
        crop_w = int(h * target_ratio)
        crop_h = h
    else:
        crop_w = w
        crop_h = int(w / target_ratio)

    # Position crop to place subject at rule-of-thirds intersection
    thirds_x = crop_w / 3
    thirds_y = crop_h / 3

    # Determine which third intersection is closest
    offset_x = int(subject_center[0] - thirds_x * 2)
    offset_y = int(subject_center[1] - thirds_y)

    offset_x = max(0, min(offset_x, w - crop_w))
    offset_y = max(0, min(offset_y, h - crop_h))

    return frame[offset_y:offset_y + crop_h, offset_x:offset_x + crop_w]


def _find_subject_center(frame: np.ndarray, face_mesh=None) -> tuple[int, int]:
    """Find the center of the main subject."""
    h, w = frame.shape[:2]

    # Try face detection first
    if face_mesh is not None:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_mesh.process(rgb)
        if results.multi_face_landmarks:
            landmarks = results.multi_face_landmarks[0]
            xs = [lm.x * w for lm in landmarks.landmark]
            ys = [lm.y * h for lm in landmarks.landmark]
            return (int(np.mean(xs)), int(np.mean(ys)))

    # Fallback: saliency detection
    saliency = cv2.saliency.StaticSaliencyFineGrained_create()
    success, saliency_map = saliency.computeSaliency(frame)
    if success:
        saliency_map = (saliency_map * 255).astype(np.uint8)
        _, thresh = cv2.threshold(saliency_map, 128, 255, cv2.THRESH_BINARY)
        moments = cv2.moments(thresh)
        if moments["m00"] > 0:
            cx = int(moments["m10"] / moments["m00"])
            cy = int(moments["m01"] / moments["m00"])
            return (cx, cy)

    return (w // 2, h // 2)
