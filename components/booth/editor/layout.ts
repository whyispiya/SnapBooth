import { FRAME_WIDTHS, PHOTO_RATIO } from "../presets";
import type { Design } from "../types";

export type Rect = { x: number; y: number; width: number; height: number };

export type StripLayout = {
  width: number;
  height: number;
  /** One per photo: the outer cell (includes the polaroid card) and the picture. */
  cells: { card: Rect; photo: Rect }[];
  footerHeight: number;
  filmGutter: number;
};

/** All geometry is in "design units"; the renderer scales it up or down. */
export function computeLayout(design: Design, count: number): StripLayout {
  const photoWidth = FRAME_WIDTHS[design.frameSize];
  const photoHeight = Math.round(photoWidth / PHOTO_RATIO);
  const polaroid = design.frameStyle === "polaroid";
  const side = polaroid ? 14 : 0;
  const bottom = polaroid ? 52 : 0;
  const cardWidth = photoWidth + side * 2;
  const cardHeight = photoHeight + side + bottom;

  const total = Math.max(count, 1);
  const columns = design.layout === "strip" ? 1 : design.layout === "grid" ? 2 : total;
  const rows = Math.ceil(total / columns);
  const filmGutter = design.frameStyle === "film" ? 34 : 0;
  const inset = design.padding + design.borderWidth;
  const footerHeight = design.showFooter ? 58 : 0;
  const contentWidth = columns * cardWidth + (columns - 1) * design.spacing;
  const width = contentWidth + (inset + filmGutter) * 2;
  const height = rows * cardHeight + (rows - 1) * design.spacing + inset * 2 + footerHeight;

  const cells = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inThisRow = Math.min(columns, count - row * columns);
    // Centre a short last row, e.g. three photos in a grid.
    const offset = ((columns - inThisRow) * (cardWidth + design.spacing)) / 2;
    const x = inset + filmGutter + offset + (index % columns) * (cardWidth + design.spacing);
    const y = inset + row * (cardHeight + design.spacing);
    return {
      card: { x, y, width: cardWidth, height: cardHeight },
      photo: { x: x + side, y: y + side, width: photoWidth, height: photoHeight },
    };
  });

  return { width, height, cells, footerHeight, filmGutter };
}
