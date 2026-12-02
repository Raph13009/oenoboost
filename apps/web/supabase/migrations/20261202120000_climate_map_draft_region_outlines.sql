-- Climate coverage uses existing region outlines regardless of whether the region
-- fiche is still in draft. Archived and deleted regions remain excluded.

create or replace function public.get_climate_map_geojson()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(
    jsonb_build_object(
      'type', 'FeatureCollection',
      'features', coalesce(
        (
          select jsonb_agg(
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
                  select coalesce(jsonb_agg(ct2.slug order by ct2.carousel_order), '[]'::jsonb)
                  from public.climate_wine_region_link l2
                  join public.climate_types ct2 on ct2.id = l2.climate_id
                  where l2.region_id = wr.id
                    and l2.is_primary = false
                    and ct2.deleted_at is null
                    and ct2.status = 'published'
                )
              ),
              'geometry', wr.geojson
            )
            order by wr.map_order nulls last, wr.name_fr
          )
          from public.wine_regions wr
          join public.climate_wine_region_link l
            on l.region_id = wr.id and l.is_primary = true
          join public.climate_types ct
            on ct.id = l.climate_id
          where wr.deleted_at is null
            and wr.status in ('draft', 'published')
            and wr.geojson is not null
            and ct.deleted_at is null
            and ct.status = 'published'
        ),
        '[]'::jsonb
      )
    ),
    jsonb_build_object('type', 'FeatureCollection', 'features', '[]'::jsonb)
  );
$$;
