/**
 * EffectsScreen — browse and preview all available filters and effects.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { useFilterStore } from "../../store/filterStore";
import type { ColorGradingPreset, ARFilterType, FilterType } from "../../types/filters";

const FILTER_CATEGORIES = [
  {
    name: "AI Filters",
    items: [
      { id: "enhance" as FilterType, name: "AI Enhance", emoji: "✨", desc: "Automatic image improvement" },
      { id: "gender_swap" as FilterType, name: "Gender Swap", emoji: "🔄", desc: "StarGAN v2 face transform" },
      { id: "beauty" as FilterType, name: "Beauty Mode", emoji: "💄", desc: "Skin smoothing + eye brightening" },
      { id: "bg_blur" as FilterType, name: "Background Blur", emoji: "🌫️", desc: "Bokeh background effect" },
      { id: "night_vision" as FilterType, name: "Night Vision", emoji: "🌙", desc: "Green-tinted amplified view" },
    ],
  },
  {
    name: "Color Grading",
    items: [
      { id: "vintage" as ColorGradingPreset, name: "Vintage", emoji: "🎞️", desc: "Warm retro tones" },
      { id: "teal_orange" as ColorGradingPreset, name: "Teal & Orange", emoji: "🎬", desc: "Cinematic look" },
      { id: "noir" as ColorGradingPreset, name: "Noir", emoji: "🖤", desc: "B&W high contrast" },
      { id: "cyberpunk" as ColorGradingPreset, name: "Cyberpunk", emoji: "💜", desc: "Neon futuristic" },
      { id: "pastel" as ColorGradingPreset, name: "Pastel Dream", emoji: "🌸", desc: "Soft dreamy tones" },
      { id: "sunset" as ColorGradingPreset, name: "Sunset", emoji: "🌅", desc: "Golden warm glow" },
    ],
  },
  {
    name: "AR Filters",
    items: [
      { id: "neon_glow" as ARFilterType, name: "Neon Glow", emoji: "💫", desc: "Glowing face wireframe" },
      { id: "matrix_rain" as ARFilterType, name: "Matrix Rain", emoji: "🟢", desc: "Digital rain overlay" },
      { id: "holographic_hud" as ARFilterType, name: "Holo HUD", emoji: "🔮", desc: "Sci-fi targeting reticle" },
      { id: "emoji_head" as ARFilterType, name: "Emoji Head", emoji: "😎", desc: "Replace face with emoji" },
    ],
  },
];

export default function EffectsScreen() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);
  const { setActiveFilter, setColorGrading, setARFilter, activeFilter, colorGrading, arFilter } = useFilterStore();

  const handleSelect = (categoryIdx: number, itemId: string) => {
    if (categoryIdx === 0) setActiveFilter(itemId as FilterType);
    else if (categoryIdx === 1) setColorGrading(itemId as ColorGradingPreset);
    else if (categoryIdx === 2) setARFilter(itemId as ARFilterType);
  };

  const isActive = (categoryIdx: number, itemId: string): boolean => {
    if (categoryIdx === 0) return activeFilter === itemId;
    if (categoryIdx === 1) return colorGrading === itemId;
    if (categoryIdx === 2) return arFilter === itemId;
    return false;
  };

  return (
    <motion.div
      className="w-full h-full bg-surface-dark overflow-y-auto"
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
    >
      <header className="sticky top-0 z-10 glass-strong px-6 py-4 flex items-center justify-between">
        <button onClick={() => navigate("/")} className="text-text-muted hover:text-text transition-colors">
          ← Camera
        </button>
        <h1 className="text-xl font-bold bg-gradient-to-r from-neon-blue to-neon-pink bg-clip-text text-transparent">
          Effects
        </h1>
        <div />
      </header>

      {/* Category tabs */}
      <div className="flex gap-2 px-4 pt-4">
        {FILTER_CATEGORIES.map((cat, idx) => (
          <button
            key={cat.name}
            onClick={() => setActiveTab(idx)}
            className={`flex-1 py-2 text-sm rounded-lg font-medium transition-all ${
              activeTab === idx
                ? "bg-primary text-white"
                : "bg-white/5 text-text-muted hover:bg-white/10"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filter grid */}
      <div className="p-4 grid grid-cols-2 gap-3">
        {FILTER_CATEGORIES[activeTab]?.items.map((item, idx) => (
          <motion.button
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => handleSelect(activeTab, item.id)}
            className={`glass p-4 text-left transition-all ${
              isActive(activeTab, item.id)
                ? "ring-2 ring-primary bg-primary/10"
                : "hover:bg-white/5"
            }`}
          >
            <span className="text-3xl block mb-2">{item.emoji}</span>
            <p className="font-semibold text-sm">{item.name}</p>
            <p className="text-xs text-text-muted mt-1">{item.desc}</p>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
