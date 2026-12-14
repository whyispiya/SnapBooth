/*
 * Photo adjustments are applied to pixels directly rather than with
 * CanvasRenderingContext2D.filter, which Safari does not support.
 */
import { PHOTO_RATIO } from "../presets";
import type { Adjustments, FilterName } from "../types";

/** 3x4 colour matrix: [r, g, b, offset] for each output channel. */
type Matrix = number[];

const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

/** Returns the matrix that applies `first`, then `second`. */
function then(first: Matrix, second: Matrix): Matrix {
  const out: Matrix = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      let value = col === 3 ? second[row * 4 + 3] : 0;
      for (let k = 0; k < 3; k++) value += second[row * 4 + k] * first[k * 4 + col];
      out.push(value);
    }
  }
  return out;
}

const scale = (r: number, g = r, b = r): Matrix => [r, 0, 0, 0, 0, g, 0, 0, 0, 0, b, 0];

const contrast = (c: number): Matrix => {
  const o = 127.5 * (1 - c);
  return [c, 0, 0, o, 0, c, 0, o, 0, 0, c, o];
};

const saturate = (s: number): Matrix => {
  const r = 0.2126 * (1 - s);
  const g = 0.7152 * (1 - s);
  const b = 0.0722 * (1 - s);
  return [r + s, g, b, 0, r, g + s, b, 0, r, g, b + s, 0];
};

const SEPIA: Matrix = [
  0.393, 0.769, 0.189, 0,
  0.349, 0.686, 0.168, 0,
  0.272, 0.534, 0.131, 0,
];

const FILTER_MATRICES: Record<FilterName, Matrix> = {
  original: IDENTITY,
  bw: saturate(0),
  noir: then(then(saturate(0), contrast(1.4)), scale(0.94)),
  sepia: SEPIA,
  warm: then(scale(1.09, 1.01, 0.88), saturate(1.08)),
  cool: then(scale(0.91, 1, 1.12), saturate(0.95)),
  faded: then(then(saturate(0.75), contrast(0.8)), scale(1.08)),
  vivid: then(saturate(1.4), contrast(1.12)),
};

const cache = new WeakMap<HTMLImageElement, { key: string; canvas: HTMLCanvasElement }>();

export function applyAdjustments(context: CanvasRenderingContext2D, adjust: Adjustments) {
  const { width, height } = context.canvas;
  let m = then(FILTER_MATRICES[adjust.filter], scale(adjust.brightness / 100));
  m = then(then(m, contrast(adjust.contrast / 100)), saturate(adjust.saturation / 100));
  if (!m.some((value, i) => Math.abs(value - IDENTITY[i]) > 1e-6)) return;
  const pixels = context.getImageData(0, 0, width, height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    data[i] = m[0] * r + m[1] * g + m[2] * b + m[3];
    data[i + 1] = m[4] * r + m[5] * g + m[6] * b + m[7];
    data[i + 2] = m[8] * r + m[9] * g + m[10] * b + m[11];
  }
  context.putImageData(pixels, 0, 0);
}

/** Crops a photo to the strip's aspect ratio and applies its adjustments. */
export function processPhoto(image: HTMLImageElement, adjust: Adjustments): HTMLCanvasElement {
  const { filter, brightness, contrast: con, saturation } = adjust;
  const key = `${filter}|${brightness}|${con}|${saturation}`;
  const cached = cache.get(image);
  if (cached?.key === key) return cached.canvas;

  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  const cropWidth = Math.min(sourceWidth, sourceHeight * PHOTO_RATIO);
  const cropHeight = cropWidth / PHOTO_RATIO;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(cropWidth);
  canvas.height = Math.round(cropHeight);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return canvas;

  context.drawImage(
    image,
    (sourceWidth - cropWidth) / 2, (sourceHeight - cropHeight) / 2, cropWidth, cropHeight,
    0, 0, canvas.width, canvas.height
  );

  applyAdjustments(context, adjust);

  cache.set(image, { key, canvas });
  return canvas;
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}
