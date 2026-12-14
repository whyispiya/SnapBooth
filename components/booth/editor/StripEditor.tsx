"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Download, Images, Palette, RotateCcw, Smile } from "lucide-react";
import { createDecoration, DEFAULT_DESIGN, NEUTRAL_ADJUSTMENTS, type Preset } from "../presets";
import type { Adjustments, Decoration, Design, Photo, TextAlign } from "../types";
import DecoratePanel from "./DecoratePanel";
import { createStripBlob, saveBlob } from "./exportStrip";
import FramePanel from "./FramePanel";
import { createLiveBlob } from "./live";
import { computeLayout } from "./layout";
import PhotosPanel from "./PhotosPanel";
import { measureDecoration } from "./render";
import StripPreview from "./StripPreview";
import { useProcessedPhotos } from "./useProcessedPhotos";

export type EditorTab = "frame" | "decorate" | "photos";

type Props = {
  photos: Photo[];
  setPhotos: React.Dispatch<React.SetStateAction<Photo[]>>;
  design: Design;
  setDesign: React.Dispatch<React.SetStateAction<Design>>;
  decorations: Decoration[];
  setDecorations: React.Dispatch<React.SetStateAction<Decoration[]>>;
  tab: EditorTab;
  setTab: (tab: EditorTab) => void;
  onBack: () => void;
  onRetake: (id: string) => void;
  cameraError: string;
};

const TABS = [
  { id: "frame", label: "Frame", Icon: Palette },
  { id: "decorate", label: "Decorate", Icon: Smile },
  { id: "photos", label: "Photos", Icon: Images },
] as const;

