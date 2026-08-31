/**
 * Gesture Worker — runs MediaPipe HandLandmarker in a Web Worker (Classic Mode).
 */
importScripts("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/vision_bundle.js");

declare const tasksVision: any;

let handLandmarker: any = null;
let lastTimestamp = 0;

async function initializeHandLandmarker() {
  try {
    const vision = await tasksVision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm"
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
  } catch (error) {
    self.postMessage({
      type: "ERROR",
      error: `Failed to initialize HandLandmarker: ${error}`,
    });
  }
}

self.onmessage = async (event) => {
  const { type, bitmap, timestamp } = event.data;

  if (type === "FRAME" && bitmap && handLandmarker) {
    if (timestamp - lastTimestamp < 33) {
      bitmap.close();
      return;
    }
    lastTimestamp = timestamp;

    try {
      const results = handLandmarker.detectForVideo(bitmap, timestamp);
      bitmap.close();

      if (results.landmarks && results.landmarks.length > 0) {
        const landmarks = results.landmarks.map((hand: any) =>
          hand.map((lm: any) => ({ x: lm.x, y: lm.y, z: lm.z }))
        );

        self.postMessage({
          type: "LANDMARKS",
          landmarks,
          timestamp,
        });
      } else {
        self.postMessage({
          type: "LANDMARKS",
          landmarks: [],
          timestamp,
        });
      }
    } catch {
      bitmap.close();
    }
  }
};

initializeHandLandmarker();
