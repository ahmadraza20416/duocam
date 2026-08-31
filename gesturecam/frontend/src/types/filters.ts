/**
 * Filter and effect types for GestureCAM.
 */

export type FilterType =
  | "none"
  | "enhance"
  | "gender_swap"
  | "beauty"
  | "bg_blur"
  | "night_vision";

export type ColorGradingPreset =
  | "none"
  | "vintage"
  | "teal_orange"
  | "noir"
  | "cyberpunk"
  | "pastel"
  | "sunset";

export type ARFilterType =
  | "none"
  | "neon_glow"
  | "matrix_rain"
  | "holographic_hud"
  | "emoji_head";

export type StyleTransferStyle =
  | "oil_painting"
  | "watercolor"
  | "anime"
  | "pencil_sketch"
  | "pop_art"
  | "pixel_art";

export interface BeautySettings {
  enabled: boolean;
  intensity: number;         // 0-1
  skinSmoothing: number;     // 0-1
  eyeBrightening: number;    // 0-1
}

export interface FilterState {
  activeFilter: FilterType;
  colorGrading: ColorGradingPreset;
  arFilter: ARFilterType;
  beauty: BeautySettings;
  filterIntensity: number;   // 0-1, controlled by rotation gesture
}

export interface FilterPreset {
  id: string;
  name: string;
  description: string;
  type: "color_grading" | "ar" | "style" | "ai";
}
