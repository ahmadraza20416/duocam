/**
 * Export API — export and sharing endpoints.
 */
import client from "./client";
import type { ExportOptions, BatchExportRequest, ShareData } from "../types/export";

export async function exportImage(
  imageId: string,
  options: ExportOptions
): Promise<Blob> {
  const { data } = await client.post(
    "/export/",
    {
      image_id: imageId,
      format: options.format,
      resolution: options.resolution,
      custom_width: options.customWidth,
      custom_height: options.customHeight,
      quality: options.quality,
      watermark: options.watermark,
      watermark_text: options.watermarkText,
      watermark_opacity: options.watermarkOpacity,
      watermark_position: options.watermarkPosition,
    },
    { responseType: "blob" }
  );
  return data;
}

export async function batchExport(request: BatchExportRequest): Promise<Blob> {
  const { data } = await client.post(
    "/export/batch/",
    {
      image_ids: request.imageIds,
      format: request.format,
      quality: request.quality,
      resolution: request.resolution,
    },
    { responseType: "blob" }
  );
  return data;
}

export async function createShareLink(imageId: string): Promise<ShareData> {
  const { data } = await client.post<ShareData>("/share/", { image_id: imageId });
  return data;
}
