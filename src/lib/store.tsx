import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { bridge } from './bridge';
import { schedule, type Confidence, type SrsCard } from './srs';
import type { Question } from '../data/types';
import { BUILT_IN_QUESTIONS } from '../data/questions';

export type Mode = 'practice' | 'review' | 'exam' | 'lesson';

export interface Attempt {
  qid: string;
  correct: boolean;
  chosen: number; // index into the question's canonical options
  ts: number;
  ms: number;
  mode: Mode;
  confidence?: Confidence;
}

export interface ExamAnswer { qid: string; chosen: number | null; flagged: boolean; order: number[] }

export interface ExamState {
  id: string;
  startedAt: number;
  durationSec: number;
  scenarios: number[];
  answers: ExamAnswer[];
  index: number;
  feedback: boolean; // show right/wrong after each question
  checked: string[]; // qids already checked (feedback mode)
}

export interface ExamResult {
  id: string;
  ts: number;
  scenarios: number[];
  answers: ExamAnswer[];
  secondsUsed: number;
  correct: number;
  total: number;
  scaled: number;
  byDomain: Record<number, { correct: number; total: number }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  context?: string; // short label of what was attached
  error?: string;
  tools?: string[];
  ts: number;
}

export interface Settings {
  theme: 'light' | 'dark' | 'system';
  tutorModel: 'sonnet' | 'opus' | 'haiku';
  allowWeb: boolean;
  claudePath: string;
  tutorOpen: boolean;
  dailyGoal: number;
  examDate: string; // yyyy-mm-dd or ''
}

export interface AppData {
  version: 1;
  attempts: Attempt[];
  srs: Record<string, SrsCard>;
  lessonsDone: Record<string, number>;
  exams: ExamResult[];
  activeExam: ExamState | null;
  forge: Question[];
  flagged: string[];
  settings: Settings;
  chat: { sessionId?: string; messages: ChatMessage[] };
  onboarded: boolean;
}

export const DEFAULT_DATA: AppData = {
  version: 1,
  attempts: [],
  srs: {},
  lessonsDone: {},
  exams: [],
  activeExam: null,
  forge: [],
  flagged: [],
  settings: { theme: 'light', tutorModel: 'sonnet', allowWeb: true, claudePath: '', tutorOpen: true, dailyGoal: 20, examDate: '' },
  chat: { messages: [] },
  onboarded: false,
};

interface Store {
  data: AppData;
  ready: boolean;
  questions: Question[];
  qById: Map<string, Question>;
  update: (fn: (d: AppData) => AppData) => void;
  recordAttempt: (a: Omit<Attempt, 'ts'>) => void;
  toggleFlag: (qid: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
}

const Ctx = createContext<Store | null>(null);

function migrate(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') return DEFAULT_DATA;
  const r = raw as Partial<AppData>;
  return {
    ...DEFAULT_DATA,
    ...r,
    settings: { ...DEFAULT_DATA.settings, ...(r.settings || {}) },
    chat: { ...DEFAULT_DATA.chat, ...(r.chat || {}) },
  } as AppData;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(DEFAULT_DATA);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    bridge.store.load().then((raw) => {
      setData(migrate(raw));
      setReady(true);
    });
  }, []);

  // Debounced persistence.
  const latest = useRef(data);
  latest.current = data;
  useEffect(() => {
    if (!ready) return;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => bridge.store.save(data), 400);
  }, [data, ready]);

  // Final save when the window closes or the app quits (or restarts to update).
  useEffect(() => {
    if (!ready) return;
    return bridge.onFlush(() => {
      window.clearTimeout(saveTimer.current);
      return bridge.store.save(latest.current);
    });
  }, [ready]);

  // Theme
  useEffect(() => {
    const apply = () => {
      const t = data.settings.theme;
      const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    bridge.setTheme(data.settings.theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [data.settings.theme]);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), []);

  const recordAttempt = useCallback((a: Omit<Attempt, 'ts'>) => {
    const now = Date.now();
    setData((d) => ({
      ...d,
      attempts: [...d.attempts, { ...a, ts: now }],
      srs: { ...d.srs, [a.qid]: schedule(d.srs[a.qid], a.correct, a.confidence, now) },
    }));
  }, []);

  const toggleFlag = useCallback((qid: string) => {
    setData((d) => ({ ...d, flagged: d.flagged.includes(qid) ? d.flagged.filter((x) => x !== qid) : [...d.flagged, qid] }));
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  const questions = useMemo(() => [...BUILT_IN_QUESTIONS, ...data.forge], [data.forge]);
  const qById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const value = useMemo<Store>(
    () => ({ data, ready, questions, qById, update, recordAttempt, toggleFlag, setSettings }),
    [data, ready, questions, qById, update, recordAttempt, toggleFlag, setSettings],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}
