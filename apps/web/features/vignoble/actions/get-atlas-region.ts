"use server";

import { createClient } from "@/lib/supabase/server";
import { getAtlasCopy, type AtlasCopy } from "../queries/atlas-copy.queries";
import { getRegionHistoryMilestones } from "../queries/region-history.queries";
import { buildAopDetailHref } from "../lib/aop-slug";

const COLOR_FIELDS = [
  "wine_pct_red",
  "wine_pct_rose",
  "wine_pct_white",
  "wine_pct_sparkling",
  "wine_pct_liqueur",
] as const;

type RegionLink = {
  aop: { id: number; slug: string; name: string; status: string } & Record<
    (typeof COLOR_FIELDS)[number],
    number | null
  >;
  subregion: { slug: string };
};

export async function getAtlasRegion(id: string) {
  if (!/^[\da-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: region, error } = await supabase
    .from("wine_regions")
    .select("slug, status")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(`Failed to load atlas region: ${error.message}`);
  if (!region) return null;

  const [result, copy, milestones, subregionsResult] = await Promise.all([
    supabase
      .from("aop_subregion_link")
      .select(
        "aop:aop_id!inner(id,slug,name,status,wine_pct_red,wine_pct_rose,wine_pct_white,wine_pct_sparkling,wine_pct_liqueur),subregion:subregion_id!inner(slug)",
      )
      .eq("subregion.region_id", id)
      .is("subregion.deleted_at", null)
      .is("aop.deleted_at", null)
      .order("subregion_id")
      .order("aop_id")
      .overrideTypes<RegionLink[]>(),
    region.status === "published"
      ? getAtlasCopy(region.slug)
      : ({} as AtlasCopy),
    region.status === "published" ? getRegionHistoryMilestones(id) : [],
    supabase
      .from("subregions")
      .select("id, slug, name_fr, name_en, map_order")
      .eq("region_id", id)
      .is("deleted_at", null)
      .order("map_order", { ascending: true, nullsFirst: false })
      .order("name_fr"),
  ]);
  if (result.error)
    throw new Error(
      `Failed to load atlas appellations: ${result.error.message}`,
    );
  const colors = new Set<string>();
  const appellations = new Map<
    number,
    { id: number; slug: string; name: string; href: string | null }
  >();
  for (const { aop, subregion } of result.data ?? []) {
    if (appellations.has(aop.id)) continue;
    if (aop.status === "published") {
      for (const field of COLOR_FIELDS)
        if ((aop[field] ?? 0) > 0) colors.add(field);
    }
    appellations.set(aop.id, {
      id: aop.id,
      slug: aop.slug,
      name: aop.name,
      href:
        aop.status === "published"
          ? buildAopDetailHref(region.slug, aop.slug, {
              from: "map",
              subregion: subregion.slug,
            })
          : null,
    });
  }
  return {
    copy,
    milestones,
    colors: colors.size,
    appellations: [...appellations.values()],
    subregions: subregionsResult.error
      ? []
      : (subregionsResult.data ?? []).map((item) => ({
          id: item.id,
          slug: item.slug,
          name_fr: item.name_fr,
          name_en: item.name_en,
        })),
  };
}
