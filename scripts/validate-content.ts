// Validates the question bank and lessons. Run: npm run validate
import { BUILT_IN_QUESTIONS, OPTION_REWRITE_IDS } from '../src/data/questions/index';
import { TASKS, SCENARIOS, EXAM } from '../src/data/syllabus';
import { LESSONS } from '../src/data/lessons/index';
import { GLOSSARY } from '../src/data/glossary';

const errors: string[] = [];
const ids = new Set<string>();
const taskIds = new Set(TASKS.map((t) => t.id));

for (const q of BUILT_IN_QUESTIONS) {
  if (ids.has(q.id)) errors.push(`duplicate id ${q.id}`);
  ids.add(q.id);
  if (!taskIds.has(q.task)) errors.push(`${q.id}: unknown task ${q.task}`);
  if (q.options.length !== 4) errors.push(`${q.id}: needs 4 options`);
  if (q.why.length !== 4) errors.push(`${q.id}: needs 4 explanations`);
  if (new Set(q.options).size !== 4) errors.push(`${q.id}: duplicate options`);
  if (q.options.some((o) => !o.trim()) || q.why.some((w) => !w.trim())) errors.push(`${q.id}: empty option/why`);
  if (!q.why[q.answer].startsWith('Correct')) errors.push(`${q.id}: explanation for the answer should start with "Correct"`);
  q.why.forEach((w, i) => { if (i !== q.answer && w.startsWith('Correct')) errors.push(`${q.id}: wrong option ${i} explained as Correct`); });
  if (/\boption [A-D]\b/i.test(q.why.join(' '))) errors.push(`${q.id}: explanation references option letters (options are shuffled)`);
  if (!q.takeaway) errors.push(`${q.id}: missing takeaway`);
}

// Answer-length bias: "pick the longest option" must not be a winning strategy.
const own = BUILT_IN_QUESTIONS.filter((q) => q.source !== 'official');
let longest = 0;
let shortest = 0;
for (const q of own) {
  const lens = q.options.map((o) => o.length);
  const others = lens.filter((_, i) => i !== q.answer);
  if (lens[q.answer] > Math.max(...others)) longest++;
  if (lens[q.answer] < Math.min(...others)) shortest++;
}
const longestShare = longest / own.length;
const shortestShare = shortest / own.length;
if (longestShare > 0.35) errors.push(`correct option is the longest in ${(longestShare * 100).toFixed(0)}% of Keystone questions (max 35%)`);
if (shortestShare > 0.35) errors.push(`correct option is the shortest in ${(shortestShare * 100).toFixed(0)}% of Keystone questions (max 35%)`);
for (const id of OPTION_REWRITE_IDS) if (!ids.has(id)) errors.push(`option rewrite for unknown question ${id}`);

const perTask: Record<string, number> = {};
const perScenario: Record<number, number> = {};
const perDomain: Record<number, number> = {};
for (const q of BUILT_IN_QUESTIONS) {
  perTask[q.task] = (perTask[q.task] || 0) + 1;
  perScenario[q.scenario] = (perScenario[q.scenario] || 0) + 1;
  const d = Number(q.task[0]);
  perDomain[d] = (perDomain[d] || 0) + 1;
}
for (const t of TASKS) if ((perTask[t.id] || 0) < 2) errors.push(`task ${t.id} has only ${perTask[t.id] || 0} questions`);
for (const s of SCENARIOS) if ((perScenario[s.id] || 0) < EXAM.questionsPerScenario) errors.push(`scenario ${s.id} has only ${perScenario[s.id] || 0} questions (mock exam needs ${EXAM.questionsPerScenario})`);

const lessonTasks = new Set(LESSONS.flatMap((l) => l.sections.map((s) => s.task)));
for (const t of TASKS) if (!lessonTasks.has(t.id)) errors.push(`no lesson section for task ${t.id}`);

console.log(`Questions: ${BUILT_IN_QUESTIONS.length}`);
console.log('By domain:', perDomain);
console.log('By scenario:', perScenario);
console.log('By task:', perTask);
console.log(`Lessons: ${LESSONS.length}, sections: ${LESSONS.reduce((n, l) => n + l.sections.length, 0)}`);
console.log(`Glossary terms: ${GLOSSARY.length}`);
console.log(`Correct option is longest in ${(longestShare * 100).toFixed(0)}%, shortest in ${(shortestShare * 100).toFixed(0)}% of questions (chance = 25%)`);
if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n- ` + errors.join('\n- '));
  process.exit(1);
}
console.log('\nAll content checks passed.');
