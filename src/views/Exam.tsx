import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Flag, MessageCircleQuestion, Play, Send, Timer, X, Award, ChevronDown } from 'lucide-react';
import { useStore, type ExamState, type ExamResult as ER } from '../lib/store';
import { useNav } from '../lib/nav';
import { useTutor } from '../lib/tutor';
import { buildExam, gradeExam, pct } from '../lib/analytics';
import { EXAM, DOMAINS, scenarioById, domainOfTask } from '../data/syllabus';
import { QuestionCard } from '../components/QuestionCard';
import { Bar, Toggle } from '../components/bits';
import { questionContext } from '../lib/prompts';

const uid = () => Math.random().toString(36).slice(2, 10);

export function ExamSetup() {
  const { data, update, questions } = useStore();
  const { go } = useNav();
  const [feedback, setFeedback] = useState(true);

  const start = () => {
    if (data.activeExam && !confirm('Discard the mock exam in progress and start a new one?')) return;
    const { scenarios, answers } = buildExam(questions, data);
    const exam: ExamState = { id: uid(), startedAt: Date.now(), durationSec: EXAM.minutes * 60, scenarios, answers, index: 0, feedback, checked: [] };
    update((d) => ({ ...d, activeExam: exam }));
    go({ name: 'exam-run' });
  };

  return (
    <div className="page narrow">
      <div className="eyebrow">Mock exam</div>
      <h1 className="display">The full <em>dress rehearsal.</em></h1>
      <p className="lede">60 questions across 4 randomly chosen scenarios, 15 each, with a 120-minute clock, just like the real exam. You get a scaled score estimate, a domain breakdown and a full review at the end.</p>

      <div className="card pad mt-l">
        <div className="setting-row">
          <div className="lbl"><b>Show right/wrong after each question</b><span>Learn as you go: you lock in each answer and see the explanation straight away. Turn this off for true exam conditions, with all feedback at the end.</span></div>
          <Toggle on={feedback} onChange={setFeedback} />
        </div>
        <div className="setting-row">
          <div className="lbl"><b>Pacing</b><span>Aim for about 2 minutes per question. The clock keeps running if you leave, like the real exam.</span></div>
          <span className="chip"><Timer style={{ width: 13, height: 13 }} /> 120:00</span>
        </div>
        <div className="row mt">
          {data.activeExam && <button className="btn lg" onClick={() => go({ name: 'exam-run' })}>Resume exam in progress</button>}
          <span className="spacer" />
          <button className="btn primary lg" onClick={start}><Play /> Start new mock exam</button>
        </div>
      </div>

      {data.exams.length > 0 && (
        <>
          <div className="eyebrow mt-xl">History</div>
          <div className="stack mt-s" style={{ gap: 8 }}>
            {[...data.exams].reverse().map((e) => (
              <button key={e.id} className="card hover row" style={{ padding: '14px 18px', textAlign: 'left' }} onClick={() => go({ name: 'exam-result', id: e.id })}>
                <span className="num" style={{ fontSize: 26, fontWeight: 600, width: 70, color: e.scaled >= EXAM.passScaled ? 'var(--good)' : 'var(--bad)' }}>{e.scaled}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{e.scaled >= EXAM.passScaled ? 'Pass' : 'Below pass'} · {e.correct}/{e.total} correct</div>
                  <div className="small muted">{new Date(e.ts).toLocaleString()} · {Math.round(e.secondsUsed / 60)} min · scenarios {e.scenarios.join(', ')}</div>
                </div>
                <ArrowRight style={{ width: 16, color: 'var(--ink-3)' }} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function ExamRun() {
  const { data, update, qById, recordAttempt } = useStore();
  const { go } = useNav();
  const tutor = useTutor();
  const exam = data.activeExam;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const patch = useCallback((fn: (e: ExamState) => ExamState) => {
    update((d) => (d.activeExam ? { ...d, activeExam: fn(d.activeExam) } : d));
  }, [update]);

  const submit = useCallback(() => {
    if (!exam) return;
    const g = gradeExam(exam.answers, qById);
    const result: ER = {
      id: exam.id, ts: Date.now(), scenarios: exam.scenarios, answers: exam.answers,
      secondsUsed: Math.min(exam.durationSec, Math.round((Date.now() - exam.startedAt) / 1000)), ...g,
    };
    // Feed every answered question into spaced repetition (feedback-mode checks were already recorded).
    for (const a of exam.answers) {
      const q = qById.get(a.qid);
      if (!q || a.chosen == null || exam.checked.includes(a.qid)) continue;
      recordAttempt({ qid: a.qid, correct: a.chosen === q.answer, chosen: a.chosen, ms: 0, mode: 'exam' });
    }
    update((d) => ({ ...d, exams: [...d.exams, result], activeExam: null }));
    go({ name: 'exam-result', id: result.id });
  }, [exam, qById, update, go, recordAttempt]);

  const remaining = exam ? Math.max(0, exam.durationSec - Math.floor((now - exam.startedAt) / 1000)) : 0;
  useEffect(() => { if (exam && remaining === 0) submit(); }, [remaining, exam, submit]);

  const cur = exam?.answers[exam.index];
  const q = cur ? qById.get(cur.qid) : undefined;
  const checked = !!(exam && cur && exam.checked.includes(cur.qid));

  const choose = (oi: number) => patch((e) => ({ ...e, answers: e.answers.map((a, i) => (i === e.index ? { ...a, chosen: oi } : a)) }));
  const goTo = (i: number) => { patch((e) => ({ ...e, index: Math.max(0, Math.min(e.answers.length - 1, i)) })); document.querySelector('.main-scroll')?.scrollTo({ top: 0 }); };
  const check = () => {
    if (!exam || !cur || !q || cur.chosen == null || checked) return;
    recordAttempt({ qid: q.id, correct: cur.chosen === q.answer, chosen: cur.chosen, ms: 0, mode: 'exam' });
    patch((e) => ({ ...e, checked: [...e.checked, cur.qid] }));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!exam || !cur) return;
      const el = e.target as HTMLElement;
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      const idx = ['1', '2', '3', '4'].indexOf(k) >= 0 ? Number(k) - 1 : ['a', 'b', 'c', 'd'].indexOf(k);
      if (idx >= 0 && !checked && !e.metaKey) choose(cur.order[idx]);
      if (k === 'arrowright') goTo(exam.index + 1);
      if (k === 'arrowleft') goTo(exam.index - 1);
      if (k === 'enter') { e.preventDefault(); if (exam.feedback && !checked && cur.chosen != null) check(); else goTo(exam.index + 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!exam || !cur || !q) {
    return <div className="page narrow"><div className="empty"><div className="h3">No exam in progress</div><button className="btn mt" onClick={() => go({ name: 'exam' })}>Set one up</button></div></div>;
  }

  const answered = exam.answers.filter((a) => a.chosen != null).length;
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const scen = scenarioById(q.scenario);
  const scenarioIdx = Math.floor(exam.index / EXAM.questionsPerScenario);

  return (
    <div className="page narrow">
      <div className="session-top">
        <div className="row between">
          <div>
            <div className="eyebrow">Scenario {scenarioIdx + 1} of 4 · {scen.name}</div>
            <div className="small muted">{answered}/{exam.answers.length} answered{exam.feedback ? ' · feedback on' : ' · exam conditions'}</div>
          </div>
          <div className="row">
            <span className={`timer ${remaining < 600 ? 'low' : ''}`}>{mm}:{ss}</span>
            <button className="btn primary" onClick={() => { const left = exam.answers.length - answered; if (!left || confirm(`${left} question${left > 1 ? 's are' : ' is'} unanswered and will be marked wrong. Submit anyway?`)) submit(); }}><Send /> Submit</button>
          </div>
        </div>
        <div className="exam-nav mt">
          {exam.answers.map((a, i) => {
            const qq = qById.get(a.qid);
            const isChecked = exam.feedback && exam.checked.includes(a.qid);
            const cls = [
              i === exam.index ? 'cur' : '',
              a.flagged ? 'flag' : '',
              isChecked && qq ? (a.chosen === qq.answer ? 'good' : 'bad') : a.chosen != null ? 'ans' : '',
            ].join(' ');
            return <button key={i} className={cls} onClick={() => goTo(i)}>{i + 1}</button>;
          })}
        </div>
      </div>

      <QuestionCard
        key={cur.qid}
        q={q}
        order={cur.order}
        chosen={cur.chosen}
        onChoose={checked ? undefined : choose}
        revealed={checked}
        number={`Question ${exam.index + 1}`}
        flagged={cur.flagged}
        onFlag={() => patch((e) => ({ ...e, answers: e.answers.map((a, i) => (i === e.index ? { ...a, flagged: !a.flagged } : a)) }))}
        scenarioOpenDefault={exam.index % EXAM.questionsPerScenario === 0}
      />

      {checked && (
        <div className={`verdict ${cur.chosen === q.answer ? 'good' : 'bad'}`}>
          <div className="stamp">{cur.chosen === q.answer ? <Check /> : <X />}</div>
          <div style={{ flex: 1 }}>
            <div className="verdict-title">{cur.chosen === q.answer ? 'Correct.' : 'Not quite.'}</div>
            <div className="small" style={{ color: 'var(--ink-2)', marginTop: 4 }}>{q.takeaway}</div>
          </div>
          <button className="btn sm" onClick={() => tutor.ask('Explain this question: why is the correct answer right and where did my reasoning go wrong (if it did)?', { label: `Exam Q${exam.index + 1} · Task ${q.task}`, content: questionContext(q, { order: cur.order, chosen: cur.chosen, revealed: true }) })}>
            <MessageCircleQuestion /> Ask tutor
          </button>
        </div>
      )}

      <div className="footer-bar">
        <button className="btn" disabled={exam.index === 0} onClick={() => goTo(exam.index - 1)}><ArrowLeft /> Previous</button>
        <button className="btn ghost" onClick={() => patch((e) => ({ ...e, answers: e.answers.map((a, i) => (i === e.index ? { ...a, flagged: !a.flagged } : a)) }))}><Flag /> {cur.flagged ? 'Unflag' : 'Flag'}</button>
        <span className="spacer" />
        {exam.feedback && !checked ? (
          <button className="btn primary lg" disabled={cur.chosen == null} onClick={check}>Lock in & check</button>
        ) : (
          <button className="btn primary lg" onClick={() => exam.index + 1 < exam.answers.length ? goTo(exam.index + 1) : undefined} disabled={exam.index + 1 >= exam.answers.length}>Next <ArrowRight /></button>
        )}
      </div>
    </div>
  );
}

export function ExamResultView({ id }: { id: string }) {
  const { data, qById } = useStore();
  const { go } = useNav();
  const tutor = useTutor();
  const r = data.exams.find((e) => e.id === id);
  const [filter, setFilter] = useState<'wrong' | 'all' | 'flagged'>('wrong');
  const [open, setOpen] = useState<string | null>(null);
  const items = useMemo(() => (r ? r.answers.map((a, i) => ({ a, i, q: qById.get(a.qid)! })).filter((x) => x.q) : []), [r, qById]);
  if (!r) return <div className="page"><div className="empty">Result not found.</div></div>;
  const passed = r.scaled >= EXAM.passScaled;
  const shown = items.filter(({ a, q }) => filter === 'all' || (filter === 'wrong' ? a.chosen !== q.answer : a.flagged));

  const analyze = () => {
    const lines = DOMAINS.map((d) => { const v = r.byDomain[d.id]; return v ? `D${d.id} ${d.name}: ${v.correct}/${v.total}` : ''; }).filter(Boolean);
    const wrongTasks = items.filter(({ a, q }) => a.chosen !== q.answer).map(({ q }) => q.task);
    const counts: Record<string, number> = {};
    wrongTasks.forEach((t) => (counts[t] = (counts[t] || 0) + 1));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, n]) => `${t} (${n} wrong)`).join(', ');
    tutor.ask('Analyze my mock exam result. Be honest about whether I\'m ready, identify the 2–3 underlying misconceptions most likely behind my mistakes, and give me a concrete study plan for the next week.',
      { label: `Mock exam · ${r.scaled}/1000`, content: `[Mock exam result]\nEstimated scaled score: ${r.scaled} (pass ${EXAM.passScaled})\nCorrect: ${r.correct}/${r.total}, time used: ${Math.round(r.secondsUsed / 60)} min\nBy domain:\n${lines.join('\n')}\nTask statements with most errors: ${top || 'none'}` });
  };

  return (
    <div className="page narrow">
      <button className="btn sm ghost" onClick={() => go({ name: 'exam' })} style={{ marginLeft: -10 }}><ArrowLeft /> Mock exams</button>
      <div className="card pad mt rise" style={{ padding: 34 }}>
        <div className="row" style={{ gap: 30, alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="num" style={{ fontSize: 76, fontWeight: 600, lineHeight: 1, color: passed ? 'var(--good)' : 'var(--accent)' }}>{r.scaled}</div>
            <div className="small muted">estimated scaled score</div>
          </div>
          <div style={{ flex: 1 }}>
            <div className="row" style={{ gap: 10 }}>
              <span className="stamp" style={{ width: 46, height: 46, color: passed ? 'var(--good)' : 'var(--bad)' }}>{passed ? <Award /> : <X />}</span>
              <div className="display" style={{ fontSize: 36, margin: 0 }}>{passed ? <>Pass <em>territory.</em></> : <>Not yet — <em>close the gaps.</em></>}</div>
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>{r.correct}/{r.total} correct ({pct(r.correct / r.total)}) in {Math.round(r.secondsUsed / 60)} minutes. Anthropic doesn't publish how raw scores convert to the scaled score, so this is a linear estimate. Aim for a comfortable margin above 720.</p>
            <button className="btn mt-s" onClick={analyze}><MessageCircleQuestion /> Ask the tutor to analyze this</button>
          </div>
        </div>
        <hr className="rule" />
        <div className="grid g2" style={{ gap: '14px 30px' }}>
          {DOMAINS.map((d) => {
            const v = r.byDomain[d.id];
            if (!v) return null;
            return (
              <div key={d.id}>
                <div className="row between small"><span><b style={{ color: d.color }}>D{d.id}</b> {d.short}</span><span className="num muted">{v.correct}/{v.total}</span></div>
                <div className="mt-s"><Bar value={v.correct / v.total} color={d.color} /></div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="row between mt-xl">
        <div className="h2">Review answers</div>
        <div className="seg">
          {(['wrong', 'flagged', 'all'] as const).map((f) => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f === 'wrong' ? 'Incorrect' : f === 'flagged' ? 'Flagged' : 'All'}</button>)}
        </div>
      </div>
      <div className="stack mt" style={{ gap: 10 }}>
        {!shown.length && <div className="empty small">Nothing to show here.</div>}
        {shown.map(({ a, i, q }) => {
          const ok = a.chosen === q.answer;
          const isOpen = open === a.qid;
          return (
            <div key={a.qid} className="card" style={{ padding: isOpen ? 22 : 0, overflow: 'hidden' }}>
              {!isOpen ? (
                <button className="row" style={{ width: '100%', padding: '14px 18px', border: 0, background: 'none', textAlign: 'left' }} onClick={() => setOpen(a.qid)}>
                  <span className="stamp" style={{ width: 26, height: 26, borderWidth: 2, animation: 'none', color: ok ? 'var(--good)' : 'var(--bad)' }}>{ok ? <Check style={{ width: 13, height: 13 }} /> : <X style={{ width: 13, height: 13 }} />}</span>
                  <span className="num muted small" style={{ width: 30 }}>Q{i + 1}</span>
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.stem}</span>
                  <span className="chip">D{domainOfTask(q.task)} · {q.task}</span>
                  <ChevronDown style={{ width: 16, color: 'var(--ink-3)' }} />
                </button>
              ) : (
                <>
                  <QuestionCard q={q} order={a.order} chosen={a.chosen} revealed number={`Question ${i + 1}`} scenarioOpenDefault={false} />
                  <div className="takeaway"><b>Remember:</b>&nbsp;{q.takeaway}</div>
                  <div className="row mt">
                    <button className="btn sm" onClick={() => tutor.ask('Explain this question: why is the correct answer right and what misconception led to my answer?', { label: `Exam Q${i + 1} · Task ${q.task}`, content: questionContext(q, { order: a.order, chosen: a.chosen, revealed: true }) })}><MessageCircleQuestion /> Ask tutor</button>
                    <span className="spacer" />
                    <button className="btn sm ghost" onClick={() => setOpen(null)}>Collapse</button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
