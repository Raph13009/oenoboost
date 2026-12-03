import { expect, test } from "@playwright/test";
import { assertNoHardCrashes, attachErrorProbe } from "../../e2e/helpers/errors";
import { hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test("the AOP list opens the interactive atlas and links to a regional fiche", async ({
  page,
  baseURL,
}) => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase env (.env.qa)");
  test.skip(!process.env.NEXT_PUBLIC_MAPBOX_TOKEN, "Requires Mapbox token");
  const probe = attachErrorProbe(page);
  if (baseURL) {
    await page.context().addCookies([
      { name: "oenoboost-locale", value: "fr", url: baseURL },
    ]);
  }
  await page.goto("/vignoble/aop");
  await page
    .getByRole("link", { name: /Explorer les AOP sur notre carte interactive/ })
    .click();
  await expect(page).toHaveURL(/\/vignoble\/?$/);
  const panel = page.getByRole("complementary", { name: "Explorer le vignoble" });
  const canvas = page.locator(".atlas-mapbox");
  await expect(canvas.locator(".mapboxgl-canvas")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("button", { name: "Zoom avant" })).toBeEnabled();
  await expect
    .poll(() => canvas.evaluate((el) => el.clientHeight))
    .toBeGreaterThan(250);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);

  await panel.getByRole("combobox", { name: "Régions viticoles" }).selectOption({ label: "Provence" });
  await expect(
    panel.getByRole("heading", { name: "Provence", exact: true }),
  ).toBeVisible();
  await expect(panel.getByRole("button", { name: "Aperçu" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const appellations = panel.getByRole("button", { name: /AOP · \d+/ });
  await expect(appellations).toBeVisible();
  await panel.getByRole("button", { name: "Histoire", exact: true }).click();
  await expect(panel.getByRole("heading", { name: /histoire de Provence/i })).toBeVisible();
  await appellations.click();
  await panel.getByRole("link", { name: "Bandol", exact: true }).click();
  await expect(page).toHaveURL(/\/vignoble\/provence\/bandol\?from=map/);
  await expect(page.getByRole("heading", { level: 1, name: /Bandol/ })).toBeVisible();
  assertNoHardCrashes(probe);
});
