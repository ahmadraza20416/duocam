"""
Gender Swap inference module.
Uses StarGAN v2 ONNX model with face alignment for face transformation.
"""
import logging

import cv2
import numpy as np

logger = logging.getLogger(__name__)

FACE_SIZE = 256


def run_gender_swap(session, face_mesh, female_style, frame: np.ndarray) -> np.ndarray:
    """
    Run gender swap on a frame.
    1. Detect and align face using MediaPipe
    2. Run StarGAN v2 generator
    3. Blend result back into original frame
    """
    if session is None or face_mesh is None:
        logger.warning("Gender swap model or face mesh not available")
        return frame

    try:
        from .face_aligner import detect_and_align, blend_back

        # Step 1: Detect and align face
        face_crop, affine_matrix, landmarks = detect_and_align(face_mesh, frame)

        if face_crop is None:
            return frame

        # Step 2: Preprocess face for StarGAN v2
        face_tensor = preprocess_face(face_crop)

        # Step 3: Get style vector
        if female_style is not None:
            style = female_style.astype(np.float32)
            if len(style.shape) == 1:
                style = np.expand_dims(style, 0)
        else:
            # Default style vector if not available
            style = np.zeros((1, 64), dtype=np.float32)

        # Step 4: Run generator
        input_name = session.get_inputs()[0].name
        inputs = {input_name: face_tensor}

        # Check if model expects style input
        if len(session.get_inputs()) > 1:
            style_name = session.get_inputs()[1].name
            inputs[style_name] = style

        output_name = session.get_outputs()[0].name
        result = session.run([output_name], inputs)[0]

        # Step 5: Postprocess
        swapped_face = postprocess_face(result)

        # Step 6: Blend back into original frame
        result_frame = blend_back(frame, swapped_face, affine_matrix, landmarks)

        return result_frame

    except Exception as e:
        logger.error(f"Gender swap failed: {e}")
        return frame


def preprocess_face(face: np.ndarray) -> np.ndarray:
    """
    Preprocess aligned face for StarGAN v2.
    - Resize to 256x256
    - Normalize to [-1, 1]
    - Convert to NCHW float32
    """
    face_resized = cv2.resize(face, (FACE_SIZE, FACE_SIZE))
    face_float = face_resized.astype(np.float32) / 127.5 - 1.0
    face_tensor = np.transpose(face_float, (2, 0, 1))
    face_tensor = np.expand_dims(face_tensor, 0)
    return face_tensor


def postprocess_face(output: np.ndarray) -> np.ndarray:
    """
    Postprocess StarGAN v2 output.
    - Remove batch dim
    - Convert NCHW -> HWC
    - Denormalize from [-1, 1] to [0, 255]
    """
    result = output[0]
    result = np.transpose(result, (1, 2, 0))
    result = (result + 1.0) * 127.5
    result = np.clip(result, 0, 255).astype(np.uint8)
    return result
