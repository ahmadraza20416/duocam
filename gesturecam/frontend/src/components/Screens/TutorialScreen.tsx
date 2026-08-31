/**
 * TutorialScreen — interactive gesture tutorial for first-time users.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useUIStore } from "../../store/uiStore";

const TUTORIAL_STEPS = [
  { emoji: "👋", title: "Welcome to GestureCAM!", desc: "Control your camera with hand gestures. No buttons needed!", bg: "from-indigo-600 to-purple-600" },
  { emoji: "👍", title: "Thumbs Up → Capture", desc: "Show a thumbs up to start a 3-second countdown and take a photo.", bg: "from-green-600 to-emerald-600" },
  { emoji: "👋", title: "Wave → Record", desc: "Wave your hand to start or stop video recording.", bg: "from-blue-600 to-cyan-600" },
  { emoji: "🤏", title: "Pinch → Zoom", desc: "Pinch your thumb and index finger to zoom in and out.", bg: "from-orange-600 to-amber-600" },
  { emoji: "👈👉", title: "Swipe → Navigate", desc: "Swipe left or right with an open palm to switch screens.", bg: "from-pink-600 to-rose-600" },
  { emoji: "✊", title: "Fist → Freeze", desc: "Make a fist to freeze the current frame.", bg: "from-violet-600 to-fuchsia-600" },
  { emoji: "✌️", title: "Peace → Flip Camera", desc: "Show a peace sign to switch between front and rear cameras.", bg: "from-teal-600 to-cyan-600" },
  { emoji: "🎉", title: "You're Ready!", desc: "Start capturing amazing photos with just your hands!", bg: "from-primary to-accent" },
];

export default function TutorialScreen() {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const setFirstVisit = useUIStore((s) => s.setFirstVisit);

  const current = TUTORIAL_STEPS[step]!;
  const isLast = step === TUTORIAL_STEPS.length - 1;

  function handleNext() {
    if (isLast) {
      setFirstVisit(false);
      navigate("/");
    } else {
      setStep(step + 1);
    }
  }

  function handleSkip() {
    setFirstVisit(false);
    navigate("/");
  }

  return (
    <motion.div
      className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br ${current.bg} px-8`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -30 }}
          className="text-center max-w-md"
        >
          <motion.p
            className="text-8xl mb-8"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {current.emoji}
          </motion.p>
          <h2 className="text-3xl font-bold text-white mb-4">{current.title}</h2>
          <p className="text-lg text-white/80">{current.desc}</p>
        </motion.div>
      </AnimatePresence>

      {/* Progress dots */}
      <div className="flex gap-2 mt-12">
        {TUTORIAL_STEPS.map((_, i) => (
          <div
            key={i}
            className={`w-2 h-2 rounded-full transition-all ${
              i === step ? "w-6 bg-white" : "bg-white/30"
            }`}
          />
        ))}
      </div>

      {/* Buttons */}
      <div className="flex gap-4 mt-8">
        {!isLast && (
          <button onClick={handleSkip} className="px-6 py-3 text-white/60 hover:text-white transition-colors">
            Skip
          </button>
        )}
        <button
          onClick={handleNext}
          className="px-8 py-3 bg-white/20 hover:bg-white/30 rounded-full text-white font-semibold backdrop-blur-sm transition-all"
        >
          {isLast ? "Get Started 🚀" : "Next →"}
        </button>
      </div>
    </motion.div>
  );
}
