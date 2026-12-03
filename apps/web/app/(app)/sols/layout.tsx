import { EncyclopediaShell } from "@/components/shared/encyclopedia-shell";
import "@/features/sols/components/soils.css";

export default function SoilsLayout({ children }: { children: React.ReactNode }) {
  return <EncyclopediaShell section="sols">{children}</EncyclopediaShell>;
}
