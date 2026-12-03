import { createClient } from "@/lib/supabase/server";
import { isPublishedStatus } from "@/lib/content-availability";
import type { EmblematicAop, Grape, RelatedGrape } from "../types";
import { expandRelatedGrapeLinks } from "../lib/related-grape-links";

const GRAPE_COLUMNS =
  "id, slug, name_fr, name_en, type, origin_country, origin_region_fr, origin_region_en, origin_latitude, origin_longitude, history_fr, history_en, crossings_fr, crossings_en, production_regions_fr, production_regions_en, production_countries, viticultural_traits_fr, viticultural_traits_en, tasting_traits_fr, tasting_traits_en, emblematic_wines_fr, emblematic_wines_en, radar_acidity, radar_body, radar_aromatic_intensity, radar_tannins, radar_alcohol_potential, is_premium, status, published_at, created_at, updated_at, deleted_at";

type GrapeCatalogRow = Pick<Grape,
  "id" | "slug" | "name_fr" | "name_en" | "production_regions_fr" |
  "production_regions_en" | "is_premium" | "profile_copy_fr" | "profile_copy_en" | "status"
>;

export async function getGrapeExamples(locale: "fr" | "en") {
  const supabase = await createClient();
  const colors = ["red", "white"] as const;
  const [red, white] = await Promise.all(colors.map(async (type) => {
    const { data, error } = await supabase
      .from("grapes_editorial")
      .select("name_fr, name_en")
      .eq("type", type)
      .eq("status", "published")
      .is("deleted_at", null)
      .order("name_fr")
      .limit(3);
    if (error) throw new Error(`Failed to fetch grape examples: ${error.message}`);
    return (data ?? []).map((grape) =>
      locale === "en" ? grape.name_en || grape.name_fr : grape.name_fr,
    );
  }));
  return { red, white };
}

export async function getGrapes(type?: "red" | "white") {
  const supabase = await createClient();

  function list(columns: string, table: "grapes_catalog_public" | "grapes_editorial" = "grapes_catalog_public") {
    const query = supabase
      .from(table)
      .select(columns)
      .order("name_fr", { ascending: true });
    return (type ? query.eq("type", type) : query)
      .overrideTypes<GrapeCatalogRow[], { merge: false }>();
  }

  const columns = "id, slug, name_fr, name_en, production_regions_fr, production_regions_en, is_premium, status";
  let result = await list(`${columns}, profile_copy_fr, profile_copy_en`);
  if (result.error?.code === "42P01" || result.error?.code === "42703") {
    result = await list(columns.replace(", status", ""), "grapes_editorial");
  }
  if (result.error) throw new Error(`Failed to fetch grapes: ${result.error.message}`);
  return (result.data ?? []).map((row) => ({
    ...row,
    status: ("status" in row ? row.status : "published") as string | null,
  }));
}

export async function getGrapeBySlug(slug: string) {
  const supabase = await createClient();
  const lookup = (columns: string) => supabase
    .from("grapes_editorial")
    .select(columns)
    .eq("slug", slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  const result = await lookup(`${GRAPE_COLUMNS}, profile_copy_fr, profile_copy_en, can_read_full`);
  if (result.error) throw new Error(`Failed to fetch grape: ${result.error.message}`);
  const grape = result.data as (Grape & { can_read_full: boolean }) | null;
  if (!grape || !isPublishedStatus(grape)) return null;
  return grape;
}

/** Total grapes (same filters as list queries). */
export async function getGrapesCount() {
  const supabase = await createClient();

  const query = supabase
    .from("grapes_editorial")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null);

  const { count, error } = await query;
  if (error) throw new Error(`Failed to count grapes: ${error.message}`);
  return count ?? 0;
}

/**
 * Structured AOP ↔ grape links (`aop_grape_link`).
 * Callers group by `wine_color`, then main/classic (`is_primary`) vs accessory.
 */
