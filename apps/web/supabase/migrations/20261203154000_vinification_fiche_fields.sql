-- Issue #49: editorial fields for vinification hub cards + vertical timeline.
-- Non-destructive: add nullable columns only; seed coming-soon / accents for hub.

alter table public.vinification_types
  add column if not exists tagline_fr text,
  add column if not exists tagline_en text,
  add column if not exists blurb_fr text,
  add column if not exists blurb_en text,
  add column if not exists hero_title_fr text,
  add column if not exists hero_title_en text,
  add column if not exists reading_minutes integer,
  add column if not exists level_label_fr text,
  add column if not exists level_label_en text,
  add column if not exists accent_tone text not null default 'neutral',
  add column if not exists is_coming_soon boolean not null default false,
  add column if not exists show_on_hub boolean not null default true;

alter table public.vinification_steps
  add column if not exists phase_key text,
  add column if not exists phase_label_fr text,
  add column if not exists phase_label_en text,
  add column if not exists takeaway_fr text,
  add column if not exists takeaway_en text;

comment on column public.vinification_types.tagline_fr is 'Short card subtitle (CMS).';
comment on column public.vinification_types.blurb_fr is 'Card body copy (CMS).';
comment on column public.vinification_types.hero_title_fr is 'Optional detail-page H1; falls back to name.';
comment on column public.vinification_types.accent_tone is 'Hub card color: rouge|blanc|rose|champagne|neutral';
comment on column public.vinification_types.is_coming_soon is 'When true, hub card has no CTA and detail is unavailable.';
comment on column public.vinification_types.show_on_hub is 'When false, type is omitted from the hub grid.';
comment on column public.vinification_steps.phase_key is 'Phase group key for sticky tabs (e.g. recolte).';
comment on column public.vinification_steps.takeaway_fr is 'À RETENIR callout under the step.';

-- Hub presentation aligned with Figma lot 10 (rouge live; others coming soon).
update public.vinification_types
set
  accent_tone = 'rouge',
  is_coming_soon = false,
  show_on_hub = true,
  tagline_fr = coalesce(nullif(tagline_fr, ''), 'Macération & fermentation'),
  tagline_en = coalesce(nullif(tagline_en, ''), 'Maceration & fermentation'),
  blurb_fr = coalesce(nullif(blurb_fr, ''), 'La couleur et les tanins naissent du contact avec les peaux.'),
  blurb_en = coalesce(nullif(blurb_en, ''), 'Colour and tannins come from contact with the skins.'),
  hero_title_fr = coalesce(nullif(hero_title_fr, ''), 'Le vin rouge, du raisin à la bouteille.'),
  hero_title_en = coalesce(nullif(hero_title_en, ''), 'Red wine, from grape to bottle.'),
  reading_minutes = coalesce(reading_minutes, 5),
  level_label_fr = coalesce(nullif(level_label_fr, ''), 'Niveau découverte'),
  level_label_en = coalesce(nullif(level_label_en, ''), 'Beginner level'),
  carousel_order = 1
where slug = 'vin-rouge' and deleted_at is null;

update public.vinification_types
set
  accent_tone = 'blanc',
  is_coming_soon = true,
  show_on_hub = true,
  tagline_fr = coalesce(nullif(tagline_fr, ''), 'Pressurage direct'),
  tagline_en = coalesce(nullif(tagline_en, ''), 'Direct pressing'),
  blurb_fr = coalesce(nullif(blurb_fr, ''), 'La fraîcheur et les arômes au cœur de la vinification.'),
  blurb_en = coalesce(nullif(blurb_en, ''), 'Freshness and aromas at the heart of winemaking.'),
  carousel_order = 2
where slug = 'vin-blanc' and deleted_at is null;

update public.vinification_types
set
  accent_tone = 'rose',
  is_coming_soon = true,
  show_on_hub = true,
  tagline_fr = coalesce(nullif(tagline_fr, ''), 'Macération courte… mais pas que !'),
  tagline_en = coalesce(nullif(tagline_en, ''), 'Short maceration… and more'),
  blurb_fr = coalesce(nullif(blurb_fr, ''), 'Une extraction délicate pour une couleur tout en nuance.'),
  blurb_en = coalesce(nullif(blurb_en, ''), 'A delicate extraction for a nuanced colour.'),
  carousel_order = 3
where slug = 'vin-rose' and deleted_at is null;

update public.vinification_types
set
  accent_tone = 'champagne',
  is_coming_soon = true,
  show_on_hub = true,
  tagline_fr = coalesce(nullif(tagline_fr, ''), 'Méthode traditionnelle'),
  tagline_en = coalesce(nullif(tagline_en, ''), 'Traditional method'),
  blurb_fr = coalesce(nullif(blurb_fr, ''), 'Une seconde fermentation pour donner naissance aux bulles.'),
  blurb_en = coalesce(nullif(blurb_en, ''), 'A second fermentation that creates the bubbles.'),
  carousel_order = 4
where slug = 'champagne' and deleted_at is null;

update public.vinification_types
set show_on_hub = false
where slug in ('vin-doux-naturel', 'vin-maceration')
  and deleted_at is null;

-- Phase grouping for rouge timeline tabs (CMS-editable afterwards).
with rouge as (
  select id from public.vinification_types where slug = 'vin-rouge' and deleted_at is null limit 1
)
update public.vinification_steps s
set
  phase_key = v.phase_key,
  phase_label_fr = v.phase_label_fr,
  phase_label_en = v.phase_label_en
from rouge r
join (
  values
    (1, 'recolte', 'Récolte', 'Harvest'),
    (2, 'recolte', 'Récolte', 'Harvest'),
    (3, 'transformation', 'Transformation', 'Transformation'),
    (4, 'transformation', 'Transformation', 'Transformation'),
    (5, 'transformation', 'Transformation', 'Transformation'),
    (6, 'transformation', 'Transformation', 'Transformation'),
    (7, 'transformation', 'Transformation', 'Transformation'),
    (8, 'maturation', 'Maturation', 'Maturation'),
    (9, 'maturation', 'Maturation', 'Maturation'),
    (10, 'maturation', 'Maturation', 'Maturation'),
    (11, 'mise_en_bouteille', 'Mise en bouteille', 'Bottling')
) as v(step_order, phase_key, phase_label_fr, phase_label_en)
  on true
where s.vinification_type_id = r.id
  and s.step_order = v.step_order
  and s.phase_key is null;
