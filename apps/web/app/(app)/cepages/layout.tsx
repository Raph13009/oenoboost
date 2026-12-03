import { EncyclopediaShell } from "@/components/shared/encyclopedia-shell";

export default function CepagesLayout({ children }: { children: React.ReactNode }) {
  return <EncyclopediaShell section="cepages">{children}</EncyclopediaShell>;
}
