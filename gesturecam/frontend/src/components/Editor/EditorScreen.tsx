/**
 * EditorScreen — AI-powered photo editor with toolbar and canvas.
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { useEditorStore } from "../../store/editorStore";
import { requestAIEdit } from "../../api/editorApi";
import type { AIEditType, EditToolType } from "../../types/editor";
import EditorCanvas from "./EditorCanvas";
import ExportDialog from "./ExportDialog";

const TOOLS: Array<{ id: EditToolType; emoji: string; label: string }> = [
  { id: "adjust", emoji: "🎛️", label: "Adjust" },
  { id: "ai", emoji: "🤖", label: "AI" },
  { id: "crop", emoji: "✂️", label: "Crop" },
  { id: "draw", emoji: "🖌️", label: "Draw" },
  { id: "text", emoji: "📝", label: "Text" },
  { id: "sticker", emoji: "😀", label: "Sticker" },
];

const AI_TOOLS: Array<{ id: AIEditType; emoji: string; label: string }> = [
  { id: "auto_enhance", emoji: "✨", label: "Auto Enhance" },
  { id: "bg_remove", emoji: "🗑️", label: "BG Remove" },
  { id: "bg_replace", emoji: "🌄", label: "BG Replace" },
  { id: "style_transfer", emoji: "🎨", label: "Style Transfer" },
  { id: "super_resolution", emoji: "🔍", label: "Upscale" },
  { id: "object_remove", emoji: "🩹", label: "Object Remove" },
  { id: "relight", emoji: "💡", label: "Relight" },
  { id: "smart_crop", emoji: "📐", label: "Smart Crop" },
];

const ADJUSTMENT_SLIDERS = [
  { key: "brightness", label: "Brightness", min: -100, max: 100 },
  { key: "contrast", label: "Contrast", min: -100, max: 100 },
  { key: "saturation", label: "Saturation", min: -100, max: 100 },
  { key: "temperature", label: "Temperature", min: -100, max: 100 },
  { key: "highlights", label: "Highlights", min: -100, max: 100 },
  { key: "shadows", label: "Shadows", min: -100, max: 100 },
  { key: "sharpness", label: "Sharpness", min: 0, max: 100 },
  { key: "vignette", label: "Vignette", min: 0, max: 100 },
] as const;

export default function EditorScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [showExport, setShowExport] = useState(false);
  const {
    activeTool, setActiveTool, adjustments, setAdjustment,
    isProcessing, setProcessing, reset, setSourceImage,
  } = useEditorStore();

  useEffect(() => {
    if (id) {
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
      // Fetch the actual image URL
      fetch(`${apiUrl}/api/captures/${id}/`)
        .then((r) => r.json())
        .then((data) => setSourceImage(id, data.image_url))
        .catch(console.error);
    }
    return () => reset();
  }, [id, reset, setSourceImage]);

  async function handleAIEdit(editType: AIEditType) {
    if (!id || isProcessing) return;
    setProcessing(true, `Applying ${editType}...`);
    try {
      const result = await requestAIEdit(id, editType);
      setSourceImage(id, result.edited_image_url);
    } catch (err) {
      console.error("AI edit failed:", err);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <motion.div
      className="w-full h-full bg-surface-dark flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Top bar */}
      <header className="glass-strong px-4 py-3 flex items-center justify-between shrink-0">
        <button onClick={() => navigate("/gallery")} className="text-text-muted hover:text-text">
          ← Back
        </button>
        <h1 className="font-bold text-lg">Editor</h1>
        <button onClick={() => setShowExport(true)} className="text-primary font-semibold text-sm">Save</button>
      </header>

      {/* Canvas area */}
      <div className="flex-1 flex items-center justify-center p-4 overflow-hidden relative">
        {isProcessing && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
            <div className="glass p-6 text-center">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-text-muted">{useEditorStore.getState().processingMessage || "Processing..."}</p>
            </div>
          </div>
        )}

        {id ? <EditorCanvas /> : (
          <div className="text-text-muted text-center">
            <p className="text-4xl mb-2">🖼️</p>
            <p>No image selected</p>
          </div>
        )}
      </div>

      {/* Tool panel */}
      <div className="shrink-0 glass-strong border-t border-white/5">
        {/* Active tool panel */}
        <div className="px-4 py-3 max-h-48 overflow-y-auto">
          {activeTool === "adjust" && (
            <div className="space-y-3">
              {ADJUSTMENT_SLIDERS.map((slider) => (
                <div key={slider.key} className="flex items-center gap-3">
                  <span className="text-xs text-text-muted w-24">{slider.label}</span>
                  <input
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    value={adjustments[slider.key]}
                    onChange={(e) => setAdjustment(slider.key, Number(e.target.value))}
                    className="flex-1 accent-primary"
                  />
                  <span className="text-xs font-mono w-8 text-right">{adjustments[slider.key]}</span>
                </div>
              ))}
            </div>
          )}

          {activeTool === "ai" && (
            <div className="grid grid-cols-4 gap-2">
              {AI_TOOLS.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => handleAIEdit(tool.id)}
                  disabled={isProcessing}
                  className="glass p-3 text-center rounded-xl hover:bg-white/10 transition-all disabled:opacity-50"
                >
                  <span className="text-2xl block">{tool.emoji}</span>
                  <span className="text-xs mt-1 block">{tool.label}</span>
                </button>
              ))}
            </div>
          )}

          {activeTool === "crop" && (
            <div className="flex gap-2 justify-center">
              {["Free", "1:1", "4:3", "16:9", "9:16"].map((ratio) => (
                <button key={ratio} className="glass px-4 py-2 text-sm rounded-lg hover:bg-white/10">
                  {ratio}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tool bar */}
        <div className="flex border-t border-white/5">
          {TOOLS.map((tool) => (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id)}
              className={`flex-1 py-3 text-center transition-all ${
                activeTool === tool.id
                  ? "text-primary border-t-2 border-primary"
                  : "text-text-muted hover:text-text"
              }`}
            >
              <span className="text-lg block">{tool.emoji}</span>
              <span className="text-xs">{tool.label}</span>
            </button>
          ))}
        </div>
      </div>

      {showExport && id && (
        <ExportDialog imageId={id} onClose={() => setShowExport(false)} />
      )}
    </motion.div>
  );
}
