/**
 * layerCompositor — handles rendering of image layers, text, stickers, and drawings.
 */
import type { EditLayer } from "../types/editor";

export function renderLayers(
  canvas: HTMLCanvasElement,
  layers: EditLayer[],
  baseImage: HTMLImageElement | ImageBitmap | HTMLCanvasElement
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = baseImage.width;
  canvas.height = baseImage.height;

  // Optimization: clear before redrawing
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw base
  ctx.globalAlpha = 1.0;
  ctx.drawImage(baseImage, 0, 0);

  // Draw layers sorted by order
  const sorted = [...layers].sort((a, b) => a.order - b.order);

  sorted.forEach((layer) => {
    if (!layer.visible) return;
    ctx.globalAlpha = layer.opacity;

    if (layer.type === "text") {
      const data = layer.data as { text: string; x: number; y: number; color: string; fontSize: number; font: string; rotation: number; shadow: boolean };
      ctx.save();
      ctx.translate(data.x, data.y);
      ctx.rotate((data.rotation * Math.PI) / 180);
      ctx.font = `${data.fontSize}px ${data.font}`;
      ctx.fillStyle = data.color;
      if (data.shadow) {
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = Math.max(2, data.fontSize * 0.1);
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
      }
      ctx.fillText(data.text, 0, 0);
      ctx.restore();
    } else if (layer.type === "drawing") {
      // drawing data is assumed to be an ImageBitmap or Canvas containing the strokes
      const data = layer.data as ImageBitmap | HTMLCanvasElement;
      ctx.drawImage(data, 0, 0);
    } else if (layer.type === "sticker" || layer.type === "image") {
      const data = layer.data as { image: ImageBitmap; x: number; y: number; width: number; height: number; rotation: number };
      ctx.save();
      ctx.translate(data.x + data.width / 2, data.y + data.height / 2);
      ctx.rotate((data.rotation * Math.PI) / 180);
      ctx.drawImage(data.image, -data.width / 2, -data.height / 2, data.width, data.height);
      ctx.restore();
    }
  });

  ctx.globalAlpha = 1.0;
}
