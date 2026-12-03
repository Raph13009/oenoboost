import { createClient } from "@/lib/supabase/server";
import type { VinificationStep, VinificationType } from "../types";

const COLUMNS =
  "id, slug, name_fr, name_en, illustration_url, carousel_order, is_premium, status, published_at, tagline_fr, tagline_en, blurb_fr, blurb_en, hero_title_fr, hero_title_en, reading_minutes, level_label_fr, level_label_en, accent_tone, is_coming_soon, show_on_hub, created_at, updated_at, deleted_at";

const STEP_COLUMNS =
  "id, vinification_type_id, step_order, icon_url, title_fr, title_en, summary_fr, summary_en, detail_fr, detail_en, phase_key, phase_label_fr, phase_label_en, timeline_label_fr, timeline_label_en, timeline_context_fr, timeline_context_en, takeaway_fr, takeaway_en, created_at, updated_at";

export async function getPublishedVinificationTypes(): Promise<VinificationType[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vinification_types_editorial")
    .select(COLUMNS)
    .eq("status", "published")
    .is("deleted_at", null)
    .order("carousel_order", { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(`Failed to fetch vinification types: ${error.message}`);
  }

  return (data ?? []) as VinificationType[];
}

export async function getHubVinificationTypes(): Promise<VinificationType[]> {
  const types = await getPublishedVinificationTypes();
  return types.filter((type) => type.show_on_hub !== false);
}

export async function getVinificationTypeBySlug(
  slug: string,
): Promise<(VinificationType & { can_read_full: boolean }) | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vinification_types_editorial")
    .select(`${COLUMNS}, can_read_full`)
    .eq("slug", slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch vinification type: ${error.message}`);
  }

  return (data ?? null) as (VinificationType & { can_read_full: boolean }) | null;
}

export async function getVinificationStepsForType(
  vinificationTypeId: string,
): Promise<VinificationStep[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vinification_steps")
    .select(STEP_COLUMNS)
    .eq("vinification_type_id", vinificationTypeId)
    .order("step_order", { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(`Failed to fetch vinification steps: ${error.message}`);
  }

  return (data ?? []) as VinificationStep[];
}

export async function getVinificationStepCount(vinificationTypeId: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_vinification_step_count", {
    target_type: vinificationTypeId,
  }, { get: true });

  if (error) {
    throw new Error(`Failed to count vinification steps: ${error.message}`);
  }
  return Number(data ?? 0);
}
