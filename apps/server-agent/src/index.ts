import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { spawn } from 'node:child_process';
import express, { type Request, type Response, type NextFunction } from 'express';
import cron from 'node-cron';
import XLSX from 'xlsx';
import { Pool } from 'pg';
import { loadConfig } from './config.js';
import { uiRouter } from './ui.js';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);
const cfg = loadConfig();
if (cfg.pgDumpPath) process.env.PG_DUMP_PATH = cfg.pgDumpPath;
const root = path.resolve(cfg.dataDir);
const backupDir = path.resolve(cfg.backupDir || path.join(root, 'backups'));
const archiveDir = path.join(root, 'archive');
for (const directory of [root, backupDir, archiveDir]) fs.mkdirSync(directory, { recursive: true });

const databaseUrl = cfg.localDatabaseUrl;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl, max: 5, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 }) : null;
const port = cfg.port;
const backupSecret = cfg.backupEncryptionKey;
const serverToken = cfg.apiToken;
const timezone = cfg.timezone;

// Missing secrets no longer stop the program: the management UI (http://127.0.0.1:PORT/) is where they are set.
const setupIssues: string[] = [];
if (serverToken.length < 32) setupIssues.push('رمز الـ API غير مضبوط أو أقصر من 32 حرفًا');
if (backupSecret.length < 32) setupIssues.push('مفتاح تشفير النسخ غير مضبوط أو أقصر من 32 حرفًا');
if (!pool) setupIssues.push('رابط قاعدة البيانات المحلية غير مضبوط');
if (setupIssues.length) console.warn('[setup required] ' + setupIssues.join(' | ') + ' — افتح واجهة السيرفر لإكمال الإعداد.');

const logBuffer: string[] = [];
for (const level of ['log', 'warn', 'error'] as const) {
  const original = console[level].bind(console);
  console[level] = (...args: unknown[]) => {
    logBuffer.push(`${new Date().toISOString()} ${level.toUpperCase()} ${args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')}`);
    if (logBuffer.length > 300) logBuffer.shift();
    original(...args);
  };
}

