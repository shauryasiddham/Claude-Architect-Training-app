import { useMemo } from 'react';
import { ArrowRight, BookOpen, RotateCcw, Shuffle, Target, Timer, CalendarDays } from 'lucide-react';
import { useStore } from '../lib/store';
import { useNav } from '../lib/nav';
import { computeMastery, dueIds, smartMix, pct, daysUntil } from '../lib/analytics';
import { DOMAINS, TASKS, EXAM, domainById } from '../data/syllabus';
import { LESSONS } from '../data/lessons';
import { Bar } from '../components/bits';
import { BUILT_IN_QUESTIONS } from '../data/questions';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function Dashboard() {
  const { data, questions, qById } = useStore();
  const { go } = useNav();
  const m = useMemo(() => computeMastery(data, qById, BUILT_IN_QUESTIONS.length), [data, qById]);
  const due = useMemo(() => dueIds(data, qById), [data, qById]);
  const fresh = data.attempts.length === 0;
  const days = daysUntil(data.settings.examDate);

  const nextLesson = useMemo(() => {
    for (const l of LESSONS) for (let i = 0; i < l.sections.length; i++) if (!data.lessonsDone[`${l.id}:${i}`]) return { l, i };
    return null;
  }, [data.lessonsDone]);

  const weakest = useMemo(
    () => TASKS.filter((t) => m.byTask[t.id].n > 0).sort((a, b) => m.byTask[a.id].value - m.byTask[b.id].value).slice(0, 4),
    [m],
  );
  const lessonsDone = Object.keys(data.lessonsDone).length;
  const lessonsTotal = LESSONS.reduce((n, l) => n + l.sections.length, 0);

  const startSmart = () => go({ name: 'session', title: 'Smart mix', questions: smartMix(data, questions, m, 15), mode: 'practice', back: { name: 'home' } });

  return (
    <div className="page">
      <section className="hero rise">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="eyebrow">{greeting()} · {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          {fresh ? (
            <>
              <h1 className="display">Every architect starts with a <em>first stone.</em></h1>
              <p className="lede">You're training for the <b>Claude Certified Architect – Foundations</b> exam: 60 scenario questions, 120 minutes, 720 to pass. Start with the 25-minute primer, then practice. Every answer you give teaches this app where to focus.</p>
              <div className="row mt-l">
                <button className="btn primary lg" onClick={() => go({ name: 'learn', lessonId: 'primer', section: 0 })}><BookOpen /> Begin the primer</button>
                <button className="btn lg" onClick={startSmart}>Jump straight into questions</button>
              </div>
            </>
          ) : (
            <>
              <h1 className="display">
                {m.scaled >= EXAM.passScaled ? <>You're tracking <em>above the line.</em></> : <>Readiness is <em>building.</em></>}
              </h1>
              <p className="lede">
                Estimated score <b className="num">{m.scaled}</b> / 1000 (pass {EXAM.passScaled}). You've seen {pct(m.coverage)} of the question bank
                {days != null && days >= 0 ? <> and your exam is in <b>{days} day{days === 1 ? '' : 's'}</b></> : null}.
                {due.length ? ` ${due.length} card${due.length > 1 ? 's are' : ' is'} due for review.` : ''}
              </p>
              <div className="row mt-l">
                <button className="btn primary lg" onClick={startSmart}><Shuffle /> Smart practice · 15</button>
                {!!due.length && <button className="btn lg" onClick={() => go({ name: 'review' })}><RotateCcw /> Review {due.length}</button>}
              </div>
            </>
          )}
        </div>
        <Gauge value={m.readiness} scaled={m.scaled} empty={fresh} />
      </section>

      <div className="grid g3 mt-xl">
        <ActionCard
          icon={<BookOpen />}
          eyebrow={`Learn · ${lessonsDone}/${lessonsTotal} sections`}
          title={nextLesson ? nextLesson.l.sections[nextLesson.i].title : 'All lessons read'}
          sub={nextLesson ? nextLesson.l.title : 'Revisit any lesson from Learn.'}
          onClick={() => go(nextLesson ? { name: 'learn', lessonId: nextLesson.l.id, section: nextLesson.i } : { name: 'learn' })}
        />
        <ActionCard
          icon={<Target />}
          eyebrow="Drill your weakest"
          title={weakest[0] ? `Task ${weakest[0].id}` : 'No data yet'}
          sub={weakest[0] ? weakest[0].title : 'Answer a few questions to unlock targeting.'}
          onClick={() => weakest[0] && go({ name: 'session', title: `Task ${weakest[0].id}`, questions: questions.filter((q) => q.task === weakest[0].id), mode: 'practice', back: { name: 'home' } })}
        />
        <ActionCard
          icon={<Timer />}
          eyebrow={data.exams.length ? `Mock exams · best ${Math.max(...data.exams.map((e) => e.scaled))}` : 'Mock exam'}
          title={data.activeExam ? 'Resume your mock exam' : 'Full 60-question simulation'}
          sub="4 random scenarios · 120 minutes · scaled score estimate"
          onClick={() => go({ name: data.activeExam ? 'exam-run' : 'exam' })}
        />
      </div>

      <div className="grid mt-xl" style={{ gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)' }}>
        <div className="card pad">
          <div className="row between">
            <div>
              <div className="h3">Domain mastery</div>
              <div className="small muted">Weighted like the real exam. Estimates sharpen as you answer more.</div>
            </div>
            <button className="btn sm ghost" onClick={() => go({ name: 'stats' })}>Details <ArrowRight /></button>
          </div>
          <div className="stack mt" style={{ gap: 16 }}>
            {DOMAINS.map((d) => {
              const v = m.byDomain[d.id];
              return (
                <button key={d.id} className="domain-row" onClick={() => go({ name: 'session', title: d.name, questions: smartMix(data, questions.filter((q) => q.task.startsWith(`${d.id}.`)), m, 12), mode: 'practice', back: { name: 'home' } })}>
                  <div className="row between small">
                    <span><b style={{ color: d.color }}>D{d.id}</b>&nbsp; {d.name}</span>
                    <span className="muted num">{v.n ? pct(v.value) : '—'} · {d.weight}% of exam</span>
                  </div>
                  <div className="mt-s"><Bar value={v.n ? v.value : 0} color={d.color} /></div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="card pad paper">
          <div className="row" style={{ gap: 8 }}><CalendarDays style={{ width: 17, height: 17, color: 'var(--accent)' }} /><div className="h3">Exam at a glance</div></div>
          <dl className="facts">
            <div><dt>Questions</dt><dd>{EXAM.questions}</dd></div>
            <div><dt>Time</dt><dd>{EXAM.minutes} min</dd></div>
            <div><dt>Scenarios</dt><dd>4 of 6</dd></div>
            <div><dt>Pass mark</dt><dd>{EXAM.passScaled}</dd></div>
            <div><dt>Format</dt><dd>1 right, 3 plausible</dd></div>
            <div><dt>Fee</dt><dd>{EXAM.fee}</dd></div>
          </dl>
          {weakest.length > 0 && (
            <>
              <div className="eyebrow mt-l">Weakest tasks right now</div>
              <div className="stack mt-s" style={{ gap: 6 }}>
                {weakest.map((t) => (
                  <div key={t.id} className="row small" style={{ gap: 8 }}>
                    <span className="dot-sm" style={{ background: domainById(t.domain).color }} />
                    <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.id} {t.title}</span>
                    <span className="num muted">{pct(m.byTask[t.id].raw)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          <p className="small muted mt">{EXAM.guideVersion}</p>
        </div>
      </div>
    </div>
  );
}

function ActionCard({ icon, eyebrow, title, sub, onClick }: { icon: React.ReactNode; eyebrow: string; title: string; sub: string; onClick: () => void }) {
  return (
    <button className="card hover pad action-card" onClick={onClick}>
      <div className="action-icon">{icon}</div>
      <div className="eyebrow mt">{eyebrow}</div>
      <div className="h3" style={{ marginTop: 4 }}>{title}</div>
      <div className="small muted" style={{ marginTop: 4 }}>{sub}</div>
      <ArrowRight className="action-arrow" />
    </button>
  );
}

function Gauge({ value, scaled, empty }: { value: number; scaled: number; empty: boolean }) {
  // Semi-circular gauge from 100 to 1000 with the 720 pass line marked.
  const W = 260;
  const R = 108;
  const cx = W / 2;
  const cy = 128;
  const angle = (f: number) => Math.PI * (1 - f);
  const pt = (f: number, r = R) => [cx + r * Math.cos(angle(f)), cy - r * Math.sin(angle(f))];
  const arc = (f0: number, f1: number) => {
    const [x0, y0] = pt(f0);
    const [x1, y1] = pt(f1);
    return `M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`;
  };
  const pass = (EXAM.passScaled - 100) / 900;
  const f = empty ? 0 : Math.max(0.001, Math.min(1, value));
  const [px0, py0] = pt(pass, R - 16);
  const [px1, py1] = pt(pass, R + 16);
  return (
    <div className="gauge">
      <svg width={W} height={150} viewBox={`0 0 ${W} 150`}>
        <path d={arc(0, 1)} stroke="var(--surface-3)" strokeWidth="16" fill="none" strokeLinecap="round" />
        {!empty && <path d={arc(0, f)} stroke={scaled >= EXAM.passScaled ? 'var(--good)' : 'var(--accent)'} strokeWidth="16" fill="none" strokeLinecap="round" style={{ transition: 'all 1s' }} />}
        <line x1={px0} y1={py0} x2={px1} y2={py1} stroke="var(--ink)" strokeWidth="2" />
        <text x={px1 + 4} y={py1 - 4} fontSize="10.5" fill="var(--ink-2)" fontFamily="var(--sans)" fontWeight="600">PASS 720</text>
      </svg>
      <div className="gauge-label">
        <div className="num" style={{ fontSize: 44, fontWeight: 600, lineHeight: 1 }}>{empty ? '—' : scaled}</div>
        <div className="small muted">estimated score</div>
      </div>
    </div>
  );
}
