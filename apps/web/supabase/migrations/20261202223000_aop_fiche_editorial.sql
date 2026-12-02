ALTER TABLE public.aop
  ADD COLUMN IF NOT EXISTS fiche_editorial jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.aop.fiche_editorial IS
  'Optional bilingual presentation text keyed by fr/en: department, coordinates, intro, memberTagline, ribbon, recognitionDate, chartSource, figuresNote, footerNote public previews and section headings. Existing AOP content remains in its original fields.';
