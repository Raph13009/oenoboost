import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getContent } from "@/lib/i18n/get-content";
import type { Locale } from "@/lib/i18n/config";
import type { EmblematicAop, Grape } from "../types";
import { normalizeRadarValue } from "../lib/grape-radar";
import { GrapeFavoriteButton, type GrapeFavoriteLabels } from "./grape-favorite-button";
import { GrapeGlobeMap } from "./grape-globe-map";
import { ISO2_TO_ISO3, ENGLISH_NAME_TO_ISO3, normalizeName } from "./grape-globe-country-iso";
import { GrapePremiumButton } from "./grape-premium-button";
import { GrapeProfileRadar } from "./grape-profile-radar";
import { RichText } from "@/components/shared/rich-text";
import { buildAopDetailHref } from "@/features/vignoble/lib/aop-slug";

type GrapeDetailProps = {
  grape: Grape;
  locale: Locale;
  emblematicAops: EmblematicAop[];
  favorite: {
    grapeId: string;
    grapeSlug: string;
    initialFavorited: boolean;
    isLoggedIn: boolean;
  };
  favoriteLabels: GrapeFavoriteLabels;
  locked: boolean;
  loginHref: string;
  backHref: string;
  backLabel: string;
  labels: {
    origin: string;
    characteristics: string;
    tasting: string;
    productionRegions: string;
    crossings: string;
    emblematicWines: string;
    grapeGlobe: string;
    mapUnavailable: string;
    profileTitle: string;
    radarAcidity: string;
    radarBody: string;
    radarAromaticIntensity: string;
    radarTannins: string;
    radarAlcoholPotential: string;
    red: string;
    white: string;
    rose: string;
  };
};

