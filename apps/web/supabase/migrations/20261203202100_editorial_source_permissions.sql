-- Apply after the application uses the access-controlled read models.
-- Column grants expose only free catalogue metadata on base tables.
-- Full editorial bodies stay on *_editorial views.
-- Policies are PERMISSIVE on tables that had no prior SELECT policy:
-- RLS with only RESTRICTIVE policies would deny every row.

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.aop FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, slug, name, area_hectares, recognition_year, production_volume_hl, is_grand_cru, wine_pct_red, wine_pct_rose, wine_pct_white, wine_pct_sparkling, wine_pct_liqueur, is_premium, status, published_at, created_at, updated_at, deleted_at)
  ON public.aop TO anon, authenticated;

ALTER TABLE public.aop ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_published_source ON public.aop;
CREATE POLICY editorial_published_source ON public.aop
  AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.grapes FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, slug, name_fr, name_en, type, radar_acidity, radar_body, radar_aromatic_intensity, radar_tannins, radar_alcohol_potential, is_premium, status, published_at, created_at, updated_at, deleted_at)
  ON public.grapes TO anon, authenticated;

ALTER TABLE public.grapes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_published_source ON public.grapes;
CREATE POLICY editorial_published_source ON public.grapes
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.soil_types FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, slug, name_fr, name_en, carousel_order, is_premium, status, published_at, created_at, updated_at, deleted_at)
  ON public.soil_types TO anon, authenticated;

ALTER TABLE public.soil_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_published_source ON public.soil_types;
CREATE POLICY editorial_published_source ON public.soil_types
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.climate_types FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, slug, name_fr, name_en, carousel_order, color_hex, is_premium, status, published_at, created_at, updated_at, deleted_at)
  ON public.climate_types TO anon, authenticated;

ALTER TABLE public.climate_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_published_source ON public.climate_types;
CREATE POLICY editorial_published_source ON public.climate_types
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.vinification_types FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, slug, name_fr, name_en, illustration_url, carousel_order, tagline_fr, tagline_en, blurb_fr, blurb_en, accent_tone, is_coming_soon, show_on_hub, is_premium, status, published_at, created_at, updated_at, deleted_at)
  ON public.vinification_types TO anon, authenticated;

ALTER TABLE public.vinification_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_published_source ON public.vinification_types;
CREATE POLICY editorial_published_source ON public.vinification_types
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.dictionary_terms FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, slug, term_fr, term_en, is_word_of_day, free_order, is_premium, status, published_at, created_at, updated_at, deleted_at)
  ON public.dictionary_terms TO anon, authenticated;

ALTER TABLE public.dictionary_terms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_published_source ON public.dictionary_terms;
CREATE POLICY editorial_published_source ON public.dictionary_terms
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.aop_dgc_link FROM PUBLIC, anon, authenticated;
GRANT SELECT (parent_aop_id, child_aop_id)
  ON public.aop_dgc_link TO anon, authenticated;

ALTER TABLE public.aop_grape_link ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_relationship_read ON public.aop_grape_link;
CREATE POLICY editorial_relationship_read ON public.aop_grape_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.aop AS fiche
      WHERE fiche.id = aop_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
        AND (fiche.is_premium IS NOT TRUE OR (SELECT public.has_editorial_premium_access()))
    ) AND EXISTS (
      SELECT 1 FROM public.grapes AS fiche
      WHERE fiche.id = grape_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
    )
  );

ALTER TABLE public.grape_emblematic_aop_link ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_relationship_read ON public.grape_emblematic_aop_link;
CREATE POLICY editorial_relationship_read ON public.grape_emblematic_aop_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.grapes AS fiche
      WHERE fiche.id = grape_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
        AND (fiche.is_premium IS NOT TRUE OR (SELECT public.has_editorial_premium_access()))
    ) AND EXISTS (
      SELECT 1 FROM public.aop AS fiche
      WHERE fiche.id = aop_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
    )
  );

ALTER TABLE public.climate_grape_link ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_relationship_read ON public.climate_grape_link;
CREATE POLICY editorial_relationship_read ON public.climate_grape_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.climate_types AS fiche
      WHERE fiche.id = climate_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
        AND (fiche.is_premium IS NOT TRUE OR (SELECT public.has_editorial_premium_access()))
    ) AND EXISTS (
      SELECT 1 FROM public.grapes AS fiche
      WHERE fiche.id = grape_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
    )
  );

ALTER TABLE public.aop_soil_link ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_relationship_read ON public.aop_soil_link;
CREATE POLICY editorial_relationship_read ON public.aop_soil_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    (EXISTS (
      SELECT 1 FROM public.aop AS fiche
      WHERE fiche.id = aop_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
        AND (fiche.is_premium IS NOT TRUE OR (SELECT public.has_editorial_premium_access()))
    ) AND EXISTS (
      SELECT 1 FROM public.soil_types AS fiche
      WHERE fiche.id = soil_type_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
    )) OR (EXISTS (
      SELECT 1 FROM public.soil_types AS fiche
      WHERE fiche.id = soil_type_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
        AND (fiche.is_premium IS NOT TRUE OR (SELECT public.has_editorial_premium_access()))
    ) AND EXISTS (
      SELECT 1 FROM public.aop AS fiche
      WHERE fiche.id = aop_id
        AND fiche.status = 'published' AND fiche.deleted_at IS NULL
    ))
  );

DROP POLICY IF EXISTS editorial_relationship_available ON public.aop_grape_link;
CREATE POLICY editorial_relationship_available ON public.aop_grape_link
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS editorial_relationship_available ON public.grape_emblematic_aop_link;
CREATE POLICY editorial_relationship_available ON public.grape_emblematic_aop_link
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS editorial_relationship_available ON public.climate_grape_link;
CREATE POLICY editorial_relationship_available ON public.climate_grape_link
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS editorial_relationship_available ON public.aop_soil_link;
CREATE POLICY editorial_relationship_available ON public.aop_soil_link
  FOR SELECT TO anon, authenticated USING (true);
