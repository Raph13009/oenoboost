export const GRAPE_PROFILE_FIELDS = {
  subtitle: { label: "Sous-titre", maxLength: 160 },
  title: { label: "Titre de L’Essentiel", maxLength: 120 },
  summary: { label: "Profil aromatique", maxLength: 700 },
  aromas: { label: "Mots-clés aromatiques pour le catalogue", maxLength: 160 },
  originHeading: { label: "Titre — Origine", maxLength: 120 },
  crossingsHeading: { label: "Titre — Croisements", maxLength: 120 },
  regionsHeading: { label: "Titre — Régions de production", maxLength: 120 },
  vineyardHeading: { label: "Titre — À la vigne", maxLength: 120 },
  tastingHeading: { label: "Titre — Dans le verre", maxLength: 120 },
} as const;

export const COUNTRY_PROFILE_FIELDS = {
  regions: { label: "Régions", maxLength: 160 },
  description: { label: "Texte du pays", maxLength: 1500 },
  takeaway: { label: "À retenir", maxLength: 200 },
} as const;

export type GrapeProfileField = keyof typeof GRAPE_PROFILE_FIELDS;
type CountryProfileField = keyof typeof COUNTRY_PROFILE_FIELDS;
type CountryProfile = Partial<Record<CountryProfileField, string>>;
export type GrapeProfileCopy = Partial<Record<GrapeProfileField, string>> & {
  countries?: Record<string, CountryProfile>;
};

export const grapeProfileFields = Object.keys(GRAPE_PROFILE_FIELDS) as GrapeProfileField[];
export const countryProfileFields = Object.keys(COUNTRY_PROFILE_FIELDS) as CountryProfileField[];

export function validateGrapeProfileCopy(
  copy: GrapeProfileCopy | null | undefined,
  allowedCountries: string[],
): { error: string } | { copy: GrapeProfileCopy | null | undefined } {
  if (copy == null) return { copy };
  if (typeof copy !== "object" || Array.isArray(copy)) {
    return { error: "Le profil aromatique doit être un objet." };
  }
  const clean: GrapeProfileCopy = {};
  if (copy.countries) {
    const countries: [string, CountryProfile][] = [];
    for (const country of allowedCountries) {
      const input = copy.countries[country];
      if (!input) continue;
      const note: CountryProfile = {};
      for (const field of countryProfileFields) {
        const value = input[field];
        if (value == null) continue;
        const { label, maxLength } = COUNTRY_PROFILE_FIELDS[field];
        if (typeof value !== "string" || value.trim().length > maxLength) {
          return { error: `${country} — ${label} : ${maxLength} caractères maximum.` };
        }
        const text = value.trim();
        if (text) note[field] = text;
      }
      if (Object.keys(note).length) countries.push([country, note]);
    }
    if (countries.length) clean.countries = Object.fromEntries(countries);
  }

  for (const field of grapeProfileFields) {
    const value = copy[field];
    if (value == null) continue;
    const { label, maxLength } = GRAPE_PROFILE_FIELDS[field];
    if (typeof value !== "string" || value.trim().length > maxLength) {
      return { error: `${label} : ${maxLength} caractères maximum.` };
    }
    const text = value.trim();
    if (text) clean[field] = text;
  }
  return { copy: Object.keys(clean).length ? clean : null };
}
