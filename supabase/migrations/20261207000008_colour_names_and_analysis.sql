-- Colour names and colour analysis.
--
-- 1. A wardrobe item keeps its exact shade (name and HEX, for example "Burgundy" #800020) next to the base
--    colour that the outfit rules use. Older rows keep NULL here and fall back to the base colour's own name.
-- 2. A profile can store the skin depth (1 to 8) and undertone chosen on the Colour Analysis page.

alter table public.wardrobe_items
  add column if not exists primary_color_name text check (char_length(primary_color_name) between 1 and 40),
  add column if not exists primary_color_hex text check (primary_color_hex ~ '^#[0-9a-f]{6}$'),
  add column if not exists secondary_color_name text check (char_length(secondary_color_name) between 1 and 40),
  add column if not exists secondary_color_hex text check (secondary_color_hex ~ '^#[0-9a-f]{6}$');

-- A shade name and its HEX always travel together, and a secondary shade needs a secondary colour.
alter table public.wardrobe_items drop constraint if exists color_shades_consistent;
alter table public.wardrobe_items add constraint color_shades_consistent check (
  (primary_color_name is null) = (primary_color_hex is null)
  and (secondary_color_name is null) = (secondary_color_hex is null)
  and (secondary_color is not null or secondary_color_name is null)
);

grant insert (primary_color_name, primary_color_hex, secondary_color_name, secondary_color_hex) on public.wardrobe_items to authenticated;
grant update (primary_color_name, primary_color_hex, secondary_color_name, secondary_color_hex) on public.wardrobe_items to authenticated;

alter table public.profiles
  add column if not exists skin_tone smallint check (skin_tone between 1 and 8),
  add column if not exists undertone text check (undertone in ('warm', 'cool', 'neutral', 'olive'));

grant insert (skin_tone, undertone) on public.profiles to authenticated;
grant update (skin_tone, undertone) on public.profiles to authenticated;
