import { expect, test } from "@playwright/test";
import { getSupabaseAnon, hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test("the soil catalogue opens published profiles and keeps drafts unavailable", async ({ page, baseURL }) => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase env");
  const { data: soils, error } = await getSupabaseAnon()
    .from("soil_types_editorial")
    .select("slug, name_fr, status, is_premium, can_read_full")
    .is("deleted_at", null);
  expect(error).toBeNull();
  const published = soils?.find(({ status, can_read_full }) => status === "published" && !can_read_full)
    ?? soils?.find(({ status }) => status === "published");
  test.skip(!published, "Requires a published soil fixture");
  if (!published) return;

  if (baseURL) {
    await page.context().addCookies([{ name: "oenoboost-locale", value: "fr", url: baseURL }]);
  }
  await page.goto("/sols");
  await expect(page.getByRole("heading", { name: /les sols, là où la vigne prend racine/i })).toBeVisible();

  const draft = soils?.find(({ status }) => status === "draft");
  if (draft) {
    const card = page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: draft.name_fr, exact: true }),
    });
    await expect(card).toContainText("À découvrir prochainement");
    await expect(card.getByRole("link")).toHaveCount(0);
  }

  await page.getByRole("link").filter({
    has: page.getByRole("heading", { name: published.name_fr, exact: true }),
  }).click();
  await expect(page.getByRole("heading", { name: published.name_fr, exact: true, level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  if (!published.can_read_full) {
    await expect(page.getByRole("heading", { name: "Découvrez ce sol en détail" })).toBeVisible();
    await expect(page.locator(".soil-minerals, .soil-effects, .soil-related")).toHaveCount(0);
  }
  await page.getByRole("link", { name: "Tous les sols", exact: true }).click();
  await expect(page).toHaveURL(/\/sols\/?$/);
});
