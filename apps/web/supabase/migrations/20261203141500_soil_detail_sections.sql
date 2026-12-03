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
