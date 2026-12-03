"use client";

import {
  GRAPE_RADAR_MAX,
  type GrapeRadarFields,
} from "@/lib/grape-radar";

const labelClass = "block text-[11px] text-slate-500 mb-0.5";
const inputClass =
  "h-8 w-full rounded border border-slate-200 bg-white px-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-200";

const AXES: Array<{ key: keyof GrapeRadarFields; label: string }> = [
  { key: "radar_acidity", label: "Acidité" },
  { key: "radar_body", label: "Puissance" },
  { key: "radar_aromatic_intensity", label: "Intensité aromatique" },
  { key: "radar_tannins", label: "Tanins" },
  { key: "radar_alcohol_potential", label: "Potentiel alcool" },
];

type Props = {
  value: GrapeRadarFields;
  onChange: (next: GrapeRadarFields) => void;
  disabled?: boolean;
};

const DISPLAY_MAX = 5;

/** Present scores out of five while retaining the stored scale for existing fiches. */
export function GrapeProfileRadarField({ value, onChange, disabled }: Props) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        Valeurs de <strong>0 à 5</strong>. Laissez un axe vide s’il n’est pas renseigné.
      </p>
      <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {AXES.map(({ key, label }) => (
          <div key={key}>
            <label className={labelClass} htmlFor={`grape-${key}`}>
              {label}
            </label>
            <select
              id={`grape-${key}`}
              disabled={disabled}
              value={value[key] === null ? "" : Math.round(value[key] * DISPLAY_MAX / GRAPE_RADAR_MAX)}
              onChange={(e) => {
                const raw = e.target.value;
                onChange({
                  ...value,
                  [key]: raw === "" ? null : Math.round(Number(raw) * GRAPE_RADAR_MAX / DISPLAY_MAX),
                });
              }}
              className={inputClass}
            >
              <option value="">—</option>
              {Array.from({ length: DISPLAY_MAX + 1 }, (_, score) => (
                <option key={score} value={score}>{score}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
