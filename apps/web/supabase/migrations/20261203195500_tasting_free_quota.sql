CREATE TABLE IF NOT EXISTS public.tasting_quota_usage (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.tasting_quota_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.tasting_quota_usage FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_tasting_creation_status()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM public.tasting_quota_usage WHERE user_id = (SELECT auth.uid())
    ) OR EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND deleted_at IS NULL AND plan = 'premium'
    ) THEN 'available'
    ELSE 'premium_required'
  END;
$$;

REVOKE ALL ON FUNCTION public.get_tasting_creation_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tasting_creation_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.record_tasting_quota_usage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.role() IN ('anon', 'authenticated') AND (SELECT auth.uid()) IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'Invalid tasting owner' USING ERRCODE = '42501';
  END IF;

  -- The primary key also serializes two concurrent submissions for the same account.
  INSERT INTO public.tasting_quota_usage (user_id)
  VALUES (NEW.user_id)
  ON CONFLICT (user_id) DO NOTHING;

  IF NOT FOUND AND NOT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = NEW.user_id AND deleted_at IS NULL AND plan = 'premium'
  ) THEN
    RAISE EXCEPTION 'Free tasting already used' USING ERRCODE = 'P0520';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_tasting_quota_usage() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tasting_sheet_record_quota ON public.tasting_sheets;
CREATE TRIGGER tasting_sheet_record_quota
  AFTER INSERT ON public.tasting_sheets
  FOR EACH ROW EXECUTE FUNCTION public.record_tasting_quota_usage();

-- Historically, rows are created only after finalization. Preserve every sheet.
INSERT INTO public.tasting_quota_usage (user_id)
SELECT DISTINCT sheet.user_id
FROM public.tasting_sheets AS sheet
JOIN auth.users AS account ON account.id = sheet.user_id
ON CONFLICT (user_id) DO NOTHING;

ALTER TABLE public.tasting_sheets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tasting_sheets_account_guard ON public.tasting_sheets;
CREATE POLICY tasting_sheets_account_guard ON public.tasting_sheets
  AS RESTRICTIVE FOR ALL TO anon, authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS tasting_sheets_account_read ON public.tasting_sheets;
CREATE POLICY tasting_sheets_account_read ON public.tasting_sheets
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS tasting_sheets_account_create ON public.tasting_sheets;
CREATE POLICY tasting_sheets_account_create ON public.tasting_sheets
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
