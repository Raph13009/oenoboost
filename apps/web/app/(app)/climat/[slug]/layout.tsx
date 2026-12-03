import { EncyclopediaShell } from "@/components/shared/encyclopedia-shell";
import "@/features/climat/components/climate-profile.css";

export default function ClimateProfileLayout({ children }: { children: React.ReactNode }) {
  return <EncyclopediaShell section="climat" protectContent={false}>{children}</EncyclopediaShell>;
}
