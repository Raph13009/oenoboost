"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { RichText } from "@/components/shared/rich-text";
import type { Locale } from "@/lib/i18n/config";
import { getContent } from "@/lib/i18n/get-content";
import type { VinificationStep } from "../types";
import { buildVinificationPhases } from "../utils";

type Labels = {
  expand: string;
  collapse: string;
  takeaway: string;
  exploreFrieze: string;
  scrollHint: string;
  stepsFooter: string;
};

type Props = {
  steps: VinificationStep[];
  locale: Locale;
  labels: Labels;
};

export function VinificationTimeline({ steps, locale, labels }: Props) {
  const phases = useMemo(() => buildVinificationPhases(steps, locale), [steps, locale]);
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const navigationY = useRef<number | null>(null);
  const activePhase = phases.find((phase) => phase.stepIndexes.includes(activeStep));
  const fr = locale === "fr";

  useEffect(() => {
    let frame = 0;
    function updateActiveStep() {
      frame = 0;
      if (navigationY.current === window.scrollY) return;
      navigationY.current = null;
      const anchor = Math.min(220, window.innerHeight * 0.28);
      let index = 0;
      for (const [stepIndex, node] of stepRefs.current.entries()) {
        if (!node || node.getBoundingClientRect().top > anchor) break;
        index = stepIndex;
      }
      const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
      setActiveStep(atEnd && window.scrollY > 0 ? stepRefs.current.length - 1 : index);
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(updateActiveStep);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  function scrollToStep(index: number) {
    const node = stepRefs.current[index];
    if (!node) return;
    setActiveStep(index);
    node.scrollIntoView({ behavior: "instant", block: "start" });
    navigationY.current = window.scrollY;
  }

  return (
    <>
      <nav className="vf-phase-bar" aria-label={labels.exploreFrieze}>
        <div className="vf-phase-tabs" data-count={phases.length}>
          {phases.map((phase, index) => (
            <button
              key={phase.key}
              type="button"
              className="vf-phase-tab"
              aria-current={phase.key === activePhase?.key ? "true" : undefined}
              onClick={() => scrollToStep(phase.stepIndexes[0]!)}
            >
              {String(index + 1).padStart(2, "0")} {phase.label}
            </button>
          ))}
        </div>
        <div className="vf-phase-explore">
          <span>{labels.exploreFrieze}</span>
          <div className="vf-phase-nav">
            <button
              type="button"
              aria-label={fr ? "Étape précédente" : "Previous step"}
              disabled={activeStep === 0}
              onClick={() => scrollToStep(activeStep - 1)}
            >
              <ArrowUp size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={fr ? "Étape suivante" : "Next step"}
              disabled={activeStep >= steps.length - 1}
              onClick={() => scrollToStep(activeStep + 1)}
            >
              <ArrowDown size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </nav>

      <ol className="vf-timeline">
        {steps.map((step, index) => {
          const title = getContent(step, "title", locale);
          const summary = getContent(step, "summary", locale).trim();
          const detail = getContent(step, "detail", locale).trim();
          const takeaway = getContent(step, "takeaway", locale).trim();
          const context = getContent(step, "timeline_context", locale).trim();
          const phaseLabel = getContent(step, "timeline_label", locale).trim() ||
            getContent(step, "phase_label", locale);
          const active = index === activeStep;

          return (
            <li
              key={step.id}
              className="vf-step"
              ref={(node) => { stepRefs.current[index] = node; }}
            >
              <div className="vf-step-marker">
                <span className="vf-step-dot">{String(index + 1).padStart(2, "0")}</span>
                {phaseLabel && <span className="vf-step-phase">{phaseLabel}</span>}
              </div>
              <article className="vf-step-card" data-active={active}>
                {phaseLabel && <p className="vf-step-phase vf-step-phase-mobile">{phaseLabel}</p>}
                <div className="vf-step-grid">
                  <div>
                    <h2 className="vf-step-title">{title}</h2>
                    {context && <p className="vf-step-context">{context}</p>}
                  </div>
                  <div>
                    {(summary || detail) && (
                      <div className="vf-step-summary"><RichText value={summary || detail} /></div>
                    )}
                    {(takeaway || (summary && detail)) && (
                      <div className="vf-step-notes">
                        {takeaway && (
                          <div className="vf-step-takeaway">
                            <strong>{labels.takeaway}</strong>
                            <p>{takeaway}</p>
                          </div>
                        )}
                        {summary && detail && (
                          <details className="vf-step-detail">
                            <summary>
                              <span>{labels.expand}</span>
                              <span>{labels.collapse}</span>
                            </summary>
                            <div><RichText value={detail} /></div>
                          </details>
                        )}
                      </div>
                    )}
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
