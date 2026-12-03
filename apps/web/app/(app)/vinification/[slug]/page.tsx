import Link from "next/link";
import { notFound } from "next/navigation";
import { VinificationTimeline } from "@/features/vinification/components/vinification-timeline";
import {
  getVinificationStepsForType,
  getVinificationTypeBySlug,
} from "@/features/vinification/queries/vinification.queries";
import {
  formatStepCount,
  isVinificationAvailable,
} from "@/features/vinification/utils";
import { getCurrentUser } from "@/lib/auth/session";
import { getContent } from "@/lib/i18n/get-content";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  const type = await getVinificationTypeBySlug(slug);
  if (!type || !isVinificationAvailable(type)) {
    return { title: `${dict.vinification.title} — OenoBoost` };
  }
  const name = getContent(type, "name", locale);
  return { title: `${name} — ${dict.vinification.title} — OenoBoost` };
}

export default async function VinificationDetailPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);

  const type = await getVinificationTypeBySlug(slug);
  if (!type || !isVinificationAvailable(type)) {
    notFound();
  }

  const steps = await getVinificationStepsForType(type.id);
  const name = getContent(type, "name", locale);
  const heroTitle =
    getContent(type, "hero_title", locale).trim() || name;
  const level = getContent(type, "level_label", locale);
  const user = await getCurrentUser();
  const userPlan = user?.plan === "premium" ? "premium" : "free";
  const reading =
    type.reading_minutes != null
      ? locale === "fr"
        ? `Lecture : ${type.reading_minutes} min`
        : `Reading: ${type.reading_minutes} min`
      : null;
  const metaParts = [
    formatStepCount(steps.length, locale),
    reading,
    level || null,
  ].filter(Boolean);

  return (
    <div className="vf-detail-top">
      <Link href="/vinification" className="vf-back">
        ← {dict.vinification.backToVinification}
      </Link>
      <p className="vf-crumb">
        {dict.vinification.title} / {name}
      </p>

      <header className="vf-detail-hero">
        <h1>{heroTitle}</h1>
        {metaParts.length > 0 ? (
          <p className="vf-detail-meta">{metaParts.join(" · ")}</p>
        ) : null}
      </header>

      {steps.length > 0 ? (
        <VinificationTimeline
          steps={steps}
          locale={locale}
          isContentPremium={type.is_premium}
          userPlan={userPlan}
          labels={{
            expand: dict.vinification.timelineExpand,
            collapse: dict.vinification.timelineCollapse,
            detailLockedTitle: dict.vinification.detailLockedTitle,
            detailLockedBody: dict.vinification.detailLockedBody,
            takeaway: dict.vinification.takeaway,
            exploreFrieze: dict.vinification.exploreFrieze,
            scrollHint: dict.vinification.scrollHint,
            stepsFooter: dict.vinification.stepsFooter.replace(
              "{count}",
              String(steps.length),
            ),
          }}
        />
      ) : (
        <p className="vf-hub-soon">{dict.vinification.emptySteps}</p>
      )}
    </div>
  );
}
