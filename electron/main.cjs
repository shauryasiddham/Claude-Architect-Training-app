// Keystone — Electron main process.
// Responsibilities: window, persistence (JSON in userData), and the AI tutor bridge,
// which drives the user's locally installed Claude Code CLI (`claude -p`) so that the
// tutor runs on their Claude Pro/Max subscription instead of a paid API key.

const { app, BrowserWindow, ipcMain, shell, Menu, nativeTheme, net, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn, execFile } = require('node:child_process');
const { createUpdater } = require('./updater.cjs');

const isDev = !!process.env.VITE_DEV_SERVER_URL;
let win = null;

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------
const dataDir = () => app.getPath('userData');
const storeFile = () => path.join(dataDir(), 'keystone-progress.json');
const tutorCwd = () => {
  // An empty, dedicated working directory so the CLI never reads unrelated projects.
  const dir = path.join(dataDir(), 'tutor-workspace');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

function readStore() {
  try {
    return JSON.parse(fs.readFileSync(storeFile(), 'utf8'));
  } catch {
    return null;
  }
}

function writeStore(data) {
  fs.mkdirSync(dataDir(), { recursive: true });
  const tmp = storeFile() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, storeFile()); // atomic replace so a crash never corrupts progress
  return true;
}

// ---------------------------------------------------------------------------
// Locating the Claude Code CLI
// GUI apps on macOS do not inherit the shell PATH, so we ask the login shell and
// also probe the usual install locations.
// ---------------------------------------------------------------------------
let cachedClaudePath = null;

function candidatePaths() {
  const home = os.homedir();
  return [
    path.join(home, '.local/bin/claude'),
    path.join(home, '.claude/local/claude'),
    '/opt/homebrew/bin/claude',
    '/usr/local/bin/claude',
    path.join(home, '.npm-global/bin/claude'),
    path.join(home, '.bun/bin/claude'),
    '/usr/bin/claude',
  ];
}

function isExecutable(p) {
  try {
    fs.accessSync(p, fs.constants.X_OK);
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function shellLookup() {
  return new Promise((resolve) => {
    const sh = process.env.SHELL || '/bin/zsh';
    execFile(sh, ['-ilc', 'command -v claude'], { timeout: 8000 }, (err, stdout) => {
      if (err) return resolve(null);
      const line = String(stdout).trim().split('\n').pop();
      resolve(line && isExecutable(line) ? line : null);
    });
  });
}

async function findClaude(customPath) {
  if (customPath) return isExecutable(customPath) ? customPath : null;
  if (cachedClaudePath && isExecutable(cachedClaudePath)) return cachedClaudePath;
  const fromShell = await shellLookup();
  const found = fromShell || candidatePaths().find(isExecutable) || null;
  cachedClaudePath = found;
  return found;
}

// A PATH that includes common bin dirs, so the CLI's own child processes (node, git) resolve.
function augmentedEnv() {
  const extra = ['/opt/homebrew/bin', '/usr/local/bin', path.join(os.homedir(), '.local/bin')];
  const env = { ...process.env };
  env.PATH = [...new Set([...(env.PATH || '').split(':'), ...extra].filter(Boolean))].join(':');
  // Never let an API key in the environment silently switch billing away from the subscription.
  delete env.ANTHROPIC_API_KEY;
  return env;
}

function run(cmd, args, timeoutMs = 15000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: timeoutMs, env: augmentedEnv(), cwd: tutorCwd() }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || ''), error: err ? String(err.message) : null });
    });
  });
}

ipcMain.handle('tutor:status', async (_e, { customPath } = {}) => {
  const bin = await findClaude(customPath);
  if (!bin) return { installed: false, loggedIn: false, path: null };
  const ver = await run(bin, ['--version']);
  const auth = await run(bin, ['auth', 'status']);
  let loggedIn = null;
  let authMethod = null;
  try {
    const parsed = JSON.parse(auth.stdout);
    loggedIn = !!parsed.loggedIn;
    authMethod = parsed.authMethod || null;
  } catch {
    loggedIn = null; // unknown: older CLI without `auth status`; we find out on first message
  }
  return { installed: true, path: bin, version: ver.stdout.trim() || null, loggedIn, authMethod };
});

// ---------------------------------------------------------------------------
// Tutor chat: streams tokens back to the renderer
// ---------------------------------------------------------------------------
const running = new Map(); // requestId -> ChildProcess

function baseArgs({ model, systemPrompt, allowWeb }) {
  const tools = allowWeb ? 'WebSearch,WebFetch' : '';
  const args = [
    '--model', model || 'sonnet',
    '--tools', tools,
    '--strict-mcp-config',
    '--setting-sources', '',
    '--permission-mode', 'default',
  ];
  if (allowWeb) args.push('--allowedTools', 'WebSearch', 'WebFetch');
  if (systemPrompt) args.push('--system-prompt', systemPrompt);
  return args;
}

