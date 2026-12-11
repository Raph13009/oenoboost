-- Home, cépages, sols, climats, dictionnaire and vinification read these
-- tables with the anon key. editorial_published_source is already PERMISSIVE
-- and limited to published, non-deleted rows, but anon and authenticated had
-- no table SELECT. PostgREST then returns permission denied before RLS runs,
-- which crashes the homepage count and the section pages.

GRANT SELECT ON TABLE public.grapes TO anon, authenticated;
GRANT SELECT ON TABLE public.soil_types TO anon, authenticated;
GRANT SELECT ON TABLE public.climate_types TO anon, authenticated;
GRANT SELECT ON TABLE public.dictionary_terms TO anon, authenticated;
GRANT SELECT ON TABLE public.vinification_types TO anon, authenticated;
