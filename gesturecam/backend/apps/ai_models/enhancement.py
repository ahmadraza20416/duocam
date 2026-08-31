"""
Image Enhancement inference module.
Uses MIRNet-Lite ONNX model for real-time image enhancement.
"""
import logging

import cv2
import numpy as np

logger = logging.getLogger(__name__)

INPUT_SIZE = (256, 256)


def preprocess(frame: np.ndarray) -> tuple[np.ndarray, tuple[int, int]]:
    """
    Preprocess frame for enhancement model.
    - Resize to 256x256
    - Normalize to [0, 1]
    - Add batch dimension
    - Convert to float32 NCHW format
    """
    original_size = (frame.shape[1], frame.shape[0])
    resized = cv2.resize(frame, INPUT_SIZE, interpolation=cv2.INTER_LINEAR)
    normalized = resized.astype(np.float32) / 255.0
    # HWC -> CHW -> NCHW
    tensor = np.transpose(normalized, (2, 0, 1))
    tensor = np.expand_dims(tensor, axis=0)
    return tensor, original_size


def postprocess(output: np.ndarray, original_size: tuple[int, int]) -> np.ndarray:
    """
    Postprocess enhancement model output.
    - Remove batch dimension
    - Convert NCHW -> HWC
    - Clip to [0, 1] and denormalize
    - Resize back to original size
    - Convert to uint8
    """
    result = output[0]  # Remove batch dim
    result = np.transpose(result, (1, 2, 0))  # CHW -> HWC
    result = np.clip(result, 0.0, 1.0)
    result = (result * 255.0).astype(np.uint8)
    result = cv2.resize(result, original_size, interpolation=cv2.INTER_LINEAR)
    return result


def run_enhancement(session, frame: np.ndarray) -> np.ndarray:
    """
    Run the enhancement model on a frame.
    Falls back to OpenCV-based enhancement if no ONNX session is available.
    """
    if session is None:
        return fallback_enhance(frame)

    try:
        tensor, original_size = preprocess(frame)
        input_name = session.get_inputs()[0].name
        output_name = session.get_outputs()[0].name

        result = session.run([output_name], {input_name: tensor})[0]
        return postprocess(result, original_size)
    except Exception as e:
        logger.error(f"Enhancement inference failed: {e}")
        return fallback_enhance(frame)


def fallback_enhance(frame: np.ndarray) -> np.ndarray:
    """
    Fallback enhancement using OpenCV when ONNX model is unavailable.
    Applies CLAHE (Contrast Limited Adaptive Histogram Equalization),
    sharpening, and slight saturation boost.
    """
    # Convert to LAB color space
    lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)

    # Apply CLAHE to L channel for contrast enhancement
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced_l = clahe.apply(l_channel)

    # Merge and convert back
    enhanced_lab = cv2.merge([enhanced_l, a_channel, b_channel])
    enhanced = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)

    # Sharpen
    kernel = np.array([[-0.5, -0.5, -0.5], [-0.5, 5, -0.5], [-0.5, -0.5, -0.5]])
    enhanced = cv2.filter2D(enhanced, -1, kernel)

    # Slight saturation boost
    hsv = cv2.cvtColor(enhanced, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.15, 0, 255)
    hsv = hsv.astype(np.uint8)
    enhanced = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)

    return enhanced
