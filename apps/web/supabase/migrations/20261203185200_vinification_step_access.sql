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
