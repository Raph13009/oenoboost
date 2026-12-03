"use client";

import { useEffect, useState } from "react";
import { getSoilSections, saveSoilSections } from "@/app/admin/(cms)/soil-types/actions";
import { soilCopyFields, type SoilDetailSections, type SoilSectionItem } from "@/lib/soil-detail-sections";

const control = "rounded border border-slate-300 bg-white px-2 py-1 text-xs disabled:opacity-40";
const input = "w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm";
const sectionLabels = {
  minerals: "Composition minérale",
  effects: "Influence sur le vin",
} as const;
const fieldLabels = {
  title_fr: "Titre (FR)",
  description_fr: "Description (FR)",
  title_en: "Titre (EN)",
  description_en: "Description (EN)",
} as const;

type Collection = keyof typeof sectionLabels;
type ItemField = keyof typeof fieldLabels;

function CollectionEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: SoilSectionItem[];
  onChange: (items?: SoilSectionItem[]) => void;
}) {
  const items = value ?? [];

  function move(index: number, offset: number) {
    const next = [...items];
    const target = index + offset;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <fieldset className="space-y-3 rounded border border-slate-200 p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      {value === undefined && (
        <p className="text-xs text-slate-600">Le texte existant s’affiche tant que la liste n’est pas personnalisée.</p>
      )}
      {items.map((item, index) => (
        <div key={item.id} className="space-y-2 rounded border border-slate-200 p-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium">Encadré {index + 1}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={control} disabled={index === 0} onClick={() => move(index, -1)}>Monter</button>
              <button type="button" className={control} disabled={index === items.length - 1} onClick={() => move(index, 1)}>Descendre</button>
              <button type="button" className={control} onClick={() => onChange(items.filter(({ id }) => id !== item.id))}>Supprimer</button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(fieldLabels) as ItemField[]).map((field) => (
              <label key={field} className="space-y-1 text-xs">
                <span>{fieldLabels[field]}</span>
                <textarea
                  className={input}
                  value={item[field] ?? ""}
                  rows={field.startsWith("title") ? 1 : 3}
                  maxLength={field.startsWith("title") ? 140 : 2200}
                  onChange={(event) => onChange(items.map((entry) =>
                    entry.id === item.id ? { ...entry, [field]: event.target.value } : entry,
                  ))}
                />
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={control} onClick={() => onChange([
          ...items,
          { id: crypto.randomUUID(), title_fr: "", description_fr: "" },
        ])}>Ajouter un encadré</button>
        {value !== undefined && (
          <button type="button" className={control} onClick={() => onChange(undefined)}>Utiliser le texte existant</button>
        )}
      </div>
    </fieldset>
  );
}

export function SoilSectionsEditor({ soilId }: { soilId: string }) {
  const [content, setContent] = useState<SoilDetailSections | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    getSoilSections(soilId).then(({ content: next, error }) => {
      if (!active) return;
      if (error) setFeedback({ ok: false, message: error });
      else setContent(next ?? {});
    }).catch(() => {
      if (active) setFeedback({ ok: false, message: "Impossible de charger les encadrés." });
    });
    return () => { active = false; };
  }, [soilId]);

  async function save() {
    if (!content) return;
    setSaving(true);
    setFeedback(null);
    try {
      const { error } = await saveSoilSections(soilId, content);
      setFeedback(error
        ? { ok: false, message: error }
        : { ok: true, message: "Encadrés enregistrés." });
    } catch {
      setFeedback({ ok: false, message: "Impossible d’enregistrer les encadrés." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
      <h2 className="text-sm font-semibold">Encadrés de la fiche sol</h2>
      {!content && !feedback && <p role="status" className="text-xs">Chargement des encadrés…</p>}
      {content && (
        <fieldset disabled={saving} className="space-y-3">
          {(Object.keys(sectionLabels) as Collection[]).map((key) => (
            <CollectionEditor key={key} label={sectionLabels[key]} value={content[key]}
              onChange={(items) => setContent((current) => ({ ...current, [key]: items }))} />
          ))}
          <details className="rounded border border-slate-200 p-3">
            <summary className="cursor-pointer text-sm font-medium">Titres et notes pédagogiques</summary>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(Object.keys(soilCopyFields) as (keyof typeof soilCopyFields)[]).flatMap((key) =>
                (["fr", "en"] as const).map((locale) => (
                  <label key={`${key}-${locale}`} className="space-y-1 text-xs">
                    <span>{soilCopyFields[key]} ({locale.toUpperCase()})</span>
                    <textarea
                      className={input}
                      rows={key.endsWith("Title") ? 1 : 2}
                      maxLength={key.endsWith("Title") ? 140 : 700}
                      value={content[locale]?.[key] ?? ""}
                      onChange={(event) => setContent((current) => ({
                        ...current,
                        [locale]: { ...current?.[locale], [key]: event.target.value },
                      }))}
                    />
                  </label>
                )),
              )}
            </div>
          </details>
          <button className="rounded bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50" type="button" onClick={save}>
            {saving ? "Enregistrement…" : "Enregistrer les encadrés"}
          </button>
        </fieldset>
      )}
      {feedback && (
        <p role={feedback.ok ? "status" : "alert"} className={feedback.ok ? "text-sm text-green-700" : "text-sm text-red-700"}>
          {feedback.message}
        </p>
      )}
    </section>
  );
}
