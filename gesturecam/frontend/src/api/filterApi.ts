/**
 * Filter API — toggle filters on the backend.
 */
import client from "./client";
import type { FilterType } from "../types/filters";

export async function toggleFilter(filter: FilterType): Promise<void> {
  await client.post("/filters/toggle/", { filter });
}

export async function getModelStatus(): Promise<{
  enhancement: boolean;
  gender_swap: boolean;
  beauty: boolean;
  background: boolean;
  style_transfer: boolean;
  super_resolution: boolean;
  inpainting: boolean;
  providers: string[];
}> {
  const { data } = await client.get("/models/status/");
  return data;
}

export async function getColorGradingPresets(): Promise<
  Array<{ id: string; name: string; description: string }>
> {
  const { data } = await client.get("/presets/color-grading/");
  return data.presets;
}
