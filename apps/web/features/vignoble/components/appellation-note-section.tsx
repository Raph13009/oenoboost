"use client";

import { ChevronDown } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import { FavoritesAuthModal } from "@/components/shared/favorites-auth-modal";
import { PaywallModal } from "@/components/shared/paywall-modal";
import { SimpleToast } from "@/components/shared/simple-toast";
import { saveAopNoteAction } from "@/features/vignoble/actions/aop-note-actions";
import { buildAopDetailHref } from "@/features/vignoble/lib/aop-slug";

export type AppellationNoteLabels = {
  title: string;
  placeholder: string;
  save: string;
  savedToast: string;
  emptyHint: string;
  lockedAuthTitle: string;
  lockedAuthBody: string;
  lockedPremiumTitle: string;
  lockedPremiumBody: string;
  unlockCta: string;
  authModal: {
    title: string;
    body: string;
    login: string;
    register: string;
  };
};

type Props = {
  aopId: number;
  regionSlug: string;
  aopSlug: string;
  subregionSlug: string;
  initialBody: string;
  isLoggedIn: boolean;
  userPlan: "free" | "premium";
  labels: AppellationNoteLabels;
};

export function AppellationNoteSection({
  aopId,
  regionSlug,
  aopSlug,
  subregionSlug,
  initialBody,
  isLoggedIn,
  userPlan,
  labels,
}: Props) {
  const canEdit = isLoggedIn && userPlan === "premium";
  const [body, setBody] = useState(initialBody);
  const [savedBody, setSavedBody] = useState(initialBody);
  const [seenInitial, setSeenInitial] = useState(initialBody);
  if (initialBody !== seenInitial) {
    setSeenInitial(initialBody);
    setBody(initialBody);
    setSavedBody(initialBody);
  }

  const [authOpen, setAuthOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dirty = body.trim() !== savedBody.trim();

  const returnPath = useMemo(
    () =>
      buildAopDetailHref(regionSlug, aopSlug, {
        from: "map",
        subregion: subregionSlug || undefined,
      }),
    [regionSlug, aopSlug, subregionSlug],
  );

  const loginHref = `/login?next=${encodeURIComponent(returnPath)}`;
  const registerHref = `/signup?next=${encodeURIComponent(returnPath)}`;

  const handleLockedClick = () => {
    if (!isLoggedIn) {
      setAuthOpen(true);
      return;
    }
    setPaywallOpen(true);
  };

  const handleSave = () => {
    if (!canEdit) {
      handleLockedClick();
      return;
    }

    startTransition(async () => {
      const res = await saveAopNoteAction(aopId, body, [
        `/vignoble/${regionSlug}/${aopSlug}`,
      ]);
      if (!res.ok) {
        if (res.code === "unauthorized") setAuthOpen(true);
        else if (res.code === "premium_required") setPaywallOpen(true);
        else setToast(res.error);
        return;
      }
      setBody(res.body);
      setSavedBody(res.body);
      setToast(labels.savedToast);
    });
  };

  return (
    <details className="aop-notes">
      <summary>
        <span>{labels.title}</span>
        <ChevronDown aria-hidden="true" size={18} />
      </summary>

      {canEdit ? (
        <div className="aop-notes-editor" data-allow-copy>
          <textarea
            aria-label={labels.title}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={labels.placeholder}
            rows={4}
            maxLength={5000}
            disabled={isPending}
          />
          <div className="aop-notes-actions">
            {!body.trim() && !dirty && <p>{labels.emptyHint}</p>}
            <button
              type="button"
              className="aop-button aop-primary"
              disabled={isPending || !dirty}
              onClick={handleSave}
            >
              {labels.save}
            </button>
          </div>
        </div>
      ) : (
        <div className="aop-notes-editor">
          <p className="aop-serif text-xl">
            {!isLoggedIn ? labels.lockedAuthTitle : labels.lockedPremiumTitle}
          </p>
          <p className="text-sm">
            {!isLoggedIn ? labels.lockedAuthBody : labels.lockedPremiumBody}
          </p>
          <button
            type="button"
            className="aop-button aop-primary self-start"
            onClick={handleLockedClick}
          >
            {labels.unlockCta}
          </button>
        </div>
      )}

      <FavoritesAuthModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        copy={labels.authModal}
        loginHref={loginHref}
        registerHref={registerHref}
      />
      <PaywallModal open={paywallOpen} onOpenChange={setPaywallOpen} />
      <SimpleToast message={toast} onDismiss={() => setToast(null)} />
    </details>
  );
}
