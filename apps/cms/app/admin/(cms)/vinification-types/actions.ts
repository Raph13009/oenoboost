"use server";

import { getSupabaseAdmin } from "@/lib/supabase";
import {
  buildNewVinificationStepInsert,
  nextVinificationStepOrder,
  vinificationStepFormToRow,
} from "@/lib/vinification-steps";
import { normalizeRichTextForStorage } from "@/lib/richtext-html";
import { revalidatePath } from "next/cache";

export type VinificationType = {
  id: string;
  slug: string;
  name_fr: string;
  name_en: string | null;
  illustration_url: string | null;
  carousel_order: number | null;
  is_premium: boolean;
  status: string;
  published_at: string | null;
  tagline_fr: string | null;
  tagline_en: string | null;
  blurb_fr: string | null;
  blurb_en: string | null;
  hero_title_fr: string | null;
  hero_title_en: string | null;
  reading_minutes: number | null;
  level_label_fr: string | null;
  level_label_en: string | null;
  accent_tone: string;
  is_coming_soon: boolean;
  show_on_hub: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type VinificationStep = {
  id: string;
  vinification_type_id: string;
  step_order: number;
  icon_url: string | null;
  title_fr: string;
  title_en: string | null;
  summary_fr: string | null;
  summary_en: string | null;
  detail_fr: string | null;
  detail_en: string | null;
  phase_key: string | null;
  phase_label_fr: string | null;
  phase_label_en: string | null;
  timeline_label_fr: string | null;
  timeline_label_en: string | null;
  timeline_context_fr: string | null;
  timeline_context_en: string | null;
  takeaway_fr: string | null;
  takeaway_en: string | null;
  created_at: string;
  updated_at: string;
};

export type VinificationTypeListItem = Pick<
  VinificationType,
  "id" | "slug" | "name_fr" | "name_en" | "status" | "updated_at"
>;

const VINIFICATION_TYPE_LIST_COLUMNS = "id,slug,name_fr,name_en,status,updated_at";
const VINIFICATION_TYPE_DETAIL_COLUMNS =
  "id,slug,name_fr,name_en,illustration_url,carousel_order,is_premium,status,published_at,tagline_fr,tagline_en,blurb_fr,blurb_en,hero_title_fr,hero_title_en,reading_minutes,level_label_fr,level_label_en,accent_tone,is_coming_soon,show_on_hub,created_at,updated_at,deleted_at";
const VINIFICATION_STEP_COLUMNS =
  "id,vinification_type_id,step_order,icon_url,title_fr,title_en,summary_fr,summary_en,detail_fr,detail_en,phase_key,phase_label_fr,phase_label_en,timeline_label_fr,timeline_label_en,timeline_context_fr,timeline_context_en,takeaway_fr,takeaway_en,created_at,updated_at";

export async function getVinificationTypes(): Promise<VinificationTypeListItem[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("vinification_types")
    .select(VINIFICATION_TYPE_LIST_COLUMNS)
    .is("deleted_at", null)
    .order("name_fr", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as VinificationTypeListItem[];
}

export async function getVinificationType(id: string): Promise<VinificationType | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("vinification_types")
    .select(VINIFICATION_TYPE_DETAIL_COLUMNS)
    .eq("id", id)
    .single();
  if (error || !data) return null;
  return data as VinificationType;
}

type VinificationTypeForm = Omit<
  VinificationType,
  "id" | "created_at" | "updated_at" | "deleted_at"
> & { id?: string };

function formToRow(form: VinificationTypeForm): Record<string, unknown> {
  return {
    slug: form.slug || null,
    name_fr: form.name_fr || "",
    name_en: form.name_en || null,
    illustration_url: form.illustration_url || null,
    carousel_order: form.carousel_order ?? null,
    is_premium: !!form.is_premium,
    status: form.status || "draft",
    published_at: form.published_at || null,
    tagline_fr: form.tagline_fr || null,
    tagline_en: form.tagline_en || null,
    blurb_fr: form.blurb_fr || null,
    blurb_en: form.blurb_en || null,
    hero_title_fr: form.hero_title_fr || null,
    hero_title_en: form.hero_title_en || null,
    reading_minutes: form.reading_minutes ?? null,
    level_label_fr: form.level_label_fr || null,
    level_label_en: form.level_label_en || null,
    accent_tone: form.accent_tone || "neutral",
    is_coming_soon: !!form.is_coming_soon,
    show_on_hub: form.show_on_hub !== false,
  };
}

export async function createVinificationType(
  form: VinificationTypeForm
): Promise<{ error?: string }> {
  const supabase = getSupabaseAdmin();
  const row = formToRow(form);
  const { error } = await supabase.from("vinification_types").insert(row);
  if (error) return { error: error.message };
  revalidatePath("/admin/vinification-types");
  return {};
}

export async function updateVinificationType(
  id: string,
  form: VinificationTypeForm
): Promise<{ error?: string }> {
  const supabase = getSupabaseAdmin();
  const row = formToRow(form);
  const { error } = await supabase.from("vinification_types").update(row).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/vinification-types");
  return {};
}

export async function deleteVinificationType(id: string): Promise<{ error?: string }> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("vinification_types")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/vinification-types");
  return {};
}

