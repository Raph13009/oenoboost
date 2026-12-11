-- vinification_steps_fiche_access was the only policy on the table and was
-- created AS RESTRICTIVE. A restrictive policy cannot grant rows by itself,
-- so the public app always received zero steps and showed an empty timeline.
-- Recreated as permissive. Access stays limited to published fiches, and full
-- step content on a Premium fiche still requires editorial Premium access.

DROP POLICY IF EXISTS vinification_steps_fiche_access ON public.vinification_steps;

CREATE POLICY vinification_steps_fiche_access ON public.vinification_steps
  AS PERMISSIVE
  FOR SELECT
  TO anon, authenticated
  USING (public.editorial_vinification_linkable(vinification_type_id, true));
