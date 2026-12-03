import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getServerLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { isGrapeFavorited } from "@/features/cepages/queries/favorites.queries";
import {
  getEmblematicAopsForGrape,
  getGrapeBySlug,
} from "@/features/cepages/queries/grapes.queries";
import { GrapeDetail } from "@/features/cepages/components/grape-detail";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ from?: string }>;
};

export default async function GrapeDetailPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const qp = (await searchParams) ?? {};
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  const grape = await getGrapeBySlug(slug);

  if (!grape) notFound();

  const user = await getCurrentUser();
  const locked = grape.is_premium && user?.plan !== "premium";
  const [initialFavorited, emblematicAops] = await Promise.all([
    user ? isGrapeFavorited(user.id, grape.id) : Promise.resolve(false),
    locked ? Promise.resolve([]) : getEmblematicAopsForGrape(grape.id),
  ]);

  const isFromFavorites = qp.from === "favorites";
  const category = grape.type === "red" || grape.type === "white" ? grape.type : null;
  const backHref = isFromFavorites
    ? "/profil/favoris"
    : category ? `/cepages?type=${category}` : "/cepages";
  const fr = locale === "fr";
  const backLabel = isFromFavorites ? dict.favorites.backToFavorites
    : category === "red" ? (fr ? "Tous les cépages rouges" : "All red grapes")
    : category === "white" ? (fr ? "Tous les cépages blancs" : "All white grapes")
    : dict.cepages.backToGrapes;

  return (
    <>
      <div className="cepages-back">
        <Link
          href={backHref}
          className="cepages-back-link"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          {backLabel}
        </Link>
        {isFromFavorites && (
          <Link
            href="/cepages"
            className="inline-flex items-center justify-center rounded-full bg-wine px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-wine/90"
          >
            {dict.cepages.viewAllGrapes}
          </Link>
        )}
      </div>

      <GrapeDetail
        grape={grape}
        locale={locale}
        emblematicAops={emblematicAops}
        locked={locked}
        backHref={backHref}
        backLabel={backLabel}
        loginHref={`/login?next=${encodeURIComponent(`/cepages/${grape.slug}`)}`}
        favorite={{
          grapeId: grape.id,
          grapeSlug: grape.slug,
          initialFavorited,
          isLoggedIn: !!user,
        }}
        favoriteLabels={{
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
        }}
        labels={{
          origin: dict.cepages.origin,
          characteristics: dict.cepages.characteristics,
          tasting: dict.cepages.tasting,
          productionRegions: dict.cepages.productionRegions,
          crossings: dict.cepages.crossings,
          emblematicWines: dict.cepages.emblematicWines,
          grapeGlobe: dict.cepages.grapeGlobe,
          mapUnavailable: dict.cepages.mapUnavailable,
          profileTitle: dict.cepages.profileTitle,
          radarAcidity: dict.cepages.radarAcidity,
          radarBody: fr ? "Puissance" : "Body",
          radarAromaticIntensity: dict.cepages.radarAromaticIntensity,
          radarTannins: dict.cepages.radarTannins,
          radarAlcoholPotential: fr ? "Potentiel alcool" : dict.cepages.radarAlcoholPotential,
          red: dict.cepages.red,
          white: dict.cepages.white,
          rose: dict.cepages.rose,
        }}
      />
    </>
  );
}
