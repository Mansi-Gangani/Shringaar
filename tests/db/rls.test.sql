-- Security and integrity tests. Each check raises on failure.
\set QUIET on
set client_min_messages = notice;
create schema t;
grant usage on schema t to authenticated, anon;
create table t.results (n serial, name text);
grant insert, select on t.results to authenticated, anon;
grant usage on sequence t.results_n_seq to authenticated, anon;
create function t.ok(cond boolean, name text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', name; end if;
  insert into t.results(name) values (name); raise notice 'PASS  %', name;
end $$;
create function t.fails(stmt text, name text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then perform t.ok(true, name || ' [' || sqlstate || ']'); return; end;
  raise exception 'FAIL (statement succeeded): %', name;
end $$;
create function t.rows(stmt text) returns bigint language plpgsql as $$
declare n bigint; begin execute stmt; get diagnostics n = row_count; return n; end $$;

insert into auth.users (id, email, raw_user_meta_data) values
 ('aaaaaaaa-0000-0000-0000-000000000001','a@test.dev','{"full_name":"Asha"}'),
 ('bbbbbbbb-0000-0000-0000-000000000002','b@test.dev','{"full_name":"Bilal"}');
select t.ok((select count(*) from public.profiles)=2 and (select count(*) from public.user_preferences)=2, 'profile and preferences auto-created');
select t.ok((select bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relkind='r'), 'RLS enabled on every public table');
select t.ok((select bool_and(not public) and count(*)=4 from storage.buckets), 'four private buckets');

-- ---------- user A creates data ----------
set role authenticated;
set request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001"}';
insert into public.wardrobe_items (id,name,category,subcategory,primary_color,image_url) values
 ('a1000000-0000-0000-0000-000000000001','Tee','tops','t-shirts','white','aaaaaaaa-0000-0000-0000-000000000001/tee.webp'),
 ('a1000000-0000-0000-0000-000000000002','Jeans','bottoms','jeans','blue','aaaaaaaa-0000-0000-0000-000000000001/jeans.webp');
select public.save_outfit(null,'Look A','flatlay','casual','#FFFFFF',null,
 '[{"wardrobe_item_id":"a1000000-0000-0000-0000-000000000001","slot":null,"position_x":0.25,"position_y":0.4,"scale":0.5,"rotation":15,"z_index":0},
   {"wardrobe_item_id":"a1000000-0000-0000-0000-000000000002","slot":null,"position_x":0.7,"position_y":0.6,"scale":0.45,"rotation":-10,"z_index":1}]') as outfit_a \gset
select set_config('t.outfit_a', :'outfit_a', false);
select t.ok((select count(*) from public.outfit_items)=2, 'owner saves a composition atomically');
select t.ok((select position_x=0.25 and rotation=15 from public.outfit_items where z_index=0), 'normalized coordinates persisted exactly');
insert into public.planner_entries (outfit_id, planned_date) values (:'outfit_a', current_date);
select t.ok((select sum(times_worn) from public.wardrobe_items)=0, 'saving and planning do not change wear counts');
select t.fails(format('insert into public.planner_entries (outfit_id, planned_date) values (%L, current_date)', :'outfit_a'), 'one planner entry per date');
select public.mark_outfit_worn(:'outfit_a', current_date);
select public.mark_outfit_worn(:'outfit_a', current_date);
select t.ok((select count(*) from public.wear_logs)=1 and (select bool_and(times_worn=1) from public.wardrobe_items), 'mark worn counts once per day');
select t.fails(format('select public.mark_outfit_worn(%L, current_date + 10)', :'outfit_a'), 'future wear date rejected');
select t.fails('update public.wardrobe_items set times_worn = 99', 'client cannot write wear counts');
select t.fails(format('insert into public.wear_logs (user_id,outfit_id,outfit_title,worn_date) values (auth.uid(),%L,''x'',current_date-1)', :'outfit_a'), 'wear logs only via RPC');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url) values ('x','tops','jeans','red','aaaaaaaa-0000-0000-0000-000000000001/x')$q$, 'category/subcategory mismatch rejected');
select t.ok(t.rows($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url) values ('Silk Saree','ethnic','saree','maroon','aaaaaaaa-0000-0000-0000-000000000001/saree')$q$)=1, 'ethnic wear and Indian footwear are accepted');
select t.ok(t.rows($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url) values ('Jutti','footwear','juttis','gold','aaaaaaaa-0000-0000-0000-000000000001/jutti')$q$)=1, 'juttis accepted as footwear');
select t.ok(t.rows($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url,variant,craft,style_tags) values ('Patola Lehenga','ethnic','lehenga','red','aaaaaaaa-0000-0000-0000-000000000001/lehenga','A-line','Patan Patola',array['Bridal','Festive'])$q$)=1, 'optional item details saved');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url,style_tags) values ('x','tops','shirts','red','aaaaaaaa-0000-0000-0000-000000000001/x',array['a','b','c','d','e','f','g','h','i'])$q$, 'more than 8 style tags rejected');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url,craft) values ('x','tops','shirts','red','aaaaaaaa-0000-0000-0000-000000000001/x',repeat('z',61))$q$, 'overlong detail rejected');
select t.ok(t.rows($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url,primary_color_name,primary_color_hex,secondary_color,secondary_color_name,secondary_color_hex) values ('Burgundy Kurta','ethnic','kurta','maroon','aaaaaaaa-0000-0000-0000-000000000001/kurta','Burgundy','#800020','gold','Old Gold','#cfb53b')$q$)=1, 'exact colour shades and names are saved');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url,primary_color_name) values ('x','tops','shirts','red','aaaaaaaa-0000-0000-0000-000000000001/x','Red')$q$, 'a shade name without its HEX is rejected');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url,primary_color_name,primary_color_hex) values ('x','tops','shirts','red','aaaaaaaa-0000-0000-0000-000000000001/x','Red','red')$q$, 'a malformed HEX is rejected');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url,secondary_color_name,secondary_color_hex) values ('x','tops','shirts','red','aaaaaaaa-0000-0000-0000-000000000001/x','Gold','#ffd700')$q$, 'a secondary shade without a secondary colour is rejected');
select t.ok(t.rows($q$update public.profiles set skin_tone = 5, undertone = 'olive' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$)=1, 'colour profile saved');
select t.fails($q$update public.profiles set skin_tone = 9 where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$, 'skin depth outside 1-8 rejected');
select t.fails($q$update public.profiles set undertone = 'green' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$, 'unknown undertone rejected');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url) values ('x','ethnic','jeans','red','aaaaaaaa-0000-0000-0000-000000000001/x')$q$, 'ethnic category rejects other subcategories');
select t.fails($q$insert into public.wardrobe_items (name,category,subcategory,primary_color,image_url) values ('x','tops','shirts','red','bbbbbbbb-0000-0000-0000-000000000002/x')$q$, 'image path in another user folder rejected');
select t.fails($q$select public.save_outfit(null,'Empty','flatlay',null,'#FFFFFF',null,'[]')$q$, 'empty outfit rejected');
insert into storage.objects (bucket_id,name) values ('wardrobe-images','aaaaaaaa-0000-0000-0000-000000000001/tee.webp');
select t.ok(true, 'owner uploads into own folder');

