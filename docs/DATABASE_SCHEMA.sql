-- OenoBoost — canonical database schema reference (documentation only).
-- Not a bootstrap / migration script. Source of truth for incremental DDL:
--   apps/web/supabase/migrations/
-- Keep this file in sync when the shared Supabase schema changes.
--
-- Policy / pointers (issue #25): docs/DATABASE_SCHEMA.md
--   apps/web/.cursor/rules/DATABASE_SCHEMA.md  → pointer only
--   apps/cms/docs/DATABASE_SCHEMA.md           → pointer only
--
-- Last focused updates:
--   #15 — public.climate_types + climate_wine_region_link + climate_grape_link + get_climate_map_geojson()
--   wine_region_departements — dept envelope for CMS AOP commune search
--   #10 — public.user_aop_notes (private Premium AOP notes)
--   #7 / #20 — grapes radar_* (0–8) + public.grape_emblematic_aop_link
--   #22 / #9 — public.aop.is_dgc_parent + public.aop_dgc_link
--   #5 / #11 / #18 — public.aop_grape_link (main vs accessory per wine_color; same grape OK across colors)
--   #24 — public.aop.recognition_year (year-only)
--   #21 — public.wine_region_history_milestones

-- WARNING: Table order and constraints may not be valid for execution.
-- Legacy uuid `public.appellations` still exists as historical backup; the
-- CMS and public app read/write the int4 `public.aop` entity below.

CREATE TABLE public.aop (
  id integer NOT NULL,
  name text NOT NULL,
  area_m2 double precision,
  slug character varying NOT NULL,
  area_hectares numeric,
  producer_count integer,
  production_volume_hl integer,
  price_range_min_eur numeric,
  price_range_max_eur numeric,
  history_fr text,
  history_en text,
  colors_grapes_fr text,
  colors_grapes_en text,
  soils_description_fr text,
  soils_description_en text,
  is_premium boolean NOT NULL DEFAULT true,
  status character varying NOT NULL DEFAULT 'published'::character varying,
  published_at timestamp without time zone,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  deleted_at timestamp without time zone,
  is_grand_cru boolean NOT NULL DEFAULT false, -- exposed by get_aop_communes_geojson (map Grand Cru markers, issue #6)
  wine_pct_red smallint,
  wine_pct_white smallint,
  wine_pct_sparkling smallint,
  wine_pct_liqueur smallint,
  climate_fr text,
  climate_en text,
  wine_pct_rose smallint,
  -- Year the appellation was recognized as AOP/AOC (e.g. 1936). NULL if unknown.
  -- Year-only on purpose: do not store invented month/day.
  recognition_year smallint,
  fiche_editorial jsonb NOT NULL DEFAULT '{}'::jsonb, -- optional bilingual layout copy, sources and section headings (#45)
  is_dgc_parent boolean NOT NULL DEFAULT false,
  CONSTRAINT aop_pkey PRIMARY KEY (id),
  CONSTRAINT aop_status_check CHECK (
    (status)::text = ANY (
      ARRAY[
        'draft'::character varying,
        'published'::character varying,
        'archived'::character varying
      ]::text[]
    )
  ),
  CONSTRAINT aop_recognition_year_range CHECK (
    recognition_year IS NULL
    OR (recognition_year >= 1800 AND recognition_year <= 2100)
  ),
  CONSTRAINT aop_wine_pct_red_range CHECK (
    wine_pct_red IS NULL OR (wine_pct_red >= 0 AND wine_pct_red <= 100)
  ),
  CONSTRAINT aop_wine_pct_rose_range CHECK (
    wine_pct_rose IS NULL OR (wine_pct_rose >= 0 AND wine_pct_rose <= 100)
  ),
  CONSTRAINT aop_wine_pct_white_range CHECK (
    wine_pct_white IS NULL OR (wine_pct_white >= 0 AND wine_pct_white <= 100)
  ),
  CONSTRAINT aop_wine_pct_sparkling_range CHECK (
    wine_pct_sparkling IS NULL OR (wine_pct_sparkling >= 0 AND wine_pct_sparkling <= 100)
  ),
  CONSTRAINT aop_wine_pct_liqueur_range CHECK (
    wine_pct_liqueur IS NULL OR (wine_pct_liqueur >= 0 AND wine_pct_liqueur <= 100)
  ),
  CONSTRAINT aop_wine_pct_sum_100 CHECK (
    (
      wine_pct_red IS NULL
      AND wine_pct_rose IS NULL
      AND wine_pct_white IS NULL
      AND wine_pct_sparkling IS NULL
      AND wine_pct_liqueur IS NULL
    )
    OR (
      COALESCE(wine_pct_red, 0)
      + COALESCE(wine_pct_rose, 0)
      + COALESCE(wine_pct_white, 0)
      + COALESCE(wine_pct_sparkling, 0)
      + COALESCE(wine_pct_liqueur, 0)
    ) <= 100
  )
);

CREATE UNIQUE INDEX aop_slug_idx ON public.aop (slug);

-- Public read: published rows only. Must stay PERMISSIVE — a lone
-- RESTRICTIVE policy grants no rows. Table SELECT is required as well.
ALTER TABLE public.aop ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS editorial_published_source ON public.aop;
CREATE POLICY editorial_published_source ON public.aop
  AS PERMISSIVE
  FOR SELECT
  TO anon, authenticated
  USING ((status)::text = 'published' AND deleted_at IS NULL);
GRANT SELECT ON public.aop TO anon, authenticated;

-- Same published-read policy already exists on grapes, soil_types,
-- climate_types, dictionary_terms and vinification_types. Those tables also
-- need SELECT for anon and authenticated, or the public pages fail before RLS.
GRANT SELECT ON public.grapes TO anon, authenticated;
GRANT SELECT ON public.soil_types TO anon, authenticated;
GRANT SELECT ON public.climate_types TO anon, authenticated;
GRANT SELECT ON public.dictionary_terms TO anon, authenticated;
GRANT SELECT ON public.vinification_types TO anon, authenticated;

-- public.vinification_steps: the read policy must stay PERMISSIVE.
-- A lone RESTRICTIVE policy returns no rows, so the fiche timeline stays empty.
-- USING editorial_vinification_linkable(vinification_type_id, true)
-- keeps Premium fiches limited to members with editorial Premium access.

-- Issues #18 / #11 / #5: structured AOP ↔ grape links.
-- is_primary = true  → main/classic (free preview + full fiche) for that color link
-- is_primary = false → accessory (full fiche only) for that color link
-- Same grape may appear once per wine_color on the same AOP.
CREATE TABLE public.aop_grape_link (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  aop_id integer NOT NULL,
  grape_id uuid NOT NULL,
  is_primary boolean NOT NULL DEFAULT true,
  -- NULL until an editor classifies it. Same grape once per non-null color.
  wine_color text,
  CONSTRAINT aop_grape_link_pkey PRIMARY KEY (id),
  CONSTRAINT aop_grape_link_aop_id_fkey FOREIGN KEY (aop_id) REFERENCES public.aop(id) ON DELETE CASCADE,
  CONSTRAINT aop_grape_link_grape_id_fkey FOREIGN KEY (grape_id) REFERENCES public.grapes(id) ON DELETE CASCADE,
  CONSTRAINT aop_grape_link_wine_color_check CHECK (
    wine_color IS NULL
    OR wine_color IN ('white', 'red', 'rose', 'sparkling', 'liqueur')
  ),
  CONSTRAINT aop_grape_link_aop_grape_color_key
    UNIQUE NULLS NOT DISTINCT (aop_id, grape_id, wine_color)
);

CREATE INDEX aop_grape_link_grape_idx ON public.aop_grape_link (grape_id);
CREATE INDEX aop_grape_link_aop_primary_idx ON public.aop_grape_link (aop_id, is_primary);

-- Issues #7 / #20: Profil du cépage radar axes on grapes (nullable 0–8).
-- Legacy emblematic_wines_fr / emblematic_wines_en text columns remain.
ALTER TABLE public.grapes
  ADD COLUMN radar_acidity smallint,
  ADD COLUMN radar_body smallint,
  ADD COLUMN radar_aromatic_intensity smallint,
  ADD COLUMN radar_tannins smallint,
  ADD COLUMN radar_alcohol_potential smallint;

ALTER TABLE public.grapes
  ADD CONSTRAINT grapes_radar_acidity_range
    CHECK (radar_acidity IS NULL OR (radar_acidity >= 0 AND radar_acidity <= 8)),
  ADD CONSTRAINT grapes_radar_body_range
    CHECK (radar_body IS NULL OR (radar_body >= 0 AND radar_body <= 8)),
  ADD CONSTRAINT grapes_radar_aromatic_intensity_range
    CHECK (
      radar_aromatic_intensity IS NULL
      OR (radar_aromatic_intensity >= 0 AND radar_aromatic_intensity <= 8)
    ),
  ADD CONSTRAINT grapes_radar_tannins_range
    CHECK (radar_tannins IS NULL OR (radar_tannins >= 0 AND radar_tannins <= 8)),
  ADD CONSTRAINT grapes_radar_alcohol_potential_range
    CHECK (
      radar_alcohol_potential IS NULL
      OR (radar_alcohol_potential >= 0 AND radar_alcohol_potential <= 8)
    );

-- Issues #7 / #20: curated emblematic AOPs on the grape fiche (not aop_grape_link).
CREATE TABLE public.grape_emblematic_aop_link (
  grape_id uuid NOT NULL,
  aop_id integer NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  CONSTRAINT grape_emblematic_aop_link_pkey PRIMARY KEY (grape_id, aop_id),
  CONSTRAINT grape_emblematic_aop_link_grape_fkey
    FOREIGN KEY (grape_id) REFERENCES public.grapes(id) ON DELETE CASCADE,
  CONSTRAINT grape_emblematic_aop_link_aop_fkey
    FOREIGN KEY (aop_id) REFERENCES public.aop(id) ON DELETE CASCADE
);

CREATE INDEX grape_emblematic_aop_link_grape_idx
  ON public.grape_emblematic_aop_link (grape_id, sort_order);
CREATE INDEX grape_emblematic_aop_link_aop_idx
  ON public.grape_emblematic_aop_link (aop_id);

-- Issues #22 / #9: parent AOP ↔ child DGC links (children stay separate map entities).
-- child_aop_id UNIQUE → a child cannot belong to multiple parents.
CREATE TABLE public.aop_dgc_link (
  parent_aop_id integer NOT NULL,
  child_aop_id integer NOT NULL,
  explanation_fr text,
  explanation_en text,
  sort_order integer NOT NULL DEFAULT 0,
  CONSTRAINT aop_dgc_link_pkey PRIMARY KEY (parent_aop_id, child_aop_id),
  CONSTRAINT aop_dgc_link_parent_fkey FOREIGN KEY (parent_aop_id) REFERENCES public.aop(id) ON DELETE CASCADE,
  CONSTRAINT aop_dgc_link_child_fkey FOREIGN KEY (child_aop_id) REFERENCES public.aop(id) ON DELETE CASCADE,
  CONSTRAINT aop_dgc_link_no_self CHECK (parent_aop_id <> child_aop_id),
  CONSTRAINT aop_dgc_link_child_unique UNIQUE (child_aop_id)
);

CREATE INDEX aop_dgc_link_parent_idx ON public.aop_dgc_link (parent_aop_id, sort_order);

-- Issue #10: private Premium user notes on AOP fiches (one per user + AOP).
CREATE TABLE public.user_aop_notes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  aop_id integer NOT NULL,
  body text NOT NULL DEFAULT '',
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  updated_at timestamp without time zone NOT NULL DEFAULT now(),
  CONSTRAINT user_aop_notes_pkey PRIMARY KEY (id),
  CONSTRAINT user_aop_notes_user_aop_unique UNIQUE (user_id, aop_id),
  CONSTRAINT user_aop_notes_user_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  CONSTRAINT user_aop_notes_aop_fkey FOREIGN KEY (aop_id) REFERENCES public.aop(id) ON DELETE CASCADE
);

CREATE INDEX user_aop_notes_user_idx ON public.user_aop_notes (user_id);
CREATE INDEX user_aop_notes_aop_idx ON public.user_aop_notes (aop_id);

-- Issue #21: ordered history milestones for wine regions (CMS-managed timeline).
-- Period labels are free text (not typed dates). Parent: public.wine_regions.
CREATE TABLE public.wine_region_history_milestones (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  region_id uuid NOT NULL,
  milestone_order integer NOT NULL,
  period_label_fr character varying(100) NOT NULL DEFAULT ''::character varying,
  period_label_en character varying(100) NOT NULL DEFAULT ''::character varying,
  title_fr character varying(255) NOT NULL DEFAULT ''::character varying,
  title_en character varying(255) NOT NULL DEFAULT ''::character varying,
  detail_fr text,
  detail_en text,
  icon_url text,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT wine_region_history_milestones_pkey PRIMARY KEY (id),
  CONSTRAINT wine_region_history_milestones_region_id_fkey FOREIGN KEY (region_id) REFERENCES public.wine_regions(id) ON DELETE CASCADE,
  CONSTRAINT wine_region_history_milestones_region_order_unique UNIQUE (region_id, milestone_order)
);

CREATE INDEX idx_wine_region_history_milestones_region
  ON public.wine_region_history_milestones (region_id);

-- Administrative departments (INSEE prefixes) forming the geographic envelope
-- of a wine region. Used by search_communes_full for CMS AOP commune linking.
-- Independent of communes_full_subregion_link (map polygons).
CREATE TABLE public.wine_region_departements (
  region_id uuid NOT NULL,
  dept_code text NOT NULL,
  CONSTRAINT wine_region_departements_pkey PRIMARY KEY (region_id, dept_code),
  CONSTRAINT wine_region_departements_region_id_fkey
    FOREIGN KEY (region_id) REFERENCES public.wine_regions(id) ON DELETE CASCADE,
  CONSTRAINT wine_region_departements_dept_code_check
    CHECK (dept_code ~ '^([0-9]{2,3}|2[AB])$')
);

CREATE INDEX wine_region_departements_dept_code_idx
  ON public.wine_region_departements (dept_code);

-- Issue #15: educational climate fiches (Météo-France 5-climate typology).
-- Map geography reuses wine_regions.geojson via climate_wine_region_link (no invented polygons).
CREATE TABLE public.climate_types (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name_fr text NOT NULL,
  name_en text NOT NULL,
  color_hex text,
  definition_fr text,
  definition_en text,
  characteristics_fr text,
  characteristics_en text,
  temperature_amplitude_fr text,
  temperature_amplitude_en text,
  rainfall_fr text,
  rainfall_en text,
  sunshine_fr text,
  sunshine_en text,
  frost_hail_risk_fr text,
  frost_hail_risk_en text,
  vine_wine_impact_fr text,
  vine_wine_impact_en text,
  carousel_order integer,
  is_premium boolean NOT NULL DEFAULT false,
  status character varying NOT NULL DEFAULT 'published'::character varying,
  published_at timestamp without time zone DEFAULT now(),
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  updated_at timestamp without time zone NOT NULL DEFAULT now(),
  deleted_at timestamp without time zone,
  CONSTRAINT climate_types_pkey PRIMARY KEY (id),
  CONSTRAINT climate_types_slug_key UNIQUE (slug),
  CONSTRAINT climate_types_status_check CHECK (
    (status)::text = ANY (
      ARRAY[
        'draft'::character varying,
        'published'::character varying,
        'archived'::character varying
      ]::text[]
    )
  )
);

CREATE INDEX climate_types_carousel_order_idx
  ON public.climate_types (carousel_order)
  WHERE deleted_at IS NULL;

CREATE TABLE public.climate_wine_region_link (
  climate_id uuid NOT NULL,
  region_id uuid NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  CONSTRAINT climate_wine_region_link_pkey PRIMARY KEY (climate_id, region_id),
  CONSTRAINT climate_wine_region_link_climate_fkey
    FOREIGN KEY (climate_id) REFERENCES public.climate_types(id) ON DELETE CASCADE,
  CONSTRAINT climate_wine_region_link_region_fkey
    FOREIGN KEY (region_id) REFERENCES public.wine_regions(id) ON DELETE CASCADE
);

CREATE INDEX climate_wine_region_link_region_idx
  ON public.climate_wine_region_link (region_id);

CREATE UNIQUE INDEX climate_wine_region_link_primary_region_uidx
  ON public.climate_wine_region_link (region_id)
  WHERE is_primary;

CREATE TABLE public.climate_grape_link (
  climate_id uuid NOT NULL,
  grape_id uuid NOT NULL,
  CONSTRAINT climate_grape_link_pkey PRIMARY KEY (climate_id, grape_id),
  CONSTRAINT climate_grape_link_climate_fkey
    FOREIGN KEY (climate_id) REFERENCES public.climate_types(id) ON DELETE CASCADE,
  CONSTRAINT climate_grape_link_grape_fkey
    FOREIGN KEY (grape_id) REFERENCES public.grapes(id) ON DELETE CASCADE
);

CREATE INDEX climate_grape_link_grape_idx
  ON public.climate_grape_link (grape_id);

-- RPC: FeatureCollection of wine_regions colored by primary climate (+ secondary slugs).
-- Signature: get_climate_map_geojson() → jsonb
-- SECURITY DEFINER (pinned search_path): required after #51 revoked SELECT on climate_types.
-- Uses existing outlines from draft and published regions. Deleted or archived regions
-- and unpublished or deleted climates are excluded.

-- ---------------------------------------------------------------------------
-- Tasting sheets (user tasting records) — issue #34 columns highlighted
-- ---------------------------------------------------------------------------
CREATE TABLE public.tasting_sheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  wine_name text NULL,
  vintage int4 NULL,
  wine_type text NULL CHECK (wine_type IS NULL OR wine_type IN ('white', 'red', 'rose')),
  eye_color text NULL,
  eye_reflets text NULL,
  eye_robe text NULL,
  eye_intensity text NULL,
  eye_tears text NULL,
  eye_notes text NULL,
  nose_first_nose text NULL,
  nose_first_intensity text NULL,
  nose_first_families text[] NULL,
  nose_second_nose text NULL,
  nose_aroma_families text[] NULL,
  nose_intensity text NULL,
  nose_plus text NULL,
  nose_notes text NULL,
  mouth_attack text NULL,
  mouth_mid text NULL,
  mouth_flavours text[] NULL,
  mouth_texture text[] NULL,
  mouth_finish text NULL,
  mouth_acidity numeric NULL,
  mouth_tannins numeric NULL,
  mouth_alcohol numeric NULL,
  mouth_sugar numeric NULL,
  mouth_length_caudalie numeric NULL,
  mouth_notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Issue #44 — public editorial copy for the AOP atlas.
-- key = 'page' or a wine region slug. CMS writes with the service role.
CREATE TABLE public.vignoble_atlas_copy (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  copy jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(copy) = 'object')
);
ALTER TABLE public.vignoble_atlas_copy ENABLE ROW LEVEL SECURITY;
CREATE POLICY vignoble_atlas_copy_read ON public.vignoble_atlas_copy
  FOR SELECT TO anon, authenticated USING (true);
REVOKE ALL ON public.vignoble_atlas_copy FROM anon, authenticated;
GRANT SELECT ON public.vignoble_atlas_copy TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vignoble_atlas_copy TO service_role;
ALTER TABLE public.grapes
  ADD COLUMN IF NOT EXISTS profile_copy_fr jsonb
    CHECK (profile_copy_fr IS NULL OR jsonb_typeof(profile_copy_fr) = 'object'),
  ADD COLUMN IF NOT EXISTS profile_copy_en jsonb
    CHECK (profile_copy_en IS NULL OR jsonb_typeof(profile_copy_en) = 'object');

COMMENT ON COLUMN public.grapes.profile_copy_fr IS
  'French grape profile subtitle, essentials, editorial headings and country notes.';
COMMENT ON COLUMN public.grapes.profile_copy_en IS
  'English grape profile subtitle, essentials, editorial headings and country notes.';

ALTER TABLE public.soil_types
  ADD COLUMN IF NOT EXISTS catalog_summary_fr text,
  ADD COLUMN IF NOT EXISTS catalog_summary_en text;

CREATE TABLE IF NOT EXISTS public.soil_detail_sections (
  soil_type_id uuid PRIMARY KEY REFERENCES public.soil_types(id) ON DELETE CASCADE,
  content jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content) = 'object')
);

