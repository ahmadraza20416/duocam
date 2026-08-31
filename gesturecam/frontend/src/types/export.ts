/**
 * Export and sharing types for GestureCAM.
 */

export type ExportFormat = "png" | "jpeg" | "webp" | "avif";
export type VideoExportFormat = "mp4" | "webm" | "gif";
export type ExportResolution = "original" | "4k" | "1080p" | "720p" | "custom";

export interface ExportOptions {
  format: ExportFormat;
  resolution: ExportResolution;
  customWidth?: number;
  customHeight?: number;
  quality: number;           // 1-100
  watermark: boolean;
  watermarkText: string;
  watermarkOpacity: number;  // 0-1
  watermarkPosition: WatermarkPosition;
}

export type WatermarkPosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left"
  | "center";

export type ShareMethod = "native" | "clipboard" | "qr" | "download";

export interface ShareData {
  shareUrl: string;
  imageId: string;
  qrData: string;
}

export interface BatchExportRequest {
  imageIds: string[];
  format: ExportFormat;
  quality: number;
  resolution: ExportResolution;
}
