/**
 * Suggestions for the optional detail fields on an item. They are only suggestions: the form also accepts
 * anything the person types, so a missing weave or cut never blocks them.
 */
const LEHENGA = ['A-line', 'Circular / flared', 'Mermaid / fishtail', 'Straight / pencil', 'Panelled (kalidar)', 'Tiered / ruffled', 'Pleated', 'Layered', 'Asymmetric', 'Trail', 'Slit',
  'Jacket lehenga', 'Cape lehenga', 'Crop top lehenga', 'Dhoti lehenga', 'Pant / palazzo lehenga', 'Lehenga saree', 'Indo-western']
const SAREE = ['Patan Patola', 'Rajkot Patola', 'Banarasi', 'Kanjeevaram', 'Paithani', 'Chanderi', 'Maheshwari', 'Kota Doria', 'Pochampally', 'Sambalpuri', 'Bomkai', 'Jamdani', 'Tant', 'Baluchari',
  'Kantha', 'Muga', 'Mekhela chador', 'Kasavu', 'Mysore silk', 'Gadwal', 'Narayanpet', 'Venkatagiri', 'Uppada', 'Dharmavaram', 'Ilkal', 'Chettinad cotton', 'Kalamkari', 'Tussar', 'Kosa', 'Bandhani',
  'Leheriya', 'Mashru', 'Himroo', 'Ajrakh', 'Bagru', 'Tanchoi', 'Kadhua', 'Katan', 'Kimkhab', 'Kani', 'Georgette', 'Chiffon', 'Organza', 'Net', 'Satin', 'Cotton', 'Linen', 'Printed', 'Embroidered', 'Ready-to-wear']
const NECKLACE = ['Choker', 'Pendant', 'Layered necklace', 'Long necklace', 'Haar', 'Rani haar', 'Kundan set', 'Polki set', 'Temple jewelry', 'Meenakari set', 'Mala', 'Kanthi', 'Locket', 'Chain', 'Rudraksha']

export const VARIANTS: Record<string, string[]> = {
  'ghagra-choli': ['Rajasthani', 'Chaniya choli (Gujarati)', 'Punjabi'],
  'half-saree': ['Pavadai (Tamil)', 'Langa voni (Telugu)', 'Dhavani (Kannada)'],
  lehenga: LEHENGA, saree: SAREE,
  'salwar-suit': ['Straight suit', 'Patiala suit', 'Churidar suit', 'Palazzo set', 'Sharara set', 'Pakistani suit', 'Anarkali suit'],
  anarkali: ['Floor-length', 'Short', 'Jacket-style', 'Layered', 'Umbrella-cut'], kurti: ['A-line', 'Straight', 'Short', 'High-low', 'Asymmetric', 'Shirt-style', 'Angrakha-style'],
  kurta: ['Straight', 'Pathani', 'Angarkha', 'Short', 'Long', 'Asymmetric', 'Nehru collar', 'Mandarin collar'], sherwani: ['Classic', 'Indo-western', 'Bandhgala', 'Jacket sherwani', 'Achkan-style'],
  dupatta: ['Phulkari', 'Bandhani', 'Banarasi', 'Chikankari', 'Net', 'Organza', 'Gota patti', 'Kota Doria', 'Leheriya', 'Kantha', 'Ikat', 'Patola', 'Kalamkari'],
  'kurta-set': ['Kurta + pyjama', 'Kurta + dhoti', 'Kurta + palazzo', 'Kurta + churidar'], 'nehru-jacket': ['Plain', 'Printed', 'Embroidered', 'Sleeveless', 'Long'],
  jeans: ['Skinny', 'Straight', 'Bootcut', 'Wide-leg', 'Baggy', 'Mom', 'Boyfriend', 'Flared', 'Slim'], trousers: ['Formal', 'Pleated', 'Slim', 'Wide-leg', 'Straight', 'Tapered'],
  shorts: ['Denim', 'Cargo', 'Biker', 'Chino', 'Athletic'],
  skirts: ['Mini', 'Midi', 'Maxi', 'A-line', 'Pencil', 'Pleated', 'Wrap', 'Tiered', 'Skater'],
  shirts: ['Formal', 'Casual', 'Linen', 'Denim', 'Flannel', 'Oxford', 'Hawaiian', 'Checked', 'Striped'], 't-shirts': ['Crew neck', 'V-neck', 'Graphic', 'Oversized', 'Slim fit', 'Boxy'],
  sweaters: ['Pullover', 'Cable-knit', 'V-neck', 'Crew neck', 'Sweater vest'], dresses: ['Maxi', 'Midi', 'Mini', 'Bodycon', 'Wrap', 'Shirt dress', 'Slip', 'A-line', 'Shift', 'Cocktail', 'Sundress'],
  jackets: ['Denim', 'Leather', 'Bomber', 'Puffer', 'Windbreaker', 'Varsity', 'Biker', 'Track'], coats: ['Trench', 'Overcoat', 'Peacoat', 'Parka', 'Duffle'],
  boots: ['Ankle', 'Chelsea', 'Combat', 'Hiking', 'Knee-high', 'Cowboy'], heels: ['Stiletto', 'Block', 'Wedge', 'Kitten', 'Platform'],
  'formal-shoes': ['Oxford', 'Derby', 'Brogue', 'Monk-strap', 'Loafer'], sandals: ['Flat', 'Block heel', 'Strappy', 'Kolhapuri-style', 'Sports'],
  bags: ['Tote', 'Backpack', 'Sling / crossbody', 'Messenger', 'Duffel', 'Laptop bag', 'Satchel', 'Bucket bag', 'Waist bag', 'Clutch', 'Handbag', 'Shoulder bag', 'Hobo bag', 'Potli', 'Batua', 'Wristlet', 'Briefcase'],
  watches: ['Analog', 'Digital', 'Smartwatch', 'Fitness band', 'Chronograph', 'Dress watch', 'Sports watch'],
  sunglasses: ['Aviator', 'Wayfarer', 'Round', 'Cat-eye', 'Square', 'Oversized', 'Sports'], hats: ['Fedora', 'Sun hat', 'Bucket hat', 'Flat cap', 'Beret', 'Panama', 'Beanie'],
  caps: ['Baseball cap', 'Snapback', 'Visor', 'Beanie'], topis: ['Gandhi topi', 'Nehru cap', 'Kufi', 'Kashmiri cap'], 'hair-accessories': ['Clip', 'Claw clip', 'Barrette', 'Scrunchie', 'Hair band', 'Hairpin', 'Tiara', 'Gajra', 'Hair chain', 'Matha patti', 'Passa'],
  jewelry: NECKLACE, necklaces: NECKLACE, earrings: ['Stud', 'Hoop', 'Drop', 'Dangler', 'Jhumka', 'Chandbali', 'Ear cuff', 'Kaan chain', 'Bali'],
  bangles: ['Glass', 'Gold', 'Lac', 'Kundan', 'Metal', 'Silk thread'], bracelets: ['Chain', 'Cuff', 'Charm', 'Beaded', 'Thread'], scarves: ['Silk', 'Cotton', 'Woollen', 'Printed', 'Bandhani'],
  belts: ['Leather', 'Fabric', 'Chain', 'Reversible', 'Saree belt', 'Waist cincher'], wallets: ['Bifold', 'Trifold', 'Card holder', 'Zip-around', 'Clutch wallet'],
}

