"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

import {
  startQuizAction,
  submitQuizAnswerAction,
} from "@/features/quiz/actions/quiz-actions";
import { QUIZ_TYPES } from "@/features/quiz/constants";
import type {
  QuizCatalogSummary,
  QuizUiQuestion,
} from "@/features/quiz/queries/quiz.queries";
import type { Locale } from "@/lib/i18n/config";
import { getQuizPresentation } from "./quiz-presentation";
import "./quiz-presentation.css";
import type { QuizOptionKey, QuizType } from "@/types/database";

type QuizPageCopy = {
  validating: string;
  next: string;
  resultButton: string;
  restart: string;
  back: string;
  historyButton: string;
  stateUnavailable: string;
  statePremium: string;
  loading: string;
  progress: string;
  scoreLabel: string;
  percentageLabel: string;
  correctTitle: string;
  wrongTitle: string;
  correctAnswerLabel: string;
  loadingError: string;
  resultMessages: {
    low: string;
    medium: string;
    high: string;
    perfect: string;
  };

};

type Props = {
  catalog: QuizCatalogSummary[];
  copy: QuizPageCopy;
  initialQuizType?: QuizType;
  locale: Locale;
};

type QuizFeedbackState = {
  isCorrect: boolean;
  correctOption: QuizOptionKey;
  explanation: string;
  completed: boolean;
  score: number | null;
  scorePct: number | null;
  total: number;
};

type ActiveQuizState = {
  sessionId: string;
  quizType: QuizType;
  questions: QuizUiQuestion[];
  currentIndex: number;
  selectedOption: QuizOptionKey | null;
  feedback: QuizFeedbackState | null;
};

function getOptionText(question: QuizUiQuestion, optionKey: QuizOptionKey): string {
  return question.options.find((option) => option.key === optionKey)?.text ?? "";
}

function formatNumber(number: number) {
  return String(number).padStart(2, "0");
}

