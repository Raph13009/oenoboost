import { VinificationShell } from "@/features/vinification/components/vinification-shell";

export default function VinificationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <VinificationShell>{children}</VinificationShell>;
}
