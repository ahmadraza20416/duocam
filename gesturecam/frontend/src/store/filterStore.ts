/**
 * Filter state store — manages active filters, beauty settings, color grading, AR filters.
 */
import { create } from "zustand";
import type {
  FilterType,
  ColorGradingPreset,
  ARFilterType,
  BeautySettings,
} from "../types/filters";

interface FilterStoreState {
  activeFilter: FilterType;
  colorGrading: ColorGradingPreset;
  arFilter: ARFilterType;
  beauty: BeautySettings;
  filterIntensity: number;

  setActiveFilter: (filter: FilterType) => void;
  toggleFilter: (filter: FilterType) => void;
  setColorGrading: (preset: ColorGradingPreset) => void;
  setARFilter: (filter: ARFilterType) => void;
  setBeauty: (settings: Partial<BeautySettings>) => void;
  setFilterIntensity: (intensity: number) => void;
  resetFilters: () => void;
}

const DEFAULT_BEAUTY: BeautySettings = {
  enabled: false,
  intensity: 0.5,
  skinSmoothing: 0.5,
  eyeBrightening: 0.3,
};

export const useFilterStore = create<FilterStoreState>((set) => ({
  activeFilter: "none",
  colorGrading: "none",
  arFilter: "none",
  beauty: { ...DEFAULT_BEAUTY },
  filterIntensity: 0.5,

  setActiveFilter: (filter) => set({ activeFilter: filter }),
  toggleFilter: (filter) =>
    set((s) => ({
      activeFilter: s.activeFilter === filter ? "none" : filter,
    })),
  setColorGrading: (preset) => set({ colorGrading: preset }),
  setARFilter: (filter) => set({ arFilter: filter }),
  setBeauty: (settings) =>
    set((s) => ({ beauty: { ...s.beauty, ...settings } })),
  setFilterIntensity: (intensity) =>
    set({ filterIntensity: Math.max(0, Math.min(1, intensity)) }),
  resetFilters: () =>
    set({
      activeFilter: "none",
      colorGrading: "none",
      arFilter: "none",
      beauty: { ...DEFAULT_BEAUTY },
      filterIntensity: 0.5,
    }),
}));
