import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";
import { ClimateDetail } from "@/features/climat/components/climate-detail";
import { isClimateFavorited } from "@/features/climat/queries/climate-favorites.queries";
import {
  getClimateBySlug,
  getClimateProfileCopy,
  getClimateProfilePosition,
  getRelatedGrapesForClimate,
  getRelatedRegionsForClimate,
} from "@/features/climat/queries/climat.queries";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ from?: string }>;
};

export default async function ClimateDetailPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const qp = (await searchParams) ?? {};
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);

  const climate = await getClimateBySlug(slug);
  if (!climate) notFound();

  const user = await getCurrentUser();
  const locked = climate.is_premium && user?.plan !== "premium";
  const [relatedRegions, relatedGrapes, initialFavorited, copy, position] = await Promise.all([
    locked ? [] : getRelatedRegionsForClimate(climate.id),
    locked ? [] : getRelatedGrapesForClimate(climate.id),
    user ? isClimateFavorited(user.id, climate.id) : false,
    locked ? {} : getClimateProfileCopy(climate.id),
    getClimateProfilePosition(climate.id),
  ]);

  const isFromFavorites = qp.from === "favorites";
  const backHref = isFromFavorites ? "/profil/favoris" : "/climat";
  const backLabel = isFromFavorites
    ? dict.favorites.backToFavorites
    : locale === "fr" ? "Tous les climats" : "All climates";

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
        {isFromFavorites ? (
          <Link
            href="/climat"
            className="inline-flex items-center justify-center rounded-full bg-wine px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-wine/90"
          >
            {dict.climat.viewAllClimates}
          </Link>
        ) : null}
      </div>

      <ClimateDetail
        locale={locale}
        climate={climate}
        relatedRegions={relatedRegions}
        relatedGrapes={relatedGrapes}
        emptyRegionsLabel={dict.climat.noRelatedRegions}
        emptyGrapesLabel={dict.climat.noRelatedGrapes}
        locked={locked}
        copy={copy}
        position={position}
        backHref={backHref}
        backLabel={backLabel}
        favorite={{
          climateId: climate.id,
          climateSlug: climate.slug,
          initialFavorited,
          isLoggedIn: !!user,
        }}
        favoriteLabels={{
          favoriteAria: dict.climat.favoriteAddAria,
          unfavoriteAria: dict.climat.favoriteRemoveAria,
          addedToast: dict.climat.favoriteAddedToast,
          removedToast: dict.climat.favoriteRemovedToast,
          authModal: {
            title: dict.climat.favoriteAuthTitle,
            body: dict.climat.favoriteAuthBody,
            login: dict.climat.favoriteAuthLogin,
            register: dict.climat.favoriteAuthRegister,
          },
          premiumLimit: {
            title: dict.favorites.premiumLimitTitle,
            body: dict.favorites.premiumLimitBody,
            acknowledge: dict.favorites.premiumLimitAck,
          },
        }}
        labels={{
          definition: dict.climat.definition,
          characteristics: dict.climat.characteristics,
          temperatureAmplitude: dict.climat.temperatureAmplitude,
          rainfall: dict.climat.rainfall,
          sunshine: dict.climat.sunshine,
          frostHailRisk: dict.climat.frostHailRisk,
          vineWineImpact: dict.climat.vineWineImpact,
          relatedRegions: dict.climat.relatedRegions,
          relatedGrapes: dict.climat.relatedGrapes,
          primaryBadge: dict.climat.primaryBadge,
          premiumBadge: dict.climat.premiumBadge,
        }}
      />
    </>
  );
}
