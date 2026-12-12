import type { Lesson } from '../types';

export const L_D1: Lesson = {
  id: 'd1',
  domain: 1,
  title: 'Agentic Architecture & Orchestration',
  subtitle: 'The heaviest domain (27%). How agents loop, delegate, enforce rules and remember.',
  minutes: 40,
  sections: [
    {
      task: '1.1',
      title: 'Agentic loops',
      body: `An **agent** is just a loop around the model where *the model decides* the next action.

**Lifecycle:** send request → inspect \`stop_reason\` → if \`"tool_use"\`, execute the tools and **append the results to the history** → call again → stop on \`"end_turn"\`.

**Model-driven vs. pre-configured:** in a model-driven loop Claude picks the next tool based on what it just learned. A hard-coded sequence ("always A then B then C") is predictable but can't adapt — bad for ambiguous work like customer support.

> **Exam trap — the three loop anti-patterns:**
> 1. Parsing natural language ("I'm done!") to decide when to stop.
> 2. Using an arbitrary iteration cap as the *primary* stopping mechanism (a cap is fine as a *safety net*).
> 3. Treating "the reply contains text" as "finished".

**Why results must be appended:** the API is stateless. If the \`tool_result\` isn't in the next request, Claude has no idea the tool ran — it will ask again.`,
    },
    {
      task: '1.2',
      title: 'Coordinator–subagent (hub-and-spoke)',
      body: `In a multi-agent system a **coordinator** breaks work into pieces and hands them to specialist **subagents** (search, analysis, synthesis, report).

**Hub-and-spoke rule:** *all* communication flows through the coordinator. Subagents don't talk to each other. This gives you observability, consistent error handling and controlled information flow.

**The coordinator's jobs:** decompose the task, delegate, aggregate results, and **choose which subagents are needed** — a simple question shouldn't run the full pipeline.

> **Exam trap — narrow decomposition.** If the final report misses whole areas but every subagent "succeeded", the bug is the coordinator's decomposition (e.g. "creative industries" split only into visual arts). Look at what was *assigned*, not how it was executed.

**Good patterns**
- **Partition scope** so subagents don't duplicate each other (distinct subtopics or source types).
- **Iterative refinement:** coordinator checks the synthesis for gaps → targeted re-delegation → re-synthesize until coverage is good enough.`,
    },
    {
      task: '1.3',
      title: 'Spawning subagents & passing context',
      body: `**Mechanism:** subagents are spawned with the **Task** tool. The coordinator's \`allowedTools\` **must include "Task"** or it can't delegate at all.

**AgentDefinition** configures each subagent type: a *description* (when to use it), a *system prompt*, and *tool restrictions*.

**Isolation:** a subagent starts with a **blank context**. It does *not* inherit the coordinator's conversation or share memory with other invocations. So:
- Put **complete prior findings** directly in the subagent's prompt.
- Pass data in **structured formats** that keep content separate from metadata (URL, document, page) so attribution survives.

**Parallelism:** emit **multiple Task calls in one coordinator response** → they run in parallel. Spreading them across turns makes them sequential.

**Delegation style:** give subagents *goals and quality criteria*, not 14-step scripts. Rigid procedures break on surprises.

\`fork_session\` lets you branch from a shared baseline to explore divergent approaches (more in 1.7).`,
    },
    {
      task: '1.4',
      title: 'Enforcement & handoffs',
      body: `**Programmatic enforcement vs. prompt guidance**

| | Prompt guidance | Programmatic enforcement |
|---|---|---|
| How | Instructions, few-shot examples | Hooks, prerequisite gates in code |
| Guarantee | Probabilistic (non-zero failure rate) | Deterministic |
| Use for | Judgment calls | Rules that must *never* break |

**Canonical example:** block \`lookup_order\` / \`process_refund\` until \`get_customer\` has returned a *verified* customer ID. Even 99% prompt compliance means real customers get wrong refunds.

**Multi-concern requests:** split the message into distinct issues, investigate each (in parallel where independent, using shared customer context), then reply with **one unified resolution**.

**Structured handoffs:** when escalating, the human often *can't see the transcript*. Send: customer ID, issue, root cause, amounts, what was tried, **recommended action**.`,
    },
    {
      task: '1.5',
      title: 'Hooks: intercept & normalize',
      body: `Hooks are your code running at specific points in the agent loop.

- **PreToolUse** — runs *before* a tool executes. Inspect/block/modify the call. *Example:* block \`process_refund\` when amount > $500 and redirect to \`escalate_to_human\`.
- **PostToolUse** — runs *after* a tool returns, *before the model sees the result*. *Example:* normalize Unix timestamps, ISO 8601 strings and numeric status codes from different MCP tools into one consistent format.

\`\`\`python
async def block_big_refunds(input, tool_use_id, ctx):
    if input["tool_name"] == "process_refund" and input["tool_input"]["amount"] > 500:
        return {"decision": "block",
                "reason": "Refunds over $500 require a human. Call escalate_to_human."}
    return {}
\`\`\`

> **Exam trap:** "We added the rule to the prompt and testing showed 100% compliance" is still the *wrong* answer when a business rule requires a guarantee. Tests can't prove a probabilistic system never fails. Choose hooks.`,
    },
    {
      task: '1.6',
      title: 'Task decomposition strategies',
      body: `Two families:

**1. Prompt chaining (fixed pipeline)** — a predictable sequence of focused steps. Great when the steps are known in advance: e.g. a code review that always checks security → performance → tests, or *analyze each file individually, then run a cross-file integration pass*.

**2. Dynamic adaptive decomposition** — the agent generates subtasks based on what it discovers. Great for open-ended investigation: e.g. "add comprehensive tests to a legacy codebase" → map the structure → find high-impact areas → prioritized plan → adapt as dependencies appear.

**Attention dilution:** reviewing 14 files in one pass gives uneven depth and contradictory feedback. Fix: per-file local passes + a separate integration pass for cross-file data flow.

> **Rule of thumb:** predictable → chain. Open-ended → adapt.`,
    },
    {
      task: '1.7',
      title: 'Sessions: resume, fork, start fresh',
      body: `- **\`--resume <session-name>\`** continues a specific named conversation (e.g. yesterday's "payments-audit").
- **\`fork_session\`** creates independent branches from a shared analysis baseline — compare two refactoring or testing strategies without cross-contamination.

**Resume or start fresh?**
- Prior context **mostly valid** → resume. If you changed some files, **tell the agent exactly which** so it re-analyzes just those.
- Prior tool results **stale** (big refactors since) → start a **new session** and inject a **structured summary** of what's still true. Resuming with stale tool results makes the agent confidently reference code that no longer exists.`,
    },
  ],
};

