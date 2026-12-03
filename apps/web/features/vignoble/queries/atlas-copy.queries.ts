import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n/config";

export type AtlasCopy = Partial<Record<Locale, Record<string, string>>> & {
  featuredRegion?: string;
};

export async function getAtlasCopy(key: string): Promise<AtlasCopy> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vignoble_atlas_copy")
    .select("copy")
    .eq("key", key)
    .maybeSingle();
  if (error && !["42P01", "PGRST205"].includes(error.code)) {
    throw new Error(`Failed to load atlas copy: ${error.message}`);
  }
  return (data?.copy ?? {}) as AtlasCopy;
}
