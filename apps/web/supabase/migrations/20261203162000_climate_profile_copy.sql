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
