"use client";

import { Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { MobileMenu } from "@/components/shared/mobile-menu";
import { SimpleToast } from "@/components/shared/simple-toast";
import { buildRightsMailto } from "@/content/legal";
import { signOutAction } from "@/features/auth/actions";
import {
  cancelCurrentSubscriptionAction,
  createPremiumCheckoutSession,
  openBillingPortalAction,
} from "@/features/billing/actions/billing-actions";
import type { CurrentUser } from "@/lib/auth/session";
import enDict from "@/lib/i18n/dictionaries/en";
import frDict from "@/lib/i18n/dictionaries/fr";
import { useLocale } from "@/lib/i18n/locale-context";
import { cn } from "@/lib/utils";

type ManageCopy = {
  billingSection: string;
  billingCaption: string;
  manageSubscription: string;
  cancelCta: string;
  upgradeToPremium: string;
  logout: string;
  cancelSubscription: string;
  cancelSubscriptionConfirm: string;
  cancelSubscriptionWarning: string;
  cancelSubscriptionKeep: string;
  deleteAccount: string;
  deleteDialogTitle: string;
  deleteDialogBody: string;
  deleteDialogEmailCta: string;
  deleteDialogAck: string;
};

export function ProfileMenuButton({
  user,
  label,
}: {
  user: CurrentUser;
  label: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="espace-menu"
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>
      <MobileMenu open={open} onOpenChange={setOpen} user={user} />
    </>
  );
}

export function ProfileManageRow({
  copy,
  deleteContactEmail,
  isPremium,
}: {
  copy: ManageCopy;
  deleteContactEmail: string;
  isPremium: boolean;
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const paywall = locale === "en" ? enDict.paywall : frDict.paywall;
  const common = locale === "en" ? enDict.common : frDict.common;

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const bodyWithEmail = copy.deleteDialogBody.replace(
    "{{email}}",
    deleteContactEmail,
  );
  const deleteMailto = buildRightsMailto("delete");

  const handleUpgrade = useCallback(() => {
    startTransition(async () => {
      const result = await createPremiumCheckoutSession("/profil");
      if (result.ok) {
        window.location.assign(result.url);
        return;
      }
      switch (result.code) {
        case "AUTH_REQUIRED":
          router.push("/login?next=%2Fprofil");
          setToast(paywall.checkoutLoginRequired);
          break;
        case "ALREADY_PREMIUM":
        case "ALREADY_SUBSCRIBED":
          setToast(paywall.checkoutAlreadyPremium);
          router.refresh();
          break;
        case "CONFIG":
          setToast(paywall.checkoutConfig);
          break;
        default:
          setToast(paywall.checkoutError);
      }
    });
  }, [paywall, router]);

  return (
    <>
      <div className="espace-manage-row">
        <div>
          <p className="espace-kicker">{copy.billingSection}</p>
          {isPremium ? (
            <form action={openBillingPortalAction}>
              <button
                type="submit"
                className="espace-manage-caption"
                aria-label={copy.manageSubscription}
              >
                {copy.billingCaption}
              </button>
            </form>
          ) : (
            <p className="espace-manage-caption">{copy.billingCaption}</p>
          )}
          <div className="espace-quiet-row">
            <form action={signOutAction}>
              <button type="submit" className="espace-quiet">
                {copy.logout}
              </button>
            </form>
            <button
              type="button"
              className="espace-quiet"
              onClick={() => setDeleteOpen(true)}
            >
              {copy.deleteAccount}
            </button>
          </div>
        </div>

        {isPremium ? (
          <button
            type="button"
            className="espace-cta"
            onClick={() => setCancelOpen(true)}
          >
            {copy.cancelCta}
            <span aria-hidden>↗</span>
          </button>
        ) : (
          <button
            type="button"
            className="espace-cta"
            disabled={isPending}
            onClick={handleUpgrade}
          >
            {isPending ? common.loading : copy.upgradeToPremium}
            <span aria-hidden>↗</span>
          </button>
        )}
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>{copy.deleteDialogTitle}</DialogTitle>
          <DialogDescription className="whitespace-pre-line text-foreground/90">
            {bodyWithEmail}
          </DialogDescription>
          <div className="mt-2 flex flex-col gap-2">
            <a
              href={deleteMailto}
              className={cn(buttonVariants({ variant: "default" }), "w-full")}
            >
              {copy.deleteDialogEmailCta}
            </a>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setDeleteOpen(false)}
            >
              {copy.deleteDialogAck}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>{copy.cancelSubscriptionConfirm}</DialogTitle>
          <DialogDescription className="text-foreground/90">
            {copy.cancelSubscriptionWarning}
          </DialogDescription>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button type="button" variant="outline" onClick={() => setCancelOpen(false)}>
              {copy.cancelSubscriptionKeep}
            </Button>
            <form action={cancelCurrentSubscriptionAction}>
              <Button type="submit" className="w-full">
                {copy.cancelSubscription}
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      <SimpleToast message={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
