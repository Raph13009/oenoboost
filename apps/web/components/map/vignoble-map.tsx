"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Minus, Plus } from "lucide-react";
import type { AtlasCopy } from "@/features/vignoble/queries/atlas-copy.queries";
import { getAopMapInfo } from "@/features/vignoble/actions/get-aop-map-info";
import { getAopSubregionLinks } from "@/features/vignoble/queries/get-aop-subregion-links";

import { useMapCamera } from "./camera/use-map-camera";
import type { Bounds } from "./geo/geometry";
import {
  computeMultiPolygonBounds,
  normalizeToMultiPolygon,
} from "./geo/geometry";
import { filterAopItemsBySubregion } from "./layers/filter-aop-items-by-subregion";
import type { AopClickPayload } from "./layers/use-aop-layer";
import { useAopLayer } from "./layers/use-aop-layer";
import type { RegionFeatureCollection } from "./layers/use-region-layer";
import { useRegionLayer } from "./layers/use-region-layer";
import { useSubregionLayer } from "./layers/use-subregion-layer";
import type { AopPanelInfo } from "./panels/aop-detail-panel";
import { AopDetailPanel } from "./panels/aop-detail-panel";
import { AopListPanel } from "./panels/aop-list-panel";
import { MapActionBar } from "./panels/map-action-bar";
import { MapLoadingOverlay } from "./panels/map-loading-overlay";
import { AtlasIntro, AtlasRegionPanel } from "./panels/atlas-side-panel";
import { SubregionDetailPanel } from "./panels/subregion-detail-panel";
import { SubregionLegend } from "./panels/subregion-legend";
import { AopGrandCruLegend } from "./panels/aop-grand-cru-legend";
import type {
  VignobleMapLocale,
  VignobleMapRegion,
  VignobleMapStrings,
} from "./types";
import { useMapboxMap } from "./use-mapbox-map";

export type { VignobleMapRegion } from "./types";

const MAPBOX_INIT = {
  center: [2.454071, 46.279229] as [number, number],
  zoom: 4.6,
};

const REGIONS_WITHOUT_SUBREGIONS = new Set(["corse", "provence", "jura"]);

function isAopOnlyRegion(region: VignobleMapRegion | null): boolean {
  return region != null && REGIONS_WITHOUT_SUBREGIONS.has(region.region_slug);
}

function getRegionBounds(region: VignobleMapRegion): Bounds | null {
  const normalized = normalizeToMultiPolygon(region.geojson);
  if (!normalized) return null;
  return computeMultiPolygonBounds(normalized);
}

