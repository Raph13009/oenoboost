import Link from "next/link";
import { Star } from "lucide-react";
import { LEGAL_PUBLISHER } from "@/content/legal/constants";
import { RichText } from "@/components/shared/rich-text";
import { getContent } from "@/lib/i18n/get-content";
import type { Locale } from "@/lib/i18n/config";
import type { RelatedSoil } from "@/features/sols/types";
import type { RelatedGrape } from "@/features/cepages/types";
import type {
  AopDossier,
  AopFicheSummary,
} from "../queries/appellations.queries";
import type { AopFicheEditorial } from "../queries/aop-fiche.queries";
import type { DgcChildSummary } from "../queries/aop-dgc.queries";
import {
  groupPublicGrapesByColor,
  producedGrapeColors,
} from "../lib/grape-color-groups";
import { getWineColorBreakdown } from "../lib/wine-color-breakdown";
import {
  AopWineColorPieChart,
  type AopWineColorPieChartLabels,
} from "./aop-wine-color-pie-chart";
import { AppellationFavoriteButton } from "./appellation-favorite-button";
import { AppellationDgcSection } from "./appellation-dgc-section";
import {
  AppellationNoteSection,
  type AppellationNoteLabels,
} from "./appellation-note-section";
import { AopFichePremiumButton } from "./aop-fiche-premium-button";
import "./aop-fiche.css";

type Props = {
  appellation: AopFicheSummary;
  dossier: AopDossier | null;
  locale: Locale;
  userPlan: "free" | "premium";
  favorite: React.ComponentProps<typeof AppellationFavoriteButton>;
  back: { href: string; label: string; mapHref: string; regionName: string };
  editorial: AopFicheEditorial;
  communeCount: number | null;
  relatedSoils: RelatedSoil[];
  relatedGrapes: RelatedGrape[];
  dgcChildren: DgcChildSummary[];
  highlightedDgcSlug: string | null;
  dgcLabels: React.ComponentProps<typeof AppellationDgcSection>["labels"];
  note: {
    initialBody: string;
    isLoggedIn: boolean;
    regionSlug: string;
    aopSlug: string;
    subregionSlug: string;
  };
  noteLabels: AppellationNoteLabels;
  wineColorLabels: AopWineColorPieChartLabels;
};

const colorShortLabels = {
  fr: {
    red: "Rouge",
    rose: "Rosé",
    white: "Blanc",
    sparkling: "Effervescent",
    liqueur: "Liquoreux",
  },
  en: {
    red: "Red",
    rose: "Rosé",
    white: "White",
    sparkling: "Sparkling",
    liqueur: "Sweet",
  },
};

const SECTION_IDS = ["histoire", "sols", "climat", "cepages"] as const;

