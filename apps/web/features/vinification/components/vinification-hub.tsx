import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import { getContent } from "@/lib/i18n/get-content";
import type { VinificationType } from "../types";
import { formatStepCount, isVinificationAvailable, vinificationDisplayName } from "../utils";

export type VinificationHubLabels = {
  eyebrow: string;
  title: string;
  intro: string;
  kicker: string;
  discoverSteps: string;
  comingSoon: string;
  stepsToExplore: string;
  processTitle: string;
  process1Title: string;
  process1Body: string;
  process2Title: string;
  process2Body: string;
  process3Title: string;
  process3Body: string;
};

type Props = {
  types: VinificationType[];
  locale: Locale;
  labels: VinificationHubLabels;
  stepCounts: Record<string, number>;
};

export function VinificationHub({ types, locale, labels, stepCounts }: Props) {
  return (
    <>
      <section className="vf-hub-hero">
        <p className="vf-eyebrow">{labels.eyebrow}</p>
        <h1>{labels.title}</h1>
        <p>{labels.intro}</p>
      </section>

      <section className="vf-hub-grid" aria-label={labels.title}>
        {types.map((type, index) => {
          const available = isVinificationAvailable(type);
          const name = vinificationDisplayName(type, locale);
          const tagline = getContent(type, "tagline", locale);
          const blurb = getContent(type, "blurb", locale);
          const count = stepCounts[type.id] ?? 0;
          const tone = type.accent_tone || "neutral";
          const order = String(index + 1).padStart(2, "0");

          return (
            <article
              key={type.id}
              className="vf-hub-card"
              data-tone={tone}
            >
              <div>
                <p className="vf-hub-card-kicker">
                  {order} / {labels.kicker}
                </p>
                <h2>{name}</h2>
                {tagline ? <p className="vf-hub-tagline">{tagline}</p> : null}
                {blurb ? <p className="vf-hub-blurb">{blurb}</p> : null}
              </div>
              <div className="vf-hub-card-foot">
                {available && count > 0 ? (
                  <>
                    <p className="vf-hub-meta">
                      {formatStepCount(count, locale).toUpperCase()}{" "}
                      {labels.stepsToExplore}
                    </p>
                    <Link href={`/vinification/${type.slug}`} className="vf-hub-cta">
                      {labels.discoverSteps}
                      <ArrowRight size={21} aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <p className="vf-hub-soon">{labels.comingSoon}</p>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="vf-process" aria-labelledby="vf-process-title">
        <h2 id="vf-process-title">{labels.processTitle}</h2>
        <div className="vf-process-list">
          <div className="vf-process-item">
            <p className="vf-process-num">01</p>
            <strong>{labels.process1Title}</strong>
            <span>{labels.process1Body}</span>
          </div>
          <div className="vf-process-item">
            <p className="vf-process-num">02</p>
            <strong>{labels.process2Title}</strong>
            <span>{labels.process2Body}</span>
          </div>
          <div className="vf-process-item">
            <p className="vf-process-num">03</p>
            <strong>{labels.process3Title}</strong>
            <span>{labels.process3Body}</span>
          </div>
        </div>
      </section>
    </>
  );
}
