import { test, expect } from "@playwright/test";
import { attachErrorProbe, assertNoHardCrashes } from "../helpers/errors";
import { hasSupabaseEnv, loadFixtures } from "../helpers/fixtures";

test.describe("App smoke @smoke", () => {
  // Cold Next compiles of fiche pages can exceed the global 60s under load.
  test.describe.configure({ timeout: 90_000 });

  test.beforeEach(() => {
    test.skip(!hasSupabaseEnv(), "Requires Supabase env (.env.qa)");
  });

  test("homepage loads", async ({ page }) => {
    const probe = attachErrorProbe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(
      page.getByRole("navigation").getByRole("link", { name: /vignoble|vineyard/i }),
    ).toBeVisible();
    assertNoHardCrashes(probe);
  });

  test("vineyard map loads", async ({ page }) => {
    test.skip(!process.env.NEXT_PUBLIC_MAPBOX_TOKEN, "Requires Mapbox token");
    const probe = attachErrorProbe(page);
    await page.goto("/vignoble", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".mapboxgl-canvas, canvas").first()).toBeVisible({
      timeout: 45_000,
    });
    assertNoHardCrashes(probe);
  });

  test("AOP browse list loads and filter control works", async ({ page }) => {
    const probe = attachErrorProbe(page);
    await page.goto("/vignoble/aop", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const regionFilter = page.locator('#liste-aop button[data-active="false"]').first();
    await expect(regionFilter).toBeVisible();
    const regionName = await regionFilter.innerText();
    await regionFilter.click();
    await expect(page).toHaveURL(/region=/, { timeout: 30_000 });
    await expect(page.getByRole("button", { name: regionName, exact: true }))
      .toHaveAttribute("data-active", "true");
    assertNoHardCrashes(probe);
  });

  test("AOP fiche opens safely", async ({ page }) => {
    const fixtures = await loadFixtures();
    test.skip(!fixtures.regionSlug || !fixtures.aopSlug, "No AOP fixture available");
    const probe = attachErrorProbe(page);
    await page.goto(
      `/vignoble/${fixtures.regionSlug}/${fixtures.aopSlug}?from=list`,
      { waitUntil: "domcontentloaded" },
    );
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      fixtures.aopName ?? fixtures.aopSlug!,
      { timeout: 30_000 },
    );
    assertNoHardCrashes(probe);
  });

  test("grape fiche opens", async ({ page }) => {
    const fixtures = await loadFixtures();
    test.skip(!fixtures.grapeSlug, "No grape fixture");
    const probe = attachErrorProbe(page);
    await page.goto(`/cepages/${fixtures.grapeSlug}`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    assertNoHardCrashes(probe);
  });

  test("soil fiche opens", async ({ page }) => {
    const fixtures = await loadFixtures();
    test.skip(!fixtures.soilSlug, "No soil fixture");
    const probe = attachErrorProbe(page);
    await page.goto(`/sols/${fixtures.soilSlug}`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 30_000,
    });
    assertNoHardCrashes(probe);
  });

  test("vinification fiche opens", async ({ page }) => {
    const fixtures = await loadFixtures();
    test.skip(!fixtures.vinificationSlug, "No vinification fixture");
    const probe = attachErrorProbe(page);
    await page.goto(`/vinification/${fixtures.vinificationSlug}`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 30_000,
    });
    assertNoHardCrashes(probe);
  });

  test("vinification fiche opens from module carousel", async ({ page }) => {
    const fixtures = await loadFixtures();
    test.skip(!fixtures.vinificationSlug, "No vinification fixture");
    const probe = attachErrorProbe(page);
    await page.goto("/vinification", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 30_000,
    });

    const card = page.locator(`a[href="/vinification/${fixtures.vinificationSlug}"]`);
    await expect(card).toBeVisible();
    await card.click();

    await expect(page).toHaveURL(new RegExp(`/vinification/${fixtures.vinificationSlug}`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    assertNoHardCrashes(probe);
  });
});
