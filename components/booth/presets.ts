import type { Adjustments, Decoration, Design, FilterName, FrameSize } from "./types";

export const FRAME_WIDTHS: Record<FrameSize, number> = {
  compact: 360,
  standard: 480,
  wide: 640,
};

/** Width / height of every photo window. The capture preview uses it too. */
export const PHOTO_RATIO = 1 / 0.66;

export const FONTS = [
  { label: "Serif", value: "Georgia, 'Times New Roman', serif" },
  { label: "Clean", value: "Arial, Helvetica, sans-serif" },
  { label: "Script", value: "'Segoe Script', 'Snell Roundhand', 'Brush Script MT', cursive" },
  { label: "Bubbly", value: "'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', cursive" },
  { label: "Poster", value: "Impact, 'Arial Narrow Bold', sans-serif" },
  { label: "Typewriter", value: "'Courier New', Courier, monospace" },
];
const [SERIF, CLEAN, SCRIPT, BUBBLY, POSTER, TYPEWRITER] = FONTS.map((f) => f.value);

export const BACKGROUNDS = [
  { label: "Milk", value: "#fffdfb" },
  { label: "Blush", value: "#f4dce2" },
  { label: "Rose", value: "#e8aebd" },
  { label: "Butter", value: "#f8e9b0" },
  { label: "Matcha", value: "#d5e2c4" },
  { label: "Sky", value: "#d3e4f1" },
  { label: "Lilac", value: "#ddd3ee" },
  { label: "Kraft", value: "#d9c7ae" },
  { label: "Cherry", value: "#9f3048" },
  { label: "Ink", value: "#282525" },
];

export const EMOJIS = [
  "💖", "✨", "🎀", "🌸", "🌼", "🍓", "🍒", "🧸", "🐰", "🐱",
  "⭐", "🌈", "☁️", "🌙", "🦋", "🎉", "📸", "💌", "📌", "😎",
  "🥰", "😜", "👑", "🕶️",
];

export const SHAPES = [
  { value: "heart", label: "Heart", color: "#e8748f" },
  { value: "star", label: "Star", color: "#f0b93a" },
  { value: "sparkle", label: "Sparkle", color: "#c58c9b" },
  { value: "flower", label: "Flower", color: "#f3a6bd" },
  { value: "tape", label: "Washi tape", color: "#e8aebd" },
  { value: "squiggle", label: "Squiggle", color: "#7f8fc4" },
];

export const FILTERS: { value: FilterName; label: string }[] = [
  { value: "original", label: "Original" },
  { value: "bw", label: "B&W" },
  { value: "noir", label: "Noir" },
  { value: "sepia", label: "Sepia" },
  { value: "warm", label: "Warm" },
  { value: "cool", label: "Cool" },
  { value: "faded", label: "Faded" },
  { value: "vivid", label: "Vivid" },
];

export const NEUTRAL_ADJUSTMENTS: Adjustments = {
  filter: "original",
  brightness: 100,
  contrast: 100,
  saturation: 100,
};

/** Matches the strip the app exported before the editor existed. */
export const DEFAULT_DESIGN: Design = {
  layout: "strip",
  frameStyle: "classic",
  frameSize: "standard",
  background: "#fffdfb",
  borderColor: "#e8aebd",
  borderWidth: 0,
  spacing: 14,
  padding: 28,
  radius: 0,
  photoRadius: 0,
  showFooter: true,
  footerText: "SNAPBOOTH  ✦  GOOD TIMES",
  footerFont: SERIF,
};

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDecoration(
  kind: Decoration["kind"],
  value: string,
  overrides: Partial<Decoration> = {}
): Decoration {
  return {
    id: newId(),
    kind,
    value,
    x: 0.5,
    y: 0.5,
    size: kind === "text" ? 0.09 : 0.16,
    rotation: 0,
    color: "#7d4a5a",
    font: SERIF,
    align: "center",
    ...overrides,
  };
}

type DecorationSpec = [Decoration["kind"], string, Partial<Decoration>];

