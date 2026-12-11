import Link from "next/link";
import { redirect } from "next/navigation";

import { getAccountDeleteEmail } from "@/content/legal";
import { ProfileManageRow, ProfileMenuButton } from "@/features/profile/components/profile-space-client";
import { getQuizCatalogSummariesForUser } from "@/features/quiz/queries/quiz.queries";
import { requireUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";
import { safeReturnPath } from "@/lib/utils/safe-return-path";
import type { QuizType } from "@/types/database";

import "@/features/profile/components/profile-space.css";

const QUIZ_LEVELS = ["beginner", "intermediate", "expert"] as const;

function highestQuizLevel(
  summaries: Array<{ type: QuizType; completedCount: number }>,
): QuizType {
  if (summaries.some((item) => item.type === "expert" && item.completedCount > 0)) {
    return "expert";
  }
  if (
    summaries.some((item) => item.type === "intermediate" && item.completedCount > 0)
  ) {
    return "intermediate";
  }
  return "beginner";
}

type Props = {
  searchParams?: Promise<{
    checkout?: string;
    return_to?: string;
    subscription?: string;
    billing?: string;
  }>;
};

export default async function ProfilePage({ searchParams }: Props) {
  const [user, locale, qpRaw] = await Promise.all([
    requireUser(),
    getServerLocale(),
    searchParams ?? Promise.resolve(undefined),
  ]);
  const dict = await getDictionary(locale);
  const qp = qpRaw ?? {};
  const checkoutSuccess = qp.checkout === "success";
  const checkoutCancel = qp.checkout === "cancel";
  const subscriptionCanceled = qp.subscription === "canceled";
  const subscriptionCancelError = qp.subscription === "cancel_error";
  const billingNeedPremium = qp.billing === "need_premium";
  const billingPortalError = qp.billing === "portal_error";
  const returnTo = safeReturnPath(qp.return_to);

  if (checkoutCancel && returnTo) {
    redirect(returnTo);
  }

  const isPremium = user.plan === "premium";
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
  let quizLevel: QuizType = "beginner";
  try {
    const summaries = await getQuizCatalogSummariesForUser(
      user.id,
      isPremium ? "premium" : "free",
    );
    quizLevel = highestQuizLevel(summaries);
  } catch {
    quizLevel = "beginner";
  }

  const quizLabels: Record<QuizType, string> = {
    beginner: dict.profile.quizBeginner,
    intermediate: dict.profile.quizIntermediate,
    expert: dict.profile.quizExpert,
  };

  const banners = [
    checkoutSuccess
      ? { tone: "status" as const, text: dict.profile.checkoutSuccessBanner }
      : null,
    subscriptionCanceled
      ? { tone: "status" as const, text: dict.profile.subscriptionCanceledBanner }
      : null,
    subscriptionCancelError
      ? { tone: "alert" as const, text: dict.profile.subscriptionCancelErrorBanner }
      : null,
    billingNeedPremium
      ? { tone: "status" as const, text: dict.profile.billingNeedPremiumBanner }
      : null,
    billingPortalError
      ? { tone: "alert" as const, text: dict.profile.billingPortalErrorBanner }
      : null,
  ].filter((banner) => banner !== null);

  return (
    <div className="espace">
      <div className="espace-frame">
        <header className="espace-top">
          <Link href="/" className="espace-brand">
            {dict.profile.accountMark}
          </Link>
          <div className="espace-top-side">
            <ProfileMenuButton user={user} label={dict.profile.menuLabel} />
            <p className="espace-space-label">{dict.profile.spaceLabel}</p>
          </div>
        </header>
        <div className="espace-rule" />

        {banners.length > 0 ? (
          <div className="espace-banners">
            {banners.map((banner) => (
              <p
                key={banner.text}
                className="espace-banner"
                data-tone={banner.tone}
                role={banner.tone === "alert" ? "alert" : "status"}
              >
                {banner.text}
              </p>
            ))}
          </div>
        ) : null}

        <section className="espace-intro-block">
          <p className="espace-kicker">{dict.profile.spaceKicker}</p>
          <div className="espace-hero-row">
            <h1 className="espace-title">{dict.profile.spaceTitle}</h1>
            <p className="espace-intro">{dict.profile.spaceIntro}</p>
          </div>
        </section>

        <section className="espace-account" aria-labelledby="espace-account-title">
          <div className="espace-section-head">
            <h2 id="espace-account-title" className="espace-kicker">
              {dict.profile.accountSection}
            </h2>
            {fullName ? <p className="espace-section-note">{fullName}</p> : null}
          </div>
          <div className="espace-cards">
            <article className="espace-card espace-card-wine">
              <div className="espace-card-label-row">
                <p className="espace-kicker">{dict.profile.subscriptionLabel}</p>
                <span className="espace-badge">{dict.profile.planBadge}</span>
              </div>
              <div className="espace-value-block">
                <p className="espace-plan-value">
                  {isPremium ? dict.profile.planPremium : dict.profile.planFree}
                </p>
                <p className="espace-card-note">{dict.profile.planCaption}</p>
              </div>
            </article>

            <article className="espace-card espace-card-email">
              <p className="espace-kicker">{dict.profile.emailLabel}</p>
              <div className="espace-value-block">
                <p className="espace-email-value">{user.email}</p>
                <p className="espace-card-note">{dict.profile.emailCaption}</p>
              </div>
            </article>

            <article className="espace-card espace-card-quiz">
              <p className="espace-kicker">{dict.profile.quizLabel}</p>
              <div className="espace-value-block">
                <p className="espace-plan-value">{quizLabels[quizLevel]}</p>
                <ul className="espace-levels">
                  {QUIZ_LEVELS.map((level) => (
                    <li
                      key={level}
                      aria-current={level === quizLevel ? "true" : undefined}
                    >
                      {quizLabels[level]}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </div>
        </section>

        <section className="espace-collection" aria-labelledby="espace-collection-title">
          <h2 id="espace-collection-title" className="espace-kicker">
            {dict.profile.collectionSection}
          </h2>
          <div className="espace-links">
            <Link href="/degustation/history" className="espace-link">
              <div className="espace-link-top">
                <span className="espace-index">01</span>
                <span className="espace-arrow" aria-hidden>
                  ↗
                </span>
              </div>
              <div className="espace-link-copy">
                <h2>{dict.profile.tastingsTitle}</h2>
                <p>{dict.profile.tastingsBody}</p>
              </div>
            </Link>
            <Link href="/profil/favoris" className="espace-link">
              <div className="espace-link-top">
                <span className="espace-index">02</span>
                <span className="espace-arrow" aria-hidden>
                  ↗
                </span>
              </div>
              <div className="espace-link-copy">
                <h2>{dict.profile.favoritesTitle}</h2>
                <p>{dict.profile.favoritesBody}</p>
              </div>
            </Link>
          </div>
        </section>

        <section className="espace-manage">
          <div className="espace-rule" />
          <ProfileManageRow
            isPremium={isPremium}
            deleteContactEmail={getAccountDeleteEmail()}
            copy={{
              billingSection: dict.profile.billingSection,
              billingCaption: dict.profile.billingCaption,
              manageSubscription: dict.profile.manageSubscription,
              cancelCta: dict.profile.cancelCta,
              upgradeToPremium: dict.profile.upgradeToPremium,
              logout: dict.profile.logout,
              cancelSubscription: dict.profile.cancelSubscription,
              cancelSubscriptionConfirm: dict.profile.cancelSubscriptionConfirm,
              cancelSubscriptionWarning: dict.profile.cancelSubscriptionWarning,
              cancelSubscriptionKeep: dict.profile.cancelSubscriptionKeep,
              deleteAccount: dict.profile.deleteAccount,
              deleteDialogTitle: dict.profile.deleteAccountTitle,
              deleteDialogBody: dict.profile.deleteAccountBody,
              deleteDialogEmailCta: dict.profile.deleteAccountEmailCta,
              deleteDialogAck: dict.profile.deleteAccountAck,
            }}
          />
        </section>
      </div>
    </div>
  );
}
