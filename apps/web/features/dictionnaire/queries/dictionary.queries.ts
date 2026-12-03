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
  status?: string | null;
};

const COLUMNS =
  "id, slug, term_fr, term_en, definition_fr, definition_en, examples_fr, examples_en, etymology_fr, etymology_en, is_word_of_day, is_premium, can_read_full";

export async function getPublishedDictionaryTerms(): Promise<DictionaryEditorialTerm[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dictionary_terms_editorial")
    .select(COLUMNS)
    .is("deleted_at", null)
    .eq("status", "published")
    .order("term_fr", { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(`Failed to fetch dictionary terms: ${error.message}`);
  }

  return ((data ?? []) as DictionaryEditorialTerm[]).map((term) => ({
    ...term,
    status: "published",
  }));
}

/** Catalogue preview: unpublished terms keep name/slug only (no definitions). */
export async function getDictionaryCatalogTerms(): Promise<DictionaryEditorialTerm[]> {
  const supabase = await createClient();
  const catalogColumns =
    "id, slug, term_fr, term_en, definition_fr, definition_en, examples_fr, examples_en, etymology_fr, etymology_en, is_word_of_day, is_premium, status";

  let result = await supabase
    .from("dictionary_terms_catalog_public")
    .select(catalogColumns)
    .order("term_fr", { ascending: true, nullsFirst: false });

  if (result.error?.code === "42P01") {
    // Fallback before #41 migration: published editorial only.
    return getPublishedDictionaryTerms();
  }

  if (result.error) {
    throw new Error(`Failed to fetch dictionary catalog: ${result.error.message}`);
  }

  return ((result.data ?? []) as Array<DictionaryEditorialTerm & { status: string | null }>).map(
    (term) => {
      const published = term.status === "published";
      return {
        id: term.id,
        slug: term.slug,
        term_fr: term.term_fr,
        term_en: term.term_en,
        status: term.status,
        is_premium: term.is_premium,
        is_word_of_day: published ? term.is_word_of_day : false,
        can_read_full: published ? Boolean(term.can_read_full) : false,
        definition_fr: published ? term.definition_fr : null,
        definition_en: published ? term.definition_en : null,
        examples_fr: published ? term.examples_fr : null,
        examples_en: published ? term.examples_en : null,
        etymology_fr: published ? term.etymology_fr : null,
        etymology_en: published ? term.etymology_en : null,
      };
    },
  );
}
