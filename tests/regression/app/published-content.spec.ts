import { expect, test } from "@playwright/test";
import { getSupabaseAnon, hasSupabaseEnv } from "../../e2e/helpers/fixtures";

test.beforeEach(() => {
  test.skip(!hasSupabaseEnv(), "Requires Supabase env (.env.qa)");
});

test("home module counts match published, non-deleted fiches", async ({ page }) => {
  const supabase = getSupabaseAnon();
  const modules = [
    { table: "aop", href: "/vignoble/aop?from=home", label: "appellation" },
    { table: "grapes", href: "/cepages", label: "cépage" },
    { table: "soil_types", href: "/sols", label: "famille" },
  ];
  const responses = await Promise.all(
    modules.map(({ table }) =>
      supabase
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .is("deleted_at", null),
    ),
  );
  await page.context().addCookies([
    { name: "oenoboost-locale", value: "fr", url: new URL("/", test.info().project.use.baseURL).href },
  ]);
  await page.goto("/");

  for (const [index, { href, label }] of modules.entries()) {
    const { count, error } = responses[index];
    expect(error).toBeNull();
    expect(count).not.toBeNull();
    const expected = `${new Intl.NumberFormat("fr").format(count ?? 0)} ${label}${count === 1 ? "" : "s"}`;
    await expect(
      page.locator(`a[href="${href}"]`).getByText(expected, { exact: true }),
    ).toBeVisible();
  }
});

test("climate map includes the outlines of linked draft regions", async () => {
  const supabase = getSupabaseAnon();
  const [links, map] = await Promise.all([
    supabase
      .from("climate_wine_region_link")
      .select("wine_regions!inner(slug), climate_types!inner(slug)")
      .eq("is_primary", true)
      .in("wine_regions.status", ["draft", "published"])
      .is("wine_regions.deleted_at", null)
      .not("wine_regions.geojson", "is", null)
      .eq("climate_types.status", "published")
      .is("climate_types.deleted_at", null)
      .overrideTypes<Array<{ wine_regions: { slug: string }; climate_types: { slug: string } }>>(),
    supabase.rpc("get_climate_map_geojson"),
  ]);
  expect(links.error).toBeNull();
  expect(map.error).toBeNull();
  expect(links.data?.length).toBeGreaterThan(0);

  const expected = links.data?.map(
    ({ wine_regions, climate_types }) => `${wine_regions.slug}:${climate_types.slug}`,
  );
  const actual = map.data.features.map(
    ({ properties }: { properties: { region_slug: string; climate_slug: string } }) =>
      `${properties.region_slug}:${properties.climate_slug}`,
  );
  expect(actual.sort()).toEqual(expected?.sort());
});
