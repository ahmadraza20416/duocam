/**
 * Editor types for AI editing features.
 */

export type EditToolType =
  | "adjust"
  | "ai"
  | "crop"
  | "draw"
  | "text"
  | "sticker"
  | "layers";

export type AIEditType =
  | "auto_enhance"
  | "bg_remove"
  | "bg_replace"
  | "style_transfer"
  | "object_remove"
  | "super_resolution"
  | "relight"
  | "smart_crop"
  | "gender_swap"
  | "beauty"
  | "color_grade";

export interface AdjustmentValues {
  brightness: number;    // -100 to 100
  contrast: number;      // -100 to 100
  saturation: number;    // -100 to 100
  temperature: number;   // -100 to 100
  highlights: number;    // -100 to 100
  shadows: number;       // -100 to 100
  sharpness: number;     // 0 to 100
  vignette: number;      // 0 to 100
}

export interface EditLayer {
  id: string;
  name: string;
  type: "image" | "text" | "sticker" | "drawing" | "adjustment";
  visible: boolean;
  opacity: number;       // 0-1
  data: unknown;
  order: number;
}

export interface EditHistoryStep {
  id: string;
  action: string;
  timestamp: number;
  thumbnail?: string;
  state: unknown;
}

export interface CropConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  aspectRatio: string | null;  // "1:1", "4:3", "16:9", "9:16", null = free
  flipH: boolean;
  flipV: boolean;
}

export interface DrawBrushConfig {
  size: number;
  color: string;
  opacity: number;
  tool: "pen" | "eraser" | "highlighter";
}

export interface TextOverlayConfig {
  text: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  shadow: boolean;
  x: number;
  y: number;
  rotation: number;
}

export interface InpaintMask {
  points: Array<{ x: number; y: number; radius: number }>;
  width: number;
  height: number;
}
