import { expect, test } from "@playwright/test";
import { getSupabaseAnon, hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test("the oceanic profile renders with the appropriate access and links back to the climate map", async ({
  page,
  baseURL,
}) => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase env");
  const { data: climate, error } = await getSupabaseAnon()
    .from("climate_types")
    .select("id, is_premium, definition_fr")
    .eq("slug", "oceanique")
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();
  expect(error).toBeNull();
  test.skip(!climate, "Requires the oceanic climate fixture");
  if (!climate) return;

  if (baseURL) {
    await page.context().addCookies([{ name: "oenoboost-locale", value: "fr", url: baseURL }]);
  }
  await page.goto("/climat/oceanique", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Climat océanique", level: 1, exact: true })).toBeVisible();

  if (climate.is_premium) {
    await expect(page.getByRole("button", { name: "Débloquer la fiche complète" })).toBeVisible();
    await expect(page.locator(".climate-characteristics")).toHaveCount(0);
  } else {
    if (climate.definition_fr) await expect(page.locator(".climate-definition")).toBeVisible();
    await expect(page.locator(".climate-regions-and-impact")).toBeVisible();
    await expect(page.locator(".climate-profile-grapes")).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole("link", { name: "Tous les climats", exact: true }))
    .toHaveAttribute("href", "/climat");
});
