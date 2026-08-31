/**
 * ExportDialog — modal allowing users to configure and trigger export/sharing.
 */
import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useExportStore } from "../../store/exportStore";
import { exportImage, createShareLink } from "../../api/exportApi";
import type { ExportFormat, ExportResolution, WatermarkPosition } from "../../types/export";

interface ExportDialogProps {
  imageId: string;
  onClose: () => void;
}

export default function ExportDialog({ imageId, onClose }: ExportDialogProps) {
  const {
    format, resolution, quality, watermark, watermarkText, watermarkPosition, isExporting,
    setFormat, setResolution, setQuality, setWatermark, setWatermarkText, setWatermarkPosition, setExporting, reset
  } = useExportStore();

  useEffect(() => {
    return () => reset();
  }, [reset]);

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await exportImage(imageId, {
        format, resolution, quality, watermark, watermarkText, watermarkOpacity: 0.3, watermarkPosition
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gesturecam_export_${Date.now()}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      onClose();
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyLink() {
    setExporting(true);
    try {
      const { shareUrl } = await createShareLink(imageId);
      await navigator.clipboard.writeText(shareUrl);
      alert("Link copied to clipboard!");
    } catch (err) {
      console.error("Share failed:", err);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="glass-strong w-full max-w-sm overflow-hidden"
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h2 className="font-semibold text-lg">Export Options</h2>
            <button onClick={onClose} className="text-text-muted hover:text-text">✕</button>
          </div>

          <div className="p-4 space-y-4">
            {/* Format */}
            <div>
              <label className="text-sm font-medium text-text-muted mb-2 block">Format</label>
              <div className="flex gap-2">
                {(["png", "jpeg", "webp"] as ExportFormat[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`flex-1 py-1.5 rounded text-sm transition-all ${format === f ? "bg-primary text-white" : "bg-white/5 hover:bg-white/10"}`}
                  >
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality (JPEG/WebP only) */}
            {format !== "png" && (
              <div>
                <label className="text-sm font-medium text-text-muted mb-2 flex justify-between">
                  <span>Quality</span>
                  <span>{quality}%</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
            )}

            {/* Resolution */}
            <div>
              <label className="text-sm font-medium text-text-muted mb-2 block">Resolution</label>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value as ExportResolution)}
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value="original">Original</option>
                <option value="4k">4K (3840×2160)</option>
                <option value="1080p">1080p (1920×1080)</option>
                <option value="720p">720p (1280×720)</option>
              </select>
            </div>

            {/* Watermark */}
            <div className="pt-2 border-t border-white/5 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} className="accent-primary" />
                <span className="text-sm font-medium">Add Watermark</span>
              </label>

              {watermark && (
                <div className="grid grid-cols-2 gap-3 pl-6">
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="col-span-2 bg-white/5 border border-white/10 rounded px-3 py-1.5 text-sm"
                    placeholder="Watermark text"
                  />
                  <select
                    value={watermarkPosition}
                    onChange={(e) => setWatermarkPosition(e.target.value as WatermarkPosition)}
                    className="col-span-2 bg-white/5 border border-white/10 rounded px-3 py-1.5 text-sm"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="center">Center</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 border-t border-white/5 flex gap-2">
            <button
              onClick={handleCopyLink}
              disabled={isExporting}
              className="flex-1 glass py-2 text-sm font-medium hover:bg-white/10 disabled:opacity-50"
            >
              🔗 Copy Link
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="flex-1 bg-primary text-white rounded-lg py-2 text-sm font-bold hover:bg-primary-dark transition-all disabled:opacity-50"
            >
              {isExporting ? "Saving..." : "Save to Device"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
