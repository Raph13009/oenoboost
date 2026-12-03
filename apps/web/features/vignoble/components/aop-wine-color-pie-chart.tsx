import type { Locale } from "@/lib/i18n/config";
import {
  buildConicGradient,
  WINE_COLOR_ORDER,
  type WineColorBreakdown,
  type WineColorKey,
} from "../lib/wine-color-breakdown";

const SEGMENT_COLORS: Record<WineColorKey, string> = {
  red: "#7c2536",
  rose: "#dda89e",
  white: "#8a9a7b",
  sparkling: "#d2b776",
  liqueur: "#9e7146",
};

export type AopWineColorPieChartLabels = Record<WineColorKey, string>;

type Props = {
  breakdown: WineColorBreakdown;
  labels: AopWineColorPieChartLabels;
  locale: Locale;
  title: string;
  source?: string;
};

export function AopWineColorPieChart({
  breakdown,
  labels,
  locale,
  title,
  source,
}: Props) {
  const segments = WINE_COLOR_ORDER.map((key) => ({
    key,
    value: breakdown[key],
  })).filter((segment) => segment.value > 0);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const normalized = Object.fromEntries(
    WINE_COLOR_ORDER.map((key) => [key, (breakdown[key] / total) * 100]),
  ) as WineColorBreakdown;
  const gradient = buildConicGradient(normalized, SEGMENT_COLORS, 0);
  const format = new Intl.NumberFormat(locale, { style: "percent" });

  return (
    <section className="aop-chart">
      <h3>{title}</h3>
      <p className="aop-chart-caption">
        {locale === "fr"
          ? "Répartition de la production · en %"
          : "Share of production · in %"}
      </p>
      <div className="aop-chart-body">
        <div
          className="aop-chart-ring"
          style={{ background: gradient }}
          aria-hidden="true"
        >
          <div className="aop-chart-center">
            <strong>{total}</strong>
            <span>
              {locale === "fr" ? "% de production" : "% of production"}
            </span>
          </div>
        </div>
        <ul className="aop-chart-legend">
          {segments.map(({ key, value }) => (
            <li key={key}>
              <span
                aria-hidden="true"
                style={{ backgroundColor: SEGMENT_COLORS[key] }}
              />
              <span>{labels[key]}</span>
              <strong>{format.format(value / 100)}</strong>
            </li>
          ))}
        </ul>
      </div>
      {source && <p className="aop-footnote">{source}</p>}
    </section>
  );
}
