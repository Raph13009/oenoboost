import { test, expect } from "@playwright/test";
import { attachErrorProbe, assertNoHardCrashes } from "../helpers/errors";
import { hasSupabaseEnv } from "../helpers/fixtures";

test.describe("Home published counters @smoke", () => {
  test.beforeEach(() => {
    test.skip(!hasSupabaseEnv(), "Requires Supabase env (.env.qa)");
  });

  test("homepage knowledge cards show live counts without hardcoded marketing figures", async ({
    page,
  }) => {
    const probe = attachErrorProbe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 60_000,
    });

    const section = page.locator("#explorer");
    await expect(section).toBeVisible();
    await expect(section.getByText(/180 définitions|180 definitions/i)).toHaveCount(0);
    await expect(section.getByText(/5 grands climats|5 major climates/i)).toHaveCount(0);

    // At least one live count should render (e.g. "12 familles" / "N appellations").
    await expect(
      section.locator("footer span").filter({ hasText: /\d/ }).first(),
    ).toBeVisible();
    assertNoHardCrashes(probe);
  });
});
