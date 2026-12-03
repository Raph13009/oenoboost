import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";

export function GrapeTypeEntry({
  locale,
  examples,
}: {
  locale: Locale;
  examples: Record<"red" | "white", string[]>;
}) {
  const fr = locale === "fr";
  const colors = [
    {
      id: "red",
      label: fr ? "Rouge" : "Red",
      group: fr ? "Cépages rouges" : "Red grapes",
      introduction: fr
        ? "Un tour d’horizon des cépages qui font le vin rouge."
        : "An overview of the varieties behind red wine.",
    },
    {
      id: "white",
      label: fr ? "Blanc" : "White",
      group: fr ? "Cépages blancs" : "White grapes",
      introduction: fr
        ? "Des cépages incontournables aux découvertes plus confidentielles."
        : "From familiar favourites to lesser-known discoveries.",
    },
  ] as const;

  return (
    <div className="cepages-color-grid">
      {colors.map(({id, label, group, introduction}, index) => (
        <article className="cepages-color" data-color={id} key={id}>
          <p className="cepages-kicker">0{index + 1} / {group}</p>
          <h2>{label}</h2>
          <p>{introduction}</p>
          <div className="cepages-color-action">
            {examples[id].length > 0 && <p>{examples[id].join(" · ")}</p>}
            <Link href={`/cepages?type=${id}`}>
              {fr ? `Explorer les ${group.toLowerCase()}` : `Explore ${group.toLowerCase()}`}
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
