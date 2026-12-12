import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, MessageCircleQuestion, Sparkles, X, Lightbulb, RotateCcw, Trophy } from 'lucide-react';
import type { Question } from '../data/types';
import { QuestionCard } from '../components/QuestionCard';
import { useStore } from '../lib/store';
import { useTutor } from '../lib/tutor';
import { useNav, type Route } from '../lib/nav';
import { shuffle, pct } from '../lib/analytics';
import { questionContext } from '../lib/prompts';
import type { Confidence } from '../lib/srs';
import { Ring } from '../components/bits';

interface Result { qid: string; correct: boolean; chosen: number }

export function Session({ title, questions, mode, back }: { title: string; questions: Question[]; mode: 'practice' | 'review' | 'lesson'; back?: Route }) {
  const { data, recordAttempt, toggleFlag } = useStore();
  const tutor = useTutor();
  const { go } = useNav();
  const orders = useMemo(() => questions.map(() => shuffle([0, 1, 2, 3])), [questions]);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<Confidence | undefined>(undefined);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [done, setDone] = useState(false);
  const startRef = useRef(Date.now());

  const q = questions[i];
  const order = orders[i];

  const check = useCallback(() => {
    if (chosen == null || revealed) return;
    const correct = chosen === q.answer;
    setRevealed(true);
    setResults((r) => [...r, { qid: q.id, correct, chosen }]);
    recordAttempt({ qid: q.id, correct, chosen, ms: Date.now() - startRef.current, mode, confidence });
  }, [chosen, revealed, q, recordAttempt, mode, confidence]);

  const next = useCallback(() => {
    if (!revealed) return;
    if (i + 1 >= questions.length) { setDone(true); return; }
    setI(i + 1);
    setChosen(null);
    setConfidence(undefined);
    setRevealed(false);
    startRef.current = Date.now();
    document.querySelector('.main-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [revealed, i, questions.length]);

  const askTutor = useCallback((prompt: string) => {
    tutor.ask(prompt, { label: `Question ${q.id} · Task ${q.task}`, content: questionContext(q, { order, chosen, revealed }) });
  }, [tutor, q, order, chosen, revealed]);

  // Keyboard: 1-4 / A-D choose, Enter check/next, F flag, T tutor
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || done) return;
      const k = e.key.toLowerCase();
      const idx = ['1', '2', '3', '4'].indexOf(k) >= 0 ? Number(k) - 1 : ['a', 'b', 'c', 'd'].indexOf(k);
      if (!revealed && idx >= 0 && !e.metaKey) { setChosen(order[idx]); return; }
      if (k === 'enter') { e.preventDefault(); revealed ? next() : check(); }
      if (k === 'f' && !e.metaKey) toggleFlag(q.id);
      if (k === 't' && !e.metaKey) askTutor(revealed ? 'Explain this question to me. Why is the correct answer right, and what misconception would lead someone to my answer?' : 'Give me a hint for this question without revealing the answer.');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, order, next, check, toggleFlag, q, askTutor, done]);

  if (!questions.length) {
    return (
      <div className="page narrow">
        <div className="empty"><div className="h3">Nothing here yet</div><p>No questions match this selection.</p>
          <button className="btn" onClick={() => go(back ?? { name: 'practice' })}>Go back</button></div>
      </div>
    );
  }

  if (done) return <Summary title={title} results={results} questions={questions} onAgain={() => go({ name: 'session', title, questions: shuffle(questions), mode, back })} onBack={() => go(back ?? { name: 'practice' })} />;

  const isCorrect = revealed && chosen === q.answer;

  return (
    <div className="page narrow">
      <div className="session-top">
        <div className="row between" style={{ marginBottom: 10 }}>
          <button className="btn sm ghost" onClick={() => go(back ?? { name: 'practice' })}><ArrowLeft /> {title}</button>
          <span className="small muted num">{i + 1} / {questions.length}</span>
        </div>
        <div className="pips">
          {questions.map((qq, k) => {
            const r = results.find((x) => x.qid === qq.id && k < i + (revealed ? 1 : 0));
            return <i key={qq.id + k} className={r ? (r.correct ? 'good' : 'bad') : k === i ? 'cur' : ''} />;
          })}
        </div>
      </div>

      <QuestionCard
        key={q.id + i}
        q={q}
        order={order}
        chosen={chosen}
        onChoose={setChosen}
        revealed={revealed}
        flagged={data.flagged.includes(q.id)}
        onFlag={() => toggleFlag(q.id)}
      />

      {!revealed ? (
        <div className="footer-bar">
          <span className="small muted">How sure are you?</span>
          <div className="conf">
            {(['sure', 'unsure', 'guess'] as Confidence[]).map((c) => (
              <button key={c} className={confidence === c ? 'on' : ''} onClick={() => setConfidence(confidence === c ? undefined : c)}>
                {c === 'sure' ? 'Sure' : c === 'unsure' ? 'Unsure' : 'Guessing'}
              </button>
            ))}
          </div>
          <span className="spacer" />
          <button className="btn ghost" onClick={() => askTutor('Give me a hint for this question without revealing the answer.')}>
            <Lightbulb /> Hint
          </button>
          <button className="btn primary lg" disabled={chosen == null} onClick={check}>
            Check answer <span className="kbd" style={{ background: 'transparent', color: 'inherit', borderColor: 'currentColor', opacity: 0.6 }}>↵</span>
          </button>
        </div>
      ) : (
        <>
          <div className={`verdict ${isCorrect ? 'good' : 'bad'}`}>
            <div className="stamp">{isCorrect ? <Check /> : <X />}</div>
            <div style={{ flex: 1 }}>
              <div className="verdict-title">{isCorrect ? (confidence === 'guess' ? 'Correct — lucky guess?' : 'Correct.') : 'Not quite.'}</div>
              <div className="small" style={{ color: 'var(--ink-2)', marginTop: 4 }}>
                {isCorrect
                  ? confidence === 'guess' ? 'It will come back soon so you can lock it in.' : 'Read why the others are wrong — that\'s where the exam hides its traps.'
                  : 'The correct answer is highlighted in green. Every option now shows why it\'s right or wrong.'}
              </div>
            </div>
          </div>
          <div className="takeaway">
            <Sparkles style={{ width: 18, height: 18, color: 'var(--accent)', flex: 'none', marginTop: 2 }} />
            <div><b>Remember: </b>{q.takeaway}</div>
          </div>
          <div className="footer-bar">
            <button className="btn" onClick={() => askTutor(isCorrect ? 'I got this right — check my understanding: explain the principle in your own words and give me a twist on this scenario to test me.' : 'I got this wrong. Explain the misconception behind my answer, why the correct one is right, and how to spot this pattern next time.')}>
              <MessageCircleQuestion /> {isCorrect ? 'Test me further' : 'Why was I wrong?'}
            </button>
            <button className="btn ghost" onClick={() => askTutor('Explain this question like I\'m 15, using an everyday analogy.')}>Explain simpler</button>
            <span className="spacer" />
            <button className="btn primary lg" onClick={next}>
              {i + 1 >= questions.length ? 'Finish' : 'Next question'} <ArrowRight />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Summary({ title, results, questions, onAgain, onBack }: { title: string; results: Result[]; questions: Question[]; onAgain: () => void; onBack: () => void }) {
  const { go } = useNav();
  const correct = results.filter((r) => r.correct).length;
  const frac = correct / Math.max(1, results.length);
  const missed = questions.filter((q) => results.find((r) => r.qid === q.id && !r.correct));
  const msg = frac >= 0.9 ? 'Outstanding.' : frac >= 0.72 ? 'Exam-ready pace.' : frac >= 0.5 ? 'Getting there.' : 'Every miss is a lesson.';
  return (
    <div className="page narrow rise">
      <div className="card pad" style={{ display: 'flex', gap: 28, alignItems: 'center', padding: 32 }}>
        <Ring value={frac} size={132} stroke={10} label={pct(frac)} sub={`${correct} of ${results.length}`} color={frac >= 0.72 ? 'var(--good)' : 'var(--accent)'} />
        <div style={{ flex: 1 }}>
          <div className="eyebrow">{title} · complete</div>
          <div className="display" style={{ fontSize: 40 }}>{msg}</div>
          <p className="lede" style={{ fontSize: 14.5 }}>
            {missed.length
              ? `${missed.length} question${missed.length > 1 ? 's' : ''} went into your Review queue and will come back in about 10 minutes, then at growing intervals until they stick.`
              : 'Clean sweep. Correct answers come back at longer intervals so you keep them.'}
          </p>
          <div className="row mt">
            <button className="btn primary" onClick={onAgain}><RotateCcw /> Same set again</button>
            {!!missed.length && <button className="btn" onClick={() => go({ name: 'session', title: 'Retry mistakes', questions: missed, mode: 'review' })}>Retry {missed.length} mistake{missed.length > 1 ? 's' : ''}</button>}
            <button className="btn ghost" onClick={onBack}>Done</button>
          </div>
        </div>
        {frac >= 0.9 && <Trophy style={{ width: 54, height: 54, color: 'var(--d3)' }} />}
      </div>
    </div>
  );
}
