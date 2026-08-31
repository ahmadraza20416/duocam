/**
 * useMediaRecorder — handles video recording and photo capture.
 */
import { useRef, useCallback } from "react";
import { useCameraStore } from "../store/cameraStore";

export function useMediaRecorder() {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { stream, isRecording, setRecording } = useCameraStore();

  const startRecording = useCallback(() => {
    if (!stream || isRecording) return;

    chunksRef.current = [];
    const options: MediaRecorderOptions = {
      mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm",
      videoBitsPerSecond: 2500000,
    };

    const recorder = new MediaRecorder(stream, options);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
      onRecordingComplete(blob);
    };

    recorder.start(100); // Collect data every 100ms
    recorderRef.current = recorder;
    setRecording(true);
  }, [stream, isRecording, setRecording]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
      recorderRef.current = null;
      setRecording(false);
    }
  }, [setRecording]);

  const toggleRecording = useCallback(() => {
    if (isRecording) stopRecording();
    else startRecording();
  }, [isRecording, startRecording, stopRecording]);

  const capturePhoto = useCallback(
    (canvas: HTMLCanvasElement): Promise<Blob> => {
      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => blob ? resolve(blob) : reject(new Error("Capture failed")),
          "image/png",
          1.0
        );
      });
    },
    []
  );

  return { startRecording, stopRecording, toggleRecording, capturePhoto, isRecording };
}

function onRecordingComplete(blob: Blob) {
  // Dispatch custom event for the app to handle saving
  window.dispatchEvent(
    new CustomEvent("gesturecam:recording-complete", { detail: { blob } })
  );
}
