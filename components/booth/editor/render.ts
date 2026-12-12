/*
 * The single source of truth for how a strip looks. The live preview and the
 * PNG export both call renderStrip(), only at different scales.
 */
import type { Decoration, Design } from "../types";
import type { StripLayout } from "./layout";

type Ctx = CanvasRenderingContext2D;

function roundedPath(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Perceived brightness of a #rrggbb colour, 0–255. */
function luminance(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  const r = value >> 16;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const isDark = (hex: string) => luminance(hex) < 140;

/** Caption colour that stays readable on the chosen background. */
function captionColor(background: string) {
  if (isDark(background)) return "#f4dce2";
  return luminance(background) > 245 ? "#98727c" : "#634049";
}

/** Distance from the strip edge to the stitched / double frame lines. */
const lineInset = (design: Design, filmGutter: number) =>
  design.borderWidth + Math.max(6, (design.padding - filmGutter) * 0.45);

const lineHeight = 1.2;

/** Unrotated size of a decoration in design units. */
export function measureDecoration(ctx: Ctx, item: Decoration, layout: StripLayout) {
  const px = item.size * Math.min(layout.width, layout.height);
  if (item.kind === "text") {
    const lines = item.value.split("\n");
    ctx.save();
    ctx.font = `${px}px ${item.font}`;
    const width = Math.max(px * 0.6, ...lines.map((line) => ctx.measureText(line).width));
    ctx.restore();
    return { width, height: lines.length * px * lineHeight, px };
  }
  if (item.kind === "emoji") return { width: px * 1.2, height: px * 1.2, px };
  if (item.value === "tape") return { width: px * 2.3, height: px * 0.65, px };
  if (item.value === "squiggle") return { width: px * 2, height: px * 0.6, px };
  return { width: px, height: px, px };
}

/** Draws a vector shape centred on the origin, `s` units wide. */
function drawShape(ctx: Ctx, name: string, s: number, color: string) {
  const h = s / 2;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.beginPath();

  if (name === "heart") {
    ctx.moveTo(0, h * 0.9);
    ctx.bezierCurveTo(-h * 1.5, -h * 0.05, -h * 0.8, -h * 1.25, 0, -h * 0.4);
    ctx.bezierCurveTo(h * 0.8, -h * 1.25, h * 1.5, -h * 0.05, 0, h * 0.9);
    ctx.fill();
  } else if (name === "star") {
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 ? h * 0.48 : h;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.fill();
  } else if (name === "sparkle") {
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(h * 0.12, -h * 0.12, h, 0);
    ctx.quadraticCurveTo(h * 0.12, h * 0.12, 0, h);
    ctx.quadraticCurveTo(-h * 0.12, h * 0.12, -h, 0);
    ctx.quadraticCurveTo(-h * 0.12, -h * 0.12, 0, -h);
    ctx.fill();
  } else if (name === "flower") {
    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * h * 0.55, Math.sin(angle) * h * 0.55, h * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === "tape") {
    const w = s * 1.15;
    const t = s * 0.32;
    const tooth = t / 3;
    ctx.globalAlpha = 0.78;
    ctx.moveTo(-w, -t);
    ctx.lineTo(w, -t);
    for (let i = 1; i <= 6; i++) ctx.lineTo(w - (i % 2) * tooth, -t + (i * t) / 3);
    ctx.lineTo(-w, t);
    for (let i = 1; i <= 6; i++) ctx.lineTo(-w + (i % 2) * tooth, t - (i * t) / 3);
    ctx.fill();
  } else {
    ctx.lineWidth = s * 0.13;
    ctx.lineCap = "round";
    ctx.moveTo(-s * 0.9, 0);
    for (let i = 0; i < 4; i++) {
      const start = -s * 0.9 + i * s * 0.45;
      ctx.quadraticCurveTo(start + s * 0.225, (i % 2 ? 1 : -1) * s * 0.36, start + s * 0.45, 0);
    }
    ctx.stroke();
  }
}

function drawDecoration(ctx: Ctx, item: Decoration, layout: StripLayout) {
  const { width, height, px } = measureDecoration(ctx, item, layout);
  ctx.save();
  ctx.translate(item.x * layout.width, item.y * layout.height);
  ctx.rotate((item.rotation * Math.PI) / 180);

  if (item.kind === "shape") {
    drawShape(ctx, item.value, px, item.color);
  } else if (item.kind === "emoji") {
    ctx.font = `${px}px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000";
    ctx.fillText(item.value, 0, px * 0.06);
  } else {
    ctx.font = `${px}px ${item.font}`;
    ctx.fillStyle = item.color;
    ctx.textAlign = item.align;
    ctx.textBaseline = "middle";
    const x = item.align === "left" ? -width / 2 : item.align === "right" ? width / 2 : 0;
    item.value.split("\n").forEach((line, index) => {
      ctx.fillText(line, x, -height / 2 + px * lineHeight * (index + 0.5));
    });
  }
  ctx.restore();
}

function drawFrameDetails(ctx: Ctx, design: Design, layout: StripLayout) {
  const { width, height, filmGutter } = layout;
  const border = design.borderWidth;
  const ink = isDark(design.background) ? "rgba(255,255,255,.75)" : "rgba(72,48,52,.55)";
  ctx.save();

  if (design.frameStyle === "film") {
    ctx.fillStyle = isDark(design.background) ? "#f7f1ec" : "#3a3234";
    const x = border + 10;
    for (let y = border + 16; y < height - border - 26; y += 40) {
      roundedPath(ctx, x, y, 17, 23, 4);
      ctx.fill();
      roundedPath(ctx, width - x - 17, y, 17, 23, 4);
      ctx.fill();
    }
  } else if (design.frameStyle === "stitched" || design.frameStyle === "double") {
    const inset = lineInset(design, filmGutter);
    ctx.strokeStyle = ink;
    ctx.lineWidth = design.frameStyle === "stitched" ? 3 : 2;
    if (design.frameStyle === "stitched") ctx.setLineDash([12, 9]);
    const lines = design.frameStyle === "double" ? [inset - 4, inset + 3] : [inset];
    for (const offset of lines) {
      roundedPath(ctx, offset, offset, width - offset * 2, height - offset * 2, Math.max(0, design.radius - offset));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderStrip(
  ctx: Ctx,
  design: Design,
  layout: StripLayout,
  photos: CanvasImageSource[],
  decorations: Decoration[],
  scale: number
) {
  const { width, height, cells, footerHeight } = layout;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.save();
  roundedPath(ctx, 0, 0, width, height, design.radius);
  ctx.clip();
  ctx.fillStyle = design.background;
  ctx.fillRect(0, 0, width, height);
  drawFrameDetails(ctx, design, layout);

  cells.forEach(({ card, photo }, index) => {
    if (design.frameStyle === "polaroid") {
      ctx.save();
      ctx.shadowColor = "rgba(60,40,35,.22)";
      // Shadows ignore the canvas transform, so scale them by hand.
      ctx.shadowBlur = 14 * scale;
      ctx.shadowOffsetY = 5 * scale;
      ctx.fillStyle = "#fffefb";
      ctx.fillRect(card.x, card.y, card.width, card.height);
      ctx.restore();
    }
    const image = photos[index];
    if (!image) return;
    ctx.save();
    roundedPath(ctx, photo.x, photo.y, photo.width, photo.height, design.photoRadius);
    ctx.clip();
    ctx.drawImage(image, photo.x, photo.y, photo.width, photo.height);
    ctx.restore();
  });

  if (footerHeight && design.footerText) {
    // Lift the caption clear of any frame line running under it.
    const framed = design.frameStyle === "stitched" || design.frameStyle === "double";
    const fromBottom = framed ? lineInset(design, layout.filmGutter) + 17 : design.borderWidth + 18;
    ctx.fillStyle = captionColor(design.background);
    ctx.font = `bold 22px ${design.footerFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(design.footerText, width / 2, height - fromBottom, width - 32);
  }

  if (design.borderWidth > 0) {
    const half = design.borderWidth / 2;
    ctx.strokeStyle = design.borderColor;
    ctx.lineWidth = design.borderWidth;
    roundedPath(ctx, half, half, width - design.borderWidth, height - design.borderWidth, Math.max(0, design.radius - half));
    ctx.stroke();
  }

  decorations.forEach((item) => drawDecoration(ctx, item, layout));
  ctx.restore();
}
