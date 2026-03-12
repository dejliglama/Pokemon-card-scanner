/**
 * Image utilities for card scanning.
 *
 * Cards don't need more than 800px resolution for Claude to identify them.
 * Compressing before upload cuts token costs and speeds up the round-trip.
 *
 * We do this on the main thread using a canvas — fast enough for card-sized
 * images. If you ever see jank with very large files (>8MB), consider moving
 * to an OffscreenCanvas in a Web Worker.
 */

export interface CompressedImage {
  base64: string;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
  originalSize: number;
  compressedSize: number;
}

const MAX_DIMENSION = 800;
const JPEG_QUALITY  = 0.85;

export async function compressImage(file: File): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      // Calculate new dimensions preserving aspect ratio
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width > height) {
          height = Math.round((height / width) * MAX_DIMENSION);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width / height) * MAX_DIMENSION);
          height = MAX_DIMENSION;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width  = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("No canvas context")); return; }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error("Canvas toBlob failed")); return; }
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result as string;
            const base64 = dataUrl.split(",")[1];
            resolve({
              base64,
              mediaType: "image/jpeg",
              originalSize: file.size,
              compressedSize: blob.size,
            });
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        },
        "image/jpeg",
        JPEG_QUALITY
      );
    };

    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image load failed")); };
    img.src = url;
  });
}

/** Create a local object URL for displaying the image as a thumbnail */
export function createThumbnailUrl(file: File): string {
  return URL.createObjectURL(file);
}
