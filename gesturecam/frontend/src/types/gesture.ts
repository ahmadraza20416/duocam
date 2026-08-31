/**
 * Gesture types and interfaces for GestureCAM.
 */

export type GestureType =
  | "THUMBS_UP"
  | "WAVE"
  | "SWIPE_LEFT"
  | "SWIPE_RIGHT"
  | "PINCH"
  | "OPEN_PALM"
  | "FIST"
  | "PEACE"
  | "FINGER_GUN"
  | "ROTATION"
  | "NONE";

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export interface GestureResult {
  gesture: GestureType;
  confidence: number;
  landmarks: LandmarkPoint[][];
  timestamp: number;
}

export interface GestureWorkerMessage {
  type: "FRAME" | "LANDMARKS" | "READY" | "ERROR";
  bitmap?: ImageBitmap;
  timestamp?: number;
  landmarks?: LandmarkPoint[][];
  error?: string;
}

export interface GestureHistoryEntry {
  gesture: GestureType;
  timestamp: number;
  wristPos: LandmarkPoint | null;
}
