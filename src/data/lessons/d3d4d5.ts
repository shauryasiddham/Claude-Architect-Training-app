import type { Lesson } from '../types';

export const L_D3: Lesson = {
  id: 'd3',
  domain: 3,
  title: 'Claude Code Configuration & Workflows',
  subtitle: '20% of the exam. Where every config file lives, and when to plan vs. just do it.',
  minutes: 35,
  sections: [
    {
      task: '3.1',
      title: 'CLAUDE.md hierarchy',
      body: `**CLAUDE.md** is the memory/instructions file Claude Code loads automatically.

| Level | Location | Shared? |
|---|---|---|
| User | \`~/.claude/CLAUDE.md\` | **No** — only you, all your projects |
| Project | \`CLAUDE.md\` at repo root or \`.claude/CLAUDE.md\` | Yes, via git |
| Directory | \`some/sub/folder/CLAUDE.md\` | Yes, applies to that subtree |

> **Exam trap:** "Works for me but not for the new teammate" → the instruction is in **user-level** config. Move it to the project.

**Staying modular**
- **\`@import\`** other files (e.g. \`@docs/api-standards.md\`) so each package includes only the standards it needs.
- **\`.claude/rules/\`** — split a monolithic CLAUDE.md into topic files: \`testing.md\`, \`api-conventions.md\`, \`deployment.md\`.
- **\`/memory\`** shows which memory files are loaded — your diagnostic tool for inconsistent behavior.`,
    },
    {
      task: '3.2',
      title: 'Slash commands & skills',
      body: `**Commands**
- \`.claude/commands/\` in the repo → **team** commands (version-controlled).
- \`~/.claude/commands/\` → **personal** commands.

**Skills** live in \`.claude/skills/<name>/SKILL.md\` with YAML frontmatter:

\`\`\`markdown
---
name: analyze-codebase
description: Deep exploration of an unfamiliar codebase
context: fork          # run in an isolated sub-agent context
allowed-tools: Read, Grep, Glob   # restrict what it can do
argument-hint: <path-to-explore>  # prompt for missing args
---
\`\`\`

- **\`context: fork\`** — verbose/exploratory output stays out of your main conversation.
- **\`allowed-tools\`** — limit tools during the skill (e.g., no destructive actions).
- **\`argument-hint\`** — tells developers what parameter to pass.
- Personal variant of a team skill → \`~/.claude/skills/\` **with a different name**.

**Skill or CLAUDE.md?** Always-relevant standards → CLAUDE.md. Task-specific, on-demand workflows → skill.`,
    },
    {
      task: '3.3',
      title: 'Path-specific rules',
      body: `Files in \`.claude/rules/\` can carry a \`paths\` field so they load **only** when Claude edits matching files:

\`\`\`markdown
---
paths: ["**/*.test.tsx", "**/*.test.ts"]
---
- Use React Testing Library, never Enzyme.
- One describe block per component.
\`\`\`

**Why it matters:** less irrelevant context, fewer tokens, and conventions that follow a **file type** wherever it lives.

> **Exam trap:** Test files scattered next to source files → *not* subdirectory CLAUDE.md files (they're directory-bound) and *not* skills (manual invocation). Use **glob-scoped rules**.`,
    },
    {
      task: '3.4',
      title: 'Plan mode vs. direct execution',
      body: `**Plan mode** = explore and design *before* changing anything. Use it for:
- Large-scale or multi-file changes (library migration touching 45+ files)
- Architectural decisions (monolith → microservices)
- Multiple valid approaches with different trade-offs (queue vs webhooks)

**Direct execution** = just make the change. Use it for:
- Single-file bug with a clear stack trace
- Adding one validation check

**Combine them:** plan the migration, then execute the plan directly.

**Explore subagent:** isolates verbose discovery output and returns a summary, preventing context exhaustion in multi-phase tasks.

> **Exam trap:** "Start direct and switch to plan mode if it gets complex" is wrong when the complexity is *already stated* in the task.`,
    },
    {
      task: '3.5',
      title: 'Iterative refinement',
      body: `Four techniques that get you better output faster:

1. **Concrete examples** — when prose descriptions get interpreted inconsistently, give **2–3 input → output examples**.
2. **Test-driven iteration** — write tests first (behavior, edge cases, performance), then share failures to guide fixes.
3. **Interview pattern** — in unfamiliar domains, ask Claude to *question you* first (cache invalidation? failure modes?) before implementing.
4. **Batch vs. sequential feedback** — if issues **interact**, describe them together in one detailed message. If they're **independent**, fix them one at a time.`,
    },
    {
      task: '3.6',
      title: 'Claude Code in CI/CD',
      body: `\`\`\`bash
claude -p "Review this PR for bugs and security issues" \\
  --output-format json \\
  --json-schema '{"type":"object","properties":{"findings":{"type":"array"}}}'
\`\`\`

- **\`-p\` / \`--print\`** — non-interactive: run, print, exit. Without it, CI **hangs** waiting for input. (There is no \`--batch\` flag or \`CLAUDE_HEADLESS\` variable.)
- **\`--output-format json\` + \`--json-schema\`** — machine-parseable findings you can post as inline PR comments.
- **CLAUDE.md** gives CI-invoked Claude the project context: testing standards, fixtures, review criteria.
- **Independent reviewer:** the session that *wrote* the code is worse at reviewing it (it keeps its own reasoning). Use a separate instance.
- **Re-reviews:** include prior findings and ask only for new or still-unaddressed issues — no duplicate comments.
- **Test generation:** include existing tests in context so it doesn't duplicate scenarios.`,
    },
  ],
};