function safeTokenEqual(provided: string | undefined, expected: string): boolean {
  if (!provided || !expected) return false;
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function requireServerToken(req: Request, res: Response, next: NextFunction) {
  if (!safeTokenEqual(req.get('x-server-token'), serverToken)) return res.status(401).json({ error: 'UNAUTHORIZED' });
  next();
}

function encryptionKey(): Buffer {
  if (backupSecret.length < 32) throw new Error('BACKUP_ENCRYPTION_KEY must contain at least 32 characters.');
  return crypto.createHash('sha256').update(backupSecret, 'utf8').digest();
}

function isFile(filePath: string): boolean {
  try { return fs.statSync(filePath).isFile(); } catch { return false; }
}

function resolvePgDumpExecutable(): string {
  const configured = (process.env.PG_DUMP_PATH || '').trim().replace(/^(["'])(.*)\1$/, '$2');
  const executableNames = process.platform === 'win32' ? ['pg_dump.exe', 'pg_dump'] : ['pg_dump'];

  if (configured) {
    const hasPath = path.isAbsolute(configured) || configured.includes('/') || configured.includes('\\');
    if (hasPath) {
      if (isFile(configured)) return configured;
      throw new Error(`لم يتم العثور على pg_dump في المسار المحدد بواسطة PG_DUMP_PATH: ${configured}. تحقق من وجود الملف وصلاحية الوصول إليه.`);
    }
    const names = process.platform === 'win32' && !/\.exe$/i.test(configured) ? [configured, `${configured}.exe`] : [configured];
    for (const directory of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
      for (const name of names) {
        const candidate = path.join(directory.replace(/^"|"$/g, ''), name);
        if (isFile(candidate)) return candidate;
      }
    }
    if (configured !== 'pg_dump' && configured !== 'pg_dump.exe') {
      throw new Error(`PG_DUMP_PATH مضبوط على الأمر "${configured}" لكنه غير موجود في PATH. ضع المسار الكامل إلى pg_dump.exe أو أضف مجلد PostgreSQL\\bin إلى PATH.`);
    }
  }

  for (const directory of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const name of executableNames) {
      const candidate = path.join(directory.replace(/^"|"$/g, ''), name);
      if (isFile(candidate)) return candidate;
    }
  }

  if (process.platform === 'win32') {
    const roots = [process.env.ProgramW6432, process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter((value): value is string => !!value);
    const versions = ['18', '17', '16', '15', '14', '13', '12'];
    for (const rootPath of [...new Set(roots)]) {
      for (const version of versions) {
        const candidate = path.join(rootPath, 'PostgreSQL', version, 'bin', 'pg_dump.exe');
        if (isFile(candidate)) return candidate;
      }
    }
  }

  throw new Error(
    process.platform === 'win32'
      ? 'أداة pg_dump غير موجودة. ثبّت PostgreSQL Command Line Tools، أو أضف مجلد C:\\Program Files\\PostgreSQL\\<version>\\bin إلى PATH، أو عيّن PG_DUMP_PATH إلى المسار الكامل للملف pg_dump.exe ثم أعد تشغيل Server Agent.'
      : 'أداة pg_dump غير موجودة. ثبّت PostgreSQL client tools وأضف pg_dump إلى PATH أو عيّن PG_DUMP_PATH إلى المسار الكامل للأداة.'
  );
}

function pgDump(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    if (!databaseUrl) return reject(new Error('LOCAL_DATABASE_URL is not configured.'));
    let parsed: URL;
    try { parsed = new URL(databaseUrl); } catch { return reject(new Error('LOCAL_DATABASE_URL is invalid.')); }
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) return reject(new Error('LOCAL_DATABASE_URL must use PostgreSQL.'));

    let executable: string;
    try { executable = resolvePgDumpExecutable(); }
    catch (error) { return reject(error); }

    const args = [
      '--format=custom', '--no-owner', '--no-acl',
      '--host', parsed.hostname,
      '--port', String(parsed.port || 5432),
      '--username', decodeURIComponent(parsed.username),
      '--dbname', decodeURIComponent(parsed.pathname.replace(/^\//, '')),
    ];
    const child = spawn(executable, args, {
      windowsHide: true,
      env: {
        ...process.env,
        PGPASSWORD: parsed.password ? decodeURIComponent(parsed.password) : (process.env.PGPASSWORD || ''),
        PGSSLMODE: parsed.searchParams.get('sslmode') || process.env.PGSSLMODE || 'prefer',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const chunks: Buffer[] = [];
    let stderr = '';
    let settled = false;
    const fail = (error: Error) => { if (settled) return; settled = true; reject(error); };
    child.stdout.on('data', data => chunks.push(Buffer.from(data)));
    child.stderr.on('data', data => { stderr += data.toString(); });
    child.once('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') {
        fail(new Error('تعذر تشغيل pg_dump لأن Windows لم يعثر على الملف التنفيذي. راجع PG_DUMP_PATH وتأكد من تثبيت PostgreSQL Client Tools ثم أعد تشغيل خدمة النسخ الاحتياطي.'));
        return;
      }
      fail(new Error(`فشل تشغيل pg_dump: ${error.message}`));
    });
    child.once('close', code => {
      if (settled) return;
      if (code === 0) { settled = true; resolve(Buffer.concat(chunks)); return; }
      fail(new Error(stderr.trim() || `pg_dump exited with code ${code ?? 'unknown'}`));
    });
  });
}

async function writeAtomic(destination: string, content: Buffer) {
  const temporary = `${destination}.${process.pid}.${crypto.randomBytes(5).toString('hex')}.partial`;
  try {
    await fs.promises.writeFile(temporary, content, { flag: 'wx' });
    await fs.promises.rename(temporary, destination);
  } catch (error) {
    await fs.promises.rm(temporary, { force: true }).catch(() => undefined);
    throw error;
  }
}

async function createEncryptedBackup(label: 'daily' | 'weekly' | 'monthly' = 'daily') {
  const startedAt = new Date();
  const fileName = `retail-${label}-${startedAt.toISOString().replace(/[:.]/g, '-')}.dump.gz.enc`;
  const destination = path.join(backupDir, fileName);
  const dump = await pgDump();
  const compressed = await gzip(dump, { level: 9 });
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  const tag = cipher.getAuthTag();
  const envelope = Buffer.concat([Buffer.from('RSB1'), iv, tag, encrypted]);
  await writeAtomic(destination, envelope);
  return { file: destination, bytes: envelope.byteLength, startedAt: startedAt.toISOString(), encrypted: true };
}

function decryptEnvelope(envelope: Buffer): Buffer {
  if (envelope.length < 32 || envelope.subarray(0, 4).toString('ascii') !== 'RSB1') throw new Error('Invalid backup format or header.');
  const iv = envelope.subarray(4, 16);
  const tag = envelope.subarray(16, 32);
  const ciphertext = envelope.subarray(32);
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

async function verifyBackup(fileName: string) {
  if (!/^[a-zA-Z0-9._-]+\.enc$/.test(fileName)) throw new Error('Invalid backup filename.');
  const filePath = path.join(backupDir, fileName);
  const envelope = await fs.promises.readFile(filePath);
  const compressed = decryptEnvelope(envelope);
  const dump = await gunzip(compressed);
  if (dump.length < 100 || dump.subarray(0, 5).toString('binary') !== 'PGDMP') throw new Error('Decrypted content is not a valid PostgreSQL custom dump.');
  return { file: fileName, encrypted: true, verified: true, decryptedBytes: dump.byteLength };
}

function prune(label: 'daily' | 'weekly' | 'monthly', keep: number) {
  const files = fs.readdirSync(backupDir)
    .filter(file => file.startsWith(`retail-${label}-`) && file.endsWith('.dump.gz.enc'))
    .sort().reverse();
  for (const file of files.slice(keep)) fs.rmSync(path.join(backupDir, file), { force: true });
}

async function exportWeekly() {
  if (!pool) throw new Error('LOCAL_DATABASE_URL is not configured.');
  const queries: Record<string, string> = {
    Sales: `select invoice_no,branch_id,total_minor,paid_minor,occurred_at from sales where occurred_at >= now()-interval '7 days' order by occurred_at`,
    Stock: `select variant_id,location_id,kind,quantity_delta,created_at from stock_movements where created_at >= now()-interval '7 days' order by created_at`,
    Transfers: `select document_no,from_location,to_location,status,created_at from transfers where created_at >= now()-interval '7 days' order by created_at`,
    Intakes: `select document_no,location_id,status,created_at from stock_intakes where created_at >= now()-interval '7 days' order by created_at`,
    Expenses: `select branch_id,category,amount_minor,description,created_at from expenses where created_at >= now()-interval '7 days' order by created_at`,
  };
  const workbook = XLSX.utils.book_new();
  for (const [sheet, sql] of Object.entries(queries)) {
    const { rows } = await pool.query(sql);
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), sheet);
  }
  const file = path.join(archiveDir, `weekly-${new Date().toISOString().slice(0, 10)}.xlsx`);
  const output = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  await writeAtomic(file, output);
  return file;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));
async function healthSnapshot() {
  let databaseOk = false;
  if (pool) {
    try { await pool.query('select 1'); databaseOk = true; } catch { databaseOk = false; }
  }
  const disk = fs.statfsSync(root);
  let backupTool: { available: boolean; executable?: string; error?: string };
  try { backupTool = { available: true, executable: resolvePgDumpExecutable() }; }
  catch (error) { backupTool = { available: false, error: error instanceof Error ? error.message : 'pg_dump غير متاح.' }; }
  return {
    ok: databaseOk || !pool,
    backupTool,
    hostname: os.hostname(),
    dataPath: root,
    backupPath: backupDir,
    freeDiskBytes: disk.bavail * disk.bsize,
    freeMemoryBytes: os.freemem(),
    uptimeSeconds: Math.floor(os.uptime()),
    databaseConfigured: !!pool,
    databaseOk,
    timezone,
    setupIssues,
  };
}
app.get('/health', async (_req, res) => {
  const body = await healthSnapshot();
  res.status(body.ok ? 200 : 503).json(body);
});

function listBackupFiles() {
  const files = fs.readdirSync(backupDir)
    .filter(file => file.startsWith('retail-') && file.endsWith('.dump.gz.enc'))
    .map(file => {
      const stat = fs.statSync(path.join(backupDir, file));
      return { file, bytes: stat.size, modifiedAt: stat.mtime.toISOString() };
    })
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
  return files;
}
app.get('/admin/backups', requireServerToken, (_req, res) => { res.json({ backups: listBackupFiles() }); });

app.use(uiRouter({
  config: cfg,
  health: healthSnapshot,
  listBackups: listBackupFiles,
  runBackup: async label => { const result = await createEncryptedBackup(label); prune(label, label === 'weekly' ? cfg.keepWeekly : label === 'monthly' ? cfg.keepMonthly : cfg.keepDaily); return result; },
  verifyBackup: file => verifyBackup(file),
  testDatabase: async url => { const probe = new Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 5000 }); try { const { rows } = await probe.query('select current_database() as db, version() as v'); return `متصل بقاعدة ${rows[0].db}`; } finally { await probe.end().catch(() => undefined); } },
  logs: () => logBuffer,
  restart: () => { console.log('[restart requested from UI]'); process.exit(0); },
}));

