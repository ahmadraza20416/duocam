/**
 * Camera state store — manages stream, zoom, capture, and device selection.
 */
import { create } from "zustand";
import type { CaptureMode } from "../types/frame";

interface CameraState {
  // Stream
  stream: MediaStream | null;
  isReady: boolean;
  error: string | null;
  facingMode: "user" | "environment";

  // Zoom
  zoomLevel: number;
  minZoom: number;
  maxZoom: number;

  // Capture state
  isCapturing: boolean;
  isRecording: boolean;
  captureMode: CaptureMode;
  countdownValue: number | null;
  isFrozen: boolean;

  // Actions
  setStream: (stream: MediaStream | null) => void;
  setReady: (ready: boolean) => void;
  setError: (error: string | null) => void;
  setZoom: (level: number) => void;
  setZoomRange: (min: number, max: number) => void;
  toggleFacingMode: () => void;
  setCaptureMode: (mode: CaptureMode) => void;
  startCountdown: (from: number) => void;
  decrementCountdown: () => void;
  clearCountdown: () => void;
  setCapturing: (capturing: boolean) => void;
  setRecording: (recording: boolean) => void;
  toggleRecording: () => void;
  setFrozen: (frozen: boolean) => void;
  toggleFrozen: () => void;
  reset: () => void;
}

export const useCameraStore = create<CameraState>((set) => ({
  stream: null,
  isReady: false,
  error: null,
  facingMode: "user",
  zoomLevel: 1,
  minZoom: 1,
  maxZoom: 5,
  isCapturing: false,
  isRecording: false,
  captureMode: "single",
  countdownValue: null,
  isFrozen: false,

  setStream: (stream) => set({ stream, isReady: !!stream, error: null }),
  setReady: (isReady) => set({ isReady }),
  setError: (error) => set({ error, isReady: false }),
  setZoom: (level) =>
    set((s) => ({ zoomLevel: Math.max(s.minZoom, Math.min(s.maxZoom, level)) })),
  setZoomRange: (minZoom, maxZoom) => set({ minZoom, maxZoom }),
  toggleFacingMode: () =>
    set((s) => ({
      facingMode: s.facingMode === "user" ? "environment" : "user",
    })),
  setCaptureMode: (captureMode) => set({ captureMode }),
  startCountdown: (from) => set({ countdownValue: from }),
  decrementCountdown: () =>
    set((s) => ({
      countdownValue: s.countdownValue !== null && s.countdownValue > 0
        ? s.countdownValue - 1
        : null,
    })),
  clearCountdown: () => set({ countdownValue: null }),
  setCapturing: (isCapturing) => set({ isCapturing }),
  setRecording: (isRecording) => set({ isRecording }),
  toggleRecording: () => set((s) => ({ isRecording: !s.isRecording })),
  setFrozen: (isFrozen) => set({ isFrozen }),
  toggleFrozen: () => set((s) => ({ isFrozen: !s.isFrozen })),
  reset: () =>
    set({
      stream: null,
      isReady: false,
      error: null,
      zoomLevel: 1,
      isCapturing: false,
      isRecording: false,
      countdownValue: null,
      isFrozen: false,
    }),
}));
