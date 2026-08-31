import { useState, useEffect, useRef, useCallback } from 'react';

export function useVision(videoRef) {
  const [isReady, setIsReady] = useState(false);
  const [results, setResults] = useState(null);
  const workerRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/visionWorker.js', import.meta.url));
    
    worker.onmessage = (e) => {
      if (e.data.type === 'READY') {
        setIsReady(true);
      } else if (e.data.type === 'RESULTS') {
        setResults(e.data);
      }
    };

    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  const loop = useCallback((time) => {
    const video = videoRef.current;
    const worker = workerRef.current;
    
    if (video && video.readyState >= 2 && worker && isReady) {
      // Draw to offscreen/transfer bitmap
      createImageBitmap(video).then(bitmap => {
        worker.postMessage({ type: 'FRAME', bitmap, timestamp: time }, [bitmap]);
      });
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [isReady]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loop]);

  return { isReady, results };
}