export function AppellationDetail({
  appellation,
  dossier,
  locale,
  userPlan,
  favorite,
  back,
  editorial,
  communeCount,
  relatedSoils,
  relatedGrapes,
  dgcChildren,
  highlightedDgcSlug,
  dgcLabels,
  note,
  noteLabels,
  wineColorLabels,
}: Props) {
  const fr = locale === "fr";
  const name = appellation.name;
  const member = userPlan === "premium";
  const locked = appellation.is_premium && !member;
  const copy = { ...editorial.fr, ...editorial[locale] };
  const breakdown = getWineColorBreakdown(appellation);
  const number = new Intl.NumberFormat(locale);
  const stat = (value: number | null) =>
    value === null ? null : number.format(value);
  const min = stat(appellation.price_range_min_eur);
  const max = stat(appellation.price_range_max_eur);
  const price = min && max && min !== max ? `${min}–${max}` : (min ?? max);
  const figures = [
    [
      fr ? "Surface du vignoble" : "Vineyard area",
      stat(appellation.area_hectares),
      "ha",
    ],
    [
      fr ? "Volume de production annuel" : "Annual production",
      stat(appellation.production_volume_hl),
      "hL",
    ],
    [
      fr ? "Création de l’AOC" : "Appellation recognition",
      copy.recognitionDate ||
        (appellation.recognition_year?.toString() ?? null),
      "",
    ],
    [fr ? "Gamme de prix par bouteille" : "Price range per bottle", price, "€"],
    [
      fr ? "Producteurs vinificateurs" : "Wine producers",
      stat(appellation.producer_count),
      "",
    ],
  ].filter(([, value]) => value !== null);
  const labels = fr
    ? ["L’histoire", "Les sols", "Le climat", "Les cépages"]
    : ["History", "Soils", "Climate", "Grape varieties"];
  const teaser = fr
    ? [
        [
          "Les origines et la reconnaissance de l’appellation.",
          "Dates et moments fondateurs",
        ],
        ["La géologie et les sols du vignoble.", "Géologie et terroirs"],
        ["L’influence du climat sur la vigne.", "Influences et saisonnalité"],
        [
          "Les cépages qui composent les vins de l’appellation.",
          "Principaux et accessoires",
        ],
      ]
    : [
        ["The appellation’s origins and recognition.", "Dates and milestones"],
        ["The geology and soils of the vineyard.", "Geology and terroirs"],
        ["How the climate shapes the vines.", "Influences and seasonality"],
        [
          "The grape varieties used in the appellation’s wines.",
          "Main and accessory varieties",
        ],
      ];
  const teaserCopy = [
    copy.historyTeaser,
    copy.soilsTeaser,
    copy.climateTeaser,
    copy.grapesTeaser,
  ];
  const sections = locked
    ? []
    : [
        {
          id: SECTION_IDS[0],
          title: labels[0],
          heading: copy.historyHeading,
          text: getContent(dossier ?? {}, "history", locale),
        },
        {
          id: SECTION_IDS[1],
          title: labels[1],
          heading: copy.soilsHeading,
          text: getContent(dossier ?? {}, "soils_description", locale),
          links: relatedSoils.map((soil) => ({
            href: `/sols/${soil.slug}`,
            label: soil.name_fr,
          })),
        },
        {
          id: SECTION_IDS[2],
          title: labels[2],
          heading: copy.climateHeading,
          text: getContent(dossier ?? {}, "climate", locale),
        },
        {
          id: SECTION_IDS[3],
          title: labels[3],
          heading: copy.grapesHeading,
          text: getContent(dossier ?? {}, "colors_grapes", locale),
          grapes: groupPublicGrapesByColor(
            relatedGrapes,
            producedGrapeColors(appellation),
          ),
        },
      ].filter(
        ({ text, links, grapes }) =>
          text.trim() || links?.length || grapes?.length,
      );
  const communeLabel = communeCount
    ? `${number.format(communeCount)} ${fr ? (communeCount === 1 ? "commune" : "communes") : communeCount === 1 ? "municipality" : "municipalities"}`
    : undefined;
  const colors = breakdown
    ? (["red", "rose", "white", "sparkling", "liqueur"] as const)
        .filter((color) => breakdown[color] > 0)
        .map((color) => colorShortLabels[locale][color])
        .join(" / ")
    : undefined;
  const geographic = [back.regionName, copy.department];
  const login = `/login?next=${encodeURIComponent(`/vignoble/${note.regionSlug}/${note.aopSlug}?from=map`)}`;
  const mapLabel = fr
    ? "Explorer la carte interactive"
    : "Explore the interactive map";

  return (
    <article className="aop-fiche" aria-labelledby="aop-title">
      <header className="aop-shell aop-top">
        <Link href="/" className="aop-logo">
          Oenoboost
        </Link>
        <nav className="aop-top-actions" aria-label={fr ? "Compte" : "Account"}>
          {member ? (
            <>
              <span className="aop-pill">
                {fr ? "Membre Premium" : "Premium member"}
              </span>
              <Link href="/profil" className="aop-button">
                {fr ? "Mon espace" : "My account"} →
              </Link>
            </>
          ) : (
            <>
              <Link
                href={favorite.isLoggedIn ? "/profil" : login}
                className="aop-button aop-secondary"
              >
                {favorite.isLoggedIn
                  ? fr
                    ? "Mon espace"
                    : "My account"
                  : fr
                    ? "Se connecter"
                    : "Sign in"}
              </Link>
              <AopFichePremiumButton className="aop-button aop-primary">
                {fr ? "Devenir membre" : "Become a member"}
              </AopFichePremiumButton>
            </>
          )}
        </nav>
      </header>

      <div className={`aop-shell aop-hero ${member ? "aop-hero-member" : ""}`}>
        <div className="aop-breadcrumb">
          <Link href={back.href}>
            ← {back.label} / {back.regionName} / {name}
          </Link>
          <Link href={back.mapHref} className="aop-button aop-quiet">
            {mapLabel} →
          </Link>
        </div>
        <div className="aop-hero-grid">
          <div>
            <p className="aop-kicker">
              {[
                ...geographic,
                ...(member
                  ? [communeLabel, copy.coordinates]
                  : [
                      fr
                        ? "Appellation d’origine protégée"
                        : "Protected designation of origin",
                    ]),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <div className="flex flex-wrap items-center gap-x-4">
              <h1 id="aop-title">{name}</h1>
              <AppellationFavoriteButton {...favorite} />
              {appellation.is_grand_cru && (
                <span className="aop-pill">
                  <Star aria-hidden className="mr-1 size-3" /> Grand Cru
                </span>
              )}
            </div>
            {member && (copy.memberTagline || copy.intro) && (
              <p className="aop-strap">{copy.memberTagline || copy.intro}</p>
            )}
          </div>
          {!member &&
            (copy.intro || communeLabel || copy.coordinates || colors) && (
              <div className="aop-intro">
                {copy.intro && <p>{copy.intro}</p>}
                <p className="aop-meta">
                  {[communeLabel, copy.coordinates, colors]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            )}
        </div>
        {!member && copy.ribbon && <p className="aop-ribbon">{copy.ribbon}</p>}
      </div>

      {(breakdown || figures.length > 0) && (
        <section className="aop-shell aop-overview">
          <div className="aop-section-head">
            <div>
              <h2>
                {fr
                  ? "L’appellation en un regard"
                  : "The appellation at a glance"}
              </h2>
              <p>
                {fr
                  ? "L’essentiel pour comprendre son vignoble et sa production."
                  : "The essentials of its vineyards and production."}
              </p>
            </div>
            <span className="aop-pill">
              {fr ? "Accès libre" : "Free access"}
            </span>
          </div>
          <div
            className={
              breakdown && figures.length ? "aop-figures-grid" : undefined
            }
          >
            {breakdown && (
              <AopWineColorPieChart
                breakdown={breakdown}
                labels={colorShortLabels[locale]}
                title={
                  fr ? `Les couleurs de ${name}` : `The colours of ${name}`
                }
                source={copy.chartSource}
                locale={locale}
              />
            )}
            {figures.length > 0 && (
              <section className="aop-stats">
                <h3>{fr ? "Les chiffres clés" : "Key figures"}</h3>
                <dl>
                  {figures.map(([label, value, unit]) => (
                    <div key={label} className="aop-stat">
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                      <dd>
                        <span>{unit}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                {copy.figuresNote && (
                  <p className="aop-footnote">{copy.figuresNote}</p>
                )}
              </section>
            )}
          </div>
        </section>
      )}

      {locked ? (
        <section className="aop-upsell">
          <div className="aop-shell">
            <span className="aop-pill">
              {fr ? "L’atlas · Premium" : "The atlas · Premium"}
            </span>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2>
                {fr
                  ? "Derrière le vin, tout un terroir."
                  : "The terroir behind the wine."}
              </h2>
              <a className="text-[10px] uppercase" href="#aop-member-cta">
                {fr ? "Aller plus loin" : "Explore further"}
              </a>
            </div>
            <p>
              {copy.previewIntro ||
                (fr
                  ? `Découvrez ce qui façonne ${name}, des sols aux cépages.`
                  : `Discover what shapes ${name}, from soils to grape varieties.`)}
            </p>
            <div className="aop-teasers">
              {labels.map((label, index) => (
                <div key={label} className="aop-teaser">
                  <small className="!mt-0 !pt-0">0{index + 1}</small>
                  <h3>{label}</h3>
                  <p>{teaserCopy[index] || teaser[index][0]}</p>
                  <small>
                    <span>{teaser[index][1]}</span>
                  </small>
                </div>
              ))}
            </div>
            <div id="aop-member-cta" className="aop-upsell-footer">
              <div>
                <p>
                  {fr
                    ? "Cultivez votre connaissance du vin."
                    : "Grow your knowledge of wine."}
                </p>
                <p>
                  {fr
                    ? "Accédez aux dossiers complets de toutes les appellations."
                    : "Access the full dossiers for every appellation."}
                </p>
              </div>
              <div className="aop-cta-actions text-center">
                <AopFichePremiumButton className="aop-button aop-light">
                  {fr ? "Voir l’aperçu membre" : "See the member preview"} →
                </AopFichePremiumButton>
                {!favorite.isLoggedIn && (
                  <div>
                    <Link href={login}>
                      {fr
                        ? "Déjà membre ? Se connecter"
                        : "Already a member? Sign in"}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : sections.length > 0 ? (
        <>
          <section className="aop-dossier">
            <div className="aop-shell">
              <p>
                {member
                  ? fr
                    ? "Votre dossier Premium · Accès intégral"
                    : "Your Premium dossier · Full access"
                  : fr
                    ? "Le dossier · Accès intégral"
                    : "The dossier · Full access"}
              </p>
              <h2>
                {fr
                  ? `Comprendre le terroir de ${name}`
                  : `Understanding the terroir of ${name}`}
              </h2>
              <nav
                aria-label={fr ? "Sections de la fiche" : "Dossier sections"}
              >
                {sections.map((section) => (
                  <a key={section.id} href={`#${section.id}`}>
                    0{SECTION_IDS.indexOf(section.id) + 1}  {section.title}
                  </a>
                ))}
              </nav>
            </div>
          </section>
          {sections.map((section) => {
            const index = SECTION_IDS.indexOf(section.id);
            return (
              <section
                key={section.id}
                id={section.id}
                className="aop-detail-section"
                data-alternate={index % 2 === 1}
              >
                <div className="aop-shell">
                  <div>
                    <p className="aop-footnote">
                      0{index + 1}
                      {appellation.is_premium && " / PREMIUM"}
                    </p>
                    <h2>{section.title}</h2>
                  </div>
                  <div className="min-w-0">
                    {section.heading && <h3>{section.heading}</h3>}
                    {section.text.trim() && <RichText value={section.text} />}
                    {section.links && section.links.length > 0 && (
                      <div className="aop-entry-links">
                        {section.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            className="aop-button aop-quiet"
                          >
                            {link.label} ↗
                          </Link>
                        ))}
                      </div>
                    )}
                    {section.grapes && section.grapes.length > 0 && (
                      <div className="mt-3 space-y-3">
                        {section.grapes.map((group) => (
                          <div key={group.color}>
                            <p className="font-medium uppercase">
                              {wineColorLabels[group.color]}
                            </p>
                            {(
                              [
                                [fr ? "Principaux" : "Main", group.main],
                                [
                                  fr ? "Accessoires" : "Accessory",
                                  group.accessory,
                                ],
                              ] as const
                            ).map(
                              ([label, grapes]) =>
                                grapes.length > 0 && (
                                  <p key={label}>
                                    {label} :{" "}
                                    {grapes.map((grape, idx) => (
                                      <span key={grape.id}>
                                        {idx > 0 && " · "}
                                        <Link
                                          href={`/cepages/${grape.slug}`}
                                          className="underline decoration-[var(--aop-line)] underline-offset-2 hover:decoration-current"
                                        >
                                          {grape.name_fr}
                                        </Link>
                                      </span>
                                    ))}
                                  </p>
                                ),
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </>
      ) : null}

      {!locked && (dgcChildren.length > 0 || member) && (
        <div className="aop-shell space-y-5 py-5">
          {dgcChildren.length > 0 && (
            <AppellationDgcSection
              items={dgcChildren}
              locale={locale}
              labels={dgcLabels}
              highlightedSlug={highlightedDgcSlug}
            />
          )}
          {member && (
            <details className="rounded border border-[var(--aop-line)] p-3">
              <summary className="cursor-pointer text-sm font-medium">
                {noteLabels.title}
              </summary>
              <div className="mt-3">
                <AppellationNoteSection
                  aopId={appellation.id}
                  {...note}
                  userPlan={userPlan}
                  labels={noteLabels}
                />
              </div>
            </details>
          )}
        </div>
      )}
      <footer className="aop-shell aop-footer">
        {copy.footerNote && <p className="aop-footnote">{copy.footerNote}</p>}
        <div className="aop-footer-content">
          <div>
            <Link href="/" className="aop-logo">
              Oenoboost
            </Link>
            <p>
              {fr
                ? "Comprendre le vin, depuis la terre."
                : "Understand wine, from the ground up."}
            </p>
          </div>
          <div>
            <nav aria-label={fr ? "Liens de pied de page" : "Footer links"}>
              <Link href="/vignoble/aop">
                {fr ? "Toutes les appellations" : "All appellations"}
              </Link>
              {member ? (
                <Link href="/profil">
                  {fr ? "Mon abonnement" : "My membership"}
                </Link>
              ) : (
                <Link href="/#home-intro-title">
                  {fr ? "À propos" : "About"}
                </Link>
              )}
              <a href={`mailto:${LEGAL_PUBLISHER.email}`}>Contact</a>
            </nav>
            <div className="mt-2">
              <small>
                © Oenoboost ·{" "}
                <Link href="/mentions-legales">
                  {fr ? "Mentions légales" : "Legal notice"}
                </Link>{" "}
                ·{" "}
                <Link href="/confidentialite">
                  {fr ? "Confidentialité" : "Privacy"}
                </Link>
              </small>
            </div>
          </div>
        </div>
      </footer>
    </article>
  );
}
