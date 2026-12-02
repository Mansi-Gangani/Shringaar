-- DEVELOPMENT ONLY. Never run against production.
-- 1. Register an account in the app.  2. Replace the email below.  3. Run in the SQL editor.
-- Adds clearly labelled sample garments. Their image paths have no uploaded file, so cards
-- show a placeholder until you edit the item and upload a photo.
do $$
declare uid uuid;
begin
  select id into uid from auth.users where email = 'you@example.com';
  if uid is null then raise notice 'Seed skipped: set your account email in seed.sql'; return; end if;
  insert into public.wardrobe_items (user_id, name, category, subcategory, primary_color, occasions, seasons, image_url, mannequin_asset_url)
  select uid, '[Sample] ' || n, c, s, col, occ, sea, uid::text || '/seed/' || s || '.png', 'builtin:' || asset
  from (values
    ('White tee','tops','t-shirts','white', array['casual','college','everyday'], array['summer','spring'], 'tops/tee'),
    ('Navy shirt','tops','shirts','navy', array['office','formal','everyday'], array['autumn','winter','spring'], 'tops/shirt'),
    ('Blue jeans','bottoms','jeans','blue', array['casual','college','everyday','travel'], array['autumn','winter','spring','monsoon'], 'bottoms/jeans'),
    ('Beige trousers','bottoms','trousers','beige', array['office','formal'], array['summer','spring','autumn'], 'bottoms/trousers'),
    ('White sneakers','footwear','sneakers','white', array['casual','college','everyday','travel','sports'], array[]::text[], 'footwear/sneakers'),
    ('Brown formal shoes','footwear','formal-shoes','brown', array['office','formal','festive'], array[]::text[], 'footwear/formal')
  ) as v(n, c, s, col, occ, sea, asset);
end $$;
