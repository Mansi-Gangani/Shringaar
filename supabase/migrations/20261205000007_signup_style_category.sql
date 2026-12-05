-- Let the sign-up form carry the optional style category into the new profile.
-- Metadata sent by the browser is untrusted, so only the three allowed values are kept.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, style_category)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80),
    case when new.raw_user_meta_data ->> 'style_category' in ('male', 'female', 'any')
         then new.raw_user_meta_data ->> 'style_category' end
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id) values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;