app.post('/admin/backup', requireServerToken, async (req, res) => {
  const label = req.body?.label;
  if (label !== undefined && !['daily', 'weekly', 'monthly'].includes(label)) return res.status(400).json({ error: 'INVALID_BACKUP_LABEL' });
  try {
    const result = await createEncryptedBackup(label || 'daily');
    prune(label || 'daily', label === 'weekly' ? cfg.keepWeekly : label === 'monthly' ? cfg.keepMonthly : cfg.keepDaily);
    res.json({ ok: true, ...result });
  } catch (error) {
    res.status(503).json({ error: error instanceof Error ? error.message : 'BACKUP_FAILED' });
  }
});

app.post('/admin/backup/verify', requireServerToken, async (req, res) => {
  try { res.json({ ok: true, ...(await verifyBackup(String(req.body?.file || ''))) }); }
  catch (error) { res.status(422).json({ error: error instanceof Error ? error.message : 'BACKUP_VERIFY_FAILED' }); }
});

app.post('/admin/export-weekly', requireServerToken, async (_req, res) => {
  try { res.json({ ok: true, file: await exportWeekly() }); }
  catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'EXPORT_FAILED' }); }
});

cron.schedule(cfg.dailyCron, async () => {
  try { const result = await createEncryptedBackup('daily'); prune('daily', cfg.keepDaily); console.log('[daily backup]', result.file); }
  catch (error) { console.error('[daily backup failed]', error instanceof Error ? error.message : error); }
}, { timezone });
cron.schedule(cfg.weeklyCron, async () => {
  try {
    const result = await createEncryptedBackup('weekly');
    prune('weekly', cfg.keepWeekly);
    console.log('[weekly backup]', result.file);
    console.log('[weekly export]', await exportWeekly());
  } catch (error) { console.error('[weekly backup failed]', error instanceof Error ? error.message : error); }
}, { timezone });
cron.schedule(cfg.monthlyCron, async () => {
  try { const result = await createEncryptedBackup('monthly'); prune('monthly', cfg.keepMonthly); console.log('[monthly backup]', result.file); }
  catch (error) { console.error('[monthly backup failed]', error instanceof Error ? error.message : error); }
}, { timezone });

const server = app.listen(port, '127.0.0.1', () => console.log(`Server Agent listening on 127.0.0.1:${port} (${timezone})`));
async function shutdown() {
  server.close();
  await pool?.end().catch(() => undefined);
  process.exit(0);
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