ipcMain.handle('tutor:send', async (event, req) => {
  const { requestId, message, sessionId, customPath } = req;
  const bin = await findClaude(customPath);
  const send = (payload) => {
    if (!event.sender.isDestroyed()) event.sender.send('tutor:event', { requestId, ...payload });
  };
  if (!bin) {
    send({ type: 'error', error: 'NOT_INSTALLED' });
    return { started: false };
  }

  const args = ['-p', message, '--output-format', 'stream-json', '--verbose', '--include-partial-messages', ...baseArgs(req)];
  if (sessionId) args.push('--resume', sessionId);

  const child = spawn(bin, args, { cwd: tutorCwd(), env: augmentedEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
  running.set(requestId, child);

  let buf = '';
  let stderr = '';
  let sawDelta = false;
  let gotResult = false;

  child.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      let ev;
      try { ev = JSON.parse(line); } catch { continue; }
      handleEvent(ev);
    }
  });

  function handleEvent(ev) {
    if (ev.type === 'system' && ev.subtype === 'init') {
      send({ type: 'session', sessionId: ev.session_id, model: ev.model });
    } else if (ev.type === 'stream_event' && ev.event) {
      const e = ev.event;
      if (ev.parent_tool_use_id) return;
      if (e.type === 'content_block_delta' && e.delta && e.delta.type === 'text_delta') {
        sawDelta = true;
        send({ type: 'delta', text: e.delta.text });
      } else if (e.type === 'content_block_start' && e.content_block && e.content_block.type === 'server_tool_use') {
        send({ type: 'tool', name: e.content_block.name });
      } else if (e.type === 'content_block_start' && e.content_block && e.content_block.type === 'text' && sawDelta) {
        send({ type: 'delta', text: '\n\n' });
      }
    } else if (ev.type === 'assistant' && ev.message && !sawDelta && !ev.parent_tool_use_id) {
      // Fallback for CLIs that do not emit partial messages.
      for (const block of ev.message.content || []) {
        if (block.type === 'text') send({ type: 'delta', text: block.text });
        if (block.type === 'tool_use') send({ type: 'tool', name: block.name });
      }
    } else if (ev.type === 'result') {
      gotResult = true;
      if (ev.is_error) {
        send({ type: 'error', error: classifyError(String(ev.result || ev.subtype || 'Unknown error')), sessionId: ev.session_id });
      } else {
        send({ type: 'done', sessionId: ev.session_id, durationMs: ev.duration_ms });
      }
    }
  }

  child.stderr.on('data', (c) => { stderr += c.toString('utf8'); });
  child.on('error', (err) => send({ type: 'error', error: String(err.message) }));
  child.on('close', (code, signal) => {
    running.delete(requestId);
    if (gotResult) return;
    if (signal) send({ type: 'cancelled' });
    else send({ type: 'error', error: classifyError(stderr || `Claude exited with code ${code}`) });
  });

  return { started: true };
});

function classifyError(text) {
  const t = text.toLowerCase();
  if (t.includes('not logged in') || t.includes('login') || t.includes('authenticate') || t.includes('/login')) return 'NOT_LOGGED_IN';
  if (t.includes('usage limit') || t.includes('rate limit') || t.includes('limit reached')) return 'USAGE_LIMIT: ' + text.slice(0, 300);
  return text.slice(0, 600);
}

ipcMain.handle('tutor:cancel', (_e, { requestId }) => {
  const child = running.get(requestId);
  if (child) child.kill('SIGTERM');
  return true;
});

// ---------------------------------------------------------------------------
// Question Forge: one-shot structured generation via --json-schema
// ---------------------------------------------------------------------------
ipcMain.handle('forge:generate', async (_e, req) => {
  const { prompt, schema, customPath } = req;
  const bin = await findClaude(customPath);
  if (!bin) return { ok: false, error: 'NOT_INSTALLED' };
  const args = ['-p', prompt, '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--no-session-persistence', ...baseArgs(req)];
  return await new Promise((resolve) => {
    const child = spawn(bin, args, { cwd: tutorCwd(), env: augmentedEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), 5 * 60 * 1000);
    child.stdout.on('data', (c) => { out += c; });
    child.stderr.on('data', (c) => { err += c; });
    child.on('error', (e) => { clearTimeout(timer); resolve({ ok: false, error: String(e.message) }); });
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const parsed = JSON.parse(out.trim().split('\n').pop());
        if (parsed.is_error) return resolve({ ok: false, error: classifyError(String(parsed.result || 'error')) });
        const data = parsed.structured_output ?? JSON.parse(parsed.result);
        resolve({ ok: true, data });
      } catch {
        resolve({ ok: false, error: classifyError(err || out || 'Could not parse Claude output') });
      }
    });
  });
});

