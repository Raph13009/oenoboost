"use client";

type SubregionListItem = {
  id: string;
  name: string;
};

type SubregionLegendProps = {
  kicker: string;
  items: SubregionListItem[];
  onPick: (id: string) => void;
};

export function SubregionLegend({
  kicker,
  items,
  onPick,
}: SubregionLegendProps) {
  if (!items.length) return null;

  return (
    <div className="atlas-subregions">
      <p className="atlas-kicker">{kicker}</p>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => onPick(item.id)}>
              {item.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
