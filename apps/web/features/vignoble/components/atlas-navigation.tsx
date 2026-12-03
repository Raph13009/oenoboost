"use client";

import Link from "next/link";
import { useState } from "react";
import { PaywallModal } from "@/components/shared/paywall-modal";
import type { Locale } from "@/lib/i18n/config";

export function AtlasNavigation({
  locale,
  isMember,
}: {
  locale: Locale;
  isMember: boolean;
}) {
  const fr = locale === "fr";
  const [open, setOpen] = useState(false);
  return (
    <header className="atlas-navigation">
      <Link href="/" className="atlas-brand">
        OenoBoost<small>{fr ? "L’atlas du vin" : "The wine atlas"}</small>
      </Link>
      <nav aria-label={fr ? "Navigation de l’atlas" : "Atlas navigation"}>
        <Link aria-current="page" href="/vignoble">
          {fr ? "Explorer" : "Explore"}
        </Link>
        <Link href="/vignoble/aop">Appellations</Link>
        <Link href="/cepages">{fr ? "Cépages" : "Grapes"}</Link>
        <Link href="/sols">{fr ? "Les sols" : "Soils"}</Link>
      </nav>
      {isMember ? (
        <Link className="atlas-premium" href="/profil">
          {fr ? "Mon espace" : "My account"} ↗
        </Link>
      ) : (
        <button
          className="atlas-premium"
          type="button"
          onClick={() => setOpen(true)}
        >
          {fr ? "Découvrir Premium" : "Discover Premium"} ↗
        </button>
      )}
      <PaywallModal open={open} onOpenChange={setOpen} />
    </header>
  );
}
