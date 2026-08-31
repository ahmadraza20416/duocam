import React, { useRef, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Layers, Settings, Image as ImageIcon, Zap, Maximize, Video, Mic, Share2 } from 'lucide-react';
import { useCamera } from './hooks/useCamera';
import { useVision } from './hooks/useVision';
import { useMediaRecorder } from './hooks/useMediaRecorder';
import { classifyGesture } from './lib/gestures';
import { AROverlay } from './components/AROverlay';
import { Gallery } from './components/Gallery';

const App = () => {
  const { videoRef, isReady: cameraReady, error: cameraError } = useCamera();
  const { isReady: visionReady, results } = useVision(videoRef);
  const { isRecording, startRecording, stopRecording } = useMediaRecorder();
  const canvasRef = useRef(null);
  const [gesture, setGesture] = useState('NONE');
  const [emotion, setEmotion] = useState('NEUTRAL');
  const [activeTab, setActiveTab] = useState('camera');
  const [blurActive, setBlurActive] = useState(false);
  const [dualMode, setDualMode] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [activeFilter, setActiveFilter] = useState('none');
  const [flash, setFlash] = useState(false);
  const [captures, setCaptures] = useState([]);
  const [lastShot, setLastShot] = useState(null);

  useEffect(() => {
    if (!results) return;

    // Advanced Emotion Inference from Blendshapes
    if (results.faceBlendshapes && results.faceBlendshapes.length > 0) {
      const shapes = results.faceBlendshapes[0].categories;
      const findScore = (name) => shapes.find(c => c.categoryName === name)?.score || 0;
      
      const smile = findScore('mouthSmileLeft') + findScore('mouthSmileRight');
      const browRaise = findScore('browInnerUp');
      const blink = (findScore('eyeBlinkLeft') + findScore('eyeBlinkRight')) / 2;

      if (smile > 1.2) setEmotion('SMILING');
      else if (browRaise > 0.5) setEmotion('SURPRISED');
      else if (blink > 0.8) setEmotion('BLINKING');
      else setEmotion('NEUTRAL');
    }

    // Gesture logic ...
  }, [results]);

  const filterOptions = [
    { id: 'none', label: 'Original', icon: <Camera size={14} /> },
    { id: 'cyberpunk', label: 'Cyber', icon: <Zap size={14} /> },
    { id: 'night', label: 'Night', icon: <Video size={14} /> },
    { id: 'vhs', label: 'VHS', icon: <Layers size={14} /> },
  ];

  useEffect(() => {
    setGlitch(true);
    const timer = setTimeout(() => setGlitch(false), 300);
    return () => clearTimeout(timer);
  }, [dualMode, blurActive]);

  // Drawing loop
  useEffect(() => {
    if (!canvasRef.current || !results || !results.landmarks) return;
    const ctx = canvasRef.current.getContext('2d');
    const { width, height } = canvasRef.current.parentElement.getBoundingClientRect();
    canvasRef.current.width = width;
    canvasRef.current.height = height;

    ctx.clearRect(0, 0, width, height);

    // DRAW BASE VIDEO FRAME
    if (videoRef.current) {
      if (blurActive && results.segmentationMask) {
        ctx.save();
        ctx.filter = `blur(20px) brightness(0.4) ${activeFilter === 'cyberpunk' ? 'hue-rotate(90deg) saturate(200%)' : ''}`;
        ctx.drawImage(videoRef.current, 0, 0, width, height);
        ctx.restore();

        const mask = results.segmentationMask;
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = 256;
        tempCanvas.height = 256;
        const tCtx = tempCanvas.getContext('2d');
        const imgData = tCtx.createImageData(256, 256);
        for (let i = 0; i < mask.length; i++) {
          const alpha = mask[i] > 0.2 ? 255 : 0;
          imgData.data[i * 4 + 3] = alpha;
        }
        tCtx.putImageData(imgData, 0, 0);

        ctx.save();
        const patternCanvas = document.createElement('canvas');
        patternCanvas.width = width;
        patternCanvas.height = height;
        const pCtx = patternCanvas.getContext('2d');
        pCtx.drawImage(videoRef.current, 0, 0, width, height);
        pCtx.globalCompositeOperation = 'destination-in';
        pCtx.drawImage(tempCanvas, 0, 0, width, height);
        ctx.drawImage(patternCanvas, 0, 0);
        ctx.restore();
      } else {
        // Apply Global Filters
        ctx.save();
        if (activeFilter === 'cyberpunk') {
          ctx.filter = 'contrast(1.2) saturate(1.8) hue-rotate(-20deg) brightness(0.9)';
        } else if (activeFilter === 'night') {
          ctx.filter = 'sepia(1) hue-rotate(60deg) brightness(1.2) contrast(1.5) saturate(0.5)';
        } else if (activeFilter === 'vhs') {
          ctx.filter = 'contrast(0.8) brightness(1.2) saturate(0.6) opacity(0.9)';
        }
        
        ctx.drawImage(videoRef.current, 0, 0, width, height);

        if (activeFilter === 'vhs') {
          ctx.fillStyle = 'rgba(0,0,0,0.1)';
          for (let i = 0; i < height; i += 4) ctx.fillRect(0, i, width, 1);
          for (let i = 0; i < 500; i++) {
            ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.1})`;
            ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1);
          }
        } else if (activeFilter === 'night') {
          for (let i = 0; i < 1000; i++) {
            ctx.fillStyle = 'rgba(0,255,0,0.05)';
            ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
          }
        }
        ctx.restore();
      }
    }

    // Current gesture classification
    const currentGesture = classifyGesture(results.landmarks);
    if (currentGesture !== gesture) {
      setGesture(currentGesture);
      if (currentGesture === 'THUMBS_UP') takePhoto();
      if (currentGesture === 'PEACE') toggleRecording();
      if (currentGesture === 'OPEN_PALM') setBlurActive(!blurActive);
      if (currentGesture === 'OK') setDualMode(!dualMode);
    }

    // Draw face landmarks
    if (results.faceLandmarks) {
      results.faceLandmarks.forEach((face) => {
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        // Draw futuristic "HUD" connections for eyes/mouth
        const indices = [33, 133, 362, 263, 0, 13, 14, 1, 4]; // key points
        indices.forEach(idx => {
          const pt = face[idx];
          ctx.beginPath();
          ctx.arc(pt.x * width, pt.y * height, 2, 0, Math.PI * 2);
          ctx.stroke();
        });
      });
    }

    // Draw object detections
    if (results.detections) {
      results.detections.forEach((detection) => {
        const { originX, originY, width: w, height: h } = detection.boundingBox;
        const x = originX * width;
        const y = originY * height;
        const dw = w * width;
        const dh = h * height;

        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x, y, dw, dh);
        ctx.setLineDash([]);

        ctx.fillStyle = '#00ff00';
        ctx.font = '10px JetBrains Mono';
        ctx.fillText(`${detection.categories[0].categoryName} ${Math.round(detection.categories[0].score * 100)}%`, x, y - 5);
      });
    }

    // Draw hand skeleton
    results.landmarks.forEach((hand) => {
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00ffff';

      // Hand Connections
      const connections = [
        [0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], 
        [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]
      ];

      connections.forEach(path => {
        ctx.beginPath();
        path.forEach((idx, i) => {
          const pt = hand[idx];
          if (i === 0) ctx.moveTo(pt.x * width, pt.y * height);
          else ctx.lineTo(pt.x * width, pt.y * height);
        });
        ctx.stroke();
      });

      // Joint Glow
      hand.forEach((lm) => {
        ctx.fillStyle = '#ff00ff';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ff00ff';
        ctx.beginPath();
        ctx.arc(lm.x * width, lm.y * height, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }, [results, blurActive]);

  const takePhoto = () => {
    if (!canvasRef.current) return;
    
    // Pro Flash
    setFlash(true);
    setTimeout(() => setFlash(false), 200);

    const dataUrl = canvasRef.current.toDataURL('image/png');
    setLastShot(dataUrl);
    setCaptures(prev => [{ url: dataUrl, type: 'photo', date: Date.now() }, ...prev]);
    
    // Simple download
    const link = document.createElement('a');
    link.download = `duocam-shot-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  const toggleRecording = () => {
    if (isRecording) stopRecording();
    else startRecording(canvasRef.current);
  };

  return (
    <div className={`relative w-screen h-screen bg-black select-none overflow-hidden font-sans ${glitch ? 'invert contrast-150' : ''} transition-all`}>
      {/* 📸 Photo Flash Overlay */}
      <AnimatePresence>
        {flash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-white z-[300] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* 🖼️ Gallery Overlay */}
      <AnimatePresence>
        {showGallery && (
          <Gallery 
            items={captures} 
            onClose={() => setShowGallery(false)}
            onDelete={(idx) => setCaptures(prev => prev.filter((_, i) => i !== idx))}
          />
        )}
      </AnimatePresence>

      {/* 3D AR Layer */}
      {visionReady && results?.faceLandmarks && (
        <AROverlay landmarks={results.faceLandmarks} />
      )}

      {/* Main Camera Feed */}
      <div className={`absolute inset-0 bg-neutral-900 transition-all duration-700 ${dualMode ? 'w-full h-1/2 md:w-3/4 md:h-full' : 'w-full h-full'} ${glitch ? 'translate-x-2 skew-x-2' : ''}`}>
        <video
          ref={videoRef}
          className="w-full h-full object-cover scale-x-[-1]"
          autoPlay
          playsInline
          muted
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
        />
        
        {/* Cinematic Vignette */}
        <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(0,0,0,0.5)]" />
      </div>

      {/* Dual Mode Secondary Feed (Simulated Lens) */}
      <AnimatePresence>
        {dualMode && (
          <motion.div 
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className="absolute bottom-0 right-0 w-full h-1/2 md:w-1/4 md:h-full bg-neutral-950 border-l border-white/10 z-40 overflow-hidden"
          >
            <div className="absolute inset-0 opacity-30 grayscale saturate-0">
               <video
                ref={useRef(null)} // Hidden dummy for layout
                className="w-full h-full object-cover brightness-50"
                autoPlay
                playsInline
                muted
              />
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="w-32 h-32 border-4 border-dashed border-accent/20 rounded-full animate-[spin_10s_linear_infinite]" />
              <div className="absolute text-[10px] font-mono tracking-[0.2em] text-accent/60 uppercase mt-2">
                Secondary Engine
              </div>
            </div>
            {/* Histogram Mock */}
            <div className="absolute bottom-4 left-4 right-4 h-12 flex items-end gap-1 px-4">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="flex-1 bg-accent/40" style={{ height: `${Math.random() * 100}%` }} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Bar - Pro Stats */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-50">
        <div className="flex gap-4">
          <div className="glass px-4 py-2 flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${visionReady ? 'bg-accent animate-pulse' : 'bg-red-500'}`} />
            <span className="text-xs font-mono tracking-widest text-white/70 uppercase">
              {visionReady ? 'AI: ACTIVE' : 'AI: CALIBRATING'}
            </span>
          </div>
          <div className="glass px-4 py-2">
            <span className="text-xs font-mono tracking-widest text-white/70 uppercase">
              Gesture: <span className="text-brand font-bold">{gesture}</span>
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button className="glass p-3 hover:bg-white/10 transition-colors">
            <Settings className="w-5 h-5 text-white/80" />
          </button>
          <button className="glass p-3 border-accent/30 bg-accent/10">
            <Maximize className="w-5 h-5 text-accent" />
          </button>
        </div>
      </div>

      {/* Right Sidebar - Effects Console */}
      <div className="absolute right-6 top-1/2 -translate-y-1/2 flex flex-col gap-4 z-50">
        {filterOptions.map((f) => (
          <button 
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={`p-4 rounded-2xl transition-all flex flex-col items-center gap-1 ${activeFilter === f.id ? 'bg-brand text-white neon-border' : 'glass text-white/60 hover:text-white'}`}
          >
            {f.icon}
            <span className="text-[8px] uppercase font-bold tracking-tighter">{f.label}</span>
          </button>
        ))}
        <div className="h-4" />
        <EffectButton icon={<Zap />} label="Filter" active={false} />
        <EffectButton icon={<Layers />} label="Layers" active={false} />
      </div>

      {/* Pro Metrics HUD (Top Right) */}
      <div className="absolute top-24 right-6 flex flex-col items-end gap-1 font-mono text-[9px] text-white/40 tracking-[0.2em] z-50 uppercase">
        <div className="flex items-center gap-2">
          <span>AI ACCURACY</span>
          <span className="text-accent">{visionReady ? '99.4%' : '0.0%'}</span>
        </div>
        <div className="flex items-center gap-2">
          <span>LATENCY</span>
          <span className="text-brand">12MS</span>
        </div>
        <div className="flex items-center gap-2">
          <span>PIPELINE</span>
          <span>ON-DEVICE_WASM</span>
        </div>
        <div className="mt-4 flex flex-col gap-1 items-end">
          <span className="text-white/20">AI_BIOMETRICS</span>
          <div className="flex items-center gap-2 text-brand">
             <span>EMOTION</span>
             <span className="opacity-50 tracking-tighter">[{emotion}]</span>
          </div>
          <div className="mt-2 flex flex-col gap-1 items-end">
            <span className="text-white/20">SCENE_INTEL</span>
            {results?.detections?.slice(0, 3).map((d, i) => (
               <div key={i} className="flex items-center gap-2 text-accent">
                  <span>{d.categories[0].categoryName}</span>
                  <span className="opacity-50">[{Math.round(d.categories[0].score * 100)}%]</span>
               </div>
            ))}
            {(!results?.detections || results.detections.length === 0) && (
              <span className="text-white/10 italic">Scanning...</span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Interface */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-6 w-full max-w-2xl px-6 z-50">
        {/* Snapshot Preview Bubble */}
        <AnimatePresence>
          {lastShot && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, x: -100 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.5, x: -100 }}
              className="absolute left-6 bottom-32 w-16 h-20 rounded-xl border-2 border-white/20 overflow-hidden shadow-2xl glass cursor-pointer"
              onClick={() => setShowGallery(true)}
            >
              <img src={lastShot} className="w-full h-full object-cover" alt="Preview" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Gesture Feedback Toast */}
        <AnimatePresence>
          {gesture !== 'NONE' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-brand/20 border border-brand/50 backdrop-blur-md px-6 py-2 rounded-full flex items-center gap-3"
            >
              <Zap className="w-4 h-4 text-brand" />
              <span className="text-sm font-semibold tracking-wide text-brand uppercase">
                {gesture} Triggered
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="w-full glass flex items-center justify-between p-4 shadow-2xl">
          <div className="flex gap-6 px-4">
            <NavIcon icon={<ImageIcon />} label="Gallery" onClick={() => setShowGallery(true)} active={showGallery} />
            <NavIcon icon={<Video />} label="Record" onClick={() => setActiveTab('video')} active={activeTab === 'video'} />
          </div>

          <div className="relative group">
            <div className="absolute -inset-4 bg-brand/20 rounded-full blur-xl group-hover:bg-brand/40 transition-all" />
            <button className="relative w-16 h-16 bg-white rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all">
              <div className="w-14 h-14 border-2 border-black rounded-full" />
            </button>
          </div>

          <div className="flex gap-6 px-4">
            <NavIcon icon={<Layers />} label="Effects" onClick={() => setActiveTab('effects')} active={activeTab === 'effects'} />
            <NavIcon icon={<Maximize />} label="Tools" onClick={() => setActiveTab('tools')} active={activeTab === 'tools'} />
          </div>
        </div>
      </div>

      {/* Loading State Overlay */}
      <AnimatePresence>
        {(!cameraReady || !visionReady) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black z-[100] flex flex-col items-center justify-center gap-8"
          >
            <div className="relative">
              <div className="w-24 h-24 border-4 border-white/10 rounded-full" />
              <div className="absolute inset-0 w-24 h-24 border-4 border-t-brand rounded-full animate-spin" />
            </div>
            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tighter mb-2 italic">DUOCAM <span className="text-accent underline">ADVANCED</span></h1>
              <p className="text-white/40 text-xs font-mono tracking-widest uppercase animate-pulse">Initializing Neural Engines...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const EffectButton = ({ icon, label, active }) => (
  <button className={`p-4 rounded-2xl transition-all ${active ? 'bg-brand text-white neon-border' : 'glass text-white/60 hover:text-white'}`}>
    {React.cloneElement(icon, { size: 20 })}
  </button>
);

const NavIcon = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-brand' : 'text-white/40 hover:text-white'}`}>
    {React.cloneElement(icon, { size: 20 })}
    <span className="text-[10px] font-bold uppercase tracking-tighter">{label}</span>
  </button>
);

export default App;
