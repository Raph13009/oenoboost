import { QuizPageClient } from "@/features/quiz/components/quiz-page-client";
import { getQuizCatalogSummariesForUser } from "@/features/quiz/queries/quiz.queries";
import { requireUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";
import { QUIZ_TYPES } from "@/features/quiz/constants";

export async function generateMetadata() {
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);

  return {
    title: `${dict.quiz.title} — OenoBoost`,
    description: dict.quiz.subtitle,
  };
}

export default async function QuizPage({
  searchParams,
}: {
  searchParams?: Promise<{ type?: string }>;
}) {
  const user = await requireUser();

  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  const userPlan = user.plan === "premium" ? "premium" : "free";
  const catalog = await getQuizCatalogSummariesForUser(user.id, userPlan);

  const qp = (await searchParams) ?? {};
  const maybeType = qp.type;
  const initialQuizType = maybeType && (QUIZ_TYPES as string[]).includes(maybeType)
    ? (maybeType as (typeof QUIZ_TYPES)[number])
    : undefined;

  return (
    <QuizPageClient
      catalog={catalog}
      locale={locale}
      initialQuizType={initialQuizType}
      copy={{
        loading: dict.common.loading,
        validating: dict.quiz.validating,
        next: dict.quiz.next,
        resultButton: dict.quiz.resultButton,
        restart: dict.quiz.restart,
        back: dict.quiz.back,
        historyButton: dict.quiz.historyButton,
        stateUnavailable: dict.quiz.stateUnavailable,
        statePremium: dict.quiz.statePremium,
        progress: dict.quiz.progress,
        scoreLabel: dict.quiz.scoreLabel,
        percentageLabel: dict.quiz.percentageLabel,
        correctTitle: dict.quiz.correctTitle,
        wrongTitle: dict.quiz.wrongTitle,
        correctAnswerLabel: dict.quiz.correctAnswerLabel,
        loadingError: dict.quiz.loadingError,
        resultMessages: dict.quiz.resultMessages,
      }}
    />
  );
}
