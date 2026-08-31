/**
 * AI Worker — runs MediaPipe HandLandmarker in a Web Worker (Classic Mode).
 */
importScripts("https://unpkg.com/@mediapipe/tasks-vision/vision_bundle.js");

const { FilesetResolver, HandLandmarker } = tasksVision;

let handLandmarker = null;
let lastTimestamp = 0;

async function initializeHandLandmarker() {
  try {
    const vision = await FilesetResolver.forVisionTasks(
      "https://unpkg.com/@mediapipe/tasks-vision/wasm"
    );

    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "/models/hand_landmarker.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numHands: 1,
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
        const landmarks = results.landmarks.map((hand) =>
          hand.map((lm) => ({ x: lm.x, y: lm.y, z: lm.z }))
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
      if (bitmap) bitmap.close();
    }
  }
};

initializeHandLandmarker();