// ---------------------------------------------------------------------------
// Misc IPC
// ---------------------------------------------------------------------------
ipcMain.handle('store:load', () => readStore());
ipcMain.handle('store:save', (_e, data) => writeStore(data));
ipcMain.handle('store:path', () => storeFile());
ipcMain.handle('app:openExternal', (_e, url) => {
  if (typeof url === 'string' && /^https:\/\//.test(url)) shell.openExternal(url);
  return true;
});
ipcMain.handle('app:setTheme', (_e, theme) => {
  nativeTheme.themeSource = theme === 'dark' ? 'dark' : theme === 'light' ? 'light' : 'system';
  return true;
});

// ---------------------------------------------------------------------------
// Saving before quit: the renderer debounces saves by 400 ms, so ask it to flush first.
// ---------------------------------------------------------------------------
function flushRenderer() {
  if (!win || win.isDestroyed()) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { clearTimeout(t); ipcMain.removeListener('app:flushed', done); resolve(); };
    const t = setTimeout(done, 1500);
    ipcMain.once('app:flushed', done);
    win.webContents.send('app:flush');
  });
}

// ---------------------------------------------------------------------------
// Self-update (see updater.cjs)
// ---------------------------------------------------------------------------
// process.execPath is …/Keystone.app/Contents/MacOS/Keystone
const bundlePath = path.resolve(process.execPath, '..', '..', '..');
let updater = null;
let relaunchAfterUpdate = false;
let readyToQuit = false;

function initUpdater() {
  updater = createUpdater({
    currentVersion: app.getVersion(),
    bundlePath,
    workDir: path.join(dataDir(), 'updates'),
    packaged: app.isPackaged,
    fetchImpl: (url, init) => net.fetch(url, init),
    onState: (state) => {
      for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('updates:state', state);
    },
    log: (...a) => console.warn('[updater]', ...a),
  });
  updater.start();
}

ipcMain.handle('updates:state', () => updater.state());
ipcMain.handle('updates:check', () => updater.check({ manual: true }));
ipcMain.handle('updates:download', () => updater.download());
ipcMain.handle('updates:setAuto', (_e, on) => updater.setAutoDownload(on));
ipcMain.handle('updates:install', () => {
  if (updater.state().phase !== 'ready') return false;
  relaunchAfterUpdate = true;
  app.quit(); // before-quit flushes progress, then spawns the installer with relaunch
  return true;
});
ipcMain.handle('updates:moveToApplications', async () => {
  if (process.platform !== 'darwin' || !app.isPackaged) return false;
  const { response } = await dialog.showMessageBox(win, {
    type: 'question',
    buttons: ['Move to Applications', 'Cancel'],
    defaultId: 0,
    message: 'Move Keystone to your Applications folder?',
    detail: 'Keystone will quit, move itself, and reopen. Your progress is kept.',
  });
  if (response !== 0) return false;
  await flushRenderer();
  try {
    return app.moveToApplicationsFolder();
  } catch (e) {
    dialog.showErrorBox('Could not move Keystone', String(e.message || e));
    return false;
  }
});
ipcMain.handle('app:version', () => app.getVersion());

// ---------------------------------------------------------------------------
// Window
// ---------------------------------------------------------------------------
function createWindow() {
  win = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1080,
    minHeight: 700,
    title: 'Keystone',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 20, y: 20 },
    backgroundColor: '#F4EFE6',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  win.once('ready-to-show', () => win.show());

  // Closing the window: save pending progress first.
  let flushedOnClose = false;
  win.on('close', (e) => {
    if (flushedOnClose || readyToQuit) return; // when quitting, before-quit already saved
    e.preventDefault();
    flushRenderer().finally(() => {
      flushedOnClose = true;
      if (win && !win.isDestroyed()) win.close();
    });
  });

  // Any link that tries to leave the app opens in the default browser instead.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    const allowed = isDev ? url.startsWith(process.env.VITE_DEV_SERVER_URL) : url.startsWith('file://');
    if (!allowed) {
      e.preventDefault();
      if (/^https:\/\//.test(url)) shell.openExternal(url);
    }
  });

  if (isDev) win.loadURL(process.env.VITE_DEV_SERVER_URL);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        ...(isDev ? [{ role: 'toggleDevTools' }] : []),
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  buildMenu();
  createWindow();
  initUpdater();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', (e) => {
  if (readyToQuit) return;
  e.preventDefault();
  flushRenderer().finally(() => {
    readyToQuit = true;
    // A downloaded update installs now: immediately with relaunch if the user asked,
    // otherwise quietly on this quit, ready for next launch.
    if (updater && updater.state().phase === 'ready') updater.spawnInstaller(relaunchAfterUpdate);
    for (const child of running.values()) child.kill('SIGTERM');
    app.quit();
  });
});

app.on('window-all-closed', () => {
  for (const child of running.values()) child.kill('SIGTERM');
  if (process.platform !== 'darwin') app.quit();
});
