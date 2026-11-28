import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const ignored = new Set(['node_modules', '.git', '.next', 'dist', '.turbo', 'coverage']);
async function walk(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && ignored.has(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await walk(file));
    else if (entry.isFile()) result.push(file);
  }
  return result;
}
const files = await walk(root);
const rel = file => path.relative(root, file).replaceAll(path.sep, '/');
const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const seenContent = new Map();
const allowedBrandCopies = new Set([
  'brand-mark.png', 'logo-black.png', 'logo-white.png',
]);

for (const file of files) {
  const relative = rel(file);
  const info = await stat(file);
  if (info.size === 0) failures.push(`ملف فارغ: ${relative}`);
  if (/^\.env(?:\.local)?$|\.dev\.vars$/.test(path.basename(file))) failures.push(`ملف أسرار لا يجب تضمينه: ${relative}`);
  if (file.endsWith('.json')) {
    try { JSON.parse(await readFile(file, 'utf8')); }
    catch { failures.push(`JSON غير صالح: ${relative}`); }
  }
  if (file.endsWith('.sql') || file.endsWith('.tsx') || file.endsWith('.ts')) {
    const content = await readFile(file, 'utf8');
    if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      if (/\bpreviewProducts\b|\bdemoProducts\b/.test(content) && relative.startsWith('apps/store/')) failures.push(`مصدر منتجات تجريبية ثابتة داخل المتجر: ${relative}`);
      if (/اكتشفي|اختاري|راجعي|أضيفي|تسوقي|تواصلي|تحتاجين|حفظتيها|تصفحي|استخدمي/.test(content) && relative.startsWith('apps/store/')) failures.push(`نص واجهة بصيغة مؤنثة غير متوافقة مع متجر الرجال: ${relative}`);
      if (/\.auth\.getUser\s*\(/.test(content) && relative.startsWith('apps/admin/src/')) failures.push(`استخدام auth.getUser في المتصفح: ${relative}`);
      if (/\.auth\.signUp\s*\(|inviteUserByEmail/.test(content) && relative.startsWith('apps/admin/src/')) failures.push(`مسار تسجيل ذاتي/دعوة بريد غير مطلوب: ${relative}`);
    }
  }
  const digest = hash(await readFile(file));
  const prior = seenContent.get(digest) || [];
  prior.push(relative);
  seenContent.set(digest, prior);
}

// Only one migration directory is allowed: Supabase CLI's canonical location.
if (files.some(file => rel(file).startsWith('packages/database/migrations/'))) failures.push('يوجد مجلد migrations مكرر تحت packages/database. استخدم supabase/migrations فقط.');
if (files.some(file => rel(file) === 'scripts/sync-migrations.mjs')) failures.push('سكريبت نسخ migrations مكرر ما زال موجودًا.');
if (files.some(file => rel(file) === 'apps/branch-agent/src/main.ts')) failures.push('مدخل Electron قديم غير مستخدم ما زال موجودًا. main.cjs هو نقطة التشغيل المعتمدة.');
const migrationDir = path.join(root, 'supabase/migrations');
const migrationFiles = (await readdir(migrationDir)).filter(name => /^\d{4}_[a-z0-9_]+\.sql$/.test(name)).sort();
if (!migrationFiles.length) failures.push('لم يتم العثور على ملفات Supabase migrations.');
const numbers = migrationFiles.map(name => Number(name.slice(0, 4)));
if (new Set(numbers).size !== numbers.length) failures.push('رقم Migration مكرر.');
for (let i = 0; i < numbers.length; i++) if (numbers[i] !== i + 1) failures.push(`تسلسل migrations غير متصل عند ${String(i + 1).padStart(4, '0')}.`);
const catalogGrantSql = await readFile(path.join(migrationDir, '0019_biggest_catalog_grant_and_content_timestamps.sql'), 'utf8').catch(() => '');
if (!catalogGrantSql.includes("public.can_edit_storefront_setting(c, 'catalog')")) failures.push('Migration 0019 لا يفرض صلاحية catalog داخل RPC إنشاء المنتج.');
const storefrontSeedSql = await readFile(path.join(migrationDir, '0017_biggest_mens_big_tall_storefront.sql'), 'utf8').catch(() => '');
if (!storefrontSeedSql.includes("seed.setting_key <> 'policies'")) failures.push('إعداد السياسات الافتراضي يجب ألا يكون منشورًا قبل اعتماد الإدارة.');

// Repeated images are intentional runtime copies consumed from each app's public/assets folder.
for (const duplicates of seenContent.values()) {
  if (duplicates.length < 2) continue;
  const isApprovedBrandAsset = duplicates.every(file => allowedBrandCopies.has(path.basename(file)) && /(^assets\/brand\/|\/public\/brand\/|^apps\/branch-agent\/assets\/brand\/)/.test(file));
  if (!isApprovedBrandAsset) failures.push(`محتوى مكرر في ملفات مستقلة: ${duplicates.join(' | ')}`);
}

// Focused Windows/runtime regression checks for the repaired application paths.
const accountPage = await readFile(path.join(root, 'apps/store/src/app/account/page.tsx'), 'utf8').catch(() => '');
const accountLayout = await readFile(path.join(root, 'apps/store/src/app/account/layout.tsx'), 'utf8').catch(() => '');
if (!accountPage.startsWith("'use client';")) failures.push("apps/store/src/app/account/page.tsx must begin with 'use client';");
if (/export\s+const\s+metadata/.test(accountPage)) failures.push('Account Client Component must not export metadata.');
if (!/export\s+const\s+metadata/.test(accountLayout)) failures.push('Account Server Layout must own route metadata.');

const dashboardSource = await readFile(path.join(root, 'apps/admin/src/components/dashboard.tsx'), 'utf8').catch(() => '');
const panelsSource = await readFile(path.join(root, 'apps/admin/src/components/dashboard-panels.tsx'), 'utf8').catch(() => '');
const requiredPanels = ['Intake', 'Stock', 'Customers', 'Transfers', 'Sales', 'Returns', 'Orders', 'Branches', 'Quotas', 'Attendance', 'Shifts', 'Finance', 'Reports', 'Permissions', 'Audit'];
for (const name of requiredPanels) {
  if (!new RegExp(`\\b${name}\\b`).test(dashboardSource) || !new RegExp(`export\\s+function\\s+${name}\\b`).test(panelsSource)) {
    failures.push(`Dashboard panel ${name} is missing or not exported from dashboard-panels.tsx.`);
  }
}
const branchPackage = JSON.parse(await readFile(path.join(root, 'apps/branch-agent/package.json'), 'utf8'));
if (branchPackage.scripts?.dev !== 'node scripts/dev.cjs') failures.push('Branch Agent dev script must use the PowerShell-safe Node runner.');
if (!branchPackage.scripts?.['repair:electron']) failures.push('Branch Agent is missing its Electron repair script.');
const branchRunner = await readFile(path.join(root, 'apps/branch-agent/scripts/dev.cjs'), 'utf8').catch(() => '');
if (!branchRunner.includes("['run', 'build']") || !branchRunner.includes("['exec', 'electron', '.']")) failures.push('Branch Agent dev runner does not build TypeScript before launching Electron.');
const serverAgent = await readFile(path.join(root, 'apps/server-agent/src/index.ts'), 'utf8').catch(() => '');
if (!serverAgent.includes('resolvePgDumpExecutable') || !serverAgent.includes("error.code === 'ENOENT'")) failures.push('Server Agent must detect pg_dump and handle ENOENT.');

for (const required of [
  'apps/admin/public/brand/brand-mark.png',
  'apps/store/public/brand/brand-mark.png',
  'apps/store/public/brand/logo-black.png',
  'apps/store/public/brand/logo-white.png',
  'docs/ORIGINAL-REQUIREMENTS.md',
  'docs/STOREFRONT-CONTENT-MANAGEMENT.md',
]) if (!files.some(file => rel(file) === required)) failures.push(`ملف أساسي مفقود: ${required}`);

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`Release audit passed: ${files.length} files, ${migrationFiles.length} canonical migrations, no empty files/secrets/duplicate source files, valid JSON, no static demo catalog, female-facing store copy, or published placeholder policies.`);
