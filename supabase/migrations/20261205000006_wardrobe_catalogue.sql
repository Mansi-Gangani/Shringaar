-- Wardrobe catalogue update: expanded categories and sub-types (including Indian wear), plus optional item details.
-- The category rule below is generated from src/constants/wardrobe.ts by scripts/generate-catalogue-sql.mjs.
-- Existing rows already satisfy the wider rule, so nothing is changed.
alter table public.wardrobe_items drop constraint if exists category_matches_subcategory;
alter table public.wardrobe_items add constraint category_matches_subcategory check (
  (category = 'tops' and subcategory in ('t-shirts', 'polos', 'henleys', 'shirts', 'blouses', 'sweaters', 'turtlenecks', 'hoodies', 'sweatshirts', 'tank-tops', 'crop-tops', 'camisoles', 'tube-tops', 'halter-tops', 'bodysuits', 'corsets', 'tunics', 'thermal-tops')) or
  (category = 'bottoms' and subcategory in ('jeans', 'trousers', 'chinos', 'cargo-pants', 'shorts', 'bermuda-shorts', 'joggers', 'track-pants', 'sweatpants', 'leggings', 'dungarees', 'skirts', 'skorts', 'culottes', 'capris', 'jeggings')) or
  (category = 'one-piece' and subcategory in ('dresses', 'jumpsuits', 'rompers', 'playsuits', 'overalls', 'pinafores', 'gowns', 'kaftans', 'co-ord-sets', 'pyjama-sets', 'tuxedos', 'two-piece-suits', 'three-piece-suits')) or
  (category = 'outerwear' and subcategory in ('jackets', 'coats', 'blazers', 'cardigans', 'gilets', 'waistcoats', 'raincoats', 'fleece-jackets', 'ponchos', 'shawls', 'stoles', 'capes', 'shrugs', 'kimono-jackets')) or
  (category = 'footwear' and subcategory in ('sneakers', 'sports-shoes', 'boots', 'sandals', 'slippers', 'flip-flops', 'slides', 'formal-shoes', 'loafers', 'oxfords', 'derbies', 'brogues', 'moccasins', 'clogs', 'flats', 'ballet-flats', 'heels', 'mules', 'pumps', 'espadrilles', 'juttis', 'kolhapuris', 'peshawari-chappals', 'paduka')) or
  (category = 'ethnic' and subcategory in ('saree', 'lehenga', 'ghagra-choli', 'half-saree', 'salwar-suit', 'anarkali', 'kurti', 'blouse', 'dupatta', 'patiala', 'sharara', 'gharara', 'churidar', 'palazzo', 'angrakha', 'kurta', 'kurta-set', 'sherwani', 'bandhgala-suit', 'achkan', 'nehru-jacket', 'pathani', 'dhoti', 'lungi', 'mundu')) or
  (category = 'accessories' and subcategory in ('bags', 'wallets', 'watches', 'belts', 'sunglasses', 'eyeglasses', 'caps', 'hats', 'turbans', 'topis', 'bandanas', 'headbands', 'hair-accessories', 'scarves', 'mufflers', 'gloves', 'socks', 'ties', 'bow-ties', 'pocket-squares', 'cufflinks', 'brooches', 'umbrellas', 'handkerchiefs', 'jewelry', 'necklaces', 'mangalsutra', 'earrings', 'bangles', 'bracelets', 'kada', 'rings', 'anklets', 'nose-pins', 'maang-tikka', 'bajuband', 'kamarbandh', 'bindi'))
);

-- Optional details. Free text so a missing weave, cut or fabric never blocks anyone.
alter table public.wardrobe_items
  add column if not exists variant text check (char_length(variant) <= 60),
  add column if not exists fabric text check (char_length(fabric) <= 60),
  add column if not exists craft text check (char_length(craft) <= 60),
  add column if not exists fit text check (char_length(fit) <= 60),
  add column if not exists pattern text check (char_length(pattern) <= 60),
  add column if not exists style_tags text[] not null default '{}'
    check (cardinality(style_tags) <= 8 and char_length(array_to_string(style_tags, ',')) <= 400);

grant insert (variant, fabric, craft, fit, pattern, style_tags) on public.wardrobe_items to authenticated;
grant update (variant, fabric, craft, fit, pattern, style_tags) on public.wardrobe_items to authenticated;
