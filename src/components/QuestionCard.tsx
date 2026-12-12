import { Check, Flag, X, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { Question } from '../data/types';
import { scenarioById, taskById, domainOfTask } from '../data/syllabus';
import { DomainChip } from './bits';

export const LETTERS = ['A', 'B', 'C', 'D'];

interface Props {
  q: Question;
  order: number[]; // display position -> canonical option index
  chosen: number | null; // canonical index
  onChoose?: (canonical: number) => void;
  revealed: boolean;
  flagged?: boolean;
  onFlag?: () => void;
  number?: string;
  scenarioOpenDefault?: boolean;
}

export function QuestionCard({ q, order, chosen, onChoose, revealed, flagged, onFlag, number, scenarioOpenDefault = true }: Props) {
  const s = scenarioById(q.scenario);
  const t = taskById(q.task);
  const [scenarioOpen, setScenarioOpen] = useState(scenarioOpenDefault);
  const wrong = revealed && chosen != null && chosen !== q.answer;

  return (
    <div className="qcard">
      <div className="row wrap" style={{ gap: 8 }}>
        {number && <span className="eyebrow" style={{ marginRight: 4 }}>{number}</span>}
        <DomainChip domain={domainOfTask(q.task)} />
        <span className="chip" title={t.title}>Task {t.id}</span>
        <span className="chip" title="Difficulty">{'●'.repeat(q.difficulty)}<span style={{ opacity: 0.3 }}>{'●'.repeat(3 - q.difficulty)}</span></span>
        {q.source === 'official' && <span className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', borderColor: 'transparent' }}>Official sample</span>}
        {q.source === 'forge' && <span className="chip" style={{ background: 'var(--warn-soft)', color: 'var(--warn)', borderColor: 'transparent' }}>AI-generated · unverified</span>}
        <span className="spacer" />
        {onFlag && (
          <button className={`btn sm ghost`} onClick={onFlag} title="Flag for later (F)" style={flagged ? { color: 'var(--accent)' } : undefined}>
            <Flag style={flagged ? { fill: 'currentColor' } : undefined} /> {flagged ? 'Flagged' : 'Flag'}
          </button>
        )}
      </div>

      <button className="scenario no-drag" onClick={() => setScenarioOpen((v) => !v)}>
        <div className="row between">
          <span className="eyebrow">Scenario · {s.name}</span>
          <ChevronDown style={{ width: 15, height: 15, transform: scenarioOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s', color: 'var(--ink-3)' }} />
        </div>
        {scenarioOpen && <p className="scenario-text">{s.context}</p>}
      </button>

      <h2 className="stem">{q.stem}</h2>

      <div className="options">
        {order.map((oi, pos) => {
          const isChosen = chosen === oi;
          const isAnswer = oi === q.answer;
          let state = '';
          if (revealed) state = isAnswer ? 'correct' : isChosen ? 'wrong' : 'dim';
          else if (isChosen) state = 'chosen';
          return (
            <button
              key={oi}
              className={`option ${state} ${wrong && isChosen ? 'shake' : ''}`}
              disabled={revealed || !onChoose}
              onClick={() => onChoose?.(oi)}
            >
              <span className="letter">
                {revealed && isAnswer ? <Check /> : revealed && isChosen ? <X /> : LETTERS[pos]}
              </span>
              <span className="otext">
                {q.options[oi]}
                {revealed && <span className="why">{q.why[oi]}</span>}
              </span>
              {!revealed && <span className="kbd okbd">{pos + 1}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
