import { test, expect } from "@playwright/test";
import { attachErrorProbe, assertNoHardCrashes } from "../../e2e/helpers/errors";
import { hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test.describe("Publication greying @regression", () => {
  test.beforeEach(() => {
    test.skip(!hasSupabaseEnv(), "Requires Supabase env (.env.qa)");
  });

  test("AOP browse uses the coming-soon label for unavailable rows", async ({
    page,
  }) => {
    const probe = attachErrorProbe(page);
    await page.goto("/vignoble/aop", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const comingSoon = page.getByText(/À découvrir prochainement|Coming soon/i);
    // Catalog may be fully published in some envs — assert UI contract when present.
    if ((await comingSoon.count()) > 0) {
      const card = comingSoon.first().locator("xpath=ancestor::div[contains(@class,'group')]").first();
      await expect(card.locator("a")).toHaveCount(0);
      await expect(card.getByText("→")).toHaveCount(0);
    }
    assertNoHardCrashes(probe);
  });

  test("unpublished grape slug returns not found", async ({ page }) => {
    test.skip(
      !process.env.QA_UNPUBLISHED_GRAPE_SLUG,
      "Set QA_UNPUBLISHED_GRAPE_SLUG to a draft grape slug",
    );
    const probe = attachErrorProbe(page);
    const slug = process.env.QA_UNPUBLISHED_GRAPE_SLUG!;
    const response = await page.goto(`/cepages/${slug}`, {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(404);
    assertNoHardCrashes(probe);
  });
});