export function GrapeDetail({
  grape,
  locale,
  emblematicAops,
  favorite,
  favoriteLabels,
  locked,
  loginHref,
  backHref,
  backLabel,
  labels,
}: GrapeDetailProps) {
  const fr = locale === "fr";
  const name = getContent(grape, "name", locale);
  const copy = { ...grape.profile_copy_fr, ...(locale === "en" && grape.profile_copy_en) };
  const radarValues = {
    acidity: normalizeRadarValue(grape.radar_acidity),
    body: normalizeRadarValue(grape.radar_body),
    aromaticIntensity: normalizeRadarValue(grape.radar_aromatic_intensity),
    tannins: normalizeRadarValue(grape.radar_tannins),
    alcoholPotential: normalizeRadarValue(grape.radar_alcohol_potential),
  };
  const typeLabel = grape.type === "red" ? labels.red : grape.type === "white" ? labels.white : labels.rose;

  return (
    <article className="cepages-detail">
      <header className="cepages-detail-heading">
        <div className="cepages-detail-meta">
          <span className="cepages-detail-color cepages-kicker" data-color={grape.type}>{typeLabel}</span>
          <div className="cepages-detail-actions">
            <span className="cepages-kicker">{grape.is_premium && !locked ? (fr ? "Fiche Premium" : "Premium profile") : (fr ? "Fiche découverte" : "Discovery profile")}</span>
            <GrapeFavoriteButton {...favorite} labels={favoriteLabels} />
          </div>
        </div>
        <h1>{name}</h1>
        {copy.subtitle && <p>{copy.subtitle}</p>}
      </header>

      <div className="cepages-sensory">
        <GrapeProfileRadar
          values={radarValues}
          title={locked ? (fr ? "Une première approche…" : "A first look…") : labels.profileTitle}
          locale={locale}
          labels={{
            acidity: labels.radarAcidity,
            body: labels.radarBody,
            aromaticIntensity: labels.radarAromaticIntensity,
            tannins: labels.radarTannins,
            alcoholPotential: labels.radarAlcoholPotential,
          }}
        />
        <section className="cepages-essentials">
          <p className="cepages-kicker">{fr ? "L’Essentiel" : "The essentials"}</p>
          {copy.title && <h2>{copy.title}</h2>}
          {copy.summary && <p className="cepages-essentials-copy">{copy.summary}</p>}
          <div className="cepages-radar-guide">
            <h3 className="cepages-kicker">{fr ? "Comment lire le radar ?" : "How to read the chart"}</h3>
            <p>{fr ? "Plus le point s’éloigne du centre, plus la caractéristique est marquée." : "The farther a point is from the centre, the more pronounced the trait."}</p>
            <p>{fr ? "Un repère pour comparer, pas une note de qualité." : "A guide for comparison, rather than a quality rating."}</p>
          </div>
        </section>
      </div>

      {locked ? (
        <>
          <section className="cepages-upsell">
            <div>
              <p className="cepages-kicker">OenoBoost Premium</p>
              <h2>{fr ? <>Derrière le cépage,<br />tout un monde à découvrir.</> : <>Behind every grape,<br />a world to discover.</>}</h2>
              <p>{fr ? "Reliez les arômes à leur origine et au travail de la vigne." : "Connect aromas to their origin and the work in the vineyard."}</p>
              <GrapePremiumButton className="cepages-upsell-button">
                {fr ? "Débloquer la fiche complète" : "Unlock the full profile"}
                <ArrowRight size={16} aria-hidden="true" />
              </GrapePremiumButton>
              <small>{fr ? "Le radar reste toujours gratuit." : "The chart is always free."}</small>
            </div>
            <ul>
              {[
                [fr ? "Origine & Croisement" : "Origin & Crossings", fr ? "Berceau du cépage et croisements connus" : "Where it originated and its known crossings"],
                [fr ? "Régions & globe" : "Regions & Globe", fr ? "Terroirs et pays de production" : "Terroirs and producing countries"],
                [fr ? "Culture & dégustation" : "Growing & Tasting", fr ? "À la vigne comme dans le verre" : "In the vineyard and in the glass"],
              ].map(([title, note], index) => (
                <li key={title}>
                  <span aria-hidden="true">0{index + 1}</span>
                  <h3>{title}</h3>
                  <p>{note}</p>
                </li>
              ))}
            </ul>
          </section>
          {!favorite.isLoggedIn && (
            <p className="cepages-sign-in">
              {fr ? "Vous êtes déjà membre ?" : "Already a member?"}{" "}
              <Link href={loginHref}>{fr ? "Se connecter" : "Sign in"}</Link>
            </p>
          )}
        </>
      ) : (
        <>
          <GrapeDeepDive grape={grape} locale={locale} labels={labels} emblematicAops={emblematicAops} />
          <div className="cepages-detail-footnote">
            <small>{fr ? "Ces repères varient selon le terroir, le millésime et les choix de vinification." : "These traits vary with terroir, vintage and winemaking choices."}</small>
            <Link href={backHref}>← {backLabel}</Link>
          </div>
        </>
      )}
    </article>
  );
}

