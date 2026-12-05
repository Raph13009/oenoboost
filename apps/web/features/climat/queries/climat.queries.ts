import { createClient } from "@/lib/supabase/server";
import { orderClimateCatalog } from "../catalog";
import type {
  ClimateMapFeatureCollection,
  ClimateProfileCopy,
  ClimateType,
  RelatedClimateGrape,
  RelatedClimateRegion,
} from "../types";

const CLIMATE_COLUMNS =
  "id, slug, name_fr, name_en, color_hex, definition_fr, definition_en, characteristics_fr, characteristics_en, temperature_amplitude_fr, temperature_amplitude_en, rainfall_fr, rainfall_en, sunshine_fr, sunshine_en, frost_hail_risk_fr, frost_hail_risk_en, vine_wine_impact_fr, vine_wine_impact_en, carousel_order, is_premium, status, published_at, created_at, updated_at, deleted_at";

export async function getPublishedClimates(): Promise<
  Pick<ClimateType, "id" | "slug" | "name_fr" | "name_en" | "color_hex" | "status">[]
> {
  const climates = await getClimateCatalogItems();
  return climates
    .filter((climate) => climate.status === "published")
    .map(({ id, slug, name_fr, name_en, color_hex, status }) => ({
      id,
      slug,
      name_fr,
      name_en,
      color_hex,
      status,
    }));
}

/** Catalogue: published + draft/archived (greyed, not openable). */
export async function getClimateCatalogItems(): Promise<
  Pick<
    ClimateType,
    | "id"
    | "slug"
    | "name_fr"
    | "name_en"
    | "color_hex"
    | "carousel_order"
    | "is_premium"
    | "status"
    | "published_at"
    | "created_at"
    | "updated_at"
    | "deleted_at"
  >[]
> {
  const supabase = await createClient();
  const catalogColumns =
    "id, slug, name_fr, name_en, color_hex, carousel_order, is_premium, status, published_at, created_at, updated_at, deleted_at";

  let result = await supabase
    .from("climate_types_catalog_public")
    .select(catalogColumns)
    .order("carousel_order", { ascending: true, nullsFirst: false });

  if (result.error?.code === "42P01") {
    result = await supabase
      .from("climate_types_editorial")
      .select("id, slug, name_fr, name_en, color_hex, carousel_order, is_premium, status, published_at, created_at, updated_at, deleted_at")
      .is("deleted_at", null)
      .order("carousel_order", { ascending: true, nullsFirst: false });
  }

  if (result.error) {
    throw new Error(`Failed to fetch climates: ${result.error.message}`);
  }

  return (result.data ?? []) as Awaited<ReturnType<typeof getClimateCatalogItems>>;
}

export async function getClimateBySlug(
  slug: string,
): Promise<(ClimateType & { can_read_full: boolean }) | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("climate_types_editorial")
    .select(`${CLIMATE_COLUMNS}, can_read_full`)
    .eq("slug", slug)
    .is("deleted_at", null)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch climate: ${error.message}`);
  }

  return (data ?? null) as (ClimateType & { can_read_full: boolean }) | null;
}

export async function getClimateMapGeojson(): Promise<ClimateMapFeatureCollection> {
  const empty: ClimateMapFeatureCollection = {
    type: "FeatureCollection",
    features: [],
  };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_climate_map_geojson");

  // Soft-fail: map geometry must not take down /climat (seen in prod after #51 revoke).
  if (error) {
    console.error(`Failed to fetch climate map: ${error.message}`);
    return empty;
  }

  const fc = data as ClimateMapFeatureCollection | null;
  if (!fc || fc.type !== "FeatureCollection") return empty;
  return fc;
}

export async function getRelatedRegionsForClimate(
  climateId: string,
): Promise<RelatedClimateRegion[]> {
  const supabase = await createClient();
  const { data: links, error: linksError } = await supabase
    .from("climate_wine_region_link")
    .select("region_id, is_primary")
    .eq("climate_id", climateId);

  if (linksError) {
    throw new Error(`Failed to fetch climate regions: ${linksError.message}`);
  }

  const rows = links ?? [];
  if (rows.length === 0) return [];

  const regionIds = rows.map((r) => r.region_id as string);
  const primaryByRegion = new Map(
    rows.map((r) => [r.region_id as string, Boolean(r.is_primary)]),
  );

  const { data: regions, error } = await supabase
    .from("wine_regions")
    .select("id, slug, name_fr, name_en")
    .in("id", regionIds)
    .is("deleted_at", null)
    .eq("status", "published")
    .order("name_fr", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch related regions: ${error.message}`);
  }

  const published = ((regions ?? []) as Array<{
    id: string;
    slug: string;
    name_fr: string;
    name_en: string;
  }>).map((region) => ({
    ...region,
    is_primary: primaryByRegion.get(region.id) ?? false,
    hasPublishedLink: true,
  }));

  if (published.length === regionIds.length) return published;

  // The public map already provides the labels of linked regions with draft fiches.
  // Show those labels only when an outline is publicly available, without a dead link.
  const publishedIds = new Set(published.map((region) => region.id));
  const map = await getClimateMapGeojson().catch(() => null);
  if (!map) return published;

  const extra = new Map<string, RelatedClimateRegion>();
  for (const { properties } of map.features) {
    const id = properties.region_id;
    if (!primaryByRegion.has(id) || publishedIds.has(id)) continue;
    extra.set(id, {
      id,
      slug: properties.region_slug,
      name_fr: properties.region_name_fr,
      name_en: properties.region_name_en,
      is_primary: primaryByRegion.get(id) ?? false,
      hasPublishedLink: false,
    });
  }

  return [...published, ...extra.values()].sort((a, b) => a.name_fr.localeCompare(b.name_fr, "fr"));
}

export async function getRelatedGrapesForClimate(
  climateId: string,
): Promise<RelatedClimateGrape[]> {
  const supabase = await createClient();
  const { data: links, error: linksError } = await supabase
    .from("climate_grape_link")
    .select("grape_id")
    .eq("climate_id", climateId);

  if (linksError) {
    throw new Error(`Failed to fetch climate grapes: ${linksError.message}`);
  }

  const grapeIds = (links ?? [])
    .map((l) => l.grape_id as string)
    .filter(Boolean);
  if (grapeIds.length === 0) return [];

  const { data, error } = await supabase
    .from("grapes_editorial")
    .select("id, slug, name_fr, name_en, type")
    .in("id", grapeIds)
    .is("deleted_at", null)
    .eq("status", "published")
    .order("name_fr", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch related grapes: ${error.message}`);
  }

  return (data ?? []) as RelatedClimateGrape[];
}

export async function getClimateProfileCopy(id: string): Promise<ClimateProfileCopy> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("climate_profile_copy")
    .select("content")
    .eq("climate_id", id)
    .maybeSingle();
  if (error && !["42P01", "PGRST205"].includes(error.code)) {
    throw new Error(`Failed to fetch climate profile copy: ${error.message}`);
  }
  return (data?.content ?? {}) as ClimateProfileCopy;
}

export async function getClimateProfilePosition(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("climate_types_editorial")
    .select("id, slug")
    .is("deleted_at", null)
    .eq("status", "published")
    .order("carousel_order", { ascending: true, nullsFirst: false })
    .order("name_fr");
  if (error) throw new Error(`Failed to get climate position: ${error.message}`);
  const published = orderClimateCatalog(data ?? []);
  const position = published.findIndex((climate) => climate.id === id) + 1;
  return position ? { position, total: published.length } : null;
}
