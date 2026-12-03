import Link from "next/link";
import { EducationalProtectedLayout } from "@/components/shared/educational-protected-layout";
import { GrapePremiumButton } from "@/features/cepages/components/grape-premium-button";
import { getCurrentUser } from "@/lib/auth/session";
import { getServerLocale } from "@/lib/i18n/server";
import "./vinification-fiche.css";

export async function VinificationShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locale, user] = await Promise.all([getServerLocale(), getCurrentUser()]);
  const fr = locale === "fr";

  return (
    <div className="vinification-fiche">
      <header className="vf-header vf-shell">
        <Link href="/" className="vf-brand">
          Oenoboost
        </Link>
        <nav className="vf-nav" aria-label={fr ? "Navigation principale" : "Main navigation"}>
          <Link href="/">{fr ? "Découvrir" : "Discover"}</Link>
          <Link href="/cepages">{fr ? "Cépages" : "Grapes"}</Link>
          <Link href="/vignoble">{fr ? "Régions" : "Regions"}</Link>
          <Link href="/vinification" aria-current="page">
            {fr ? "Vinification" : "Winemaking"}
          </Link>
        </nav>
        <div className="vf-account">
          {user?.plan === "premium" ? (
            <Link href="/profil" className="vf-premium">
              Premium
            </Link>
          ) : (
            <GrapePremiumButton className="vf-premium">
              {fr ? "Découvrir Premium" : "Discover Premium"}
            </GrapePremiumButton>
          )}
          <Link href={user ? "/profil" : "/login"}>
            {fr ? "Mon espace" : "My account"}
          </Link>
        </div>
      </header>

      <div className="vf-shell vf-main">
        <EducationalProtectedLayout>{children}</EducationalProtectedLayout>
      </div>

      <footer className="vf-footer">
        <div className="vf-footer-inner vf-shell">
          <Link href="/" className="vf-brand">
            Oenoboost
          </Link>
          <nav aria-label={fr ? "Liens de pied de page" : "Footer links"}>
            <Link href="/#home-intro-title">{fr ? "À propos" : "About"}</Link>
            <span aria-hidden="true">·</span>
            <Link href="/mentions-legales">Contact</Link>
            <span aria-hidden="true">·</span>
            <Link href="/mentions-legales">
              {fr ? "Mentions légales" : "Legal notice"}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
