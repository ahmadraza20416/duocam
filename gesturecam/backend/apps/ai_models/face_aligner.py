"""
Face alignment module using MediaPipe FaceMesh.
Detects face landmarks, computes affine transform for alignment,
and provides inverse blending for compositing.
"""
import logging
from typing import Optional

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# Standard reference points for 256x256 aligned face
REFERENCE_POINTS = np.float32([
    [90, 110],   # Left eye center
    [166, 110],  # Right eye center
    [128, 160],  # Nose tip
])

# MediaPipe FaceMesh landmark indices
LEFT_EYE_INDICES = [33, 133]      # Inner + outer corners
RIGHT_EYE_INDICES = [362, 263]    # Inner + outer corners
NOSE_TIP_INDEX = 1
MOUTH_CENTER_INDICES = [13, 14]   # Upper + lower lip

# Face oval contour indices for mask generation
FACE_OVAL_INDICES = [
    10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
    397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
    172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
]


class FaceNotDetectedError(Exception):
    """Raised when no face is detected in the frame."""
    pass


def detect_and_align(
    face_mesh, frame: np.ndarray
) -> tuple[Optional[np.ndarray], Optional[np.ndarray], Optional[list]]:
    """
    Detect face using MediaPipe FaceMesh and align to standard template.

    Args:
        face_mesh: MediaPipe FaceMesh instance
        frame: BGR input frame

    Returns:
        (aligned_face_256x256, affine_transform_matrix, face_landmarks)
        Returns (None, None, None) if no face detected.
    """
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = face_mesh.process(rgb_frame)

    if not results.multi_face_landmarks:
        return None, None, None

    landmarks = results.multi_face_landmarks[0]
    h, w = frame.shape[:2]

    # Extract key points
    def get_point(idx):
        lm = landmarks.landmark[idx]
        return np.array([lm.x * w, lm.y * h])

    # Eye centers (average of inner and outer corners)
    left_eye = (get_point(LEFT_EYE_INDICES[0]) + get_point(LEFT_EYE_INDICES[1])) / 2
    right_eye = (get_point(RIGHT_EYE_INDICES[0]) + get_point(RIGHT_EYE_INDICES[1])) / 2
    nose_tip = get_point(NOSE_TIP_INDEX)

    source_points = np.float32([left_eye, right_eye, nose_tip])

    # Compute affine transform
    affine_matrix = cv2.getAffineTransform(source_points, REFERENCE_POINTS)

    # Warp face to aligned 256x256
    aligned_face = cv2.warpAffine(
        frame, affine_matrix, (256, 256),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_REFLECT_101,
    )

    return aligned_face, affine_matrix, landmarks


def blend_back(
    original: np.ndarray,
    swapped_face: np.ndarray,
    affine_matrix: np.ndarray,
    landmarks,
) -> np.ndarray:
    """
    Inverse-warp the swapped face back into the original frame and blend seamlessly.

    Uses cv2.seamlessClone for natural blending with a face contour mask.
    """
    h, w = original.shape[:2]

    # Compute inverse affine transform
    inv_matrix = cv2.invertAffineTransform(affine_matrix)

    # Warp swapped face back to original frame coordinates
    warped_face = cv2.warpAffine(
        swapped_face, inv_matrix, (w, h),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(0, 0, 0),
    )

    # Build face mask from oval landmarks
    mask = np.zeros((h, w), dtype=np.uint8)

    if landmarks is not None:
        face_points = []
        for idx in FACE_OVAL_INDICES:
            lm = landmarks.landmark[idx]
            face_points.append([int(lm.x * w), int(lm.y * h)])

        face_points = np.array(face_points, dtype=np.int32)
        cv2.fillConvexPoly(mask, face_points, 255)

        # Feather mask edges for smoother blending
        mask = cv2.GaussianBlur(mask, (15, 15), 10)
    else:
        # Fallback: use the non-zero region of warped face
        gray = cv2.cvtColor(warped_face, cv2.COLOR_BGR2GRAY)
        mask = (gray > 10).astype(np.uint8) * 255
        mask = cv2.erode(mask, np.ones((5, 5), np.uint8), iterations=2)
        mask = cv2.GaussianBlur(mask, (21, 21), 10)

    # Find center for seamless clone
    moments = cv2.moments(mask)
    if moments["m00"] > 0:
        cx = int(moments["m10"] / moments["m00"])
        cy = int(moments["m01"] / moments["m00"])
    else:
        cx, cy = w // 2, h // 2

    # Ensure mask is binary for seamlessClone
    binary_mask = (mask > 128).astype(np.uint8) * 255

    try:
        result = cv2.seamlessClone(
            warped_face, original, binary_mask, (cx, cy), cv2.NORMAL_CLONE
        )
    except cv2.error:
        # Fallback: alpha blending
        alpha = mask.astype(np.float32) / 255.0
        alpha = np.expand_dims(alpha, axis=2)
        result = (warped_face * alpha + original * (1 - alpha)).astype(np.uint8)

    return result
