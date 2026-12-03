import { EncyclopediaShell } from "@/components/shared/encyclopedia-shell";
import { CLIMATE_CATALOG_KEY, getClimateCatalog } from "@/features/climat/catalog";
import { ClimateMap } from "@/features/climat/components/climate-map";
import { getClimateCatalogItems, getClimateMapGeojson } from "@/features/climat/queries/climat.queries";
import { getAtlasCopy } from "@/features/vignoble/queries/atlas-copy.queries";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";
import "@/features/climat/components/climate-catalog.css";

export const metadata = {
  title: "Climat — OenoBoost",
};

export default async function ClimatPage() {
  const locale = await getServerLocale();
  const [climates, copy, geojson] = await Promise.all([
    getClimateCatalogItems(),
    getAtlasCopy(CLIMATE_CATALOG_KEY),
    getClimateMapGeojson(),
  ]);
  const { labels, entries } = getClimateCatalog(climates, locale, copy);
  const dict = await getDictionary(locale);

  return (
    <EncyclopediaShell section="climat" protectContent={false}>
      <div className="climate-catalog">
        <header className="climate-catalog-heading">
          <p>{labels.breadcrumb} / {labels.section}</p>
          <h1>{labels.title}</h1>
          <p>{labels.intro}</p>
        </header>
        {entries.length ? (
          <ClimateMap
            entries={entries}
            labels={labels}
            geojson={geojson}
            locale={locale}
            secondaryLabel={dict.climat.secondaryClimates}
          />
        ) : (
          <p className="climate-catalog-empty">{dict.common.empty}</p>
        )}
        <section className="climate-context">
          <h2>{labels.expressionsTitle}</h2>
          <div className="climate-context-grid">
            <section>
              <h3>{labels.tempoTitle}</h3>
              <p>{labels.tempoBody}</p>
            </section>
            <section>
              <h3>{labels.terroirTitle}</h3>
              <p>{labels.terroirBody}</p>
            </section>
          </div>
        </section>
      </div>
    </EncyclopediaShell>
  );
}
