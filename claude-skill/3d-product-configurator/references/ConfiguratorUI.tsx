'use client';

import { type CSSProperties, useId } from 'react';
import type { ProductConfig } from './types';

export interface Selection {
  finishId: string;
  tintId?: string;
  opacity: number;
  attached: Record<string, boolean>;
}

export interface ConfiguratorUIProps {
  config: ProductConfig;
  selection: Selection;
  onChange: (change: Partial<Selection>) => void;
}

export function ConfiguratorUI({ config, selection, onChange }: ConfiguratorUIProps) {
  const { finishes, tints, parts } = config;
  const id = useId(); // radio groups with the same name would share one choice across the page
  return (
    <form className="pc-controls" onSubmit={(e) => e.preventDefault()}>
      {tints && (
        <div className="pc-group">
          <Swatches
            name={`${id}-tint`}
            label={tints.label}
            options={tints.options}
            value={selection.tintId}
            onPick={(tintId) => onChange({ tintId, opacity: tints.options.find((t) => t.id === tintId)!.opacity })}
          />
          {tints.options.some((t) => t.opacity < 1) && (
            <label className="pc-slider">
              <span>Opacity <output>{Math.round(selection.opacity * 100)}%</output></span>
              <input
                type="range"
                min={5}
                max={95}
                value={Math.round(selection.opacity * 100)}
                onChange={(e) => onChange({ opacity: e.target.valueAsNumber / 100 })}
              />
            </label>
          )}
        </div>
      )}
      <Swatches
        name={`${id}-finish`}
        label={finishes.label}
        options={finishes.options}
        value={selection.finishId}
        onPick={(finishId) => onChange({ finishId })}
      />
      {parts.length > 0 && (
        <div className="pc-parts">
          {parts.map((part) => {
            const on = selection.attached[part.id];
            return (
              <button key={part.id} type="button" data-part={part.id} onClick={() => onChange({ attached: { ...selection.attached, [part.id]: !on } })}>
                {on ? part.detachLabel : part.attachLabel}
              </button>
            );
          })}
        </div>
      )}
    </form>
  );
}

interface SwatchesProps {
  name: string;
  label: string;
  options: { id: string; label: string; color: string; metalness?: number }[];
  value?: string;
  onPick: (id: string) => void;
}

/** Native radio buttons, so arrow keys and screen readers work without extra code. */
function Swatches({ name, label, options, value, onPick }: SwatchesProps) {
  return (
    <fieldset className="pc-swatches">
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.id} style={{ '--swatch': o.color } as CSSProperties}>
            <input type="radio" name={name} value={o.id} checked={o.id === value} onChange={() => onPick(o.id)} />
            <i aria-hidden="true" data-metal={(o.metalness ?? 0) > 0.8 || undefined} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
