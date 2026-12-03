"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Search } from "lucide-react";
import { useState } from "react";
import { stripHtmlToText } from "@/components/shared/rich-text-utils";
import { getContent } from "@/lib/i18n/get-content";
import type { Locale } from "@/lib/i18n/config";
import type { Grape } from "../types";
import { GrapeFavoriteButton, type GrapeFavoriteLabels } from "./grape-favorite-button";
import { GrapePremiumButton } from "./grape-premium-button";

type CatalogGrape = Pick<Grape, "id" | "slug" | "name_fr" | "name_en"> & {
  regions: string | null;
  title?: string;
  aromas?: string;
  status?: string | null;
};

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

export function GrapesList({
  grapes,
  type,
  locale,
  labels,
  favoriteList,
}: {
  grapes: CatalogGrape[];
  type: "red" | "white";
  locale: Locale;
  labels: { searchPlaceholder: string; allRegions: string };
  favoriteList: {
    favoritedIds: string[];
    isLoggedIn: boolean;
    favoriteLabels: GrapeFavoriteLabels;
  };
}) {
  const fr = locale === "fr";
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [ascending, setAscending] = useState(true);
  const names = new Intl.Collator(locale, { sensitivity: "base" });
  const query = normalize(search.trim());
  const favorited = new Set(favoriteList.favoritedIds);
  const items = grapes.map((grape) => ({
    ...grape,
    name: getContent(grape, "name", locale),
    regions: grape.regions
      ? stripHtmlToText(grape.regions).split(/[,;/|]/).map((token) => token.trim()).filter(Boolean)
      : [],
  }));
  const regions = [...new Set(items.flatMap((grape) => grape.regions))].sort(names.compare);
  const filtered = items
    .filter((grape) =>
      (!region || grape.regions.includes(region)) &&
      (!query || normalize(grape.name_fr).includes(query) || normalize(grape.name_en ?? "").includes(query)),
    )
    .sort((a, b) => (ascending ? 1 : -1) * names.compare(a.name, b.name));
  const colorLabel = type === "red" ? (fr ? "Rouge" : "Red") : (fr ? "Blanc" : "White");

  return (
    <>
      <div className="cepages-catalog-toolbar">
        <label className="cepages-search">
          <Search size={22} aria-hidden="true" />
          <span className="sr-only">{labels.searchPlaceholder}</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={labels.searchPlaceholder}
          />
        </label>
        <Link href="/cepages?type=red" aria-current={type === "red" ? "page" : undefined} className="cepages-outline">
          {fr ? "Rouges" : "Reds"}
        </Link>
        <Link href="/cepages?type=white" aria-current={type === "white" ? "page" : undefined} className="cepages-outline">
          {fr ? "Blancs" : "Whites"}
        </Link>
      </div>
      <div className="cepages-catalog-meta">
        <p aria-live="polite">
          {filtered.length} {fr ? (filtered.length === 1 ? "cépage à découvrir" : "cépages à découvrir") : (filtered.length === 1 ? "grape to discover" : "grapes to discover")}
        </p>
        <div>
          {regions.length > 0 && (
            <select
              aria-label={labels.allRegions}
              value={region}
              onChange={(event) => setRegion(event.target.value)}
            >
              <option value="">{labels.allRegions}</option>
              {regions.map((name) => <option key={name}>{name}</option>)}
            </select>
          )}
          <button type="button" aria-pressed={!ascending} onClick={() => setAscending(!ascending)}>
            {fr ? "Trier : ordre alphabétique" : "Sort alphabetically"}
            {ascending ? <ArrowDown size={14} aria-hidden="true" /> : <ArrowUp size={14} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {filtered.length ? (
        <ul className="cepages-catalog-grid">
          {filtered.map((grape, index) => {
            const available = grape.status == null || grape.status === "published";
            const body = (
              <>
                <div className="cepages-card-meta">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <span className="cepages-kicker">{colorLabel}</span>
                </div>
                <h2>{grape.name}</h2>
                {available && grape.title ? <p className="cepages-wine">{grape.title}</p> : null}
                {available && grape.aromas ? <p className="cepages-card-aromas">{grape.aromas}</p> : null}
                <div className="cepages-card-link">
                  {available
                    ? <>{fr ? "Découvrir le cépage" : "Discover the grape"} <ArrowUpRight size={17} aria-hidden="true" /></>
                    : fr ? "À découvrir prochainement" : "Coming soon"}
                </div>
              </>
            );
            return (
            <li className="cepages-grape-card" data-available={available ? "true" : "false"} key={grape.id}>
              {available ? (
                <Link href={`/cepages/${encodeURIComponent(grape.slug)}`}>{body}</Link>
              ) : (
                <div aria-disabled="true">{body}</div>
              )}
              {available ? (
              <div className="cepages-card-favorite">
                <GrapeFavoriteButton
                  grapeId={grape.id}
                  grapeSlug={grape.slug}
                  initialFavorited={favorited.has(grape.id)}
                  isLoggedIn={favoriteList.isLoggedIn}
                  labels={favoriteList.favoriteLabels}
                  size="sm"
                />
              </div>
              ) : null}
            </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-10 text-center">{fr ? "Aucun cépage trouvé." : "No grapes found."}</p>
      )}

      <div className="cepages-catalog-footnote">
        <p>{fr ? "Chaque cépage possède un profil sensoriel accessible gratuitement." : "Each grape has a free sensory profile."}</p>
        <GrapePremiumButton className="cepages-wine">
          {fr ? "Approfondir avec Premium" : "Explore further with Premium"} <ArrowRight size={14} aria-hidden="true" />
        </GrapePremiumButton>
      </div>
    </>
  );
}
