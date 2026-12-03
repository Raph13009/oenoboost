export const AOP_FICHE_FIELDS = {
  department: { label: "Département ou précision géographique", max: 100 },
  coordinates: { label: "Coordonnées à afficher", max: 100 },
  intro: { label: "Introduction publique", max: 400 },
  memberTagline: { label: "Accroche de l’espace membre", max: 240 },
  ribbon: { label: "Bandeau de repères publics", max: 250 },
  recognitionDate: {
    label: "Date de reconnaissance (si connue au jour près)",
    max: 80,
  },
  chartSource: { label: "Source du graphique", max: 400 },
  figuresNote: { label: "Notes des chiffres clés", max: 700 },
  footerNote: { label: "Sources du dossier", max: 600 },
  previewIntro: { label: "Introduction des aperçus Premium", max: 250 },
  historyTeaser: { label: "Aperçu public de l’histoire", max: 200 },
  soilsTeaser: { label: "Aperçu public des sols", max: 200 },
  climateTeaser: { label: "Aperçu public du climat", max: 200 },
  grapesTeaser: { label: "Aperçu public des cépages", max: 200 },
  historyHeading: { label: "Sous-titre de l’histoire", max: 150 },
  soilsHeading: { label: "Sous-titre des sols", max: 150 },
  climateHeading: { label: "Sous-titre du climat", max: 150 },
  grapesHeading: { label: "Sous-titre des cépages", max: 150 },
} as const;

type Field = keyof typeof AOP_FICHE_FIELDS;
export type AopFicheEditorial = Partial<
  Record<"fr" | "en", Partial<Record<Field, string>>>
>;

export function validateAopFicheEditorial(input: AopFicheEditorial) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      error: "La présentation de la fiche doit contenir du texte par langue.",
    };
  }
  const editorial: AopFicheEditorial = {};
  for (const locale of ["fr", "en"] as const) {
    const values: Partial<Record<Field, string>> = {};
    for (const [field, { label, max }] of Object.entries(AOP_FICHE_FIELDS) as [
      Field,
      (typeof AOP_FICHE_FIELDS)[Field],
    ][]) {
      const raw = input[locale]?.[field];
      if (raw === undefined) continue;
      if (typeof raw !== "string")
        return {
          error: `${label} (${locale.toUpperCase()}) doit être du texte.`,
        };
      const value = raw.trim();
      if (value.length > max)
        return {
          error: `${label} (${locale.toUpperCase()}) dépasse ${max} caractères.`,
        };
      if (value) values[field] = value;
    }
    if (Object.keys(values).length) editorial[locale] = values;
  }
  return { editorial };
}
