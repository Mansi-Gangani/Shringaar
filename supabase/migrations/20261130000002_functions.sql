-- Automatic profile + preferences creation for every new auth user.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80))
  on conflict (id) do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill for accounts that existed before this migration.
insert into public.profiles (id) select id from auth.users on conflict do nothing;
insert into public.user_preferences (user_id) select id from public.profiles on conflict do nothing;

-- Wear counts are derived from wear_log_items only.
create or replace function public.sync_times_worn() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.wardrobe_items set times_worn = times_worn + 1 where id = new.wardrobe_item_id;
  else
    update public.wardrobe_items set times_worn = greatest(times_worn - 1, 0) where id = old.wardrobe_item_id;
  end if;
  return null;
end $$;

create trigger wear_log_items_count after insert or delete on public.wear_log_items
  for each row execute function public.sync_times_worn();

-- Atomic create/update of an outfit and its composition. SECURITY INVOKER: RLS applies.
create or replace function public.save_outfit(
  p_id uuid, p_title text, p_mode text, p_occasion text, p_background text, p_preview text, p_items jsonb
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 40 then
    raise exception 'An outfit needs between 1 and 40 items' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.outfits (user_id, title, mode, occasion, background, preview_image_url)
    values (auth.uid(), btrim(p_title), p_mode, p_occasion, p_background, p_preview)
    returning id into v_id;
  else
    update public.outfits
       set title = btrim(p_title), mode = p_mode, occasion = p_occasion,
           background = p_background, preview_image_url = p_preview
     where id = p_id and user_id = auth.uid()
    returning id into v_id;
    if v_id is null then raise exception 'Outfit not found' using errcode = 'P0002'; end if;
    delete from public.outfit_items where outfit_id = v_id;
  end if;

  insert into public.outfit_items (outfit_id, user_id, wardrobe_item_id, slot, position_x, position_y, scale, rotation, z_index)
  select v_id, auth.uid(), i.wardrobe_item_id, i.slot, i.position_x, i.position_y, i.scale, i.rotation, i.z_index
    from jsonb_to_recordset(p_items) as i(
      wardrobe_item_id uuid, slot text, position_x double precision, position_y double precision,
      scale double precision, rotation double precision, z_index integer);
  return v_id;
end $$;

-- The only way to create a wear log. Marking the same outfit twice on one day is a no-op.
create or replace function public.mark_outfit_worn(p_outfit_id uuid, p_date date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_title text; v_log uuid;
begin
  select title into v_title from public.outfits where id = p_outfit_id and user_id = auth.uid();
  if v_title is null then raise exception 'Outfit not found' using errcode = 'P0002'; end if;
  -- One day of slack covers time zones ahead of the database's UTC clock.
  if p_date is null or p_date > current_date + 1 then
    raise exception 'Wear date cannot be in the future' using errcode = '22023';
  end if;

  insert into public.wear_logs (user_id, outfit_id, outfit_title, worn_date)
  values (auth.uid(), p_outfit_id, v_title, p_date)
  on conflict (user_id, outfit_id, worn_date) do nothing
  returning id into v_log;

  if v_log is null then
    select id into v_log from public.wear_logs
     where user_id = auth.uid() and outfit_id = p_outfit_id and worn_date = p_date;
    return v_log;
  end if;

  insert into public.wear_log_items (wear_log_id, wardrobe_item_id, user_id)
  select distinct v_log, wardrobe_item_id, auth.uid() from public.outfit_items where outfit_id = p_outfit_id;
  return v_log;
end $$;

-- Self-service account deletion; cascades to every row owned by the caller.
create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;
