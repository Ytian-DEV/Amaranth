// Verifies every public.* table, view, and enum declared in supabase/v2/*.sql
// is present in src/lib/database.types.ts so hand-maintained types cannot drift silently.
import { readFileSync } from 'node:fs';

const SQL_FILES = ['supabase/v2/schema.sql', 'supabase/v2/salingkusog.sql', 'supabase/v2/stats.sql'];
const TYPES_FILE = 'src/lib/database.types.ts';

const sql = SQL_FILES.map((f) => readFileSync(f, 'utf8')).join('\n');
const types = readFileSync(TYPES_FILE, 'utf8');

const collect = (re) => [...new Set([...sql.matchAll(re)].map((m) => m[1]))].sort();

const tables = collect(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/gi);
const views = collect(/create\s+(?:or\s+replace\s+)?view\s+public\.([a-z0-9_]+)/gi);
const enums = collect(/create\s+type\s+public\.([a-z0-9_]+)\s+as\s+enum/gi);

// Stats tables/views are intentionally internal to api/e.ts and RPCs when not exposed directly
const IGNORED = new Set([
  'stats_pageviews',
  'stats_shares',
  'staff_activity_daily',
  'stats_daily_site',
  'stats_daily_articles',
  'stats_daily_dims',
  'stats_daily_shares',
  'stats_rollup_log',
]);

const missing = [];
for (const name of tables) {
  if (IGNORED.has(name)) continue;
  if (!new RegExp(`\\b${name}\\s*:`).test(types)) missing.push(`table:${name}`);
}
for (const name of views) {
  if (IGNORED.has(name)) continue;
  if (!new RegExp(`\\b${name}\\s*:`).test(types)) missing.push(`view:${name}`);
}
for (const name of enums) {
  if (!new RegExp(`\\b${name}\\s*:`).test(types)) missing.push(`enum:${name}`);
}

if (missing.length > 0) {
  console.error(`Schema/type drift detected in ${TYPES_FILE}:\n  - ${missing.join('\n  - ')}`);
  process.exit(1);
}

console.log(`DB types check passed (${tables.length} tables, ${views.length} views, ${enums.length} enums scanned).`);
