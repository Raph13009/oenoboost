import { expect, test } from "@playwright/test";
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  hasSupabaseEnv,
} from "../../e2e/helpers/fixtures";

// Bandol is the appellation used in both approved desktop frames for #45.
test("a locked AOP serves its public figures and a membership CTA", async ({
  page,
  baseURL,
}) => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase env");
  const { data: bandol, error } = await getSupabaseAnon()
    .from("aop")
    .select("name, status, is_premium, area_hectares")
    .eq("slug", "bandol")
    .is("deleted_at", null)
    .maybeSingle();
  expect(error).toBeNull();
  test.skip(
    !bandol ||
      bandol.status !== "published" ||
      !bandol.is_premium ||
      bandol.area_hectares == null,
    "Bandol must be published as Premium and contain public figures",
  );

  await page
    .context()
    .addCookies([{ name: "oenoboost-locale", value: "fr", url: baseURL! }]);
  const response = await page.goto("/vignoble/provence/bandol?from=map");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "Bandol", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Les chiffres clés" }),
  ).toBeVisible();
  await expect(
    page.getByText("Surface du vignoble", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Sections de la fiche" }),
  ).toHaveCount(0);
  const admin = getSupabaseAdmin();
  const privateContent = admin
    ? await admin
        .from("aop")
        .select("history_fr")
        .eq("slug", "bandol")
        .is("deleted_at", null)
        .maybeSingle()
    : null;
  const history = privateContent?.data?.history_fr
    ?.replace(/<[^>]+>/g, " ")
    .trim()
    .slice(0, 40);
  if (history && history.length >= 30) {
    expect(await response!.text()).not.toContain(history);
  }
  await page.getByRole("button", { name: /voir l.aperçu membre/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
