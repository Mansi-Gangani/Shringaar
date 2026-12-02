-- Row Level Security and least-privilege grants.
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.wardrobe_items enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.planner_entries enable row level security;
alter table public.wear_logs enable row level security;
alter table public.wear_log_items enable row level security;

revoke all on public.profiles, public.user_preferences, public.wardrobe_items, public.outfits,
  public.outfit_items, public.planner_entries, public.wear_logs, public.wear_log_items from anon, authenticated;

-- Column grants keep ids, ownership, timestamps and wear counts out of client control.
grant select on public.profiles to authenticated;
grant insert (id, full_name, avatar_url, preferred_style) on public.profiles to authenticated;
grant update (full_name, avatar_url, preferred_style) on public.profiles to authenticated;

grant select on public.user_preferences to authenticated;
grant insert (user_id, theme, preferred_colors, preferred_occasions) on public.user_preferences to authenticated;
grant update (user_id, theme, preferred_colors, preferred_occasions) on public.user_preferences to authenticated;

grant select, delete on public.wardrobe_items to authenticated;
grant insert (id, user_id, name, category, subcategory, primary_color, secondary_color, occasions, seasons, description, image_url, mannequin_asset_url)
  on public.wardrobe_items to authenticated;
grant update (name, category, subcategory, primary_color, secondary_color, occasions, seasons, description, image_url, mannequin_asset_url)
  on public.wardrobe_items to authenticated;

grant select, insert, update, delete on public.outfits, public.outfit_items, public.planner_entries to authenticated;
grant select, delete on public.wear_logs to authenticated;
grant select on public.wear_log_items to authenticated;

create policy "own profile: read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile: create" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "own profile: update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['user_preferences','wardrobe_items','outfits','outfit_items','planner_entries'] loop
    execute format('create policy "owner access" on public.%I for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

create policy "own wear logs: read" on public.wear_logs for select to authenticated using (user_id = (select auth.uid()));
create policy "own wear logs: delete" on public.wear_logs for delete to authenticated using (user_id = (select auth.uid()));
create policy "own wear log items: read" on public.wear_log_items for select to authenticated using (user_id = (select auth.uid()));

revoke execute on function public.save_outfit(uuid, text, text, text, text, text, jsonb) from public, anon;
revoke execute on function public.mark_outfit_worn(uuid, date) from public, anon;
revoke execute on function public.delete_own_account() from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_times_worn() from public, anon, authenticated;
grant execute on function public.save_outfit(uuid, text, text, text, text, text, jsonb) to authenticated;
grant execute on function public.mark_outfit_worn(uuid, date) to authenticated;
grant execute on function public.delete_own_account() to authenticated;
