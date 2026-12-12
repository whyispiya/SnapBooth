import { BACKGROUNDS, FONTS, PRESETS, type Preset } from "../presets";
import type { Design, FrameSize, FrameStyle, Layout } from "../types";
import { Choices, ColorPicker, Slider } from "./controls";

export default function FramePanel({
  design, onChange, onPreset,
}: {
  design: Design;
  onChange: (patch: Partial<Design>) => void;
  onPreset: (preset: Preset) => void;
}) {
  return (
    <>
      <fieldset className="control-group">
        <legend>Themes</legend>
        <div className="preset-row">
          {PRESETS.map((preset) => (
            <button key={preset.id} type="button" className="preset" onClick={() => onPreset(preset)}>
              <span style={{ background: preset.swatch[0], borderColor: preset.swatch[1] }} />
              {preset.label}
            </button>
          ))}
        </div>
      </fieldset>

      <ColorPicker label="Background" value={design.background} swatches={BACKGROUNDS} onChange={(background) => onChange({ background })} />

      <Choices<Layout>
        label="Layout"
        value={design.layout}
        options={[{ value: "strip", label: "Strip" }, { value: "grid", label: "Grid" }, { value: "row", label: "Side by side" }]}
        onChange={(layout) => onChange({ layout })}
      />
      <Choices<FrameStyle>
        label="Frame style"
        value={design.frameStyle}
        options={[
          { value: "classic", label: "Classic" }, { value: "polaroid", label: "Polaroid" },
          { value: "film", label: "Film" }, { value: "stitched", label: "Stitched" },
          { value: "double", label: "Double line" },
        ]}
        onChange={(frameStyle) => onChange({ frameStyle })}
      />
      <Choices<FrameSize>
        label="Frame size"
        value={design.frameSize}
        options={[{ value: "compact", label: "Compact" }, { value: "standard", label: "Standard" }, { value: "wide", label: "Wide" }]}
        onChange={(frameSize) => onChange({ frameSize })}
      />

      <Slider label="Photo spacing" value={design.spacing} min={0} max={60} onChange={(spacing) => onChange({ spacing })} />
      <Slider label="Padding" value={design.padding} min={0} max={80} onChange={(padding) => onChange({ padding })} />
      <Slider label="Strip corners" value={design.radius} min={0} max={80} onChange={(radius) => onChange({ radius })} />
      <Slider label="Photo corners" value={design.photoRadius} min={0} max={60} onChange={(photoRadius) => onChange({ photoRadius })} />
      <Slider label="Border thickness" value={design.borderWidth} min={0} max={28} onChange={(borderWidth) => onChange({ borderWidth })} />
      {design.borderWidth > 0 && (
        <ColorPicker label="Border colour" value={design.borderColor} swatches={BACKGROUNDS} onChange={(borderColor) => onChange({ borderColor })} />
      )}

      <fieldset className="control-group">
        <legend>Bottom caption</legend>
        <label className="check-row">
          <input type="checkbox" checked={design.showFooter} onChange={(event) => onChange({ showFooter: event.target.checked })} />
          Show caption
        </label>
        {design.showFooter && (
          <div className="field-row">
            <input
              type="text"
              value={design.footerText}
              maxLength={40}
              aria-label="Caption text"
              onChange={(event) => onChange({ footerText: event.target.value })}
            />
            <select value={design.footerFont} aria-label="Caption font" onChange={(event) => onChange({ footerFont: event.target.value })}>
              {FONTS.map((font) => <option key={font.label} value={font.value}>{font.label}</option>)}
            </select>
          </div>
        )}
      </fieldset>
    </>
  );
}
