/**
 * Editor API — AI edit endpoints.
 */
import client from "./client";
import type { AIEditType } from "../types/editor";

export async function requestAIEdit(
  imageId: string,
  editType: AIEditType,
  params: Record<string, unknown> = {}
): Promise<{
  id: string;
  edited_image_url: string;
  processing_time_ms: number;
}> {
  const { data } = await client.post("/ai/edit/", {
    image_id: imageId,
    edit_type: editType,
    params,
  });
  return data;
}

export async function listEdits(page: number = 1): Promise<{
  results: Array<{
    id: string;
    edit_type: string;
    edited_image_url: string;
    thumbnail_url: string;
    created_at: string;
    processing_time_ms: number;
  }>;
  count: number;
}> {
  const { data } = await client.get(`/edits/?page=${page}`);
  return data;
}
