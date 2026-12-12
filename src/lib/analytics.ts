import type { AppData, Attempt, ExamAnswer, ExamResult } from './store';
import type { Question } from '../data/types';
import { DOMAINS, TASKS, EXAM, domainOfTask } from '../data/syllabus';
import { isDue } from './srs';

const DAY = 86_400_000;

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const dayKey = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Recency-weighted accuracy, shrunk toward chance (25%) when there's little evidence. */
function score(attempts: Attempt[]) {
  const recent = attempts.slice(-10);
  let w = 0;
  let c = 0;
  recent.forEach((a, i) => {
    const weight = 1 + i * 0.25;
    w += weight;
    if (a.correct) c += weight;
  });
  const prior = 2;
  return { value: (c + 0.25 * prior) / (w + prior), n: attempts.length, raw: w ? c / w : 0 };
}

export interface Mastery {
  byTask: Record<string, { value: number; n: number; raw: number }>;
  byDomain: Record<number, { value: number; n: number; raw: number }>;
  readiness: number; // 0..1 weighted
  scaled: number; // 100..1000 estimate
  coverage: number; // share of built-in questions seen at least once
}

export function computeMastery(data: AppData, qById: Map<string, Question>, totalQuestions: number): Mastery {
  const perTask: Record<string, Attempt[]> = {};
  const perDomain: Record<number, Attempt[]> = {};
  const seen = new Set<string>();
  for (const a of data.attempts) {
    const q = qById.get(a.qid);
    if (!q) continue;
    seen.add(a.qid);
    (perTask[q.task] ||= []).push(a);
    (perDomain[domainOfTask(q.task)] ||= []).push(a);
  }
  const byTask: Mastery['byTask'] = {};
  for (const t of TASKS) byTask[t.id] = score(perTask[t.id] || []);
  const byDomain: Mastery['byDomain'] = {};
  let readiness = 0;
  for (const d of DOMAINS) {
    const tasks = TASKS.filter((t) => t.domain === d.id);
    const v = tasks.reduce((s, t) => s + byTask[t.id].value, 0) / tasks.length;
    const s = score(perDomain[d.id] || []);
    byDomain[d.id] = { value: v, n: s.n, raw: s.raw };
    readiness += (d.weight / 100) * v;
  }
  return { byTask, byDomain, readiness, scaled: toScaled(readiness), coverage: seen.size / Math.max(1, totalQuestions) };
}

/** Anthropic doesn't publish the raw→scaled mapping; a linear estimate is used and labeled as such. */
export const toScaled = (fraction: number) => Math.round(EXAM.scaleMin + (EXAM.scaleMax - EXAM.scaleMin) * fraction);

export function streak(attempts: Attempt[]) {
  const days = new Set(attempts.map((a) => dayKey(a.ts)));
  let n = 0;
  let t = Date.now();
  if (!days.has(dayKey(t))) t -= DAY; // streak still alive if you studied yesterday
  while (days.has(dayKey(t))) {
    n++;
    t -= DAY;
  }
  return n;
}

export function activityByDay(attempts: Attempt[]) {
  const m = new Map<string, { total: number; correct: number }>();
  for (const a of attempts) {
    const k = dayKey(a.ts);
    const v = m.get(k) || { total: 0, correct: 0 };
    v.total++;
    if (a.correct) v.correct++;
    m.set(k, v);
  }
  return m;
}

export const todayCount = (attempts: Attempt[]) => {
  const k = dayKey(Date.now());
  return attempts.filter((a) => dayKey(a.ts) === k).length;
};

export function dueIds(data: AppData, qById: Map<string, Question>) {
  const now = Date.now();
  return Object.entries(data.srs)
    .filter(([id, c]) => qById.has(id) && isDue(c, now))
    .sort((a, b) => a[1].box - b[1].box || a[1].due - b[1].due)
    .map(([id]) => id);
}

/** Adaptive "Smart mix": due reviews, weak tasks and unseen questions first, with variety. */
export function smartMix(data: AppData, pool: Question[], mastery: Mastery, n: number) {
  const now = Date.now();
  const lastSeen = new Map<string, Attempt>();
  for (const a of data.attempts) lastSeen.set(a.qid, a);
  const scored = pool.map((q) => {
    const card = data.srs[q.id];
    const last = lastSeen.get(q.id);
    const weakness = 1 - mastery.byTask[q.task].value;
    let p = Math.random() * 0.45 + weakness * 1.3;
    if (card && isDue(card, now)) p += 1.6;
    if (!last) p += 0.7;
    if (last && last.correct && now - last.ts < DAY) p -= 1.5;
    return { q, p };
  });
  scored.sort((a, b) => b.p - a.p);
  const perTask: Record<string, number> = {};
  const out: Question[] = [];
  for (const { q } of scored) {
    if ((perTask[q.task] || 0) >= 3) continue;
    perTask[q.task] = (perTask[q.task] || 0) + 1;
    out.push(q);
    if (out.length >= n) break;
  }
  return shuffle(out);
}

export function buildExam(pool: Question[], data: AppData) {
  const examSeen = new Set(data.exams.flatMap((e) => e.answers.map((a) => a.qid)));
  const scenarioIds = shuffle([1, 2, 3, 4, 5, 6]).slice(0, EXAM.scenariosPerExam).sort((a, b) => a - b);
  const answers: ExamAnswer[] = [];
  for (const s of scenarioIds) {
    const inScenario = pool.filter((q) => q.scenario === s && q.source !== 'forge');
    const fresh = shuffle(inScenario.filter((q) => !examSeen.has(q.id)));
    const used = shuffle(inScenario.filter((q) => examSeen.has(q.id)));
    const picked = [...fresh, ...used].slice(0, EXAM.questionsPerScenario);
    for (const q of picked) answers.push({ qid: q.id, chosen: null, flagged: false, order: shuffle([0, 1, 2, 3]) });
  }
  return { scenarios: scenarioIds, answers };
}

export function gradeExam(answers: ExamAnswer[], qById: Map<string, Question>) {
  let correct = 0;
  const byDomain: ExamResult['byDomain'] = {};
  for (const a of answers) {
    const q = qById.get(a.qid);
    if (!q) continue;
    const d = domainOfTask(q.task);
    byDomain[d] ||= { correct: 0, total: 0 };
    byDomain[d].total++;
    if (a.chosen === q.answer) {
      correct++;
      byDomain[d].correct++;
    }
  }
  return { correct, total: answers.length, byDomain, scaled: toScaled(correct / Math.max(1, answers.length)) };
}

export const pct = (v: number) => `${Math.round(v * 100)}%`;

export function daysUntil(dateStr: string) {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T09:00:00').getTime();
  return Math.ceil((target - Date.now()) / DAY);
}
