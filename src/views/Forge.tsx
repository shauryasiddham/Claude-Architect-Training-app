import { useState } from 'react';
import { Hammer, Loader2, Trash2, Check, AlertTriangle } from 'lucide-react';
import { useStore } from '../lib/store';
import { useTutor } from '../lib/tutor';
import { bridge } from '../lib/bridge';
import { DOMAINS, TASKS } from '../data/syllabus';
import { FORGE_SCHEMA, forgePrompt } from '../lib/prompts';
import type { Question, ScenarioId } from '../data/types';
import { QuestionCard } from '../components/QuestionCard';

interface Raw { scenario: number; difficulty: number; stem: string; options: string[]; answer: number; why: string[]; takeaway: string }

function toQuestion(r: Raw, task: string, i: number): Question | null {
  if (!r || r.options?.length !== 4 || r.why?.length !== 4 || !(r.answer >= 0 && r.answer <= 3) || !r.stem) return null;
  if (new Set(r.options).size !== 4) return null;
  return {
    id: `forge-${Date.now().toString(36)}-${i}`,
    task,
    scenario: Math.min(6, Math.max(1, Math.round(r.scenario))) as ScenarioId,
    difficulty: Math.min(3, Math.max(1, Math.round(r.difficulty))) as 1 | 2 | 3,
    stem: r.stem,
    options: r.options as Question['options'],
    answer: r.answer as Question['answer'],
    why: r.why as Question['why'],
    takeaway: r.takeaway,
    source: 'forge',
  };
}

export function Forge() {
  const { data, update, questions } = useStore();
  const tutor = useTutor();
  const [task, setTask] = useState('1.3');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Question[]>([]);
  const ready = tutor.status?.installed && tutor.status.loggedIn !== false;

  const generate = async () => {
    setBusy(true); setError(null); setDraft([]);
    const avoid = questions.filter((q) => q.task === task).map((q) => q.stem);
    const res = await bridge.forge.generate({
      prompt: forgePrompt(task, count, difficulty, avoid),
      schema: FORGE_SCHEMA,
      model: data.settings.tutorModel,
      allowWeb: false,
      customPath: data.settings.claudePath || undefined,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error === 'NOT_INSTALLED' ? 'Claude Code isn\'t set up yet. Open the tutor panel for setup steps.' : res.error || 'Generation failed.');
      return;
    }
    const raws = ((res.data as { questions?: Raw[] })?.questions || []);
    const qs = raws.map((r, i) => toQuestion(r, task, i)).filter(Boolean) as Question[];
    if (!qs.length) setError('Claude returned questions that failed validation. Try again.');
    setDraft(qs);
  };

  const keep = () => {
    update((d) => ({ ...d, forge: [...d.forge, ...draft] }));
    setDraft([]);
  };

  return (
    <div className="page narrow">
      <div className="eyebrow">Question Forge</div>
      <h1 className="display">Never run out of <em>questions.</em></h1>
      <p className="lede">Claude writes fresh exam-style questions for any task statement, using your subscription. You review them and keep the ones you want. They're added to Practice with an "AI-generated" label.</p>

      <div className="callout warn small mt">
        <AlertTriangle style={{ width: 14, height: 14, verticalAlign: -2 }} /> <b>Be critical.</b> AI-written questions can contain mistakes. If an explanation contradicts a lesson, trust the lesson (it follows the official guide) and ask the tutor to double-check.
      </div>

      <div className="card pad mt-l">
        <div className="eyebrow">Task statement</div>
        <select className="input mt-s" value={task} onChange={(e) => setTask(e.target.value)}>
          {DOMAINS.map((d) => (
            <optgroup key={d.id} label={`Domain ${d.id} — ${d.name}`}>
              {TASKS.filter((t) => t.domain === d.id).map((t) => <option key={t.id} value={t.id}>{t.id} · {t.title}</option>)}
            </optgroup>
          ))}
        </select>
        <div className="row mt wrap" style={{ gap: 20 }}>
          <div><div className="eyebrow">How many</div><div className="seg mt-s">{[3, 5, 8].map((c) => <button key={c} className={count === c ? 'on' : ''} onClick={() => setCount(c)}>{c}</button>)}</div></div>
          <div><div className="eyebrow">Difficulty</div><div className="seg mt-s">{[1, 2, 3].map((c) => <button key={c} className={difficulty === c ? 'on' : ''} onClick={() => setDifficulty(c)}>{['Recall', 'Apply', 'Trade-offs'][c - 1]}</button>)}</div></div>
          <span className="spacer" />
          <button className="btn primary lg" disabled={busy || !ready} onClick={generate} style={{ alignSelf: 'flex-end' }}>
            {busy ? <><Loader2 className="spin" /> Forging… (up to a minute)</> : <><Hammer /> Forge questions</>}
          </button>
        </div>
        {!ready && <p className="small muted mt">The Forge needs Claude Code to be set up. See the tutor panel.</p>}
        {error && <div className="callout bad small mt">{error}</div>}
      </div>

      {draft.length > 0 && (
        <>
          <div className="row between mt-xl">
            <div className="h2">{draft.length} new question{draft.length > 1 ? 's' : ''}</div>
            <div className="row">
              <button className="btn ghost" onClick={() => setDraft([])}>Discard all</button>
              <button className="btn primary" onClick={keep}><Check /> Keep {draft.length}</button>
            </div>
          </div>
          <div className="stack mt" style={{ gap: 14 }}>
            {draft.map((q, i) => (
              <div key={q.id} className="card pad">
                <QuestionCard q={q} order={[0, 1, 2, 3]} chosen={null} revealed number={`#${i + 1}`} scenarioOpenDefault={false} />
                <div className="row mt">
                  <span className="small muted" style={{ flex: 1 }}>{q.takeaway}</span>
                  <button className="btn sm ghost" onClick={() => setDraft(draft.filter((x) => x.id !== q.id))}><Trash2 /> Remove</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="row between mt-xl">
        <span className="small muted">{data.forge.length} forged question{data.forge.length === 1 ? '' : 's'} in your bank.</span>
        {data.forge.length > 0 && <button className="btn sm ghost" onClick={() => confirm('Delete all AI-generated questions?') && update((d) => ({ ...d, forge: [] }))}><Trash2 /> Delete all forged</button>}
      </div>
    </div>
  );
}
