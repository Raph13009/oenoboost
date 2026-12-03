export const PAGE_FIELDS = {
  mapTitle: "Titre de la carte",
  selectedMapTitle: "Titre de la carte après sélection",
  kicker: "Sur-titre de l’introduction",
  title: "Titre de l’introduction",
  description: "Introduction",
  notice: "Note de disponibilité",
  chooseTitle: "Titre du choix de région",
  chooseHint: "Aide au choix de région",
  featureTitle: "Titre de la région à découvrir",
  featureBody: "Description de l’encadré découverte",
  featureLabel: "Lien de l’encadré découverte",
  catalogEyebrow: "Sur-titre de la liste AOP",
  catalogTitle: "Titre de la liste AOP",
  catalogSubtitle: "Description de la liste AOP",
  catalogMapLabel: "Lien de la liste AOP vers la carte",
};

export const REGION_FIELDS = {
  area: "Zone géographique",
  tagline: "Accroche",
  description: "Texte de l’aperçu",
  historyStat: "Nombre d’années d’histoire (si documenté)",
  historyTitle: "Titre de la chronologie",
  historyIntro: "Introduction de la chronologie",
  appellationsTitle: "Titre de la liste des AOP de la région",
  appellationsIntro: "Introduction de la liste des AOP",
  appellationsNote: "Note sous la liste des AOP",
  featuredAppellation: "Slug de l’AOP à découvrir",
  featureBody: "Légende de l’AOP à découvrir",
};

export type AtlasCopy = Partial<Record<"fr" | "en", Record<string, string>>> & {
  featuredRegion?: string;
};

export const CLIMATE_CATALOG_KEY = "climates-catalog";

export function getClimateCatalogFields(climates: Array<{ slug: string; name_fr: string }>) {
  return {
    breadcrumb: "Début du fil d’Ariane",
    section: "Nom de la rubrique",
    title: "Titre de la page",
    intro: "Introduction",
    mapKicker: "Sur-titre de la carte",
    mapTitle: "Titre de la carte",
    ocean: "Libellé de l’océan",
    mapNote: "Note sous la carte",
    explore: "Libellé du lien vers une fiche",
    expressionsTitle: "Titre des encadrés",
    tempoTitle: "Titre du premier encadré",
    tempoBody: "Texte du premier encadré",
    terroirTitle: "Titre du second encadré",
    terroirBody: "Texte du second encadré",
    ...Object.fromEntries(climates.flatMap(({ slug, name_fr }) => [
      [`title:${slug}`, `Titre de carte · ${name_fr}`],
      [`subtitle:${slug}`, `Accroche · ${name_fr}`],
    ])),
  };
}
