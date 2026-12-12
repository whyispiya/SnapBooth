import { AlignCenter, AlignLeft, AlignRight, BringToFront, Copy, Trash2, Type } from "lucide-react";
import { createDecoration, EMOJIS, FONTS, newId, SHAPES } from "../presets";
import type { Decoration, TextAlign } from "../types";
import { ColorPicker, Slider } from "./controls";

const TEXT_COLORS = [
  { label: "Plum", value: "#7d4a5a" }, { label: "Ink", value: "#282525" },
  { label: "White", value: "#ffffff" }, { label: "Pink", value: "#e8748f" },
  { label: "Gold", value: "#f0b93a" }, { label: "Teal", value: "#2f6d70" },
];

export default function DecoratePanel({
  decorations, selected, onAdd, onChange, onDelete, onSelect, onBringToFront, onAlign, onClear,
}: {
  decorations: Decoration[];
  selected: Decoration | null;
  onAdd: (item: Decoration) => void;
  onChange: (id: string, patch: Partial<Decoration>) => void;
  onDelete: (id: string) => void;
  onSelect: (id: string | null) => void;
  onBringToFront: (id: string) => void;
  onAlign: (item: Decoration, align: TextAlign) => void;
  onClear: () => void;
}) {
  // Cascade new items so they don't stack exactly on top of each other.
  const spot = () => {
    const step = decorations.length % 6;
    return { x: 0.3 + step * 0.08, y: 0.25 + step * 0.09 };
  };

  return (
    <>
      <button
        type="button"
        className="secondary-button add-text"
        onClick={() => onAdd(createDecoration("text", "your text", spot()))}
      >
        <Type size={15} /> Add text
      </button>

      {selected && (
        <div className="selection-card">
          <div className="selection-head">
            <strong>Selected {selected.kind === "text" ? "text" : "decoration"}</strong>
            <button type="button" className="link-button" onClick={() => onSelect(null)}>Done</button>
          </div>

          {selected.kind === "text" && (
            <>
              <textarea
                value={selected.value}
                rows={2}
                maxLength={120}
                aria-label="Text"
                onChange={(event) => onChange(selected.id, { value: event.target.value })}
              />
              <div className="field-row">
                <select value={selected.font} aria-label="Font" onChange={(event) => onChange(selected.id, { font: event.target.value })}>
                  {FONTS.map((font) => <option key={font.label} value={font.value}>{font.label}</option>)}
                </select>
                <div className="segmented" role="group" aria-label="Alignment">
                  {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([align, Icon]) => (
                    <button key={align} type="button" aria-label={`Align ${align}`} aria-pressed={selected.align === align} onClick={() => onAlign(selected, align)}>
                      <Icon size={15} />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {selected.kind !== "emoji" && (
            <ColorPicker label="Colour" value={selected.color} swatches={TEXT_COLORS} onChange={(color) => onChange(selected.id, { color })} />
          )}
          <Slider label={selected.kind === "text" ? "Text size" : "Size"} value={selected.size * 100} min={3} max={80} unit="%" onChange={(value) => onChange(selected.id, { size: value / 100 })} />
          <Slider label="Rotation" value={selected.rotation} min={-180} max={180} unit="°" onChange={(rotation) => onChange(selected.id, { rotation })} />

          <div className="button-row">
            <button type="button" className="small-button" onClick={() => onAdd({ ...selected, id: newId(), fromPreset: false, x: Math.min(selected.x + 0.06, 1), y: Math.min(selected.y + 0.04, 1) })}><Copy size={13} /> Duplicate</button>
            <button type="button" className="small-button" onClick={() => onBringToFront(selected.id)}><BringToFront size={13} /> To front</button>
            <button type="button" className="small-button danger" onClick={() => onDelete(selected.id)}><Trash2 size={13} /> Delete</button>
          </div>
        </div>
      )}

      <fieldset className="control-group">
        <legend>Stickers</legend>
        <div className="sticker-grid">
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`Add ${emoji} sticker`} onClick={() => onAdd(createDecoration("emoji", emoji, spot()))}>{emoji}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="control-group">
        <legend>Decorative shapes</legend>
        <div className="chips">
          {SHAPES.map((shape) => (
            <button key={shape.value} type="button" className="chip" onClick={() => onAdd(createDecoration("shape", shape.value, { ...spot(), color: shape.color }))}>{shape.label}</button>
          ))}
        </div>
      </fieldset>

      {decorations.length > 0 && (
        <fieldset className="control-group">
          <legend>On your strip</legend>
          <ul className="layer-list">
            {decorations.map((item) => (
              <li key={item.id}>
                <button type="button" className="chip" aria-pressed={selected?.id === item.id} onClick={() => onSelect(item.id)}>
                  {item.value.replace(/\n/g, " ").slice(0, 16) || "empty text"}
                </button>
                <button type="button" className="icon-button" aria-label={`Delete ${item.value}`} onClick={() => onDelete(item.id)}><Trash2 size={13} /></button>
              </li>
            ))}
          </ul>
          <button type="button" className="link-button" onClick={onClear}>Remove all decorations</button>
        </fieldset>
      )}
    </>
  );
}
