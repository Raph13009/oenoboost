import { expect, test } from "@playwright/test";
import { getSupabaseAnon, hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test("the red grape catalogue opens a profile with a public radar and the appropriate access", async ({
  page,
  baseURL,
}) => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase env");
  const { data: grape, error } = await getSupabaseAnon()
    .from("grapes_editorial")
    .select("slug, name_fr, is_premium, can_read_full, radar_acidity")
    .eq("status", "published")
    .eq("type", "red")
    .not("radar_acidity", "is", null)
    .order("name_fr")
    .limit(1)
    .maybeSingle();
  expect(error).toBeNull();
  test.skip(!grape, "Requires a published red grape with radar values");

  if (baseURL) {
    await page.context().addCookies([
      { name: "oenoboost-locale", value: "fr", url: baseURL },
    ]);
  }
  await page.goto("/cepages");
  await page.getByRole("link", { name: /Explorer les cépages rouges/i }).click();
  await page.getByRole("searchbox").fill(grape!.name_fr);
  await page.locator(`.cepages-grape-card > a[href="/cepages/${grape!.slug}"]`).click();
  await expect(page.getByRole("heading", { name: new RegExp(`^${grape!.name_fr}$`, "i") })).toBeVisible();
  await expect(page.locator(".cepages-radar")).toBeVisible();
  await expect(page.getByText("L’Essentiel", { exact: true })).toBeVisible();

  const deepDive = page.getByRole("heading", { name: "Des racines aux terroirs" });
  if (!grape!.can_read_full) {
    await expect(deepDive).toHaveCount(0);
    await page.getByRole("button", { name: "Débloquer la fiche complète" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  } else {
    await expect(deepDive).toBeVisible();
  }
});