export default function StripEditor(props: Props) {
  const { photos, setPhotos, design, setDesign, decorations, setDecorations, tab, setTab } = props;
  const [selectedDecorationId, setSelectedDecorationId] = useState<string | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [live, setLive] = useState(false);
  const [message, setMessage] = useState("");

  const processed = useProcessedPhotos(photos);
  const included = photos.filter((photo) => photo.included);
  const selectedDecoration = decorations.find((item) => item.id === selectedDecorationId) ?? null;
  const ready = included.length > 0 && included.every((photo) => processed.has(photo.id));

  useEffect(() => {
    if (!confirmReset) return;
    const timer = setTimeout(() => setConfirmReset(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmReset]);

  const changeDecoration = (id: string, patch: Partial<Decoration>) =>
    setDecorations((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const deleteDecoration = (id: string) => {
    setDecorations((current) => current.filter((item) => item.id !== id));
    setSelectedDecorationId(null);
  };

  const addDecoration = (item: Decoration) => {
    setDecorations((current) => [...current, item]);
    setSelectedDecorationId(item.id);
  };

  function selectDecoration(id: string | null) {
    setSelectedDecorationId(id);
    if (id) setTab("decorate");
  }

  function selectPhoto(id: string) {
    setSelectedPhotoId(id);
    setTab("photos");
  }

  /** Aligns the lines of a text block and moves it to that side of the strip. */
  function alignText(item: Decoration, align: TextAlign) {
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;
    const layout = computeLayout(design, included.length);
    const inset = (design.padding + design.borderWidth + layout.filmGutter) / layout.width;
    const half = measureDecoration(context, item, layout).width / 2 / layout.width;
    const x = align === "center" ? 0.5 : align === "left" ? inset + half : 1 - inset - half;
    changeDecoration(item.id, { align, x: Math.min(1, Math.max(0, x)) });
  }

  function applyPreset(preset: Preset) {
    setDesign((current) => ({ ...current, ...preset.design }));
    setPhotos((current) => current.map((photo) => ({ ...photo, filter: preset.filter })));
    // Swap out the previous theme's decorations but keep the ones you added.
    setDecorations((current) => [
      ...current.filter((item) => !item.fromPreset),
      ...preset.decorations.map(([kind, value, overrides]) =>
        createDecoration(kind, value, { ...overrides, fromPreset: true })
      ),
    ]);
    setSelectedDecorationId(null);
  }

  function reset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    // The grid chosen before shooting stays.
    setDesign(({ layout, frameSize }) => ({ ...DEFAULT_DESIGN, layout, frameSize }));
    setDecorations([]);
    setPhotos((current) =>
      [...current]
        .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
        .map((photo) => ({ ...photo, ...NEUTRAL_ADJUSTMENTS, included: true }))
    );
    setSelectedDecorationId(null);
    setConfirmReset(false);
    setMessage("Back to the original strip.");
  }

  function swapPhotos(first: string, second: string) {
    setPhotos((current) => {
      const next = [...current];
      const a = next.findIndex((photo) => photo.id === first);
      const b = next.findIndex((photo) => photo.id === second);
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
  }

  function movePhoto(id: string, step: -1 | 1) {
    const index = photos.findIndex((photo) => photo.id === id);
    const other = photos[index + step];
    if (other) swapPhotos(id, other.id);
  }

  const adjustPhoto = (id: string, patch: Partial<Adjustments>) =>
    setPhotos((current) => current.map((photo) => (photo.id === id ? { ...photo, ...patch } : photo)));

  async function download() {
    setExporting(true);
    setMessage(live ? "Recording your Live Photo. Keep this tab open." : "");
    try {
      if (live) {
        const blob = await createLiveBlob(photos, design, decorations);
        saveBlob(blob, `snapbooth-live-photo.${blob.type.includes("mp4") ? "mp4" : "webm"}`);
      } else {
        saveBlob(await createStripBlob(photos, design, decorations), "snapbooth-photo-strip.png");
      }
      setMessage("Your download is ready.");
    } catch {
      setMessage(live ? "Could not record the Live Photo. Keep this tab open and try again, or use another browser." : "Could not create your photo strip. Try the compact frame size.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="editor">
      <div className="editor-bar">
        <div>
          <h1>Customize your strip</h1>
          <p aria-live="polite">{props.cameraError || message || "Drag stickers to move them. Drag one photo onto another to swap."}</p>
        </div>
        <div className="editor-actions">
          <button type="button" className="secondary-button" onClick={props.onBack} disabled={exporting}><ArrowLeft size={15} /> Retake all</button>
          <button type="button" className="secondary-button" onClick={reset}><RotateCcw size={15} /> {confirmReset ? "Tap again to reset" : "Reset"}</button>
          <div className="segmented" role="group" aria-label="Format">
            <button type="button" aria-pressed={!live} onClick={() => setLive(false)}>Still photo</button>
            <button type="button" aria-pressed={live} onClick={() => setLive(true)}>Live Photo</button>
          </div>
          <button type="button" className="primary-button download-main" onClick={download} disabled={!ready || exporting}>
            <Download size={16} /> {exporting ? "Creating…" : "Download"}
          </button>
        </div>
      </div>

      <div className="editor-grid">
        <StripPreview
          live={live}
          photos={included}
          processed={processed}
          design={design}
          decorations={decorations}
          selectedDecorationId={selectedDecorationId}
          selectedPhotoId={tab === "photos" ? selectedPhotoId : null}
          onSelectDecoration={selectDecoration}
          onSelectPhoto={selectPhoto}
          onChangeDecoration={changeDecoration}
          onDeleteDecoration={deleteDecoration}
          onSwapPhotos={swapPhotos}
        />

        <div className="editor-panel">
          <div className="tabs" role="tablist">
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
          <div className="tab-body" role="tabpanel">
            {tab === "frame" && (
              <FramePanel design={design} onChange={(patch) => setDesign((current) => ({ ...current, ...patch }))} onPreset={applyPreset} />
            )}
            {tab === "decorate" && (
              <DecoratePanel
                decorations={decorations}
                selected={selectedDecoration}
                onAdd={addDecoration}
                onChange={changeDecoration}
                onDelete={deleteDecoration}
                onSelect={setSelectedDecorationId}
                onBringToFront={(id) => setDecorations((current) => [...current.filter((item) => item.id !== id), ...current.filter((item) => item.id === id)])}
                onAlign={alignText}
                onClear={() => { setDecorations([]); setSelectedDecorationId(null); }}
              />
            )}
            {tab === "photos" && (
              <PhotosPanel
                photos={photos}
                processed={processed}
                selectedId={selectedPhotoId}
                onSelect={setSelectedPhotoId}
                onToggle={(id) => setPhotos((current) => current.map((photo) => (photo.id === id ? { ...photo, included: !photo.included } : photo)))}
                onMove={movePhoto}
                onRetake={(id) => { setSelectedPhotoId(id); if (!exporting) props.onRetake(id); }}
                onAdjust={adjustPhoto}
                onApplyToAll={({ filter, brightness, contrast, saturation }) =>
                  setPhotos((current) => current.map((photo) => ({ ...photo, filter, brightness, contrast, saturation })))
                }
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
