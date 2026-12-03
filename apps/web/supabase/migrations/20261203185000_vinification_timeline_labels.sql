ALTER TABLE public.vinification_steps
  ADD COLUMN IF NOT EXISTS timeline_label_fr text CHECK (char_length(timeline_label_fr) <= 100),
  ADD COLUMN IF NOT EXISTS timeline_label_en text CHECK (char_length(timeline_label_en) <= 100),
  ADD COLUMN IF NOT EXISTS timeline_context_fr text CHECK (char_length(timeline_context_fr) <= 240),
  ADD COLUMN IF NOT EXISTS timeline_context_en text CHECK (char_length(timeline_context_en) <= 240);
