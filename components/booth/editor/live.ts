/* Live Photo: the still strip's layout and renderer, with a moving clip in each frame. */
import { PHOTO_RATIO } from "../presets";
import type { Decoration, Design, Photo } from "../types";
import { applyAdjustments } from "./filters";
import { computeLayout } from "./layout";
import { renderStrip } from "./render";

export const FPS = 12;
const FRAMES = 30;

export function startSampler(video: HTMLVideoElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 540;
  canvas.height = Math.round(540 / PHOTO_RATIO);
  const context = canvas.getContext("2d")!;
  const frames: Promise<ImageBitmap>[] = [];
  const grab = () => {
    if (video.readyState < 2) return;
    const width = Math.min(video.videoWidth, video.videoHeight * PHOTO_RATIO);
    const height = width / PHOTO_RATIO;
    context.setTransform(-1, 0, 0, 1, canvas.width, 0); // mirrored, like the still
    context.drawImage(video, (video.videoWidth - width) / 2, (video.videoHeight - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
    frames.push(createImageBitmap(canvas));
  };
  grab();
  const timer = setInterval(grab, 1000 / FPS);
  return async () => {
    clearInterval(timer);
    const clip = (await Promise.all(frames)).slice(-FRAMES);
    while (clip.length && clip.length < FRAMES) clip.push(clip[clip.length - 1]);
    return clip;
  };
}

/** Returns the filtered picture for every photo at a given moment. */
export function createPainter(photos: Photo[]) {
  const canvases = photos.map(() => document.createElement("canvas"));
  return (tick: number) =>
    photos.map((photo, i) => {
      const frame = photo.clip[tick % photo.clip.length];
      const canvas = canvases[i];
      canvas.width = frame.width;
      canvas.height = frame.height;
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      context.drawImage(frame, 0, 0);
      applyAdjustments(context, photo);
      return canvas;
    });
}

export async function createLiveBlob(photos: Photo[], design: Design, decorations: Decoration[]) {
  const chosen = photos.filter((photo) => photo.included);
  const layout = computeLayout(design, chosen.length);
  const scale = Math.min(2, Math.sqrt(2_200_000 / (layout.width * layout.height)), 3840 / Math.max(layout.width, layout.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor((layout.width * scale) / 2) * 2; // video needs even sizes
  canvas.height = Math.floor((layout.height * scale) / 2) * 2;
  const context = canvas.getContext("2d")!;
  const paint = createPainter(chosen);
  const draw = (tick: number) => {
    renderStrip(context, design, layout, paint(tick), decorations, scale);
    // Video has no transparency, so rounded corners sit on white.
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = "source-over";
  };

  const types = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  for (const mimeType of types.filter((type) => MediaRecorder.isTypeSupported(type))) {
    draw(0);
    const stream = canvas.captureStream(30);
    const chunks: Blob[] = [];
    let failed = false;
    try {
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onerror = () => { failed = true; };
      const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
      recorder.start();
      const start = performance.now();
      // Two loops, so the motion repeats in players that do not loop.
      for (let tick = 0; tick < FRAMES * 2; tick++) {
        draw(tick);
        await new Promise((resolve) => setTimeout(resolve, start + ((tick + 1) * 1000) / FPS - performance.now()));
        if (document.hidden) throw new Error("hidden");
      }
      recorder.stop();
      await stopped;
    } catch (error) {
      if ((error as Error).message === "hidden") throw error;
      failed = true;
    } finally {
      stream.getTracks().forEach((track) => track.stop());
    }
    const blob = new Blob(chunks, { type: mimeType.split(";")[0] });
    if (!failed && blob.size > 0) return blob;
  }
  throw new Error("unsupported");
}
