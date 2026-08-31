importScripts("/lib/vision_bundle.js");
const { FilesetResolver, HandLandmarker, FaceLandmarker, ImageSegmenter } = self.tasksVision;


let handLandmarker;
let faceLandmarker;
let imageSegmenter;

async function init() {
  try {
    const vision = await FilesetResolver.forVisionTasks(
      "/lib/wasm"
    );

    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numHands: 2,
    });

    faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      outputFaceBlendshapes: true,
    });

    imageSegmenter = await ImageSegmenter.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmentation/float16/latest/selfie_segmentation.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      outputCategoryMask: true,
    });

    self.postMessage({ type: "READY" });
  } catch (e) {
    console.error("Worker Init Error:", e);
    self.postMessage({ type: "ERROR", error: e.message });
  }
}

self.onmessage = async (e) => {
  const { type, bitmap, timestamp } = e.data;
  if (type !== "FRAME" || !handLandmarker || !faceLandmarker) return;

  try {
    const handResults = handLandmarker.detectForVideo(bitmap, timestamp);
    const faceResults = faceLandmarker.detectForVideo(bitmap, timestamp);
    
    let segmentationResults = null;
    if (imageSegmenter) {
      imageSegmenter.segmentForVideo(bitmap, timestamp, (result) => {
        segmentationResults = result.categoryMask.getAsUint8Array();
      });
    }

    bitmap.close();
    
    self.postMessage({ 
      type: "RESULTS", 
      landmarks: handResults.landmarks,
      faceLandmarks: faceResults.faceLandmarks,
      faceBlendshapes: faceResults.faceBlendshapes,
      segmentationMask: segmentationResults,
      timestamp 
    });
  } catch (err) {
    console.error("Worker frame error:", err);
    if (bitmap) bitmap.close();
  }
};

init();