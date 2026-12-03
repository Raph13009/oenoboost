import { createClient } from "@/lib/supabase/server";

export type DictionaryEditorialTerm = {
  id: string;
  slug: string;
  term_fr: string;
  term_en: string;
  definition_fr: string | null;
  definition_en: string | null;
  examples_fr: string | null;
  examples_en: string | null;
  etymology_fr: string | null;
  etymology_en: string | null;
  is_word_of_day: boolean;
  is_premium: boolean;
  can_read_full: boolean;
};

const COLUMNS =
  "id, slug, term_fr, term_en, definition_fr, definition_en, examples_fr, examples_en, etymology_fr, etymology_en, is_word_of_day, is_premium, can_read_full";

export async function getPublishedDictionaryTerms(): Promise<DictionaryEditorialTerm[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dictionary_terms_editorial")
    .select(COLUMNS)
    .is("deleted_at", null)
    .order("term_fr", { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(`Failed to fetch dictionary terms: ${error.message}`);
  }

  return (data ?? []) as DictionaryEditorialTerm[];
}
