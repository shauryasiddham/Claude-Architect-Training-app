// Domain 1 — Agentic Architecture & Orchestration (27%). Original Keystone questions.
import { q } from './q';

export const D1 = [
  // ---------------- 1.1 Agentic loops ----------------
  q('d1-01', '1.1', 1, 1,
    'Your support agent loop calls the Messages API, runs any requested tools, and repeats. Which signal should decide whether the loop continues or ends?',
    [
      'The stop_reason field: continue while it is "tool_use", finish when it is "end_turn".',
      'Whether the assistant\'s reply contains any text content.',
      'Whether the reply contains phrases like "I\'m done" or "Is there anything else?".',
      'A fixed cap of 10 iterations, after which the loop always stops.',
    ], 0,
    [
      'Correct. stop_reason is the structured, machine-readable signal the API gives you for exactly this decision.',
      'Claude often writes text AND requests a tool in the same response, so text presence is not a completion signal.',
      'Parsing natural language to decide termination is a named anti-pattern — wording varies and is unreliable.',
      'An iteration cap is a reasonable safety net, but using it as the primary stopping mechanism is an anti-pattern.',
    ],
    'Agentic loop: while stop_reason == "tool_use" → run tools, append results, call again. "end_turn" → done.'),

  q('d1-02', '1.1', 4, 2,
    'After executing a tool Claude requested, your code calls the API again — but Claude keeps re-requesting the same tool as if it never ran. What is the most likely bug?',
    [
      'The tool result was not appended to the conversation history as a tool_result block before the next request.',
      'The model temperature is too high, causing repetitive behavior.',
      'The tool description is too short, so Claude does not trust the result.',
      'tool_choice is set to "auto", which encourages repeated calls.',
    ], 0,
    [
      'Correct. The model only "knows" what is in the messages you send. If the tool_result is not in history, from its view the tool never ran.',
      'Temperature affects randomness, not whether the model can see results.',
      'Description quality affects selection, not whether results are visible on the next turn.',
      '"auto" lets the model choose; it does not cause repeated calls when results are present.',
    ],
    'Each iteration must send the full history including the assistant\'s tool_use and your matching tool_result.'),

  q('d1-03', '1.1', 1, 2,
    'A teammate proposes replacing your model-driven support agent with a hard-coded flowchart: "always call get_customer, then lookup_order, then process_refund." What is the main trade-off they are overlooking?',
    [
      'A fixed sequence cannot adapt when the next best action depends on what earlier tools returned, which is common in ambiguous support requests.',
      'Fixed sequences are always slower than model-driven loops.',
      'The Messages API does not allow tools to be called in a predetermined order.',
      'Hard-coded sequences consume more tokens than model-driven decisions.',
    ], 0,
    [
      'Correct. Model-driven decision-making lets Claude choose the next tool based on context — the value of an agent for high-ambiguity work.',
      'Speed is not the core difference; fixed pipelines can be faster.',
      'You can absolutely orchestrate tool calls in a fixed order in your own code.',
      'Token use is not the main trade-off; adaptability is.',
    ],
    'Model-driven loops adapt to what they discover; decision trees are predictable but brittle on ambiguous input.'),

  q('d1-04', '1.1', 4, 2,
    'Your codebase-explorer agent occasionally stops mid-investigation, and the final message reads "Let me look at the auth module next." Your loop exits whenever the response contains text. What should you change?',
    [
      'Base termination on stop_reason, so a response with text plus a tool_use block keeps the loop running.',
      'Add "Do not write any text until you are finished" to the system prompt.',
      'Raise max_tokens so Claude can finish its thought in one response.',
      'Detect the word "next" in responses and continue the loop when it appears.',
    ], 0,
    [
      'Correct. That response almost certainly had stop_reason "tool_use" — checking text presence was the bug.',
      'Fighting the model\'s natural narration with prompts is fragile and unnecessary.',
      'max_tokens is unrelated: the response ended because a tool was requested.',
      'Keyword-sniffing is the natural-language-parsing anti-pattern.',
    ],
    'Never use "assistant wrote text" as a completion signal.'),

  q('d1-05', '1.1', 1, 3,
    'Leadership wants a guarantee that your support agent will never loop forever. Which design best respects agentic-loop best practice?',
    [
      'Terminate on stop_reason "end_turn" as the primary mechanism, and keep a generous iteration limit only as a safety net that triggers escalation when hit.',
      'Set the iteration limit to 3 so loops always finish quickly.',
      'Ask Claude to output "DONE" when finished and stop when that token appears.',
      'Remove tools after the first iteration so Claude must answer in text.',
    ], 0,
    [
      'Correct. stop_reason stays the primary signal; a safety cap protects against runaway cost and hands off cleanly when tripped.',
      'An arbitrary low cap as the primary mechanism cuts off legitimate multi-step work.',
      'Sentinel-word parsing is another form of natural-language termination parsing.',
      'Destroys the agent\'s ability to do multi-step tasks.',
    ],
    'Caps are guardrails, not the steering wheel.'),

  // ---------------- 1.2 Coordinator / subagents ----------------
  q('d1-06', '1.2', 3, 1,
    'In a hub-and-spoke multi-agent research system, how should the web-search subagent share findings with the synthesis subagent?',
    [
      'Return findings to the coordinator, which passes them to the synthesis subagent.',
      'Write directly into the synthesis subagent\'s conversation history.',
      'Both subagents automatically share memory, so nothing extra is needed.',
      'Call the synthesis subagent directly as a tool.',
    ], 0,
    [
      'Correct. The coordinator manages all inter-subagent communication — giving observability, consistent error handling and controlled information flow.',
      'Subagents have isolated contexts; peer-to-peer injection breaks the hub-and-spoke model.',
      'Subagents do NOT share memory or inherit context automatically.',
      'Direct subagent-to-subagent calls bypass the coordinator and lose observability.',
    ],
    'Hub-and-spoke: every message between subagents goes through the coordinator.'),

  q('d1-07', '1.2', 3, 2,
    'For a simple factual query ("What year was the transistor invented?"), your coordinator still runs search → analysis → synthesis → report, taking 90 seconds. What is the best improvement?',
    [
      'Have the coordinator analyze query complexity and dynamically choose which subagents to invoke.',
      'Run all four subagents in parallel instead of sequentially.',
      'Remove the report subagent from the system entirely.',
      'Cache every query\'s final report and serve cached reports for all similar questions.',
    ], 0,
    [
      'Correct. A coordinator should select subagents based on what the query needs rather than always running the full pipeline.',
      'They depend on each other\'s output, and it still does unnecessary work.',
      'Complex queries still need the report subagent.',
      'Caching helps repeats but not novel simple queries, and risks stale answers.',
    ],
    'Good coordinators route dynamically — not every query needs every agent.'),

  q('d1-08', '1.2', 3, 2,
    'Two search subagents assigned "renewable energy trends" keep returning the same top articles, wasting budget. What is the best fix in the coordinator?',
    [
      'Partition the scope: assign distinct subtopics or source types (e.g., one on solar/wind policy, one on academic battery research).',
      'Tell both subagents to "avoid duplicates."',
      'Use a single search subagent to avoid overlap.',
      'Deduplicate results in the synthesis agent after the fact.',
    ], 0,
    [
      'Correct. Partitioning research scope across subagents is the documented way to minimize duplication.',
      'Each subagent cannot see the other\'s results, so it cannot avoid them.',
      'Loses parallelism and breadth.',
      'Removes symptoms after paying for the duplicated work.',
    ],
    'Prevent duplication upstream by giving each subagent a distinct slice of the scope.'),

  q('d1-09', '1.2', 3, 3,
    'Reports are coherent but often miss an important angle the user expected. Which coordinator pattern most directly improves coverage?',
    [
      'An iterative refinement loop: the coordinator evaluates synthesis output for gaps, re-delegates targeted searches, and re-runs synthesis until coverage is sufficient.',
      'Increase the max_tokens of the synthesis agent so it writes longer reports.',
      'Ask the report agent to add a "limitations" section.',
      'Double the number of search results per query.',
    ], 0,
    [
      'Correct. Evaluate → find gaps → targeted re-delegation → re-synthesize is the described refinement pattern.',
      'Longer output does not create missing research.',
      'Acknowledges gaps without fixing them.',
      'More results on the same queries rarely covers a missing angle.',
    ],
    'Coordinators can loop: check for gaps, send targeted follow-ups, re-synthesize.'),

  // ---------------- 1.3 Subagent invocation & context ----------------
  q('d1-10', '1.3', 3, 1,
    'Your coordinator agent never spawns subagents even though you defined several AgentDefinitions. What is the most likely configuration mistake?',
    [
      'The coordinator\'s allowedTools does not include "Task".',
      'The subagents\' system prompts are too short.',
      'The coordinator is using the wrong model.',
      'Subagents can only be spawned from Claude Code, not the Agent SDK.',
    ], 0,
    [
      'Correct. Subagents are spawned via the Task tool, so the coordinator must be allowed to use it.',
      'Prompt length does not prevent spawning.',
      'Any capable model can spawn subagents if the tool is allowed.',
      'The Agent SDK supports subagents through the Task tool.',
    ],
    'No "Task" in allowedTools → no subagents.'),

  q('d1-11', '1.3', 3, 2,
    'The synthesis subagent produces generic summaries that ignore the specific sources the search agent found earlier. What is the root cause?',
    [
      'Subagents do not inherit the coordinator\'s context; the findings were never included in the synthesis subagent\'s prompt.',
      'The synthesis subagent needs a larger context window.',
      'The search agent should have written its results to a shared memory store automatically used by all agents.',
      'Synthesis must run in the same session as search to see its results.',
    ], 0,
    [
      'Correct. Subagent context must be explicitly provided in the prompt — pass the complete prior findings.',
      'Size is not the issue; the data was never sent.',
      'There is no automatic shared memory between subagent invocations.',
      'Isolation is by design; you pass context explicitly instead.',
    ],
    'Subagents start blank. Put everything they need directly in their prompt.'),

  q('d1-12', '1.3', 3, 2,
    'When passing findings from the analysis agent to the synthesis agent, citations keep getting lost or mismatched. What should you change?',
    [
      'Pass findings in a structured format that separates content from metadata (source URL, document name, page number) for each claim.',
      'Ask the synthesis agent to "remember to cite sources."',
      'Concatenate all documents into one long string so nothing is lost.',
      'Let the synthesis agent re-search for sources on its own.',
    ], 0,
    [
      'Correct. Structured content + metadata preserves attribution across agent boundaries.',
      'A vague instruction cannot restore metadata that was never passed.',
      'Flattening makes attribution harder, not easier.',
      'Duplicates work and may cite different sources than the analysis used.',
    ],
    'Pass claims and their sources as structured data, not prose.'),

  q('d1-13', '1.3', 3, 2,
    'Your coordinator needs results from three independent search subagents. Currently it calls one, waits, calls the next, and so on. How do you parallelize?',
    [
      'Have the coordinator emit multiple Task tool calls in a single response.',
      'Spawn one subagent per turn but with shorter prompts.',
      'Use the Message Batches API for the subagents.',
      'Set tool_choice to "any" on the coordinator.',
    ], 0,
    [
      'Correct. Multiple Task tool_use blocks in one response let the subagents run in parallel.',
      'Still sequential across turns.',
      'Batches are asynchronous bulk jobs with no latency SLA and no multi-turn tool use — wrong tool here.',
      '"any" forces some tool call; it does not create parallelism.',
    ],
    'Parallel subagents = several Task calls in ONE coordinator response.'),

  q('d1-14', '1.3', 3, 3,
    'Your coordinator prompt lists 14 procedural steps for each subagent ("search X, then open the top 3 links, then …"). Subagents fail when sources don\'t match the script. What is the better approach?',
    [
      'Specify research goals and quality criteria in the coordinator\'s delegation, letting subagents adapt their methods.',
      'Add even more steps to cover the failure cases.',
      'Replace subagents with a single agent that follows the steps.',
      'Use tool_choice to force each step\'s tool in order.',
    ], 0,
    [
      'Correct. Goals + quality criteria enable adaptability; rigid procedures break on unexpected inputs.',
      'Makes the script longer and still brittle.',
      'Loses the benefits of specialization and context isolation.',
      'Forcing tools turn-by-turn removes the model\'s judgment entirely.',
    ],
    'Delegate the WHAT and the quality bar, not a click-by-click HOW.'),

  q('d1-15', '1.3', 4, 2,
    'You want each subagent type (e.g., "test-finder", "dependency-tracer") to have its own instructions and only the tools it needs. Where is that configured?',
    [
      'In an AgentDefinition for each subagent type: description, system prompt, and tool restrictions.',
      'In the coordinator\'s system prompt as a bulleted list.',
      'In CLAUDE.md under a "subagents" heading.',
      'In .mcp.json alongside the MCP servers.',
    ], 0,
    [
      'Correct. AgentDefinition is where each subagent\'s description, prompt and tools are set.',
      'A prompt list cannot enforce tool restrictions.',
      'CLAUDE.md is project context for Claude Code, not the SDK\'s subagent configuration.',
      '.mcp.json configures MCP servers, not agent types.',
    ],
    'AgentDefinition = description + system prompt + allowed tools for one subagent type.'),

  // ---------------- 1.4 Enforcement & handoff ----------------
  q('d1-16', '1.4', 1, 2,
    'Policy says identity must be verified before any account change. Your prompt states this clearly, and logs show 99.2% compliance. Why is this still a problem, and what fixes it?',
    [
      'Prompt instructions have a non-zero failure rate; a programmatic gate that blocks account-change tools until verification succeeds guarantees it.',
      'There is no problem; 99.2% is above the typical reliability threshold.',
      'The prompt needs capital letters and "IMPORTANT" to push compliance to 100%.',
      'Lower the temperature to 0 to make compliance deterministic.',
    ], 0,
    [
      'Correct. When compliance must be deterministic, enforce it in code (hooks / prerequisite gates).',
      '0.8% of account changes without verification is a real security failure.',
      'Emphasis may nudge compliance but can never guarantee it.',
      'Temperature 0 does not turn instruction-following into a guarantee.',
    ],
    'Must-never-fail rules belong in code, not prose.'),

  q('d1-17', '1.4', 1, 2,
    'The agent escalates a billing dispute to a human. Human agents complain they must re-ask the customer everything. What should the escalation include?',
    [
      'A structured handoff summary: customer ID, issue, root-cause findings, amounts, what was tried, and the recommended action.',
      'A link to the full raw conversation transcript only.',
      'Just the customer ID; the human can look up the rest.',
      'The agent\'s confidence score for the case.',
    ], 0,
    [
      'Correct. Humans often lack access to the transcript; a structured summary lets them act immediately.',
      'Humans may not have transcript access, and raw transcripts are slow to read.',
      'Forces the human to redo the investigation.',
      'Confidence scores are poorly calibrated and do not tell the human what to do.',
    ],
    'Escalation = structured handoff with facts, root cause and a recommended action.'),

  q('d1-18', '1.4', 1, 3,
    'A customer writes: "My last order arrived damaged, I was double-charged last month, and I want to update my email." What is the best agent workflow?',
    [
      'Decompose into three distinct items, investigate each (in parallel where independent) using shared customer context, then reply with one unified resolution.',
      'Handle only the first issue and ask the customer to open new tickets for the rest.',
      'Escalate immediately because multi-issue requests are too complex.',
      'Address all three in a single tool call to save time.',
    ], 0,
    [
      'Correct. Decompose multi-concern requests, investigate each, then synthesize one coherent answer.',
      'Hurts first-contact resolution and customer experience.',
      'Multiple simple issues are not a valid escalation trigger.',
      'No single tool covers three unrelated operations.',
    ],
    'Multi-concern request → split, investigate each, answer once.'),

  q('d1-19', '1.4', 1, 2,
    'Which statement best describes the difference between programmatic enforcement and prompt-based guidance for workflow ordering?',
    [
      'Programmatic enforcement (hooks, prerequisite gates) guarantees ordering; prompt guidance makes the right order likely but not certain.',
      'Prompt guidance is deterministic when written clearly; programmatic enforcement is only needed for performance.',
      'They are equivalent; prompt guidance is just easier to maintain.',
      'Programmatic enforcement only works for read-only tools.',
    ], 0,
    [
      'Correct. Code enforces; prompts persuade.',
      'Clear prompts still have a non-zero failure rate.',
      'They give different levels of guarantee.',
      'Gates are most valuable for write/financial operations.',
    ],
    'Code enforces. Prompts persuade.'),

  // ---------------- 1.5 Hooks ----------------
  q('d1-20', '1.5', 1, 2,
    'get_customer returns timestamps as Unix epochs, lookup_order returns ISO 8601 strings, and the billing tool returns numeric status codes. The agent sometimes misreads dates. What\'s the cleanest fix?',
    [
      'A PostToolUse hook that normalizes dates and status codes into one consistent format before the model sees the results.',
      'Explain all three formats in the system prompt.',
      'Ask Claude to convert formats itself before reasoning.',
      'Rewrite the three backend services to use the same format.',
    ], 0,
    [
      'Correct. PostToolUse hooks intercept tool results for deterministic transformation before the model processes them.',
      'Probabilistic and adds cognitive load to every turn.',
      'The model may still convert incorrectly; code is more reliable.',
      'Possibly ideal long-term, but expensive and often outside your control.',
    ],
    'Normalize messy tool outputs in a PostToolUse hook.'),

  q('d1-21', '1.5', 1, 2,
    'Business rule: refunds over $500 must go to a human. What is the most reliable implementation?',
    [
      'A hook that intercepts outgoing process_refund calls, blocks those over $500, and redirects to escalate_to_human.',
      'Tell the agent in the system prompt never to refund more than $500.',
      'Add few-shot examples of the agent escalating large refunds.',
      'Review all refunds weekly and claw back any over $500.',
    ], 0,
    [
      'Correct. Intercepting tool calls lets you deterministically block policy-violating actions and reroute them.',
      'Probabilistic compliance; a hard business rule needs a guarantee.',
      'Helps but cannot guarantee compliance.',
      'Detects after the money has already moved.',
    ],
    'Hooks on outgoing tool calls = hard policy limits.'),

  q('d1-22', '1.5', 4, 1,
    'Which hook type is designed to transform a tool\'s output before Claude reasons about it?',
    ['PostToolUse', 'PreToolUse', 'SessionStart', 'UserPromptSubmit'], 0,
    [
      'Correct. PostToolUse runs after the tool executes and can modify what the model receives.',
      'PreToolUse runs BEFORE the tool executes — used to block or modify calls, not results.',
      'Runs when a session starts, not around tool calls.',
      'Runs when the user submits a prompt.',
    ],
    'Pre = before the call (block/modify the call). Post = after (transform the result).'),

  // ---------------- 1.6 Decomposition ----------------
  q('d1-23', '1.6', 5, 2,
    'You need a code review that checks every PR for the same four aspects: security, performance, style, and test coverage. Which decomposition fits best?',
    [
      'Prompt chaining: a fixed sequence of focused steps, since the aspects are predictable.',
      'Dynamic adaptive decomposition that invents subtasks based on findings.',
      'One giant prompt that covers all four aspects at once.',
      'A random subset of aspects per PR to save tokens.',
    ], 0,
    [
      'Correct. Predictable multi-aspect reviews suit fixed sequential pipelines.',
      'Dynamic decomposition suits open-ended investigation, not a known checklist.',
      'Risks attention dilution and uneven coverage.',
      'Inconsistent and unreliable.',
    ],
    'Predictable steps → prompt chaining. Open-ended investigation → dynamic decomposition.'),

  q('d1-24', '1.6', 4, 3,
    'Task: "Add comprehensive tests to this 200k-line legacy codebase." What is the best decomposition strategy?',
    [
      'First map the structure, identify high-impact areas, then build a prioritized plan that adapts as dependencies are discovered.',
      'Generate tests for every file alphabetically.',
      'Write one big prompt asking for all tests at once.',
      'Pick 10 random files and test them thoroughly.',
    ], 0,
    [
      'Correct. Open-ended tasks benefit from adaptive investigation plans that evolve with discoveries.',
      'Ignores impact and dependencies; wastes effort on low-value areas.',
      'Impossible at this scale and loses focus.',
      'Random sampling ignores risk and impact.',
    ],
    'Open-ended work: map → prioritize → plan → adapt.'),

  q('d1-25', '1.6', 5, 2,
    'Your reviewer analyzes each changed file in isolation and misses a bug where file A changes a function signature that file B still calls the old way. What should you add?',
    [
      'A separate cross-file integration pass after the per-file passes.',
      'Merge all files into one prompt and drop the per-file passes.',
      'Increase the per-file prompt length.',
      'Ask developers to describe cross-file changes in the PR body.',
    ], 0,
    [
      'Correct. Per-file passes catch local issues; an integration pass catches cross-file data flow problems.',
      'Reintroduces attention dilution.',
      'Per-file passes structurally cannot see other files.',
      'Relies on humans to catch what the system should.',
    ],
    'Local passes + an integration pass.'),

  // ---------------- 1.7 Sessions ----------------
  q('d1-26', '1.7', 2, 1,
    'Yesterday you ran a long Claude Code investigation named "payments-audit". How do you continue that exact conversation today?',
    [
      'claude --resume payments-audit',
      'claude --continue-all',
      'Start a new session and paste yesterday\'s output.',
      'claude -p payments-audit',
    ], 0,
    [
      'Correct. --resume <session-name> continues a specific named prior session.',
      'Not a real flag.',
      'Possible, but loses the structured context resume provides when the prior context is still valid.',
      '-p runs a one-shot non-interactive prompt; it does not resume sessions.',
    ],
    'Named session → --resume <name>.'),

  q('d1-27', '1.7', 4, 2,
    'After a shared codebase analysis, you want to compare two refactoring approaches without them contaminating each other. What should you use?',
    [
      'fork_session to create independent branches from the shared analysis baseline.',
      'Run both approaches sequentially in the same session.',
      'Resume the same session twice in two terminals.',
      'Start two brand-new sessions from scratch.',
    ], 0,
    [
      'Correct. Forking gives each approach the shared baseline but independent futures.',
      'The second approach is biased by the first.',
      'Both terminals would write into the same session history.',
      'Throws away the shared analysis and costs time to redo.',
    ],
    'Same starting point, divergent experiments → fork_session.'),

  q('d1-28', '1.7', 2, 3,
    'You resume a week-old session, but since then teammates refactored half the files it analyzed. The agent keeps referencing functions that no longer exist. What is the better approach?',
    [
      'Start a fresh session and inject a structured summary of the still-valid findings, since the old tool results are stale.',
      'Keep resuming and correct the agent each time it is wrong.',
      'Resume and run /compact to remove the stale results.',
      'Resume with a higher-tier model.',
    ], 0,
    [
      'Correct. When prior tool results are stale, a fresh session with an injected summary is more reliable than resuming.',
      'Wastes time and the stale context keeps leaking in.',
      'Compaction summarizes stale content; it does not make it accurate.',
      'Model quality does not fix outdated context.',
    ],
    'Mostly-valid context → resume. Stale context → fresh session + structured summary.'),

  q('d1-29', '1.7', 2, 2,
    'You resume yesterday\'s session after editing two files the agent had analyzed. What is the most efficient next step?',
    [
      'Tell the resumed session exactly which files changed so it re-analyzes just those.',
      'Ask it to re-explore the entire codebase from scratch.',
      'Say nothing — it will notice the changes automatically.',
      'Delete the session and start over.',
    ], 0,
    [
      'Correct. Targeted re-analysis is cheaper and keeps the still-valid context.',
      'Wasteful when most prior context is still valid.',
      'The agent will reason from its old tool results unless told.',
      'Throws away valid context unnecessarily.',
    ],
    'Resumed sessions don\'t know what changed — tell them specifically.'),

  q('d1-30', '1.1', 1, 1,
    'In a single agentic-loop iteration, what does your code do right after Claude responds with stop_reason "tool_use"?',
    [
      'Execute the requested tool(s) and send the results back as tool_result blocks in the next request.',
      'Show the response to the user and wait for their reply.',
      'End the loop and return the response text.',
      'Ask Claude to confirm it really wants to use the tool.',
    ], 0,
    [
      'Correct. Run the tools, append results, call the API again.',
      'The model is waiting for tool results, not user input.',
      '"tool_use" means the model is not finished.',
      'An unnecessary extra round-trip.',
    ],
    'tool_use → execute → append tool_result → call again.'),

  q('d1-31', '1.2', 3, 3,
    'Which is a risk specifically caused by an overly narrow task decomposition in the coordinator?',
    [
      'Incomplete coverage of a broad topic even when every subagent performs perfectly.',
      'Subagents exceeding their context windows.',
      'Duplicate tool calls within a single subagent.',
      'Higher latency from parallel execution.',
    ], 0,
    [
      'Correct. The subagents do their assigned work — the gaps come from what was (not) assigned.',
      'Context overflows are not caused by narrow decomposition.',
      'Not related to decomposition breadth.',
      'Parallel execution usually lowers latency.',
    ],
    'Coverage is decided at decomposition time.'),

  q('d1-32', '1.5', 1, 3,
    'A colleague argues: "We don\'t need a hook to block refunds over $500 — we added it to the system prompt and testing showed 100% compliance across 200 conversations." What is the best response?',
    [
      'Testing cannot prove a probabilistic system never fails; for a guaranteed business rule, a hook gives a deterministic guarantee.',
      'Agree — 200 conversations is statistically sufficient.',
      'Suggest running 2,000 tests instead of 200.',
      'Suggest moving the rule to few-shot examples instead.',
    ], 0,
    [
      'Correct. Prompt compliance is probabilistic; hooks are deterministic. Required guarantees need deterministic enforcement.',
      'Rare failures still happen at production scale.',
      'More tests narrow the estimate but still cannot guarantee zero failures.',
      'Still probabilistic.',
    ],
    'Passing tests ≠ guarantee. Use hooks for rules that must never break.'),
];
