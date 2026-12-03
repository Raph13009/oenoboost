import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RichText } from "@/components/shared/rich-text";
import { GrapePremiumButton } from "@/features/cepages/components/grape-premium-button";
import type { Locale } from "@/lib/i18n/config";
import { getContent } from "@/lib/i18n/get-content";
import type {
  ClimateProfileCopy,
  ClimateType,
  RelatedClimateGrape,
  RelatedClimateRegion,
} from "../types";
import { ClimateFavoriteButton, type ClimateFavoriteLabels } from "./climate-favorite-button";

type ClimateDetailProps = {
  locale: Locale;
  climate: ClimateType;
  relatedRegions: RelatedClimateRegion[];
  relatedGrapes: RelatedClimateGrape[];
  emptyRegionsLabel: string;
  emptyGrapesLabel: string;
  favorite: {
    climateId: string;
    climateSlug: string;
    initialFavorited: boolean;
    isLoggedIn: boolean;
  };
  favoriteLabels: ClimateFavoriteLabels;
  locked: boolean;
  copy: ClimateProfileCopy;
  position: { position: number; total: number } | null;
  backHref: string;
  backLabel: string;
  labels: {
    definition: string;
    characteristics: string;
    temperatureAmplitude: string;
    rainfall: string;
    sunshine: string;
    frostHailRisk: string;
    vineWineImpact: string;
    relatedRegions: string;
    relatedGrapes: string;
    primaryBadge: string;
    premiumBadge: string;
  };
};

