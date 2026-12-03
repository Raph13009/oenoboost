import { test, expect } from "@playwright/test";
import { loginApp } from "../../e2e/helpers/auth";
import { premiumAuthConfigured } from "../../e2e/helpers/fixtures";

test.describe("Vinification #49", () => {
  test("catalogue affiche les quatre styles et le lien du vin rouge", async ({ page }) => {
    await page.goto("/vinification");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".vf-hub-card")).toHaveCount(4);
    await expect(
      page.getByRole("link", { name: /Découvrir les étapes|Discover the steps/i }),
    ).toHaveAttribute("href", "/vinification/vin-rouge");
    await expect(page.locator(".vf-hub-card .vf-hub-soon")).toHaveCount(3);
  });

  test("une fiche Premium masque les étapes aux visiteurs", async ({ page }) => {
    await page.goto("/vinification/vin-rouge");
    await expect(page.locator(".vf-detail-hero h1")).toBeVisible();
    await expect(page.locator(".vf-locked")).toBeVisible();
    await expect(page.locator(".vf-timeline")).toHaveCount(0);
  });

  test("un membre Premium peut naviguer dans les étapes publiées", async ({ page }) => {
    test.skip(!premiumAuthConfigured(), "QA_PREMIUM_EMAIL/PASSWORD not set");
    await loginApp(page, process.env.QA_PREMIUM_EMAIL!, process.env.QA_PREMIUM_PASSWORD!);
    await page.goto("/vinification/vin-rouge");
    const steps = page.locator(".vf-step-card");
    await expect(steps.first()).toHaveAttribute("data-active", "true");
    await page.getByRole("button", { name: /Étape suivante|Next step/i }).click();
    await expect(steps.nth(1)).toHaveAttribute("data-active", "true");
  });
});
