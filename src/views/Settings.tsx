import { useEffect, useRef, useState } from 'react';
import { Download, Upload, RefreshCw, Trash2, ArrowDownToLine, RotateCw, FolderInput } from 'lucide-react';
import { useStore, DEFAULT_DATA } from '../lib/store';
import { useTutor } from '../lib/tutor';
import { bridge, isDesktop } from '../lib/bridge';
import { Toggle, Markdown } from '../components/bits';
import { useUpdates } from '../lib/updates';

export function Settings() {
  const { data, setSettings, update } = useStore();
  const tutor = useTutor();
  const s = data.settings;
  const [path, setPath] = useState(s.claudePath);
  const [storePath, setStorePath] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { bridge.store.path().then(setStorePath); }, []);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `keystone-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const importData = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text());
      if (parsed?.version !== 1) throw new Error('Not a Keystone export');
      if (confirm('Replace your current progress with this file?')) update(() => ({ ...DEFAULT_DATA, ...parsed }));
    } catch (e) {
      alert('Could not import: ' + (e as Error).message);
    }
  };

  const st = tutor.status;
  const up = useUpdates();

  return (
    <div className="page narrow">
      <div className="eyebrow">Settings</div>
      <h1 className="display">Make it <em>yours.</em></h1>

      <div className="h3 mt-l">Appearance</div>
      <div className="card pad mt-s" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <div className="setting-row">
          <div className="lbl"><b>Theme</b><span>Paper by day, lamplight by night.</span></div>
          <div className="seg">{(['light', 'dark', 'system'] as const).map((t) => <button key={t} className={s.theme === t ? 'on' : ''} onClick={() => setSettings({ theme: t })}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
        </div>
      </div>

      <div className="h3 mt-l">Study plan</div>
      <div className="card pad mt-s" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <div className="setting-row">
          <div className="lbl"><b>Exam date</b><span>Shows a countdown on Today.</span></div>
          <input type="date" className="input" style={{ width: 180 }} value={s.examDate} onChange={(e) => setSettings({ examDate: e.target.value })} />
        </div>
        <div className="setting-row">
          <div className="lbl"><b>Daily goal</b><span>Questions per day. Short daily sessions beat occasional cramming.</span></div>
          <div className="seg">{[10, 20, 30, 50].map((n) => <button key={n} className={s.dailyGoal === n ? 'on' : ''} onClick={() => setSettings({ dailyGoal: n })}>{n}</button>)}</div>
        </div>
      </div>

      <div className="h3 mt-l">AI tutor</div>
      <div className="card pad mt-s" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <div className="setting-row">
          <div className="lbl">
            <b>Connection</b>
            <span>{!isDesktop ? 'Browser preview: the tutor works in the desktop app only.' : !st ? 'Checking…' : !st.installed ? 'Claude Code not found.' : `Claude Code ${st.version || ''} at ${st.path}${st.loggedIn === false ? ' · not signed in' : st.loggedIn ? ` · signed in (${st.authMethod || 'subscription'})` : ''}`}</span>
          </div>
          <button className="btn sm" onClick={tutor.refreshStatus} disabled={tutor.checking}><RefreshCw className={tutor.checking ? 'spin' : ''} /> Check</button>
        </div>
        <div className="setting-row">
          <div className="lbl"><b>Model</b><span>Sonnet is the best balance for studying. Opus thinks deeper but uses your Pro limits faster. Haiku is quickest.</span></div>
          <div className="seg">{(['haiku', 'sonnet', 'opus'] as const).map((m) => <button key={m} className={s.tutorModel === m ? 'on' : ''} onClick={() => setSettings({ tutorModel: m })}>{m[0].toUpperCase() + m.slice(1)}</button>)}</div>
        </div>
        <div className="setting-row">
          <div className="lbl"><b>Let the tutor look things up</b><span>Allows web search and fetch so it can check current Claude docs. Read-only: it can't touch your files.</span></div>
          <Toggle on={s.allowWeb} onChange={(v) => setSettings({ allowWeb: v })} />
        </div>
        <div className="setting-row">
          <div className="lbl"><b>Custom Claude Code path</b><span>Only needed if Keystone can't find <code>claude</code> automatically. In Terminal, <code>which claude</code> shows the path.</span></div>
          <div className="row" style={{ width: 300 }}>
            <input className="input" placeholder="/Users/you/.local/bin/claude" value={path} onChange={(e) => setPath(e.target.value)} />
            <button className="btn sm" onClick={() => setSettings({ claudePath: path.trim() })}>Save</button>
          </div>
        </div>
      </div>

      <div className="h3 mt-l">Updates</div>
      <div className="card pad mt-s" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <UpdatesSection up={up} />
      </div>

      <div className="h3 mt-l">Your data</div>
      <div className="card pad mt-s" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <div className="setting-row">
          <div className="lbl"><b>Stored locally</b><span className="mono" style={{ wordBreak: 'break-all' }}>{storePath}</span></div>
        </div>
        <div className="setting-row">
          <div className="lbl"><b>Backup</b><span>Export or restore your progress as a JSON file.</span></div>
          <button className="btn sm" onClick={exportData}><Download /> Export</button>
          <button className="btn sm" onClick={() => fileRef.current?.click()}><Upload /> Import</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
        </div>
        <div className="setting-row">
          <div className="lbl"><b>Reset everything</b><span>Clears answers, reviews, exams, forged questions and chat.</span></div>
          <button className="btn sm" style={{ color: 'var(--bad)' }} onClick={() => confirm('Erase all progress? This cannot be undone.') && update(() => ({ ...DEFAULT_DATA, settings: data.settings }))}><Trash2 /> Reset</button>
        </div>
      </div>
      <p className="small muted mt-l">Keystone is an independent study tool and isn't affiliated with or endorsed by Anthropic. Questions marked "Official sample" come from Anthropic's public exam guide; all others are original practice material.</p>
    </div>
  );
}

function UpdatesSection({ up }: { up: ReturnType<typeof useUpdates> }) {
  if (!up) return <div className="setting-row"><div className="lbl"><b>Version</b><span>Checking…</span></div></div>;
  const when = up.lastChecked ? new Date(up.lastChecked).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : null;
  let status: string;
  switch (up.phase) {
    case 'checking': status = 'Checking for updates…'; break;
    case 'up-to-date': status = `You're on the latest version.${when ? ` Last checked ${when}.` : ''}`; break;
    case 'available': status = `Version ${up.latest} is available.`; break;
    case 'downloading': status = `Downloading ${up.latest}… ${Math.round(up.progress * 100)}%`; break;
    case 'ready': status = `Version ${up.latest} is downloaded and verified. It installs when you restart or quit Keystone.`; break;
    case 'error': status = up.error || 'Update failed.'; break;
    default: status = up.support.ok ? 'Checks automatically every few hours.' : '';
  }
  const busy = up.phase === 'checking' || up.phase === 'downloading';
  return (
    <>
      <div className="setting-row">
        <div className="lbl">
          <b>Keystone {up.current}</b>
          <span style={up.phase === 'error' ? { color: 'var(--bad)' } : undefined}>{up.support.ok ? status : up.support.message}</span>
          {up.phase === 'downloading' && <div className="bar mt-s" style={{ height: 5 }}><i style={{ width: `${up.progress * 100}%`, background: 'var(--accent)' }} /></div>}
        </div>
        {up.support.ok && up.phase === 'ready' && <button className="btn sm primary" onClick={() => bridge.updates.install()}><RotateCw /> Restart to update</button>}
        {up.support.ok && up.phase === 'available' && !up.autoDownload && <button className="btn sm" onClick={() => bridge.updates.download()}><ArrowDownToLine /> Download</button>}
        {up.support.ok && up.phase !== 'ready' && <button className="btn sm" disabled={busy} onClick={() => bridge.updates.check()}><RefreshCw className={busy ? 'spin' : ''} /> Check now</button>}
        {!up.support.ok && (up.support.reason === 'translocated' || up.support.reason === 'readonly') && (
          <button className="btn sm" onClick={() => bridge.updates.moveToApplications()}><FolderInput /> Move to Applications</button>
        )}
      </div>
      {up.support.ok && (
        <div className="setting-row">
          <div className="lbl"><b>Download updates automatically</b><span>Updates are checked against a SHA-256 checksum and installed the next time Keystone restarts. Your progress is never touched.</span></div>
          <Toggle on={up.autoDownload} onChange={(v) => bridge.updates.setAuto(v)} />
        </div>
      )}
      {up.notes && up.latest && up.phase !== 'up-to-date' && (
        <div className="setting-row" style={{ display: 'block' }}>
          <div className="lbl"><b>What's new in {up.latest}</b></div>
          <div className="small"><Markdown>{up.notes}</Markdown></div>
        </div>
      )}
    </>
  );
}