ALTER TABLE public.soil_detail_sections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS soil_detail_sections_read ON public.soil_detail_sections;
CREATE POLICY soil_detail_sections_read ON public.soil_detail_sections
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.soil_types AS soil
      WHERE soil.id = soil_detail_sections.soil_type_id
        AND soil.status = 'published'
        AND soil.deleted_at IS NULL
        AND (
          soil.is_premium IS NOT TRUE
          OR EXISTS (
            SELECT 1 FROM public.users AS member
            WHERE member.id = (SELECT auth.uid())
              AND member.deleted_at IS NULL
              AND member.plan = 'premium'
          )
        )
    )
  );

REVOKE ALL ON public.soil_detail_sections FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.soil_detail_sections TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.soil_detail_sections TO service_role;

COMMENT ON TABLE public.soil_detail_sections IS
  'Bilingual soil editorial copy with independently ordered minerals and wine effects. Missing collections use legacy descriptions; an empty array hides the collection.';

-- ---------------------------------------------------------------------------
-- Vinification (issue #49 fiche fields)
-- Live tables also include legacy columns documented via migrations.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.vinification_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name_fr text NOT NULL,
  name_en text,
  illustration_url text,
  carousel_order integer,
  is_premium boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  tagline_fr text,
  tagline_en text,
  blurb_fr text,
  blurb_en text,
  hero_title_fr text,
  hero_title_en text,
  reading_minutes integer,
  level_label_fr text,
  level_label_en text,
  accent_tone text NOT NULL DEFAULT 'neutral',
  is_coming_soon boolean NOT NULL DEFAULT false,
  show_on_hub boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.vinification_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vinification_type_id uuid NOT NULL REFERENCES public.vinification_types(id),
  step_order integer NOT NULL,
  icon_url text,
  title_fr text NOT NULL,
  title_en text,
  summary_fr text,
  summary_en text,
  detail_fr text,
  detail_en text,
  phase_key text,
  phase_label_fr text,
  phase_label_en text,
  timeline_label_fr text CHECK (char_length(timeline_label_fr) <= 100),
  timeline_label_en text CHECK (char_length(timeline_label_en) <= 100),
  timeline_context_fr text CHECK (char_length(timeline_context_fr) <= 240),
  timeline_context_en text CHECK (char_length(timeline_context_en) <= 240),
  takeaway_fr text,
  takeaway_en text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.vinification_types IS
  'Winemaking method cards for the public hub and detail pages.';
COMMENT ON TABLE public.vinification_steps IS
  'Ordered steps for a vinification type, with optional phase tabs and takeaways.';

-- Vinification detail access and public step count
CREATE OR REPLACE FUNCTION public.get_vinification_step_count(target_type uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT count(*)
  FROM public.vinification_steps AS step
  JOIN public.vinification_types AS method ON method.id = step.vinification_type_id
  WHERE method.id = target_type
    AND method.status = 'published'
    AND method.deleted_at IS NULL
    AND method.is_coming_soon IS NOT TRUE;
$$;

REVOKE ALL ON FUNCTION public.get_vinification_step_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_vinification_step_count(uuid) TO anon, authenticated;

ALTER TABLE public.vinification_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vinification_steps_fiche_access ON public.vinification_steps;
CREATE POLICY vinification_steps_fiche_access ON public.vinification_steps
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.vinification_types AS method
      WHERE method.id = vinification_steps.vinification_type_id
        AND method.status = 'published'
        AND method.deleted_at IS NULL
        AND method.is_coming_soon IS NOT TRUE
        AND (
          method.is_premium IS NOT TRUE
          OR EXISTS (
            SELECT 1 FROM public.users AS member
            WHERE member.id = (SELECT auth.uid())
              AND member.deleted_at IS NULL
              AND member.plan = 'premium'
          )
        )
    )
  );

