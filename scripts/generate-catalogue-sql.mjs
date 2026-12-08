// Prints the category/subcategory rule for the database from src/constants/wardrobe.ts, so SQL and app cannot drift.
// Usage: node --experimental-strip-types scripts/generate-catalogue-sql.mjs
import { CATEGORIES } from '../src/constants/wardrobe.ts'

const rows = Object.entries(CATEGORIES).map(([category, { subs }]) =>
  `  (category = '${category}' and subcategory in (${Object.keys(subs).map((s) => `'${s}'`).join(', ')}))`)
console.log(`alter table public.wardrobe_items drop constraint if exists category_matches_subcategory;
alter table public.wardrobe_items add constraint category_matches_subcategory check (
${rows.join(' or\n')}
);`)
