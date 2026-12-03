import { z } from "zod";

export const soilCopyFields = {
  originTitle: "Titre — Origine géologique",
  originNote: "Note — Origine géologique",
  regionsTitle: "Titre — Régions",
  regionsNote: "Note — Régions",
  mineralsTitle: "Titre — Composition minérale",
  mineralsNote: "Note — Composition minérale",
  effectsTitle: "Titre — Influence sur le vin",
  effectsNote: "Note — Influence sur le vin",
  aopsTitle: "Titre — AOP associées",
  aopsNote: "Note — AOP associées",
} as const;

const copySchema = z.object(
  Object.fromEntries(Object.keys(soilCopyFields).map((field) => [
    field,
    z.string().trim().max(field.endsWith("Title") ? 140 : 700).optional(),
  ])) as Record<keyof typeof soilCopyFields, z.ZodOptional<z.ZodString>>,
);

const itemSchema = z.object({
  id: z.string().uuid(),
  title_fr: z.string().trim().min(1).max(140),
  description_fr: z.string().trim().min(1).max(2200),
  title_en: z.string().trim().max(140).optional(),
  description_en: z.string().trim().max(2200).optional(),
});

const collectionSchema = z.array(itemSchema).refine(
  (items) => new Set(items.map(({ id }) => id)).size === items.length,
  "Deux encadrés ont le même identifiant.",
);

export const soilDetailSectionsSchema = z.object({
  minerals: collectionSchema.optional(),
  effects: collectionSchema.optional(),
  fr: copySchema.optional(),
  en: copySchema.optional(),
});

export type SoilDetailSections = z.infer<typeof soilDetailSectionsSchema>;
export type SoilSectionItem = z.infer<typeof itemSchema>;