CREATE TABLE IF NOT EXISTS public.climate_profile_copy (
  climate_id uuid PRIMARY KEY REFERENCES public.climate_types(id) ON DELETE CASCADE,
  content jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content) = 'object')
);

ALTER TABLE public.climate_profile_copy ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS climate_profile_copy_read ON public.climate_profile_copy;
CREATE POLICY climate_profile_copy_read ON public.climate_profile_copy
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.climate_types AS climate
      WHERE climate.id = climate_profile_copy.climate_id
        AND climate.status = 'published'
        AND climate.deleted_at IS NULL
        AND (
          climate.is_premium IS NOT TRUE
          OR EXISTS (
            SELECT 1 FROM public.users AS member
            WHERE member.id = (SELECT auth.uid())
              AND member.deleted_at IS NULL
              AND member.plan = 'premium'
          )
        )
    )
  );

REVOKE ALL ON public.climate_profile_copy FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.climate_profile_copy TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.climate_profile_copy TO service_role;

COMMENT ON TABLE public.climate_profile_copy IS
  'Bilingual headings, notes and grape descriptions shown on the climate detail page.';

-- Quiz access policies (issue #53)
CREATE OR REPLACE FUNCTION public.can_access_quiz_level(level_name text, premium_only boolean)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT level_name = 'beginner'
    OR premium_only IS FALSE
    OR EXISTS (
      SELECT 1 FROM public.users AS member
      WHERE member.id = (SELECT auth.uid())
        AND member.deleted_at IS NULL
        AND member.plan = 'premium'
    );
$$;

REVOKE ALL ON FUNCTION public.can_access_quiz_level(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_quiz_level(text, boolean) TO anon, authenticated;

ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS quiz_questions_published_level ON public.quiz_questions;
CREATE POLICY quiz_questions_published_level ON public.quiz_questions
  FOR SELECT TO anon, authenticated USING (
    status = 'published' AND public.can_access_quiz_level(type::text, is_premium)
  );

DROP POLICY IF EXISTS quiz_questions_level_guard ON public.quiz_questions;
CREATE POLICY quiz_questions_level_guard ON public.quiz_questions
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    status = 'published' AND public.can_access_quiz_level(type::text, is_premium)
  );

ALTER TABLE public.quiz_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS quiz_sessions_owner ON public.quiz_sessions;
CREATE POLICY quiz_sessions_owner ON public.quiz_sessions
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS quiz_sessions_owner_guard ON public.quiz_sessions;
CREATE POLICY quiz_sessions_owner_guard ON public.quiz_sessions
  AS RESTRICTIVE FOR ALL TO anon, authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS quiz_sessions_owner_insert ON public.quiz_sessions;
CREATE POLICY quiz_sessions_owner_insert ON public.quiz_sessions
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS quiz_answers_owner ON public.quiz_answers;
CREATE POLICY quiz_answers_owner ON public.quiz_answers
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      WHERE session.id = quiz_answers.session_id AND session.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS quiz_answers_owner_guard ON public.quiz_answers;
CREATE POLICY quiz_answers_owner_guard ON public.quiz_answers
  AS RESTRICTIVE FOR ALL TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      WHERE session.id = quiz_answers.session_id AND session.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS quiz_answers_owner_insert ON public.quiz_answers;
CREATE POLICY quiz_answers_owner_insert ON public.quiz_answers
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      WHERE session.id = quiz_answers.session_id AND session.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS quiz_sessions_level_guard ON public.quiz_sessions;
CREATE POLICY quiz_sessions_level_guard ON public.quiz_sessions
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.quizzes AS quiz
      WHERE quiz.id = quiz_sessions.quiz_id
        AND quiz.type::text = quiz_sessions.quiz_type::text
        AND quiz.status = 'published'
        AND public.can_access_quiz_level(quiz.type::text, quiz.is_premium)
    )
  );

