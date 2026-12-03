import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getServerLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getGrapeExamples, getGrapes } from "@/features/cepages/queries/grapes.queries";
import { GrapeTypeEntry } from "@/features/cepages/components/grape-type-entry";
import { GrapesList } from "@/features/cepages/components/grapes-list";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoritedContentIds } from "@/features/favorites/queries/favorites.queries";

type Props = {
  searchParams?: Promise<{ type?: string }>;
};

export default async function CepagesPage({ searchParams }: Props) {
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  const qp = (await searchParams) ?? {};
  const type =
    qp.type === "red" || qp.type === "white"
      ? (qp.type as "red" | "white")
      : undefined;

  const fr = locale === "fr";

  if (!type) {
    const examples = await getGrapeExamples(locale);
    return (
      <>
        <header className="cepages-intro">
          <div>
            <p className="cepages-kicker">{fr ? "L’encyclopédie des cépages" : "The grape encyclopedia"}</p>
            <h1>{fr ? <>À chaque couleur,<br />un nouvel univers.</> : <>Each colour,<br />a world of its own.</>}</h1>
          </div>
          <p>{fr ? "Des grands classiques aux découvertes inattendues, apprenez à reconnaître ce qui rend chaque cépage unique." : "From classic grapes to unexpected finds, discover what makes each variety unique."}</p>
        </header>
        <GrapeTypeEntry locale={locale} examples={examples} />
        <section className="cepages-entry-guide">
          <div>
            <h2>{fr ? "Comprendre un cépage, simplement." : "Get to know a grape."}</h2>
            <p>{fr ? "Envie d’aller plus loin ? Origines, terroirs et culture vous attendent avec Premium." : "Explore origins, terroirs and growing practices with Premium."}</p>
          </div>
          <div className="cepages-entry-step">
            <span aria-hidden="true">01</span>
            <p>{fr ? "Choisissez une couleur" : "Choose a colour"}</p>
            <small>{fr ? "Votre porte d’entrée dans le vignoble." : "Your starting point in the vineyard."}</small>
          </div>
          <div className="cepages-entry-step">
            <span aria-hidden="true">02</span>
            <p>{fr ? "Explorez son profil" : "Explore its profile"}</p>
            <small>{fr ? "Un radar gratuit, pour aller à l’essentiel." : "A free chart for the essentials."}</small>
          </div>
        </section>
      </>
    );
  }

  const grapes = await getGrapes(type);

  const user = await getCurrentUser();
  const favIds = user
    ? await getFavoritedContentIds(user.id)
    : { grapeIds: new Set<string>(), aopIds: new Set<string>() };

  return (
    <div className="cepages-catalog">
      <p className="cepages-crumb">
        <Link href="/cepages">{fr ? "Cépages" : "Grapes"}</Link>
        <span aria-hidden="true">/</span>
        {type === "red" ? dict.cepages.red : dict.cepages.white}
      </p>
      <header className="cepages-catalog-heading">
        <div>
          <h1>{type === "red" ? (fr ? "Les cépages rouges" : dict.cepages.redGrapes) : (fr ? "Les cépages blancs" : dict.cepages.whiteGrapes)}</h1>
          <p>{fr ? "Des personnalités singulières, une infinité de nuances." : "Distinct personalities and an abundance of nuance."}</p>
        </div>
        <Link href="/cepages" className="cepages-outline">
          {fr ? "Changer de couleur" : "Change colour"}
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </header>
      <GrapesList
        grapes={grapes.map((grape) => ({
          id: grape.id,
          slug: grape.slug,
          name_fr: grape.name_fr,
          name_en: grape.name_en,
          title: (locale === "en" ? grape.profile_copy_en?.title : null) ?? grape.profile_copy_fr?.title,
          aromas: (locale === "en" ? grape.profile_copy_en?.aromas : null) ?? grape.profile_copy_fr?.aromas,
          regions: grape.is_premium && user?.plan !== "premium"
            ? null
            : locale === "fr" ? grape.production_regions_fr : grape.production_regions_en,
        }))}
        type={type}
        locale={locale}
        labels={{
          searchPlaceholder: dict.cepages.searchPlaceholder,
          allRegions: dict.cepages.allRegions,
        }}
        favoriteList={{
          favoritedIds: [...favIds.grapeIds],
          isLoggedIn: !!user,
          favoriteLabels: {
            favoriteAria: dict.cepages.favoriteAddAria,
            unfavoriteAria: dict.cepages.favoriteRemoveAria,
            addedToast: dict.cepages.favoriteAddedToast,
            removedToast: dict.cepages.favoriteRemovedToast,
            authModal: {
              title: dict.cepages.favoriteAuthTitle,
              body: dict.cepages.favoriteAuthBody,
              login: dict.cepages.favoriteAuthLogin,
              register: dict.cepages.favoriteAuthRegister,
            },
            premiumLimit: {
              title: dict.favorites.premiumLimitTitle,
              body: dict.favorites.premiumLimitBody,
              acknowledge: dict.favorites.premiumLimitAck,
            },
          },
        }}
      />
    </div>
  );
}
