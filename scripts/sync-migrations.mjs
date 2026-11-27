import { readdir, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'packages', 'database', 'migrations');
const target = path.join(root, 'supabase', 'migrations');
await mkdir(target, { recursive: true });
const files = (await readdir(source)).filter(name => /^\d+_.+\.sql$/i.test(name)).sort();
if (!files.length) throw new Error(`No migration files found in ${source}`);
for (const file of files) await copyFile(path.join(source, file), path.join(target, file));
console.log(`Synced ${files.length} SQL migrations to supabase/migrations.`);
