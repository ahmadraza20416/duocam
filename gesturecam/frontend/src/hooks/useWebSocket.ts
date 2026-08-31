/**
 * useWebSocket — binary WebSocket connection for frame streaming.
 */
import { useRef, useCallback, useEffect, useState } from "react";
import { encodeFrameRequest, decodeFrameResponse } from "../lib/wsProtocol";
import { encodeCanvasToJpeg, decodeJpegToImageBitmap } from "../lib/frameEncoder";
import type { ProcessedFrame } from "../types/frame";

type ConnectionState = "connecting" | "connected" | "disconnected" | "error";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8000";
const MAX_RETRIES = 5;

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const retriesRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [connectionState, setConnectionState] = useState<ConnectionState>("disconnected");
  const [processedFrame, setProcessedFrame] = useState<ProcessedFrame | null>(null);
  const [latency, setLatency] = useState(0);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setConnectionState("connecting");
    
    // Auto-detect URL or use env override
    let wsUrl = WS_URL;
    if (!WS_URL.startsWith("ws")) {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      wsUrl = `${protocol}//${window.location.host}`;
    }
    
    const ws = new WebSocket(`${wsUrl}/ws/frame/`);
    ws.binaryType = "arraybuffer";

    ws.onopen = () => {
      setConnectionState("connected");
      retriesRef.current = 0;
    };

    ws.onmessage = async (event) => {
      if (!(event.data instanceof ArrayBuffer)) return;
      const response = decodeFrameResponse(event.data);
      if (!response) return;

      try {
        const bitmap = await decodeJpegToImageBitmap(response.jpegBytes);
        const now = performance.now();
        const roundTrip = now - response.echoTimestamp;
        setLatency(roundTrip > 0 && roundTrip < 10000 ? roundTrip : response.processingMs);
        setProcessedFrame({
          imageData: bitmap,
          processingMs: response.processingMs,
          timestamp: response.echoTimestamp,
        });
      } catch {
        // Decode failed
      }
    };

    ws.onclose = () => {
      setConnectionState("disconnected");
      if (retriesRef.current < MAX_RETRIES) {
        const delay = Math.min(1000 * 2 ** retriesRef.current, 16000);
        reconnectTimerRef.current = setTimeout(() => {
          retriesRef.current++;
          connect();
        }, delay);
      }
    };

    ws.onerror = () => {
      setConnectionState("error");
    };

    wsRef.current = ws;
  }, []);

  const sendFrame = useCallback(
    async (
      canvas: HTMLCanvasElement,
      filters: { enhance: boolean; genderSwap: boolean; beauty: boolean; bgBlur: boolean }
    ) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;

      try {
        const jpegBytes = await encodeCanvasToJpeg(canvas, 0.6);
        const timestamp = performance.now() & 0xffffffff;
        const buffer = encodeFrameRequest(jpegBytes, filters, timestamp);
        ws.send(buffer);
      } catch {
        // Encoding failed
      }
    },
    []
  );

  const disconnect = useCallback(() => {
    clearTimeout(reconnectTimerRef.current);
    retriesRef.current = MAX_RETRIES; // Prevent reconnect
    wsRef.current?.close();
    wsRef.current = null;
    setConnectionState("disconnected");
  }, []);

  useEffect(() => {
    connect();
    return disconnect;
  }, [connect, disconnect]);

  return { sendFrame, processedFrame, latency, connectionState, connect, disconnect };
}
