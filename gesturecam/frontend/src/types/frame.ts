/**
 * Frame and capture types for GestureCAM.
 */

export type CaptureMode = "single" | "burst" | "booth" | "timelapse" | "quick";

export interface FrameData {
  jpeg: Uint8Array;
  timestamp: number;
  width: number;
  height: number;
}

export interface ProcessedFrame {
  imageData: ImageBitmap | null;
  processingMs: number;
  timestamp: number;
}

export interface CaptureMetadata {
  filterApplied: string;
  gestureTrigger: string;
  captureMode: CaptureMode;
  effectsApplied: string[];
  width: number;
  height: number;
}

export interface CapturedPhoto {
  id: string;
  image: string;
  image_url: string | null;
  thumbnail: string | null;
  thumbnail_url: string | null;
  captured_at: string;
  filter_applied: string;
  gesture_trigger: string;
  capture_mode: CaptureMode;
  width: number;
  height: number;
  file_size_bytes: number;
  effects_applied: string[];
  export_format: string;
  metadata: Record<string, unknown>;
}

export interface RecordedVideo {
  id: string;
  video: string;
  video_url: string | null;
  thumbnail: string | null;
  thumbnail_url: string | null;
  recorded_at: string;
  duration_seconds: number;
  filter_applied: string;
  capture_mode: string;
  file_size_bytes: number;
  effects_applied: string[];
  export_format: string;
  metadata: Record<string, unknown>;
}
