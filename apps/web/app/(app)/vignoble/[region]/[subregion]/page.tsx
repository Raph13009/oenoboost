import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getRegionBySlug } from "@/features/vignoble/queries/regions.queries";
import { getSubregionBySlug } from "@/features/vignoble/queries/subregions.queries";
import { getAppellations } from "@/features/vignoble/queries/appellations.queries";
import { AppellationCard } from "@/features/vignoble/components/appellation-card";
import { AppellationDetail } from "@/features/vignoble/components/appellation-detail";
import { getAopDetailByRegionAndSlug } from "@/features/vignoble/queries/aop-navigation.queries";
import {
  buildAopDetailHref,
  decodeRouteSlug,
} from "@/features/vignoble/lib/aop-slug";
import { isAppellationFavorited } from "@/features/vignoble/queries/aop-favorites.queries";
import { getFavoritedContentIds } from "@/features/favorites/queries/favorites.queries";
import { getServerLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getContent } from "@/lib/i18n/get-content";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getRelatedSoilsForAppellation,
  getSoilBySlug,
} from "@/features/sols/queries/soils.queries";
import { getRelatedGrapesForAppellation } from "@/features/cepages/queries/grapes.queries";
import {
  getDgcChildrenForParent,
  getDgcParentForChild,
} from "@/features/vignoble/queries/aop-dgc.queries";
import { getUserAopNote } from "@/features/vignoble/queries/aop-notes.queries";

type Props = {
  params: Promise<{ region: string; subregion: string }>;
  searchParams?: Promise<{
    from?: string;
    subregion?: string;
    listRegion?: string;
    listSubregion?: string;
    soilSlug?: string;
    dgc?: string;
  }>;
};

