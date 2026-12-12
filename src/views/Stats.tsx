import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../lib/nav';
import { activityByDay, computeMastery, dayKey, pct, streak } from '../lib/analytics';
import { DOMAINS, TASKS, EXAM } from '../data/syllabus';
import { BUILT_IN_QUESTIONS } from '../data/questions';
import { isMastered } from '../lib/srs';

export function Stats() {
  const { data, qById, questions } = useStore();
  const { go } = useNav();
  const m = useMemo(() => computeMastery(data, qById, BUILT_IN_QUESTIONS.length), [data, qById]);
  const act = useMemo(() => activityByDay(data.attempts), [data.attempts]);
  const total = data.attempts.length;
  const correct = data.attempts.filter((a) => a.correct).length;
  const mastered = Object.values(data.srs).filter(isMastered).length;
  const [hover, setHover] = useState<string | null>(null);

  // Last 16 weeks, column per week starting Sunday.
  const days = useMemo(() => {
    const out: { key: string; date: Date }[] = [];
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - (16 * 7 - 1) - end.getDay());
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) out.push({ key: dayKey(d.getTime()), date: new Date(d) });
    return out;
  }, []);
  const maxDay = Math.max(1, ...[...act.values()].map((v) => v.total));

  const last30 = useMemo(() => {
    const out: { key: string; label: string; total: number; correct: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = dayKey(d.getTime());
      const v = act.get(k) || { total: 0, correct: 0 };
      out.push({ key: k, label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), ...v });
    }
    return out;
  }, [act]);
  const max30 = Math.max(1, ...last30.map((d) => d.total));

  const tiles = [
    { label: 'Questions answered', value: total.toLocaleString() },
    { label: 'Overall accuracy', value: total ? pct(correct / total) : '—' },
    { label: 'Estimated score', value: total ? String(m.scaled) : '—', sub: `pass ${EXAM.passScaled}` },
    { label: 'Bank coverage', value: pct(m.coverage), sub: `${BUILT_IN_QUESTIONS.length} built-in` },
    { label: 'Mastered cards', value: String(mastered), sub: `${streak(data.attempts)}-day streak` },
  ];

  const heatColor = (v: number, n: number, color: string) =>
    n ? `color-mix(in srgb, ${color} ${Math.round(18 + v * 82)}%, var(--surface))` : 'var(--surface-2)';

  return (
    <div className="page">
      <div className="eyebrow">Progress</div>
      <h1 className="display">Where you <em>stand.</em></h1>

      <div className="grid mt-l" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
        {tiles.map((t) => (
          <div key={t.label} className="card pad" style={{ padding: 18 }}>
            <div className="eyebrow" style={{ fontSize: 10 }}>{t.label}</div>
            <div className="num" style={{ fontSize: 34, fontWeight: 600, lineHeight: 1.1, marginTop: 6 }}>{t.value}</div>
            {t.sub && <div className="small muted">{t.sub}</div>}
          </div>
        ))}
      </div>

      <div className="card pad mt-l">
        <div className="row between">
          <div>
            <div className="h3">Task statement map</div>
            <div className="small muted">All 30 tasks in the exam guide. Deeper color means stronger recent accuracy; grey means not attempted yet. Click any tile to drill it.</div>
          </div>
          <div className="small muted row" style={{ gap: 6 }}>
            <span className="legend-sw" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }} /> none
            <span className="legend-sw" style={{ background: 'color-mix(in srgb, var(--ink-2) 25%, var(--surface))' }} /> weak
            <span className="legend-sw" style={{ background: 'var(--ink-2)' }} /> strong
          </div>
        </div>
        <div className="stack mt" style={{ gap: 6 }}>
          {DOMAINS.map((d) => {
            const tasks = TASKS.filter((t) => t.domain === d.id);
            return (
              <div key={d.id} className="row" style={{ gap: 10, alignItems: 'stretch' }}>
                <div style={{ width: 150, flex: 'none' }} className="small">
                  <b style={{ color: d.color }}>D{d.id}</b> {d.short}
                  <div className="muted num" style={{ fontSize: 11 }}>{m.byDomain[d.id].n ? pct(m.byDomain[d.id].value) : '—'} · {d.weight}%</div>
                </div>
                <div className="heat" style={{ flex: 1, gridTemplateColumns: 'repeat(7, 1fr)' }}>
                  {tasks.map((t) => {
                    const v = m.byTask[t.id];
                    const strong = v.n && v.value > 0.6;
                    return (
                      <button key={t.id} className="heat-cell" title={`${t.id} ${t.title}\n${v.n ? `${pct(v.raw)} recent accuracy · ${v.n} answers` : 'Not attempted'}`}
                        style={{ background: heatColor(v.value, v.n, d.color), color: strong ? 'var(--surface)' : 'var(--ink)' }}
                        onClick={() => go({ name: 'session', title: `Task ${t.id}`, questions: questions.filter((q) => q.task === t.id), mode: 'practice', back: { name: 'stats' } })}>
                        <span>{t.id}</span>
                        <span className="num" style={{ fontWeight: 500, opacity: 0.85 }}>{v.n ? pct(v.raw) : '·'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid g2 mt-l">
        <div className="card pad">
          <div className="h3">Last 30 days</div>
          <div className="small muted">Questions per day. Hover a bar for accuracy.</div>
          <div className="row mt" style={{ alignItems: 'flex-end', gap: 3, height: 150, position: 'relative' }}>
            {last30.map((d) => (
              <div key={d.key} style={{ flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end', cursor: 'default' }}
                onMouseEnter={() => setHover(d.key)} onMouseLeave={() => setHover(null)}>
                <div style={{ width: '100%', height: `${(d.total / max30) * 100}%`, minHeight: d.total ? 4 : 2, borderRadius: '4px 4px 1px 1px', background: d.total ? 'var(--accent)' : 'var(--surface-3)', opacity: hover && hover !== d.key ? 0.45 : 1, transition: 'opacity .15s' }} />
              </div>
            ))}
            {hover && (() => {
              const d = last30.find((x) => x.key === hover)!;
              return <div className="callout small" style={{ position: 'absolute', top: -6, right: 0, padding: '6px 10px', boxShadow: 'var(--shadow-md)', background: 'var(--surface)' }}>
                <b>{d.label}</b> · {d.total} answered{d.total ? ` · ${pct(d.correct / d.total)} correct` : ''}
              </div>;
            })()}
          </div>
          <div className="row between small muted mt-s"><span>{last30[0].label}</span><span>Today</span></div>
        </div>
        <div className="card pad">
          <div className="h3">Study calendar</div>
          <div className="small muted">16 weeks. Every square is a day.</div>
          <div className="cal mt">
            {days.map((d) => {
              const v = act.get(d.key);
              const f = v ? 0.25 + 0.75 * (v.total / maxDay) : 0;
              return <i key={d.key} title={`${d.date.toDateString()}: ${v?.total || 0} questions`} style={v ? { background: `color-mix(in srgb, var(--accent) ${Math.round(f * 100)}%, var(--surface))` } : undefined} />;
            })}
          </div>
          <div className="small muted mt">{act.size} study day{act.size === 1 ? '' : 's'} so far.</div>
        </div>
      </div>
    </div>
  );
}
