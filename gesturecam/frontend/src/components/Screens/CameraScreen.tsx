/**
 * CameraScreen — main full-viewport camera view with gesture controls and AR overlays.
 */
import { useRef, useEffect, useCallback, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useCamera } from "../../hooks/useCamera";
import { useGestureWorker } from "../../hooks/useGestureWorker";
import { useWebSocket } from "../../hooks/useWebSocket";
import { useMediaRecorder } from "../../hooks/useMediaRecorder";
import { useGestureNav } from "../../hooks/useGestureNav";
import { useSoundEffects } from "../../hooks/useSoundEffects";
import { useHapticFeedback } from "../../hooks/useHapticFeedback";
import { useCameraStore } from "../../store/cameraStore";
import { useGestureStore } from "../../store/gestureStore";
import { useFilterStore } from "../../store/filterStore";
import { useUIStore } from "../../store/uiStore";
import { saveCapture, saveVideo } from "../../api/captureApi";
import RecordingIndicator from "../Controls/RecordingIndicator";
import FilterToggle from "../Controls/FilterToggle";
import type { CaptureMetadata } from "../../types/frame";

export default function CameraScreen() {
  const videoCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);

  const { videoRef, isReady, error, zoomLevel } = useCamera();
  useGestureWorker(videoRef);
  const { sendFrame, processedFrame, latency, connectionState } = useWebSocket();
  const { toggleRecording, capturePhoto, isRecording } = useMediaRecorder();
  const { playShutter, playBeep, playCountdown } = useSoundEffects();
  const { lightTap, heavyTap, success } = useHapticFeedback();

  useGestureNav();

  const { countdownValue, startCountdown, decrementCountdown, clearCountdown,
    isFrozen, toggleFrozen, setCapturing, captureMode } = useCameraStore();
  const { isThumbsUpTriggered, isWaveTriggered, isFistTriggered, isOpenPalmTriggered,
    isFingerGunTriggered, isPeaceTriggered, pinchLevel, swipeDirection, clearTriggers } = useGestureStore();
  const { activeFilter, beauty } = useFilterStore();
  const { showPerformance, fps, toggleFilterMenu } = useUIStore();
  
  // UI Feedback state for database saving & screen flash
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);

  // ADVANCED: AR Particle System
  const particlesRef = useRef<Array<{
    x: number; y: number; vx: number; vy: number; 
    life: number; size: number; color: string;
  }>>([]);

  const spawnParticles = (x: number, y: number, color: string, count: number = 2) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4 - 2,
        life: 1.0,
        size: Math.random() * 4 + 2,
        color
      });
    }
  };

  const updateParticles = (ctx: CanvasRenderingContext2D) => {
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);
    particlesRef.current.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.02;
      p.size *= 0.98;
      
      ctx.fillStyle = p.color.replace("1)", `${p.life.toFixed(2)})`);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  const showToast = (message: string) => {
    setSaveStatus(message);
    setTimeout(() => setSaveStatus(null), 3500);
  };

  // Assign videoRef to hidden video element
  useEffect(() => {
    if (videoRef.current) {
      videoElRef.current = videoRef.current;
    }
  }, [videoRef]);

  // Handle thumbs up → countdown → capture
  useEffect(() => {
    if (!isThumbsUpTriggered) return;
    clearTriggers();
    lightTap();

    if (captureMode === "quick") {
      handleQuickCapture();
      return;
    }

    startCountdown(3);
    playCountdown();
  }, [isThumbsUpTriggered]); // eslint-disable-line

  // Countdown timer
  useEffect(() => {
    if (countdownValue === null) return;
    if (countdownValue <= 0) {
      handleCapture();
      clearCountdown();
      return;
    }
    const timer = setTimeout(() => {
      decrementCountdown();
      playCountdown();
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdownValue]); // eslint-disable-line

  // Handle wave → toggle recording
  useEffect(() => {
    if (!isWaveTriggered) return;
    clearTriggers();
    toggleRecording();
    playBeep();
    heavyTap();
  }, [isWaveTriggered]); // eslint-disable-line

  // Handle fist → freeze frame
  useEffect(() => {
    if (!isFistTriggered) return;
    clearTriggers();
    toggleFrozen();
    lightTap();
  }, [isFistTriggered]); // eslint-disable-line

  // Handle finger gun → quick capture
  useEffect(() => {
    if (!isFingerGunTriggered) return;
    clearTriggers();
    handleQuickCapture();
  }, [isFingerGunTriggered]); // eslint-disable-line

  // Handle peace → toggle recording
  useEffect(() => {
    if (!isPeaceTriggered) return;
    clearTriggers();
    toggleRecording();
    lightTap();
  }, [isPeaceTriggered]); // eslint-disable-line

  // Handle open palm → toggle filter menu
  useEffect(() => {
    if (!isOpenPalmTriggered) return;
    clearTriggers();
    toggleFilterMenu();
    lightTap();
  }, [isOpenPalmTriggered]); // eslint-disable-line

  // Handle swipe → change filter
  useEffect(() => {
    if (!swipeDirection) return;
    const filterList: Array<"none" | "enhance" | "gender_swap" | "bg_blur"> = ["none", "enhance", "gender_swap", "bg_blur"];
    const currentIndex = filterList.indexOf(activeFilter as any);
    let nextIndex = currentIndex;
    
    if (swipeDirection === "RIGHT") nextIndex = (currentIndex - 1 + filterList.length) % filterList.length;
    if (swipeDirection === "LEFT") nextIndex = (currentIndex + 1) % filterList.length;
    
    useFilterStore.getState().setActiveFilter(filterList[nextIndex] as any);
    clearTriggers();
    lightTap();
  }, [swipeDirection]); // eslint-disable-line

  // Handle pinch → dynamic zoom
  useEffect(() => {
    if (pinchLevel > 0.1) {
      // Scale pinch 0-1 to zoom 1-5x
      const targetZoom = 1 + pinchLevel * 4;
      useCameraStore.getState().setZoom(targetZoom);
    }
  }, [pinchLevel]);

  // Video rendering loop (canvas, not React state)
  useEffect(() => {
    let animId: number;
    const video = videoRef.current;
    const canvas = videoCanvasRef.current;
    if (!video || !canvas) return;

    const loop = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw video frame (or processed frame if available)
      if (processedFrame?.imageData) {
        ctx.drawImage(processedFrame.imageData, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.drawImage(video, 0, 0);
      }

      // Draw overlay (gesture trail, countdown, etc.)
      drawOverlay();

      // Only send frames if WebSocket is actually open
      if (!isFrozen && activeFilter !== "none" && connectionState === "connected") {
        sendFrame(canvas, {
          enhance: activeFilter === "enhance",
          genderSwap: activeFilter === "gender_swap",
          beauty: beauty.enabled,
          bgBlur: activeFilter === "bg_blur",
        });
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isFrozen, activeFilter, beauty.enabled, processedFrame, connectionState]); // eslint-disable-line

  const drawOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Get current state from store
    const { landmarks, landmarksHistory, currentGesture } = useGestureStore.getState();

    // 1. Draw ADVANCED MOTION TRAILS (The "Vapor" Effect)
    if (landmarksHistory.length > 0) {
      ctx.save();
      ctx.lineCap = "round";
      
      landmarksHistory.forEach((frameLandmarks, historyIdx) => {
        // Calculate fade (alpha 0.05 to 0.3)
        const alpha = 0.05 + (historyIdx / landmarksHistory.length) * 0.25;
        ctx.strokeStyle = `rgba(255, 0, 255, ${alpha})`;
        ctx.lineWidth = 2 + (historyIdx / landmarksHistory.length) * 2;
        
        frameLandmarks.forEach((hand) => {
          const TRAIL_CONNECTIONS = [[0, 5, 9, 13, 17, 0], [0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
          
          TRAIL_CONNECTIONS.forEach((connection) => {
            ctx.beginPath();
            connection.forEach((idx, i) => {
              const p = hand[idx];
              if (p) {
                const x = p.x * canvas.width;
                const y = p.y * canvas.height;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
            });
            ctx.stroke();
          });
        });
      });
      ctx.restore();
    }

    // 2. Main Live Hand Landmark Skeleton
    if (landmarks?.[0]) {
      const HAND_CONNECTIONS: Array<[number, number]> = [
        [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
        [0, 5], [5, 6], [6, 7], [7, 8], // Index
        [0, 9], [9, 10], [10, 11], [11, 12], // Middle
        [0, 13], [13, 14], [14, 15], [15, 16], // Ring
        [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
        [5, 9], [9, 13], [13, 17], [17, 0] // Palm
      ];

      ctx.save();
      
      // Connection Lines (Glowy Tracer)
      ctx.strokeStyle = "rgba(255, 0, 255, 0.8)"; 
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(255, 0, 255, 1)";
      ctx.shadowBlur = 15;

      landmarks.forEach(hand => {
        HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
          const p1 = hand[startIdx];
          const p2 = hand[endIdx];
          if (p1 && p2) {
            ctx.beginPath();
            ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
            ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height);
            ctx.stroke();
          }
        });

        // Joints (Vibrant Dots with Particles)
        const jointColor = "rgba(255, 0, 255, 1)";
        ctx.fillStyle = jointColor;
        ctx.shadowBlur = 20;
        hand.forEach((lm) => {
          const x = lm.x * canvas.width;
          const y = lm.y * canvas.height;
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
          
          // Spawn continuous particles
          if (Math.random() > 0.8 || currentGesture !== "NONE") {
            spawnParticles(x, y, jointColor, currentGesture !== "NONE" ? 3 : 1);
          }
        });
      });

      // 3. Floating HUD / Action Labels
      // ... same as before but maybe add more glow ...

      if (currentGesture !== "NONE" && currentGesture !== "OPEN_PALM") {
        const hand = landmarks[0]!;
        const wrist = hand[0];
        const labelX = wrist!.x * canvas.width;
        const labelY = (wrist!.y * canvas.height) - 120;

        const labelText = currentGesture === "THUMBS_UP" ? "📸 READY" : 
                         currentGesture === "PEACE" ? "🎥 RECORDING" :
                         currentGesture === "FIST" ? "❄️ FROZEN" :
                         currentGesture === "PINCH" ? "🔍 ZOOMING" : 
                         currentGesture.replace("_", " ");

        ctx.font = "bold 26px Inter";
        const metrics = ctx.measureText(labelText);
        const padding = 24;
        const rectW = metrics.width + padding * 2;
        const rectH = 50;

        // Draw pill with gradient
        const grad = ctx.createLinearGradient(labelX - rectW/2, 0, labelX + rectW/2, 0);
        grad.addColorStop(0, "rgba(255, 0, 255, 0.9)");
        grad.addColorStop(1, "rgba(100, 0, 255, 0.9)");
        
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = 20;
        ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
        
        ctx.beginPath();
        if ((ctx as any).roundRect) {
          (ctx as any).roundRect(labelX - rectW / 2, labelY - rectH / 2, rectW, rectH, 25);
        } else {
          ctx.rect(labelX - rectW / 2, labelY - rectH / 2, rectW, rectH);
        }
        ctx.fill();
        
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(labelText, labelX, labelY);
      }
      ctx.restore();
    }

    // 4. Pro Performance HUD (Top Right)
    if (showPerformance) {
      ctx.save();
      ctx.font = "500 12px JetBrains Mono, monospace";
      ctx.fillStyle = "rgba(0, 255, 0, 0.8)";
      ctx.textAlign = "right";
      const stats = [
        `FPS: ${fps}`,
        `LATENCY: ${latency}ms`,
        `AI: MEDIA_PIPE_V2_INLINE`,
        `DIST: ${pinchLevel.toFixed(2)}`,
        `CONN: ${connectionState.toUpperCase()}`
      ];
      stats.forEach((text, i) => {
        ctx.fillText(text, canvas.width - 16, 24 + i * 20);
      });
      ctx.restore();
    }

    // Guides & Overlays (Bottom)
    ctx.save();
    
    // Pinch / Zoom Indicator
    if (pinchLevel > 0.05) {
      const zoomH = 4;
      const zoomW = 200;
      const zX = (canvas.width - zoomW) / 2;
      const zY = canvas.height - 100;
      
      ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
      ctx.fillRect(zX, zY, zoomW, zoomH);
      ctx.fillStyle = "rgba(255, 0, 255, 1)";
      ctx.fillRect(zX, zY, zoomW * pinchLevel, zoomH);
      ctx.shadowBlur = 10;
      ctx.shadowColor = "rgba(255, 0, 255, 0.5)";
      ctx.fillRect(zX, zY, zoomW * pinchLevel, zoomH);
    }

    // Guides
    ctx.font = "500 16px Inter";
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.textAlign = "left";
    ctx.fillText("📷 THUMBS UP", 20, canvas.height - 140);
    ctx.fillText("🎥 PEACE SIGN", 20, canvas.height - 110);
    ctx.fillText("🎨 SWIPE L/R: FILTERS", 20, canvas.height - 80);
    ctx.fillText("🔍 PINCH: ZOOM", 20, canvas.height - 50);

    // Countdown
    if (countdownValue !== null && countdownValue > 0) {
      ctx.font = "bold 160px Inter";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.shadowBlur = 50;
      ctx.shadowColor = "rgba(255, 0, 255, 0.5)";
      ctx.fillText(countdownValue.toString(), canvas.width / 2, canvas.height / 2);
    }
    
    ctx.restore();

    // 5. Update and Draw Particles (over everything)
    updateParticles(ctx);
  }, [countdownValue, zoomLevel, fps, latency, showPerformance, pinchLevel, connectionState]);

  const handleCapture = useCallback(async () => {
    const canvas = videoCanvasRef.current;
    if (!canvas) return;

    setCapturing(true);
    // Trigger premium iPhone Flash effect
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 150);

    playShutter();
    success();

    try {
      const blob = await capturePhoto(canvas);
      const metadata: CaptureMetadata = {
        filterApplied: activeFilter,
        gestureTrigger: "THUMBS_UP",
        captureMode,
        effectsApplied: [],
        width: canvas.width,
        height: canvas.height,
      };
      await saveCapture(blob, metadata);
      showToast("💾 Saved instantly to backend Database! (View in Gallery)");
    } catch (err) {
      console.error("Capture failed:", err);
      showToast("❌ Error saving to database!");
    } finally {
      setCapturing(false);
    }
  }, [activeFilter, captureMode, capturePhoto, playShutter, success, setCapturing]);

  const handleQuickCapture = useCallback(async () => {
    const canvas = videoCanvasRef.current;
    if (!canvas) return;

    // Trigger premium iPhone Flash effect
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 150);

    playShutter();
    lightTap();

    try {
      const blob = await capturePhoto(canvas);
      const metadata: CaptureMetadata = {
        filterApplied: activeFilter,
        gestureTrigger: "FINGER_GUN",
        captureMode: "quick",
        effectsApplied: [],
        width: canvas.width,
        height: canvas.height,
      };
      await saveCapture(blob, metadata);
      showToast("🔫 Quick Shot Saved to Database!");
    } catch (err) {
      console.error("Quick capture failed:", err);
      showToast("❌ Quick shot database error");
    }
  }, [activeFilter, capturePhoto, playShutter, lightTap]);

  // Listen for recording complete
  useEffect(() => {
    const handler = async (e: Event) => {
      const { blob } = (e as CustomEvent).detail;
      try {
        await saveVideo(blob);
      } catch (err) {
        console.error("Save video failed:", err);
      }
    };
    window.addEventListener("gesturecam:recording-complete", handler);
    return () => window.removeEventListener("gesturecam:recording-complete", handler);
  }, []);

  return (
    <motion.div
      className="camera-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -100 }}
      transition={{ duration: 0.3 }}
    >
      {/* Screen Flash Effect (Apple Aesthetic) */}
      <AnimatePresence>
        {isFlashing && (
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute inset-0 z-50 bg-white pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Hidden video element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ display: "none" }}
      />

      {/* Video canvas */}
      <canvas
        ref={videoCanvasRef}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ transform: `scale(${zoomLevel > 1 ? 1 : 1})` }}
      />

      {/* AR Overlay canvas */}
      <canvas ref={overlayCanvasRef} className="canvas-layer" />

      {/* Error state */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="glass p-8 text-center max-w-md">
            <p className="text-4xl mb-4">📷</p>
            <h2 className="text-xl font-semibold mb-2">Camera Access Required</h2>
            <p className="text-text-muted">{error}</p>
          </div>
        </div>
      )}

      {/* Database Save Toast */}
      {saveStatus && (
        <motion.div
          initial={{ opacity: 0, y: -20, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: -20, x: "-50%" }}
          className="absolute top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
        >
          <div className="glass px-6 py-3 rounded-xl border border-success/30 bg-black/60 shadow-lg shadow-success/20">
            <h3 className="text-success font-semibold text-lg whitespace-nowrap">{saveStatus}</h3>
          </div>
        </motion.div>
      )}

      {/* Recording indicator */}
      {isRecording && <RecordingIndicator />}

      {/* Filter toggle */}
      <FilterToggle />

      {/* Connection status */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <div
          className={`w-2 h-2 rounded-full ${
            connectionState === "connected"
              ? "bg-success"
              : connectionState === "connecting"
              ? "bg-warning animate-pulse"
              : "bg-danger"
          }`}
        />
        {showPerformance && (
          <span className="text-xs font-mono text-text-muted">
            {fps}fps | {latency.toFixed(0)}ms
          </span>
        )}
      </div>

      {/* Gesture ready indicator */}
      {!isReady && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2">
          <div className="glass px-4 py-2 text-sm text-text-muted animate-float">
            🖐️ Loading hand tracking...
          </div>
        </div>
      )}
    </motion.div>
  );
}
