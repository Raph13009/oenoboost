import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function getTastingCreationStatus() {
  const supabase = await createClient();
  const result = await supabase.rpc("get_tasting_creation_status", {}, { get: true });
  if (result.error) {
    throw new Error(`Failed to check tasting access: ${result.error.message}`);
  }
  if (result.data === "available" || result.data === "premium_required") return result.data;
  throw new Error("Invalid tasting access response");
}

export const getTastingPageAccess = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return "available";

  try {
    return await getTastingCreationStatus();
  } catch (error) {
    console.error("[tasting] Could not load creation access", error);
    return "unavailable";
  }
});
