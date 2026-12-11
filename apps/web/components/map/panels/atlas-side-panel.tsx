"use client";

import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { RichText } from "@/components/shared/rich-text";
import { SubregionLegend } from "./subregion-legend";
import { getContent } from "@/lib/i18n/get-content";
import { getAtlasRegion } from "@/features/vignoble/actions/get-atlas-region";
import type { AtlasCopy } from "@/features/vignoble/queries/atlas-copy.queries";
import type { VignobleMapLocale, VignobleMapRegion } from "../types";

type AtlasRegion = Awaited<ReturnType<typeof getAtlasRegion>>;

type IntroProps = {
  locale: VignobleMapLocale;
  copy: AtlasCopy;
  regions: VignobleMapRegion[];
  featured: VignobleMapRegion | null;
  onSelect: (region: VignobleMapRegion) => void;
};

export function AtlasIntro({
  locale,
  copy,
  regions,
  featured,
  onSelect,
}: IntroProps) {
  const fr = locale === "fr";
  const text = { ...copy.fr, ...copy[locale] };

  return (
    <div className="atlas-intro">
      <p className="atlas-kicker">
        {text.kicker ||
          (fr
            ? "Une autre façon d’apprendre le vin"
            : "Another way to learn about wine")}
      </p>
      <h2>
        {text.title ||
          (fr
            ? "À chaque terroir,\nson histoire."
            : "Every terroir\nhas a story.")}
      </h2>
      <p className="atlas-body">
        {text.description ||
          (fr
            ? "Parcourez les régions pour découvrir leurs appellations et comprendre la particularité de chacune."
            : "Explore wine regions to discover their appellations and what makes each one distinctive.")}
      </p>
      <p className="atlas-body">
        {text.notice ||
          (fr
            ? "OenoBoost s’enrichit tous les jours. Tout n’est pas encore disponible, mais la suite arrive…"
            : "OenoBoost grows every day. More vineyard content is on the way…")}
      </p>
      <div className="atlas-intro-choose">
        <h3>
          {text.chooseTitle ||
            (fr
              ? "Quel vignoble\nvous intrigue ?"
              : "Which vineyard\ninterests you?")}
        </h3>
        <p className="atlas-body">
          {text.chooseHint ||
            (fr
              ? "Sélectionnez une région sur la carte pour découvrir son histoire et ses appellations."
              : "Select a region on the map to discover its history and appellations.")}
        </p>
        <label className="atlas-region-select">
          <span>{fr ? "Régions viticoles" : "Wine regions"}</span>
          <select
            value=""
            onChange={({ target }) => {
              const region = regions.find(
                (item) => item.region_id === target.value,
              );
              if (region) onSelect(region);
            }}
          >
            <option value="" disabled>
              {fr ? "Choisir une région" : "Select a region"}
            </option>
            {regions.map((region) => (
              <option key={region.region_id} value={region.region_id}>
                {region.name}
              </option>
            ))}
          </select>
        </label>
        {featured && (
          <>
            <p className="atlas-kicker">
              {fr ? "Pour commencer" : "Start here"}
            </p>
            <button
              type="button"
              className="atlas-feature"
              onClick={() => onSelect(featured)}
            >
              <span>{text.featureTitle || featured.name}</span>
              {text.featureBody && <small>{text.featureBody}</small>}
              <strong>
                {text.featureLabel ||
                  (fr
                    ? `Explorer ${featured.name}`
                    : `Explore ${featured.name}`)}{" "}
                <ArrowRight size={14} aria-hidden="true" />
              </strong>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

type RegionProps = {
  region: VignobleMapRegion;
  locale: VignobleMapLocale;
  initialTab?: "overview" | "appellations";
  onClose: () => void;
  onZoom: () => void;
  onSelectSubregion: (slug: string) => void;
};

export function AtlasRegionPanel({
  region,
  locale,
  initialTab = "overview",
  onClose,
  onZoom,
  onSelectSubregion,
}: RegionProps) {
  const fr = locale === "fr";
  const [tab, setTab] = useState<"overview" | "history" | "appellations">(
    initialTab,
  );
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AtlasRegion>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getAtlasRegion(region.region_id)
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [region.region_id]);

  const text = { ...data?.copy.fr, ...data?.copy[locale] };
  const published = data?.appellations.filter((aop) => aop.href) ?? [];
  const focus =
    published.find((aop) => aop.slug === text.featuredAppellation) ??
    published[0];
  const number = new Intl.NumberFormat(locale);
  const unavailable = fr ? "À découvrir prochainement" : "Coming soon";
  const subregionItems = (data?.subregions ?? [])
    .map((item) => ({
      id: item.slug,
      name: (fr ? item.name_fr : item.name_en) || item.name_fr,
    }))
    .filter(
      (item) =>
        (data?.subregions.length ?? 0) > 1 ||
        item.name.trim().toLowerCase() !== region.name.trim().toLowerCase(),
    );
  const tabs = [
    ["overview", fr ? "Aperçu" : "Overview"],
    ["history", fr ? "Histoire" : "History"],
    ["appellations", `AOP${data ? ` · ${published.length}` : ""}`],
  ] as const;

  return (
    <div className="atlas-region">
      <div className="atlas-region-heading">
        <p className="atlas-kicker">
          {[fr ? "Région viticole" : "Wine region", text.area]
            .filter(Boolean)
            .join(" / ")}
        </p>
        <button
          type="button"
          aria-label={fr ? "Fermer la région" : "Close region"}
          onClick={onClose}
        >
          <X aria-hidden="true" size={18} />
        </button>
      </div>
      <h2>{region.name}</h2>
      {text.tagline && <p className="atlas-body">{text.tagline}</p>}
      <div
        className="atlas-tabs"
        role="group"
        aria-label={fr ? "Informations sur la région" : "Region information"}
      >
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {loading && (
        <div role="status">
          <span className="sr-only">{fr ? "Chargement…" : "Loading…"}</span>
          <div
            aria-hidden="true"
            className="atlas-region-skeleton motion-safe:animate-pulse"
          >
            <div className="h-5 w-3/5" />
            <div className="h-3 w-4/5" />
            <div className={tab === "overview" ? "grid grid-cols-3 gap-3" : "grid gap-3"}>
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className={tab === "history" ? "h-14" : "h-10"}
                />
              ))}
            </div>
            {tab === "overview" && <div className="h-20 w-full" />}
          </div>
        </div>
      )}
      {failed && (
        <p role="alert" className="atlas-body">
          {fr
            ? "Les informations sont momentanément indisponibles."
            : "Information is temporarily unavailable."}
        </p>
      )}
      {data && tab === "overview" && (
        <div className="atlas-region-body">
          {text.description && <p className="atlas-body">{text.description}</p>}
          <dl className="atlas-region-stats">
            <div>
              <dd>{number.format(published.length)}</dd>
              <dt>{fr ? "AOP à explorer" : "AOPs to explore"}</dt>
            </div>
            {data.colors > 0 && (
              <div>
                <dd>{number.format(data.colors)}</dd>
                <dt>{fr ? "Couleurs de vin" : "Wine colours"}</dt>
              </div>
            )}
            {text.historyStat && (
              <div>
                <dd>{text.historyStat}</dd>
                <dt>{fr ? "Ans d’histoire" : "Years of history"}</dt>
              </div>
            )}
          </dl>
          {subregionItems.length > 0 && (
            <div className="atlas-discover">
              <p className="atlas-kicker">
                {fr ? "À découvrir" : "To discover"}
              </p>
              <SubregionLegend
                kicker={
                  fr
                    ? "Sous-régions - repères géographiques"
                    : "Subregions - geographic markers"
                }
                items={subregionItems}
                onPick={onSelectSubregion}
              />
            </div>
          )}
          {focus?.href && (
            <>
              <p className="atlas-kicker">
                {fr ? "L’esprit du vignoble" : "The character of the region"}
              </p>
              <Link href={focus.href} className="atlas-feature">
                <small>
                  {fr
                    ? "Une appellation à découvrir"
                    : "An appellation to discover"}
                </small>
                <span>{focus.name}</span>
                {text.featuredAppellation === focus.slug &&
                  text.featureBody && <small>{text.featureBody}</small>}
                <ArrowRight aria-hidden="true" size={18} />
              </Link>
            </>
          )}
          <button type="button" className="atlas-drill" onClick={onZoom}>
            {fr ? "Explorer sur la carte" : "Explore on the map"}{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {data && tab === "history" && (
        <div className="atlas-region-body">
          <h3>
            {text.historyTitle ||
              (fr
                ? `L’histoire de ${region.name}`
                : `The history of ${region.name}`)}
          </h3>
          {text.historyIntro && (
            <p className="atlas-body">{text.historyIntro}</p>
          )}
          {data.milestones.length ? (
            <ol className="atlas-timeline">
              {data.milestones.map((item) => (
                <li key={item.id}>
                  <p>{getContent(item, "period_label", locale)}</p>
                  <h4>{getContent(item, "title", locale)}</h4>
                  {getContent(item, "detail", locale) && (
                    <RichText value={getContent(item, "detail", locale)} />
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="atlas-body">{unavailable}</p>
          )}
        </div>
      )}
      {data && tab === "appellations" && (
        <div className="atlas-region-body">
          <h3>
            {text.appellationsTitle ||
              (fr
                ? `Les appellations de ${region.name}`
                : `${region.name} appellations`)}
          </h3>
          {text.appellationsIntro && (
            <p className="atlas-body">{text.appellationsIntro}</p>
          )}
          <ul className="atlas-appellations">
            {data.appellations.map((aop) => (
              <li key={aop.id}>
                {aop.href ? (
                  <Link href={aop.href} data-featured={aop.id === focus?.id}>
                    {aop.name}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="atlas-unavailable">
                    {aop.name}
                    <small>{unavailable}</small>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {!data.appellations.length && (
            <p className="atlas-body">{unavailable}</p>
          )}
          {text.appellationsNote && (
            <p className="atlas-body">{text.appellationsNote}</p>
          )}
        </div>
      )}
    </div>
  );
}
