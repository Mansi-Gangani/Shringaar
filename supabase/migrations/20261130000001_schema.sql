-- SHRINGAAR core schema. Ownership between related rows is enforced with composite
-- foreign keys on (id, user_id), so a row can never point at another user's data.

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  avatar_url text check (avatar_url is null or avatar_url like id::text || '/%'),
  preferred_style text check (char_length(preferred_style) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  preferred_colors text[] not null default '{}',
  preferred_occasions text[] not null default '{}'
    check (preferred_occasions <@ array['casual','formal','office','party','travel','college','festive','sports','everyday']),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  category text not null,
  subcategory text not null,
  primary_color text not null,
  secondary_color text,
  occasions text[] not null default '{}'
    check (occasions <@ array['casual','formal','office','party','travel','college','festive','sports','everyday']),
  seasons text[] not null default '{}'
    check (seasons <@ array['spring','summer','monsoon','autumn','winter']),
  description text check (char_length(description) <= 500),
  image_url text not null,
  mannequin_asset_url text,
  times_worn integer not null default 0 check (times_worn >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  constraint category_matches_subcategory check (
    (category = 'tops' and subcategory in ('t-shirts','shirts','sweaters','hoodies','tank-tops','crop-tops')) or
    (category = 'bottoms' and subcategory in ('jeans','trousers','shorts','skirts','joggers','leggings')) or
    (category = 'one-piece' and subcategory in ('dresses','jumpsuits','rompers')) or
    (category = 'outerwear' and subcategory in ('jackets','coats','blazers','cardigans')) or
    (category = 'footwear' and subcategory in ('sneakers','boots','sandals','formal-shoes','flats')) or
    (category = 'accessories' and subcategory in ('bags','watches','belts','caps','jewelry','sunglasses'))
  ),
  constraint valid_colors check (
    array_remove(array[primary_color, secondary_color], null) <@
    array['black','white','grey','beige','cream','brown','navy','blue','teal','green','olive','yellow','mustard','orange','red','maroon','pink','purple','gold','silver']
  ),
  constraint image_in_own_folder check (image_url like user_id::text || '/%'),
  constraint mannequin_asset_allowed check (
    mannequin_asset_url is null
    or mannequin_asset_url like user_id::text || '/%'
    or mannequin_asset_url ~ '^builtin:[a-z_]+/[a-z]+$'
  )
);
create index wardrobe_items_user_created_idx on public.wardrobe_items (user_id, created_at desc);
create index wardrobe_items_user_category_idx on public.wardrobe_items (user_id, category, subcategory);

create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  mode text not null check (mode in ('mannequin', 'flatlay')),
  occasion text check (occasion in ('casual','formal','office','party','travel','college','festive','sports','everyday')),
  background text not null default '#F7E7CE' check (background ~ '^#[0-9A-Fa-f]{6}$'),
  preview_image_url text check (preview_image_url is null or preview_image_url like user_id::text || '/%'),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index outfits_user_created_idx on public.outfits (user_id, created_at desc);

-- position_x / position_y: item centre as a fraction of the canvas (0..1).
-- scale: item width as a fraction of canvas width. rotation: degrees.
create table public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null,
  user_id uuid not null default auth.uid(),
  wardrobe_item_id uuid not null,
  slot text check (slot in ('top','bottom','one_piece','outerwear','footwear','headwear','eyewear','neckwear','wrist','waist','bag')),
  position_x double precision not null default 0.5 check (position_x between -0.5 and 1.5),
  position_y double precision not null default 0.5 check (position_y between -0.5 and 1.5),
  scale double precision not null default 0.4 check (scale between 0.02 and 3),
  rotation double precision not null default 0 check (rotation between -360 and 360),
  z_index integer not null default 0 check (z_index between 0 and 1000),
  created_at timestamptz not null default now(),
  foreign key (outfit_id, user_id) references public.outfits (id, user_id) on delete cascade,
  foreign key (wardrobe_item_id, user_id) references public.wardrobe_items (id, user_id) on delete cascade
);
create index outfit_items_outfit_idx on public.outfit_items (outfit_id);
create index outfit_items_item_idx on public.outfit_items (wardrobe_item_id);
create unique index outfit_items_one_per_slot on public.outfit_items (outfit_id, slot) where slot is not null;

-- One planned outfit per user per day.
create table public.planner_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  outfit_id uuid not null,
  planned_date date not null,
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, planned_date),
  foreign key (outfit_id, user_id) references public.outfits (id, user_id) on delete cascade
);
create index planner_entries_outfit_idx on public.planner_entries (outfit_id);

-- Wear history survives outfit deletion; the title is snapshotted for that reason.
create table public.wear_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  outfit_id uuid,
  outfit_title text not null,
  worn_date date not null,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, outfit_id, worn_date),
  foreign key (outfit_id, user_id) references public.outfits (id, user_id) on delete set null (outfit_id)
);
create index wear_logs_user_date_idx on public.wear_logs (user_id, worn_date desc);
create index wear_logs_outfit_idx on public.wear_logs (outfit_id);

-- Snapshot of the garments in the outfit at the moment it was worn.
create table public.wear_log_items (
  wear_log_id uuid not null,
  wardrobe_item_id uuid not null,
  user_id uuid not null,
  primary key (wear_log_id, wardrobe_item_id),
  foreign key (wear_log_id, user_id) references public.wear_logs (id, user_id) on delete cascade,
  foreign key (wardrobe_item_id, user_id) references public.wardrobe_items (id, user_id) on delete cascade
);
create index wear_log_items_item_idx on public.wear_log_items (wardrobe_item_id);

create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger preferences_updated before update on public.user_preferences for each row execute function public.set_updated_at();
create trigger wardrobe_updated before update on public.wardrobe_items for each row execute function public.set_updated_at();
create trigger outfits_updated before update on public.outfits for each row execute function public.set_updated_at();
create trigger planner_updated before update on public.planner_entries for each row execute function public.set_updated_at();
