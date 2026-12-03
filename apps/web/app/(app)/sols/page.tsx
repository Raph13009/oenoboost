import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getContent } from "@/lib/i18n/get-content";
import { getServerLocale } from "@/lib/i18n/server";
import { getSoilCatalog } from "@/features/sols/queries/soils.queries";

export const metadata = { title: "Sols — OenoBoost" };

export default async function SoilsPage() {
  const [locale, soils] = await Promise.all([getServerLocale(), getSoilCatalog()]);
  const fr = locale === "fr";
  const firstPublished = soils.find((soil) => soil.status === "published");

  return (
    <div className="soil-library">
      <p className="soil-crumb">
        <Link href="/#explorer">{fr ? "Apprendre" : "Learn"}</Link>
        <span aria-hidden="true">/</span>
        {fr ? "Sols" : "Soils"}
      </p>
      <header className="soil-library-heading">
        <h1>{fr ? "Les sols, là où la vigne prend racine" : "Soils, where the vine takes root"}</h1>
        <p>{fr ? "Explorez les grandes familles de sols et leur rôle dans l’expression des terroirs." : "Explore soil families and how they shape the character of terroirs."}</p>
      </header>
      {soils.length ? (
        <ul className="soil-library-grid">
          {soils.map((soil, index) => {
            const published = soil.status === "published";
            const summary = published
              ? getContent(soil, "catalog_summary", locale)
              : null;
            const card = (
              <>
                <p className="cepages-kicker">{String(index + 1).padStart(2, "0")} / {fr ? "Type de sol" : "Soil type"}</p>
                <h2>{getContent(soil, "name", locale)}</h2>
                {summary && <p className="soil-library-summary">{summary}</p>}
                <p className="soil-library-action">
                  {published
                    ? <>{fr ? "Explorer ce sol" : "Explore this soil"} <ArrowRight size={13} aria-hidden="true" /></>
                    : fr ? "À découvrir prochainement" : "Coming soon"}
                </p>
              </>
            );
            return (
              <li className="soil-library-card" data-featured={soil.id === firstPublished?.id} key={soil.id}>
                {published ? <Link href={`/sols/${encodeURIComponent(soil.slug)}`}>{card}</Link> : <div>{card}</div>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="soil-empty">{fr ? "Aucune fiche sol disponible." : "No soil profiles available."}</p>
      )}
    </div>
  );
}