-- ---------- user B attacks ----------
set request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000002"}';
select t.ok((select count(*) from public.profiles)=1, 'B sees only own profile');
select t.ok((select count(*) from public.wardrobe_items)=0, 'B cannot read A wardrobe');
select t.ok((select count(*) from public.outfits)=0 and (select count(*) from public.outfit_items)=0, 'B cannot read A outfits');
select t.ok((select count(*) from public.planner_entries)=0 and (select count(*) from public.wear_logs)=0 and (select count(*) from public.wear_log_items)=0, 'B cannot read A planner or history');
select t.ok((select count(*) from public.user_preferences)=1, 'B sees only own preferences');
select t.ok(t.rows($q$update public.wardrobe_items set name='hacked'$q$)=0, 'B cannot update A items');
select t.ok(t.rows('delete from public.outfits')=0 and t.rows('delete from public.wear_logs')=0, 'B cannot delete A outfits or logs');
select t.ok(t.rows($q$update public.profiles set full_name='x' where id='aaaaaaaa-0000-0000-0000-000000000001'$q$)=0, 'B cannot update A profile');
select t.fails($q$insert into public.wardrobe_items (user_id,name,category,subcategory,primary_color,image_url) values ('aaaaaaaa-0000-0000-0000-000000000001','x','tops','shirts','red','aaaaaaaa-0000-0000-0000-000000000001/x')$q$, 'B cannot insert as A');
select t.fails($q$select public.save_outfit(null,'Steal','flatlay',null,'#FFFFFF',null,'[{"wardrobe_item_id":"a1000000-0000-0000-0000-000000000001","position_x":0.5,"position_y":0.5,"scale":0.4,"rotation":0,"z_index":0}]')$q$, 'B outfit cannot reference A wardrobe item');
select t.ok((select count(*) from public.outfits)=0, 'failed save leaves no partial outfit');
select t.fails(format('select public.save_outfit(%L,''x'',''flatlay'',null,''#FFFFFF'',null,''[{"wardrobe_item_id":"a1000000-0000-0000-0000-000000000001","position_x":0.5,"position_y":0.5,"scale":0.4,"rotation":0,"z_index":0}]'')', :'outfit_a'), 'B cannot overwrite A outfit');
select t.fails(format('insert into public.planner_entries (outfit_id, planned_date) values (%L, current_date)', :'outfit_a'), 'B cannot plan A outfit');
select t.fails(format('select public.mark_outfit_worn(%L, current_date)', :'outfit_a'), 'B cannot mark A outfit worn');
select t.ok((select count(*) from storage.objects)=0, 'B cannot read A storage objects');
select t.fails($q$insert into storage.objects (bucket_id,name) values ('wardrobe-images','aaaaaaaa-0000-0000-0000-000000000001/evil.webp')$q$, 'B cannot upload into A folder');
select t.ok(t.rows('delete from storage.objects')=0, 'B cannot delete A files');

