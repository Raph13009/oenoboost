"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import { useMapboxMap } from "@/components/map/use-mapbox-map";
import {
  computeMultiPolygonBounds,
  unionBounds,
  type Bounds,
} from "@/components/map/geo/geometry";
import { raisePlaceLabelsToTop } from "@/components/map/map-label-utils";
import type { getClimateCatalog } from "../catalog";
import type { ClimateMapFeatureCollection } from "../types";

const SOURCE_ID = "climate-regions";
const FILL_LAYER_ID = "climate-regions-fill";
const LINE_LAYER_ID = "climate-regions-line";

type Props = ReturnType<typeof getClimateCatalog> & {
  geojson: ClimateMapFeatureCollection;
  locale: Locale;
  secondaryLabel: string;
};

function featureBounds(
  geometry: GeoJSON.MultiPolygon | GeoJSON.Polygon,
): Bounds | null {
  if (geometry.type === "MultiPolygon") {
    return computeMultiPolygonBounds(geometry);
  }
  return computeMultiPolygonBounds({
    type: "MultiPolygon",
    coordinates: [geometry.coordinates],
  });
}

export function ClimateMap({
  geojson,
  entries,
  labels,
  locale,
  secondaryLabel,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { map, ready } = useMapboxMap(containerRef, {
    center: [2.5, 46.5],
    zoom: 4.6,
  });
  const [activeClimateSlug, setActiveClimateSlug] = useState<string | null>(
    null,
  );
  const [popup, setPopup] = useState<{
    regionName: string;
    climateName: string;
    climateSlug: string;
    secondary: string[];
  } | null>(null);

  const climateBySlug = useMemo(() => {
    return new Map(entries.map((entry) => [entry.slug, entry]));
  }, [entries]);

  const franceFit = useMemo(() => {
    return unionBounds(
      geojson.features.map((f) => featureBounds(f.geometry)),
    );
  }, [geojson]);

  const filteredGeojson = useMemo(() => {
    if (!activeClimateSlug) return geojson;
    return {
      type: "FeatureCollection" as const,
      features: geojson.features.filter((f) => {
        const props = f.properties;
        return (
          props.climate_slug === activeClimateSlug ||
          (props.secondary_climate_slugs ?? []).includes(activeClimateSlug)
        );
      }),
    };
  }, [geojson, activeClimateSlug]);

  useEffect(() => {
    if (!map || !ready) return;

    const onClick = (e: any) => {
      const feature = e.features?.[0];
      if (!feature?.properties) return;
      const climateSlug = feature.properties.climate_slug as string;
      const regionName =
        locale === "en"
          ? (feature.properties.region_name_en as string)
          : (feature.properties.region_name_fr as string);
      const climateName =
        locale === "en"
          ? (feature.properties.climate_name_en as string)
          : (feature.properties.climate_name_fr as string);
      let secondary: string[] = [];
      try {
        const raw = feature.properties.secondary_climate_slugs;
        secondary = Array.isArray(raw)
          ? raw
          : typeof raw === "string"
            ? (JSON.parse(raw) as string[])
            : [];
      } catch {
        secondary = [];
      }
      setPopup({
        regionName,
        climateName,
        climateSlug,
        secondary,
      });
    };

    const onEnter = () => {
      map.getCanvas().style.cursor = "pointer";
    };
    const onLeave = () => {
      map.getCanvas().style.cursor = "";
    };

    if (!map.getSource(SOURCE_ID)) {
      map.addSource(SOURCE_ID, {
        type: "geojson",
        data: filteredGeojson,
        promoteId: "region_id",
      });
      map.addLayer({
        id: FILL_LAYER_ID,
        type: "fill",
        source: SOURCE_ID,
        paint: {
          "fill-color": ["get", "color_hex"],
          "fill-opacity": 0.62,
        },
      });
      map.addLayer({
        id: LINE_LAYER_ID,
        type: "line",
        source: SOURCE_ID,
        paint: {
          "line-color": "#4a3728",
          "line-width": 0.8,
          "line-opacity": 0.45,
        },
      });
      raisePlaceLabelsToTop(map);
      if (franceFit) {
        map.fitBounds(franceFit, { padding: 40, duration: 0 });
      }
    } else {
      const source = map.getSource(SOURCE_ID);
      if (source) source.setData(filteredGeojson);
    }

    map.on("click", FILL_LAYER_ID, onClick);
    map.on("mouseenter", FILL_LAYER_ID, onEnter);
    map.on("mouseleave", FILL_LAYER_ID, onLeave);

    return () => {
      map.off("click", FILL_LAYER_ID, onClick);
      map.off("mouseenter", FILL_LAYER_ID, onEnter);
      map.off("mouseleave", FILL_LAYER_ID, onLeave);
    };
  }, [map, ready, filteredGeojson, franceFit, locale]);

  const selected = popup?.climateSlug ?? activeClimateSlug;

  function selectClimate(slug: string) {
    const next = activeClimateSlug === slug ? null : slug;
    setActiveClimateSlug(next);
    setPopup(null);
  }

  return (
    <div className="climate-catalog-grid">
      <section className="climate-map-panel" aria-labelledby="climate-map-title">
        <p className="cepages-kicker">{labels.mapKicker}</p>
        <h2 id="climate-map-title">{labels.mapTitle}</h2>
        <div className="climate-map-frame">
          <div
            ref={containerRef}
            className="climate-map-canvas"
            role="region"
            aria-label={labels.mapTitle}
            data-map-ready={Boolean(map && ready)}
          />
          {popup && (
            <div className="climate-map-popup">
              <p className="font-semibold">{popup.regionName}</p>
              <p>{popup.climateName}</p>
              {popup.secondary.length > 0 && (
                <p className="text-xs">
                  {secondaryLabel}: {popup.secondary
                    .map((slug) => climateBySlug.get(slug)?.title ?? slug)
                    .join(", ")}
                </p>
              )}
              {climateBySlug.get(popup.climateSlug)?.available !== false && (
                <Link
                  href={`/climat/${popup.climateSlug}`}
                  className="inline-flex rounded-full bg-wine px-3 py-1 text-sm font-medium text-white"
                >
                  {popup.climateName}
                </Link>
              )}
            </div>
          )}
        </div>

        {labels.mapNote && <p className="climate-map-note">{labels.mapNote}</p>}
      </section>

      <ol className="climate-catalog-list" aria-label={labels.section}>
        {entries.map((entry) => (
          <li
            key={entry.slug}
            id={`climate-card-${entry.slug}`}
            className="climate-catalog-card"
            data-selected={selected === entry.slug}
            data-available={entry.available === false ? "false" : "true"}
          >
            <span className="climate-catalog-number" aria-hidden="true">
              {entry.number}
              {entry.color && (
                <span className="climate-catalog-swatch" style={{ backgroundColor: entry.color }} />
              )}
            </span>
            <div>
              <h2>
                <button
                  type="button"
                  aria-pressed={selected === entry.slug}
                  onClick={() => selectClimate(entry.slug)}
                >
                  {entry.title}
                </button>
              </h2>
              {entry.subtitle && <p>{entry.subtitle}</p>}
              {entry.available === false ? (
                <p className="climate-catalog-soon">
                  {locale === "fr" ? "À découvrir prochainement" : "Coming soon"}
                </p>
              ) : (
                <Link href={`/climat/${entry.slug}`} aria-label={`${labels.explore} · ${entry.title}`}>
                  {labels.explore}<ArrowUpRight size={12} aria-hidden="true" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
