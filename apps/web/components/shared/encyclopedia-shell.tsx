import Link from "next/link";
import { EducationalProtectedLayout } from "@/components/shared/educational-protected-layout";
import { GrapePremiumButton } from "@/features/cepages/components/grape-premium-button";
import { getCurrentUser } from "@/lib/auth/session";
import { getServerLocale } from "@/lib/i18n/server";
import "@/features/cepages/components/cepages.css";

export async function EncyclopediaShell({
  children,
  section,
}: {
  children: React.ReactNode;
  section: "cepages" | "sols";
}) {
  const [locale, user] = await Promise.all([getServerLocale(), getCurrentUser()]);
  const fr = locale === "fr";
  return (
    <div className={section === "sols" ? "cepages soils" : "cepages"}>
      <header className="cepages-header cepages-shell">
        <Link href="/" className="cepages-brand">OenoBoost</Link>
        <nav className="cepages-nav" aria-label={fr ? "Navigation principale" : "Main navigation"}>
          <Link href="/">{fr ? "Découvrir" : "Discover"}</Link>
          <Link href="/cepages" aria-current={section === "cepages" ? "page" : undefined}>{fr ? "Cépages" : "Grapes"}</Link>
          <Link href="/vignoble">{fr ? "Régions" : "Regions"}</Link>
          {section === "sols" ? (
            <>
              <Link href="/climat">{fr ? "Climats" : "Climates"}</Link>
              <Link href="/sols" aria-current="page">{fr ? "Sols" : "Soils"}</Link>
            </>
          ) : (
            <Link href="/dictionnaire">{fr ? "Apprendre" : "Learn"}</Link>
          )}
        </nav>
        <div className="cepages-account">
          {user?.plan === "premium" ? (
            <Link href="/profil" className="cepages-wine">Premium</Link>
          ) : (
            <GrapePremiumButton className="cepages-wine">
              {fr ? "Découvrir Premium" : "Discover Premium"}
            </GrapePremiumButton>
          )}
          <Link href={user ? "/profil" : "/login"}>{fr ? "Mon espace" : "My account"}</Link>
        </div>
      </header>
      <div className="cepages-main cepages-shell">
        <EducationalProtectedLayout>{children}</EducationalProtectedLayout>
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
