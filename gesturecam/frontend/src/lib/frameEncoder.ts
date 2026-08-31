/**
 * Frame encoder — converts canvas to JPEG blob for WebSocket transmission.
 */

/** Encode a canvas element to JPEG Uint8Array */
export async function encodeCanvasToJpeg(
  canvas: HTMLCanvasElement,
  quality: number = 0.6
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to encode canvas to JPEG"));
          return;
        }
        blob.arrayBuffer().then(
          (buffer) => resolve(new Uint8Array(buffer)),
          reject
        );
      },
      "image/jpeg",
      quality
    );
  });
}

/** Encode canvas to a specific format */
export async function encodeCanvasToFormat(
  canvas: HTMLCanvasElement,
  format: "png" | "jpeg" | "webp" = "png",
  quality: number = 0.9
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const mimeType =
      format === "png" ? "image/png" :
      format === "webp" ? "image/webp" :
      "image/jpeg";

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Failed to encode canvas to ${format}`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

/** Create an ImageBitmap from JPEG bytes */
export async function decodeJpegToImageBitmap(
  jpegBytes: Uint8Array
): Promise<ImageBitmap> {
  const blob = new Blob([jpegBytes as any], { type: "image/jpeg" });
  return createImageBitmap(blob);
}