DROP POLICY IF EXISTS quiz_answers_level_guard ON public.quiz_answers;
CREATE POLICY quiz_answers_level_guard ON public.quiz_answers
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      JOIN public.quizzes AS quiz ON quiz.id = session.quiz_id
      JOIN public.quiz_question_links AS link ON link.quiz_id = quiz.id
      JOIN public.quiz_questions AS question ON question.id = link.question_id
      WHERE session.id = quiz_answers.session_id
        AND session.user_id = (SELECT auth.uid())
        AND question.id = quiz_answers.question_id
        AND question.status = 'published'
        AND quiz.status = 'published'
        AND public.can_access_quiz_level(quiz.type::text, quiz.is_premium)
        AND public.can_access_quiz_level(question.type::text, question.is_premium)
    )
  );

-- One completed free tasting per account (issue #52).
CREATE TABLE IF NOT EXISTS public.tasting_quota_usage (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.tasting_quota_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.tasting_quota_usage FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_tasting_creation_status()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM public.tasting_quota_usage WHERE user_id = (SELECT auth.uid())
    ) OR EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND deleted_at IS NULL AND plan = 'premium'
    ) THEN 'available'
    ELSE 'premium_required'
  END;
$$;

REVOKE ALL ON FUNCTION public.get_tasting_creation_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tasting_creation_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.record_tasting_quota_usage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.role() IN ('anon', 'authenticated') AND (SELECT auth.uid()) IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'Invalid tasting owner' USING ERRCODE = '42501';
  END IF;

  -- The primary key also serializes two concurrent submissions for the same account.
  INSERT INTO public.tasting_quota_usage (user_id)
  VALUES (NEW.user_id)
  ON CONFLICT (user_id) DO NOTHING;

  IF NOT FOUND AND NOT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = NEW.user_id AND deleted_at IS NULL AND plan = 'premium'
  ) THEN
    RAISE EXCEPTION 'Free tasting already used' USING ERRCODE = 'P0520';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_tasting_quota_usage() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tasting_sheet_record_quota ON public.tasting_sheets;