-- Even with RLS bypassed (superuser), composite keys block cross-user links.
reset role;
select t.fails(format('insert into public.outfit_items (outfit_id,user_id,wardrobe_item_id) values (%L,''bbbbbbbb-0000-0000-0000-000000000002'',''a1000000-0000-0000-0000-000000000001'')', :'outfit_a'), 'constraint blocks cross-user link without RLS');

set role anon;
set request.jwt.claims = '';
select t.fails('select * from public.wardrobe_items', 'anonymous cannot read tables');
select t.fails('select public.delete_own_account()', 'anonymous cannot call RPCs');

-- ---------- style category ----------
set role authenticated;
set request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001"}';
select t.ok((select style_category is null from public.profiles where id='aaaaaaaa-0000-0000-0000-000000000001'), 'style category starts unanswered');
select t.ok(t.rows($q$update public.profiles set style_category='female' where id='aaaaaaaa-0000-0000-0000-000000000001'$q$)=1, 'user can set own style category');
select t.ok(t.rows($q$update public.profiles set style_category=null where id='aaaaaaaa-0000-0000-0000-000000000001'$q$)=1, 'user can clear own style category');
select t.fails($q$update public.profiles set style_category='robot' where id='aaaaaaaa-0000-0000-0000-000000000001'$q$, 'invalid style category rejected');
set request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000002"}';
select t.ok(t.rows($q$update public.profiles set style_category='male' where id='aaaaaaaa-0000-0000-0000-000000000001'$q$)=0, 'B cannot change A style category');
set request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001"}';

-- ---------- deletion behaviour ----------
delete from public.outfits;
select t.ok((select count(*) from public.planner_entries)=0, 'deleting outfit removes its plans');
select t.ok((select count(*) from public.wear_logs where outfit_id is null and outfit_title='Look A')=1, 'wear history survives outfit deletion');
delete from public.wear_logs;
select t.ok((select bool_and(times_worn=0) from public.wardrobe_items), 'removing a log restores wear counts');
select public.delete_own_account();
reset role;
select t.ok((select count(*) from public.profiles)=1 and (select count(*) from public.wardrobe_items)=0, 'account deletion cascades and spares others');
-- sign-up metadata: valid style category is kept, anything else is ignored
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
  ('cccccccc-0000-0000-0000-000000000003', 'c@example.com', '{"full_name":"Cy","style_category":"female"}'),
  ('dddddddd-0000-0000-0000-000000000004', 'd@example.com', '{"full_name":"Di","style_category":"hacker"}');
select t.ok((select style_category from public.profiles where id='cccccccc-0000-0000-0000-000000000003')='female', 'sign-up style category reaches the profile');
select t.ok((select style_category from public.profiles where id='dddddddd-0000-0000-0000-000000000004') is null, 'invalid sign-up style category is ignored');
delete from auth.users where id in ('cccccccc-0000-0000-0000-000000000003','dddddddd-0000-0000-0000-000000000004');
select count(*) || ' database checks passed' as result from t.results;
