// Keystone self-updater.
//
// Why not electron-updater / Squirrel.Mac? Those require the app to be signed with a paid
// Apple Developer ID certificate. Keystone is free and ad-hoc signed, so it updates itself:
//
//   1. Read `latest.json` from the newest GitHub release (a CDN redirect, not the rate-limited API).
//   2. If it is newer, stream the zip to Application Support while hashing it (SHA-256).
//   3. Refuse it unless the hash matches, it unpacks to Keystone.app, its version matches,
//      and `codesign --verify` says the bundle is intact.
//   4. On "Restart to update" (or the next quit), a detached script waits for Keystone to exit,
//      swaps the bundle in place (keeping the old one until the swap succeeds) and relaunches.
//
// Your progress lives in Application Support, outside the app bundle, so updates never touch it.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile, spawn } = require('node:child_process');
const { Readable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const REPO = 'shauryasiddham/claude-architect-training-app';
const MANIFEST_URL = `https://github.com/${REPO}/releases/latest/download/latest.json`;
const assetUrl = (version, name) => `https://github.com/${REPO}/releases/download/v${version}/${name}`;
const CHECK_EVERY_MS = 4 * 60 * 60 * 1000;

function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(String(v || '').trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** >0 if a is newer than b, <0 if older, 0 if equal or unparseable. */
function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

function exec(cmd, args, timeout = 120000) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${path.basename(cmd)} failed: ${String(stderr || err.message).trim().slice(0, 300)}`));
      else resolve(String(stdout));
    });
  });
}

// macOS implementations of the platform steps. Injected so the logic can be tested elsewhere.
const macOps = {
  extract: (zip, dest) => exec('/usr/bin/ditto', ['-x', '-k', zip, dest]),
  bundleVersion: async (appPath) =>
    (await exec('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', path.join(appPath, 'Contents', 'Info.plist')])).trim(),
  verifySignature: (appPath) => exec('/usr/bin/codesign', ['--verify', '--deep', '--strict', appPath]),
  // The download came from this app, over HTTPS, and passed the checks above, so it is safe to
  // clear the quarantine flag (if any) that would otherwise make Gatekeeper ask again.
  clearQuarantine: (appPath) => exec('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', appPath]).catch(() => {}),
};

const INSTALL_SCRIPT = `#!/bin/bash
# Keystone update installer: waits for the app to quit, swaps the bundle, relaunches.
pid="$1"; old="$2"; new="$3"; relaunch="$4"
for _ in $(seq 1 300); do kill -0 "$pid" 2>/dev/null || break; sleep 0.1; done
backup="$(dirname "$old")/.Keystone-previous.app"
rm -rf "$backup"
if mv "$old" "$backup"; then
  if mv "$new" "$old"; then
    rm -rf "$backup"
  else
    mv "$backup" "$old"
  fi
fi
if [ "$relaunch" = "1" ]; then open "$old"; fi
`;

function createUpdater(opts) {
  const {
    currentVersion,
    bundlePath, // …/Keystone.app
    workDir, // …/Application Support/Keystone/updates
    packaged,
    platform = process.platform,
    arch = process.arch,
    fetchImpl = fetch,
    ops = macOps,
    onState = () => {},
    log = () => {},
  } = opts;

  const settingsFile = path.join(workDir, 'settings.json');
  let settings = { autoDownload: true };
  try { settings = { ...settings, ...JSON.parse(fs.readFileSync(settingsFile, 'utf8')) }; } catch { /* defaults */ }

  const state = {
    phase: 'idle', // idle | checking | up-to-date | available | downloading | ready | error
    current: currentVersion,
    latest: null,
    notes: '',
    progress: 0,
    error: null,
    lastChecked: null,
    autoDownload: settings.autoDownload,
    support: support(),
  };
  let manifest = null;
  let staged = null; // path to the verified new Keystone.app
  let busy = null; // in-flight check/download promise
  let timer = null;

  function support() {
    if (!packaged) return { ok: false, reason: 'dev', message: 'Updates are only available in the installed app.' };
    if (platform !== 'darwin') return { ok: false, reason: 'platform', message: 'Self-update is only built for macOS.' };
    if (!bundlePath || !bundlePath.endsWith('.app')) return { ok: false, reason: 'bundle', message: 'Could not locate the Keystone app bundle.' };
    if (bundlePath.includes('/AppTranslocation/')) {
      return { ok: false, reason: 'translocated', message: 'macOS is running Keystone from a temporary, read-only copy. Move it to your Applications folder to enable updates.' };
    }
    try {
      fs.accessSync(path.dirname(bundlePath), fs.constants.W_OK);
    } catch {
      return { ok: false, reason: 'readonly', message: `Keystone can't write to ${path.dirname(bundlePath)}. Move it to your Applications folder to enable updates.` };
    }
    return { ok: true };
  }

  function set(patch) {
    Object.assign(state, patch);
    onState({ ...state });
  }

  function saveSettings() {
    fs.mkdirSync(workDir, { recursive: true });
    fs.writeFileSync(settingsFile, JSON.stringify(settings));
  }

  function assetName() {
    return `Keystone-mac-${arch}.zip`;
  }

  async function check({ manual = false } = {}) {
    if (busy) return busy;
    if (!state.support.ok) return { ...state };
    if (state.phase === 'ready') return { ...state }; // already staged; nothing newer is installed until restart
    busy = (async () => {
      set({ phase: 'checking', error: null });
      try {
        const res = await fetchImpl(MANIFEST_URL, { headers: { 'User-Agent': 'Keystone-Updater', 'Cache-Control': 'no-cache' } });
        if (res.status === 404) {
          set({ phase: 'up-to-date', lastChecked: Date.now() }); // no releases published yet
          return;
        }
        if (!res.ok) throw new Error(`Update server answered ${res.status}`);
        const m = await res.json();
        if (!parseVersion(m.version) || !m.assets) throw new Error('The update manifest is malformed.');
        manifest = m;
        const newer = compareVersions(m.version, currentVersion) > 0;
        if (!newer) {
          set({ phase: 'up-to-date', latest: m.version, notes: m.notes || '', lastChecked: Date.now() });
          return;
        }
        if (!m.assets[assetName()]) throw new Error(`Version ${m.version} has no build for this Mac (${arch}).`);
        set({ phase: 'available', latest: m.version, notes: m.notes || '', lastChecked: Date.now() });
        if (settings.autoDownload || manual) {
          busy = null;
          await download();
        }
      } catch (e) {
        log('update check failed', e);
        set({ phase: 'error', error: friendly(e), lastChecked: Date.now() });
      }
    })().finally(() => { busy = null; });
    await busy;
    return { ...state };
  }

  async function download() {
    if (!manifest || state.phase === 'ready') return { ...state };
    if (busy) return busy;
    const version = manifest.version;
    const asset = manifest.assets[assetName()];
    busy = (async () => {
      const dir = path.join(workDir, version);
      try {
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(dir, { recursive: true });
        set({ phase: 'downloading', progress: 0, error: null });

        const zipPath = path.join(dir, assetName());
        const res = await fetchImpl(assetUrl(version, assetName()), { headers: { 'User-Agent': 'Keystone-Updater' } });
        if (!res.ok || !res.body) throw new Error(`Download failed (${res.status})`);
        const total = Number(res.headers.get('content-length')) || asset.size || 0;
        const hash = crypto.createHash('sha256');
        let received = 0;
        let lastEmit = 0;
        const meter = new Transform({
          transform(chunk, _enc, cb) {
            hash.update(chunk);
            received += chunk.length;
            if (total && Date.now() - lastEmit > 150) {
              lastEmit = Date.now();
              set({ progress: Math.min(0.99, received / total) });
            }
            cb(null, chunk);
          },
        });
        // pipeline() turns any network or disk error into a rejection (handled below).
        await pipeline(Readable.fromWeb(res.body), meter, fs.createWriteStream(zipPath));

        const digest = hash.digest('hex');
        if (digest !== String(asset.sha256).toLowerCase()) {
          throw new Error('The download was corrupted (checksum mismatch), so it was discarded.');
        }

        const unpacked = path.join(dir, 'unpacked');
        fs.mkdirSync(unpacked);
        await ops.extract(zipPath, unpacked);
        const appPath = path.join(unpacked, 'Keystone.app');
        if (!fs.existsSync(appPath)) throw new Error('The update did not contain Keystone.app.');
        const bundled = await ops.bundleVersion(appPath);
        if (compareVersions(bundled, version) !== 0) throw new Error(`The update claims ${version} but contains ${bundled}.`);
        await ops.verifySignature(appPath);
        await ops.clearQuarantine(appPath);
        fs.rmSync(zipPath, { force: true });

        staged = appPath;
        set({ phase: 'ready', progress: 1 });
      } catch (e) {
        log('update download failed', e);
        fs.rmSync(dir, { recursive: true, force: true });
        set({ phase: 'error', error: friendly(e) });
      }
    })().finally(() => { busy = null; });
    await busy;
    return { ...state };
  }

  /** Launch the detached installer. The caller must quit the app right after. */
  function spawnInstaller(relaunch) {
    if (state.phase !== 'ready' || !staged || !fs.existsSync(staged)) return false;
    const script = path.join(workDir, 'install.sh');
    fs.writeFileSync(script, INSTALL_SCRIPT, { mode: 0o755 });
    const child = spawn('/bin/bash', [script, String(process.pid), bundlePath, staged, relaunch ? '1' : '0'], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
    staged = null;
    return true;
  }

  async function setAutoDownload(on) {
    settings.autoDownload = !!on;
    saveSettings();
    set({ autoDownload: settings.autoDownload });
    if (on && state.phase === 'available') await download();
    return { ...state };
  }

  /** Remove leftovers from earlier updates (already-installed versions, failed downloads). */
  function cleanup() {
    try {
      for (const name of fs.readdirSync(workDir)) {
        const full = path.join(workDir, name);
        if (fs.statSync(full).isDirectory() && compareVersions(name, currentVersion) <= 0) fs.rmSync(full, { recursive: true, force: true });
      }
    } catch { /* nothing to clean */ }
  }

  function start() {
    cleanup();
    if (!state.support.ok) return;
    setTimeout(() => check(), 8000);
    timer = setInterval(() => check(), CHECK_EVERY_MS);
  }

  function stop() {
    if (timer) clearInterval(timer);
  }

  return {
    state: () => ({ ...state }),
    check,
    download,
    spawnInstaller,
    setAutoDownload,
    start,
    stop,
    refreshSupport: () => set({ support: support() }),
  };
}

function friendly(e) {
  const msg = String((e && e.message) || e);
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|network|fetch failed|ERR_INTERNET/i.test(msg)) {
    return "Couldn't reach GitHub. Check your internet connection and try again.";
  }
  return msg.slice(0, 300);
}

module.exports = { createUpdater, compareVersions, parseVersion, MANIFEST_URL, INSTALL_SCRIPT };
