-- Install the access-controlled read models before switching application traffic.
CREATE OR REPLACE FUNCTION public.has_editorial_premium_access()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users AS member
    WHERE member.id = (SELECT auth.uid())
      AND member.deleted_at IS NULL
      AND member.plan = 'premium'
  );
$$;

REVOKE ALL ON FUNCTION public.has_editorial_premium_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_editorial_premium_access() TO anon, authenticated;

CREATE OR REPLACE VIEW public.aop_editorial
WITH (security_barrier = true) AS
WITH viewer AS MATERIALIZED (SELECT public.has_editorial_premium_access() AS premium)
SELECT
  fiche.id,
  fiche.slug,
  fiche.name,
  CASE WHEN fiche.status = 'published' THEN fiche.area_hectares END AS area_hectares,
  CASE WHEN fiche.status = 'published' THEN fiche.recognition_year END AS recognition_year,
  CASE WHEN fiche.status = 'published' THEN fiche.production_volume_hl END AS production_volume_hl,
  fiche.is_grand_cru,
  CASE WHEN fiche.status = 'published' THEN fiche.wine_pct_red END AS wine_pct_red,
  CASE WHEN fiche.status = 'published' THEN fiche.wine_pct_rose END AS wine_pct_rose,
  CASE WHEN fiche.status = 'published' THEN fiche.wine_pct_white END AS wine_pct_white,
  CASE WHEN fiche.status = 'published' THEN fiche.wine_pct_sparkling END AS wine_pct_sparkling,
  CASE WHEN fiche.status = 'published' THEN fiche.wine_pct_liqueur END AS wine_pct_liqueur,
  fiche.is_premium,
  fiche.status,
  fiche.published_at,
  fiche.created_at,
  fiche.updated_at,
  fiche.deleted_at,
  (fiche.is_premium IS NOT TRUE OR viewer.premium) AND fiche.status = 'published' AS can_read_full,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.producer_count END AS producer_count,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.price_range_min_eur END AS price_range_min_eur,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.price_range_max_eur END AS price_range_max_eur,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.history_fr END AS history_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.history_en END AS history_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.colors_grapes_fr END AS colors_grapes_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.colors_grapes_en END AS colors_grapes_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.soils_description_fr END AS soils_description_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.soils_description_en END AS soils_description_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.climate_fr END AS climate_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.climate_en END AS climate_en
FROM public.aop AS fiche CROSS JOIN viewer
WHERE fiche.deleted_at IS NULL;

REVOKE ALL ON public.aop_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.aop_editorial TO anon, authenticated;

CREATE OR REPLACE VIEW public.grapes_editorial
WITH (security_barrier = true) AS
WITH viewer AS MATERIALIZED (SELECT public.has_editorial_premium_access() AS premium)
SELECT
  fiche.id,
  fiche.slug,
  fiche.name_fr,
  fiche.name_en,
  fiche.type,
  CASE WHEN fiche.status = 'published' THEN fiche.radar_acidity END AS radar_acidity,
  CASE WHEN fiche.status = 'published' THEN fiche.radar_body END AS radar_body,
  CASE WHEN fiche.status = 'published' THEN fiche.radar_aromatic_intensity END AS radar_aromatic_intensity,
  CASE WHEN fiche.status = 'published' THEN fiche.radar_tannins END AS radar_tannins,
  CASE WHEN fiche.status = 'published' THEN fiche.radar_alcohol_potential END AS radar_alcohol_potential,
  fiche.is_premium,
  fiche.status,
  fiche.published_at,
  fiche.created_at,
  fiche.updated_at,
  fiche.deleted_at,
  (fiche.is_premium IS NOT TRUE OR viewer.premium) AND fiche.status = 'published' AS can_read_full,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.origin_country END AS origin_country,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.origin_region_fr END AS origin_region_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.origin_region_en END AS origin_region_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.origin_latitude END AS origin_latitude,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.origin_longitude END AS origin_longitude,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.history_fr END AS history_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.history_en END AS history_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.crossings_fr END AS crossings_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.crossings_en END AS crossings_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.production_regions_fr END AS production_regions_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.production_regions_en END AS production_regions_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.production_countries END AS production_countries,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.viticultural_traits_fr END AS viticultural_traits_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.viticultural_traits_en END AS viticultural_traits_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.tasting_traits_fr END AS tasting_traits_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.tasting_traits_en END AS tasting_traits_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.emblematic_wines_fr END AS emblematic_wines_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.emblematic_wines_en END AS emblematic_wines_en,
  -- Free preview for premium grapes: radar + L’Essentiel (profile_copy), matching the product matrix.
  CASE WHEN fiche.status = 'published' THEN fiche.profile_copy_fr END AS profile_copy_fr,
  CASE WHEN fiche.status = 'published' THEN fiche.profile_copy_en END AS profile_copy_en
FROM public.grapes AS fiche CROSS JOIN viewer
WHERE fiche.deleted_at IS NULL;

REVOKE ALL ON public.grapes_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.grapes_editorial TO anon, authenticated;

CREATE OR REPLACE VIEW public.soil_types_editorial
WITH (security_barrier = true) AS
WITH viewer AS MATERIALIZED (SELECT public.has_editorial_premium_access() AS premium)
SELECT
  fiche.id,
  fiche.slug,
  fiche.name_fr,
  fiche.name_en,
  fiche.carousel_order,
  fiche.is_premium,
  fiche.status,
  fiche.published_at,
  fiche.created_at,
  fiche.updated_at,
  fiche.deleted_at,
  (fiche.is_premium IS NOT TRUE OR viewer.premium) AND fiche.status = 'published' AS can_read_full,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.geological_origin_fr END AS geological_origin_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.geological_origin_en END AS geological_origin_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.regions_fr END AS regions_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.regions_en END AS regions_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.mineral_composition_fr END AS mineral_composition_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.mineral_composition_en END AS mineral_composition_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.wine_influence_fr END AS wine_influence_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.wine_influence_en END AS wine_influence_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.photo_url END AS photo_url,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.catalog_summary_fr END AS catalog_summary_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.catalog_summary_en END AS catalog_summary_en
