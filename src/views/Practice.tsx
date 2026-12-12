import { useMemo, useState } from 'react';
import { Play, Sparkles } from 'lucide-react';
import { useStore } from '../lib/store';
import { useNav } from '../lib/nav';
import { computeMastery, smartMix, shuffle, dueIds } from '../lib/analytics';
import { DOMAINS, SCENARIOS, TASKS, domainById } from '../data/syllabus';
import { BUILT_IN_QUESTIONS } from '../data/questions';
import type { Question } from '../data/types';

type Source = 'smart' | 'domain' | 'task' | 'scenario' | 'official' | 'mistakes' | 'flagged' | 'unseen' | 'forge';

export function Practice() {
  const { data, questions, qById } = useStore();
  const { go } = useNav();
  const m = useMemo(() => computeMastery(data, qById, BUILT_IN_QUESTIONS.length), [data, qById]);
  const [source, setSource] = useState<Source>('smart');
  const [domain, setDomain] = useState(1);
  const [task, setTask] = useState('1.1');
  const [scenario, setScenario] = useState(1);
  const [count, setCount] = useState(15);

  const lastByQ = useMemo(() => {
    const mm = new Map<string, boolean>();
    for (const a of data.attempts) mm.set(a.qid, a.correct);
    return mm;
  }, [data.attempts]);

  const pools: Record<Source, Question[]> = useMemo(() => ({
    smart: questions,
    domain: questions.filter((q) => q.task.startsWith(`${domain}.`)),
    task: questions.filter((q) => q.task === task),
    scenario: questions.filter((q) => q.scenario === scenario),
    official: questions.filter((q) => q.source === 'official'),
    mistakes: questions.filter((q) => lastByQ.get(q.id) === false),
    flagged: questions.filter((q) => data.flagged.includes(q.id)),
    unseen: questions.filter((q) => !lastByQ.has(q.id)),
    forge: questions.filter((q) => q.source === 'forge'),
  }), [questions, domain, task, scenario, lastByQ, data.flagged]);

  const pool = pools[source];
  const n = Math.min(count, pool.length);

  const start = () => {
    const qs = source === 'smart' || source === 'domain' ? smartMix(data, pool, m, n) : shuffle(pool).slice(0, n);
    const label: Record<Source, string> = {
      smart: 'Smart mix', domain: `Domain ${domain}`, task: `Task ${task}`, scenario: SCENARIOS[scenario - 1].name,
      official: 'Official samples', mistakes: 'Past mistakes', flagged: 'Flagged', unseen: 'Unseen questions', forge: 'Forge questions',
    };
    go({ name: 'session', title: label[source], questions: qs, mode: 'practice', back: { name: 'practice' } });
  };

  const pick = (s: Source, title: string, sub: string) => (
    <button className={`pick ${source === s ? 'on' : ''}`} onClick={() => setSource(s)}>
      <div className="row between"><span className="t">{title}</span><span className="small muted num">{pools[s].length}</span></div>
      <div className="s">{sub}</div>
    </button>
  );

  return (
    <div className="page">
      <div className="eyebrow">Practice</div>
      <h1 className="display">Answer, see why, <em>repeat.</em></h1>
      <p className="lede">Every question tells you instantly whether you're right, and explains all four options. Wrong answers go into your Review queue automatically. Shortcuts: <span className="kbd">1</span>–<span className="kbd">4</span> to choose, <span className="kbd">↵</span> to check, <span className="kbd">T</span> to ask the tutor, <span className="kbd">F</span> to flag.</p>

      <div className="eyebrow mt-l">What to practice</div>
      <div className="pick-grid mt-s">
        <button className={`pick ${source === 'smart' ? 'on' : ''}`} onClick={() => setSource('smart')} style={{ gridColumn: 'span 2', background: source === 'smart' ? 'var(--accent-soft)' : undefined }}>
          <div className="row" style={{ gap: 8 }}><Sparkles style={{ width: 16, height: 16, color: 'var(--accent)' }} /><span className="t">Smart mix (recommended)</span></div>
          <div className="s">Adapts to you. It mixes due reviews, your weakest task statements and questions you haven't seen, with no more than 3 from any one task.</div>
        </button>
        {pick('domain', 'By domain', 'Focus one of the five exam domains')}
        {pick('task', 'By task statement', 'Drill one of the 30 task statements')}
        {pick('scenario', 'By scenario', 'Practice one exam scenario end-to-end')}
        {pick('official', 'Official samples', 'The 12 questions from Anthropic\'s exam guide')}
        {pick('unseen', 'Unseen only', 'Questions you\'ve never answered')}
        {pick('mistakes', 'Past mistakes', 'Questions you last got wrong')}
        {pick('flagged', 'Flagged', 'Questions you flagged for later')}
        {pick('forge', 'Forge questions', 'AI-generated questions you created')}
      </div>

      {source === 'domain' && (
        <div className="seg mt">
          {DOMAINS.map((d) => <button key={d.id} className={domain === d.id ? 'on' : ''} onClick={() => setDomain(d.id)}><span className="dot-sm" style={{ background: d.color, display: 'inline-block', marginRight: 6 }} />D{d.id} {d.short}</button>)}
        </div>
      )}
      {source === 'task' && (
        <select className="input mt" value={task} onChange={(e) => setTask(e.target.value)} style={{ maxWidth: 620 }}>
          {DOMAINS.map((d) => (
            <optgroup key={d.id} label={`Domain ${d.id} — ${d.name}`}>
              {TASKS.filter((t) => t.domain === d.id).map((t) => <option key={t.id} value={t.id}>{t.id} · {t.title}</option>)}
            </optgroup>
          ))}
        </select>
      )}
      {source === 'scenario' && (
        <div className="pick-grid mt">
          {SCENARIOS.map((s) => (
            <button key={s.id} className={`pick ${scenario === s.id ? 'on' : ''}`} onClick={() => setScenario(s.id)}>
              <div className="t">{s.id}. {s.name}</div>
              <div className="s">{s.domains.map((d) => `D${d}`).join(' · ')} · {domainById(s.domains[0]).short}</div>
            </button>
          ))}
        </div>
      )}

      <div className="footer-bar mt-l">
        <span className="small muted">Questions</span>
        <div className="seg">
          {[5, 10, 15, 25, 40].map((c) => <button key={c} className={count === c ? 'on' : ''} onClick={() => setCount(c)}>{c}</button>)}
        </div>
        <span className="spacer" />
        <span className="small muted">{pool.length ? `${n} question${n === 1 ? '' : 's'} ready` : 'Nothing in this set yet'}</span>
        <button className="btn primary lg" disabled={!pool.length} onClick={start}><Play /> Start</button>
      </div>
    </div>
  );
}

