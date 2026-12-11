"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { PremiumGate } from "@/components/shared/premium-gate";
import { getContent } from "@/lib/i18n/get-content";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";
import type { DictionaryEditorialTerm } from "../queries/dictionary.queries";
import { dictionaryGroupKey } from "../utils";

type DictionaryTerm = DictionaryEditorialTerm;
import "./dictionary.css";

type Props = {
  terms: DictionaryTerm[];
  locale: Locale;
  labels: Dictionary["dictionnaire"];
  userPlan: "free" | "premium";
};

export function DictionaryBrowser({ terms, locale, labels, userPlan }: Props) {
  const ordered = useMemo(
    () =>
      [...terms].sort((a, b) =>
        getContent(a, "term", locale).localeCompare(
          getContent(b, "term", locale),
          locale,
        ),
      ),
    [terms, locale],
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => ordered[0]?.id ?? null,
  );
  const detailRef = useRef<HTMLElement>(null);
  const skipDetailScrollRef = useRef(true);

  const selected = useMemo(() => {
    if (ordered.length === 0) return null;
    return ordered.find((term) => term.id === selectedId) ?? ordered[0];
  }, [ordered, selectedId]);

  useEffect(() => {
    if (skipDetailScrollRef.current) {
      skipDetailScrollRef.current = false;
      return;
    }
    if (!selected || typeof window === "undefined") return;
    if (window.matchMedia("(min-width: 901px)").matches) return;
    const id = window.requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(id);
  }, [selected]);

  const countLabel = useMemo(() => {
    if (ordered.length === 0) return "";
    const first = dictionaryGroupKey(getContent(ordered[0], "term", locale));
    const last = dictionaryGroupKey(
      getContent(ordered[ordered.length - 1], "term", locale),
    );
    const span = first === last ? first : `${first} — ${last}`;
    const noun =
      ordered.length === 1 ? labels.wordCountOne : labels.wordCountOther;
    return `${ordered.length} ${noun} · ${span}`;
  }, [ordered, locale, labels]);

  return (
    <div className="dict">
      <header className="dict-heading">
        <p className="dict-crumb">
          <Link href="/#explorer">{labels.breadcrumbLearn}</Link>
          <span aria-hidden>{"   /   "}</span>
          <span>{labels.breadcrumbCurrent}</span>
        </p>
        <h1>{labels.pageTitle}</h1>
        <div className="dict-lead">
          <p>{labels.pageIntro}</p>
          <p>{labels.selectTermHint}</p>
        </div>
      </header>

      {ordered.length === 0 || !selected ? (
        <p className="dict-empty">{labels.emptyList}</p>
      ) : (
        <div className="dict-body">
          <section aria-labelledby="dict-words-title">
            <div className="dict-list-head">
              <h2 id="dict-words-title" className="dict-kicker">
                {labels.listKicker}
              </h2>
              <p className="dict-count">{countLabel}</p>
            </div>
            <ul className="dict-words">
              {ordered.map((term) => {
                const name = getContent(term, "term", locale);
                const isSelected = term.id === selected.id;
                return (
                  <li key={term.id}>
                    <button
                      type="button"
                      className="dict-word"
                      aria-current={isSelected ? "true" : undefined}
                      aria-controls="dictionary-definition"
                      onClick={() => setSelectedId(term.id)}
                    >
                      <span>{name}</span>
                      <span className="dict-arrow" aria-hidden>
                        →
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section ref={detailRef} aria-labelledby="dict-definition-title">
            <h2 id="dict-definition-title" className="dict-kicker">
              {labels.definitionKicker}
            </h2>
            <article id="dictionary-definition" className="dict-definition">
              <h2>{getContent(selected, "term", locale)}</h2>
              <PremiumGate isPremium={selected.is_premium} userPlan={userPlan} variant="inline">
                <p>{getContent(selected, "definition", locale)}</p>
              </PremiumGate>
            </article>
          </section>
        </div>
      )}
    </div>
  );
}
