/**
 * GalleryScreen — grid gallery with thumbnail view, lightbox, and edit actions.
 */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { listCaptures, deleteCapture } from "../../api/captureApi";
import type { CapturedPhoto } from "../../types/frame";

export default function GalleryScreen() {
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<CapturedPhoto | null>(null);

  useEffect(() => {
    loadPhotos();
  }, []);

  async function loadPhotos() {
    try {
      setLoading(true);
      const data = await listCaptures();
      setPhotos(data.results);
    } catch (err) {
      console.error("Failed to load photos:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteCapture(id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      setSelectedPhoto(null);
    } catch (err) {
      console.error("Delete failed:", err);
    }
  }

  return (
    <motion.div
      className="w-full h-full bg-surface-dark overflow-y-auto"
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <header className="sticky top-0 z-10 glass-strong px-6 py-4 flex items-center justify-between">
        <button onClick={() => navigate("/")} className="text-text-muted hover:text-text transition-colors">
          ← Camera
        </button>
        <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Gallery
        </h1>
        <span className="text-text-muted text-sm">{photos.length} items</span>
      </header>

      {/* Grid */}
      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-text-muted">
            <p className="text-6xl mb-4">📷</p>
            <p className="text-lg font-medium">No photos yet</p>
            <p className="text-sm">Use 👍 gesture to capture your first photo!</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((photo, index) => (
              <motion.button
                key={photo.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setSelectedPhoto(photo)}
                className="relative aspect-square rounded-lg overflow-hidden group"
              >
                <img
                  src={photo.thumbnail_url || photo.image_url || ""}
                  alt={`Capture ${index + 1}`}
                  className="w-full h-full object-cover transition-transform group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-end justify-center opacity-0 group-hover:opacity-100">
                  <span className="text-xs text-white pb-2">{photo.capture_mode}</span>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {selectedPhoto && (
        <motion.div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="relative max-w-4xl w-full p-4" onClick={(e) => e.stopPropagation()}>
            <img
              src={selectedPhoto.image_url || ""}
              alt="Selected"
              className="w-full h-auto rounded-xl"
            />
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-3">
              <button
                onClick={() => navigate(`/editor/${selectedPhoto.id}`)}
                className="glass px-6 py-3 text-sm font-medium hover:bg-white/20 transition-colors"
              >
                ✏️ Edit
              </button>
              <button
                onClick={() => handleDelete(selectedPhoto.id)}
                className="glass px-6 py-3 text-sm font-medium text-danger hover:bg-red-500/20 transition-colors"
              >
                🗑️ Delete
              </button>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="glass px-6 py-3 text-sm font-medium hover:bg-white/20 transition-colors"
              >
                ✕ Close
              </button>
            </div>
            <div className="absolute top-8 right-8 glass px-3 py-1 text-xs font-mono">
              {selectedPhoto.width}×{selectedPhoto.height} | {selectedPhoto.filter_applied || "No filter"}
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
