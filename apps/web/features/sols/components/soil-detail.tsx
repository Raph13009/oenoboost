import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { RichText } from "@/components/shared/rich-text";
import { GrapePremiumButton } from "@/features/cepages/components/grape-premium-button";
import { buildAopDetailHref } from "@/features/vignoble/lib/aop-slug";
import type { Locale } from "@/lib/i18n/config";
import { getContent } from "@/lib/i18n/get-content";
import type { RelatedAop, SoilDetailSections, SoilSectionItem, SoilType } from "../types";
import { SoilFavoriteButton, type SoilFavoriteLabels } from "./soil-favorite-button";

type Props = {
  locale: Locale;
  soil: SoilType;
  relatedAops: RelatedAop[];
  sections: SoilDetailSections;
  backHref: string;
  backLabel: string;
  favorite: {
    soilId: string;
    soilSlug: string;
    initialFavorited: boolean;
    isLoggedIn: boolean;
  };
  favoriteLabels: SoilFavoriteLabels;
  locked: boolean;
  labels: {
    geologicalOrigin: string;
    regions: string;
    mineralComposition: string;
    influenceOnWine: string;
    relatedAops: string;
    noRelatedAops: string;
    premiumBadge: string;
  };
};

function SoilCollection({
  items,
  locale,
  fallback,
}: {
  items?: SoilSectionItem[];
  locale: Locale;
  fallback: string;
}) {
  if (!items) {
    return fallback ? <RichText className="soil-legacy" value={fallback} /> : null;
  }

  return (
    <ul className="soil-detail-items">
      {items.map((item) => {
        const useEnglish = locale === "en" && item.title_en && item.description_en;
        return (
          <li key={item.id}>
            <h3>{useEnglish ? item.title_en : item.title_fr}</h3>
            <p>{useEnglish ? item.description_en : item.description_fr}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function SoilDetail({
  locale,
  soil,
  relatedAops,
  sections,
  backHref,
  backLabel,
  favorite,
  favoriteLabels,
  locked,
  labels,
}: Props) {
  const fr = locale === "fr";
  const copy = { ...sections.fr, ...(!fr && sections.en) };
  const origin = getContent(soil, "geological_origin", locale);
  const regions = getContent(soil, "regions", locale);
  const minerals = getContent(soil, "mineral_composition", locale);
  const effects = getContent(soil, "wine_influence", locale);
  const name = getContent(soil, "name", locale);
  const hasMinerals = sections.minerals ? sections.minerals.length > 0 : Boolean(minerals);
  const hasEffects = sections.effects ? sections.effects.length > 0 : Boolean(effects);

  return (
    <article className="soil-detail">
      <header className="soil-detail-heading">
        <div>
          <p className="cepages-kicker">
            {fr ? "Sol" : "Soil"}{soil.carousel_order !== null ? ` / ${String(soil.carousel_order).padStart(2, "0")}` : ""}
          </p>
          <h1>{name}</h1>
        </div>
        <div className="soil-detail-actions">
          {soil.is_premium && <span className="cepages-kicker">{labels.premiumBadge}</span>}
          <SoilFavoriteButton {...favorite} labels={favoriteLabels} />
        </div>
      </header>

      {locked ? (
        <section className="soil-locked">
          <p className="cepages-kicker">OenoBoost Premium</p>
          <h2>{fr ? "Découvrez ce sol en détail" : "Explore this soil in depth"}</h2>
          <p>{fr ? "Retrouvez son origine, sa composition minérale et son influence sur la vigne et le vin." : "Discover its origin, mineral composition and influence on the vine and wine."}</p>
          <GrapePremiumButton className="cepages-upsell-button">
            {fr ? "Débloquer la fiche complète" : "Unlock the full profile"} <ArrowRight size={16} aria-hidden="true" />
          </GrapePremiumButton>
        </section>
      ) : (
        <>
          {(origin || regions || copy.originNote || copy.regionsNote) && (
            <div className="soil-facts">
              {(origin || copy.originNote) && (
                <section>
                  <p className="cepages-kicker">01 / {labels.geologicalOrigin}</p>
                  <h2>{copy.originTitle || labels.geologicalOrigin}</h2>
                  {origin && <RichText value={origin} />}
                  {copy.originNote && <p className="soil-note">{copy.originNote}</p>}
                </section>
              )}
              {(regions || copy.regionsNote) && (
                <section className="soil-green">
                  <p className="cepages-kicker">02 / {labels.regions}</p>
                  <h2>{copy.regionsTitle || (fr ? "Où le trouve-t-on ?" : "Where is it found?")}</h2>
                  {regions && <RichText value={regions} />}
                  {copy.regionsNote && <p className="soil-note">{copy.regionsNote}</p>}
                </section>
              )}
            </div>
          )}

          {(hasMinerals || copy.mineralsNote) && (
            <section className="soil-minerals">
              <p className="cepages-kicker">03 / {labels.mineralComposition}</p>
              <h2>{copy.mineralsTitle || labels.mineralComposition}</h2>
              {hasMinerals && <SoilCollection items={sections.minerals} locale={locale} fallback={minerals} />}
              {copy.mineralsNote && <p className="soil-note">{copy.mineralsNote}</p>}
            </section>
          )}
          {(hasEffects || copy.effectsNote) && (
            <section className="soil-effects soil-green">
              <p className="cepages-kicker">04 / {labels.influenceOnWine}</p>
              <h2>{copy.effectsTitle || (fr ? "D’abord un effet sur la vigne" : "It starts with the vine")}</h2>
              {hasEffects && <SoilCollection items={sections.effects} locale={locale} fallback={effects} />}
              {copy.effectsNote && <p className="soil-note">{copy.effectsNote}</p>}
            </section>
          )}

          <section className="soil-related">
            <p className="cepages-kicker">05 / {labels.relatedAops}</p>
            <h2>{copy.aopsTitle || (fr ? "Retrouver ce sol dans les appellations" : "Find this soil in the appellations")}</h2>
            {copy.aopsNote && <p className="soil-note">{copy.aopsNote}</p>}
            {relatedAops.length ? (
              <ul>
                {relatedAops.map((aop) => (
                  <li key={aop.id}>
                    <Link href={buildAopDetailHref(aop.region_slug, aop.slug, {
                      from: "soil",
                      soilSlug: soil.slug,
                      subregion: aop.subregion_slug,
                    })}>
                      <h3>{aop.name}</h3>
                      <span>
                        {fr ? "Consulter l’AOP" : "View the appellation"} <ArrowUpRight size={12} aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="soil-note">{labels.noRelatedAops}</p>}
          </section>
        </>
      )}

      <Link href={backHref} className="soil-bottom-link">
        ← {backHref === "/sols" ? (fr ? "Revenir à tous les sols" : "Back to all soils") : backLabel}
      </Link>
    </article>
  );
}
