/**
 * Binary WebSocket protocol for frame streaming.
 *
 * Client → Server:
 *   Bytes 0-3:   uint32 message type
 *   Bytes 4-7:   uint32 timestamp (ms)
 *   Bytes 8-11:  uint32 payload length
 *   Bytes 12-15: uint8[4] filter flags [enhance, gender_swap, beauty, bg_blur]
 *   Bytes 16+:   JPEG payload
 *
 * Server → Client:
 *   Bytes 0-3:   uint32 message type (FRAME_RESPONSE = 0x02)
 *   Bytes 4-7:   uint32 echo timestamp
 *   Bytes 8-11:  uint32 processing_ms
 *   Bytes 12+:   JPEG payload
 */

export const MSG_TYPES = {
  FRAME_REQUEST: 0x01,
  FRAME_RESPONSE: 0x02,
  FILTER_CHANGE: 0x03,
  ERROR: 0xff,
} as const;

export const HEADER_SIZE = 16;
export const RESPONSE_HEADER_SIZE = 12;

export function encodeFrameRequest(
  jpegBytes: Uint8Array,
  filters: { enhance: boolean; genderSwap: boolean; beauty: boolean; bgBlur: boolean },
  timestamp: number
): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER_SIZE + jpegBytes.byteLength);
  const view = new DataView(buffer);

  // Message type
  view.setUint32(0, MSG_TYPES.FRAME_REQUEST, false);
  // Timestamp
  view.setUint32(4, timestamp >>> 0, false);
  // Payload length
  view.setUint32(8, jpegBytes.byteLength, false);
  // Filter flags
  view.setUint8(12, filters.enhance ? 1 : 0);
  view.setUint8(13, filters.genderSwap ? 1 : 0);
  view.setUint8(14, filters.beauty ? 1 : 0);
  view.setUint8(15, filters.bgBlur ? 1 : 0);

  // JPEG payload
  new Uint8Array(buffer, HEADER_SIZE).set(jpegBytes);

  return buffer;
}

export function encodeFilterChange(
  filters: { enhance: boolean; genderSwap: boolean; beauty: boolean; bgBlur: boolean }
): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER_SIZE);
  const view = new DataView(buffer);

  view.setUint32(0, MSG_TYPES.FILTER_CHANGE, false);
  view.setUint32(4, 0, false);
  view.setUint32(8, 0, false);
  view.setUint8(12, filters.enhance ? 1 : 0);
  view.setUint8(13, filters.genderSwap ? 1 : 0);
  view.setUint8(14, filters.beauty ? 1 : 0);
  view.setUint8(15, filters.bgBlur ? 1 : 0);

  return buffer;
}

export interface FrameResponse {
  jpegBytes: Uint8Array;
  processingMs: number;
  echoTimestamp: number;
}

export function decodeFrameResponse(buffer: ArrayBuffer): FrameResponse | null {
  if (buffer.byteLength < RESPONSE_HEADER_SIZE) return null;

  const view = new DataView(buffer);
  const msgType = view.getUint32(0, false);

  if (msgType === MSG_TYPES.ERROR) {
    const errorBytes = new Uint8Array(buffer, RESPONSE_HEADER_SIZE);
    const errorMsg = new TextDecoder().decode(errorBytes);
    console.error("[WS] Server error:", errorMsg);
    return null;
  }

  if (msgType !== MSG_TYPES.FRAME_RESPONSE) return null;

  return {
    echoTimestamp: view.getUint32(4, false),
    processingMs: view.getUint32(8, false),
    jpegBytes: new Uint8Array(buffer, RESPONSE_HEADER_SIZE),
  };
}
