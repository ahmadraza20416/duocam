/**
 * exportUtils — helper to export the final composited image.
 */
import type { ExportFormat, ExportResolution, WatermarkPosition } from "../types/export";

const RESOLUTIONS: Record<ExportResolution, { w: number; h: number } | null> = {
  original: null,
  "4k": { w: 3840, h: 2160 },
  "1080p": { w: 1920, h: 1080 },
  "720p": { w: 1280, h: 720 },
  custom: null,
};

export async function processExport(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  resolution: ExportResolution,
  quality: number,
  watermarkSettings: { enabled: boolean; text: string; opacity: number; position: WatermarkPosition },
  customSize?: { w: number; h: number }
): Promise<Blob> {
  const exportCanvas = document.createElement("canvas");
  const ctx = exportCanvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get context");

  // Determine target size
  let targetW = canvas.width;
  let targetH = canvas.height;

  if (resolution === "custom" && customSize) {
    targetW = customSize.w;
    targetH = customSize.h;
  } else if (resolution !== "original") {
    const target = RESOLUTIONS[resolution];
    if (target) {
      const aspect = canvas.width / canvas.height;
      targetW = target.w;
      targetH = Math.round(target.w / aspect);
      if (targetH > target.h) {
        targetH = target.h;
        targetW = Math.round(target.h * aspect);
      }
    }
  }

  exportCanvas.width = targetW;
  exportCanvas.height = targetH;
  ctx.drawImage(canvas, 0, 0, targetW, targetH);

  // Apply Watermark
  if (watermarkSettings.enabled && watermarkSettings.text) {
    ctx.font = `bold ${Math.max(16, targetW * 0.03)}px Inter, sans-serif`;
    ctx.fillStyle = `rgba(255, 255, 255, ${watermarkSettings.opacity})`;
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 4;

    const metrics = ctx.measureText(watermarkSettings.text);
    const textW = metrics.width;
    const textH = parseInt(ctx.font, 10);
    const padding = targetW * 0.02;

    let wx = padding;
    let wy = padding + textH;
    const pos = watermarkSettings.position;

    if (pos.includes("right")) wx = targetW - textW - padding;
    if (pos.includes("bottom")) wy = targetH - padding;
    if (pos === "center") {
      wx = (targetW - textW) / 2;
      wy = (targetH + textH) / 2;
    }

    ctx.fillText(watermarkSettings.text, wx, wy);
  }

  // Convert to Blob
  return new Promise((resolve, reject) => {
    const mimeType = format === "png" ? "image/png" : format === "webp" ? "image/webp" : format === "avif" ? "image/avif" : "image/jpeg";
    exportCanvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      mimeType,
      quality / 100
    );
  });
}