type VinificationStepForm = Omit<VinificationStep, "created_at" | "updated_at">;

export async function getVinificationSteps(
  vinificationTypeId: string
): Promise<VinificationStep[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("vinification_steps")
    .select(VINIFICATION_STEP_COLUMNS)
    .eq("vinification_type_id", vinificationTypeId)
    .order("step_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as VinificationStep[];
}

export async function createVinificationStep(
  vinificationTypeId: string
): Promise<{ step?: VinificationStep; error?: string }> {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: readError } = await supabase
    .from("vinification_steps")
    .select("step_order")
    .eq("vinification_type_id", vinificationTypeId)
    .order("step_order", { ascending: false })
    .limit(1);

  if (readError) return { error: readError.message };

  const nextStepOrder = nextVinificationStepOrder(
    (existing?.[0] as { step_order?: number } | undefined)?.step_order
  );
  const { data, error } = await supabase
    .from("vinification_steps")
    .insert(buildNewVinificationStepInsert(vinificationTypeId, nextStepOrder))
    .select(VINIFICATION_STEP_COLUMNS)
    .single();

  if (error || !data) return { error: error?.message ?? "Impossible de créer l'étape." };
  revalidatePath("/admin/vinification-types");
  return { step: data as VinificationStep };
}

export async function updateVinificationStep(
  id: string,
  form: VinificationStepForm
): Promise<{ error?: string }> {
  const supabase = getSupabaseAdmin();
  const row = vinificationStepFormToRow({
    ...form,
    detail_fr: normalizeRichTextForStorage(form.detail_fr),
    detail_en: normalizeRichTextForStorage(form.detail_en),
  });
  const labels = [row.timeline_label_fr, row.timeline_label_en];
  const contexts = [row.timeline_context_fr, row.timeline_context_en];
  if (labels.some((label) => typeof label === "string" && Array.from(label).length > 100)) {
    return { error: "Le libellé de la frise doit contenir 100 caractères au maximum." };
  }
  if (contexts.some((context) => typeof context === "string" && Array.from(context).length > 240)) {
    return { error: "Le repère de la frise doit contenir 240 caractères au maximum." };
  }
  const { error } = await supabase.from("vinification_steps").update(row).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/vinification-types");
  return {};
}

export async function deleteVinificationStep(id: string): Promise<{ error?: string }> {
  const supabase = getSupabaseAdmin();

  const { data: step, error: readError } = await supabase
    .from("vinification_steps")
    .select("vinification_type_id")
    .eq("id", id)
    .single();
  if (readError || !step) return { error: readError?.message ?? "Étape introuvable." };

  const vinificationTypeId = (step as { vinification_type_id: string }).vinification_type_id;
  const { error } = await supabase.from("vinification_steps").delete().eq("id", id);
  if (error) return { error: error.message };

  const { data: remaining, error: remainingError } = await supabase
    .from("vinification_steps")
    .select("id")
    .eq("vinification_type_id", vinificationTypeId)
    .order("step_order", { ascending: true });
  if (remainingError) return { error: remainingError.message };

  const remainingSteps = remaining ?? [];
  for (let index = 0; index < remainingSteps.length; index += 1) {
    const row = remainingSteps[index];
    const { error: reorderError } = await supabase
      .from("vinification_steps")
      .update({ step_order: index + 1 })
      .eq("id", (row as { id: string }).id);
    if (reorderError) return { error: reorderError.message };
  }

  revalidatePath("/admin/vinification-types");
  return {};
}

export async function reorderVinificationSteps(
  vinificationTypeId: string,
  orderedStepIds: string[]
): Promise<{ error?: string }> {
  const supabase = getSupabaseAdmin();

  for (let index = 0; index < orderedStepIds.length; index += 1) {
    const stepId = orderedStepIds[index];
    const { error } = await supabase
      .from("vinification_steps")
      .update({ step_order: index + 1 })
      .eq("id", stepId)
      .eq("vinification_type_id", vinificationTypeId);
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/vinification-types");
  return {};
}