function buildRegionGeojson(
  regions: VignobleMapRegion[],
  highlighted: string | undefined,
): RegionFeatureCollection {
  const features = regions
    .map((r) => {
      const base = r.region_id === highlighted ? "#702c40" : "#8c997a";
      const normalized = normalizeToMultiPolygon(r.geojson);
      if (!normalized) return null;
      return {
        type: "Feature" as const,
        id: r.region_id,
        properties: {
          region_slug: r.region_slug,
          color_hex: base,
          highlighted: r.region_id === highlighted,
          name: r.name,
        },
        geometry: normalized,
      };
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  return { type: "FeatureCollection", features };
}

function computeFranceBounds(regions: VignobleMapRegion[]): Bounds | null {
  if (regions.length === 0) return null;
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const r of regions) {
    const normalized = normalizeToMultiPolygon(r.geojson);
    if (!normalized) continue;
    const b = computeMultiPolygonBounds(normalized);
    if (!b) continue;
    minLng = Math.min(minLng, b[0][0]);
    minLat = Math.min(minLat, b[0][1]);
    maxLng = Math.max(maxLng, b[1][0]);
    maxLat = Math.max(maxLat, b[1][1]);
  }
  if (!Number.isFinite(minLng) || !Number.isFinite(minLat)) return null;
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

type Props = {
  regions: VignobleMapRegion[];
  copy: AtlasCopy;
  locale: VignobleMapLocale;
  initialRegionSlug?: string;
  initialSubregionSlug?: string;
  strings: VignobleMapStrings;
};

export function VignobleMap({
  regions,
  copy,
  locale,
  initialRegionSlug,
  initialSubregionSlug,
  strings,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sideRef = useRef<HTMLElement | null>(null);
  const revealPanel = useCallback(() => {
    if (!window.matchMedia("(max-width: 900px)").matches) return;
    requestAnimationFrame(() =>
      sideRef.current?.scrollIntoView({ block: "start" }),
    );
  }, []);

  const { map, ready } = useMapboxMap(containerRef, MAPBOX_INIT);

  const regionBySlug = useMemo(
    () => new Map(regions.map((r) => [r.region_slug, r])),
    [regions],
  );
  const regionById = useMemo(
    () => new Map(regions.map((r) => [r.region_id, r])),
    [regions],
  );

  const franceBounds = useMemo(() => computeFranceBounds(regions), [regions]);

  // State machine.
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [subregionsMode, setSubregionsMode] = useState(false);
  const [layerMode, setLayerMode] = useState<"subregions" | "aop">(
    "subregions",
  );
  const selectedRegion = selectedRegionId
    ? (regionById.get(selectedRegionId) ?? null)
    : null;

  const featured =
    regionBySlug.get(copy.featuredRegion ?? "provence") ?? regions[0] ?? null;
  const highlighted = selectedRegion?.region_id ?? featured?.region_id;
  const regionGeojson = useMemo(
    () => buildRegionGeojson(regions, highlighted),
    [regions, highlighted],
  );
  const atlasCopy = { ...copy.fr, ...copy[locale] };
  const fr = locale === "fr";
  const subregionsBoundsRef = useRef<Bounds | null>(null);
  const initialFocusHandledRef = useRef(false);

  const camera = useMapCamera(map, { franceBounds });
  const cameraRef = useRef<ReturnType<typeof useMapCamera> | null>(null);
  const subregionsClickRef = useRef<(id: string) => void>(() => {});
  const subregionsRef = useRef<ReturnType<typeof useSubregionLayer> | null>(
    null,
  );
  const aopRef = useRef<ReturnType<typeof useAopLayer> | null>(null);
  const enterSubregionsRef = useRef<
    | ((
        region: VignobleMapRegion,
        focusSubregionSlug?: string,
      ) => Promise<void>)
    | null
  >(null);

  useRegionLayer(map, {
    geojson: regionGeojson,
    visible: !subregionsMode,
    initialFit: franceBounds,
    onSelectSlug: useCallback(
      (slug: string) => {
        const region = regionBySlug.get(slug);
        if (!region) return;
        // Second click on the already-selected region drills into subregions
        // (replaces the former Discover button).
        if (selectedRegionId === region.region_id && !subregionsMode) {
          void enterSubregionsRef.current?.(region);
          return;
        }
        setSelectedRegionId(region.region_id);
        revealPanel();
      },
      [regionBySlug, selectedRegionId, subregionsMode, revealPanel],
    ),
  });

  // AOP click selection — populated lazily once an AOP is clicked. Mutually
  // exclusive with `selectedSubregion`: clicking one clears the other.
  const [selectedAop, setSelectedAop] = useState<AopPanelInfo | null>(null);
  const [selectedAopLoading, setSelectedAopLoading] = useState(false);
  // Race-guard so the latest click wins when two AOPs are clicked in quick
  // succession before the first fetch resolves.
  const aopFetchSeqRef = useRef(0);

  const handleAopClick = useCallback(
    async ({ aopId, aopName }: AopClickPayload) => {
      // Mutually exclusive with subregion selection.
      subregionsRef.current?.select(null);

      const bounds = aopRef.current?.getBoundsForAop(aopId);
      if (bounds)
        cameraRef.current?.fitToBounds(bounds, { padding: 60, maxZoom: 12 });
      aopRef.current?.highlightAop(aopId);

      const seq = ++aopFetchSeqRef.current;
      setSelectedAop({
        id: aopId,
        name: aopName,
        area_hectares: null,
        is_grand_cru: false,
        region_slug: null,
        subregion_slug: null,
        fiche_slug: null,
        dgc_slug: null,
        grapes: [],
        wine_pct_red: null,
        wine_pct_rose: null,
        wine_pct_white: null,
        wine_pct_sparkling: null,
        wine_pct_liqueur: null,
        dgc_children: [],
      });
      setSelectedAopLoading(true);

      try {
        const info = await getAopMapInfo(aopId);
        if (seq !== aopFetchSeqRef.current) return;
        if (info) {
          // Parent + DGC children: zoom/highlight the whole family footprint.
          if (info.family_ids.length > 1) {
            const familyBounds = aopRef.current?.getBoundsForAops(
              info.family_ids,
            );
            if (familyBounds) {
              cameraRef.current?.fitToBounds(familyBounds, {
                padding: 60,
                maxZoom: 12,
              });
            }
            aopRef.current?.highlightAop(info.family_ids);
          }

          setSelectedAop({
            id: info.id,
            name: info.name,
            area_hectares: info.area_hectares,
            is_grand_cru: info.is_grand_cru,
            region_slug: info.region_slug,
            subregion_slug: info.subregion_slug,
            fiche_slug: info.fiche_slug,
            dgc_slug: info.dgc_slug,
            grapes: info.grapes,
            wine_pct_red: info.wine_pct_red,
            wine_pct_rose: info.wine_pct_rose,
            wine_pct_white: info.wine_pct_white,
            wine_pct_sparkling: info.wine_pct_sparkling,
            wine_pct_liqueur: info.wine_pct_liqueur,
            dgc_children: info.dgc_children,
          });
        }
      } catch (err) {
        console.error("[vignoble-map] failed to load AOP info", err);
      } finally {
        if (seq === aopFetchSeqRef.current) {
          setSelectedAopLoading(false);
        }
      }
    },
    [],
  );

  const aop = useAopLayer(map, { onClickAop: handleAopClick });

  const [subregionLinks, setSubregionLinks] = useState<{
    items: typeof aop.aopItems;
    links: Map<number, number[]>;
  } | null>(null);

  useEffect(() => {
    const items = aop.aopItems;
    if (!items.length) return;
    let active = true;
    void getAopSubregionLinks(items.map((item) => item.id))
      .then((links) => {
        if (active) setSubregionLinks({ items, links });
      })
      .catch(() => {
        if (active) setSubregionLinks({ items, links: new Map() });
      });
    return () => {
      active = false;
    };
  }, [aop.aopItems]);

  const subregions = useSubregionLayer(map, {
    locale,
    onClickSubregion: useCallback((id: string) => {
      subregionsClickRef.current(id);
    }, []),
  });

  useEffect(() => {
    subregionsRef.current = subregions;
    aopRef.current = aop;
    cameraRef.current = camera;
    subregionsClickRef.current = (id: string) => {
      subregions.select(id);
      setSelectedAop(null);
      const b = subregions.findBoundsForId(id);
      if (b) camera.fitToBounds(b, { padding: 26, maxZoom: 9.2 });
    };
  });

  const selectedSubregion = subregions.selectedId
    ? (subregions.legendItems.find((s) => s.id === subregions.selectedId) ??
      null)
    : null;

  const filteredAopItems = useMemo(() => {
    // Avoid emptying the list while links are still loading.
    if (subregionLinks?.items !== aop.aopItems) return aop.aopItems;
    return filterAopItemsBySubregion(
      aop.aopItems,
      selectedSubregion?.id ?? null,
      subregionLinks.links,
    );
  }, [aop.aopItems, selectedSubregion?.id, subregionLinks]);

  const clearSubregionFilter = useCallback(() => {
    subregions.select(null);
    const all = subregionsBoundsRef.current;
    if (all) {
      camera.fitToBounds(all, { padding: 22, maxZoom: 8 });
    }
  }, [subregions, camera]);

  const enterSubregions = useCallback(
    async (region: VignobleMapRegion, focusSubregionSlug?: string) => {
      setSelectedRegionId(region.region_id);

      if (isAopOnlyRegion(region)) {
        const regionBbox = getRegionBounds(region);
        setSubregionsMode(true);
        setLayerMode("aop");
        subregionsBoundsRef.current = regionBbox;
        if (regionBbox) {
          camera.fitToBounds(regionBbox, {
            padding: 22,
            maxZoom: 8,
            duration: 250,
          });
          void aop.show(regionBbox, region.region_id);
        }
        return;
      }

      const result = await subregions.show(
        region.region_id,
        region.region_slug,
        region.name,
        { focusSubregionSlug },
      );
      setSubregionsMode(true);
      setLayerMode("subregions");
      subregionsBoundsRef.current = result.bounds;
      if (result.bounds) {
        camera.fitToBounds(result.bounds, {
          padding: 22,
          maxZoom: 8,
          duration: 250,
        });
      }
      if (result.focusedId) {
        const focusBounds = subregions.findBoundsForId(result.focusedId);
        if (focusBounds) {
          camera.fitToBounds(focusBounds, { padding: 26, maxZoom: 9.2 });
        }
      }
    },
    [subregions, camera, aop],
  );

  useEffect(() => {
    enterSubregionsRef.current = enterSubregions;
  }, [enterSubregions]);

  const exitSubregions = useCallback(() => {
    subregions.hide();
    aop.hide();
    setSubregionsMode(false);
    setLayerMode("subregions");
    setSelectedAop(null);
    subregionsBoundsRef.current = null;
  }, [subregions, aop]);

  const handleLayerModeChange = useCallback(
    (next: "subregions" | "aop") => {
      if (next === layerMode) return;
      if (isAopOnlyRegion(selectedRegion)) return;
      setLayerMode(next);
      setSelectedAop(null);
      if (next === "aop") {
        subregions.setVisibility(false);
        if (selectedRegion) {
          const regionBbox = getRegionBounds(selectedRegion);
          if (regionBbox) {
            void aop.show(regionBbox, selectedRegion.region_id);
          }
        }
      } else {
        aop.hide();
        subregions.setVisibility(true);
      }
    },
    [layerMode, subregions, aop, selectedRegion],
  );

  const handleAopBack = useCallback(() => {
    setSelectedAop(null);
    aopRef.current?.highlightAop(null);
    const all = subregionsBoundsRef.current;
    if (all) {
      camera.fitToBounds(all, { padding: 22, maxZoom: 8 });
    }
  }, [camera]);

  const handleAopListPick = useCallback(
    (id: number, name: string) => {
      const bounds = aop.getBoundsForAop(id);
      if (bounds) camera.fitToBounds(bounds, { padding: 60, maxZoom: 12 });
      aop.highlightAop(id);
      void handleAopClick({ aopId: id, aopName: name });
    },
    [aop, camera, handleAopClick],
  );

  const selectRegion = (region: VignobleMapRegion) => {
    setSelectedRegionId(region.region_id);
    revealPanel();
  };

  const closeRegion = () => {
    exitSubregions();
    setSelectedRegionId(null);
    camera.fitToFrance();
  };

  // Initial focus from URL: select the region and jump straight into subregion
  // mode. Runs at most once, after the map is ready.
  useEffect(() => {
    if (!ready || initialFocusHandledRef.current || !initialRegionSlug) return;
    const region = regionBySlug.get(initialRegionSlug);
    if (!region) return;
    initialFocusHandledRef.current = true;
    // Defer so the synchronous setState at the top of enterSubregions runs in
    // a microtask rather than during the effect body — satisfies
    // react-hooks/set-state-in-effect for this one-shot URL-driven init.
    void Promise.resolve().then(() =>
      enterSubregions(region, initialSubregionSlug),
    );
  }, [
    ready,
    initialRegionSlug,
    initialSubregionSlug,
    regionBySlug,
    enterSubregions,
  ]);

  const aopOnly = isAopOnlyRegion(selectedRegion);
  const showAopList = subregionsMode && layerMode === "aop";
  const showGrandCruLegend =
    subregionsMode && layerMode === "aop" && aop.hasGrandCruMarkers;
  const aopListFilterLabel =
    selectedSubregion && layerMode === "aop" ? selectedSubregion.name : null;
  const aopListClearLabel = locale === "en" ? "Show all" : "Tout afficher";
  const aopListEmptyLabel =
    locale === "en"
      ? "No AOPs in this subregion"
      : "Aucune AOP dans cette sous-région";

  const pickSubregion = (id: string) => {
    subregions.select(id);
    const bounds = subregions.findBoundsForId(id);
    if (bounds) camera.fitToBounds(bounds, { padding: 26, maxZoom: 9.2 });
  };

  return (
    <div className="atlas-layout">
      <section className="atlas-map" aria-labelledby="atlas-map-title">
        <div className="atlas-map-heading">
          <p className="atlas-kicker">
            {fr ? "Explorer les vignobles" : "Explore the vineyards"}
          </p>
          <h1 id="atlas-map-title">
            {selectedRegion
              ? atlasCopy.selectedMapTitle ||
                (fr
                  ? "Le vin commence\npar un lieu."
                  : "Wine begins\nwith a place.")
              : atlasCopy.mapTitle ||
                (fr
                  ? "Cliquez sur une région, pour en découvrir tous ses secrets…"
                  : "Select a region to discover its secrets.")}
          </h1>
          <p className="atlas-map-location">
            {fr ? "France / Régions viticoles" : "France / Wine regions"}
          </p>
        </div>
        <div className="atlas-map-canvas">
          <div ref={containerRef} className="atlas-mapbox" />
          {!ready && <MapLoadingOverlay />}
          {subregionsMode && (
            <MapActionBar
              backLabel={strings.backToRegions}
              subregionsLabel={strings.subregionsLayer}
              aopLabel={strings.aopLayer}
              layerMode={layerMode}
              aopLoading={aop.loading}
              toggleDisabled={aopOnly}
              onBack={closeRegion}
              onLayerModeChange={handleLayerModeChange}
            />
          )}
          <div className="atlas-zoom">
            <button
              type="button"
              aria-label={fr ? "Zoom avant" : "Zoom in"}
              disabled={!ready || !map}
              onClick={() => map.zoomIn()}
            >
              <Plus size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={fr ? "Zoom arrière" : "Zoom out"}
              disabled={!ready || !map}
              onClick={() => map.zoomOut()}
            >
              <Minus size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="atlas-map-legend">
          {showGrandCruLegend ? (
            <AopGrandCruLegend label={strings.grandCruLegend} />
          ) : (
            <>
              <span aria-hidden="true" />
              {selectedRegion
                ? fr
                  ? "Région sélectionnée"
                  : "Selected region"
                : fr
                  ? "Vignoble à explorer"
                  : "Vineyard to explore"}
            </>
          )}
        </div>
      </section>
      <aside
        ref={sideRef}
        className="atlas-side"
        aria-label={fr ? "Explorer le vignoble" : "Explore the vineyard"}
      >
        {selectedAop ? (
          <AopDetailPanel
            aop={selectedAop}
            loading={selectedAopLoading}
            locale={locale}
            strings={strings}
            onBack={handleAopBack}
          />
        ) : selectedSubregion && layerMode === "subregions" ? (
          <SubregionDetailPanel
            subregion={selectedSubregion}
            locale={locale}
            strings={strings}
            onBack={clearSubregionFilter}
          />
        ) : selectedRegion ? (
          <>
            <AtlasRegionPanel
              key={selectedRegion.region_id}
              region={selectedRegion}
              locale={locale}
              initialTab={showAopList ? "appellations" : "overview"}
              onClose={closeRegion}
              onZoom={() => {
                if (subregionsMode) {
                  const bounds = getRegionBounds(selectedRegion);
                  if (bounds) camera.fitToBounds(bounds);
                } else void enterSubregions(selectedRegion);
              }}
            />
            {showAopList && aop.aopItems.length > 0 && (
              <div className="atlas-map-side-tools">
                <AopListPanel
                  items={filteredAopItems}
                  onPick={handleAopListPick}
                  filterLabel={aopListFilterLabel}
                  onClearFilter={
                    aopListFilterLabel ? clearSubregionFilter : undefined
                  }
                  clearFilterLabel={aopListClearLabel}
                  emptyLabel={aopListEmptyLabel}
                />
              </div>
            )}
            {subregionsMode &&
              layerMode === "subregions" &&
              subregions.legendItems.length > 0 && (
                <div className="atlas-map-side-tools">
                  <SubregionLegend
                    items={subregions.legendItems}
                    onPick={pickSubregion}
                  />
                </div>
              )}
          </>
        ) : (
          <AtlasIntro
            locale={locale}
            copy={copy}
            regions={regions}
            featured={featured}
            onSelect={selectRegion}
          />
        )}
      </aside>
    </div>
  );
}
