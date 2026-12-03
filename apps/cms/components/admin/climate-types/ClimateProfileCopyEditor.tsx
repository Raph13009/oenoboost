"use client";

import { useEffect, useState } from "react";
import {
  getClimateProfileCopy,
  saveClimateProfileCopy,
  type ClimateLinkedGrape,
} from "@/app/admin/(cms)/climate-types/actions";
import {
  climateCopyFields,
  climateCopyKeys,
  climateCopyMaxLength,
  type ClimateProfileCopy,
} from "@/lib/climate-profile-copy";

const locales = ["fr", "en"] as const;
const input = "w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm";

export function ClimateProfileCopyEditor({ id, grapes }: { id: string; grapes: ClimateLinkedGrape[] }) {
  const [copy, setCopy] = useState<ClimateProfileCopy | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    getClimateProfileCopy(id).then(({ copy: next, error }) => {
      if (!active) return;
      if (error) setFeedback({ ok: false, message: error });
      else setCopy(next ?? {});
    }).catch(() => {
      if (active) setFeedback({ ok: false, message: "Impossible de charger les textes." });
    });
    return () => { active = false; };
  }, [id]);

  async function save() {
    if (!copy) return;
    setSaving(true);
    setFeedback(null);
    try {
      const { error } = await saveClimateProfileCopy(id, copy);
      setFeedback(error
        ? { ok: false, message: error }
        : { ok: true, message: "Textes de la fiche enregistrés." });
    } catch {
      setFeedback({ ok: false, message: "Impossible d’enregistrer les textes." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
      <summary className="cursor-pointer text-sm font-semibold">Présentation de la fiche climat</summary>
      {!copy && !feedback && <p role="status" className="text-xs">Chargement des textes…</p>}
      {copy && (
        <fieldset disabled={saving} className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {climateCopyKeys.flatMap((key) => locales.map((locale) => (
              <label key={`${key}-${locale}`} className="space-y-1 text-xs">
                <span>{climateCopyFields[key]} ({locale.toUpperCase()})</span>
                <textarea
                  className={input}
                  rows={key.endsWith("Note") ? 2 : 1}
                  maxLength={climateCopyMaxLength(key)}
                  value={copy[locale]?.[key] ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    setCopy((current) => ({ ...current, [locale]: { ...current?.[locale], [key]: value } }));
                  }}
                />
              </label>
            )))}
          </div>
          {grapes.map((grape) => (
            <fieldset key={grape.id} className="grid gap-2 rounded border border-slate-200 p-2 sm:grid-cols-2">
              <legend className="px-1 text-xs font-medium">{grape.name_fr}</legend>
              {(["subtitle", "description"] as const).flatMap((key) => locales.map((locale) => (
                <label key={`${key}-${locale}`} className="space-y-1 text-xs">
                  <span>{key === "subtitle" ? "Sous-titre" : "Conseil pour ce climat"} ({locale.toUpperCase()})</span>
                  <textarea
                    className={input}
                    rows={key === "subtitle" ? 1 : 2}
                    maxLength={key === "subtitle" ? 160 : 650}
                    value={copy[locale]?.grapes?.[grape.id]?.[key] ?? ""}
                    onChange={(event) => {
                      const value = event.target.value;
                      setCopy((current) => ({
                        ...current,
                        [locale]: {
                          ...current?.[locale],
                          grapes: {
                            ...current?.[locale]?.grapes,
                            [grape.id]: { ...current?.[locale]?.grapes?.[grape.id], [key]: value },
                          },
                        },
                      }));
                    }}
                  />
                </label>
              )))}
            </fieldset>
          ))}
          <button type="button" className="rounded bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50" onClick={save}>
            {saving ? "Enregistrement…" : "Enregistrer les textes de la fiche"}
          </button>
        </fieldset>
      )}
      {feedback && (
        <p role={feedback.ok ? "status" : "alert"} className={feedback.ok ? "text-sm text-green-700" : "text-sm text-red-700"}>
          {feedback.message}
        </p>
      )}
    </details>
  );
}
