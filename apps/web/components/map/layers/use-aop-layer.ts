"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useRef, useState } from "react";

import { getAopCommunesInBbox } from "@/features/vignoble/queries/get-aop-communes-in-bbox";

import { computeMultiPolygonBounds, unionBounds } from "../geo/geometry";
import type { Bounds } from "../geo/geometry";
import { raisePlaceLabelsToTop } from "../map-label-utils";
import type { AopFeature } from "./aop-features";
import {
  buildAopFeatures,
  buildGrandCruPointFeatures,
  pickSmallestFeature,
} from "./aop-features";
import {
  aopFillLayerId,
  aopGrandCruCircleLayerId,
  aopGrandCruSourceId,
  aopOutlineLayerId,
  aopSourceId,
  subOutlineLayerId,
} from "./layer-ids";

export type AopClickPayload = {
  aopId: number;
  aopName: string;
};

type UseAopLayerOptions = {
  /** Called when the user clicks an AOP polygon. The smallest hit feature
   *  wins, mirroring the hover behaviour. */
  onClickAop?: (payload: AopClickPayload) => void;
};

export type AopListItem = { id: number; name: string; colorHex: string };

type UseAopLayerResult = {
  visible: boolean;
  loading: boolean;
  /** Sorted-alphabetically list of loaded AOPs — populated after show(), cleared on hide(). */
  aopItems: AopListItem[];
  /** True when at least one Grand Cru marker is on the map (issue #6). */
  hasGrandCruMarkers: boolean;
  /** Fetch AOPs for the given bbox (optionally scoped to a region) and render them.
   *  Re-entrant: replaces any existing layer. */
  show: (bbox: Bounds, regionId?: string) => Promise<void>;
  hide: () => void;
  /** Toggle. When visible, hides. When hidden, shows for the given bbox (no-op if null). */
  toggle: (bbox: Bounds | null, regionId?: string) => Promise<void>;
  /** Return the bounding box of a loaded AOP by id, or null if not found. */
  getBoundsForAop: (id: number) => Bounds | null;
  /** Union bounds of several loaded AOPs (e.g. parent + DGC children). */
  getBoundsForAops: (ids: number[]) => Bounds | null;
  /** Visually highlight one or more AOPs (dimming all others). Pass null / [] to reset. */
  highlightAop: (id: number | number[] | null) => void;
};

function paintHighlightExpression(ids: number[]) {
  if (ids.length === 0) return null;
  if (ids.length === 1) {
    return ["==", ["id"], ids[0]] as unknown[];
  }
  return ["in", ["id"], ["literal", ids]] as unknown[];
}

/**
 * Loads AOP communes inside a bbox and renders them as a fill + outline layer
 * above the subregion outline. Owns a hover tooltip and a per-feature hover
 * paint highlight. The hook auto-cleans on unmount or when the map instance
 * changes.
 */