CREATE TRIGGER tasting_sheet_record_quota
  AFTER INSERT ON public.tasting_sheets
  FOR EACH ROW EXECUTE FUNCTION public.record_tasting_quota_usage();

ALTER TABLE public.tasting_sheets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tasting_sheets_account_guard ON public.tasting_sheets;
CREATE POLICY tasting_sheets_account_guard ON public.tasting_sheets
  AS RESTRICTIVE FOR ALL TO anon, authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS tasting_sheets_account_read ON public.tasting_sheets;
CREATE POLICY tasting_sheets_account_read ON public.tasting_sheets
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS tasting_sheets_account_create ON public.tasting_sheets;
CREATE POLICY tasting_sheets_account_create ON public.tasting_sheets
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));


-- Editorial access (issue #51).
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
  CASE WHEN fiche.status = 'published' AND (fiche.is_premium IS NOT TRUE OR viewer.premium) THEN fiche.climate_en END AS climate_en,
  CASE WHEN fiche.status = 'published' THEN fiche.fiche_editorial ELSE '{}'::jsonb END AS fiche_editorial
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

-- Apply after the application uses the access-controlled read models.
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

-- 20261203202200_editorial_postgrest_grants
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

-- 20261203202300_editorial_revoke_base_select
-- Base tables are no longer readable by the public app roles.
-- Catalogue and dossiers go through *_editorial views only.
REVOKE SELECT ON public.aop FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.grapes FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.soil_types FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.climate_types FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.vinification_types FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.dictionary_terms FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.aop_dgc_link FROM PUBLIC, anon, authenticated;

-- Restore narrow DGC id lookup used by the map.
GRANT SELECT (parent_aop_id, child_aop_id) ON public.aop_dgc_link TO anon, authenticated;

GRANT SELECT ON public.aop_editorial TO anon, authenticated;
GRANT SELECT ON public.grapes_editorial TO anon, authenticated;
GRANT SELECT ON public.soil_types_editorial TO anon, authenticated;
GRANT SELECT ON public.climate_types_editorial TO anon, authenticated;
GRANT SELECT ON public.vinification_types_editorial TO anon, authenticated;
GRANT SELECT ON public.dictionary_terms_editorial TO anon, authenticated;
GRANT SELECT ON public.aop_dgc_editorial TO anon, authenticated;

-- 20261203202400_editorial_policy_definer_helpers
-- RLS checks must not require invoker SELECT on base fiches (revoked on purpose).
CREATE OR REPLACE FUNCTION public.editorial_aop_linkable(target bigint, require_full boolean DEFAULT false)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.aop AS fiche
    WHERE fiche.id = target
      AND fiche.status = 'published'
      AND fiche.deleted_at IS NULL
      AND (
        require_full IS NOT TRUE
        OR fiche.is_premium IS NOT TRUE
        OR public.has_editorial_premium_access()
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.editorial_grape_linkable(target uuid, require_full boolean DEFAULT false)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.grapes AS fiche
    WHERE fiche.id = target
      AND fiche.status = 'published'
      AND fiche.deleted_at IS NULL
      AND (
        require_full IS NOT TRUE
        OR fiche.is_premium IS NOT TRUE
        OR public.has_editorial_premium_access()
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.editorial_soil_linkable(target uuid, require_full boolean DEFAULT false)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.soil_types AS fiche
    WHERE fiche.id = target
      AND fiche.status = 'published'
      AND fiche.deleted_at IS NULL
      AND (
        require_full IS NOT TRUE
        OR fiche.is_premium IS NOT TRUE
        OR public.has_editorial_premium_access()
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.editorial_climate_linkable(target uuid, require_full boolean DEFAULT false)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.climate_types AS fiche
    WHERE fiche.id = target
      AND fiche.status = 'published'
      AND fiche.deleted_at IS NULL
      AND (
        require_full IS NOT TRUE
        OR fiche.is_premium IS NOT TRUE
        OR public.has_editorial_premium_access()
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.editorial_vinification_linkable(target uuid, require_full boolean DEFAULT false)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.vinification_types AS fiche
    WHERE fiche.id = target
      AND fiche.status = 'published'
      AND fiche.deleted_at IS NULL
      AND fiche.is_coming_soon IS NOT TRUE
      AND (
        require_full IS NOT TRUE
        OR fiche.is_premium IS NOT TRUE
        OR public.has_editorial_premium_access()
      )
  );
$$;

REVOKE ALL ON FUNCTION public.editorial_aop_linkable(bigint, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.editorial_grape_linkable(uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.editorial_soil_linkable(uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.editorial_climate_linkable(uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.editorial_vinification_linkable(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.editorial_aop_linkable(bigint, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.editorial_grape_linkable(uuid, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.editorial_soil_linkable(uuid, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.editorial_climate_linkable(uuid, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.editorial_vinification_linkable(uuid, boolean) TO anon, authenticated;

DROP POLICY IF EXISTS editorial_relationship_read ON public.aop_grape_link;
CREATE POLICY editorial_relationship_read ON public.aop_grape_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    public.editorial_aop_linkable(aop_id, true)
    AND public.editorial_grape_linkable(grape_id, false)
  );

DROP POLICY IF EXISTS editorial_relationship_read ON public.grape_emblematic_aop_link;
CREATE POLICY editorial_relationship_read ON public.grape_emblematic_aop_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    public.editorial_grape_linkable(grape_id, true)
    AND public.editorial_aop_linkable(aop_id, false)
  );

DROP POLICY IF EXISTS editorial_relationship_read ON public.climate_grape_link;
CREATE POLICY editorial_relationship_read ON public.climate_grape_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    public.editorial_climate_linkable(climate_id, true)
    AND public.editorial_grape_linkable(grape_id, false)
  );

DROP POLICY IF EXISTS editorial_relationship_read ON public.aop_soil_link;
CREATE POLICY editorial_relationship_read ON public.aop_soil_link
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    (public.editorial_aop_linkable(aop_id, true) AND public.editorial_soil_linkable(soil_type_id, false))
    OR (public.editorial_soil_linkable(soil_type_id, true) AND public.editorial_aop_linkable(aop_id, false))
  );

DROP POLICY IF EXISTS climate_profile_copy_read ON public.climate_profile_copy;
CREATE POLICY climate_profile_copy_read ON public.climate_profile_copy
  FOR SELECT TO anon, authenticated USING (
    public.editorial_climate_linkable(climate_id, true)
  );

DROP POLICY IF EXISTS soil_detail_sections_read ON public.soil_detail_sections;
CREATE POLICY soil_detail_sections_read ON public.soil_detail_sections
  FOR SELECT TO anon, authenticated USING (
    public.editorial_soil_linkable(soil_type_id, true)
  );

DROP POLICY IF EXISTS vinification_steps_fiche_access ON public.vinification_steps;
CREATE POLICY vinification_steps_fiche_access ON public.vinification_steps
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    public.editorial_vinification_linkable(vinification_type_id, true)
  );


-- ---------------------------------------------------------------------------
-- Issue #41 — Publication greying / catalog RLS
-- Public catalogues list draft+archived names via security_invoker=false views.
-- Base-table SELECT for anon/authenticated is published-only where policies apply.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.aop_catalog_public
WITH (security_invoker = false) AS
SELECT
  id, slug, name, status, area_hectares, deleted_at,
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
  id, slug, name_fr, name_en, type, status, is_premium,
  production_regions_fr, production_regions_en,
  CASE WHEN status = 'published' THEN profile_copy_fr ELSE NULL END AS profile_copy_fr,
  CASE WHEN status = 'published' THEN profile_copy_en ELSE NULL END AS profile_copy_en
FROM public.grapes
WHERE deleted_at IS NULL;

CREATE OR REPLACE VIEW public.dictionary_terms_catalog_public
WITH (security_invoker = false) AS
SELECT
  id, slug, term_fr, term_en, status, is_premium, free_order, is_word_of_day,
  CASE WHEN status = 'published' THEN definition_fr ELSE NULL END AS definition_fr,
  CASE WHEN status = 'published' THEN definition_en ELSE NULL END AS definition_en,
  CASE WHEN status = 'published' THEN examples_fr ELSE NULL END AS examples_fr,
  CASE WHEN status = 'published' THEN examples_en ELSE NULL END AS examples_en,
  CASE WHEN status = 'published' THEN etymology_fr ELSE NULL END AS etymology_fr,
  CASE WHEN status = 'published' THEN etymology_en ELSE NULL END AS etymology_en,
  CASE WHEN status = 'published' THEN related_modules ELSE NULL END AS related_modules,
  published_at, created_at, updated_at, deleted_at
FROM public.dictionary_terms
WHERE deleted_at IS NULL;

CREATE OR REPLACE VIEW public.climate_types_catalog_public
WITH (security_invoker = false) AS
SELECT
  id, slug, name_fr, name_en, color_hex, carousel_order, is_premium, status,
  published_at, created_at, updated_at, deleted_at
FROM public.climate_types
WHERE deleted_at IS NULL;

