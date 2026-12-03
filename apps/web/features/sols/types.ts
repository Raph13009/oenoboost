export type { SoilType } from "@/types/database";

export type RelatedAop = {
  id: number;
  slug: string;
  name: string;
  region_slug: string;
  subregion_slug: string;
};

export type RelatedSoil = {
  id: string;
  slug: string;
  name_fr: string;
  is_premium: boolean;
};

export type SoilSectionItem = {
  id: string;
  title_fr: string;
  description_fr: string;
  title_en?: string;
  description_en?: string;
};

export type SoilSectionCopy = Partial<Record<
  "originTitle" | "originNote" | "regionsTitle" | "regionsNote" |
  "mineralsTitle" | "mineralsNote" | "effectsTitle" | "effectsNote" |
  "aopsTitle" | "aopsNote",
  string
>>;

export type SoilDetailSections = {
  minerals?: SoilSectionItem[];
  effects?: SoilSectionItem[];
  fr?: SoilSectionCopy;
  en?: SoilSectionCopy;
};
