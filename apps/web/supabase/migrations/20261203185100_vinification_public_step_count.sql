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
