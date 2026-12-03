import Link from "next/link";
import { redirect } from "next/navigation";
import { GrapePremiumButton } from "@/features/cepages/components/grape-premium-button";
import { getTastingPageAccess } from "@/features/degustation/queries/tasting-access";
import { getTastingSheetByIdForUser } from "@/features/degustation/queries/tasting-sheets.queries";
import { ClearCompletedTastingDraft } from "@/features/degustation/tasting/tasting-flow-context";
import { getCurrentUser } from "@/lib/auth/session";

import { buttonVariants } from "@/components/ui/button-variants";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

type Props = {
  searchParams: Promise<{ id?: string }>;
};

export async function generateMetadata() {
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  return {
    title: `${dict.tastingFlow.successTitle} — OenoBoost`,
  };
}

export default async function TastingCompletePage({ searchParams }: Props) {
  const dict = await getDictionary(await getServerLocale());
  const t = dict.tastingFlow;
  const [{ id }, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (!user || !id || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    redirect("/degustation");
  }
  const [sheet, access] = await Promise.all([
    getTastingSheetByIdForUser(id, user.id),
    getTastingPageAccess(),
  ]);
  if (!sheet) redirect("/degustation");

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-8 px-4 py-12 text-center">
      <ClearCompletedTastingDraft sheetId={sheet.id} />
      <div className="space-y-3">
        <h1 className="font-heading text-2xl font-semibold text-wine sm:text-3xl">
          {t.successTitle}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground sm:text-base">
          {t.successBody}
        </p>
      </div>
      <div className="flex w-full max-w-sm flex-col gap-3">
        <Link
          href={`/degustation/history/${sheet.id}`}
          className={cn(
            buttonVariants({ variant: "default", size: "lg" }),
            "w-full bg-wine text-primary-foreground hover:opacity-90",
          )}
        >
          {dict.tastingHistory.viewSheet}
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "w-full",
            )}
          >
            {t.backHome}
          </Link>
          <Link
            href="/degustation"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "w-full",
            )}
          >
            {t.backDegustation}
          </Link>
          {access === "premium_required" ? (
            <GrapePremiumButton className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>
              {dict.degustation.quota.premium}
            </GrapePremiumButton>
          ) : access === "available" ? (
            <Link
              href="/degustation/vin/start"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
            >
              {t.newTasting}
            </Link>
          ) : null}
        </div>
        <Link
          href="/degustation/history"
          className="text-center text-sm font-medium text-wine underline-offset-4 hover:underline"
        >
          {dict.tastingHistory.title}
        </Link>
      </div>
    </div>
  );
}
