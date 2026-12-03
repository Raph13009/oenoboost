import { createClient } from "@/lib/supabase/server";
import { resolveAopSlugCandidates } from "../lib/aop-slug";
import type { Appellation } from "../types";

const AOP_SUMMARY_COLUMNS =
  "id, slug, name, area_hectares, recognition_year, producer_count, production_volume_hl, price_range_min_eur, price_range_max_eur, is_grand_cru, wine_pct_red, wine_pct_rose, wine_pct_white, wine_pct_sparkling, wine_pct_liqueur, is_premium, status, created_at, updated_at, deleted_at, published_at";
const AOP_DOSSIER_COLUMNS =
  "history_fr, history_en, soils_description_fr, soils_description_en, climate_fr, climate_en, colors_grapes_fr, colors_grapes_en";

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
export type AopFicheSummary = Omit<Appellation, keyof AopDossier> & {
  can_read_full: boolean;
};

type AppellationPreview = Pick<
  Appellation,
  "id" | "slug" | "name" | "area_hectares" | "status"
>;

export async function getAppellations(
  subregionId: number,
): Promise<AppellationPreview[]> {
  const supabase = await createClient();
  const links = await supabase
    .from("aop_subregion_link")
    .select("aop_id")
    .eq("subregion_id", subregionId);
  if (links.error) {
    throw new Error(`Failed to fetch appellation links: ${links.error.message}`);
  }
  const ids = [...new Set((links.data ?? []).map((link) => link.aop_id))];
  if (!ids.length) return [];

  const { data, error } = await supabase
    .from("aop_editorial")
    .select("id, slug, name, area_hectares, status")
    .in("id", ids)
    .order("name");
  if (error) throw new Error(`Failed to fetch appellations: ${error.message}`);
  return (data ?? []) as AppellationPreview[];
}

export async function getAppellationBySlug(
  slug: string,
): Promise<AopFicheSummary | null> {
  const supabase = await createClient();
  const candidates = resolveAopSlugCandidates(slug);

  for (const candidate of candidates) {
    const { data, error } = await supabase
      .from("aop_editorial")
      .select(`${AOP_SUMMARY_COLUMNS}, can_read_full`)
      .eq("slug", candidate)
      .eq("status", "published")
      .is("deleted_at", null)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch appellation: ${error.message}`);
    }
    // aop_editorial already filters published; geo-only AOPs are greyed in catalogues
    // via aop_catalog_public.has_editorial (#41), not blocked again here after Premium nulling.
    if (data) return data as AopFicheSummary;
  }

  return null;
}

export async function getAopDossier(
  id: number,
): Promise<AopDossier | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("aop_editorial")
    .select(`${AOP_DOSSIER_COLUMNS}, can_read_full`)
    .eq("id", id)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(`Failed to load AOP dossier: ${error.message}`);
  if (!data || !data.can_read_full) return null;
  const { can_read_full: _canReadFull, ...dossier } = data;
  return dossier as AopDossier;
}
