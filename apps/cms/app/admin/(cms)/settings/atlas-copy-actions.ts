"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { CLIMATE_CATALOG_KEY, getClimateCatalogFields, PAGE_FIELDS, REGION_FIELDS, type AtlasCopy } from "./atlas-copy";

export async function saveAtlasCopy(form: FormData) {
  if (!(await getAdminUser())) redirect("/admin");
  const key = form.get("key");
  if (typeof key !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) {
    redirect("/admin/settings?atlas=invalid");
  }
  const supabase = getSupabaseAdmin();
  async function hasRegion(slug: string) {
    const { data } = await supabase
      .from("wine_regions")
      .select("id")
      .eq("slug", slug)
      .is("deleted_at", null)
      .maybeSingle();
    return Boolean(data);
  }
  let fields: Record<string, string> = key === "page" ? PAGE_FIELDS : REGION_FIELDS;
  if (key === CLIMATE_CATALOG_KEY) {
    const { data, error } = await supabase
      .from("climate_types")
      .select("slug, name_fr")
      .is("deleted_at", null);
    if (error) redirect("/admin/settings?atlas=error");
    fields = getClimateCatalogFields(data ?? []);
  } else if (key !== "page" && !(await hasRegion(key))) {
    redirect("/admin/settings?atlas=invalid");
  }
  const copy: AtlasCopy = {};
  for (const locale of ["fr", "en"] as const) {
    const values: Record<string, string> = {};
    for (const field of Object.keys(fields)) {
      const value = form.get(`${locale}_${field}`);
      if (typeof value !== "string" || value.length > 700)
        redirect("/admin/settings?atlas=invalid");
      const text = value.trim();
      if (!text) continue;
      if (
        field === "featuredAppellation" &&
        !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(text)
      )
        redirect("/admin/settings?atlas=invalid");
      values[field] = text;
    }
    copy[locale] = values;
  }
  if (key === "page") {
    const slug = form.get("featuredRegion");
    if (slug) {
      if (typeof slug !== "string" || !(await hasRegion(slug)))
        redirect("/admin/settings?atlas=invalid");
      copy.featuredRegion = slug;
    }
  }
  const { error } = await supabase
    .from("vignoble_atlas_copy")
    .upsert({ key, copy });
  if (error) redirect("/admin/settings?atlas=error");
  revalidatePath("/admin/settings");
  if (key === CLIMATE_CATALOG_KEY) revalidatePath("/climat");
  redirect(`/admin/settings?atlas=saved&region=${encodeURIComponent(key)}`);
}
