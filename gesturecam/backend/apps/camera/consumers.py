"""
WebSocket consumer for real-time frame processing.
Receives camera frames via binary WebSocket, applies AI filters,
and returns processed frames.
"""
import asyncio
import logging
import struct
import time

import cv2
import numpy as np
from channels.generic.websocket import AsyncWebsocketConsumer

logger = logging.getLogger(__name__)

# Binary protocol message types
MSG_FRAME_REQUEST = 0x01
MSG_FRAME_RESPONSE = 0x02
MSG_FILTER_CHANGE = 0x03
MSG_ERROR = 0xFF

# Binary protocol header:
# Bytes 0-3:   uint32 message type
# Bytes 4-7:   uint32 timestamp (ms)
# Bytes 8-11:  uint32 payload length
# Bytes 12-15: uint8[4] filter flags [enhance, gender_swap, beauty, bg_blur]
# Bytes 16+:   JPEG payload
HEADER_SIZE = 16


class FrameConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer that processes camera frames in real-time.

    Receives binary frames with filter flags, routes to AI models
    via run_in_executor for thread-safe ONNX inference, and returns
    processed frames as binary responses.
    """

    async def connect(self):
        """Accept WebSocket connection and initialize state."""
        await self.accept()
        self.frame_count = 0
        self.last_processed = 0
        self.active_filters = {
            "enhance": False,
            "gender_swap": False,
            "beauty": False,
            "bg_blur": False,
            "color_grade": None,
            "night_vision": False,
        }
        logger.info(f"WebSocket connected: {self.channel_name}")

    async def disconnect(self, close_code):
        """Handle WebSocket disconnection."""
        logger.info(
            f"WebSocket disconnected: {self.channel_name} (code: {close_code})"
        )

    async def receive(self, text_data=None, bytes_data=None):
        """
        Process incoming binary frame data.
        Decodes the binary protocol, applies requested AI filters,
        and sends back the processed frame.
        """
        if bytes_data is None:
            return

        if len(bytes_data) < HEADER_SIZE:
            await self._send_error("Invalid frame: too small")
            return

        try:
            # Decode header
            msg_type = struct.unpack(">I", bytes_data[0:4])[0]
            timestamp = struct.unpack(">I", bytes_data[4:8])[0]
            payload_length = struct.unpack(">I", bytes_data[8:12])[0]
            filter_flags = bytes_data[12:16]

            if msg_type == MSG_FILTER_CHANGE:
                # Update filter state from flags
                self.active_filters["enhance"] = bool(filter_flags[0])
                self.active_filters["gender_swap"] = bool(filter_flags[1])
                self.active_filters["beauty"] = bool(filter_flags[2])
                self.active_filters["bg_blur"] = bool(filter_flags[3])
                logger.debug(f"Filters updated: {self.active_filters}")
                return

            if msg_type != MSG_FRAME_REQUEST:
                await self._send_error(f"Unknown message type: {msg_type}")
                return

            # Extract JPEG payload
            jpeg_bytes = bytes_data[HEADER_SIZE:]
            if len(jpeg_bytes) == 0:
                await self._send_error("Empty frame payload")
                return

            # Update filter flags from header
            self.active_filters["enhance"] = bool(filter_flags[0])
            self.active_filters["gender_swap"] = bool(filter_flags[1])
            self.active_filters["beauty"] = bool(filter_flags[2])
            self.active_filters["bg_blur"] = bool(filter_flags[3])

            # Process frame
            start_time = time.monotonic()

            # Decode JPEG to numpy array
            np_arr = np.frombuffer(jpeg_bytes, np.uint8)
            frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

            if frame is None:
                await self._send_error("Failed to decode frame")
                return

            # Apply filters via thread pool executor (ONNX sessions are thread-safe)
            result = await self._process_frame(frame)

            # Encode result back to JPEG
            encode_params = [cv2.IMWRITE_JPEG_QUALITY, 75]
            _, result_jpeg = cv2.imencode(".jpg", result, encode_params)
            result_bytes = result_jpeg.tobytes()

            processing_ms = int((time.monotonic() - start_time) * 1000)

            # Build response: [msg_type(4)] [echo_timestamp(4)] [processing_ms(4)] [jpeg_payload]
            response = struct.pack(">III", MSG_FRAME_RESPONSE, timestamp, processing_ms)
            response += result_bytes

            await self.send(bytes_data=response)
            self.frame_count += 1

        except Exception as e:
            logger.exception(f"Frame processing error: {e}")
            await self._send_error(str(e))

    async def _process_frame(self, frame: np.ndarray) -> np.ndarray:
        """
        Apply the active filter pipeline to a frame.
        Each filter is run in a thread pool executor for non-blocking operation.
        """
        result = frame
        loop = asyncio.get_event_loop()

        try:
            from apps.ai_models.registry import ModelRegistry

            registry = ModelRegistry.get()

            # Apply filters in pipeline order
            if self.active_filters.get("beauty"):
                result = await loop.run_in_executor(None, registry.beauty, result)

            if self.active_filters.get("enhance") and self.frame_count % 3 == 0:
                result = await loop.run_in_executor(None, registry.enhance, result)
                self.last_processed = self.frame_count

            if self.active_filters.get("bg_blur"):
                result = await loop.run_in_executor(
                    None, registry.blur_background, result
                )

            if self.active_filters.get("gender_swap"):
                result = await loop.run_in_executor(None, registry.gender_swap, result)

            color_grade = self.active_filters.get("color_grade")
            if color_grade:
                result = await loop.run_in_executor(
                    None, registry.color_grade, result, color_grade
                )

            if self.active_filters.get("night_vision"):
                result = await loop.run_in_executor(
                    None, registry.night_vision, result
                )

        except ImportError:
            logger.warning("AI models not available — returning unprocessed frame")
        except Exception as e:
            logger.error(f"Filter pipeline error: {e}")

        return result

    async def _send_error(self, message: str):
        """Send an error response."""
        error_data = message.encode("utf-8")
        response = struct.pack(">III", MSG_ERROR, 0, len(error_data))
        response += error_data
        await self.send(bytes_data=response)