export type Preset = {
  id: string;
  label: string;
  swatch: [string, string];
  design: Partial<Design>;
  filter: FilterName;
  decorations: DecorationSpec[];
};

export const PRESETS: Preset[] = [
  {
    id: "cute",
    label: "Cute",
    swatch: ["#fbe3ea", "#e8748f"],
    design: { frameStyle: "classic", background: "#fbe3ea", borderColor: "#ffffff", borderWidth: 10, radius: 44, photoRadius: 26, padding: 30, spacing: 16, footerText: "so cute ♡", footerFont: BUBBLY },
    filter: "original",
    decorations: [
      ["emoji", "🎀", { x: 0.15, y: 0.048, size: 0.17, rotation: -18 }],
      ["shape", "heart", { x: 0.9, y: 0.28, size: 0.12, rotation: 14, color: "#e8748f" }],
      ["shape", "sparkle", { x: 0.09, y: 0.55, size: 0.11, color: "#ffffff" }],
      ["shape", "flower", { x: 0.9, y: 0.92, size: 0.15, color: "#f3a6bd" }],
    ],
  },
  {
    id: "vintage",
    label: "Vintage",
    swatch: ["#efe2c8", "#7a5a3c"],
    design: { frameStyle: "double", background: "#efe2c8", borderColor: "#7a5a3c", borderWidth: 0, radius: 6, photoRadius: 2, padding: 36, spacing: 18, footerText: "The good old days", footerFont: SERIF },
    filter: "sepia",
    decorations: [
      ["shape", "tape", { x: 0.12, y: 0.025, size: 0.13, rotation: -35, color: "#c9ae83" }],
      ["shape", "tape", { x: 0.88, y: 0.025, size: 0.13, rotation: 35, color: "#c9ae83" }],
    ],
  },
  {
    id: "minimal",
    label: "Minimal",
    swatch: ["#ffffff", "#292421"],
    design: { frameStyle: "classic", background: "#ffffff", borderColor: "#292421", borderWidth: 0, radius: 0, photoRadius: 0, padding: 42, spacing: 12, footerText: "snapbooth", footerFont: CLEAN },
    filter: "original",
    decorations: [],
  },
  {
    id: "retro",
    label: "Retro",
    swatch: ["#f2b950", "#b9472f"],
    design: { frameStyle: "double", background: "#f2b950", borderColor: "#b9472f", borderWidth: 14, radius: 30, photoRadius: 30, padding: 34, spacing: 18, footerText: "FAR OUT  ✶  FUN TIMES", footerFont: POSTER },
    filter: "warm",
    decorations: [
      ["shape", "star", { x: 0.11, y: 0.035, size: 0.15, rotation: -12, color: "#b9472f" }],
      ["shape", "squiggle", { x: 0.82, y: 0.025, size: 0.13, rotation: 8, color: "#2f6d70" }],
      ["shape", "star", { x: 0.91, y: 0.66, size: 0.11, rotation: 16, color: "#fff3d6" }],
    ],
  },
  {
    id: "scrapbook",
    label: "Scrapbook",
    swatch: ["#d9c7ae", "#5f7f73"],
    design: { frameStyle: "polaroid", background: "#d9c7ae", borderColor: "#8d735b", borderWidth: 0, radius: 10, photoRadius: 0, padding: 34, spacing: 20, footerText: "memories, vol. 1", footerFont: TYPEWRITER },
    filter: "faded",
    decorations: [
      ["shape", "tape", { x: 0.18, y: 0.03, size: 0.14, rotation: -28, color: "#8fb0a2" }],
      ["shape", "tape", { x: 0.85, y: 0.48, size: 0.14, rotation: 40, color: "#e8aebd" }],
      ["emoji", "📌", { x: 0.9, y: 0.04, size: 0.11, rotation: 18 }],
      ["text", "best day!", { x: 0.7, y: 0.93, size: 0.08, rotation: -5, color: "#4b3b34", font: SCRIPT }],
    ],
  },
];