export async function getRelatedGrapesForAppellation(
  appellationId: number,
): Promise<RelatedGrape[]> {
  const supabase = await createClient();
  const { data: links, error: linksError } = await supabase
    .from("aop_grape_link")
    .select("grape_id, is_primary, wine_color")
    .eq("aop_id", appellationId);

  if (linksError) {
    throw new Error(`Failed to fetch appellation grapes: ${linksError.message}`);
  }

  const linkRows = ((links ?? []) as {
    grape_id: string | null;
    is_primary: boolean | null;
    wine_color: string | null;
  }[])
    .filter(
      (row): row is { grape_id: string; is_primary: boolean | null; wine_color: string | null } =>
        Boolean(row.grape_id),
    );

  const grapeIds = Array.from(new Set(linkRows.map((link) => link.grape_id)));

  if (grapeIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("grapes_editorial")
    .select("id, slug, name_fr, is_premium")
    .in("id", grapeIds)
    .eq("status", "published")
    .is("deleted_at", null);

  if (error) {
    throw new Error(`Failed to fetch related grapes: ${error.message}`);
  }

  return expandRelatedGrapeLinks(
    linkRows,
    (data ?? []) as Omit<RelatedGrape, "is_primary" | "wine_color">[],
  );
}

/**
 * Curated emblematic AOPs for a grape fiche (`grape_emblematic_aop_link`).
 * Resolves region/subregion slugs for AOP detail hrefs (same idea as soils).
 */
export async function getEmblematicAopsForGrape(
  grapeId: string,
): Promise<EmblematicAop[]> {
  const supabase = await createClient();
  const { data: links, error: linksError } = await supabase
    .from("grape_emblematic_aop_link")
    .select("aop_id, sort_order")
    .eq("grape_id", grapeId)
    .order("sort_order", { ascending: true });

  if (linksError) {
    throw new Error(
      `Failed to fetch grape emblematic AOP links: ${linksError.message}`,
    );
  }

  const linkRows = (links ?? []) as {
    aop_id: number | null;
    sort_order: number | null;
  }[];

  const aopIds = Array.from(
    new Set(
      linkRows
        .map((link) => link.aop_id)
        .filter((value): value is number => typeof value === "number"),
    ),
  );

  if (aopIds.length === 0) {
    return [];
  }

  const sortByAop = new Map(
    linkRows
      .filter(
        (row): row is { aop_id: number; sort_order: number | null } =>
          typeof row.aop_id === "number",
      )
      .map((row) => [row.aop_id, row.sort_order ?? 0] as const),
  );

  const { data: aops, error: aopsError } = await supabase
    .from("aop_editorial")
    .select("id, slug, name, status, published_at, deleted_at")
    .in("id", aopIds)
    .is("deleted_at", null);

  if (aopsError) {
    throw new Error(`Failed to fetch emblematic AOPs: ${aopsError.message}`);
  }

  const publishedAops = (aops ?? []) as {
    id: number;
    slug: string;
    name: string;
  }[];

  if (publishedAops.length === 0) {
    return [];
  }

  const { data: subLinkRows, error: subLinkErr } = await supabase
    .from("aop_subregion_link")
    .select("aop_id, subregion_id")
    .in(
      "aop_id",
      publishedAops.map((a) => a.id),
    )
    .not("subregion_id", "is", null);

  if (subLinkErr) {
    throw new Error(
      `Failed to fetch emblematic AOP navigation data: ${subLinkErr.message}`,
    );
  }

  const firstSubregionByAop = new Map<number, number>();
  for (const row of subLinkRows ?? []) {
    const aid = row.aop_id as number | null;
    const sid = row.subregion_id as number | null;
    if (aid == null || sid == null || firstSubregionByAop.has(aid)) continue;
    firstSubregionByAop.set(aid, sid);
  }

  const subIds = [...new Set(firstSubregionByAop.values())];
  const routeByAopId = new Map<
    number,
    { region_slug: string; subregion_slug: string }
  >();

  if (subIds.length > 0) {
    const { data: subregions, error: subErr } = await supabase
      .from("subregions")
      .select("id, slug, region_id")
      .in("id", subIds)
      .is("deleted_at", null);

    if (subErr) {
      throw new Error(
        `Failed to fetch subregions for grape AOP links: ${subErr.message}`,
      );
    }

    const regionIds = [
      ...new Set((subregions ?? []).map((s) => s.region_id)),
    ];

    const { data: regions, error: regErr } = await supabase
      .from("wine_regions")
      .select("id, slug")
      .in("id", regionIds)
      .is("deleted_at", null);

    if (regErr) {
      throw new Error(
        `Failed to fetch regions for grape AOP links: ${regErr.message}`,
      );
    }

    const regionSlugById = new Map(
      (regions ?? []).map((r) => [r.id, r.slug] as const),
    );
    const subById = new Map(
      (subregions ?? []).map((s) => [s.id, s] as const),
    );

    for (const [aopId, subId] of firstSubregionByAop) {
      const sub = subById.get(subId);
      if (!sub) continue;
      const regionSlug = regionSlugById.get(sub.region_id);
      if (!regionSlug || !sub.slug) continue;
      routeByAopId.set(aopId, {
        region_slug: regionSlug,
        subregion_slug: sub.slug,
      });
    }
  }

  return publishedAops
    .map((aop) => {
      const route = routeByAopId.get(aop.id);
      if (!route) return null;
      return {
        id: aop.id,
        slug: aop.slug,
        name: aop.name,
        region_slug: route.region_slug,
        subregion_slug: route.subregion_slug,
      } satisfies EmblematicAop;
    })
    .filter((row): row is EmblematicAop => row != null)
    .sort((a, b) => {
      const sa = sortByAop.get(a.id) ?? 0;
      const sb = sortByAop.get(b.id) ?? 0;
      if (sa !== sb) return sa - sb;
      return a.name.localeCompare(b.name, "fr", { sensitivity: "base" });
    });
}
