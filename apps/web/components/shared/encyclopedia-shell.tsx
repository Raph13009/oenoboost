import Link from "next/link";
import { EducationalProtectedLayout } from "@/components/shared/educational-protected-layout";
import { getServerLocale } from "@/lib/i18n/server";
import "@/features/cepages/components/cepages.css";

export async function EncyclopediaShell({
  children,
  section,
  protectContent = true,
}: {
  children: React.ReactNode;
  section: "cepages" | "sols" | "climat" | "dictionnaire";
  protectContent?: boolean;
}) {
  const locale = await getServerLocale();
  const fr = locale === "fr";
  return (
    <div className={section === "cepages" || section === "dictionnaire" ? "cepages" : `cepages ${section === "sols" ? "soils" : "climate-profile-shell"}`}>
      <div className="cepages-main cepages-shell">
        {protectContent ? <EducationalProtectedLayout>{children}</EducationalProtectedLayout> : children}
      </div>
      <footer className="cepages-footer">
        <div className="cepages-shell">
          <Link href="/" className="cepages-brand">OenoBoost</Link>
          <nav aria-label={fr ? "Liens de pied de page" : "Footer links"}>
            <Link href="/#home-intro-title">{fr ? "À propos" : "About"}</Link>
            <Link href="/mentions-legales">Contact</Link>
            <Link href="/mentions-legales">{fr ? "Mentions légales" : "Legal notice"}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