export function ClimateDetail({
  locale,
  climate,
  relatedRegions,
  relatedGrapes,
  emptyRegionsLabel,
  emptyGrapesLabel,
  favorite,
  favoriteLabels,
  locked,
  copy,
  position,
  backHref,
  backLabel,
  labels,
}: ClimateDetailProps) {
  const fr = locale === "fr";
  const name = getContent(climate, "name", locale);
  const title = fr && !/^climat\b/i.test(name)
    ? `Climat ${name[0]?.toLocaleLowerCase(locale) ?? ""}${name.slice(1)}`
    : name;
  const text = { ...copy.fr, ...(!fr && copy.en) };
  const definition = getContent(climate, "definition", locale);
  const characteristics = getContent(climate, "characteristics", locale);
  const impact = getContent(climate, "vine_wine_impact", locale);
  const counter = position && [position.position, position.total]
    .map((number) => String(number).padStart(2, "0")).join(" / ");
  const metrics = [
    { field: "temperature_amplitude", label: labels.temperatureAmplitude, title: text.temperatureTitle },
    { field: "rainfall", label: labels.rainfall, title: text.rainfallTitle },
    { field: "sunshine", label: labels.sunshine, title: text.sunshineTitle },
    { field: "frost_hail_risk", label: labels.frostHailRisk, title: text.riskTitle },
  ].map((metric, index) => ({ ...metric, index, value: getContent(climate, metric.field, locale) }))
    .filter(({ title: metricTitle, value }) => metricTitle || value);

  return (
    <article className="climate-profile">
      <header className="climate-profile-heading">
        <div>
          <p className="cepages-kicker">{fr ? "Climat" : "Climate"} {counter}</p>
          <h1>{title}</h1>
          {text.subtitle && <p className="climate-profile-subtitle">{text.subtitle}</p>}
        </div>
        <div className="climate-profile-actions">
          {climate.is_premium && <span className="cepages-kicker">{labels.premiumBadge}</span>}
          <ClimateFavoriteButton {...favorite} labels={favoriteLabels} />
        </div>
      </header>

      {locked ? (
        <section className="climate-profile-locked">
          <p className="cepages-kicker">OenoBoost Premium</p>
          <h2>{fr ? "Découvrez ce climat en détail" : "Explore this climate in depth"}</h2>
          <GrapePremiumButton className="cepages-upsell-button">
            {fr ? "Débloquer la fiche complète" : "Unlock the full profile"}
            <ArrowRight size={16} aria-hidden="true" />
          </GrapePremiumButton>
        </section>
      ) : (
        <>
          {definition && (
            <section className="climate-profile-card climate-definition">
              <p className="cepages-kicker">{labels.definition}</p>
              <h2>{text.definitionTitle || (fr ? "Comprendre ce climat" : "Understanding this climate")}</h2>
              <RichText value={definition} />
            </section>
          )}

          {(metrics.length > 0 || text.metricsNote || characteristics) && (
            <section className="climate-characteristics">
              <h2>{text.characteristicsTitle || (fr ? "Ses caractéristiques" : "Its characteristics")}</h2>
              {metrics.length > 0 && (
                <ul>
                  {metrics.map((metric) => (
                    <li key={metric.field} className="climate-profile-card" data-risks={metric.field === "frost_hail_risk"}>
                      <p className="cepages-kicker">0{metric.index + 1} / {metric.label}</p>
                      {metric.title && <h3>{metric.title}</h3>}
                      {metric.value && <RichText value={metric.value} className="climate-metric-text" />}
                    </li>
                  ))}
                </ul>
              )}
              {(text.metricsNote || characteristics) && (
                <p className="climate-profile-note">{text.metricsNote || characteristics}</p>
              )}
            </section>
          )}

          <div className="climate-regions-and-impact">
            {impact && (
              <section className="climate-profile-card climate-vine-impact">
                <p className="cepages-kicker">{fr ? "À la vigne" : "In the vineyard"}</p>
                <h2>{text.vineTitle || (fr ? "L’impact sur la vigne" : "Impact on the vine")}</h2>
                <RichText value={impact} />
              </section>
            )}
            <section className="climate-profile-card">
              <p className="cepages-kicker">{fr ? "Dans les vignobles" : "In the vineyards"}</p>
              <h2>{text.regionsTitle || (fr ? "Les régions viticoles concernées" : "Related wine regions")}</h2>
              {relatedRegions.length ? (
                <ul className="climate-profile-regions">
                  {relatedRegions.map((region) => (
                    <li key={region.id}>
                      {region.hasPublishedLink ? (
                        <Link href={`/vignoble?region=${encodeURIComponent(region.slug)}`}>
                          {getContent(region, "name", locale)}
                        </Link>
                      ) : (
                        <span>{getContent(region, "name", locale)}</span>
                      )}
                      {region.is_primary && <span className="sr-only"> {labels.primaryBadge}</span>}
                    </li>
                  ))}
                </ul>
              ) : <p className="climate-profile-note">{emptyRegionsLabel}</p>}
              {text.regionsNote && <p className="climate-profile-note">{text.regionsNote}</p>}
            </section>
          </div>

          <section className="climate-profile-grapes">
            <h2>{text.grapesTitle || (fr ? "Les cépages adaptés" : "Suitable grape varieties")}</h2>
            {relatedGrapes.length ? (
              <ul>
                {relatedGrapes.map((grape) => {
                  const grapeCopy = { ...copy.fr?.grapes?.[grape.id], ...(!fr && copy.en?.grapes?.[grape.id]) };
                  return (
                    <li key={grape.id} className="climate-profile-card">
                      <Link href={`/cepages/${encodeURIComponent(grape.slug)}`}>
                        <h3>{getContent(grape, "name", locale)} <ArrowRight size={19} aria-hidden="true" /></h3>
                        {grapeCopy.subtitle && <p className="cepages-wine">{grapeCopy.subtitle}</p>}
                        {grapeCopy.description && <p className="climate-profile-note">{grapeCopy.description}</p>}
                        <span className="climate-grape-link">
                          {fr ? "Découvrir la fiche cépage" : "Discover the grape"} <ArrowRight size={13} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="climate-profile-note">{emptyGrapesLabel}</p>}
          </section>
        </>
      )}

      <footer className="climate-profile-footer">
        {text.footerNote && <p className="climate-profile-note">{text.footerNote}</p>}
        <Link href={backHref}>
          ← {backHref === "/climat" ? (fr ? "Revenir à la carte des climats" : "Back to the climate map") : backLabel}
        </Link>
      </footer>
    </article>
  );
}
