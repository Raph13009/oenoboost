ALTER TABLE public.grapes
  ADD COLUMN IF NOT EXISTS profile_copy_fr jsonb
    CHECK (profile_copy_fr IS NULL OR jsonb_typeof(profile_copy_fr) = 'object'),
  ADD COLUMN IF NOT EXISTS profile_copy_en jsonb
    CHECK (profile_copy_en IS NULL OR jsonb_typeof(profile_copy_en) = 'object');

COMMENT ON COLUMN public.grapes.profile_copy_fr IS
  'French grape profile subtitle, essentials, editorial headings and country notes.';
COMMENT ON COLUMN public.grapes.profile_copy_en IS
  'English grape profile subtitle, essentials, editorial headings and country notes.';
