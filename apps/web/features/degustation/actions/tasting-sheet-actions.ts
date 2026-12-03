"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isWineTypeId } from "../tasting/wine-colors";
import { getTastingCreationStatus } from "../queries/tasting-access";
import { createClient } from "@/lib/supabase/server";
import type { TastingSheetInsert } from "@/types/database";

export type SaveTastingResult =
  | { ok: true; id: string }
  | { ok: false; error: "AUTH_REQUIRED" | "PREMIUM_REQUIRED" | "DB_ERROR"; message?: string };

export async function saveTastingSheetAction(
  submissionId: string,
  payload: TastingSheetInsert & { wine_name?: string | null; vintage?: number | null },
): Promise<SaveTastingResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();

  if (authErr || !user) {
    return { ok: false, error: "AUTH_REQUIRED" };
  }

  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(submissionId)) {
    return { ok: false, error: "DB_ERROR" };
  }

  const userId = user.id;
  async function findSavedDraft() {
    const { data } = await supabase
      .from("tasting_sheets")
      .select("id")
      .eq("user_id", userId)
      .eq("id", submissionId)
      .maybeSingle();
    return data?.id as string | undefined;
  }

  const saved = await findSavedDraft();
  if (saved) return { ok: true, id: saved };
  if (typeof payload?.wine_name !== "string" || !payload.wine_name.trim() || !isWineTypeId(payload.wine_type)) {
    return { ok: false, error: "DB_ERROR" };
  }

  try {
    if ((await getTastingCreationStatus()) === "premium_required") {
      const completed = await findSavedDraft();
      return completed ? { ok: true, id: completed } : { ok: false, error: "PREMIUM_REQUIRED" };
    }
  } catch (error) {
    console.error("[tasting] Could not verify creation access", error);
    return { ok: false, error: "DB_ERROR" };
  }

  const row = {
    id: submissionId,
    user_id: user.id,
    wine_type: payload.wine_type ?? null,
    eye_color: payload.eye_color,
    eye_reflets: payload.eye_reflets ?? null,
    eye_robe: payload.eye_robe,
    eye_intensity: payload.eye_intensity,
    eye_tears: payload.eye_tears,
    eye_notes: payload.eye_notes,
    nose_first_nose: payload.nose_first_nose,
    nose_first_intensity: payload.nose_first_intensity ?? null,
    nose_first_families: payload.nose_first_families ?? [],
    nose_second_nose: payload.nose_second_nose,
    nose_aroma_families: payload.nose_aroma_families ?? [],
    nose_intensity: payload.nose_intensity,
    nose_plus: payload.nose_plus ?? null,
    nose_notes: payload.nose_notes,
    mouth_attack: payload.mouth_attack,
    mouth_mid: payload.mouth_mid,
    mouth_flavours: payload.mouth_flavours ?? [],
    mouth_texture: payload.mouth_texture ?? [],
    mouth_finish: payload.mouth_finish,
    mouth_acidity: payload.mouth_acidity,
    mouth_tannins: payload.mouth_tannins,
    mouth_alcohol: payload.mouth_alcohol,
    mouth_sugar: payload.mouth_sugar,
    mouth_length_caudalie: payload.mouth_length_caudalie,
    mouth_notes: payload.mouth_notes,
    wine_name: payload.wine_name ?? null,
    vintage: payload.vintage ?? null,
  };

  const { data, error } = await supabase
    .from("tasting_sheets")
    .insert(row)
    .select("id")
    .single();

  if (error) {
    if (error.code === "P0520" || error.code === "23505") {
      const existing = await findSavedDraft();
      if (existing) return { ok: true, id: existing };
      if (error.code === "P0520") return { ok: false, error: "PREMIUM_REQUIRED" };
    }
    console.error("[tasting] Could not save sheet", error.code);
    return { ok: false, error: "DB_ERROR" };
  }

  revalidatePath("/profil");
  revalidatePath("/degustation/history");
  revalidatePath(`/degustation/history/${data.id}`);
  return { ok: true, id: data.id as string };
}

export async function completeTastingAction(submissionId: string, payload: TastingSheetInsert) {
  const result = await saveTastingSheetAction(submissionId, payload);
  if (!result.ok) return result;
  redirect(`/degustation/complete?id=${result.id}`);
}
