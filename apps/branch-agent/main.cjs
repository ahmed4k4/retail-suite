const { app, BrowserWindow, Tray, Menu, nativeImage, dialog, ipcMain } = require('electron');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
let win;
let tray;
let server;
let quitting = false;
const api = `http://127.0.0.1:${process.env.BRANCH_PORT || 4317}`;

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function isAllowedLocalPath(pathname, method) {
  if (method === 'GET') return [
    /^\/v1\/summary$/,
    /^\/v1\/catalog\/search(?:\?.*)?$/,
    /^\/v1\/customers\/search(?:\?.*)?$/,
    /^\/v1\/sales(?:\?[^#]*)?$/,
    /^\/v1\/sales\/[0-9a-f-]{36}\/receipt$/i,
    /^\/v1\/shifts\/current$/,
    /^\/v1\/sync\/outbox$/,
  ].some((rule) => rule.test(pathname));
  if (method === 'POST') return [
    /^\/v1\/sales$/,
    /^\/v1\/returns$/,
    /^\/v1\/customers$/,
    /^\/v1\/shifts\/(?:open|close)$/,
    /^\/v1\/attendance$/,
  ].some((rule) => rule.test(pathname));
  return false;
}

ipcMain.handle('branch:request', async (event, input) => {
  try {
    if (!win || event.sender.id !== win.webContents.id || event.senderFrame !== win.webContents.mainFrame || !String(event.senderFrame.url).startsWith('file://')) {
      return { ok: false, status: 403, data: { error: 'UNTRUSTED_RENDERER' } };
    }
    const pathValue = typeof input?.path === 'string' ? input.path : '';
    const method = input?.method === 'POST' ? 'POST' : 'GET';
    if (!pathValue.startsWith('/v1/') || pathValue.length > 500 || !isAllowedLocalPath(pathValue, method)) {
      return { ok: false, status: 400, data: { error: 'LOCAL_ROUTE_NOT_ALLOWED', message: 'المسار المطلوب غير مسموح.' } };
    }
    const url = new URL(pathValue, api);
    if (url.origin !== api) return { ok: false, status: 400, data: { error: 'INVALID_LOCAL_URL' } };
    let body;
    if (method === 'POST') {
      body = input?.body == null ? {} : input.body;
      if (typeof body === 'string') {
        if (Buffer.byteLength(body, 'utf8') > 256 * 1024) return { ok: false, status: 413, data: { error: 'PAYLOAD_TOO_LARGE' } };
        body = JSON.parse(body);
      }
      if (body == null || typeof body !== 'object' || Array.isArray(body)) return { ok: false, status: 400, data: { error: 'INVALID_BODY' } };
    }
    const response = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json', 'x-branch-token': process.env.BRANCH_LOCAL_TOKEN },
      ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(12000),
    });
    const data = await response.json().catch(() => ({ error: 'INVALID_LOCAL_RESPONSE' }));
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 503, data: { error: 'LOCAL_SERVICE_UNAVAILABLE', message: error?.message || 'تعذر الاتصال بالخدمة المحلية.' } };
  }
});

async function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${api}/health`);
      if (response.ok) return true;
    } catch {}
    await sleep(250);
  }
  throw new Error('لم تستجب خدمة الفرع المحلية خلال المهلة المحددة.');
}
function showWindow() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 760, minHeight: 650, show: false,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.cjs') },
  });
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('close', (event) => { if (tray && !quitting) { event.preventDefault(); win.hide(); } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (!url.startsWith('file://')) event.preventDefault(); });
}

app.whenReady().then(async () => {
  if (!process.env.BRANCH_LOCAL_TOKEN || process.env.BRANCH_LOCAL_TOKEN.length < 32) {
    await dialog.showMessageBox({ type: 'warning', title: 'إعداد الحماية مطلوب', message: 'أضف BRANCH_LOCAL_TOKEN بطول 32 حرفًا على الأقل إلى ملف .env قبل تشغيل نقطة البيع.' });
    app.quit(); return;
  }
  app.setLoginItemSettings({ openAtLogin: true });
  const serverPath = path.join(__dirname, 'dist', 'server.js');
  if (!fs.existsSync(serverPath)) {
    await dialog.showMessageBox({ type: 'error', title: 'ملفات البرنامج غير مكتملة', message: 'لم يتم العثور على dist/server.js. شغّل أمر بناء برنامج الفرع أولًا.' });
    app.quit(); return;
  }
  server = spawn(process.execPath, [serverPath], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'production' }, stdio: 'ignore', windowsHide: true });
  server.on('exit', (code) => { if (!quitting && code !== 0) dialog.showMessageBox({ type: 'error', title: 'توقفت خدمة الفرع', message: `تم إيقاف الخدمة المحلية برمز ${code ?? 'غير معروف'}.` }); });
  try {
    await waitForServer();
    createWindow();
    const iconPath = path.join(__dirname, 'assets', 'brand', 'brand-mark.png');
    const icon = fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty();
    tray = new Tray(icon);
    tray.setToolTip('BIGGEST · Branch POS');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'فتح نقطة البيع', click: showWindow },
      { type: 'separator' },
      { label: 'إغلاق البرنامج', click: () => { quitting = true; app.quit(); } },
    ]));
    tray.on('double-click', showWindow);
  } catch (error) {
    await dialog.showMessageBox({ type: 'error', title: 'تعذر تشغيل الفرع', message: error.message });
    quitting = true; app.quit();
  }
});
app.on('before-quit', () => { quitting = true; if (server && !server.killed) server.kill(); if (tray) tray.destroy(); });
app.on('window-all-closed', () => {});
