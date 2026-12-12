import { RotateCw, BookOpen, Flame, Gauge, Hammer, LibraryBig, ListChecks, RotateCcw, Settings, Sparkles, Timer, BarChart3 } from 'lucide-react';
import { useMemo } from 'react';
import { Logo } from './bits';
import { useNav, type Route } from '../lib/nav';
import { useStore } from '../lib/store';
import { dueIds, streak, todayCount } from '../lib/analytics';
import { useUpdates } from '../lib/updates';
import { bridge } from '../lib/bridge';

export function Sidebar() {
  const { route, go } = useNav();
  const { data, qById } = useStore();
  const due = useMemo(() => dueIds(data, qById).length, [data, qById]);
  const s = useMemo(() => streak(data.attempts), [data.attempts]);
  const today = todayCount(data.attempts);
  const goal = data.settings.dailyGoal;
  const up = useUpdates();

  const active = (names: Route['name'][]) => names.includes(route.name);
  const item = (names: Route['name'][], target: Route, icon: React.ReactNode, label: string, badge?: number) => (
    <button className={`nav-item no-drag ${active(names) ? 'active' : ''}`} onClick={() => go(target)}>
      {icon}
      <span>{label}</span>
      {!!badge && <span className="nav-badge">{badge}</span>}
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="titlebar drag" />
      <div className="brand drag">
        <Logo className="brand-mark" />
        <div>
          <div className="brand-name">Keystone</div>
          <div className="brand-sub">CCA-F Trainer</div>
        </div>
      </div>
      <nav className="nav">
        {item(['home'], { name: 'home' }, <Gauge />, 'Today')}
        {item(['learn'], { name: 'learn' }, <BookOpen />, 'Learn')}
        {item(['practice', 'session'], { name: 'practice' }, <ListChecks />, 'Practice')}
        {item(['review'], { name: 'review' }, <RotateCcw />, 'Review', due)}
        {item(['exam', 'exam-run', 'exam-result'], { name: 'exam' }, <Timer />, 'Mock Exam')}
        <div className="nav-label">Toolkit</div>
        {item(['stats'], { name: 'stats' }, <BarChart3 />, 'Progress')}
        {item(['glossary'], { name: 'glossary' }, <LibraryBig />, 'Glossary')}
        {item(['forge'], { name: 'forge' }, <Hammer />, 'Question Forge')}
        {item(['settings'], { name: 'settings' }, <Settings />, 'Settings')}
      </nav>
      <div className="sidebar-foot">
        {up?.phase === 'ready' && (
          <button className="update-card no-drag" onClick={() => bridge.updates.install()} title="Restart Keystone to install the update">
            <RotateCw />
            <div>
              <b>Update ready</b>
              <span>Version {up.latest} · Restart</span>
            </div>
          </button>
        )}
        <div className="streak-card">
          <Flame style={{ width: 22, height: 22, color: s ? 'var(--accent)' : 'var(--ink-3)' }} />
          <div style={{ flex: 1 }}>
            <div className="row" style={{ gap: 6, alignItems: 'baseline' }}>
              <span className="streak-num">{s}</span>
              <span className="small muted">day streak</span>
            </div>
            <div className="bar mt-s" style={{ height: 5 }}>
              <i style={{ width: `${Math.min(1, today / goal) * 100}%`, background: 'var(--accent)' }} />
            </div>
            <div className="small muted" style={{ marginTop: 4, fontSize: 11 }}>
              {today >= goal ? <><Sparkles style={{ width: 11, height: 11, verticalAlign: -1 }} /> Daily goal done</> : `${today} / ${goal} questions today`}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
