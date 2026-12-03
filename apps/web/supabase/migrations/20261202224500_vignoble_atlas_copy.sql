CREATE TABLE IF NOT EXISTS public.vignoble_atlas_copy (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  copy jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(copy) = 'object')
);

ALTER TABLE public.vignoble_atlas_copy ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS vignoble_atlas_copy_read ON public.vignoble_atlas_copy;
CREATE POLICY vignoble_atlas_copy_read ON public.vignoble_atlas_copy
  FOR SELECT TO anon, authenticated USING (true);
REVOKE ALL ON public.vignoble_atlas_copy FROM anon, authenticated;
GRANT SELECT ON public.vignoble_atlas_copy TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vignoble_atlas_copy TO service_role;

COMMENT ON TABLE public.vignoble_atlas_copy IS
  'Bilingual public copy for the vineyard atlas. The page key configures the entry points; a wine region slug configures its panel.';
