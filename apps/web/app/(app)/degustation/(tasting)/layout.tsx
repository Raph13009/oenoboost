import { redirect } from "next/navigation";
import { getTastingPageAccess } from "@/features/degustation/queries/tasting-access";
import { TastingFlowProvider } from "@/features/degustation/tasting/tasting-flow-context";

export default async function TastingExperienceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if ((await getTastingPageAccess()) !== "available") redirect("/degustation");

  return <TastingFlowProvider>{children}</TastingFlowProvider>;
}
