// Domain 2 — Tool Design & MCP Integration (18%). Original Keystone questions.
import { q } from './q';

export const D2 = [
  // ---------------- 2.1 Tool descriptions ----------------
  q('d2-01', '2.1', 3, 2,
    'Your research system has two tools: analyze_content ("Analyzes content") and analyze_document ("Analyzes a document"). Claude picks the wrong one about 30% of the time. What is the best fix?',
    [
      'Rename and re-describe them to remove overlap, e.g. rename analyze_content to extract_web_results with a web-specific description.',
      'Add "choose carefully" to the system prompt.',
      'Merge them into one analyze tool with a mode parameter that defaults to document.',
      'Randomize tool order in the request so neither is favored.',
    ], 0,
    [
      'Correct. Near-identical names and descriptions cause misrouting; clear, distinct naming and descriptions fix the root cause.',
      'A vague instruction gives the model no new information to tell the tools apart.',
      'Moves the ambiguity into a parameter that still has to be chosen correctly.',
      'Order is not the cause; the descriptions are.',
    ],
    'Overlapping tools → rename + rewrite descriptions so each purpose is unmistakable.'),

  q('d2-02', '2.1', 4, 1,
    'What is the PRIMARY mechanism Claude uses to decide which tool to call?',
    [
      'The tool\'s name and description (plus its input schema).',
      'The order in which tools are listed in the request.',
      'The tool with the fewest required parameters.',
      'The most recently used tool in the conversation.',
    ], 0,
    [
      'Correct. Descriptions are the main signal for selection — minimal descriptions mean unreliable selection.',
      'Order is not a meaningful selection mechanism.',
      'Parameter count is not how the model chooses.',
      'Recency can bias but is not the mechanism you design for.',
    ],
    'Descriptions drive selection.'),

  q('d2-03', '2.1', 3, 2,
    'A generic analyze_document tool is used for extracting numbers, summarizing, and fact-checking claims, and its outputs are inconsistent. What is the recommended redesign?',
    [
      'Split it into purpose-specific tools with clear input/output contracts: extract_data_points, summarize_content, verify_claim_against_source.',
      'Add a 2,000-word description covering every use case.',
      'Keep one tool but require a free-text "purpose" argument.',
      'Remove the tool and let Claude analyze documents in plain text.',
    ], 0,
    [
      'Correct. Splitting generic tools into focused ones with defined contracts improves both selection and output consistency.',
      'An overloaded description cannot fix a tool that does too many things.',
      'A free-text purpose is still ambiguous and unvalidated.',
      'Loses the structure that makes outputs reliable.',
    ],
    'A tool that does three jobs should usually be three tools.'),

  q('d2-04', '2.1', 1, 3,
    'You improved all tool descriptions, but whenever a customer mentions "account," Claude calls get_customer even for order questions. The system prompt says: "Always look up the customer account first when they mention their account." What is happening?',
    [
      'The keyword-sensitive instruction in the system prompt creates an unintended tool association that overrides the good descriptions.',
      'The tool descriptions are still too short.',
      'Claude caches tool choices across conversations.',
      'tool_choice is forcing get_customer.',
    ], 0,
    [
      'Correct. Review system prompts for keyword-triggered instructions that compete with tool descriptions.',
      'Descriptions were already improved; the conflict is in the system prompt.',
      'There is no cross-conversation tool caching.',
      'Nothing indicates forced tool choice; this is keyword-triggered behavior.',
    ],
    'System-prompt wording can hijack tool selection — audit it for keyword triggers.'),

  q('d2-05', '2.1', 4, 2,
    'Which description is most likely to produce reliable tool selection for a code-search tool?',
    [
      '"Searches file CONTENTS across the repo for a regex. Input: pattern (regex), optional path glob. Use for finding callers, error strings, imports. Not for finding files by name — use find_files. Returns file:line matches, max 200."',
      '"Search tool."',
      '"A powerful and flexible tool that can search anything you need."',
      '"Use this tool whenever you need information."',
    ], 0,
    [
      'Correct. It covers purpose, input format, example uses, boundaries vs. a similar tool, and output shape.',
      'Too minimal to differentiate from other tools.',
      'Marketing language with no boundaries or formats.',
      'Overly broad — invites misuse everywhere.',
    ],
    'Great descriptions: purpose, inputs, examples, edge cases, when NOT to use it, output shape.'),

  // ---------------- 2.2 Structured errors ----------------
  q('d2-06', '2.2', 1, 1,
    'In MCP, how does a tool signal to the agent that a call failed?',
    [
      'By returning a result with the isError flag set, along with error content describing the failure.',
      'By throwing an exception that crashes the MCP server.',
      'By returning an empty string.',
      'By returning HTTP 500 to the client.',
    ], 0,
    [
      'Correct. isError tells the agent the call failed so it can decide how to recover.',
      'Crashing the server takes down all of its tools.',
      'Ambiguous — looks like a valid empty result.',
      'MCP tool errors are communicated in the tool result, not as raw HTTP codes to the model.',
    ],
    'MCP tool failure → isError: true + a useful error message.'),

  q('d2-07', '2.2', 1, 2,
    'process_refund fails and every failure returns "Operation failed." The agent retries policy violations repeatedly and gives up on brief timeouts. What should the tool return instead?',
    [
      'Structured metadata: errorCategory (transient / validation / business / permission), isRetryable, and a human-readable description.',
      'A longer "Operation failed, please try again later" message.',
      'A numeric error code only, to keep responses short.',
      'Nothing — just retry automatically inside the tool forever.',
    ], 0,
    [
      'Correct. Categories and retryability let the agent retry timeouts but explain policy violations to the customer.',
      'Still uniform; and it wrongly encourages retrying non-retryable errors.',
      'A bare code gives the model little to reason with.',
      'Infinite retries hang on permanent errors.',
    ],
    'Uniform errors block good recovery. Categorize them and say if they\'re retryable.'),

  q('d2-08', '2.2', 1, 2,
    'A refund request violates the 30-day return policy. What should the tool\'s error response include so the agent communicates well?',
    [
      'A business-error category, retryable: false, and a customer-friendly explanation of the policy.',
      'A transient-error category so the agent tries again later.',
      'A permission error so the agent escalates.',
      'A generic failure so the agent apologizes without details.',
    ], 0,
    [
      'Correct. Marking it non-retryable prevents wasted retries; the explanation lets the agent tell the customer why.',
      'Mislabeling causes pointless retries.',
      'It\'s a policy rule, not an access problem.',
      'Leaves the customer confused.',
    ],
    'Business-rule violations: non-retryable + explanation the agent can relay.'),

  q('d2-09', '2.2', 3, 2,
    'search_orders returns [] in two situations: when the database timed out and when the customer truly has no orders. Why is this a problem?',
    [
      'The agent cannot distinguish an access failure (needs a retry decision) from a valid empty result (a successful query with no matches).',
      'Empty arrays use too many tokens.',
      'The agent will always escalate empty results.',
      'There is no problem as long as the agent retries every empty result.',
    ], 0,
    [
      'Correct. Failures and true empties need different responses; conflating them causes wrong conclusions.',
      'Token count is trivial here.',
      'No such fixed behavior.',
      'Retrying true empties wastes calls; not retrying failures loses data.',
    ],
    'Never disguise a failure as an empty result.'),

  q('d2-10', '2.2', 3, 3,
    'A document-analysis subagent hits a transient timeout on one of five sources. What should it do?',
    [
      'Retry locally; if it still can\'t recover, return the partial results plus a structured description of what failed and what was attempted to the coordinator.',
      'Immediately propagate the error to the coordinator without retrying.',
      'Drop the failed source silently and report success.',
      'Abort the whole analysis and return nothing.',
    ], 0,
    [
      'Correct. Handle transient failures locally; escalate only what you can\'t fix, with partial results and context.',
      'Pushes easily-fixable errors upward and adds coordinator load.',
      'Silent suppression hides gaps from the final report.',
      'Throws away four good analyses.',
    ],
    'Recover locally, escalate the rest with context and partial results.'),

  // ---------------- 2.3 Tool distribution & tool_choice ----------------
  q('d2-11', '2.3', 3, 2,
    'Your single research agent has 18 tools and often picks the wrong one. What principle applies?',
    [
      'Too many tools degrades selection reliability; split responsibilities so each agent has roughly 4–5 relevant tools.',
      'More tools always increases capability, so add better descriptions only.',
      'Order the tools alphabetically to make selection easier.',
      'Use a larger model, which can handle unlimited tools.',
    ], 0,
    [
      'Correct. Larger tool sets increase decision complexity; scoped tool access improves reliability.',
      'Descriptions help but do not remove the complexity of 18 choices.',
      'Ordering doesn\'t address decision complexity.',
      'Bigger models still benefit from focused tool sets.',
    ],
    'Fewer, role-relevant tools per agent → better selection.'),

  q('d2-12', '2.3', 3, 2,
    'The synthesis agent was given web-search tools "just in case" and now performs its own low-quality searches instead of synthesizing. What should you do?',
    [
      'Restrict its tools to those relevant to synthesis, preventing cross-specialization misuse.',
      'Tell it in the prompt to search less.',
      'Give the search agent synthesis tools too, for symmetry.',
      'Lower the synthesis agent\'s max_tokens.',
    ], 0,
    [
      'Correct. Agents tend to misuse tools outside their specialization; scope tools to the role.',
      'Probabilistic and leaves the temptation in place.',
      'Spreads the same problem.',
      'Unrelated to tool misuse.',
    ],
    'Give each agent only the tools its role needs.'),

  q('d2-13', '2.3', 6, 1,
    'Which tool_choice setting guarantees Claude calls SOME tool rather than replying with plain text, while letting it pick which?',
    ['{"type": "any"}', '{"type": "auto"}', '{"type": "tool", "name": "extract_invoice"}', '{"type": "none"}'], 0,
    [
      'Correct. "any" requires a tool call but lets the model choose.',
      '"auto" lets the model decide whether to call a tool at all — it may return text.',
      'Forces one specific tool, not "any tool."',
      '"none" prevents tool use.',
    ],
    'auto = may call. any = must call one. {type: tool, name} = must call THAT one.'),

  q('d2-14', '2.3', 6, 2,
    'Your pipeline must always run extract_metadata before any enrichment tools. How do you guarantee this on the first turn?',
    [
      'Force it with tool_choice: {"type": "tool", "name": "extract_metadata"}, then handle enrichment in follow-up turns.',
      'Set tool_choice to "any" and list extract_metadata first.',
      'Mention in the prompt that extract_metadata comes first.',
      'Remove enrichment tools entirely.',
    ], 0,
    [
      'Correct. Forced tool selection guarantees a specific tool runs first.',
      '"any" lets the model pick any tool; list order is not a guarantee.',
      'Prompt guidance is probabilistic.',
      'You still need enrichment afterward.',
    ],
    'Need a specific tool first? Force it by name.'),

  q('d2-15', '2.3', 3, 3,
    'Your research agent should only load documents from approved sources, but it has a generic fetch_url tool and sometimes fetches random pages. Best fix?',
    [
      'Replace fetch_url with a constrained load_document tool that validates document URLs.',
      'Add a list of approved domains to the system prompt.',
      'Log every URL fetched and review weekly.',
      'Give the agent a second tool, fetch_url_safe, alongside fetch_url.',
    ], 0,
    [
      'Correct. Constrained tools enforce the rule in code rather than hoping the model follows it.',
      'Probabilistic compliance.',
      'Detects violations after the fact.',
      'The unrestricted tool is still available.',
    ],
    'Swap generic tools for constrained ones when you need guarantees.'),

  // ---------------- 2.4 MCP servers ----------------
  q('d2-16', '2.4', 4, 1,
    'Your team wants a GitHub MCP server available to everyone working in the repo, without committing anyone\'s token. Where and how should you configure it?',
    [
      'In the project\'s .mcp.json, using environment variable expansion like ${GITHUB_TOKEN} for the token.',
      'In each developer\'s ~/.claude.json with the token pasted in.',
      'In .mcp.json with the token value committed, since the repo is private.',
      'In CLAUDE.md with instructions to connect to GitHub.',
    ], 0,
    [
      'Correct. Project scope shares the server via version control; ${VAR} expansion keeps secrets out of git.',
      'User scope isn\'t shared with the team.',
      'Never commit secrets, even to private repos.',
      'CLAUDE.md doesn\'t configure MCP servers.',
    ],
    'Team MCP → .mcp.json + ${ENV_VAR} for secrets. Personal MCP → ~/.claude.json.'),

  q('d2-17', '2.4', 4, 1,
    'You want to try an experimental MCP server without affecting teammates. Where do you configure it?',
    ['User-level ~/.claude.json', 'Project-level .mcp.json', '.claude/commands/', 'The repository README'], 0,
    [
      'Correct. User scope is for personal or experimental servers.',
      'Would ship it to the whole team via version control.',
      'That folder holds slash commands.',
      'Not a configuration mechanism.',
    ],
    'Experimental/personal → user scope.'),

  q('d2-18', '2.4', 4, 2,
    'You configured three MCP servers (GitHub, Jira, internal docs). How are their tools made available to the agent?',
    [
      'All tools from all configured servers are discovered at connection time and available simultaneously.',
      'Only one server is active at a time; the agent switches between them.',
      'The agent must call a load_server tool first.',
      'Tools are discovered lazily the first time the agent mentions the server name.',
    ], 0,
    [
      'Correct. Tools from every connected server are available together.',
      'Multiple servers work at the same time.',
      'No such mechanism is required.',
      'Discovery happens at connection time, not by name mention.',
    ],
    'All configured MCP servers → all tools available at once.'),

  q('d2-19', '2.4', 4, 2,
    'Your agent keeps calling list_issues and get_issue dozens of times just to find out which issues exist before doing real work. What MCP feature reduces this?',
    [
      'Expose an issue-summary catalog as an MCP resource so the agent can see what data exists without exploratory tool calls.',
      'Add a sleep between tool calls.',
      'Merge list_issues and get_issue into one tool.',
      'Increase the agent\'s context window.',
    ], 0,
    [
      'Correct. Resources expose content catalogs (summaries, doc hierarchies, schemas) and reduce exploratory calls.',
      'Slows the agent without reducing calls.',
      'Doesn\'t give the agent an overview up front.',
      'More room doesn\'t reduce the number of calls.',
    ],
    'MCP tools = actions. MCP resources = content/catalogs to read.'),

  q('d2-20', '2.4', 4, 2,
    'You installed a powerful MCP code-search tool, but the agent keeps using built-in Grep instead. What is the best fix?',
    [
      'Enhance the MCP tool\'s description to explain its capabilities and outputs in detail (e.g., semantic matches, cross-repo results) so the agent knows when it\'s better.',
      'Remove Grep from the agent\'s tools permanently.',
      'Rename the MCP tool to "grep".',
      'Tell users to request the MCP tool by name.',
    ], 0,
    [
      'Correct. Agents prefer familiar built-ins unless MCP descriptions make the advantage clear.',
      'Heavy-handed; Grep is still useful for simple content searches.',
      'Name collisions create confusion.',
      'Pushes the burden to users.',
    ],
    'If an MCP tool is ignored, its description isn\'t selling it.'),

  q('d2-21', '2.4', 4, 2,
    'Your team needs Jira integration in Claude Code. What does the exam guide recommend?',
    [
      'Use an existing community MCP server for standard integrations like Jira; reserve custom servers for team-specific workflows.',
      'Always build a custom MCP server so you control everything.',
      'Use Bash with curl commands instead of MCP.',
      'Paste Jira exports into CLAUDE.md daily.',
    ], 0,
    [
      'Correct. Don\'t reinvent standard integrations.',
      'Wastes effort on solved problems.',
      'Fragile and loses structured tool interfaces.',
      'Stale, bloated context.',
    ],
    'Standard integrations → existing MCP servers. Unique workflows → custom.'),

  // ---------------- 2.5 Built-in tools ----------------
  q('d2-22', '2.5', 4, 1,
    'You need to find every file where the function calculateTax is called. Which built-in tool fits best?',
    ['Grep', 'Glob', 'Read', 'Write'], 0,
    [
      'Correct. Grep searches file CONTENTS for patterns like function names.',
      'Glob matches file PATHS by name pattern, not contents.',
      'Read loads one file at a time — you\'d have to know where to look.',
      'Write creates or overwrites files.',
    ],
    'Grep = inside files. Glob = file names/paths.'),

  q('d2-23', '2.5', 4, 1,
    'You need a list of all test files matching **/*.test.tsx. Which tool?',
    ['Glob', 'Grep', 'Edit', 'Bash with cat'], 0,
    [
      'Correct. Glob finds files by name/extension patterns.',
      'Grep searches contents, not names.',
      'Edit modifies files.',
      'cat prints file contents; it doesn\'t find files.',
    ],
    'Finding files by pattern → Glob.'),

  q('d2-24', '2.5', 4, 2,
    'An Edit call fails because the text you want to replace appears several times in the file. What is the reliable fallback?',
    [
      'Read the full file, then Write the modified version.',
      'Retry Edit with the same text until it succeeds.',
      'Use Grep to edit the file.',
      'Use Glob to target the specific occurrence.',
    ], 0,
    [
      'Correct. When Edit can\'t find a unique anchor, Read + Write is the reliable fallback (or widen the anchor text to be unique).',
      'The match will stay non-unique.',
      'Grep only searches.',
      'Glob only matches file paths.',
    ],
    'Edit needs unique text. Non-unique → Read + Write.'),

  q('d2-25', '2.5', 4, 3,
    'Your agent explores a large unfamiliar codebase by reading every file in src/ up front and runs out of context. What is the better strategy?',
    [
      'Build understanding incrementally: Grep for entry points, then Read to follow imports and trace flows.',
      'Read files in alphabetical order until context runs out.',
      'Use Glob to list all files and then Read them all.',
      'Ask the user to summarize the codebase first.',
    ], 0,
    [
      'Correct. Targeted search then targeted reading keeps context focused.',
      'Arbitrary and still exhausts context.',
      'Same problem as reading everything.',
      'Pushes the agent\'s job onto the user.',
    ],
    'Search first, then read what matters.'),

  q('d2-26', '2.5', 4, 3,
    'A utility module re-exports functions under different names (export { calc as computeTax }). You need every usage. What approach works?',
    [
      'First identify all exported names from the wrapper module, then Grep for each name across the codebase.',
      'Grep only for the original function name.',
      'Glob for files named like the function.',
      'Read only the wrapper module.',
    ], 0,
    [
      'Correct. Tracing through wrappers requires searching for every alias.',
      'Misses calls that use the re-exported names.',
      'File names don\'t reveal usages.',
      'Shows the aliases but not their call sites.',
    ],
    'Trace wrappers: collect all exported names, then search each.'),
];
