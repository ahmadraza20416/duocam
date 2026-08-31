/**
 * Export state store — manages export format, resolution, quality, watermark, batch.
 */
import { create } from "zustand";
import type {
  ExportFormat,
  ExportResolution,
  WatermarkPosition,
} from "../types/export";

interface ExportState {
  format: ExportFormat;
  resolution: ExportResolution;
  customWidth: number;
  customHeight: number;
  quality: number;
  watermark: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  watermarkPosition: WatermarkPosition;
  batchSelection: string[];
  isExporting: boolean;

  setFormat: (format: ExportFormat) => void;
  setResolution: (resolution: ExportResolution) => void;
  setCustomSize: (width: number, height: number) => void;
  setQuality: (quality: number) => void;
  setWatermark: (enabled: boolean) => void;
  setWatermarkText: (text: string) => void;
  setWatermarkOpacity: (opacity: number) => void;
  setWatermarkPosition: (position: WatermarkPosition) => void;
  toggleBatchItem: (id: string) => void;
  clearBatchSelection: () => void;
  setExporting: (exporting: boolean) => void;
  reset: () => void;
}

export const useExportStore = create<ExportState>((set) => ({
  format: "png",
  resolution: "original",
  customWidth: 1920,
  customHeight: 1080,
  quality: 90,
  watermark: false,
  watermarkText: "GestureCAM",
  watermarkOpacity: 0.3,
  watermarkPosition: "bottom-right",
  batchSelection: [],
  isExporting: false,

  setFormat: (format) => set({ format }),
  setResolution: (resolution) => set({ resolution }),
  setCustomSize: (customWidth, customHeight) => set({ customWidth, customHeight }),
  setQuality: (quality) => set({ quality: Math.max(1, Math.min(100, quality)) }),
  setWatermark: (watermark) => set({ watermark }),
  setWatermarkText: (watermarkText) => set({ watermarkText }),
  setWatermarkOpacity: (watermarkOpacity) => set({ watermarkOpacity }),
  setWatermarkPosition: (watermarkPosition) => set({ watermarkPosition }),
  toggleBatchItem: (id) =>
    set((s) => ({
      batchSelection: s.batchSelection.includes(id)
        ? s.batchSelection.filter((i) => i !== id)
        : [...s.batchSelection, id],
    })),
  clearBatchSelection: () => set({ batchSelection: [] }),
  setExporting: (isExporting) => set({ isExporting }),
  reset: () =>
    set({
      format: "png",
      resolution: "original",
      quality: 90,
      watermark: false,
      batchSelection: [],
      isExporting: false,
    }),
}));
