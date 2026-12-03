-- PostgREST needs table-level SELECT. Keep sensitive bodies revoked at column level
-- so base-table reads cannot bypass *_editorial views.

GRANT SELECT ON public.aop TO anon, authenticated;
REVOKE SELECT (
  producer_count,
  price_range_min_eur,
  price_range_max_eur,
  history_fr,
  history_en,
  colors_grapes_fr,
  colors_grapes_en,
  soils_description_fr,
  soils_description_en,
  climate_fr,
  climate_en
) ON public.aop FROM anon, authenticated;

GRANT SELECT ON public.grapes TO anon, authenticated;
REVOKE SELECT (
  origin_country,
  origin_region_fr,
  origin_region_en,
  origin_latitude,
  origin_longitude,
  history_fr,
  history_en,
  crossings_fr,
  crossings_en,
  production_regions_fr,
  production_regions_en,
  production_countries,
  viticultural_traits_fr,
  viticultural_traits_en,
  tasting_traits_fr,
  tasting_traits_en,
  emblematic_wines_fr,
  emblematic_wines_en,
  profile_copy_fr,
  profile_copy_en
) ON public.grapes FROM anon, authenticated;

GRANT SELECT ON public.soil_types TO anon, authenticated;
REVOKE SELECT (
  geological_origin_fr,
  geological_origin_en,
  regions_fr,
  regions_en,
  mineral_composition_fr,
  mineral_composition_en,
  wine_influence_fr,
  wine_influence_en,
  photo_url,
  catalog_summary_fr,
  catalog_summary_en
) ON public.soil_types FROM anon, authenticated;

GRANT SELECT ON public.climate_types TO anon, authenticated;
REVOKE SELECT (
  definition_fr,
  definition_en,
  characteristics_fr,
  characteristics_en,
  temperature_amplitude_fr,
  temperature_amplitude_en,
  rainfall_fr,
  rainfall_en,
  sunshine_fr,
  sunshine_en,
  frost_hail_risk_fr,
  frost_hail_risk_en,
  vine_wine_impact_fr,
  vine_wine_impact_en
) ON public.climate_types FROM anon, authenticated;

GRANT SELECT ON public.vinification_types TO anon, authenticated;
REVOKE SELECT (
  hero_title_fr,
  hero_title_en,
  reading_minutes,
  level_label_fr,
  level_label_en
) ON public.vinification_types FROM anon, authenticated;

GRANT SELECT ON public.dictionary_terms TO anon, authenticated;
REVOKE SELECT (
  definition_fr,
  definition_en,
  examples_fr,
  examples_en,
  etymology_fr,
  etymology_en,
  related_modules
) ON public.dictionary_terms FROM anon, authenticated;

GRANT SELECT ON public.aop_dgc_link TO anon, authenticated;
REVOKE SELECT (explanation_fr, explanation_en, sort_order)
  ON public.aop_dgc_link FROM anon, authenticated;
