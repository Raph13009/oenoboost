import { createClient } from "@/lib/supabase/server";

export type DgcChildSummary = {
  id: number;
  slug: string;
  name: string;
  area_hectares: number | null;
  explanation_fr: string | null;
  explanation_en: string | null;
  sort_order: number;
};

export type DgcParentRef = {
  id: number;
  slug: string;
  name: string;
  region_slug: string | null;
};

/**
 * Children attached to a parent AOP via `aop_dgc_link`.
 */
export async function getDgcChildrenForParent(
  parentAopId: number,
): Promise<DgcChildSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("aop_dgc_editorial")
    .select("id, slug, name, area_hectares, explanation_fr, explanation_en, sort_order")
    .eq("parent_aop_id", parentAopId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(`Failed to fetch DGC children: ${error.message}`);
  return (data ?? []) as DgcChildSummary[];
}

/**
 * If `childAopId` is linked as a DGC child, return its parent (+ region slug for href).
 */
export async function getDgcParentForChild(
  childAopId: number,
): Promise<DgcParentRef | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("aop_dgc_link")
    .select("parent_aop_id")
    .eq("child_aop_id", childAopId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch DGC parent: ${error.message}`);
  }
  if (!data?.parent_aop_id) return null;

  const { data: parent, error: parentError } = await supabase
    .from("aop_editorial")
    .select("id, slug, name")
    .eq("id", data.parent_aop_id)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (parentError) {
    throw new Error(`Failed to fetch DGC parent fiche: ${parentError.message}`);
  }
  if (!parent) return null;

  const { data: links } = await supabase
    .from("aop_subregion_link")
    .select(
      "subregion:subregion_id(region:wine_regions!subregions_region_id_fkey(slug))",
    )
    .eq("aop_id", parent.id)
    .limit(1);

  const link = links?.[0] as
    | {
        subregion:
          | { region: { slug: string } | { slug: string }[] | null }
          | { region: { slug: string } | { slug: string }[] | null }[]
          | null;
      }
    | undefined;
  const subRaw = link?.subregion ?? null;
  const sub = Array.isArray(subRaw) ? subRaw[0] ?? null : subRaw;
  const regionRaw = sub?.region ?? null;
  const region = Array.isArray(regionRaw) ? regionRaw[0] ?? null : regionRaw;

  return {
    id: parent.id,
    slug: parent.slug,
    name: parent.name,
    region_slug: region?.slug ?? null,
  };
}
