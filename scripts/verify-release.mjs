import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(file));
    else out.push(file);
  }
  return out;
}
for (const file of await walk(root)) {
  if (file.includes(`${path.sep}node_modules${path.sep}`) || file.includes(`${path.sep}.git${path.sep}`)) continue;
  const info = await stat(file);
  if (info.size === 0) failures.push(`Empty file: ${path.relative(root, file)}`);
  if (file.endsWith('.json')) {
    try { JSON.parse(await readFile(file, 'utf8')); }
    catch { failures.push(`Invalid JSON: ${path.relative(root, file)}`); }
  }
}
const sourceDir = path.join(root, 'packages/database/migrations');
const mirrorDir = path.join(root, 'supabase/migrations');
const sourceFiles = (await readdir(sourceDir)).filter(x => x.endsWith('.sql')).sort();
const mirrorFiles = (await readdir(mirrorDir)).filter(x => x.endsWith('.sql')).sort();
if (JSON.stringify(sourceFiles) !== JSON.stringify(mirrorFiles)) failures.push('Migration source and Supabase CLI mirror filenames differ.');
for (const name of sourceFiles) {
  const [a, b] = await Promise.all([readFile(path.join(sourceDir, name)), readFile(path.join(mirrorDir, name))]);
  if (!a.equals(b)) failures.push(`Migration mirror differs: ${name}`);
}
const adminFiles = (await walk(path.join(root, 'apps/admin/src'))).filter(x => /\.(ts|tsx)$/.test(x));
for (const file of adminFiles) {
  const source = await readFile(file, 'utf8');
  if (/\.auth\.getUser\s*\(/.test(source)) failures.push(`Browser Admin must not call auth.getUser(): ${path.relative(root, file)}`);
  if (/\.auth\.signUp\s*\(|inviteUserByEmail/.test(source)) failures.push(`Self-signup/email invitation flow remains: ${path.relative(root, file)}`);
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`Release checks passed: ${sourceFiles.length} mirrored migrations, valid JSON, no empty files, no browser getUser/signup/email-invite flow.`);
