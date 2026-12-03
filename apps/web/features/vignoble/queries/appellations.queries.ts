import { createClient } from "@/lib/supabase/server";
import { resolveAopSlugCandidates } from "../lib/aop-slug";
import type { Appellation } from "../types";

const AOP_COLUMNS =
  "id, slug, name, area_hectares, recognition_year, producer_count, production_volume_hl, price_range_min_eur, price_range_max_eur, history_fr, history_en, colors_grapes_fr, colors_grapes_en, soils_description_fr, soils_description_en, climate_fr, climate_en, is_grand_cru, wine_pct_red, wine_pct_rose, wine_pct_white, wine_pct_sparkling, wine_pct_liqueur, is_premium, status, created_at, updated_at, deleted_at, published_at";

type AppellationPreview = Pick<Appellation, "id" | "slug" | "name" | "area_hectares" | "status">;

export type ReadableAppellation = Appellation & { can_read_full: boolean };

export async function getAppellations(subregionId: number): Promise<AppellationPreview[]> {
  const supabase = await createClient();
  const links = await supabase
    .from("aop_subregion_link")
    .select("aop_id")
    .eq("subregion_id", subregionId);
  if (links.error) throw new Error(`Failed to fetch appellation links: ${links.error.message}`);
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
): Promise<ReadableAppellation | null> {
  const supabase = await createClient();
  const candidates = resolveAopSlugCandidates(slug);

  for (const candidate of candidates) {
    const { data, error } = await supabase
      .from("aop_editorial")
      .select(`${AOP_COLUMNS}, can_read_full`)
      .eq("slug", candidate)
      .eq("status", "published")
      .is("deleted_at", null)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch appellation: ${error.message}`);
    }
    // aop_editorial already filters published; geo-only AOPs are greyed in catalogues
    // via aop_catalog_public.has_editorial (#41), not blocked again here after Premium nulling.
    if (data) return data as ReadableAppellation;
  }

  return null;
}