export const FABRICS = ['Cotton', 'Linen', 'Silk', 'Raw silk', 'Wool', 'Denim', 'Leather', 'Polyester', 'Rayon', 'Georgette', 'Chiffon', 'Organza', 'Net', 'Velvet', 'Satin', 'Brocade', 'Crepe', 'Khadi', 'Knit', 'Fleece', 'Nylon', 'Viscose']
export const CRAFTS = [
  'Patan Patola', 'Rajkot Patola', 'Bandhani', 'Ashavali', 'Tangaliya', 'Mashru', 'Kutchi mirror work', 'Ajrakh', 'Leheriya', 'Kota Doria', 'Sanganeri print', 'Bagru print', 'Dabu print', 'Gota patti', 'Mukaish',
  'Paithani', 'Himroo', 'Karvati', 'Maheshwari', 'Chanderi', 'Bagh print', 'Kosa silk', 'Banarasi', 'Chikankari', 'Zardozi', 'Zari', 'Tussar', 'Bhagalpuri', 'Madhubani print', 'Phulkari', 'Kani', 'Pashmina',
  'Sozni', 'Aari', 'Jamawar', 'Tant', 'Jamdani', 'Baluchari', 'Kantha', 'Garad', 'Sambalpuri', 'Bomkai', 'Khandua', 'Pasapalli', 'Muga silk', 'Eri silk', 'Pat silk', 'Mekhela chador', 'Moirang phee',
  'Pochampally ikat', 'Gadwal', 'Narayanpet', 'Venkatagiri', 'Uppada', 'Dharmavaram', 'Mangalagiri', 'Kalamkari', 'Mysore silk', 'Ilkal', 'Kanjeevaram', 'Arani', 'Chettinad cotton', 'Kovai cotton', 'Kasavu',
  'Balaramapuram', 'Dabka', 'Resham', 'Pearl work', 'Sequins', 'Block print', 'Hand embroidery', 'Machine embroidery',
]
export const FITS = ['Slim', 'Regular', 'Relaxed', 'Oversized', 'Tailored', 'Cropped', 'High-rise', 'Low-rise', 'Loose', 'Fitted']
export const PATTERNS = ['Solid', 'Striped', 'Checked', 'Floral', 'Printed', 'Polka dot', 'Embroidered', 'Sequined', 'Tie-dye', 'Geometric', 'Animal print', 'Paisley', 'Ikat', 'Bandhani']
/** Looks and aesthetics. Occasions such as Casual, Formal, Party, Travel and Festive are kept separate in the Occasions field. */
export const STYLE_TAGS = [
  'Smart casual', 'Business casual', 'Athleisure', 'Streetwear', 'Minimalist', 'Classic', 'Preppy', 'Vintage', 'Retro', 'Boho', 'Grunge', 'Punk', 'Goth', 'Y2K',
  'Cottagecore', 'Dark academia', 'Old money', 'Normcore', 'Western', 'Ethnic', 'Indo-western', 'Fusion', 'Traditional', 'Bridal', 'Haldi', 'Sangeet', 'Mehendi', 'Resort',
]
export const MAX_STYLE_TAGS = 8
