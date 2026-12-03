import type { Locale } from "@/lib/i18n/config";
import { getContent } from "@/lib/i18n/get-content";
import type { ClimateType } from "./types";

export const CLIMATE_CATALOG_KEY = "climates-catalog";

// The catalogue map displays indicative pins, in the order specified by its design.
export const CLIMATE_MARKERS = {
  oceanique: [317, 339],
  "oceanique-altere": [341, 210],
  "semi-continental": [455, 213],
  montagne: [514, 281],
  mediterraneen: [503, 375],
} as const;

const markerOrder = Object.keys(CLIMATE_MARKERS);

export function orderClimateCatalog<T extends { slug: string }>(climates: T[]): T[] {
  return [
    ...markerOrder.flatMap((slug) => climates.filter((climate) => climate.slug === slug)),
    ...climates.filter((climate) => !markerOrder.includes(climate.slug)),
  ];
}

const defaultText = {
  fr: {
    breadcrumb: "Apprendre",
    section: "Climats",
    title: "Les climats, à la source du vin",
    intro: "Cinq grands climats pour comprendre les terroirs français et les cépages qui s’y épanouissent.",
    mapKicker: "La France viticole",
    mapTitle: "Choisissez un repère sur la carte",
    ocean: "Océan\nAtlantique",
    mapNote: "Repères de localisation · Limites climatiques non représentées",
    explore: "Explorer ce climat",
    expressionsTitle: "Un climat, plusieurs expressions",
    tempoTitle: "Le climat donne le tempo",
    tempoBody: "Température, pluie et lumière rythment le cycle de la vigne, de son réveil au printemps jusqu’aux vendanges.",
    terroirTitle: "Le terroir fait la nuance",
    terroirBody: "Altitude, exposition, sol et millésime modulent ces grands repères : une même région peut abriter plusieurs influences.",
  },
  en: {
    breadcrumb: "Learn",
    section: "Climates",
    title: "Climate, at the source of wine",
    intro: "Five major climates help explain French terroirs and the grape varieties that thrive there.",
    mapKicker: "Wine regions of France",
    mapTitle: "Choose a marker on the map",
    ocean: "Atlantic\nOcean",
    mapNote: "Indicative locations · Climate boundaries are not shown",
    explore: "Explore this climate",
    expressionsTitle: "One climate, many expressions",
    tempoTitle: "Climate sets the pace",
    tempoBody: "Temperature, rain and light shape the vine’s cycle, from the first growth in spring to harvest.",
    terroirTitle: "Terroir adds nuance",
    terroirBody: "Altitude, exposure, soil and vintage shape these broad patterns. One region can experience several influences.",
  },
};

const defaultCards: Record<Locale, Record<string, [string, string]>> = {
  fr: {
    oceanique: ["Climat océanique", "La douceur de l’Atlantique"],
    "oceanique-altere": ["Climat océanique dégradé", "Une transition vers les terres"],
    "semi-continental": ["Climat semi-continental", "Des saisons bien contrastées"],
    montagne: ["Climat montagnard", "La fraîcheur des reliefs"],
    mediterraneen: ["Climat méditerranéen", "Le soleil et la sécheresse estivale"],
  },
  en: {
    oceanique: ["Oceanic climate", "The mild influence of the Atlantic"],
    "oceanique-altere": ["Modified oceanic climate", "A transition towards inland areas"],
    "semi-continental": ["Semi-continental climate", "Strong seasonal contrasts"],
    montagne: ["Mountain climate", "The coolness of higher elevations"],
    mediterraneen: ["Mediterranean climate", "Sunshine and dry summers"],
  },
};

export function getClimateCatalog(
  climates: ClimateType[],
  locale: Locale,
  copy: Partial<Record<Locale, Record<string, string>>>,
) {
  const fallbacks = defaultText[locale];
  const localized = copy[locale] ?? {};
  const labels = Object.fromEntries(
    Object.entries(fallbacks).map(([field, value]) => [field, localized[field]?.trim() || value]),
  ) as typeof fallbacks;

  return {
    labels,
    entries: orderClimateCatalog(climates).map((climate, index) => {
      const { slug } = climate;
      const defaults = defaultCards[locale][slug];
      return {
        slug,
        number: String(index + 1).padStart(2, "0"),
        title: localized[`title:${slug}`]?.trim() || defaults?.[0] || getContent(climate, "name", locale),
        subtitle: localized[`subtitle:${slug}`]?.trim() || defaults?.[1] || null,
        marker: CLIMATE_MARKERS[slug as keyof typeof CLIMATE_MARKERS],
      };
    }),
  };
}
