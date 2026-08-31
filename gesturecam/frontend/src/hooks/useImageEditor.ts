/**
 * useImageEditor — hook combining internal logic for the EditorScreen.
 */
import { useRef, useEffect, useCallback, useState } from "react";
import { useEditorStore } from "../store/editorStore";
import { applyAdjustments } from "../lib/imageAdjustments";
import { renderLayers } from "../lib/layerCompositor";

export function useImageEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const adjustmentCanvasRef = useRef<HTMLCanvasElement>(document.createElement("canvas"));
  const { adjustments, layers, sourceImageUrl } = useEditorStore();
  const [imageLoaded, setImageLoaded] = useState(false);

  // Load Source Image
  useEffect(() => {
    if (!sourceImageUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      baseImageRef.current = img;
      setImageLoaded(true);
    };
    img.src = sourceImageUrl;
  }, [sourceImageUrl]);

  // Render Pipeline
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const baseImg = baseImageRef.current;
    if (!canvas || !baseImg) return;

    // 1. Apply adjustments to a separate canvas
    applyAdjustments(adjustmentCanvasRef.current, baseImg, adjustments);

    // 2. Render adjustments + layers to main canvas
    renderLayers(canvas, layers, adjustmentCanvasRef.current);
  }, [adjustments, layers]);

  // Re-render when dependencies change
  useEffect(() => {
    if (imageLoaded) {
      render();
    }
  }, [imageLoaded, render]);

  return { canvasRef, render, isLoaded: imageLoaded };
}
