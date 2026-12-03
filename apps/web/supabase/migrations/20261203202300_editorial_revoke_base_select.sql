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
