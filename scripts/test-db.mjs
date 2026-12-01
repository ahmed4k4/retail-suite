#!/usr/bin/env node
// Runs every migration plus supabase/tests/*.sql against a THROW-AWAY PostgreSQL database.
// Usage: PGHOST=... PGPORT=... PGUSER=... node scripts/test-db.mjs
// Never point this at Supabase: the script creates and drops its own database.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbName = `suite_test_${Date.now()}`;
const admin = ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', 'postgres'];
const psql = (args, input) => spawnSync('psql', args, { input, encoding: 'utf8', env: process.env });
const must = (result, label) => {
  if (result.status !== 0) { console.error(`✗ ${label}\n${result.stderr || result.stdout}`); cleanup(); process.exit(1); }
  return result;
};
function cleanup() { psql([...admin, '-c', `drop database if exists ${dbName}`]); }

must(psql([...admin, '-c', `create database ${dbName}`]), 'create database');
const run = (file) => must(psql(['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', dbName, '-f', file]), path.relative(root, file));

run(path.join(root, 'supabase/tests/00_supabase_stub.sql'));
const migrations = readdirSync(path.join(root, 'supabase/migrations')).filter(f => f.endsWith('.sql')).sort();
for (const file of migrations) run(path.join(root, 'supabase/migrations', file));
console.log(`✓ ${migrations.length} migrations applied`);

const tests = readdirSync(path.join(root, 'supabase/tests')).filter(f => /^\d+_.*\.test\.sql$/.test(f)).sort();
// One transaction for fixtures + helpers + every test; rolled back at the end.
const parts = ['begin;', readFileSync(path.join(root, 'supabase/tests/01_helpers.sql'), 'utf8'), readFileSync(path.join(root, 'supabase/tests/05_fixtures.sql'), 'utf8')];
for (const file of tests) parts.push(`\\echo == ${file}`, readFileSync(path.join(root, 'supabase/tests', file), 'utf8'));
parts.push('rollback;');
const result = psql(['-X', '-v', 'ON_ERROR_STOP=1', '-d', dbName], parts.join('\n'));
const out = `${result.stdout}\n${result.stderr}`;
const passed = (out.match(/NOTICE:\s+ok - /g) || []).length;
for (const line of out.split('\n')) if (/^== |ASSERTION FAILED|ERROR:|DETAIL:|CONTEXT:/.test(line)) console.log(line);
if (result.status === 0) {
  // The demo seed must apply cleanly and stay isolated in its own is_demo company.
  const seed = psql(['-X', '-q', '-t', '-v', 'ON_ERROR_STOP=1', '-d', dbName, '-f', path.join(root, 'supabase/seed/demo.sql')]);
  if (seed.status !== 0) { console.error(`✗ demo seed failed\n${seed.stderr}`); cleanup(); process.exit(1); }
  const check = psql(['-X', '-A', '-t', '-d', dbName], `select
    (select count(*) from public.models m join public.companies c on c.id = m.company_id where c.is_demo) >= 20
    and (select count(*) from public.models m join public.companies c on c.id = m.company_id where not c.is_demo) = 0
    and (select count(*) from public.sales s join public.companies c on c.id = s.company_id where not c.is_demo) = 0
    and (select count(*) from public.inventory_balances where on_hand < 0) = 0
    and (select count(*) from public.attendance_events) > 100;`);
  if (check.stdout.trim() !== 't') { console.error('✗ demo seed isolation/consistency check failed'); cleanup(); process.exit(1); }
  console.log('✓ demo seed applied and isolated from production company');
}
cleanup();
if (result.status !== 0) { console.error(`✗ database tests failed after ${passed} passing assertions`); process.exit(1); }
console.log(`✓ ${passed} database assertions passed`);
