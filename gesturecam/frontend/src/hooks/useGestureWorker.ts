/**
 * useGestureWorker — spawns MediaPipe Web Worker, feeds frames, classifies gestures.
 */
import { useEffect, useRef, useCallback } from "react";
import { useGestureStore } from "../store/gestureStore";
import { 
  classifyGesture, 
  classifySwipe, 
  getPinchDistance 
} from "../lib/gestureClassifier";
import type { LandmarkPoint, GestureType, GestureWorkerMessage } from "../types/gesture";

const DEBOUNCE_MS = 300;
const RING_BUFFER_SIZE = 8;
const MAX_FPS = 30;

export function useGestureWorker(videoRef: React.RefObject<HTMLVideoElement | null>) {
  const workerRef = useRef<Worker | null>(null);
  const offscreenCanvasRef = useRef<OffscreenCanvas | null>(null);
  const offscreenCtxRef = useRef<OffscreenCanvasRenderingContext2D | null>(null);
  const rafRef = useRef<number>(0);
  const lastFrameRef = useRef(0);
  const historyRef = useRef<LandmarkPoint[][][]>([]);
  const gestureBufferRef = useRef<GestureType[]>([]);
  const lastTriggerRef = useRef(0);

  const {
    setGesture,
    setReady,
    triggerThumbsUp,
    triggerWave,
    triggerOpenPalm,
    setSwipe,
    setPinchLevel,
    triggerFist,
    triggerPeace,
    triggerFingerGun,
    currentGesture,
  } = useGestureStore();

  const debounceGesture = useCallback(
    (gesture: GestureType) => {
      const buffer = gestureBufferRef.current;
      buffer.push(gesture);
      if (buffer.length > RING_BUFFER_SIZE) buffer.shift();

      const counts = new Map<GestureType, number>();
      for (const g of buffer) {
        counts.set(g, (counts.get(g) ?? 0) + 1);
      }

      let dominant: GestureType = "NONE";
      let maxCount = 0;
      for (const [g, c] of counts) {
        if (c > maxCount) {
          dominant = g;
          maxCount = c;
        }
      }

      const now = Date.now();
      if (
        maxCount >= RING_BUFFER_SIZE * 0.5 &&
        dominant !== "NONE" &&
        now - lastTriggerRef.current > DEBOUNCE_MS
      ) {
        lastTriggerRef.current = now;

        switch (dominant) {
          case "THUMBS_UP":
            triggerThumbsUp();
            break;
          case "WAVE":
            triggerWave();
            break;
          case "SWIPE_LEFT":
            setSwipe("LEFT");
            break;
          case "SWIPE_RIGHT":
            setSwipe("RIGHT");
            break;
          case "OPEN_PALM":
            triggerOpenPalm();
            break;
          case "FIST":
            triggerFist();
            break;
          case "PEACE":
            triggerPeace();
            break;
          case "FINGER_GUN":
            triggerFingerGun();
            break;
          default:
            break;
        }
      }
    },
    [
      triggerThumbsUp,
      triggerWave,
      setSwipe,
      triggerFist,
      triggerPeace,
      triggerFingerGun,
      triggerOpenPalm,
    ]
  );

  useEffect(() => {
    // NUCLEAR OPTION: Inline Blob Worker to bypass ALL bundling/cache/MIME issues
    const workerCode = `
      importScripts("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/vision_bundle.js");

      let handLandmarker;
      let lastTimestamp = 0;

      async function init() {
        try {
          const vision = await tasksVision.FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
          );
          handLandmarker = await tasksVision.HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: "/models/hand_landmarker.task",
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numHands: 2,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
          self.postMessage({ type: "READY" });
        } catch (e) {
          self.postMessage({ type: "ERROR", error: "Init failed: " + e.message });
        }
      }

      self.onmessage = async (e) => {
        const { type, bitmap, timestamp } = e.data;
        if (type !== "FRAME" || !handLandmarker || !bitmap) return;
        
        if (timestamp - lastTimestamp < 33) {
          bitmap.close();
          return;
        }
        lastTimestamp = timestamp;

        try {
          const results = handLandmarker.detectForVideo(bitmap, timestamp);
          bitmap.close();
          if (results.landmarks && results.landmarks.length > 0) {
            // Clean landmarks for postMessage
            const landmarks = results.landmarks.map(hand => 
              hand.map(lm => ({ x: lm.x, y: lm.y, z: lm.z }))
            );
            self.postMessage({ type: "LANDMARKS", landmarks, timestamp });
          } else {
            self.postMessage({ type: "LANDMARKS", landmarks: [], timestamp });
          }
        } catch (err) {
          if (bitmap) bitmap.close();
        }
      };
      init();
    `;

    const blob = new Blob([workerCode], { type: "application/javascript" });
    const worker = new Worker(URL.createObjectURL(blob));

    worker.onmessage = (e: MessageEvent<GestureWorkerMessage>) => {
      const { type, landmarks, error } = e.data;

      if (type === "READY") {
        setReady(true);
        return;
      }

      if (type === "ERROR") {
        console.error("Gesture Worker Error:", error);
        setReady(false);
        return;
      }

      if (type === "LANDMARKS" && landmarks) {
        historyRef.current.push(landmarks);
        if (historyRef.current.length > 30) historyRef.current.shift();

        // 1. Classify dominant gesture (on first hand)
        const gesture = classifyGesture(landmarks, historyRef.current);
        setGesture(gesture, landmarks);

        // 2. Classify continuous controls (Pinch/Swipe)
        if (landmarks[0]) {
          const hand = landmarks[0];
          const handHistory = historyRef.current.map(h => h[0]).filter(Boolean) as LandmarkPoint[][];
          
          // Pinch Zoom
          const pDist = getPinchDistance(hand);
          setPinchLevel(1 - pDist); // Invert so closer = 1

          // Swipe Control
          const sDir = classifySwipe(hand, handHistory);
          if (sDir) setSwipe(sDir);
        }

        // 3. Handle debounced triggers
        if (gesture === "THUMBS_UP") triggerThumbsUp();
        if (gesture === "WAVE") triggerWave();
        if (gesture === "FIST") triggerFist();
        if (gesture === "PEACE") triggerPeace();
        if (gesture === "FINGER_GUN") triggerFingerGun();
        if (gesture === "OPEN_PALM") triggerOpenPalm();
      }
    };

    workerRef.current = worker;
    return () => {
      worker.terminate();
      cancelAnimationFrame(rafRef.current);
    };
  }, [setGesture, setReady, setPinchLevel, debounceGesture]);

  // Animation frame loop to feed video frames to worker
  useEffect(() => {
    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = new OffscreenCanvas(640, 480);
      offscreenCtxRef.current = offscreenCanvasRef.current.getContext("2d");
    }

    const loop = () => {
      rafRef.current = requestAnimationFrame(loop);

      const now = performance.now();
      if (now - lastFrameRef.current < 1000 / MAX_FPS) return;
      lastFrameRef.current = now;

      const video = videoRef.current;
      const worker = workerRef.current;
      const ctx = offscreenCtxRef.current;
      const canvas = offscreenCanvasRef.current;

      if (!video || !worker || !ctx || !canvas || video.readyState < 2) return;

      canvas.width = 640;
      canvas.height = 480;
      ctx.drawImage(video, 0, 0, 640, 480);

      const bitmap = canvas.transferToImageBitmap();
      worker.postMessage(
        { type: "FRAME", bitmap, timestamp: now },
        [bitmap]
      );
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [videoRef]);

  return {
    currentGesture,
    isReady: useGestureStore((s) => s.isReady),
    landmarks: useGestureStore((s) => s.landmarks),
  };
}