export function QuizPageClient({ catalog, copy, initialQuizType, locale }: Props) {
  const visual = getQuizPresentation(locale);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [quiz, setQuiz] = useState<ActiveQuizState | null>(null);
  const [result, setResult] = useState<{
    quizType: QuizType;
    score: number;
    scorePct: number;
    total: number;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isStarting, startQuizTransition] = useTransition();
  const [isSubmitting, submitAnswerTransition] = useTransition();

  const catalogByType = useMemo(
    () => new Map(catalog.map((item) => [item.type, item])),
    [catalog],
  );

  const currentQuestion =
    quiz != null ? quiz.questions[quiz.currentIndex] ?? null : null;
  const level = quiz ? visual.levels[quiz.quizType] : null;
  const levelNumber = quiz ? formatNumber(QUIZ_TYPES.indexOf(quiz.quizType) + 1) : "";
  const milestone = quiz?.feedback
    ? quiz.feedback.completed ? "result" : "feedback"
    : currentQuestion?.id ?? (result ? "score" : "");

  useEffect(() => {
    if (milestone) titleRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [milestone]);

  function resetToEntry() {
    setQuiz(null);
    setResult(null);
    setErrorMessage(null);
  }

  const startQuiz = useCallback((quizType: QuizType) => {
    setErrorMessage(null);

    startQuizTransition(async () => {
      const response = await startQuizAction(quizType);

      if (!response.ok) {
        setErrorMessage(response.message ?? copy.loadingError);
        return;
      }

      setResult(null);
      setQuiz({
        sessionId: response.sessionId,
        quizType: response.quizType,
        questions: response.questions,
        currentIndex: 0,
        selectedOption: null,
        feedback: null,
      });
    });
  }, [copy.loadingError, setErrorMessage, setQuiz, setResult, startQuizTransition]);

  const didAutoStartRef = useRef(false);
  useEffect(() => {
    if (!initialQuizType) return;
    if (didAutoStartRef.current) return;

    const meta = catalogByType.get(initialQuizType);
    const canStart =
      Boolean(meta?.available && (meta?.remainingCount ?? 0) > 0) &&
      quiz == null &&
      result == null;

    if (!canStart) return;
    const frame = requestAnimationFrame(() => {
      didAutoStartRef.current = true;
      startQuiz(initialQuizType);
    });
    return () => cancelAnimationFrame(frame);
  }, [initialQuizType, catalogByType, quiz, result, startQuiz]);

  function validateAnswer() {
    if (!quiz || !currentQuestion || !quiz.selectedOption || quiz.feedback || isSubmitting) return;

    setErrorMessage(null);
    submitAnswerTransition(async () => {
      const response = await submitQuizAnswerAction({
        sessionId: quiz.sessionId,
        questionId: currentQuestion.id,
        selectedOption: quiz.selectedOption!,
      });

      if (!response.ok) {
        setErrorMessage(response.message ?? copy.loadingError);
        return;
      }

      setQuiz((current) =>
        current == null
          ? current
          : {
              ...current,
              feedback: {
                isCorrect: response.isCorrect,
                correctOption: response.correctOption,
                explanation: response.explanation,
                completed: response.completed,
                score: response.score,
                scorePct: response.scorePct,
                total: response.total,
              },
            },
      );
    });
  }

  function goNext() {
    if (!quiz || !quiz.feedback) return;

    if (quiz.feedback.completed) {
      setResult({
        quizType: quiz.quizType,
        score: quiz.feedback.score ?? 0,
        scorePct: quiz.feedback.scorePct ?? 0,
        total: quiz.feedback.total,
      });
      setQuiz(null);
      return;
    }

    setQuiz((current) =>
      current == null
        ? current
        : {
            ...current,
            currentIndex: current.currentIndex + 1,
            selectedOption: null,
            feedback: null,
          },
    );
  }

  function restartQuiz() {
    if (!result) return;
    startQuiz(result.quizType);
  }

  const resultMessage = result
    ? result.scorePct >= 100
      ? copy.resultMessages.perfect
      : result.scorePct >= 80
        ? copy.resultMessages.high
        : result.scorePct >= 50
          ? copy.resultMessages.medium
          : copy.resultMessages.low
    : null;

  return (
    <div className="quiz-presentation">
      <header className="qp-masthead">
        <Link href="/quiz" className="qp-brand" onClick={resetToEntry}>{visual.brand}</Link>
        <span className="qp-kicker qp-tagline">{visual.tagline}</span>
        <details className="qp-help">
          <summary>{visual.help}</summary>
          <div>
            <p>{visual.singleAnswer}. {visual.intro.split("\n").at(-1)}</p>
            <Link href="/quiz/history">{copy.historyButton}</Link>
            <Link href="/">{locale === "fr" ? "Accueil" : "Home"}</Link>
          </div>
        </details>
      </header>

      {!quiz && !result && (
        <div className="qp-catalog">
          <section className="qp-intro">
            <div>
              <p className="qp-kicker">{visual.introLabel}</p>
              <h1>{visual.headline}</h1>
            </div>
            <p className="qp-intro-copy">{visual.intro}</p>
          </section>

          <div className="qp-section-label qp-kicker">
            <span>{visual.chooseLevel}</span>
            <span aria-hidden="true">01 — 03</span>
          </div>
          <div className="qp-cards">
            {QUIZ_TYPES.map((type, index) => {
              const card = visual.levels[type];
              const meta = catalogByType.get(type);
              const canStart = Boolean(meta?.available && meta.remainingCount > 0);
              const played = Boolean(meta?.lastCompletedAt);
              const state = meta?.lockedByPlan ? copy.statePremium : copy.stateUnavailable;
              return (
                <article key={type} className="qp-level-card" data-level={type}>
                  <div className="qp-card-number">
                    <span>{formatNumber(index + 1)}</span>
                    <span className="qp-bars" aria-hidden="true"><i /><i /><i /></span>
                  </div>
                  <p className="qp-kicker">{card.purpose}</p>
                  <h2>{card.title}</h2>
                  <p className="qp-card-description">{card.description}</p>
                  {played && !canStart && !meta?.lockedByPlan ? (
                    <Link href="/quiz/history" className="qp-cta">
                      {copy.historyButton} <ArrowUpRight size={18} aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="qp-cta"
                      disabled={!canStart || isStarting}
                      aria-label={`${canStart ? visual.choose : state} — ${card.title}`}
                      onClick={() => startQuiz(type)}
                    >
                      {canStart ? (isStarting ? copy.loading : visual.choose) : state}
                      <ArrowUpRight size={18} aria-hidden="true" />
                    </button>
                  )}
                  <p className="qp-card-note">{card.note}</p>
                </article>
              );
            })}
          </div>
          {errorMessage && <p className="qp-error" role="alert">{errorMessage}</p>}
        </div>
      )}

      {quiz && currentQuestion && level && (
        <div className="qp-play">
          <div className="qp-play-nav">
            <button type="button" className="qp-back" onClick={resetToEntry}>
              <ArrowLeft size={14} aria-hidden="true" /> {visual.levelsBack}
            </button>
            <p className="qp-kicker">
              {visual.level} {levelNumber} — {level.title}
              {quiz.quizType !== "beginner" && ` · ${visual.unlocked}`}
            </p>
            <p>{copy.progress
              .replace("{current}", formatNumber(quiz.currentIndex + 1))
              .replace("{total}", String(quiz.questions.length))}
            </p>
          </div>
          <div className="qp-progress" aria-hidden="true">
            {quiz.questions.map((question, index) => (
              <span key={question.id} data-completed={index <= quiz.currentIndex} />
            ))}
          </div>
          <div className="qp-question-grid">
            <section className="qp-question">
              <p className="qp-kicker">{currentQuestion.theme || level.theme}</p>
              <p className="qp-question-number" aria-hidden="true">{formatNumber(quiz.currentIndex + 1)}</p>
              <h1 ref={quiz.feedback ? undefined : titleRef} tabIndex={-1}>{currentQuestion.prompt}</h1>
              <aside className="qp-tip">
                <p>{level.encouragement}</p>
                <p>{level.advice}</p>
              </aside>
              <div className="qp-trophy">
                <span className="qp-trophy-icon" data-level={quiz.quizType} aria-hidden="true">
                  <i /><b />
                </span>
                <div>
                  <p className="qp-kicker">{visual.trophy} · {level.trophy}</p>
                  <p>{level.trophyNote}</p>
                </div>
              </div>
            </section>
            {quiz.feedback ? (
              <section className="qp-feedback" aria-live="polite">
                <p className="qp-kicker">{copy.correctAnswerLabel}</p>
                <h2 ref={titleRef} tabIndex={-1}>{quiz.feedback.isCorrect ? copy.correctTitle : copy.wrongTitle}</h2>
                <p>{quiz.feedback.correctOption.toUpperCase()} · {getOptionText(currentQuestion, quiz.feedback.correctOption)}</p>
                {quiz.feedback.explanation && <p>{quiz.feedback.explanation}</p>}
                <button className="qp-cta" type="button" onClick={goNext}>
                  {quiz.feedback.completed ? copy.resultButton : copy.next}
                  <ArrowRight size={20} aria-hidden="true" />
                </button>
              </section>
            ) : (
              <form className="qp-answers" onSubmit={(event) => {
                event.preventDefault();
                validateAnswer();
              }}>
                <fieldset disabled={isSubmitting}>
                  <legend className="qp-kicker">{visual.singleAnswer}</legend>
                  {currentQuestion.options.map((option) => (
                    <label className="qp-option" key={option.key}>
                      <input
                        type="radio"
                        name="quiz-option"
                        value={option.key}
                        checked={quiz.selectedOption === option.key}
                        onChange={() => setQuiz((current) =>
                          current && { ...current, selectedOption: option.key })}
                      />
                      <span className="qp-option-letter" aria-hidden="true">{option.label}</span>
                      <span>{option.text}</span>
                      {quiz.selectedOption === option.key && <small aria-hidden="true">{visual.selected}</small>}
                    </label>
                  ))}
                </fieldset>
                {errorMessage && <p className="qp-error" role="alert">{errorMessage}</p>}
                <button className="qp-cta" type="submit" disabled={!quiz.selectedOption || isSubmitting}>
                  {isSubmitting ? copy.validating : visual.validate}
                  <ArrowRight size={20} aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {result && (
        <section className="qp-result">
          <p className="qp-kicker">{copy.scoreLabel}</p>
          <h1 ref={titleRef} tabIndex={-1}>{result.score} / {result.total}</h1>
          <p>{result.scorePct}% {copy.percentageLabel}</p>
          <p>{resultMessage}</p>
          {errorMessage && <p className="qp-error" role="alert">{errorMessage}</p>}
          <button type="button" className="qp-cta" onClick={restartQuiz} disabled={isStarting}>
            {copy.restart} <RotateCcw size={17} aria-hidden="true" />
          </button>
          <button type="button" className="qp-back" onClick={resetToEntry}>
            <ArrowLeft size={14} aria-hidden="true" /> {copy.back}
          </button>
        </section>
      )}

      <footer className="qp-footer">
        <p>{visual.motto}</p>
        <p className="qp-kicker">{level ? `${level.title} · ${level.ending}` : visual.footer}</p>
      </footer>
    </div>
  );
}
