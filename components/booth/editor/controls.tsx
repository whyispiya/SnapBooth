export function Slider({
  label, value, min, max, step = 1, unit = "", onChange,
}: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="slider">
      <span>{label}<output>{Math.round(value)}{unit}</output></span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function Choices<T extends string>({
  label, value, options, onChange,
}: {
  label: string; value: T; options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="control-group">
      <legend>{label}</legend>
      <div className="chips">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="chip"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ColorPicker({
  label, value, swatches, onChange,
}: {
  label: string; value: string; swatches: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="control-group">
      <legend>{label}</legend>
      <div className="swatches">
        {swatches.map((swatch) => (
          <button
            key={swatch.value}
            type="button"
            className="swatch"
            style={{ background: swatch.value }}
            title={swatch.label}
            aria-label={`${label}: ${swatch.label}`}
            aria-pressed={value === swatch.value}
            onClick={() => onChange(swatch.value)}
          />
        ))}
        <label className="swatch swatch-custom" title="Custom colour">
          <input
            type="color"
            value={value}
            aria-label={`${label}: custom colour`}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      </div>
    </fieldset>
  );
}
