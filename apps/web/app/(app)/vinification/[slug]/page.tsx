import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GrapePremiumButton } from "@/features/cepages/components/grape-premium-button";
import { VinificationTimeline } from "@/features/vinification/components/vinification-timeline";
import {
  getVinificationStepCount,
  getVinificationStepsForType,
  getVinificationTypeBySlug,
} from "@/features/vinification/queries/vinification.queries";
import {
  formatStepCount,
  isVinificationAvailable,
  vinificationDisplayName,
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
  const name = vinificationDisplayName(type, locale);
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

  const user = await getCurrentUser();
  const locked = type.is_premium && user?.plan !== "premium";
  const steps = locked ? [] : await getVinificationStepsForType(type.id);
  const count = locked ? await getVinificationStepCount(type.id) : steps.length;
  const name = vinificationDisplayName(type, locale);
  const title = getContent(type, "hero_title", locale).trim() || name;
  const heroTitle = title === "Le vin rouge, du raisin à la bouteille."
    ? title.replace(", ", ",\n")
    : title;
  const level = getContent(type, "level_label", locale);
  const reading =
    type.reading_minutes != null
      ? locale === "fr"
        ? `Lecture : ${type.reading_minutes} min`
        : `Reading: ${type.reading_minutes} min`
      : null;
  const metaParts = [
    formatStepCount(count, locale),
    reading,
    level || null,
  ].filter((part): part is string => Boolean(part));

  return (
    <div className="vf-detail-top">
      <Link href="/vinification" className="vf-back">
        <ArrowLeft size={14} aria-hidden="true" />
        {dict.vinification.backToVinification}
      </Link>
      <p className="vf-crumb">
        {dict.vinification.title} / {name}
      </p>

      <header className="vf-detail-hero">
        <h1>{heroTitle}</h1>
        {metaParts.length > 0 ? (
          <p className="vf-detail-meta">
            {metaParts.map((part, index) => (
              <span key={index}>{part}</span>
            ))}
          </p>
        ) : null}
      </header>

      {locked ? (
        <section className="vf-locked" aria-labelledby="vf-locked-title">
          <p className="vf-eyebrow">Premium</p>
          <h2 id="vf-locked-title">{dict.vinification.detailLockedTitle}</h2>
          <p>{dict.vinification.detailLockedBody}</p>
          <GrapePremiumButton className="vf-hub-cta">
            {locale === "fr" ? "Découvrir Premium" : "Discover Premium"}
          </GrapePremiumButton>
        </section>
      ) : steps.length > 0 ? (
        <VinificationTimeline
          steps={steps}
          locale={locale}
          labels={{
            expand: dict.vinification.timelineExpand,
            collapse: dict.vinification.timelineCollapse,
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
