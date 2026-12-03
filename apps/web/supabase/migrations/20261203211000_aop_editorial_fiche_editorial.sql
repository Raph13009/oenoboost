-- Expose #45 fiche_editorial through aop_editorial after base aop SELECT was revoked (#51).
-- Published rows always see the JSON (public teasers + layout keys); dossier prose stays
-- gated via the existing nulled history/soils/climate columns. App code still filters
-- member-only JSON keys client-side for UX.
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
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.climate_en END AS climate_en,
  CASE WHEN fiche.status = 'published' THEN fiche.fiche_editorial ELSE '{}'::jsonb END AS fiche_editorial
FROM public.aop AS fiche CROSS JOIN viewer
WHERE fiche.deleted_at IS NULL;

REVOKE ALL ON public.aop_editorial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.aop_editorial TO anon, authenticated;
