-- Issue #41: catalog views list draft/archived names without bodies.
-- Drop the legacy open AOP policy that still OR'd with published-only policies.

CREATE OR REPLACE VIEW public.aop_catalog_public
WITH (security_invoker = false) AS
SELECT
  id,
  slug,
  name,
  status,
  area_hectares,
  deleted_at,
  (
    COALESCE(NULLIF(btrim(history_fr), ''), NULLIF(btrim(history_en), '')) IS NOT NULL
    OR COALESCE(NULLIF(btrim(colors_grapes_fr), ''), NULLIF(btrim(colors_grapes_en), '')) IS NOT NULL
    OR COALESCE(NULLIF(btrim(soils_description_fr), ''), NULLIF(btrim(soils_description_en), '')) IS NOT NULL
    OR COALESCE(NULLIF(btrim(climate_fr), ''), NULLIF(btrim(climate_en), '')) IS NOT NULL
    OR recognition_year IS NOT NULL
    OR producer_count IS NOT NULL
    OR production_volume_hl IS NOT NULL
    OR area_hectares IS NOT NULL
    OR wine_pct_red IS NOT NULL
    OR wine_pct_rose IS NOT NULL
    OR wine_pct_white IS NOT NULL
    OR wine_pct_sparkling IS NOT NULL
    OR wine_pct_liqueur IS NOT NULL
  ) AS has_editorial
FROM public.aop
WHERE deleted_at IS NULL;

CREATE OR REPLACE VIEW public.grapes_catalog_public
WITH (security_invoker = false) AS
SELECT
  id,
  slug,
  name_fr,
  name_en,
  type,
  status,
  is_premium,
  production_regions_fr,
  production_regions_en,
  CASE WHEN status = 'published' THEN profile_copy_fr ELSE NULL END AS profile_copy_fr,
  CASE WHEN status = 'published' THEN profile_copy_en ELSE NULL END AS profile_copy_en
FROM public.grapes
WHERE deleted_at IS NULL;

CREATE OR REPLACE VIEW public.dictionary_terms_catalog_public
WITH (security_invoker = false) AS
SELECT
  id,
  slug,
  term_fr,
  term_en,
  status,
  is_premium,
  free_order,
  is_word_of_day,
  CASE WHEN status = 'published' THEN definition_fr ELSE NULL END AS definition_fr,
  CASE WHEN status = 'published' THEN definition_en ELSE NULL END AS definition_en,
  CASE WHEN status = 'published' THEN examples_fr ELSE NULL END AS examples_fr,
  CASE WHEN status = 'published' THEN examples_en ELSE NULL END AS examples_en,
  CASE WHEN status = 'published' THEN etymology_fr ELSE NULL END AS etymology_fr,
  CASE WHEN status = 'published' THEN etymology_en ELSE NULL END AS etymology_en,
  CASE WHEN status = 'published' THEN related_modules ELSE NULL END AS related_modules,
  published_at,
  created_at,
  updated_at,
  deleted_at
FROM public.dictionary_terms
WHERE deleted_at IS NULL;

CREATE OR REPLACE VIEW public.climate_types_catalog_public
WITH (security_invoker = false) AS
SELECT
  id,
  slug,
  name_fr,
  name_en,
  color_hex,
  carousel_order,
  is_premium,
  status,
  published_at,
  created_at,
  updated_at,
  deleted_at
FROM public.climate_types
WHERE deleted_at IS NULL;

GRANT SELECT ON public.aop_catalog_public TO anon, authenticated;
GRANT SELECT ON public.grapes_catalog_public TO anon, authenticated;
GRANT SELECT ON public.dictionary_terms_catalog_public TO anon, authenticated;
GRANT SELECT ON public.climate_types_catalog_public TO anon, authenticated;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'aop' AND policyname = 'public read aop'
  ) THEN
    DROP POLICY "public read aop" ON public.aop;
  END IF;
END $$;
