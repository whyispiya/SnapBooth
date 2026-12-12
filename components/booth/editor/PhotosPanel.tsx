import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUp, Check, RefreshCw } from "lucide-react";
import { FILTERS, NEUTRAL_ADJUSTMENTS } from "../presets";
import type { Adjustments, Photo } from "../types";
import { Choices, Slider } from "./controls";

function Thumbnail({ source }: { source?: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (canvas && source) canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
  }, [source]);
  return <canvas ref={ref} width={240} height={158} />;
}

export default function PhotosPanel({
  photos, processed, selectedId, onSelect, onToggle, onMove, onRetake, onAdjust, onApplyToAll,
}: {
  photos: Photo[];
  processed: Map<string, HTMLCanvasElement>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onMove: (id: string, step: -1 | 1) => void;
  onRetake: (id: string) => void;
  onAdjust: (id: string, patch: Partial<Adjustments>) => void;
  onApplyToAll: (from: Photo) => void;
}) {
  const selectedIndex = Math.max(0, photos.findIndex((photo) => photo.id === selectedId));
  const selected = photos[selectedIndex];
  const includedCount = photos.filter((photo) => photo.included).length;

  return (
    <>
      <p className="panel-hint">
        Choose a photo to edit it. Reorder with the arrows, or drag photos on the preview.
        {" "}{includedCount} of {photos.length} are on your strip.
      </p>
      <ol className="photo-list">
        {photos.map((photo, index) => (
          <li key={photo.id} className={photo.id === selected.id ? "is-selected" : ""}>
            <button type="button" className={`photo-pick${photo.included ? "" : " is-off"}`} onClick={() => onSelect(photo.id)} aria-label={`Edit photo ${index + 1}`} aria-pressed={photo.id === selected.id}>
              <Thumbnail source={processed.get(photo.id)} />
              <span>{index + 1}</span>
            </button>
            <div className="photo-tools">
              <button type="button" className="icon-button" aria-pressed={photo.included} aria-label={`${photo.included ? "Exclude" : "Include"} photo ${index + 1}`} title={photo.included ? "On the strip" : "Hidden"} onClick={() => onToggle(photo.id)}><Check size={14} /></button>
              <button type="button" className="icon-button" aria-label={`Move photo ${index + 1} earlier`} disabled={index === 0} onClick={() => onMove(photo.id, -1)}><ArrowUp size={14} /></button>
              <button type="button" className="icon-button" aria-label={`Move photo ${index + 1} later`} disabled={index === photos.length - 1} onClick={() => onMove(photo.id, 1)}><ArrowDown size={14} /></button>
            </div>
          </li>
        ))}
      </ol>

      <div className="selection-card">
        <div className="selection-head">
          <strong>Photo {selectedIndex + 1}</strong>
          <button type="button" className="small-button" onClick={() => onRetake(selected.id)}><RefreshCw size={13} /> Retake</button>
        </div>
        <Choices label="Filter" value={selected.filter} options={FILTERS} onChange={(filter) => onAdjust(selected.id, { filter })} />
        <Slider label="Brightness" value={selected.brightness} min={50} max={150} unit="%" onChange={(brightness) => onAdjust(selected.id, { brightness })} />
        <Slider label="Contrast" value={selected.contrast} min={50} max={150} unit="%" onChange={(contrast) => onAdjust(selected.id, { contrast })} />
        <Slider label="Saturation" value={selected.saturation} min={0} max={200} unit="%" onChange={(saturation) => onAdjust(selected.id, { saturation })} />
        <div className="button-row">
          <button type="button" className="small-button" onClick={() => onApplyToAll(selected)}>Apply to all photos</button>
          <button type="button" className="small-button" onClick={() => onAdjust(selected.id, NEUTRAL_ADJUSTMENTS)}>Reset photo</button>
        </div>
      </div>
    </>
  );
}
