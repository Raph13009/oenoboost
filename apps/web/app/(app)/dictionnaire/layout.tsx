import { EncyclopediaShell } from "@/components/shared/encyclopedia-shell";

export default function DictionnaireLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EncyclopediaShell section="dictionnaire">{children}</EncyclopediaShell>;
}
