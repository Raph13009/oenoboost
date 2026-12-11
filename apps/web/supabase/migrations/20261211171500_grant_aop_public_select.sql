-- The vineyard atlas reads public.aop with the anon key.
-- editorial_published_source was created AS RESTRICTIVE and was the only
-- policy on the table. A restrictive policy cannot grant rows by itself, so
-- anon and authenticated saw nothing. It is recreated as permissive, still
-- limited to published, non-deleted rows.
-- The table privilege was also missing, which made PostgREST return
-- "permission denied for table aop" and closed the Aperçu, Histoire and AOP tabs.

DROP POLICY IF EXISTS editorial_published_source ON public.aop;

CREATE POLICY editorial_published_source ON public.aop
  AS PERMISSIVE
  FOR SELECT
  TO anon, authenticated
  USING (
    (status)::text = 'published'
    AND deleted_at IS NULL
  );

GRANT SELECT ON TABLE public.aop TO anon, authenticated;