FROM public.soil_types AS fiche CROSS JOIN viewer
WHERE fiche.deleted_at IS NULL;

REVOKE ALL ON public.soil_types_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.soil_types_editorial TO anon, authenticated;

CREATE OR REPLACE VIEW public.climate_types_editorial
WITH (security_barrier = true) AS
WITH viewer AS MATERIALIZED (SELECT public.has_editorial_premium_access() AS premium)
SELECT
  fiche.id,
  fiche.slug,
  fiche.name_fr,
  fiche.name_en,
  fiche.carousel_order,
  fiche.color_hex,
  fiche.is_premium,
  fiche.status,
  fiche.published_at,
  fiche.created_at,
  fiche.updated_at,
  fiche.deleted_at,
  (fiche.is_premium IS NOT TRUE OR viewer.premium) AND fiche.status = 'published' AS can_read_full,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.definition_fr END AS definition_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.definition_en END AS definition_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.characteristics_fr END AS characteristics_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.characteristics_en END AS characteristics_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.temperature_amplitude_fr END AS temperature_amplitude_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.temperature_amplitude_en END AS temperature_amplitude_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.rainfall_fr END AS rainfall_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.rainfall_en END AS rainfall_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.sunshine_fr END AS sunshine_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.sunshine_en END AS sunshine_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.frost_hail_risk_fr END AS frost_hail_risk_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.frost_hail_risk_en END AS frost_hail_risk_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.vine_wine_impact_fr END AS vine_wine_impact_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.vine_wine_impact_en END AS vine_wine_impact_en
FROM public.climate_types AS fiche CROSS JOIN viewer
WHERE fiche.deleted_at IS NULL
  AND fiche.status = 'published';

REVOKE ALL ON public.climate_types_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.climate_types_editorial TO anon, authenticated;

CREATE OR REPLACE VIEW public.vinification_types_editorial
WITH (security_barrier = true) AS
WITH viewer AS MATERIALIZED (SELECT public.has_editorial_premium_access() AS premium)
SELECT
  fiche.id,
  fiche.slug,
  fiche.name_fr,
  fiche.name_en,
  fiche.illustration_url,
  fiche.carousel_order,
  fiche.tagline_fr,
  fiche.tagline_en,
  fiche.blurb_fr,
  fiche.blurb_en,
  fiche.accent_tone,
  fiche.is_coming_soon,
  fiche.show_on_hub,
  fiche.is_premium,
  fiche.status,
  fiche.published_at,
  fiche.created_at,
  fiche.updated_at,
  fiche.deleted_at,
  (fiche.is_premium IS NOT TRUE OR viewer.premium) AND fiche.status = 'published' AS can_read_full,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.hero_title_fr END AS hero_title_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.hero_title_en END AS hero_title_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.reading_minutes END AS reading_minutes,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.level_label_fr END AS level_label_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.level_label_en END AS level_label_en
FROM public.vinification_types AS fiche CROSS JOIN viewer
WHERE fiche.deleted_at IS NULL
  AND fiche.status = 'published';

REVOKE ALL ON public.vinification_types_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.vinification_types_editorial TO anon, authenticated;

CREATE OR REPLACE VIEW public.dictionary_terms_editorial
WITH (security_barrier = true) AS
WITH viewer AS MATERIALIZED (SELECT public.has_editorial_premium_access() AS premium)
SELECT
  fiche.id,
  fiche.slug,
  fiche.term_fr,
  fiche.term_en,
  fiche.is_word_of_day,
  fiche.free_order,
  fiche.is_premium,
  fiche.status,
  fiche.published_at,
  fiche.created_at,
  fiche.updated_at,
  fiche.deleted_at,
  (fiche.is_premium IS NOT TRUE OR viewer.premium) AND fiche.status = 'published' AS can_read_full,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.definition_fr END AS definition_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.definition_en END AS definition_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.examples_fr END AS examples_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.examples_en END AS examples_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.etymology_fr END AS etymology_fr,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.etymology_en END AS etymology_en,
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.related_modules END AS related_modules
FROM public.dictionary_terms AS fiche CROSS JOIN viewer
WHERE fiche.deleted_at IS NULL
  AND fiche.status = 'published';

REVOKE ALL ON public.dictionary_terms_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.dictionary_terms_editorial TO anon, authenticated;

-- DGC route links stay public. Editorial explanations belong to the parent dossier.
CREATE OR REPLACE VIEW public.aop_dgc_editorial
WITH (security_barrier = true) AS
SELECT link.parent_aop_id, child.id, child.slug, child.name, child.area_hectares,
       link.explanation_fr, link.explanation_en, link.sort_order
FROM public.aop_dgc_link AS link
JOIN public.aop AS parent ON parent.id = link.parent_aop_id
JOIN public.aop AS child ON child.id = link.child_aop_id
WHERE parent.status = 'published' AND parent.deleted_at IS NULL
  AND child.status = 'published' AND child.deleted_at IS NULL
  AND (parent.is_premium IS NOT TRUE OR (SELECT public.has_editorial_premium_access()));

REVOKE ALL ON public.aop_dgc_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.aop_dgc_editorial TO anon, authenticated;
