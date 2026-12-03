import { expect, test } from "@playwright/test";
import { getSupabaseAnon, hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test("anonymous readers get free previews without premium bodies", async () => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase env");
  const supabase = getSupabaseAnon();

  const { data: grapes, error: grapesError } = await supabase
    .from("grapes_editorial")
    .select("slug, is_premium, can_read_full, history_fr, profile_copy_fr, radar_acidity")
    .eq("status", "published")
    .eq("is_premium", true)
    .not("radar_acidity", "is", null)
    .limit(1);
  expect(grapesError).toBeNull();
  const grape = grapes?.[0];
  test.skip(!grape, "Requires a published premium grape with radar values");

  expect(grape?.can_read_full).toBe(false);
  expect(grape?.history_fr).toBeNull();
  expect(grape?.radar_acidity).not.toBeNull();

  const [{ data: soils }, { data: vins }, { data: aops }] = await Promise.all([
    supabase
      .from("soil_types_editorial")
      .select("slug, can_read_full, geological_origin_fr")
      .eq("status", "published")
      .eq("is_premium", true)
      .limit(1),
    supabase
      .from("vinification_types_editorial")
      .select("slug, can_read_full, hero_title_fr")
      .eq("status", "published")
      .eq("is_premium", true)
      .limit(1),
    supabase
      .from("aop_editorial")
      .select("slug, can_read_full, history_fr, wine_pct_red, area_hectares")
      .eq("status", "published")
      .eq("is_premium", true)
      .limit(1),
  ]);

  if (soils?.[0]) {
    expect(soils[0].can_read_full).toBe(false);
    expect(soils[0].geological_origin_fr).toBeNull();
  }
  if (vins?.[0]) {
    expect(vins[0].can_read_full).toBe(false);
    expect(vins[0].hero_title_fr).toBeNull();
  }
  if (aops?.[0]) {
    expect(aops[0].can_read_full).toBe(false);
    expect(aops[0].history_fr).toBeNull();
    expect(aops[0].wine_pct_red == null && aops[0].area_hectares == null).toBe(false);
  }

  const leak = await supabase.from("grapes").select("history_fr").eq("slug", grape!.slug).maybeSingle();
  expect(leak.error).toBeTruthy();
});
