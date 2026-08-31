/**
 * Gesture state store — tracks current gesture, landmarks, and triggers.
 */
import { create } from "zustand";
import type { GestureType, LandmarkPoint } from "../types/gesture";

interface GestureState {
  currentGesture: GestureType;
  gestureHistory: GestureType[];
  landmarks: LandmarkPoint[][];
  landmarksHistory: LandmarkPoint[][][]; // Cache for motion trails
  confidence: number;
  isReady: boolean;

  // Gesture triggers
  isThumbsUpTriggered: boolean;
  isWaveTriggered: boolean;
  swipeDirection: "LEFT" | "RIGHT" | null;
  pinchLevel: number;           // 0-1
  isFistTriggered: boolean;
  isPeaceTriggered: boolean;
  isFingerGunTriggered: boolean;
  isOpenPalmTriggered: boolean;
  rotationDelta: number;        // degrees per frame

  // Actions
  setGesture: (gesture: GestureType, landmarks: LandmarkPoint[][]) => void;
  setReady: (ready: boolean) => void;
  triggerThumbsUp: () => void;
  triggerWave: () => void;
  triggerOpenPalm: () => void;
  setSwipe: (dir: "LEFT" | "RIGHT" | null) => void;
  setPinchLevel: (level: number) => void;
  triggerFist: () => void;
  triggerPeace: () => void;
  triggerFingerGun: () => void;
  setRotationDelta: (delta: number) => void;
  clearTriggers: () => void;
  reset: () => void;
}

const HISTORY_SIZE = 15; // Shorter history for trails
const GESTURE_HISTORY_SIZE = 30;

export const useGestureStore = create<GestureState>((set) => ({
  currentGesture: "NONE",
  gestureHistory: [],
  landmarks: [],
  landmarksHistory: [],
  confidence: 0,
  isReady: false,
  isThumbsUpTriggered: false,
  isWaveTriggered: false,
  swipeDirection: null,
  pinchLevel: 0,
  isFistTriggered: false,
  isPeaceTriggered: false,
  isFingerGunTriggered: false,
  isOpenPalmTriggered: false,
  rotationDelta: 0,

  setGesture: (gesture, landmarks) =>
    set((s) => ({
      currentGesture: gesture,
      landmarks,
      landmarksHistory: [...s.landmarksHistory.slice(-(HISTORY_SIZE - 1)), landmarks],
      gestureHistory: [...s.gestureHistory.slice(-(GESTURE_HISTORY_SIZE - 1)), gesture],
    })),

  setReady: (isReady) => set({ isReady }),

  triggerThumbsUp: () => set({ isThumbsUpTriggered: true }),
  triggerWave: () => set({ isWaveTriggered: true }),
  setSwipe: (dir) => set({ swipeDirection: dir }),
  setPinchLevel: (level) => set({ pinchLevel: Math.max(0, Math.min(1, level)) }),
  triggerFist: () => set({ isFistTriggered: true }),
  triggerPeace: () => set({ isPeaceTriggered: true }),
  triggerFingerGun: () => set({ isFingerGunTriggered: true }),
  triggerOpenPalm: () => set({ isOpenPalmTriggered: true }),
  setRotationDelta: (delta) => set({ rotationDelta: delta }),

  clearTriggers: () =>
    set({
      isThumbsUpTriggered: false,
      isWaveTriggered: false,
      swipeDirection: null,
      isFistTriggered: false,
      isPeaceTriggered: false,
      isFingerGunTriggered: false,
      isOpenPalmTriggered: false,
      rotationDelta: 0,
    }),

  reset: () =>
    set({
      currentGesture: "NONE",
      gestureHistory: [],
      landmarks: [],
      landmarksHistory: [],
      confidence: 0,
      isReady: false,
      isThumbsUpTriggered: false,
      isWaveTriggered: false,
      swipeDirection: null,
      pinchLevel: 0,
      isFistTriggered: false,
      isPeaceTriggered: false,
      isFingerGunTriggered: false,
      isOpenPalmTriggered: false,
      rotationDelta: 0,
    }),
}));
