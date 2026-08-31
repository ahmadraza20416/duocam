/**
 * Capture API — REST endpoints for photos and videos.
 */
import client from "./client";
import type { CapturedPhoto, RecordedVideo, CaptureMetadata } from "../types/frame";

export async function saveCapture(blob: Blob, metadata: CaptureMetadata): Promise<CapturedPhoto> {
  const formData = new FormData();
  formData.append("image", blob, `capture_${Date.now()}.png`);
  formData.append("filter_applied", metadata.filterApplied);
  formData.append("gesture_trigger", metadata.gestureTrigger);
  formData.append("capture_mode", metadata.captureMode);
  formData.append("width", String(metadata.width));
  formData.append("height", String(metadata.height));
  formData.append("effects_applied", JSON.stringify(metadata.effectsApplied));

  const { data } = await client.post<CapturedPhoto>("/captures/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function listCaptures(page: number = 1): Promise<{
  results: CapturedPhoto[];
  count: number;
  next: string | null;
}> {
  const { data } = await client.get(`/captures/?page=${page}`);
  return data;
}

export async function deleteCapture(id: string): Promise<void> {
  await client.delete(`/captures/${id}/`);
}

export async function saveVideo(blob: Blob): Promise<RecordedVideo> {
  const formData = new FormData();
  formData.append("video", blob, `video_${Date.now()}.webm`);
  const { data } = await client.post<RecordedVideo>("/videos/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function listVideos(page: number = 1): Promise<{
  results: RecordedVideo[];
  count: number;
  next: string | null;
}> {
  const { data } = await client.get(`/videos/?page=${page}`);
  return data;
}

export async function deleteVideo(id: string): Promise<void> {
  await client.delete(`/videos/${id}/`);
}
