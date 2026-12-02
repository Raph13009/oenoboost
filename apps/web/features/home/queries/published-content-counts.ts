import { createClient } from "@/lib/supabase/server";

export async function getPublishedContentCounts() {
  const supabase = await createClient();

  async function countPublished(table: "aop" | "grapes" | "soil_types") {
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .is("deleted_at", null);

    if (error) {
      throw new Error(`Failed to count published ${table}: ${error.message}`);
    }

    return count ?? 0;
  }

  const [aop, grapes, soils] = await Promise.all([
    countPublished("aop"),
    countPublished("grapes"),
    countPublished("soil_types"),
  ]);
  return { aop, grapes, soils };
}
