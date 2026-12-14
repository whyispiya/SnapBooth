export type FrameSize = "compact" | "standard" | "wide";
export type Layout = "strip" | "grid" | "row";
export type FrameStyle = "classic" | "polaroid" | "film" | "stitched" | "double";
export type FilterName =
  | "original" | "bw" | "noir" | "sepia" | "warm" | "cool" | "faded" | "vivid";

export type Adjustments = {
  filter: FilterName;
  /** Percentages, where 100 leaves the photo unchanged. */
  brightness: number;
  contrast: number;
  saturation: number;
};

export type Photo = Adjustments & {
  id: string;
  src: string;
  /** Short mirrored, cropped moment around the shutter. */
  clip: ImageBitmap[];
  included: boolean;
};

export type Design = {
  layout: Layout;
  frameStyle: FrameStyle;
  frameSize: FrameSize;
  background: string;
  borderColor: string;
  borderWidth: number;
  spacing: number;
  padding: number;
  radius: number;
  photoRadius: number;
  showFooter: boolean;
  footerText: string;
  footerFont: string;
};

export type TextAlign = "left" | "center" | "right";

export type Decoration = {
  id: string;
  kind: "emoji" | "shape" | "text";
  /** Emoji character, shape name, or the text itself. */
  value: string;
  /** Centre of the decoration, as a fraction of strip width / height. */
  x: number;
  y: number;
  /** Fraction of the strip's shorter side, so it scales with the strip. */
  size: number;
  rotation: number;
  color: string;
  font: string;
  align: TextAlign;
  fromPreset?: boolean;
};
