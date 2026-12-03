CREATE OR REPLACE FUNCTION public.can_access_quiz_level(level_name text, premium_only boolean)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT level_name = 'beginner'
    OR premium_only IS FALSE
    OR EXISTS (
      SELECT 1 FROM public.users AS member
      WHERE member.id = (SELECT auth.uid())
        AND member.deleted_at IS NULL
        AND member.plan = 'premium'
    );
$$;

REVOKE ALL ON FUNCTION public.can_access_quiz_level(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_quiz_level(text, boolean) TO anon, authenticated;

ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS quiz_questions_published_level ON public.quiz_questions;
CREATE POLICY quiz_questions_published_level ON public.quiz_questions
  FOR SELECT TO anon, authenticated USING (
    status = 'published' AND public.can_access_quiz_level(type::text, is_premium)
  );

DROP POLICY IF EXISTS quiz_questions_level_guard ON public.quiz_questions;
CREATE POLICY quiz_questions_level_guard ON public.quiz_questions
  AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (
    status = 'published' AND public.can_access_quiz_level(type::text, is_premium)
  );

ALTER TABLE public.quiz_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS quiz_sessions_owner ON public.quiz_sessions;
CREATE POLICY quiz_sessions_owner ON public.quiz_sessions
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS quiz_sessions_owner_guard ON public.quiz_sessions;
CREATE POLICY quiz_sessions_owner_guard ON public.quiz_sessions
  AS RESTRICTIVE FOR ALL TO anon, authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS quiz_sessions_owner_insert ON public.quiz_sessions;
CREATE POLICY quiz_sessions_owner_insert ON public.quiz_sessions
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS quiz_answers_owner ON public.quiz_answers;
CREATE POLICY quiz_answers_owner ON public.quiz_answers
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      WHERE session.id = quiz_answers.session_id AND session.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS quiz_answers_owner_guard ON public.quiz_answers;
CREATE POLICY quiz_answers_owner_guard ON public.quiz_answers
  AS RESTRICTIVE FOR ALL TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      WHERE session.id = quiz_answers.session_id AND session.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS quiz_answers_owner_insert ON public.quiz_answers;
CREATE POLICY quiz_answers_owner_insert ON public.quiz_answers
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      WHERE session.id = quiz_answers.session_id AND session.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS quiz_sessions_level_guard ON public.quiz_sessions;
CREATE POLICY quiz_sessions_level_guard ON public.quiz_sessions
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.quizzes AS quiz
      WHERE quiz.id = quiz_sessions.quiz_id
        AND quiz.type::text = quiz_sessions.quiz_type::text
        AND quiz.status = 'published'
        AND public.can_access_quiz_level(quiz.type::text, quiz.is_premium)
    )
  );

DROP POLICY IF EXISTS quiz_answers_level_guard ON public.quiz_answers;
CREATE POLICY quiz_answers_level_guard ON public.quiz_answers
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_sessions AS session
      JOIN public.quizzes AS quiz ON quiz.id = session.quiz_id
      JOIN public.quiz_question_links AS link ON link.quiz_id = quiz.id
      JOIN public.quiz_questions AS question ON question.id = link.question_id
      WHERE session.id = quiz_answers.session_id
        AND session.user_id = (SELECT auth.uid())
        AND question.id = quiz_answers.question_id
        AND question.status = 'published'
        AND quiz.status = 'published'
        AND public.can_access_quiz_level(quiz.type::text, quiz.is_premium)
        AND public.can_access_quiz_level(question.type::text, question.is_premium)
    )
  );
