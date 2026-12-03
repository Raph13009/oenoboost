import { expect, test } from "@playwright/test";
import { hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test("the climate map selects Oceanic and opens its published profile", async ({ page }) => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase fixtures");
  await page.goto("/climat");
  await expect(page.locator(".climate-map-canvas")).toBeVisible();
  await expect(page.locator(".climate-catalog-swatch")).toHaveCount(5);

  const oceanic = page.locator("#climate-card-oceanique");
  const mountain = page.locator("#climate-card-montagne");
  await mountain.getByRole("button").click();
  await expect(mountain).toHaveAttribute("data-selected", "true");
  await oceanic.getByRole("button").click();
  await expect(oceanic).toHaveAttribute("data-selected", "true");
  await expect(mountain).toHaveAttribute("data-selected", "false");
  await expect(oceanic.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  await oceanic.getByRole("button").click();
  await expect(oceanic.getByRole("button")).toHaveAttribute("aria-pressed", "false");

  await oceanic.getByRole("link").click();
  await expect(page).toHaveURL(/\/climat\/oceanique$/);
  await expect(page.locator("h1")).toHaveText(/oc[ée]ani|oceanic/i);
});
