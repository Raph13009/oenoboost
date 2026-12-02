import { createClient } from "@/lib/supabase/server";
import { resolveAopSlugCandidates } from "../lib/aop-slug";
import type { Appellation } from "../types";

const AOP_SUMMARY_COLUMNS =
  "id, slug, name, area_hectares, recognition_year, producer_count, production_volume_hl, price_range_min_eur, price_range_max_eur, is_grand_cru, wine_pct_red, wine_pct_rose, wine_pct_white, wine_pct_sparkling, wine_pct_liqueur, is_premium, status, created_at, updated_at, deleted_at, published_at";
const AOP_DOSSIER_COLUMNS =
  "history_fr, history_en, soils_description_fr, soils_description_en, climate_fr, climate_en, colors_grapes_fr, colors_grapes_en";
const AOP_COLUMNS = `${AOP_SUMMARY_COLUMNS}, ${AOP_DOSSIER_COLUMNS}`;

export type AopDossier = Pick<
  Appellation,
  | "history_fr"
  | "history_en"
  | "soils_description_fr"
  | "soils_description_en"
  | "climate_fr"
  | "climate_en"
  | "colors_grapes_fr"
  | "colors_grapes_en"
>;
export type AopFicheSummary = Omit<Appellation, keyof AopDossier>;

export async function getAppellations(
  subregionId: number,
): Promise<Appellation[]> {
  const supabase = await createClient();

  const query = supabase
    .from("aop_subregion_link")
    .select(`aop:aop_id(${AOP_COLUMNS})`)
    .eq("subregion_id", subregionId);

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to fetch appellations: ${error.message}`);
  }

  const rows = (data ?? []) as Array<{
    aop: Appellation | Appellation[] | null;
  }>;

  return rows
    .map((row) => {
      const raw = row.aop;
      const a = Array.isArray(raw) ? (raw[0] ?? null) : raw;
      if (!a || a.deleted_at) return null;
      return a;
    })
    .filter((r): r is Appellation => Boolean(r))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getAppellationBySlug(
  slug: string,
): Promise<AopFicheSummary | null> {
  const supabase = await createClient();
  const candidates = resolveAopSlugCandidates(slug);

  for (const candidate of candidates) {
    const { data, error } = await supabase
      .from("aop")
      .select(AOP_SUMMARY_COLUMNS)
      .eq("slug", candidate)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch appellation: ${error.message}`);
    }
    if (data) return data as AopFicheSummary;
  }

  return null;
}

export async function getAopDossier(
  id: number,
  isMember: boolean,
): Promise<AopDossier | null> {
  const supabase = await createClient();
  const query = supabase
    .from("aop")
    .select(AOP_DOSSIER_COLUMNS)
    .eq("id", id)
    .eq("status", "published")
    .is("deleted_at", null);
  if (!isMember) query.eq("is_premium", false);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`Failed to load AOP dossier: ${error.message}`);
  return data as AopDossier | null;
}
