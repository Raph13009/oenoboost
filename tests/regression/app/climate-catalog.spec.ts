import { expect, test } from "@playwright/test";
import { hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test("the climate map selects Oceanic and opens its published profile", async ({ page }) => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase fixtures");
  await page.goto("/climat");
  const markers = page.locator(".climate-map-marker");
  await expect(markers).toHaveCount(5);

  const oceanic = page.locator("#climate-card-oceanique");
  const mountain = page.locator("#climate-card-montagne");
  await page.locator('[aria-controls="climate-card-montagne"]').click();
  await expect(mountain).toHaveAttribute("data-selected", "true");
  await page.locator('[aria-controls="climate-card-oceanique"]').click();
  await expect(oceanic).toHaveAttribute("data-selected", "true");
  await expect(mountain).toHaveAttribute("data-selected", "false");

  await oceanic.getByRole("link").click();
  await expect(page).toHaveURL(/\/climat\/oceanique$/);
  await expect(page.locator("h1")).toHaveText(/oc[ée]ani|oceanic/i);
});
