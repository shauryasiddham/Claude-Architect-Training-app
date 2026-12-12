// The 12 sample questions published in Anthropic's CCA-F exam guide (v0.2), with the
// guide's explanations split per option. Marked source: 'official'.
import { q } from './q';

export const OFFICIAL = [
  q('off-01', '1.4', 1, 2,
    'Production data shows that in 12% of cases, your agent skips get_customer entirely and calls lookup_order using only the customer\'s stated name, occasionally leading to misidentified accounts and incorrect refunds. What change would most effectively address this reliability issue?',
    [
      'Add a programmatic prerequisite that blocks lookup_order and process_refund calls until get_customer has returned a verified customer ID.',
      'Enhance the system prompt to state that customer verification via get_customer is mandatory before any order operations.',
      'Add few-shot examples showing the agent always calling get_customer first, even when customers volunteer order details.',
      'Implement a routing classifier that analyzes each request and enables only the subset of tools appropriate for that request type.',
    ], 0,
    [
      'Correct. When a tool sequence is required for critical business logic, programmatic enforcement gives a deterministic guarantee that prompts cannot.',
      'A stronger prompt is still probabilistic compliance — it will keep failing some percentage of the time, which is unacceptable when money moves.',
      'Few-shot examples also rely on probabilistic compliance. They help, but cannot guarantee ordering when errors have financial consequences.',
      'This changes which tools are available, not the order they are called in. The actual problem is ordering.',
    ],
    'When a rule must ALWAYS hold (identity before refunds), enforce it in code — hooks or prerequisite gates — not in the prompt.', 'official'),

  q('off-02', '2.1', 1, 1,
    'Production logs show the agent frequently calls get_customer when users ask about orders (e.g., "check my order #12345"), instead of calling lookup_order. Both tools have minimal descriptions ("Retrieves customer information" / "Retrieves order details") and accept similar identifier formats. What\'s the most effective first step to improve tool selection reliability?',
    [
      'Add few-shot examples to the system prompt demonstrating correct tool selection patterns, with 5-8 examples showing order-related queries routing to lookup_order.',
      'Expand each tool\'s description to include input formats it handles, example queries, edge cases, and boundaries explaining when to use it versus similar tools.',
      'Implement a routing layer that parses user input before each turn and pre-selects the appropriate tool based on detected keywords and identifier patterns.',
      'Consolidate both tools into a single lookup_entity tool that accepts any identifier and internally determines which backend to query.',
    ], 1,
    [
      'Adds token overhead without fixing the root cause — the descriptions themselves are too thin to differentiate the tools.',
      'Correct. Tool descriptions are the primary mechanism Claude uses to choose tools. Fixing them is the low-effort, high-leverage root-cause fix.',
      'Over-engineered: it bypasses the model\'s language understanding and adds a brittle keyword system to maintain.',
      'A valid architecture choice in some systems, but far more effort than a "first step" warrants when the immediate issue is inadequate descriptions.',
    ],
    'Bad tool selection? Fix the tool descriptions first: inputs, example queries, edge cases, and when to use it vs. similar tools.', 'official'),

  q('off-03', '5.2', 1, 2,
    'Your agent achieves 55% first-contact resolution, well below the 80% target. Logs show it escalates straightforward cases (standard damage replacements with photo evidence) while attempting to autonomously handle complex situations requiring policy exceptions. What\'s the most effective way to improve escalation calibration?',
    [
      'Add explicit escalation criteria to your system prompt with few-shot examples demonstrating when to escalate versus resolve autonomously.',
      'Have the agent self-report a confidence score (1-10) before each response and automatically route requests to humans when confidence falls below a threshold.',
      'Deploy a separate classifier model trained on historical tickets to predict which requests need escalation before the main agent begins processing.',
      'Implement sentiment analysis to detect customer frustration levels and automatically escalate when negative sentiment exceeds a threshold.',
    ], 0,
    [
      'Correct. The root cause is unclear decision boundaries. Explicit criteria plus examples is the proportionate first fix before adding infrastructure.',
      'LLM self-reported confidence is poorly calibrated — the agent is already confidently wrong on the hard cases.',
      'Over-engineered: needs labeled data and ML infrastructure when prompt optimization has not even been tried.',
      'Solves a different problem. Sentiment does not correlate with case complexity, which is the actual issue.',
    ],
    'Mis-calibrated escalation → write explicit escalation criteria with few-shot examples. Self-confidence and sentiment are unreliable proxies.', 'official'),

  q('off-04', '3.2', 2, 1,
    'You want to create a custom /review slash command that runs your team\'s standard code review checklist. This command should be available to every developer when they clone or pull the repository. Where should you create this command file?',
    [
      'In the .claude/commands/ directory in the project repository',
      'In ~/.claude/commands/ in each developer\'s home directory',
      'In the CLAUDE.md file at the project root',
      'In a .claude/config.json file with a commands array',
    ], 0,
    [
      'Correct. Project-scoped commands live in .claude/commands/ inside the repo, are version-controlled, and appear for everyone who clones or pulls.',
      'That is the personal (user-scoped) location — it is not shared via version control.',
      'CLAUDE.md holds instructions and context, not command definitions.',
      'This configuration mechanism does not exist in Claude Code.',
    ],
    'Team-shared commands → .claude/commands/ in the repo. Personal commands → ~/.claude/commands/.', 'official'),

  q('off-05', '3.4', 2, 1,
    'You\'ve been assigned to restructure the team\'s monolithic application into microservices. This will involve changes across dozens of files and requires decisions about service boundaries and module dependencies. Which approach should you take?',
    [
      'Enter plan mode to explore the codebase, understand dependencies, and design an implementation approach before making changes.',
      'Start with direct execution and make changes incrementally, letting the implementation reveal the natural service boundaries.',
      'Use direct execution with comprehensive upfront instructions detailing exactly how each service should be structured.',
      'Begin in direct execution mode and only switch to plan mode if you encounter unexpected complexity during implementation.',
    ], 0,
    [
      'Correct. Plan mode is built for large-scale changes, multiple valid approaches and architectural decisions — exactly this task.',
      'Risks costly rework when dependencies are discovered late.',
      'Assumes you already know the right structure without having explored the code.',
      'The complexity is already stated in the requirements; it is not something that might emerge later.',
    ],
    'Architectural, multi-file, multiple-valid-approaches work → plan mode first.', 'official'),

  q('off-06', '3.3', 2, 2,
    'Your codebase has distinct areas with different coding conventions: React components use functional style with hooks, API handlers use async/await with specific error handling, and database models follow a repository pattern. Test files are spread throughout the codebase alongside the code they test (e.g., Button.test.tsx next to Button.tsx), and you want all tests to follow the same conventions regardless of location. What\'s the most maintainable way to ensure Claude automatically applies the correct conventions when generating code?',
    [
      'Create rule files in .claude/rules/ with YAML frontmatter specifying glob patterns to conditionally apply conventions based on file paths',
      'Consolidate all conventions in the root CLAUDE.md file under headers for each area, relying on Claude to infer which section applies',
      'Create skills in .claude/skills/ for each code type that include the relevant conventions in their SKILL.md files',
      'Place a separate CLAUDE.md file in each subdirectory containing that area\'s specific conventions',
    ], 0,
    [
      'Correct. Path-scoped rules with globs (e.g. **/*.test.tsx) apply automatically by file path regardless of directory — essential for scattered test files.',
      'Relies on inference rather than explicit matching, so it is unreliable.',
      'Skills are invoked on demand; they do not give deterministic, automatic application based on file paths.',
      'CLAUDE.md files are directory-bound, so they cannot easily cover files spread across many directories.',
    ],
    'Conventions that follow a file TYPE across many folders → .claude/rules/ with paths: globs.', 'official'),

  q('off-07', '1.2', 3, 2,
    'After running the system on the topic "impact of AI on creative industries," you observe that each subagent completes successfully: the web search agent finds relevant articles, the document analysis agent summarizes papers correctly, and the synthesis agent produces coherent output. However, the final reports cover only visual arts, completely missing music, writing, and film production. The coordinator\'s logs show it decomposed the topic into: "AI in digital art creation," "AI in graphic design," and "AI in photography." What is the most likely root cause?',
    [
      'The synthesis agent lacks instructions for identifying coverage gaps in the findings it receives from other agents.',
      'The coordinator agent\'s task decomposition is too narrow, resulting in subagent assignments that don\'t cover all relevant domains of the topic.',
      'The web search agent\'s queries are not comprehensive enough and need to be expanded to cover more creative industry sectors.',
      'The document analysis agent is filtering out sources related to non-visual creative industries due to overly restrictive relevance criteria.',
    ], 1,
    [
      'Blames a downstream agent that is working correctly within the scope it was given.',
      'Correct. The logs show the coordinator only created visual-arts subtasks. Subagents did exactly what they were assigned.',
      'The search agent searched what it was told to search; the assignment itself was too narrow.',
      'No evidence of filtering — the non-visual topics were never assigned in the first place.',
    ],
    'Read the coordinator\'s decomposition first: narrow decomposition = narrow coverage, no matter how good the subagents are.', 'official'),

  q('off-08', '5.3', 3, 2,
    'The web search subagent times out while researching a complex topic. You need to design how this failure information flows back to the coordinator agent. Which error propagation approach best enables intelligent recovery?',
    [
      'Return structured error context to the coordinator including the failure type, the attempted query, any partial results, and potential alternative approaches.',
      'Implement automatic retry logic with exponential backoff within the subagent, returning a generic "search unavailable" status only after all retries are exhausted.',
      'Catch the timeout within the subagent and return an empty result set marked as successful.',
      'Propagate the timeout exception directly to a top-level handler that terminates the entire research workflow.',
    ], 0,
    [
      'Correct. Structured context lets the coordinator decide: retry with a modified query, try another approach, or proceed with partial results.',
      'The generic status hides exactly the context the coordinator needs to decide what to do next.',
      'Silently suppresses the failure as success — no recovery is possible and the report becomes incomplete without anyone knowing.',
      'Kills the whole workflow when recovery strategies could have succeeded.',
    ],
    'Errors travel up as structured context: type, what was tried, partial results, alternatives. Never silent success, never total abort.', 'official'),

  q('off-09', '2.3', 3, 3,
    'The synthesis agent frequently needs to verify specific claims while combining findings. Currently it returns control to the coordinator, which invokes the web search agent, then re-invokes synthesis — adding 2-3 round trips and +40% latency. 85% of these verifications are simple fact-checks (dates, names, statistics); 15% need deeper investigation. What\'s the most effective approach to reduce overhead while maintaining reliability?',
    [
      'Give the synthesis agent a scoped verify_fact tool for simple lookups, while complex verifications continue delegating to the web search agent through the coordinator.',
      'Have the synthesis agent accumulate all verification needs and return them as a batch to the coordinator at the end of its pass, which then sends them all to the web search agent at once.',
      'Give the synthesis agent access to all web search tools so it can handle any verification need directly without round-trips through the coordinator.',
      'Have the web search agent proactively cache extra context around each source during initial research, anticipating what the synthesis agent might need to verify.',
    ], 0,
    [
      'Correct. Least privilege: a narrow tool for the common 85% case, while the existing coordination pattern still handles complex cases.',
      'Creates blocking dependencies — later synthesis steps may depend on facts verified earlier.',
      'Over-provisions the synthesis agent and breaks separation of concerns; too many tools also degrades tool selection.',
      'Speculative caching cannot reliably predict what synthesis will need to verify.',
    ],
    'Give a specialist a small, scoped cross-role tool for its frequent need; route the rare complex cases through the coordinator.', 'official'),

  q('off-10', '3.6', 5, 1,
    'Your pipeline script runs claude "Analyze this pull request for security issues" but the job hangs indefinitely. Logs indicate Claude Code is waiting for interactive input. What\'s the correct approach to run Claude Code in an automated pipeline?',
    [
      'Add the -p flag: claude -p "Analyze this pull request for security issues"',
      'Set the environment variable CLAUDE_HEADLESS=true before running the command',
      'Redirect stdin from /dev/null: claude "Analyze this pull request for security issues" < /dev/null',
      'Add the --batch flag: claude --batch "Analyze this pull request for security issues"',
    ], 0,
    [
      'Correct. -p / --print is the documented non-interactive mode: run the prompt, print to stdout, exit.',
      'This environment variable does not exist.',
      'A Unix workaround that does not properly address how Claude Code runs non-interactively.',
      'There is no --batch flag in Claude Code.',
    ],
    'CI = claude -p "…". Add --output-format json (and --json-schema) when a machine needs to parse the result.', 'official'),

  q('off-11', '4.5', 5, 2,
    'Real-time Claude calls power two workflows: (1) a blocking pre-merge check that must complete before developers can merge, and (2) a technical-debt report generated overnight for review next morning. Your manager proposes switching both to the Message Batches API for its 50% cost savings. How should you evaluate this?',
    [
      'Use batch processing for the technical debt reports only; keep real-time calls for pre-merge checks.',
      'Switch both workflows to batch processing with status polling to check for completion.',
      'Keep real-time calls for both workflows to avoid batch result ordering issues.',
      'Switch both to batch processing with a timeout fallback to real-time if batches take too long.',
    ], 0,
    [
      'Correct. Batches can take up to 24 hours with no latency SLA — fine overnight, unacceptable for a blocking merge gate.',
      'Relying on batches "often finishing quickly" is not acceptable for a blocking workflow.',
      'A misconception: batch results are correlated with custom_id, so ordering is not a problem.',
      'Adds complexity when the simple answer is to match each API to its latency needs.',
    ],
    'Batches API: 50% cheaper, up to 24h, no SLA → only for latency-tolerant, non-blocking work.', 'official'),

  q('off-12', '4.6', 5, 2,
    'A pull request modifies 14 files across the stock tracking module. Your single-pass review analyzing all files together produces inconsistent results: detailed feedback for some files but superficial for others, obvious bugs missed, and contradictory feedback — flagging a pattern in one file while approving identical code elsewhere in the same PR. How should you restructure the review?',
    [
      'Split into focused passes: analyze each file individually for local issues, then run a separate integration-focused pass examining cross-file data flow.',
      'Require developers to split large PRs into smaller submissions of 3-4 files before the automated review runs.',
      'Switch to a higher-tier model with a larger context window to give all 14 files adequate attention in one pass.',
      'Run three independent review passes on the full PR and only flag issues that appear in at least two of the three runs.',
    ], 0,
    [
      'Correct. Fixes the root cause — attention dilution — with consistent per-file depth plus a dedicated cross-file pass.',
      'Shifts the burden to developers without improving the system.',
      'A larger context window does not fix attention quality across many files.',
      'Consensus voting suppresses real bugs that are only caught intermittently.',
    ],
    'Big multi-file review → per-file local passes + one cross-file integration pass.', 'official'),
];