function GrapeDeepDive({ grape, locale, labels, emblematicAops }: Pick<GrapeDetailProps, "grape" | "locale" | "labels" | "emblematicAops">) {
  const fr = locale === "fr";
  const copy = { ...grape.profile_copy_fr, ...(locale === "en" && grape.profile_copy_en) };
  const countryNames = new Intl.DisplayNames(locale, { type: "region" });
  const locateCountry = (country: string) => {
    const iso3 = ENGLISH_NAME_TO_ISO3[normalizeName(country)];
    const iso2 = Object.keys(ISO2_TO_ISO3).find((key) => ISO2_TO_ISO3[key] === iso3);
    return iso2 ? countryNames.of(iso2) ?? country : country;
  };
  const name = getContent(grape, "name", locale);
  const originRegion = getContent(grape, "origin_region", locale);
  const history = getContent(grape, "history", locale);
  const crossings = getContent(grape, "crossings", locale);
  const production = getContent(grape, "production_regions", locale);
  const viticulture = getContent(grape, "viticultural_traits", locale);
  const tasting = getContent(grape, "tasting_traits", locale);
  const countries = [...new Set(grape.production_countries ?? [])];
  const originCountry = countries.find((country) => normalizeName(country) === normalizeName(grape.origin_country ?? ""));
  const countryList = originCountry ? [originCountry, ...countries.filter((country) => country !== originCountry)] : countries;
  const empty = fr ? "À découvrir prochainement" : "Coming soon";

  return (
    <div className="cepages-deep">
      <section>
        <div className="cepages-deep-heading">
          <p className="cepages-kicker">{fr ? "Pour aller plus loin" : "Explore further"}</p>
          {grape.is_premium && <p className="cepages-kicker">{fr ? "Premium · Fiche complète" : "Premium · Full profile"}</p>}
        </div>
        <h2>{fr ? "Des racines aux terroirs" : "From origins to terroirs"}</h2>
        <div className="cepages-roots">
          <section>
            <p className="cepages-kicker">{labels.origin}</p>
            <h3>{copy.originHeading || originRegion || (grape.origin_country && locateCountry(grape.origin_country)) || labels.origin}</h3>
            <RichText value={history || empty} />
          </section>
          <section>
            <p className="cepages-kicker">{labels.crossings}</p>
            <h3>{copy.crossingsHeading || (fr ? "Les croisements connus" : "Known crossings")}</h3>
            <RichText value={crossings || empty} />
          </section>
          <section>
            <p className="cepages-kicker">{labels.productionRegions}</p>
            <h3>{copy.regionsHeading || (fr ? "Ses terroirs de référence" : "Where it is grown")}</h3>
            <RichText value={production || empty} />
          </section>
        </div>
      </section>

      <section className="cepages-geography">
        <div className="cepages-globe">
          <p className="cepages-kicker">{fr ? "Une expression mondiale" : "Around the world"}</p>
          <h2>{name}</h2>
          <p>{fr ? "Découvrez les pays où ce cépage est cultivé." : "Explore the countries where this grape is grown."}</p>
          <GrapeGlobeMap productionCountries={grape.production_countries} mapUnavailable={labels.mapUnavailable} globeLabel={labels.grapeGlobe} />
          {countryList.length > 0 && <p className="cepages-globe-legend">{fr ? "Pays de production" : "Producing country"}</p>}
          <div className="cepages-terroir-guide">
            <h3>{fr ? "Une mosaïque de terroirs" : "A mosaic of terroirs"}</h3>
            <p>{fr ? "Explorez les pays pour découvrir les régions et les particularités locales." : "Explore the countries to discover regions and local traits."}</p>
          </div>
          {emblematicAops.length > 0 && (
            <div className="cepages-emblematic">
              <h3>{labels.emblematicWines}</h3>
              <ul>
                {emblematicAops.map((aop) => (
                  <li key={aop.id}>
                    <Link href={buildAopDetailHref(aop.region_slug, aop.slug, {
                      from: "grape", grapeSlug: grape.slug, subregion: aop.subregion_slug,
                    })}>{aop.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="cepages-country-list">
          {countryList.map((country, index) => {
            const note = {
              ...grape.profile_copy_fr?.countries?.[country],
              ...(!fr && grape.profile_copy_en?.countries?.[country]),
            };
            const regions = note.regions || (country === originCountry ? originRegion : "");
            const description = note.description || (country === originCountry ? history : "");
            return (
              <details key={country} open={index === 0}>
                <summary>
                  {locateCountry(country)}
                  {regions && <span>{regions}</span>}
                </summary>
                {note.description ? <p>{note.description}</p> : description ? <RichText value={description} /> : <p>{fr ? "Pays de production" : "Producing country"}</p>}
                {note.takeaway && <p><span className="cepages-kicker">{fr ? "À retenir" : "Takeaway"}</span> {note.takeaway}</p>}
              </details>
            );
          })}
        </div>
      </section>

      <div className="cepages-traits">
        <section>
          <p className="cepages-kicker">{fr ? "À la vigne" : "In the vineyard"}</p>
          <h3>{copy.vineyardHeading || labels.characteristics}</h3>
          <RichText value={viticulture || empty} />
        </section>
        <section>
          <p className="cepages-kicker">{fr ? "Dans le verre" : "In the glass"}</p>
          <h3>{copy.tastingHeading || labels.tasting}</h3>
          <RichText value={tasting || empty} />
        </section>
      </div>
    </div>
  );
}
