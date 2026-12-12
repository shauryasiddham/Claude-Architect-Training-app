import type { Lesson } from '../types';

export const PRIMER: Lesson = {
  id: 'primer',
  domain: 0,
  title: 'Start Here: The Building Blocks',
  subtitle: 'Zero to fluent in the vocabulary the exam assumes you already know.',
  minutes: 25,
  sections: [
    {
      task: 'primer',
      title: 'What this exam is really testing',
      body: `The **Claude Certified Architect – Foundations (CCA-F)** exam is not a trivia test. Every question drops you into a realistic **scenario** (a support bot, a research system, a CI pipeline…) and asks: *what is the best engineering decision here?*

**The format**
- 60 multiple-choice questions, 120 minutes → about **2 minutes per question**
- 4 scenarios, picked at random from a bank of 6, with ~15 questions each
- One correct answer, three *plausible* wrong ones
- Scaled score 100–1,000, **720 to pass**

**The secret pattern.** Across almost every question, the right answer is the one that:
1. **Fixes the root cause** rather than a symptom,
2. Is **proportionate** (simplest fix that actually works — not over-engineered),
3. Uses **deterministic code** when something *must* always happen, and **prompting** when judgment is needed.

> **Study tip:** After every question in Practice, read *why each wrong option is wrong*. The wrong options are built from common misconceptions — learning to spot them is half the exam.`,
    },
    {
      task: 'primer',
      title: 'LLMs, tokens and the context window',
      body: `**Claude** is a *large language model* (LLM). You send it text; it predicts a useful continuation.

- **Token** — a chunk of text (roughly ¾ of a word). Models read and write in tokens and you're billed by them.
- **Context window** — everything the model can "see" in one request: the system prompt, the whole conversation, tool results and documents. If it's not in the context window, *Claude doesn't know it*.
- **Stateless API** — the API remembers nothing between calls. Your app must resend the conversation history every time. (This shows up on the exam!)

> **Analogy:** Each API call is like briefing a brilliant contractor with amnesia. Whatever you put in the briefing folder is all they know.

**Why context management is a whole domain (15%)**: context is finite and attention isn't perfect. Long inputs suffer from the **"lost in the middle"** effect — models attend best to the beginning and end. Summaries can blur exact numbers. Tool outputs can bloat the context. Domain 5 is all about keeping the *right* information in front of the model.`,
    },
    {
      task: 'primer',
      title: 'The Messages API in 90 seconds',
      body: `Everything starts with one HTTP call: **Messages API**.

\`\`\`json
{
  "model": "claude-…",
  "max_tokens": 1024,
  "system": "You are a support agent for Acme…",
  "messages": [
    { "role": "user", "content": "Where is my order #12345?" }
  ],
  "tools": [ { "name": "lookup_order", "description": "…", "input_schema": { … } } ]
}
\`\`\`

- **system** — the standing instructions (role, rules, style).
- **messages** — alternating \`user\` / \`assistant\` turns. *You* send the full history each time.
- **max_tokens** — the cap on the reply's length.
- **tools** — functions Claude may ask you to run.

The response includes **content blocks** (text and/or \`tool_use\`) and a **stop_reason**:
- \`"end_turn"\` — Claude is finished.
- \`"tool_use"\` — Claude wants you to run a tool and send the result back.
- \`"max_tokens"\` — the reply was cut off by your limit.`,
    },
    {
      task: 'primer',
      title: 'Tools and the agentic loop',
      body: `A **tool** is a function *your code* runs on Claude's behalf. You describe it (name, description, JSON schema for its inputs). Claude never runs it directly — it *asks*.

**The loop that makes an "agent":**
1. Send messages + tools to Claude.
2. If \`stop_reason == "tool_use"\` → run the requested tool(s), append a \`tool_result\` to the history, go to 1.
3. If \`stop_reason == "end_turn"\` → done; show the answer.

\`\`\`python
while True:
    resp = client.messages.create(model=M, tools=TOOLS, messages=history)
    history.append({"role": "assistant", "content": resp.content})
    if resp.stop_reason != "tool_use":
        break
    results = [run_tool(b) for b in resp.content if b.type == "tool_use"]
    history.append({"role": "user", "content": results})
\`\`\`

> **Exam trap:** Ending the loop because the reply "contains text" or "says it's done" is wrong. Claude often writes text *and* calls a tool in the same reply. Use **stop_reason**.`,
    },
    {
      task: 'primer',
      title: 'Agent SDK, Claude Code and MCP — who\'s who',
      body: `Four technologies appear throughout the exam:

| Thing | What it is | Think of it as |
|---|---|---|
| **Claude API** | Raw HTTP access to the model (Messages, Batches) | The engine |
| **Claude Agent SDK** | A library that runs the agent loop for you, with subagents, hooks, sessions and built-in tools | The car built around the engine |
| **Claude Code** | Anthropic's agentic coding tool (CLI/IDE/desktop), configured with CLAUDE.md, rules, commands, skills | A car you can drive today |
| **MCP** (Model Context Protocol) | An open standard for plugging tools and data sources into any agent | USB-C for AI tools |

**Key Agent SDK ideas:** *subagents* are spawned with the **Task** tool and start with a clean context. *Hooks* (e.g. **PreToolUse**, **PostToolUse**) let your code intercept tool calls and results. *Sessions* can be **resumed** or **forked**.

**Key MCP ideas:** an MCP **server** exposes **tools** (actions) and **resources** (readable content, like catalogs). Claude Code loads team servers from \`.mcp.json\` and personal ones from \`~/.claude.json\`.`,
    },
    {
      task: 'primer',
      title: 'Prompts vs. code: the #1 exam principle',
      body: `Memorize this sentence: **"Code enforces. Prompts persuade."**

LLMs follow instructions *very often*, but never with a 100% guarantee. So:

- If a rule must **always** hold — identity verification before refunds, a $500 refund limit, a strict output format — enforce it **deterministically**: hooks, prerequisite gates, forced \`tool_choice\`, JSON schemas, constrained tools.
- If you need **judgment** — when to escalate, which tool fits an ambiguous request, what counts as a real bug — improve the **prompt**: explicit criteria, few-shot examples, better tool descriptions.

And the second principle: **proportionality**. If the problem is "the tool descriptions are vague", the answer is *rewrite the descriptions* — not "train a classifier", "add a routing layer", or "switch to a bigger model". Over-engineered options are deliberately placed as distractors.

> **Mental checklist for every question:** (1) What is the *root cause*? (2) Must this be *guaranteed*? (3) What's the *simplest* change that fixes it?`,
    },
  ],
};