export function useAopLayer(
  map: any | null,
  options?: UseAopLayerOptions,
): UseAopLayerResult {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aopItems, setAopItems] = useState<AopListItem[]>([]);
  const [hasGrandCruMarkers, setHasGrandCruMarkers] = useState(false);

  const cleanupRef = useRef<(() => void) | null>(null);
  const featuresRef = useRef<AopFeature[]>([]);
  const selectedAopIdsRef = useRef<number[]>([]);

  // Keep the latest click handler in a ref so the listener attached inside
  // `show()` always calls the freshest closure without re-attaching.
  const onClickAopRef = useRef<UseAopLayerOptions["onClickAop"]>(
    options?.onClickAop,
  );
  useEffect(() => {
    onClickAopRef.current = options?.onClickAop;
  });

  const runCleanup = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
  }, []);

  const hide = useCallback(() => {
    runCleanup();
    setVisible(false);
    setAopItems([]);
    setHasGrandCruMarkers(false);
    featuresRef.current = [];
    selectedAopIdsRef.current = [];
  }, [runCleanup]);

  const getBoundsForAop = useCallback((id: number): Bounds | null => {
    const feature = featuresRef.current.find((f) => f.id === id);
    if (!feature) return null;
    return computeMultiPolygonBounds(feature.geometry);
  }, []);

  const getBoundsForAops = useCallback((ids: number[]): Bounds | null => {
    if (ids.length === 0) return null;
    return unionBounds(ids.map((id) => getBoundsForAop(id)));
  }, [getBoundsForAop]);

  const applyHighlightPaint = useCallback(
    (ids: number[]) => {
      if (!map) return;
      if (ids.length === 0) {
        if (map.getLayer(aopFillLayerId)) {
          map.setPaintProperty(aopFillLayerId, "fill-opacity", 0.58);
        }
        if (map.getLayer(aopOutlineLayerId)) {
          map.setPaintProperty(aopOutlineLayerId, "line-width", 0.5);
          map.setPaintProperty(aopOutlineLayerId, "line-color", "rgba(0,0,0,0.10)");
        }
        return;
      }
      const match = paintHighlightExpression(ids);
      if (!match) return;
      if (map.getLayer(aopFillLayerId)) {
        map.setPaintProperty(aopFillLayerId, "fill-opacity", [
          "case", match, 0.9, 0.2,
        ]);
      }
      if (map.getLayer(aopOutlineLayerId)) {
        map.setPaintProperty(aopOutlineLayerId, "line-width", [
          "case", match, 3, 0.85,
        ]);
        map.setPaintProperty(aopOutlineLayerId, "line-color", [
          "case", match, "rgba(0,0,0,0.55)", "rgba(0,0,0,0.14)",
        ]);
      }
    },
    [map],
  );

  const highlightAop = useCallback(
    (id: number | number[] | null) => {
      const ids =
        id == null ? [] : Array.isArray(id) ? id.filter((n) => Number.isFinite(n)) : [id];
      selectedAopIdsRef.current = ids;
      applyHighlightPaint(ids);
    },
    [applyHighlightPaint],
  );

  const show = useCallback(
    async (bbox: Bounds, regionId?: string) => {
      if (!map) return;
      setLoading(true);
      try {
        runCleanup();

        const aops = await getAopCommunesInBbox(
          [bbox[0][0], bbox[0][1], bbox[1][0], bbox[1][1]],
          regionId,
        );

        // Sorted descending by area: smaller AOPs paint on top of larger ones
        // so they remain visible (and clickable) where they overlap.
        const features = buildAopFeatures(aops);
        featuresRef.current = features;
        selectedAopIdsRef.current = [];

        setAopItems(
          features
            .map((f) => ({ id: f.id, name: f.properties.aop_name, colorHex: f.properties.color_hex }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );

        const grandCruPoints = buildGrandCruPointFeatures(features);
        setHasGrandCruMarkers(grandCruPoints.length > 0);

        if (features.length > 0) {
          map.addSource(aopSourceId, {
            type: "geojson",
            data: { type: "FeatureCollection", features },
          });

          map.addLayer({
            id: aopFillLayerId,
            type: "fill",
            source: aopSourceId,
            paint: {
              "fill-color": ["get", "color_hex"],
              "fill-opacity": 0.58,
            },
          });

          map.addLayer({
            id: aopOutlineLayerId,
            type: "line",
            source: aopSourceId,
            paint: {
              "line-color": "rgba(0,0,0,0.10)",
              "line-width": 0.5,
            },
          });

          if (grandCruPoints.length > 0) {
            map.addSource(aopGrandCruSourceId, {
              type: "geojson",
              data: { type: "FeatureCollection", features: grandCruPoints },
            });
            map.addLayer({
              id: aopGrandCruCircleLayerId,
              type: "circle",
              source: aopGrandCruSourceId,
              paint: {
                "circle-radius": 5.5,
                "circle-color": "#c41e3a",
                "circle-stroke-width": 1.5,
                "circle-stroke-color": "#ffffff",
                "circle-opacity": 0.95,
              },
            });
          }

          // Keep subregion outlines above AOP fills (markers stay on top).
          if (map.getLayer(subOutlineLayerId)) {
            map.moveLayer(subOutlineLayerId);
          }
          if (map.getLayer(aopGrandCruCircleLayerId)) {
            map.moveLayer(aopGrandCruCircleLayerId);
          }

          raisePlaceLabelsToTop(map);
        }

        let hoveredAopId: number | null = null;
        const mapboxglMod: any = await import("mapbox-gl");
        const mapboxgl = mapboxglMod.default ?? mapboxglMod;

        const tooltip = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 12,
          className: "vignoble-aop-tooltip",
        });

        const resetHoverPaint = () => {
          const selIds = selectedAopIdsRef.current;
          if (selIds.length > 0) {
            applyHighlightPaint(selIds);
            return;
          }
          if (map.getLayer(aopFillLayerId)) {
            map.setPaintProperty(aopFillLayerId, "fill-opacity", 0.58);
          }
          if (map.getLayer(aopOutlineLayerId)) {
            map.setPaintProperty(aopOutlineLayerId, "line-width", 0.5);
            map.setPaintProperty(
              aopOutlineLayerId,
              "line-color",
              "rgba(0,0,0,0.10)",
            );
          }
        };

        const resolveAopHit = (point: unknown) => {
          // Grand Cru markers sit above fills and win hit-testing (issue #6).
          if (map.getLayer(aopGrandCruCircleLayerId)) {
            const cruFeats = map.queryRenderedFeatures(point, {
              layers: [aopGrandCruCircleLayerId],
            }) as any[];
            const cru = cruFeats[0];
            if (cru) {
              const aopId = Number(cru.id ?? cru.properties?.aop_id);
              const aopName = cru.properties?.aop_name as string | undefined;
              if (Number.isFinite(aopId) && aopName) {
                return { aopId, aopName };
              }
            }
          }
          if (!map.getLayer(aopFillLayerId)) return null;
          const feats = map.queryRenderedFeatures(point, {
            layers: [aopFillLayerId],
          }) as any[];
          const feature = pickSmallestFeature(feats);
          if (!feature) return null;
          const aopId = feature.id as number | undefined;
          const aopName = feature.properties?.aop_name as string | undefined;
          if (aopId == null || !aopName) return null;
          return { aopId, aopName };
        };

        const onPointerMove = (e: any) => {
          const hit = resolveAopHit(e.point);
          if (!hit) {
            if (hoveredAopId !== null) {
              hoveredAopId = null;
              resetHoverPaint();
              tooltip.remove();
              map.getCanvas().style.cursor = "";
            }
            return;
          }

          const { aopId: newAopId, aopName } = hit;

          if (newAopId !== hoveredAopId) {
            hoveredAopId = newAopId;
            if (map.getLayer(aopFillLayerId)) {
              map.setPaintProperty(aopFillLayerId, "fill-opacity", [
                "case",
                ["==", ["id"], newAopId],
                0.8,
                0.4,
              ]);
            }
            if (map.getLayer(aopOutlineLayerId)) {
              map.setPaintProperty(aopOutlineLayerId, "line-width", [
                "case",
                ["==", ["id"], newAopId],
                3,
                0.85,
              ]);
              map.setPaintProperty(aopOutlineLayerId, "line-color", [
                "case",
                ["==", ["id"], newAopId],
                "rgba(0,0,0,0.55)",
                "rgba(0,0,0,0.14)",
              ]);
            }
          }

          tooltip
            .setLngLat(e.lngLat)
            .setHTML(
              `<div style="
                font-family:var(--font-heading),Georgia,serif;
                font-size:14px;
                letter-spacing:0.01em;
                color:#7c2736;
                padding:4px 10px;
                white-space:nowrap;
              ">${aopName ?? ""}</div>`,
            )
            .addTo(map);

          map.getCanvas().style.cursor = "pointer";
        };

        const onPointerLeave = () => {
          hoveredAopId = null;
          resetHoverPaint();
          tooltip.remove();
          map.getCanvas().style.cursor = "";
        };

        const onClick = (e: any) => {
          const hit = resolveAopHit(e.point);
          if (!hit) return;
          onClickAopRef.current?.(hit);
        };

        map.on("mousemove", onPointerMove);
        map.on("mouseout", onPointerLeave);
        map.on("click", onClick);

        cleanupRef.current = () => {
          try {
            map.off("mousemove", onPointerMove);
            map.off("mouseout", onPointerLeave);
            map.off("click", onClick);
          } catch {
            /* ignore */
          }
          try {
            tooltip.remove();
          } catch {
            /* ignore */
          }
          try {
            if (map.getLayer(aopGrandCruCircleLayerId)) {
              map.removeLayer(aopGrandCruCircleLayerId);
            }
            if (map.getSource(aopGrandCruSourceId)) {
              map.removeSource(aopGrandCruSourceId);
            }
            if (map.getLayer(aopOutlineLayerId)) {
              map.removeLayer(aopOutlineLayerId);
            }
            if (map.getLayer(aopFillLayerId)) {
              map.removeLayer(aopFillLayerId);
            }
            if (map.getSource(aopSourceId)) {
              map.removeSource(aopSourceId);
            }
          } catch {
            /* map may already be gone */
          }
        };

        setVisible(true);
      } finally {
        setLoading(false);
      }
    },
    [map, runCleanup, applyHighlightPaint],
  );

  const toggle = useCallback(
    async (bbox: Bounds | null, regionId?: string) => {
      if (visible) {
        hide();
        return;
      }
      if (bbox) await show(bbox, regionId);
    },
    [visible, hide, show],
  );

  // Clean up on unmount / map swap.
  useEffect(() => {
    return () => {
      runCleanup();
    };
  }, [map, runCleanup]);

  return {
    visible,
    loading,
    aopItems,
    hasGrandCruMarkers,
    show,
    hide,
    toggle,
    getBoundsForAop,
    getBoundsForAops,
    highlightAop,
  };
}
