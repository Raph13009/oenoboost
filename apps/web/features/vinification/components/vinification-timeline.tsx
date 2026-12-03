"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PremiumGate } from "@/components/shared/premium-gate";
import { RichText } from "@/components/shared/rich-text";
import type { Locale } from "@/lib/i18n/config";
import { getContent } from "@/lib/i18n/get-content";
import type { VinificationStep } from "../types";
import { buildVinificationPhases } from "../utils";

type Labels = {
  expand: string;
  collapse: string;
  detailLockedTitle: string;
  detailLockedBody: string;
  takeaway: string;
  exploreFrieze: string;
  scrollHint: string;
  stepsFooter: string;
};

type Props = {
  steps: VinificationStep[];
  locale: Locale;
  isContentPremium: boolean;
  userPlan: "free" | "premium";
  labels: Labels;
};

export function VinificationTimeline({
  steps,
  locale,
  isContentPremium,
  userPlan,
  labels,
}: Props) {
  const phases = useMemo(
    () => buildVinificationPhases(steps, locale),
    [steps, locale],
  );
  const [activePhase, setActivePhase] = useState(phases[0]?.key ?? "");
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    if (!phases.some((phase) => phase.key === activePhase) && phases[0]) {
      setActivePhase(phases[0].key);
    }
  }, [activePhase, phases]);

  useEffect(() => {
    const nodes = stepRefs.current.filter(Boolean) as HTMLElement[];
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const index = Number((visible.target as HTMLElement).dataset.stepIndex);
        if (Number.isNaN(index)) return;
        setActiveStep(index);
        const phaseKey = steps[index]?.phase_key?.trim().toLowerCase();
        if (phaseKey) setActivePhase(phaseKey);
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0.2, 0.45, 0.7] },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [steps]);

  const phaseIndex = Math.max(
    0,
    phases.findIndex((phase) => phase.key === activePhase),
  );

  function scrollToStep(index: number) {
    const node = stepRefs.current[index];
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function goPhase(delta: number) {
    const next = phases[phaseIndex + delta];
    if (!next) return;
    setActivePhase(next.key);
    const first = next.stepIndexes[0];
    if (first !== undefined) scrollToStep(first);
  }

  return (
    <>
      {phases.length > 0 ? (
        <div className="vf-phase-bar" role="navigation" aria-label={labels.exploreFrieze}>
          {phases.map((phase, index) => (
            <button
              key={phase.key}
              type="button"
              className="vf-phase-tab"
              aria-current={phase.key === activePhase ? "true" : undefined}
              onClick={() => {
                setActivePhase(phase.key);
                const first = phase.stepIndexes[0];
                if (first !== undefined) scrollToStep(first);
              }}
            >
              {String(index + 1).padStart(2, "0")} {phase.label}
            </button>
          ))}
          <div className="vf-phase-explore">
            <span>{labels.exploreFrieze}</span>
            <div className="vf-phase-nav">
              <button
                type="button"
                aria-label="Previous phase"
                disabled={phaseIndex <= 0}
                onClick={() => goPhase(-1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label="Next phase"
                disabled={phaseIndex >= phases.length - 1}
                onClick={() => goPhase(1)}
              >
                ↓
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ol className="vf-timeline">
        {steps.map((step, index) => {
          const title = getContent(step, "title", locale);
          const summary = getContent(step, "summary", locale);
          const detail = getContent(step, "detail", locale);
          const takeaway = getContent(step, "takeaway", locale);
          const phaseLabel = getContent(step, "phase_label", locale);
          const num = String(index + 1).padStart(2, "0");
          const active = index === activeStep;

          return (
            <li
              key={step.id}
              className="vf-step"
              data-step-index={index}
              ref={(node) => {
                stepRefs.current[index] = node;
              }}
            >
              <div className="vf-step-marker">
                <span className="vf-step-dot">{num}</span>
                {phaseLabel ? <span className="vf-step-phase">{phaseLabel}</span> : null}
              </div>
              <article className="vf-step-card" data-active={active ? "true" : "false"}>
                <div className="vf-step-grid">
                  <div>
                    <h2 className="vf-step-title">{title}</h2>
                    {summary ? <p className="vf-step-sub">{summary}</p> : null}
                  </div>
                  <div>
                    {summary ? <p className="vf-step-summary">{summary}</p> : null}
                    {detail.trim() ? (
                      <div className="vf-step-detail">
                        <PremiumGate
                          isPremium={isContentPremium}
                          userPlan={userPlan}
                          variant="inline"
                          inlineLockedTitle={labels.detailLockedTitle}
                          inlineLockedDescription={labels.detailLockedBody}
                        >
                          <RichText value={detail} />
                        </PremiumGate>
                      </div>
                    ) : null}
                    {takeaway.trim() ? (
                      <div className="vf-step-takeaway">
                        <strong>{labels.takeaway}</strong>
                        <p>{takeaway}</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>

      <div className="vf-detail-foot">
        <p>{labels.scrollHint}</p>
        <strong>{labels.stepsFooter}</strong>
      </div>
    </>
  );
}
