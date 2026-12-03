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
