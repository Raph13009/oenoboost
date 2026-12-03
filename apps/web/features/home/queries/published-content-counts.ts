import { createClient } from "@/lib/supabase/server";

export type PublishedContentCounts = {
  aop: number | null;
  grapes: number | null;
  soils: number | null;
  climates: number | null;
  dictionary: number | null;
};

/**
 * Public homepage counters (#42).
 * Same availability predicate as #41: published (+ AOP must have editorial content).
 * Failures return null so the UI can omit the figure instead of crashing.
 */
export async function getPublishedContentCounts(): Promise<PublishedContentCounts> {
  const supabase = await createClient();

  async function countOrNull(
    run: () => Promise<{ count: number | null; error: { message: string } | null }>,
  ): Promise<number | null> {
    try {
      const { count, error } = await run();
      if (error) {
        console.error(`Published content count failed: ${error.message}`);
        return null;
      }
      return count ?? 0;
    } catch (error) {
      console.error("Published content count crashed", error);
      return null;
    }
  }

  const [aop, grapes, soils, climates, dictionary] = await Promise.all([
    countOrNull(async () => {
      const primary = await supabase
        .from("aop_catalog_public")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .eq("has_editorial", true);
      if (primary.error?.code === "42P01") {
        return supabase
          .from("aop_editorial")
          .select("id", { count: "exact", head: true })
          .eq("status", "published")
          .is("deleted_at", null);
      }
      return primary;
    }),
    countOrNull(async () => {
      const primary = await supabase
        .from("grapes_catalog_public")
        .select("id", { count: "exact", head: true })
        .eq("status", "published");
      if (primary.error?.code === "42P01") {
        return supabase
          .from("grapes_editorial")
          .select("id", { count: "exact", head: true })
          .eq("status", "published")
          .is("deleted_at", null);
      }
      return primary;
    }),
    countOrNull(async () =>
      supabase
        .from("soil_types_editorial")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .is("deleted_at", null),
    ),
    countOrNull(async () => {
      const primary = await supabase
        .from("climate_types_catalog_public")
        .select("id", { count: "exact", head: true })
        .eq("status", "published");
      if (primary.error?.code === "42P01") {
        return supabase
          .from("climate_types_editorial")
          .select("id", { count: "exact", head: true })
          .eq("status", "published")
          .is("deleted_at", null);
      }
      return primary;
    }),
    countOrNull(async () => {
      const primary = await supabase
        .from("dictionary_terms_catalog_public")
        .select("id", { count: "exact", head: true })
        .eq("status", "published");
      if (primary.error?.code === "42P01") {
        return supabase
          .from("dictionary_terms_editorial")
          .select("id", { count: "exact", head: true })
          .eq("status", "published")
          .is("deleted_at", null);
      }
      return primary;
    }),
  ]);

  return { aop, grapes, soils, climates, dictionary };
}
