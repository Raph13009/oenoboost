import type { Locale } from "@/lib/i18n/config";
import type { GrapeRadarValues } from "../lib/grape-radar";

const order = ["acidity", "alcoholPotential", "body", "tannins", "aromaticIntensity"] as const;
const rings = [0.2, 0.4, 0.6, 0.8, 1];
const center = { x: 290, y: 189 };
const radius = 138;

function point(scale: number, index: number) {
  const angle = -Math.PI / 2 + index * 2 * Math.PI / order.length;
  return { x: center.x + scale * radius * Math.cos(angle), y: center.y + scale * radius * Math.sin(angle) };
}

function polygon(scales: (number | null)[]) {
  return scales.map((scale, index) => {
    const { x, y } = point(scale ?? 0, index);
    return `${x},${y}`;
  }).join(" ");
}

export function GrapeProfileRadar({
  values,
  labels,
  title,
  locale,
}: {
  values: GrapeRadarValues;
  labels: Record<keyof GrapeRadarValues, string>;
  title: string;
  locale: Locale;
}) {
  const fr = locale === "fr";
  const scores = order.map((axis) => values[axis] === null ? null : Math.round(values[axis] * 5 / 8));
  const scales = scores.map((score) => score === null ? null : score / 5);
  const hasRadar = scores.some((score) => score !== null);
  const formatted = scores.map((score) => score === null ? "—" : `${score}/5`);
  const positions = [[290, 22], [513, 141], [414, 327], [165, 327], [78, 137]];

  return (
    <section className="cepages-radar" aria-label={title}>
      <div className="cepages-radar-heading">
        <h2>{title}</h2>
        <span className="cepages-kicker">{fr ? "Accès libre" : "Free access"}</span>
      </div>
      <div className="cepages-radar-graphic">
        <svg viewBox="0 0 580 340" aria-hidden="true">
          {rings.map((ring) => (
            <polygon key={ring} points={polygon(order.map(() => ring))} className="cepages-radar-grid" />
          ))}
          {order.map((axis, i) => {
            const tip = point(1, i);
            return <line key={axis} x1={center.x} y1={center.y} x2={tip.x} y2={tip.y} className="cepages-radar-grid" />;
          })}
          {hasRadar && <polygon points={polygon(scales)} className="cepages-radar-shape" />}
          {scales.map((scale, i) => {
            if (scale === null) return null;
            const dot = point(scale, i);
            return <circle key={order[i]} cx={dot.x} cy={dot.y} r="4" className="cepages-radar-dot" />;
          })}
          {order.map((axis, i) => {
            const [x, y] = positions[i];
            const side = i === 1 || i === 4;
            return (
              <text key={axis} x={x} y={y} textAnchor="middle">
                {labels[axis]}{side ? "" : ` · ${formatted[i]}`}
                {side && <tspan x={x} dy="22">{formatted[i]}</tspan>}
              </text>
            );
          })}
        </svg>
        <ul className="cepages-radar-legend sr-only max-[570px]:not-sr-only">
          {order.map((axis, i) => <li key={axis}>{labels[axis]} {formatted[i]}</li>)}
        </ul>
      </div>
      <p className="cepages-radar-note">
        {hasRadar
          ? (fr ? "Repères indicatifs sur 5 : le terroir et la vinification font varier le profil." : "Indicative scores out of 5. Terroir and winemaking can change the profile.")
          : (fr ? "Le profil sensoriel de ce cépage reste à renseigner." : "The sensory profile for this grape is yet to be filled in.")}
      </p>
    </section>
  );
}
