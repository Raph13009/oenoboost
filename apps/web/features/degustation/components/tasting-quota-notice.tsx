import Link from "next/link";
import { GrapePremiumButton } from "@/features/cepages/components/grape-premium-button";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";

export function TastingQuotaNotice({ copy }: { copy: Dictionary["degustation"]["quota"] }) {
  return (
    <section
      aria-labelledby="tasting-quota-title"
      className="mx-auto my-6 w-full max-w-xl rounded-lg border border-[#e7e0d7] bg-[#f8f5ef] px-6 py-7 text-center text-[#3b2c2b] sm:px-8"
    >
      <h2 id="tasting-quota-title" className="font-heading text-2xl">{copy.title}</h2>
      <p className="mt-3 text-sm leading-relaxed">{copy.description}</p>
      <GrapePremiumButton className="mt-5 inline-flex min-h-11 items-center rounded-md bg-[#752e42] px-5 text-sm font-medium text-white hover:opacity-90">
        {copy.premium}
      </GrapePremiumButton>
      <Link href="/degustation/history" className="mx-auto mt-3 block w-fit text-sm text-[#752e42] underline underline-offset-4">
        {copy.history}
      </Link>
    </section>
  );
}
