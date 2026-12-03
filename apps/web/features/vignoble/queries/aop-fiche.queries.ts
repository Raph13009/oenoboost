import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n/config";

export type AopFicheEditorial = Partial<Record<Locale, Record<string, string>>>;

const LOCALES = ["fr", "en"] as const;
const PUBLIC_FIELDS = [
  "department",
  "coordinates",
  "intro",
  "ribbon",
  "recognitionDate",
  "chartSource",
  "figuresNote",
  "footerNote",
  "previewIntro",
  "historyTeaser",
  "soilsTeaser",
  "climateTeaser",
  "grapesTeaser",
];
const DOSSIER_FIELDS = [
  "memberTagline",
  "historyHeading",
  "soilsHeading",
  "climateHeading",
  "grapesHeading",
];

export async function getAopFichePresentation(
  id: number,
  hasFullAccess: boolean,
) {
  const supabase = await createClient();
  const fields = hasFullAccess
    ? [...PUBLIC_FIELDS, ...DOSSIER_FIELDS]
    : PUBLIC_FIELDS;
  const columns = LOCALES.flatMap((locale) =>
    fields.map(
      (field) => `${locale}_${field}:fiche_editorial->${locale}->>${field}`,
    ),
  ).join(",");
  const [detail, communes] = await Promise.all([
    supabase
      .from("aop_editorial")
      .select(columns)
      .eq("id", id)
      .maybeSingle()
      .overrideTypes<Record<string, string | null>, { merge: false }>(),
    supabase
      .from("communes_full_aop_link")
      .select("commune_code_insee", { count: "exact", head: true })
      .eq("aop_id", id),
  ]);
  // Allow the web build to be previewed before its additive migration runs.
  if (detail.error && detail.error.code !== "42703") {
    throw new Error(`Failed to load AOP fiche copy: ${detail.error.message}`);
  }
  const editorial: AopFicheEditorial = {};
  if (detail.data) {
    const values = detail.data;
    for (const locale of LOCALES) {
      editorial[locale] = {};
      for (const field of fields) {
        const value = values[`${locale}_${field}`];
        if (typeof value === "string") editorial[locale][field] = value;
      }
    }
  }
  return { editorial, communeCount: communes.count ?? null };
}
