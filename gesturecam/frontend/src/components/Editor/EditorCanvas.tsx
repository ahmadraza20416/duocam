/**
 * EditorCanvas — renders the main editing canvas and handles interactions.
 */
import { useImageEditor } from "../../hooks/useImageEditor";
import { useEditorStore } from "../../store/editorStore";

export default function EditorCanvas() {
  const { canvasRef, isLoaded } = useImageEditor();
  const activeTool = useEditorStore((s) => s.activeTool);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      <canvas
        ref={canvasRef}
        className={`max-w-full max-h-full object-contain rounded-lg shadow-xl shadow-black/50 transition-transform ${
          activeTool === "draw" || activeTool === "text" || activeTool === "sticker" ? "cursor-crosshair" : ""
        }`}
      />
    </div>
  );
}
