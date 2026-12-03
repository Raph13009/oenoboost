import { Suspense } from "react";

import { RouteLoadingSkeleton } from "@/components/shared/route-loading-skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { getAtlasCopy } from "@/features/vignoble/queries/atlas-copy.queries";
import { AtlasNavigation } from "@/features/vignoble/components/atlas-navigation";
import "@/features/vignoble/components/vignoble-atlas.css";
import { VignobleMap } from "@/features/vignoble/components/vignoble-map";
import { getRegions } from "@/features/vignoble/queries/get-regions";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";

export const metadata = {
  title: "Vignoble — OenoBoost",
};

type Search = { region?: string; subregion?: string };

async function VignobleMapSection({ qp }: { qp: Search }) {
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  const [regions, copy] = await Promise.all([
    getRegions(),
    getAtlasCopy("page"),
  ]);

  const mapRegions = regions
    .filter((r): r is (typeof regions)[number] & { geojson: unknown } =>
      Boolean(r.geojson),
    )
    .map((r) => ({
      region_id: r.id,
      region_slug: r.slug,
      name: locale === "en" ? r.name_en : r.name_fr,
      geojson: r.geojson,
      color_hex: r.color_hex,
      department_count: r.department_count,
      area_hectares: r.area_hectares,
      total_production_hl: r.total_production_hl,
      main_grapes: locale === "en" ? r.main_grapes_en : r.main_grapes_fr,
    }));

  return (
    <VignobleMap
      regions={mapRegions}
      copy={copy}
      locale={locale}
      initialRegionSlug={qp.region}
      initialSubregionSlug={qp.subregion}
      strings={{
        discover: dict.vignoble.discover,
        backToRegions: dict.vignoble.backToRegions,
        backToRegion: dict.vignoble.backToRegion,
        subregionsLayer: dict.vignoble.subregionsLayer,
        aopLayer: dict.vignoble.aopLayer,
        grandCruLegend: dict.vignoble.mapGrandCruLegend,
        departmentsLabel: dict.vignoble.departmentCount,
        hectaresLabel: dict.vignoble.hectares,
        totalProductionLabel: dict.vignoble.totalProduction,
        grapesLabel: dict.vignoble.mapGrapesLabel,
        mainGrapesLabel: dict.vignoble.mainGrapes,
        accessoryGrapesLabel: dict.vignoble.accessoryGrapes,
        wineColorWhite: dict.vignoble.wineColorWhite,
        wineColorRed: dict.vignoble.wineColorRed,
        wineColorRose: dict.vignoble.wineColorRose,
        wineColorSparkling: dict.vignoble.wineColorSparkling,
        wineColorLiqueur: dict.vignoble.wineColorLiqueur,
        dgcChildrenLabel: dict.vignoble.dgcSectionTitle,
        historyTimelineTitle: dict.vignoble.historyTimelineTitle,
        historyTimelineHint: dict.vignoble.historyTimelineHint,
        footerInfoTab: dict.vignoble.footerInfoTab,
        footerHistoryTab: dict.vignoble.footerHistoryTab,
        footerPanelToggleAria: dict.vignoble.footerPanelToggleAria,
        openAopDetail: dict.vignoble.mapOpenAopDetail,
        loading: dict.common.loading,
        closeLabel: dict.common.close,
        na: dict.common.na,
      }}
    />
  );
}

export default async function VignoblePage({
  searchParams,
}: {
  searchParams?: Promise<Search>;
}) {
  const [qp, locale, user] = await Promise.all([
    searchParams ?? {},
    getServerLocale(),
    getCurrentUser(),
  ]);

  return (
    <div className="vignoble-atlas">
      <AtlasNavigation locale={locale} isMember={user?.plan === "premium"} />
      <Suspense
        fallback={<RouteLoadingSkeleton variant="map" className="h-[70dvh]" />}
      >
        <VignobleMapSection qp={qp} />
      </Suspense>
    </div>
  );
}
