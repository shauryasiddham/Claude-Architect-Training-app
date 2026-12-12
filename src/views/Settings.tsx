import { useEffect, useRef, useState } from 'react';
import { Download, Upload, RefreshCw, Trash2 } from 'lucide-react';
import { useStore, DEFAULT_DATA } from '../lib/store';
import { useTutor } from '../lib/tutor';
import { bridge, isDesktop } from '../lib/bridge';
import { Toggle } from '../components/bits';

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
