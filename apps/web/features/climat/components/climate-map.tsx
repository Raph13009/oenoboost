"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { getClimateCatalog } from "../catalog";

type Catalog = ReturnType<typeof getClimateCatalog>;

export function ClimateMap({ entries, labels }: Catalog) {
  const [selected, setSelected] = useState(entries[0]?.slug);
  return (
    <div className="climate-catalog-grid">
      <section className="climate-map-panel" aria-labelledby="climate-map-title">
        <p className="cepages-kicker">{labels.mapKicker}</p>
        <h2 id="climate-map-title">{labels.mapTitle}</h2>
        <div className="climate-map-stage" aria-describedby="climate-map-note">
          <span className="climate-map-ocean" aria-hidden="true">{labels.ocean}</span>
          {/* This background represents the outline only. Interactive pins are separate. */}
          {entries.map((entry) => entry.marker && (
            <button
              type="button"
              className="climate-map-marker"
              key={entry.slug}
              aria-pressed={selected === entry.slug}
              aria-label={entry.title}
              aria-controls={`climate-card-${entry.slug}`}
              onClick={() => {
                setSelected(entry.slug);
                document.getElementById(`climate-card-${entry.slug}`)?.scrollIntoView({
                  block: "nearest",
                });
              }}
              style={{
                left: `${entry.marker[0] / 748 * 100}%`,
                top: `${entry.marker[1] / 510 * 100}%`,
              }}
            >
              {entry.number}
            </button>
          ))}
        </div>
        <p id="climate-map-note">{labels.mapNote}</p>
      </section>

      <ol className="climate-catalog-list" aria-label={labels.section}>
        {entries.map((entry) => (
          <li
            key={entry.slug}
            id={`climate-card-${entry.slug}`}
            className="climate-catalog-card"
            data-selected={selected === entry.slug}
          >
            <span className="climate-catalog-number" aria-hidden="true">{entry.number}</span>
            <div>
              <h2>
                <button
                  type="button"
                  aria-pressed={selected === entry.slug}
                  onClick={() => setSelected(entry.slug)}
                >
                  {entry.title}
                </button>
              </h2>
              {entry.subtitle && <p>{entry.subtitle}</p>}
              <Link href={`/climat/${entry.slug}`} aria-label={`${labels.explore} · ${entry.title}`}>
                {labels.explore}<ArrowUpRight size={12} aria-hidden="true" />
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