export function Review() {
  const { data, qById } = useStore();
  const { go } = useNav();
  const due = useMemo(() => dueIds(data, qById), [data, qById]);
  const cards = Object.values(data.srs);
  const boxes = [0, 1, 2, 3, 4, 5].map((b) => cards.filter((c) => c.box === b).length);
  const labels = ['Relearning', '1 day', '3 days', '1 week', '16 days', 'Mastered'];
  const nextDue = cards.filter((c) => c.due > Date.now()).sort((a, b) => a.due - b.due)[0];

  return (
    <div className="page narrow">
      <div className="eyebrow">Spaced review</div>
      <h1 className="display">{due.length ? <>Ready to <em>remember.</em></> : <>All <em>caught up.</em></>}</h1>
      <p className="lede">
        Questions you miss come back in about 10 minutes, and each correct answer pushes the next review further out (1 day, 3 days, 1 week, 16 days, 35 days). Spacing reviews out like this is one of the best-evidenced ways to make knowledge stick for exam day.
      </p>
      <div className="card pad mt-l">
        <div className="row between">
          <div>
            <div className="num" style={{ fontSize: 54, fontWeight: 600, lineHeight: 1 }}>{due.length}</div>
            <div className="small muted">cards due now</div>
          </div>
          <button className="btn primary lg" disabled={!due.length} onClick={() => go({ name: 'session', title: 'Review', questions: due.slice(0, 30).map((id) => qById.get(id)!), mode: 'review', back: { name: 'review' } })}>
            <Play /> Review {Math.min(30, due.length)}
          </button>
        </div>
        {!due.length && nextDue && <p className="small muted mt">Next card is due {new Date(nextDue.due).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.</p>}
        <hr className="rule" style={{ margin: '22px 0' }} />
        <div className="eyebrow">Your memory boxes</div>
        <div className="row mt" style={{ alignItems: 'flex-end', gap: 12, height: 130 }}>
          {boxes.map((b, i) => {
            const max = Math.max(1, ...boxes);
            return (
              <div key={i} className="stack" style={{ flex: 1, alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                <span className="small num">{b}</span>
                <div style={{ width: '100%', height: `${(b / max) * 80}%`, minHeight: 4, background: i === 5 ? 'var(--good)' : i === 0 ? 'var(--accent)' : 'var(--ink-3)', opacity: i === 0 || i === 5 ? 1 : 0.25 + i * 0.12, borderRadius: '6px 6px 2px 2px' }} />
                <span className="small muted" style={{ fontSize: 11 }}>{labels[i]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