export default async function RegionSubregionOrAopPage({
  params,
  searchParams,
}: Props) {
  const { region: regionSlug, subregion: rawSlug } = await params;
  const slug = decodeRouteSlug(rawSlug);
  const qp = (await searchParams) ?? {};
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);

  const region = await getRegionBySlug(regionSlug);
  if (!region) notFound();

  // Some AOPs share their slug with a subregion (Bandol, Chablis, Cassis, …).
  // AOP links always carry a query param (`?subregion=` and/or `?from=`) while
  // subregion links are bare, so honor the link's intent instead of always
  // shadowing the AOP detail page with the subregion list.
  const prefersAopDetail = qp.subregion !== undefined || qp.from !== undefined;

  const subregion = await getSubregionBySlug(slug);
  const subregionMatches = Boolean(
    subregion && subregion.region_id === region.id,
  );
  const aop =
    subregionMatches && !prefersAopDetail
      ? null
      : await getAopDetailByRegionAndSlug(regionSlug, slug);

  if (subregion && subregion.region_id === region.id && !aop) {
    const appellations = await getAppellations(subregion.id);
    const subregionName = getContent(subregion, "name", locale);
    const user = await getCurrentUser();
    const favIds = user
      ? await getFavoritedContentIds(user.id)
      : { grapeIds: new Set<string>(), aopIds: new Set<string>() };

    const aopFavoriteLabels = {
      favoriteAria: dict.vignoble.favoriteAddAria,
      unfavoriteAria: dict.vignoble.favoriteRemoveAria,
      addedToast: dict.vignoble.favoriteAddedToast,
      removedToast: dict.vignoble.favoriteRemovedToast,
      authModal: {
        title: dict.vignoble.favoriteAuthTitle,
        body: dict.vignoble.favoriteAuthBody,
        login: dict.vignoble.favoriteAuthLogin,
        register: dict.vignoble.favoriteAuthRegister,
      },
      premiumLimit: {
        title: dict.favorites.premiumLimitTitle,
        body: dict.favorites.premiumLimitBody,
        acknowledge: dict.favorites.premiumLimitAck,
      },
    };

    return (
      <div className="flex flex-col gap-6">
        <div className="mt-4">
          <Link
            href={`/vignoble/${regionSlug}`}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-wine"
          >
            <ArrowLeft className="h-4 w-4" />
            {dict.vignoble.backToSubregions}
          </Link>

          <h1 className="mt-3 font-heading text-3xl font-semibold md:text-4xl">
            {subregionName}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {dict.vignoble.appellations}
          </p>
        </div>

        {appellations.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">
            {dict.common.empty}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {appellations.map((aop) => (
              <AppellationCard
                key={aop.id}
                appellation={aop}
                regionSlug={regionSlug}
                subregionSlug={subregion.slug}
                locale={locale}
                comingSoonLabel={dict.vignoble.aopComingSoon}
                initialFavorited={favIds.aopIds.has(String(aop.id))}
                isLoggedIn={!!user}
                favoriteLabels={aopFavoriteLabels}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!aop) notFound();

  // Child DGC → shared parent fiche (#9). Preserve entry context + highlight.
  const dgcParent = await getDgcParentForChild(aop.appellation.id);
  if (dgcParent?.region_slug && dgcParent.slug !== aop.appellation.slug) {
    redirect(
      buildAopDetailHref(dgcParent.region_slug, dgcParent.slug, {
        from: qp.from ?? "map",
        subregion: qp.subregion,
        listRegion: qp.listRegion,
        listSubregion: qp.listSubregion,
        soilSlug: qp.soilSlug,
        dgc: aop.appellation.slug,
      }),
    );
  }

  const user = await getCurrentUser();
  const initialAopFavorited = user
    ? await isAppellationFavorited(user.id, String(aop.appellation.id))
    : false;
  const canReadFull = aop.appellation.can_read_full;
  const [relatedSoils, relatedGrapes, dgcChildren] = canReadFull
    ? await Promise.all([
        getRelatedSoilsForAppellation(aop.appellation.id),
        getRelatedGrapesForAppellation(aop.appellation.id),
        getDgcChildrenForParent(aop.appellation.id),
      ])
    : [[], [], []];
  const userNote =
    user && user.plan === "premium"
      ? await getUserAopNote(user.id, aop.appellation.id)
      : null;

  const isFromFavorites = qp.from === "favorites";
  const isFromList = qp.from === "list";
  const isFromSoil = qp.from === "soil" && Boolean(qp.soilSlug);

  const soilForBack =
    isFromSoil && qp.soilSlug ? await getSoilBySlug(qp.soilSlug) : null;
  const soilBackDisplayName = soilForBack?.name_fr ?? qp.soilSlug ?? "";

  const backHref = (() => {
    if (isFromFavorites) return "/profil/favoris";
    if (isFromList) {
      const params = new URLSearchParams();
      if (qp.listRegion) params.set("region", qp.listRegion);
      if (qp.listSubregion) params.set("subregion", qp.listSubregion);
      const q = params.toString();
      return q ? `/vignoble/aop?${q}` : "/vignoble/aop";
    }
    if (isFromSoil && qp.soilSlug) {
      return `/sols/${encodeURIComponent(qp.soilSlug)}`;
    }
    if (qp.from === "map" && qp.subregion) {
      return `/vignoble?region=${regionSlug}&subregion=${qp.subregion}`;
    }
    // `aop.subregion` is best effort. Fall back to the region level when no
    // linked subregion is available so back navigation still works.
    return aop.subregion
      ? `/vignoble?region=${regionSlug}&subregion=${aop.subregion.slug}`
      : `/vignoble?region=${regionSlug}`;
  })();
  const backLabel = (() => {
    if (isFromFavorites) return dict.favorites.backToFavorites;
    if (isFromList) {
      return locale === "fr" ? "Retour à la liste" : "Back to list";
    }
    if (isFromSoil && soilBackDisplayName) {
      return dict.vignoble.backToSoilNamed.replace("{name}", soilBackDisplayName);
    }
    return dict.vignoble.backToMap;
  })();

  const showViewAllAopsCta =
    (!isFromList || isFromFavorites) && !isFromSoil;

  return (
    <div className="flex flex-col gap-6">
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
        {showViewAllAopsCta && (
          <Link
            href="/vignoble/aop"
            className="inline-flex items-center justify-center rounded-full bg-wine px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-wine/90"
          >
            {dict.vignoble.viewAllAops}
          </Link>
        )}
      </div>

      <AppellationDetail
        appellation={aop.appellation}
        locked={!canReadFull}
        locale={locale}
        userPlan={user?.plan === "premium" ? "premium" : "free"}
        favorite={{
          appellationId: String(aop.appellation.id),
          regionSlug: aop.region.slug,
          subregionSlug: aop.subregion?.slug ?? "",
          aopSlug: aop.appellation.slug,
          initialFavorited: initialAopFavorited,
          isLoggedIn: !!user,
        }}
        favoriteLabels={{
          favoriteAria: dict.vignoble.favoriteAddAria,
          unfavoriteAria: dict.vignoble.favoriteRemoveAria,
          addedToast: dict.vignoble.favoriteAddedToast,
          removedToast: dict.vignoble.favoriteRemovedToast,
          authModal: {
            title: dict.vignoble.favoriteAuthTitle,
            body: dict.vignoble.favoriteAuthBody,
            login: dict.vignoble.favoriteAuthLogin,
            register: dict.vignoble.favoriteAuthRegister,
          },
          premiumLimit: {
            title: dict.favorites.premiumLimitTitle,
            body: dict.favorites.premiumLimitBody,
            acknowledge: dict.favorites.premiumLimitAck,
          },
        }}
        relatedSoils={relatedSoils}
        relatedGrapes={relatedGrapes}
        soilLabels={{
          relatedSoils: dict.sols.relatedSoils,
          emptyRelatedSoils: dict.sols.noRelatedSoils,
        }}
        grapeLabels={{
          mainGrapes: dict.vignoble.mainGrapes,
          accessoryGrapes: dict.vignoble.accessoryGrapes,
          relatedSoilsPreview: dict.vignoble.relatedSoilsPreview,
          freePreviewTitle: dict.vignoble.freePreviewTitle,
        }}
        dgcChildren={dgcChildren}
        highlightedDgcSlug={qp.dgc ?? null}
        dgcLabels={{
          sectionTitle: dict.vignoble.dgcSectionTitle,
          areaLabel: dict.vignoble.hectares,
          emptyExplanation: dict.vignoble.dgcEmptyExplanation,
        }}
        note={{
          initialBody: userNote?.body ?? "",
          isLoggedIn: !!user,
          regionSlug: aop.region.slug,
          aopSlug: aop.appellation.slug,
          subregionSlug: aop.subregion?.slug ?? "",
        }}
        noteLabels={{
          title: dict.vignoble.noteTitle,
          placeholder: dict.vignoble.notePlaceholder,
          save: dict.vignoble.noteSave,
          savedToast: dict.vignoble.noteSavedToast,
          emptyHint: dict.vignoble.noteEmptyHint,
          lockedAuthTitle: dict.vignoble.noteLockedAuthTitle,
          lockedAuthBody: dict.vignoble.noteLockedAuthBody,
          lockedPremiumTitle: dict.vignoble.noteLockedPremiumTitle,
          lockedPremiumBody: dict.vignoble.noteLockedPremiumBody,
          unlockCta: dict.vignoble.noteUnlockCta,
          authModal: {
            title: dict.vignoble.noteAuthTitle,
            body: dict.vignoble.noteAuthBody,
            login: dict.vignoble.favoriteAuthLogin,
            register: dict.vignoble.favoriteAuthRegister,
          },
        }}
        wineColorLabels={{
          title: dict.vignoble.wineColorBreakdownTitle,
          red: dict.vignoble.wineColorRed,
          rose: dict.vignoble.wineColorRose,
          white: dict.vignoble.wineColorWhite,
          sparkling: dict.vignoble.wineColorSparkling,
          liqueur: dict.vignoble.wineColorLiqueur,
        }}
        climateTitle={dict.vignoble.climateTitle}
      />
    </div>
  );
}
