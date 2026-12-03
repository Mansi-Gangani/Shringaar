-- Optional style category. NULL means "not asked yet"; 'any' means "no preference".
-- It only orders lists and suggestions; it never hides or blocks anything.
alter table public.profiles
  add column if not exists style_category text
  check (style_category in ('male', 'female', 'any'));

grant insert (style_category) on public.profiles to authenticated;
grant update (style_category) on public.profiles to authenticated;
