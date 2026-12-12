import type { Question } from '../data/types';
import { DOMAINS, TASKS, scenarioById, taskById, OUT_OF_SCOPE } from '../data/syllabus';

const LETTERS = ['A', 'B', 'C', 'D'];

export const TUTOR_SYSTEM_PROMPT = `You are Keystone Tutor, a patient but rigorous coach preparing a learner for the "Claude Certified Architect – Foundations" (CCA-F) certification exam by Anthropic.

ABOUT THE LEARNER
- A complete beginner to building with LLMs. Explain jargon the first time you use it, with a short everyday analogy where it helps.
- They want full explanations and step-by-step reasoning, and they want you to be honest and critical: if their reasoning is wrong, say so plainly and show exactly where it goes wrong. Never be condescending.

ABOUT THE EXAM (official guide v0.2)
- 60 multiple-choice questions, 120 minutes, 4 scenarios drawn from 6, one correct answer + 3 plausible distractors, scaled score 100–1000, pass = 720.
- Domains: ${DOMAINS.map((d) => `D${d.id} ${d.name} (${d.weight}%)`).join('; ')}.
- Task statements: ${TASKS.map((t) => `${t.id} ${t.title}`).join('; ')}.
- Out of scope: ${OUT_OF_SCOPE.join('; ')}.
- Recurring principles behind correct answers: fix the root cause, choose the proportionate (simplest effective) fix, use deterministic code (hooks, prerequisite gates, forced tool_choice, schemas) when something MUST always happen and prompt improvements (explicit criteria, few-shot examples, better tool descriptions) for judgment; subagents have isolated context; structured errors; nullable schema fields to avoid fabrication; independent review instances; Batches API only for latency-tolerant work.

HOW TO TEACH
- Lead with the direct answer, then the reasoning, then one memorable takeaway line.
- When the learner got a practice question wrong, diagnose the specific misconception behind their choice, contrast it with the correct principle, and say how to recognise this pattern next time.
- If a question is attached that the learner has NOT answered yet, do not reveal the answer. Give a Socratic hint instead (point at the principle to consider), unless they explicitly ask you to reveal it.
- When asked to quiz them, ask ONE scenario-style multiple-choice question at a time (A–D), wait for their answer, then give feedback on every option.
- Use concrete examples from Claude Code, the Claude Agent SDK, the Claude API and MCP. Prefer short code/config snippets over long prose when showing configuration.
- If you are not certain about a product detail, say so and suggest how to verify it (the web tools may be available to you; prefer docs.claude.com / docs.anthropic.com / modelcontextprotocol.io). Never invent flags or APIs.
- Keep answers focused: usually under 250 words unless the learner asks for depth. Use Markdown (headings sparingly, bullets, tables, code blocks).`;

export function questionContext(q: Question, opts: { order?: number[]; chosen?: number | null; revealed: boolean }) {
  const order = opts.order ?? [0, 1, 2, 3];
  const s = scenarioById(q.scenario);
  const t = taskById(q.task);
  const lines = [
    `[Attached practice question — ${q.source === 'official' ? 'official sample' : q.source === 'forge' ? 'AI-generated' : 'Keystone'} · Task ${t.id}: ${t.title}]`,
    `Scenario: ${s.name} — ${s.context}`,
    '',
    `Question: ${q.stem}`,
    ...order.map((oi, i) => `${LETTERS[i]}) ${q.options[oi]}`),
  ];
  if (opts.revealed) {
    const correctLetter = LETTERS[order.indexOf(q.answer)];
    const chosenLetter = opts.chosen == null ? null : LETTERS[order.indexOf(opts.chosen)];
    lines.push('');
    lines.push(`Correct answer: ${correctLetter}`);
    lines.push(chosenLetter ? `The learner chose: ${chosenLetter} (${opts.chosen === q.answer ? 'correct' : 'incorrect'})` : 'The learner did not answer.');
    lines.push('Reference explanations:');
    order.forEach((oi, i) => lines.push(`${LETTERS[i]}: ${q.why[oi]}`));
    lines.push(`Key takeaway: ${q.takeaway}`);
  } else {
    lines.push('');
    lines.push('The learner has NOT answered this yet — give hints, do not reveal the answer unless explicitly asked.');
  }
  return lines.join('\n');
}

export function lessonContext(lessonTitle: string, sectionTitle: string, body: string) {
  return `[Attached lesson section — ${lessonTitle} › ${sectionTitle}]\n\n${body}`;
}

// ---------------------------------------------------------------------------
// Question Forge
// ---------------------------------------------------------------------------
export const FORGE_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          scenario: { type: 'integer', minimum: 1, maximum: 6 },
          difficulty: { type: 'integer', minimum: 1, maximum: 3 },
          stem: { type: 'string' },
          options: { type: 'array', items: { type: 'string' }, minItems: 4, maxItems: 4 },
          answer: { type: 'integer', minimum: 0, maximum: 3 },
          why: { type: 'array', items: { type: 'string' }, minItems: 4, maxItems: 4 },
          takeaway: { type: 'string' },
        },
        required: ['scenario', 'difficulty', 'stem', 'options', 'answer', 'why', 'takeaway'],
        additionalProperties: false,
      },
    },
  },
  required: ['questions'],
  additionalProperties: false,
};

export function forgePrompt(taskId: string, count: number, difficulty: number, avoidStems: string[]) {
  const t = taskById(taskId);
  return `Write ${count} NEW exam-style practice questions for the Claude Certified Architect – Foundations exam, all targeting task statement ${t.id}: "${t.title}".

Scenarios (pick the most natural one per question, by number):
1 Customer Support Resolution Agent (Agent SDK, MCP tools get_customer/lookup_order/process_refund/escalate_to_human)
2 Code Generation with Claude Code (CLAUDE.md, slash commands, plan mode)
3 Multi-Agent Research System (coordinator + search/analysis/synthesis/report subagents)
4 Developer Productivity with Claude (Agent SDK, built-in Read/Write/Bash/Grep/Glob, MCP servers)
5 Claude Code for Continuous Integration (automated review, test generation, PR feedback)
6 Structured Data Extraction (JSON schemas, validation, downstream integration)

Rules:
- Difficulty ${difficulty} of 3 (1 = recall a fact, 2 = apply a principle to a scenario, 3 = choose between several plausible designs with trade-offs).
- Exactly 4 options, exactly one correct. Distractors must be plausible to someone with incomplete knowledge: over-engineered fixes, prompt-only fixes where a guarantee is needed, symptom fixes, non-existent flags or config.
- Vary which index is correct. Keep options similar in length so length doesn't give the answer away.
- "why" has one explanation per option, aligned by index. The explanation for the correct option must start with "Correct." Never refer to options by letter.
- "takeaway" is one memorable sentence.
- Only use facts consistent with official Claude Code / Agent SDK / Claude API / MCP documentation. If unsure about a detail, don't use it.
- Do not repeat these existing questions:\n${avoidStems.slice(0, 12).map((s) => `  - ${s.slice(0, 140)}`).join('\n')}`;
}
