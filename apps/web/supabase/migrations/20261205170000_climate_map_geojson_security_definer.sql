-- /climat crashed in production after #51 revoked SELECT on climate_types:
-- get_climate_map_geojson() was SECURITY INVOKER and still joined climate_types.
-- Match AOP map RPCs: SECURITY DEFINER with a pinned search_path. Output stays
-- limited to published climate labels + draft/published region outlines.

CREATE OR REPLACE FUNCTION public.get_climate_map_geojson()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    jsonb_build_object(
      'type', 'FeatureCollection',
      'features', coalesce(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'type', 'Feature',
              'id', wr.id,
              'properties', jsonb_build_object(
                'region_id', wr.id,
                'region_slug', wr.slug,
                'region_name_fr', wr.name_fr,
                'region_name_en', wr.name_en,
                'climate_id', ct.id,
                'climate_slug', ct.slug,
                'climate_name_fr', ct.name_fr,
                'climate_name_en', ct.name_en,
                'color_hex', coalesce(ct.color_hex, wr.color_hex, '#888888'),
                'secondary_climate_slugs', (
                  SELECT coalesce(jsonb_agg(ct2.slug ORDER BY ct2.carousel_order), '[]'::jsonb)
                  FROM public.climate_wine_region_link l2
                  JOIN public.climate_types ct2 ON ct2.id = l2.climate_id
                  WHERE l2.region_id = wr.id
                    AND l2.is_primary = false
                    AND ct2.deleted_at IS NULL
                    AND ct2.status = 'published'
                )
              ),
              'geometry', wr.geojson
            )
            ORDER BY wr.map_order NULLS LAST, wr.name_fr
          )
          FROM public.wine_regions wr
          JOIN public.climate_wine_region_link l
            ON l.region_id = wr.id AND l.is_primary = true
          JOIN public.climate_types ct
            ON ct.id = l.climate_id
          WHERE wr.deleted_at IS NULL
            AND wr.status IN ('draft', 'published')
            AND wr.geojson IS NOT NULL
            AND ct.deleted_at IS NULL
            AND ct.status = 'published'
        ),
        '[]'::jsonb
      )
    ),
    jsonb_build_object('type', 'FeatureCollection', 'features', '[]'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION public.get_climate_map_geojson() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_climate_map_geojson() TO anon, authenticated, service_role;
