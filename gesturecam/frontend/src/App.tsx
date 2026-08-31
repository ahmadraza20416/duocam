import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import CameraScreen from "./components/Screens/CameraScreen";
import GalleryScreen from "./components/Screens/GalleryScreen";
import SettingsScreen from "./components/Screens/SettingsScreen";
import TutorialScreen from "./components/Screens/TutorialScreen";
import EffectsScreen from "./components/Screens/EffectsScreen";
import EditorScreen from "./components/Editor/EditorScreen";

export default function App() {
  const location = useLocation();

  return (
    <div className="app-root">
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<CameraScreen />} />
          <Route path="/gallery" element={<GalleryScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="/tutorial" element={<TutorialScreen />} />
          <Route path="/effects" element={<EffectsScreen />} />
          <Route path="/editor/:id?" element={<EditorScreen />} />
        </Routes>
      </AnimatePresence>
    </div>
  );
}
