/**
 * FilterToggle — floating glass morphism filter controls.
 */
import { motion, AnimatePresence } from "motion/react";
import { useUIStore } from "../../store/uiStore";
import { useFilterStore } from "../../store/filterStore";
import type { FilterType } from "../../types/filters";

const QUICK_FILTERS: Array<{ id: FilterType; emoji: string; label: string }> = [
  { id: "none", emoji: "🚫", label: "None" },
  { id: "enhance", emoji: "✨", label: "Enhance" },
  { id: "beauty", emoji: "💄", label: "Beauty" },
  { id: "bg_blur", emoji: "🌫️", label: "Blur BG" },
  { id: "gender_swap", emoji: "🔄", label: "Swap" },
  { id: "night_vision", emoji: "🌙", label: "Night" },
];

export default function FilterToggle() {
  const { isFilterMenuOpen, toggleFilterMenu } = useUIStore();
  const { activeFilter, setActiveFilter } = useFilterStore();

  return (
    <div className="absolute bottom-8 right-4 z-20">
      <AnimatePresence>
        {isFilterMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            className="glass-strong p-3 mb-3 space-y-2"
          >
            {QUICK_FILTERS.map((filter) => (
              <button
                key={filter.id}
                onClick={() => {
                  setActiveFilter(filter.id);
                  toggleFilterMenu();
                }}
                className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all ${
                  activeFilter === filter.id
                    ? "bg-primary text-white"
                    : "hover:bg-white/10 text-text"
                }`}
              >
                <span>{filter.emoji}</span>
                <span>{filter.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={toggleFilterMenu}
        className="glass-strong w-14 h-14 rounded-full flex items-center justify-center text-2xl glow-blue"
      >
        {activeFilter === "none" ? "🎨" : QUICK_FILTERS.find((f) => f.id === activeFilter)?.emoji ?? "🎨"}
      </motion.button>
    </div>
  );
}
