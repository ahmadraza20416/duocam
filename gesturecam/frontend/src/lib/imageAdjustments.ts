/**
 * imageAdjustments — pure functions for applying brightness, contrast, etc. via canvas.
 */
import type { AdjustmentValues } from "../types/editor";

export function applyAdjustments(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement | ImageBitmap,
  adjustments: AdjustmentValues
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = image.width;
  canvas.height = image.height;

  // CSS filters for basic adjustments
  const b = 100 + adjustments.brightness;
  const c = 100 + adjustments.contrast;
  const s = 100 + adjustments.saturation;

  // Temperature (sepia + hue rotation approximation)
  const temp = adjustments.temperature; // -100 to 100
  let filterStr = `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;

  if (temp !== 0) {
    if (temp > 0) {
      // Warm it up
      filterStr += ` sepia(${temp * 0.3}%) hue-rotate(-${temp * 0.15}deg)`;
    } else {
      // Cool it down
      const absTemp = Math.abs(temp);
      filterStr += ` hue-rotate(${absTemp * 0.3}deg) saturate(${100 - absTemp * 0.2}%)`;
    }
  }

  ctx.filter = filterStr;
  ctx.drawImage(image, 0, 0);
  ctx.filter = "none";

  // Advanced: Vignette
  if (adjustments.vignette > 0) {
    const radius = Math.max(canvas.width, canvas.height);
    const gradient = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, radius * 0.4,
      canvas.width / 2, canvas.height / 2, radius * 0.8
    );
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, `rgba(0,0,0,${adjustments.vignette / 100})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Advanced: Shadows/Highlights (approximated with globalCompositeOperation)
  if (adjustments.shadows !== 0 || adjustments.highlights !== 0) {
    const overlayCanvas = document.createElement("canvas");
    overlayCanvas.width = canvas.width;
    overlayCanvas.height = canvas.height;
    const oCtx = overlayCanvas.getContext("2d");
    if (oCtx) {
      oCtx.drawImage(canvas, 0, 0);

      // Simple implementation using blend modes
      if (adjustments.shadows > 0) {
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = adjustments.shadows / 200;
        ctx.drawImage(overlayCanvas, 0, 0);
      } else if (adjustments.shadows < 0) {
        ctx.globalCompositeOperation = "multiply";
        ctx.globalAlpha = Math.abs(adjustments.shadows) / 200;
        ctx.drawImage(overlayCanvas, 0, 0);
      }

      ctx.globalAlpha = 1.0;
      ctx.globalCompositeOperation = "source-over";
    }
  }
}