export const L_D2: Lesson = {
  id: 'd2',
  domain: 2,
  title: 'Tool Design & MCP Integration',
  subtitle: '18% of the exam. Tools Claude can choose correctly, errors it can recover from.',
  minutes: 30,
  sections: [
    {
      task: '2.1',
      title: 'Tool descriptions are the steering wheel',
      body: `Claude chooses tools mainly from their **names and descriptions**. "Retrieves customer information" vs "Retrieves order details" is not enough to tell them apart.

**A great description includes:** purpose · expected input formats · example queries · edge cases · **when to use it vs. similar tools** · what it returns.

**Fixing confusion**
- **Rename** overlapping tools (\`analyze_content\` → \`extract_web_results\`) and make descriptions distinct.
- **Split** generic tools into purpose-specific ones with clear contracts (\`analyze_document\` → \`extract_data_points\`, \`summarize_content\`, \`verify_claim_against_source\`).
- **Audit the system prompt** — keyword-triggered instructions ("when they mention *account*, look up the customer") can override excellent tool descriptions.

> **Exam trap:** For "first step to fix tool selection", don't pick routing layers, classifiers or tool consolidation. Fix the descriptions — low effort, high leverage, root cause.`,
    },
    {
      task: '2.2',
      title: 'Structured errors for MCP tools',
      body: `MCP tools report failure with the **\`isError\`** flag plus content explaining what went wrong.

**Four error categories**
| Category | Example | Retry? |
|---|---|---|
| Transient | Timeout, service unavailable | Yes |
| Validation | Bad input format | After fixing input |
| Business | Policy violation (30-day return window) | **No** — explain to the customer |
| Permission | Not allowed to access | No — escalate/ask |

Return **structured metadata**: \`errorCategory\`, \`isRetryable\`, and a human-readable description. Uniform "Operation failed" messages make the agent retry policy violations and give up on blips.

\`\`\`json
{ "isError": true, "content": [{ "type": "text", "text": "{\\"errorCategory\\":\\"business\\",\\"isRetryable\\":false,\\"message\\":\\"Order is outside the 30-day return window (ordered 2026-09-01).\\"}" }] }
\`\`\`

**Empty ≠ failed:** an access failure (needs a retry decision) is not the same as a valid empty result (query worked, zero matches). Never disguise one as the other.

**Local recovery:** subagents retry transient errors themselves and only propagate what they can't fix — with partial results and what was attempted.`,
    },
    {
      task: '2.3',
      title: 'Distributing tools & tool_choice',
      body: `**Fewer tools per agent = better choices.** 18 tools on one agent degrades selection; aim for ~4–5 role-relevant tools each.

- Agents misuse tools outside their specialty (a synthesis agent starts doing its own searches). **Scope tools to the role.**
- Provide a **narrow cross-role tool** for a frequent need (\`verify_fact\` for synthesis) while complex cases still go through the coordinator.
- Replace generic tools with **constrained** ones (\`fetch_url\` → \`load_document\` that validates URLs).

**tool_choice**
| Value | Meaning |
|---|---|
| \`{"type":"auto"}\` | Model *may* call a tool or reply in text |
| \`{"type":"any"}\` | Model *must* call a tool, picks which |
| \`{"type":"tool","name":"X"}\` | Model *must* call tool **X** |

Use forced selection to guarantee something runs first (e.g. \`extract_metadata\`), then continue in follow-up turns.`,
    },
    {
      task: '2.4',
      title: 'MCP servers in Claude Code & agents',
      body: `**Scopes**
- **Project:** \`.mcp.json\` in the repo → shared with the team via git.
- **User:** \`~/.claude.json\` → personal or experimental servers.

**Secrets:** use environment variable expansion — never commit tokens.
\`\`\`json
{ "mcpServers": { "github": { "command": "github-mcp", "env": { "GITHUB_TOKEN": "\${GITHUB_TOKEN}" } } } }
\`\`\`

- Tools from **all configured servers** are discovered at connection time and available **simultaneously**.
- **Resources** expose content catalogs (issue summaries, doc trees, DB schemas) so the agent doesn't burn calls exploring.
- If the agent prefers built-in Grep over a better MCP tool, **improve the MCP tool's description**.
- Prefer **community servers** for standard integrations (Jira, GitHub); build custom ones only for team-specific workflows.`,
    },
    {
      task: '2.5',
      title: 'Built-in tools: pick the right one',
      body: `| Tool | Use it to… |
|---|---|
| **Grep** | Search file **contents** (callers of a function, error strings, imports) |
| **Glob** | Find files by **name/path pattern** (\`**/*.test.tsx\`) |
| **Read** | Load a whole file |
| **Write** | Create/overwrite a whole file |
| **Edit** | Targeted change by matching **unique** text |
| **Bash** | Run shell commands |

**Edit fails on non-unique text?** Fall back to **Read + Write** (or widen the anchor).

**Explore incrementally:** Grep for entry points → Read to follow imports → trace the flow. Don't read every file up front.

**Wrapper modules:** collect *all* exported aliases first, then Grep for each one.`,
    },
  ],
};
