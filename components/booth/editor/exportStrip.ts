import type { Decoration, Design, Photo } from "../types";
import { loadImage, processPhoto } from "./filters";
import { computeLayout } from "./layout";
import { renderStrip } from "./render";

/** Stays under the canvas size limit of mobile Safari. */
const MAX_PIXELS = 16_000_000;

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function createStripBlob(photos: Photo[], design: Design, decorations: Decoration[]) {
  const chosen = photos.filter((photo) => photo.included);
  const processed = await Promise.all(
    chosen.map(async (photo) => processPhoto(await loadImage(photo.src), photo))
  );
  const layout = computeLayout(design, chosen.length);
  const scale = Math.min(2.5, Math.sqrt(MAX_PIXELS / (layout.width * layout.height)));

  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(layout.width * scale);
  canvas.height = Math.floor(layout.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  renderStrip(context, design, layout, processed, decorations, scale);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))), "image/png");
  });
}
