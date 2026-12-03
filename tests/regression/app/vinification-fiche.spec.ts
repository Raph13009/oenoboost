import { test, expect } from "@playwright/test";

/**
 * Targeted smoke for issue #49 — run with Playwright when apps are up.
 * Keep light: hub cards + rouge detail timeline chrome.
 */
test.describe("vinification fiche #49", () => {
  test("hub shows four style cards and rouge CTA", async ({ page }) => {
    await page.goto("/vinification");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".vf-hub-card")).toHaveCount(4);
    await expect(
      page.getByRole("link", { name: /Découvrir les étapes|Discover the steps/i }),
    ).toBeVisible();
  });

  test("rouge detail exposes phase tabs and timeline", async ({ page }) => {
    await page.goto("/vinification/vin-rouge");
    await expect(page.locator(".vf-detail-hero h1")).toBeVisible();
    await expect(page.locator(".vf-phase-tab").first()).toBeVisible();
    await expect(page.locator(".vf-timeline .vf-step").first()).toBeVisible();
  });
});