export const L_D4: Lesson = {
  id: 'd4',
  domain: 4,
  title: 'Prompt Engineering & Structured Output',
  subtitle: '20% of the exam. Precision, consistency, schemas, retries, batches and multi-pass review.',
  minutes: 35,
  sections: [
    {
      task: '4.1',
      title: 'Explicit criteria beat vague instructions',
      body: `"Check that comments are accurate" → noise. "**Flag a comment only when its claimed behavior contradicts what the code does**" → precision.

- Generic instructions like **"be conservative"** or **"only report high-confidence findings"** don't meaningfully improve precision.
- Define **what to report** (bugs, security) **and what to skip** (style, local conventions).
- Define **severity levels with a concrete code example per level**.
- **False positives destroy trust** — one noisy category makes developers ignore accurate ones. Temporarily **disable** a high-FP category while you fix its prompt.`,
    },
    {
      task: '4.2',
      title: 'Few-shot prompting',
      body: `**Few-shot examples** are the most effective way to get consistent format and judgment when instructions alone aren't enough.

Use **2–4 targeted examples** that:
- Show the **exact output format** (location, issue, severity, suggested fix).
- Cover **ambiguous cases**, and explain *why* one action beat the plausible alternatives — this teaches judgment that **generalizes** to new cases.
- Distinguish **acceptable patterns from real issues** (fewer false positives).
- Demonstrate **varied document structures** (inline citations vs bibliographies; informal measurements) to cut hallucination and empty fields.

\`\`\`text
<example>
Input: "I want my money back for the blender, it arrived cracked"
Reasoning: Damaged item with clear evidence → standard replacement/refund, not a billing dispute.
Action: lookup_order → process_refund
</example>
\`\`\``,
    },
    {
      task: '4.3',
      title: 'Structured output with tool use + JSON Schema',
      body: `The most reliable way to get schema-compliant JSON: **define a tool whose \`input_schema\` is your schema**, then read the structured input from the \`tool_use\` block. This removes JSON *syntax* errors.

**But:** schemas don't prevent **semantic** errors (line items not summing to the total, values in the wrong field). Validate those yourself.

**tool_choice for extraction**
- Unknown document type, several extraction schemas → \`"any"\` (must call one).
- One step must run first → force it by name.

**Schema design**
- Info might be missing? Make the field **optional/nullable** — required fields push the model to **fabricate**.
- Extensible categories → enum + **\`"other"\` + detail string**; add **\`"unclear"\`** for ambiguous cases.
- Add **normalization rules in the prompt** (e.g. "dates as YYYY-MM-DD") alongside the schema.`,
    },
    {
      task: '4.4',
      title: 'Validation, retry & feedback loops',
      body: `**Retry with error feedback:** send the **original document + failed extraction + specific validation errors**. The model can usually self-correct.

**When retries won't work:** the information is **absent** from the source (e.g. it's in a different document you didn't provide). Retries fix *format/structure* errors, not missing facts.

**Self-checking designs**
- Extract \`stated_total\` **and** \`calculated_total\`; add \`conflict_detected\`.
- Add a **\`detected_pattern\`** field to review findings so you can analyze which code constructs cause false positives when developers dismiss them.`,
    },
    {
      task: '4.5',
      title: 'Message Batches API',
      body: `| Property | Value |
|---|---|
| Cost | ~**50% cheaper** |
| Latency | Up to **24 hours**, **no SLA** |
| Tools | **No multi-turn tool calling** inside a request |
| Correlation | **\`custom_id\`** per request |

**Use for:** overnight reports, weekly audits, nightly test generation. **Not for:** blocking pre-merge checks.

**SLA math:** worst case = wait until the next submission + 24h processing. For a 30h SLA, submitting every 4h gives 4 + 24 = 28h.

**Failures:** find by \`custom_id\`, fix the cause (e.g. chunk oversized docs), resubmit **only** those. **Before scale:** refine the prompt on a sample set.`,
    },
    {
      task: '4.6',
      title: 'Multi-instance & multi-pass review',
      body: `- **Self-review is weak:** a session keeps its own reasoning and tends to agree with itself. An **independent instance** (no generator context) catches more — more effective than "double-check your work" or extended thinking.
- **Multi-pass:** per-file local passes + a separate cross-file integration pass beats one giant pass (attention dilution → uneven depth, contradictions).
- **Confidence per finding** in a verification pass → calibrated routing of uncertain findings to humans.`,
    },
  ],
};

