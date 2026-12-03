/**
 * Shared publication / availability predicates for public catalogues and fiches.
 * Issue #41 — Draft/Archived are visible as greyed previews but not openable.
 */

export type PublishableStatus = {
  status?: string | null;
  deleted_at?: string | null;
};

/** Soft-deleted rows are never listed or opened publicly. */
export function isNotDeleted(row: PublishableStatus): boolean {
  return row.deleted_at == null;
}

export function isPublishedStatus(row: PublishableStatus): boolean {
  return isNotDeleted(row) && row.status === "published";
}

function hasText(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * AOP rows that only exist for geography (map) stay unavailable until editorial
 * fields are filled — even if CMS status is published.
 */
export function aopHasEditorialContent(row: {
  history_fr?: string | null;
  history_en?: string | null;
  colors_grapes_fr?: string | null;
  colors_grapes_en?: string | null;
  soils_description_fr?: string | null;
  soils_description_en?: string | null;
  climate_fr?: string | null;
  climate_en?: string | null;
  recognition_year?: number | null;
  producer_count?: number | null;
  production_volume_hl?: number | null;
  area_hectares?: number | null;
  wine_pct_red?: number | null;
  wine_pct_rose?: number | null;
  wine_pct_white?: number | null;
  wine_pct_sparkling?: number | null;
  wine_pct_liqueur?: number | null;
}): boolean {
  if (
    hasText(row.history_fr) ||
    hasText(row.history_en) ||
    hasText(row.colors_grapes_fr) ||
    hasText(row.colors_grapes_en) ||
    hasText(row.soils_description_fr) ||
    hasText(row.soils_description_en) ||
    hasText(row.climate_fr) ||
    hasText(row.climate_en)
  ) {
    return true;
  }

  const numericSignals = [
    row.recognition_year,
    row.producer_count,
    row.production_volume_hl,
    row.area_hectares,
    row.wine_pct_red,
    row.wine_pct_rose,
    row.wine_pct_white,
    row.wine_pct_sparkling,
    row.wine_pct_liqueur,
  ];
  return numericSignals.some((value) => typeof value === "number" && Number.isFinite(value));
}

export function isAopPubliclyAvailable(row: PublishableStatus & Parameters<typeof aopHasEditorialContent>[0]): boolean {
  return isPublishedStatus(row) && aopHasEditorialContent(row);
}
