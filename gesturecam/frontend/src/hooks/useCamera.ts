/**
 * useCamera — manages webcam stream, zoom, and device selection.
 */
import { useEffect, useRef, useCallback } from "react";
import { useCameraStore } from "../store/cameraStore";

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const {
    stream, isReady, error, facingMode, zoomLevel,
    setStream, setError, setZoom, setZoomRange,
  } = useCameraStore();

  const startCamera = useCallback(async () => {
    try {
      const constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode,
          frameRate: { ideal: 30 },
        },
        audio: false,
      };

      // Stop existing stream cleanly
      const currentStream = useCameraStore.getState().stream;
      if (currentStream) {
        currentStream.getTracks().forEach((t) => t.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        try {
          await videoRef.current.play();
        } catch (playErr: any) {
          // Ignore AbortError caused by strict-mode double loading
          if (playErr.name !== "AbortError") throw playErr;
        }
      }

      // Check zoom capabilities
      const videoTrack = mediaStream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = videoTrack.getCapabilities?.() as MediaTrackCapabilities & {
          zoom?: { min: number; max: number };
        };
        if (capabilities?.zoom) {
          setZoomRange(capabilities.zoom.min, capabilities.zoom.max);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Camera access denied";
      setError(message);
    }
  }, [facingMode, setStream, setError, setZoomRange]);

  // Apply zoom
  useEffect(() => {
    if (!stream) return;
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) return;

    const capabilities = videoTrack.getCapabilities?.() as MediaTrackCapabilities & {
      zoom?: { min: number; max: number };
    };
    if (capabilities?.zoom) {
      const applyConstraints = videoTrack.applyConstraints as (
        c: MediaTrackConstraints & { advanced?: Array<{ zoom: number }> }
      ) => Promise<void>;
      applyConstraints({ advanced: [{ zoom: zoomLevel }] }).catch(() => {
        // Zoom not supported on this device
      });
    }
  }, [zoomLevel, stream]);

  // Start camera on mount
  useEffect(() => {
    startCamera();
    return () => {
      const currentStream = useCameraStore.getState().stream;
      currentStream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  return {
    videoRef,
    isReady,
    error,
    zoomLevel,
    setZoom,
    startCamera,
  };
}