export const L_D5: Lesson = {
  id: 'd5',
  domain: 5,
  title: 'Context Management & Reliability',
  subtitle: '15% of the exam. Keep the right facts, escalate wisely, fail gracefully, cite everything.',
  minutes: 30,
  sections: [
    {
      task: '5.1',
      title: 'Preserving critical information',
      body: `**Risks**
- **Progressive summarization** turns "$85 credit promised on 3 March" into "customer was offered a credit".
- **Lost in the middle** — findings buried mid-input get dropped.
- **Tool output bloat** — 40 fields per order lookup when 5 matter.
- **Stateless API** — forget to resend the history and the bot "forgets".

**Fixes**
- A persistent **case facts block** (amounts, dates, order IDs, statuses, promises) included in every prompt, *outside* the summarized history.
- **Trim tool outputs** to the relevant fields.
- **Key findings first**, details under explicit **section headers**.
- Upstream agents return **structured essentials** (facts, citations, relevance scores, dates), not verbose reasoning.`,
    },
    {
      task: '5.2',
      title: 'Escalation & ambiguity',
      body: `**Escalate when:**
1. The customer **explicitly asks for a human** → immediately, no investigation first.
2. **Policy is silent or ambiguous** (competitor price match when policy only covers own-site adjustments).
3. The agent **can't make meaningful progress**.

**Don't escalate just because:** the customer is frustrated (acknowledge + resolve; escalate if they *reiterate*), or the case uses many tools.

**Unreliable proxies:** sentiment scores and self-reported confidence.

**Multiple matches** (three "Alex Chen"s) → **ask for another identifier**, never guess.

**Calibration fix:** explicit escalation criteria + few-shot examples in the system prompt.`,
    },
    {
      task: '5.3',
      title: 'Error propagation in multi-agent systems',
      body: `Give the coordinator **structured error context**: failure type, what was attempted, partial results, possible alternatives.

**Anti-patterns**
- Generic statuses ("search unavailable") — hide what the coordinator needs.
- **Silent suppression** — returning empty results marked as success.
- **Total abort** — killing the whole workflow over one failure.

**Good practice:** recover transient errors locally; propagate only what you can't fix; distinguish access failures from valid empty results; annotate the final output with **coverage gaps**.`,
    },
    {
      task: '5.4',
      title: 'Large codebase exploration',
      body: `- **Context degradation:** in long sessions the model starts saying "typical patterns" instead of naming the classes it found. Counter it with a **scratchpad file** of key findings.
- **Subagents** investigate specific questions ("find all test files", "trace refund dependencies") while the main agent coordinates.
- **Between phases:** summarize findings and inject the summary into the next phase's subagents.
- **Crash recovery:** each agent exports state to a known location; the coordinator loads a **manifest** on resume.
- **/compact** reduces context usage when it fills with verbose output.`,
    },
    {
      task: '5.5',
      title: 'Human review & confidence calibration',
      body: `- **97% overall accuracy can hide a disaster** in one document type or field. Segment accuracy **by document type and field** before reducing human review.
- **Stratified random sampling** of *high-confidence* outputs keeps measuring error rates and catches new failure patterns.
- **Field-level confidence** is only useful once **calibrated against a labeled validation set**.
- With limited reviewers, prioritize **low-confidence** and **ambiguous/contradictory** source documents.`,
    },
    {
      task: '5.6',
      title: 'Provenance & uncertainty',
      body: `- Attribution dies in summarization unless you carry **claim → source mappings** (URL, document, excerpt) through every step.
- **Conflicting credible sources:** keep both values, attribute them, annotate the conflict; let the **coordinator** decide how to reconcile.
- **Dates matter:** a 2019 figure vs a 2024 figure isn't a contradiction — require publication/collection dates.
- Reports should separate **well-established** from **contested** findings.
- **Format follows content:** financial data → tables, news → prose, technical findings → structured lists.`,
    },
  ],
};
