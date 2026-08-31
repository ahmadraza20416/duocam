/**
 * SettingsScreen — gesture config, sound/haptic toggles, theme, auto-save.
 */
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { useUIStore } from "../../store/uiStore";

export default function SettingsScreen() {
  const navigate = useNavigate();
  const {
    soundEnabled, hapticEnabled, showPerformance, autoSaveEnabled,
    theme, toggleSound, toggleHaptic, togglePerformance, toggleAutoSave,
    setTheme,
  } = useUIStore();

  return (
    <motion.div
      className="w-full h-full bg-surface-dark overflow-y-auto"
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
      transition={{ duration: 0.3 }}
    >
      <header className="sticky top-0 z-10 glass-strong px-6 py-4 flex items-center justify-between">
        <button onClick={() => navigate("/")} className="text-text-muted hover:text-text transition-colors">
          ← Camera
        </button>
        <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Settings
        </h1>
        <div />
      </header>

      <div className="p-6 space-y-6 max-w-lg mx-auto">
        {/* General */}
        <section>
          <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">General</h2>
          <div className="glass p-4 space-y-4">
            <ToggleRow label="🔊 Sound Effects" value={soundEnabled} onChange={toggleSound} />
            <ToggleRow label="📳 Haptic Feedback" value={hapticEnabled} onChange={toggleHaptic} />
            <ToggleRow label="📊 Performance Overlay" value={showPerformance} onChange={togglePerformance} />
            <ToggleRow label="💾 Auto-save Captures" value={autoSaveEnabled} onChange={toggleAutoSave} />
          </div>
        </section>

        {/* Theme */}
        <section>
          <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">Theme</h2>
          <div className="glass p-4 flex gap-3">
            {(["dark", "light", "auto"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                  theme === t
                    ? "bg-primary text-white"
                    : "bg-white/5 text-text-muted hover:bg-white/10"
                }`}
              >
                {t === "dark" ? "🌙" : t === "light" ? "☀️" : "🔄"} {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </section>

        {/* Gesture Reference */}
        <section>
          <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">Gesture Reference</h2>
          <div className="glass p-4 space-y-3 text-sm">
            <GestureRow emoji="👍" name="Thumbs Up" action="Capture photo (3s countdown)" />
            <GestureRow emoji="👋" name="Wave" action="Start/stop recording" />
            <GestureRow emoji="👈👉" name="Swipe" action="Navigate screens" />
            <GestureRow emoji="🤏" name="Pinch" action="Zoom in/out" />
            <GestureRow emoji="✊" name="Fist" action="Freeze/unfreeze frame" />
            <GestureRow emoji="✌️" name="Peace" action="Switch camera" />
            <GestureRow emoji="👉" name="Finger Gun" action="Quick screenshot" />
          </div>
        </section>

        {/* About */}
        <section>
          <div className="glass p-4 text-center text-sm text-text-muted">
            <p className="font-semibold text-text">GestureCAM v1.0</p>
            <p className="mt-1">AI-Powered AR Camera</p>
            <p className="mt-2 text-xs">React 19 · Django 6 · MediaPipe · ONNX Runtime</p>
          </div>
        </section>
      </div>
    </motion.div>
  );
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{label}</span>
      <button
        onClick={onChange}
        className={`w-12 h-6 rounded-full transition-colors relative ${
          value ? "bg-primary" : "bg-white/10"
        }`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            value ? "translate-x-6" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

function GestureRow({ emoji, name, action }: { emoji: string; name: string; action: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-2xl w-8 text-center">{emoji}</span>
      <div>
        <span className="font-medium">{name}</span>
        <span className="text-text-muted ml-2">— {action}</span>
      </div>
    </div>
  );
}
