/**
 * UI state store — theme, tutorial, sounds, haptics, performance.
 */
import { create } from "zustand";

interface UIState {
  theme: "dark" | "light" | "auto";
  showTutorial: boolean;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  showPerformance: boolean;
  autoSaveEnabled: boolean;
  isFilterMenuOpen: boolean;
  fps: number;
  latency: number;
  inferenceTime: number;
  isFirstVisit: boolean;

  setTheme: (theme: "dark" | "light" | "auto") => void;
  setShowTutorial: (show: boolean) => void;
  toggleSound: () => void;
  toggleHaptic: () => void;
  togglePerformance: () => void;
  toggleAutoSave: () => void;
  toggleFilterMenu: () => void;
  updatePerformanceStats: (fps: number, latency: number, inferenceTime: number) => void;
  setFirstVisit: (v: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: "dark",
  showTutorial: false,
  soundEnabled: true,
  hapticEnabled: true,
  showPerformance: false,
  autoSaveEnabled: false,
  isFilterMenuOpen: false,
  fps: 0,
  latency: 0,
  inferenceTime: 0,
  isFirstVisit: true,

  setTheme: (theme) => set({ theme }),
  setShowTutorial: (showTutorial) => set({ showTutorial }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  toggleHaptic: () => set((s) => ({ hapticEnabled: !s.hapticEnabled })),
  togglePerformance: () => set((s) => ({ showPerformance: !s.showPerformance })),
  toggleAutoSave: () => set((s) => ({ autoSaveEnabled: !s.autoSaveEnabled })),
  toggleFilterMenu: () => set((s) => ({ isFilterMenuOpen: !s.isFilterMenuOpen })),
  updatePerformanceStats: (fps, latency, inferenceTime) =>
    set({ fps, latency, inferenceTime }),
  setFirstVisit: (isFirstVisit) => set({ isFirstVisit }),
}));
