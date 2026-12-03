import { z } from "zod";

export const climateCopyFields = {
  subtitle: "Sous-titre de la fiche",
  definitionTitle: "Titre — Définition",
  characteristicsTitle: "Titre — Caractéristiques",
  temperatureTitle: "Résumé — Amplitude thermique",
  rainfallTitle: "Résumé — Pluviométrie",
  sunshineTitle: "Résumé — Ensoleillement",
  riskTitle: "Résumé — Gel et grêle",
  metricsNote: "Note — Caractéristiques",
  vineTitle: "Titre — Impact sur la vigne",
  regionsTitle: "Titre — Régions viticoles",
  regionsNote: "Note — Régions viticoles",
  grapesTitle: "Titre — Cépages adaptés",
  footerNote: "Note de fin de fiche",
} as const;

export const climateCopyKeys = Object.keys(climateCopyFields) as (keyof typeof climateCopyFields)[];
export const climateCopyMaxLength = (key: keyof typeof climateCopyFields) => key.endsWith("Note") ? 650 : 160;

const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || undefined).optional();
const editorialFields = Object.fromEntries(climateCopyKeys.map((key) => [
  key, optionalText(climateCopyMaxLength(key)),
])) as Record<keyof typeof climateCopyFields, ReturnType<typeof optionalText>>;

const language = z.object({
  ...editorialFields,
  grapes: z.record(z.string().uuid(), z.object({
    subtitle: optionalText(160),
    description: optionalText(650),
  })).optional(),
});

export const climateProfileCopySchema = z.object({
  fr: language.optional(),
  en: language.optional(),
});

export type ClimateProfileCopy = z.infer<typeof climateProfileCopySchema>;
