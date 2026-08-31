/**
 * Editor state store — manages edit layers, history, tools, and adjustments.
 */
import { create } from "zustand";
import type {
  EditToolType,
  AdjustmentValues,
  EditLayer,
  EditHistoryStep,
  CropConfig,
  DrawBrushConfig,
} from "../types/editor";

interface EditorState {
  isEditing: boolean;
  activeTool: EditToolType;
  sourceImageId: string | null;
  sourceImageUrl: string | null;

  // Adjustments
  adjustments: AdjustmentValues;

  // Layers
  layers: EditLayer[];

  // History (undo/redo)
  history: EditHistoryStep[];
  historyIndex: number;

  // Crop
  crop: CropConfig;

  // Draw
  brush: DrawBrushConfig;
  isDrawing: boolean;

  // AI processing
  isProcessing: boolean;
  processingMessage: string;

  // Actions
  setEditing: (editing: boolean) => void;
  setActiveTool: (tool: EditToolType) => void;
  setSourceImage: (id: string, url: string) => void;
  setAdjustment: (key: keyof AdjustmentValues, value: number) => void;
  resetAdjustments: () => void;
  addLayer: (layer: EditLayer) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, data: Partial<EditLayer>) => void;
  reorderLayers: (layers: EditLayer[]) => void;
  pushHistory: (step: EditHistoryStep) => void;
  undo: () => void;
  redo: () => void;
  setCrop: (crop: Partial<CropConfig>) => void;
  setBrush: (brush: Partial<DrawBrushConfig>) => void;
  setDrawing: (drawing: boolean) => void;
  setProcessing: (processing: boolean, message?: string) => void;
  reset: () => void;
}

const DEFAULT_ADJUSTMENTS: AdjustmentValues = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 0,
  vignette: 0,
};

const DEFAULT_CROP: CropConfig = {
  x: 0, y: 0, width: 100, height: 100,
  rotation: 0, aspectRatio: null, flipH: false, flipV: false,
};

const DEFAULT_BRUSH: DrawBrushConfig = {
  size: 5, color: "#ffffff", opacity: 1, tool: "pen",
};

export const useEditorStore = create<EditorState>((set) => ({
  isEditing: false,
  activeTool: "adjust",
  sourceImageId: null,
  sourceImageUrl: null,
  adjustments: { ...DEFAULT_ADJUSTMENTS },
  layers: [],
  history: [],
  historyIndex: -1,
  crop: { ...DEFAULT_CROP },
  brush: { ...DEFAULT_BRUSH },
  isDrawing: false,
  isProcessing: false,
  processingMessage: "",

  setEditing: (isEditing) => set({ isEditing }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setSourceImage: (id, url) => set({ sourceImageId: id, sourceImageUrl: url }),
  setAdjustment: (key, value) =>
    set((s) => ({ adjustments: { ...s.adjustments, [key]: value } })),
  resetAdjustments: () => set({ adjustments: { ...DEFAULT_ADJUSTMENTS } }),
  addLayer: (layer) => set((s) => ({ layers: [...s.layers, layer] })),
  removeLayer: (id) =>
    set((s) => ({ layers: s.layers.filter((l) => l.id !== id) })),
  updateLayer: (id, data) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, ...data } : l)),
    })),
  reorderLayers: (layers) => set({ layers }),
  pushHistory: (step) =>
    set((s) => ({
      history: [...s.history.slice(0, s.historyIndex + 1), step],
      historyIndex: s.historyIndex + 1,
    })),
  undo: () =>
    set((s) => ({
      historyIndex: Math.max(-1, s.historyIndex - 1),
    })),
  redo: () =>
    set((s) => ({
      historyIndex: Math.min(s.history.length - 1, s.historyIndex + 1),
    })),
  setCrop: (crop) => set((s) => ({ crop: { ...s.crop, ...crop } })),
  setBrush: (brush) => set((s) => ({ brush: { ...s.brush, ...brush } })),
  setDrawing: (isDrawing) => set({ isDrawing }),
  setProcessing: (isProcessing, processingMessage = "") =>
    set({ isProcessing, processingMessage }),
  reset: () =>
    set({
      isEditing: false,
      activeTool: "adjust",
      sourceImageId: null,
      sourceImageUrl: null,
      adjustments: { ...DEFAULT_ADJUSTMENTS },
      layers: [],
      history: [],
      historyIndex: -1,
      crop: { ...DEFAULT_CROP },
      brush: { ...DEFAULT_BRUSH },
      isDrawing: false,
      isProcessing: false,
      processingMessage: "",
    }),
}));
