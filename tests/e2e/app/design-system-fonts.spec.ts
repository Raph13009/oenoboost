import { test, expect } from "@playwright/test";
import { attachErrorProbe, assertNoHardCrashes } from "../helpers/errors";
import { hasSupabaseEnv } from "../helpers/fixtures";

test.describe("Design system fonts @smoke", () => {
  test.beforeEach(() => {
    test.skip(!hasSupabaseEnv(), "Requires Supabase env (.env.qa)");
  });

  test("legal page uses Instrument Serif headings and Space Grotesk body", async ({
    page,
  }) => {
    const probe = attachErrorProbe(page);
    // Avoid homepage: published counters can fail against DBs that already
    // applied editorial-view migrations (#51) while this branch still queries base tables.
    await page.goto("/mentions-legales", { waitUntil: "networkidle" });

    const fonts = await page.evaluate(async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const body = getComputedStyle(document.body).fontFamily;
      const headingEl =
        document.querySelector("h1") ?? document.querySelector("h2");
      const heading = headingEl
        ? getComputedStyle(headingEl).fontFamily
        : "";
      const loaded = document.fonts
        ? [...document.fonts].map((f) => `${f.family}:${f.status}`)
        : [];
      return { body, heading, loaded };
    });

    expect(fonts.body.toLowerCase()).toMatch(/space\s*grotesk/);
    expect(fonts.heading.toLowerCase()).toMatch(/instrument\s*serif/);
    expect(fonts.loaded.some((f) => /space\s*grotesk/i.test(f))).toBeTruthy();
    expect(
      fonts.loaded.some((f) => /instrument\s*serif/i.test(f)),
    ).toBeTruthy();
    assertNoHardCrashes(probe);
  });
});
