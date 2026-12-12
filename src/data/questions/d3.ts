// Domain 3 — Claude Code Configuration & Workflows (20%). Original Keystone questions.
import { q } from './q';

export const D3 = [
  // ---------------- 3.1 CLAUDE.md hierarchy ----------------
  q('d3-01', '3.1', 2, 1,
    'A new teammate says Claude Code ignores your team\'s "always use pnpm" rule, but it works perfectly for you. You wrote the rule in ~/.claude/CLAUDE.md. What\'s wrong?',
    [
      'User-level CLAUDE.md applies only to you; move the rule to the project-level CLAUDE.md that is committed to the repo.',
      'The teammate needs to restart their computer.',
      'CLAUDE.md only works on macOS.',
      'The rule needs to be in ALL CAPS to be followed.',
    ], 0,
    [
      'Correct. ~/.claude/CLAUDE.md is personal and isn\'t shared via version control.',
      'Restarting won\'t make your home directory file appear on their machine.',
      'CLAUDE.md is cross-platform.',
      'Formatting is not the problem — the file location is.',
    ],
    'Team rules → project CLAUDE.md (in the repo). Personal preferences → ~/.claude/CLAUDE.md.'),

  q('d3-02', '3.1', 2, 1,
    'Which list correctly orders the CLAUDE.md hierarchy from broadest to most specific?',
    [
      'User (~/.claude/CLAUDE.md) → Project (root CLAUDE.md or .claude/CLAUDE.md) → Directory (subfolder CLAUDE.md)',
      'Directory → Project → User',
      'Project → User → Directory',
      'There is only one CLAUDE.md per machine.',
    ], 0,
    [
      'Correct. User-level applies to all your projects, project-level to one repo, directory-level to a subtree.',
      'Reversed.',
      'User-level is broader than project-level.',
      'Multiple levels exist and combine.',
    ],
    'User → Project → Directory.'),

  q('d3-03', '3.1', 2, 2,
    'Your monorepo root CLAUDE.md is 1,500 lines covering every package\'s standards, and Claude follows it inconsistently. What\'s a recommended way to modularize?',
    [
      'Use @import in each package\'s CLAUDE.md to pull in only the standards files relevant to that package.',
      'Delete the file and rely on Claude\'s defaults.',
      'Duplicate the full file into every package folder.',
      'Convert it into one giant slash command.',
    ], 0,
    [
      'Correct. @import keeps CLAUDE.md modular and selective.',
      'Loses all team standards.',
      'Duplicated, unmaintainable, and still bloated.',
      'Standards that should always apply shouldn\'t depend on manual invocation.',
    ],
    '@import = modular CLAUDE.md.'),

  q('d3-04', '3.1', 2, 2,
    'Claude Code behaves differently between two of your sessions in the same repo, and you suspect a memory file isn\'t loading. How do you check which memory files are loaded?',
    ['Run the /memory command', 'Run claude --debug-memory', 'Open .claude/config.json', 'Run /compact'], 0,
    [
      'Correct. /memory shows which memory files are loaded so you can diagnose inconsistent behavior.',
      'Not a real flag.',
      'Not a real Claude Code config mechanism for this.',
      '/compact summarizes the conversation; it doesn\'t show memory files.',
    ],
    'Diagnose CLAUDE.md loading with /memory.'),

  q('d3-05', '3.1', 2, 2,
    'Instead of one monolithic CLAUDE.md, you want separate files for testing, API conventions and deployment. Which is a supported alternative?',
    [
      'Topic-specific files in .claude/rules/ (e.g., testing.md, api-conventions.md, deployment.md).',
      'Files in .claude/memory/ named by topic.',
      'A CLAUDE.json with one key per topic.',
      'Separate README files per topic.',
    ], 0,
    [
      'Correct. .claude/rules/ organizes topic-specific rule files.',
      'Not a recognized location.',
      'Not a recognized format.',
      'READMEs aren\'t loaded as Claude instructions.',
    ],
    'Split a huge CLAUDE.md into .claude/rules/*.md.'),

  // ---------------- 3.2 Commands & skills ----------------
  q('d3-06', '3.2', 2, 2,
    'You built a /analyze-codebase skill that produces thousands of lines of exploration output, cluttering your main conversation. Which SKILL.md frontmatter fixes this?',
    ['context: fork', 'allowed-tools: Read', 'argument-hint: <path>', 'model: haiku'], 0,
    [
      'Correct. context: fork runs the skill in an isolated sub-agent context so its verbose output doesn\'t pollute the main session.',
      'Restricts tools; it doesn\'t isolate output.',
      'Prompts for arguments; unrelated to clutter.',
      'Changes the model, not the context isolation.',
    ],
    'Verbose or exploratory skill → context: fork.'),

  q('d3-07', '3.2', 2, 2,
    'Your /scaffold skill should only be able to create files — never run shell commands or delete anything. Which frontmatter option enforces this?',
    ['allowed-tools', 'context: fork', 'argument-hint', 'description'], 0,
    [
      'Correct. allowed-tools restricts which tools the skill can use while it runs.',
      'Isolates context but doesn\'t limit tools.',
      'Only helps prompt for parameters.',
      'Describes the skill; doesn\'t restrict anything.',
    ],
    'Limit what a skill can do → allowed-tools.'),

  q('d3-08', '3.2', 2, 1,
    'Developers often run /migrate without saying which table to migrate. How can the skill prompt them for this parameter?',
    ['argument-hint in the SKILL.md frontmatter', 'context: fork', 'A CLAUDE.md note', 'allowed-tools: Ask'], 0,
    [
      'Correct. argument-hint prompts developers for required parameters.',
      'Isolation, not argument prompting.',
      'Not tied to the skill\'s invocation.',
      'Not a real mechanism.',
    ],
    'argument-hint tells users what arguments a skill expects.'),

  q('d3-09', '3.2', 2, 2,
    'You want a personal variant of the team\'s /review skill with your own extra checks, without changing it for teammates. What should you do?',
    [
      'Create a personal skill in ~/.claude/skills/ with a different name (e.g., /review-deep).',
      'Edit the team skill in .claude/skills/ and commit it.',
      'Edit the team skill locally but never commit it.',
      'Add your checks to the project CLAUDE.md.',
    ], 0,
    [
      'Correct. Personal skills live in ~/.claude/skills/; a different name avoids colliding with the team version.',
      'Changes it for everyone.',
      'Creates a dirty working tree and is easily committed by accident.',
      'Affects the whole team and is always loaded.',
    ],
    'Personal customization → ~/.claude/skills/ with a distinct name.'),

  q('d3-10', '3.2', 2, 3,
    'Your team\'s release checklist is long and only needed when cutting a release. Where should it live?',
    [
      'In a skill, invoked on demand, rather than in CLAUDE.md, which is always loaded.',
      'In CLAUDE.md so Claude always knows it.',
      'In ~/.claude/CLAUDE.md for each developer.',
      'In .mcp.json as a resource.',
    ], 0,
    [
      'Correct. Skills are for on-demand, task-specific workflows; CLAUDE.md is for always-relevant universal standards.',
      'Wastes context in every session that isn\'t a release.',
      'Not shared, and still always loaded.',
      '.mcp.json configures servers.',
    ],
    'Always relevant → CLAUDE.md. Sometimes needed → skill.'),

  // ---------------- 3.3 Path-specific rules ----------------
  q('d3-11', '3.3', 2, 2,
    'You want Terraform conventions loaded ONLY when Claude edits Terraform files. What do you create?',
    [
      'A .claude/rules/terraform.md with YAML frontmatter paths: ["terraform/**/*"]',
      'A CLAUDE.md section titled "Terraform".',
      'A /terraform slash command.',
      'A comment at the top of every .tf file.',
    ], 0,
    [
      'Correct. Path-scoped rules load only when editing matching files, saving context and tokens.',
      'Always loaded, even when irrelevant.',
      'Requires manual invocation.',
      'Not a configuration mechanism.',
    ],
    'Conditional conventions → .claude/rules/ + paths: globs.'),

  q('d3-12', '3.3', 2, 2,
    'Why are glob-based rules better than subdirectory CLAUDE.md files for test conventions when tests live next to source files everywhere?',
    [
      'A glob like **/*.test.tsx matches test files in any directory; subdirectory CLAUDE.md files are bound to one folder tree.',
      'Subdirectory CLAUDE.md files are deprecated.',
      'Globs load faster.',
      'Rules files can contain more text.',
    ], 0,
    [
      'Correct. Conventions spanning many directories need file-type matching, not directory scoping.',
      'They\'re not deprecated; they\'re just directory-bound.',
      'Speed isn\'t the reason.',
      'Size isn\'t the reason.',
    ],
    'Cross-directory file types → glob rules.'),

  q('d3-13', '3.3', 5, 3,
    'You have conventions for API handlers (src/api/**) and for all migration files (anywhere matching **/migrations/*.sql). Your CI reviewer burns tokens loading everything on every file. What helps most?',
    [
      'Separate .claude/rules/ files with paths frontmatter for each pattern, so only matching conventions load.',
      'A single CLAUDE.md with both sections.',
      'Two skills that the CI prompt must remember to call.',
      'Shorten the conventions to one line each.',
    ], 0,
    [
      'Correct. Path-scoped rules reduce irrelevant context and token usage.',
      'Always loads both.',
      'Relies on invocation, not automatic matching.',
      'Loses important detail.',
    ],
    'Path-scoped rules cut irrelevant context.'),

  // ---------------- 3.4 Plan mode ----------------
  q('d3-14', '3.4', 2, 1,
    'You have a single-file bug with a clear stack trace pointing at one line. Which approach fits?',
    ['Direct execution', 'Plan mode', 'A full multi-agent pipeline', 'fork_session to compare fixes'], 0,
    [
      'Correct. Simple, well-scoped changes are ideal for direct execution.',
      'Plan mode is for complex, multi-file or architectural work — overkill here.',
      'Massive overkill.',
      'Not needed for an obvious one-line fix.',
    ],
    'Clear and small → just do it.'),

  q('d3-15', '3.4', 2, 2,
    'You need to migrate a logging library used in 45+ files. Which workflow is best?',
    [
      'Use plan mode to investigate usages and design the migration, then direct execution to implement the plan.',
      'Direct execution from the start, file by file.',
      'Plan mode for everything, including the edits.',
      'Ask Claude to rewrite all files at once without exploring.',
    ], 0,
    [
      'Correct. Combine plan mode for investigation with direct execution for implementation.',
      'Risks inconsistent decisions and rework.',
      'Plan mode is for exploration and design; implementation happens after the plan is approved.',
      'Skips understanding the dependencies.',
    ],
    'Plan the big change, then execute the plan.'),

  q('d3-16', '3.4', 4, 2,
    'During a multi-phase task, the discovery phase generates huge amounts of file listings and search output, filling the context window. What helps?',
    [
      'Use the Explore subagent for verbose discovery, so it returns a summary to the main conversation.',
      'Run /clear after every search.',
      'Switch to plan mode only.',
      'Ask Claude to stop explaining its reasoning.',
    ], 0,
    [
      'Correct. The Explore subagent isolates verbose discovery output and preserves main context.',
      'Loses all accumulated understanding.',
      'Plan mode alone doesn\'t isolate output.',
      'The verbose part is tool output, not reasoning.',
    ],
    'Noisy discovery → Explore subagent.'),

  q('d3-17', '3.4', 2, 2,
    'You must choose between two integration approaches with different infrastructure requirements (a queue vs. webhooks). Which mode?',
    ['Plan mode', 'Direct execution', 'Non-interactive -p mode', 'Batch mode'], 0,
    [
      'Correct. Multiple valid approaches and architectural implications → plan mode.',
      'Commits to an approach before evaluating trade-offs.',
      'For CI automation, not design.',
      'Not a Claude Code execution mode.',
    ],
    'Choosing between architectures → plan mode.'),

  // ---------------- 3.5 Iterative refinement ----------------
  q('d3-18', '3.5', 2, 2,
    'You describe a date-format transformation in prose, but Claude interprets it differently each time. What\'s the most effective fix?',
    [
      'Provide 2–3 concrete input → output examples.',
      'Rewrite the prose description in more formal language.',
      'Ask Claude to be more careful.',
      'Increase max_tokens.',
    ], 0,
    [
      'Correct. Concrete examples are the most effective way to communicate a transformation when prose is ambiguous.',
      'Still prose; still ambiguous.',
      'Vague instruction.',
      'Unrelated.',
    ],
    'Inconsistent interpretation → show examples.'),

  q('d3-19', '3.5', 2, 2,
    'You\'re asking Claude to build a caching layer in a domain you don\'t know well. What technique surfaces design issues before implementation?',
    [
      'The interview pattern: ask Claude to question you about requirements (invalidation, failure modes) before implementing.',
      'Tell Claude to implement the most popular caching approach.',
      'Implement first and fix bugs in production.',
      'Use plan mode with no further input.',
    ], 0,
    [
      'Correct. The interview pattern surfaces considerations you may not have anticipated.',
      'Ignores your specific constraints.',
      'Expensive and risky.',
      'Plan mode helps, but the interview pattern specifically pulls out missing requirements from you.',
    ],
    'Unfamiliar domain → let Claude interview you first.'),

  q('d3-20', '3.5', 2, 2,
    'Which workflow best fits test-driven iteration with Claude?',
    [
      'Write tests covering expected behavior, edge cases and performance first; then iterate by sharing failing test output.',
      'Ask Claude to write code, then write tests that match whatever it produced.',
      'Skip tests and rely on manual checks.',
      'Write tests after deployment.',
    ], 0,
    [
      'Correct. Tests define the target; failures guide progressive improvement.',
      'Tests that just mirror the code don\'t catch errors.',
      'No objective feedback loop.',
      'Too late to guide implementation.',
    ],
    'Tests first, then feed failures back.'),

  q('d3-21', '3.5', 2, 3,
    'You\'ve found three problems in Claude\'s migration script: two interact (null handling affects the type-cast logic) and one is unrelated (a log message typo). How should you report them?',
    [
      'Describe the two interacting issues together in one detailed message; handle the independent typo separately.',
      'Report all three one at a time, in random order.',
      'Report only the typo first since it\'s easiest.',
      'Ask Claude to rewrite the whole script from scratch.',
    ], 0,
    [
      'Correct. Interacting issues should be fixed together; independent ones can be done sequentially.',
      'Fixing one interacting issue alone may break the other.',
      'Doesn\'t address the core problem.',
      'Throws away correct work.',
    ],
    'Interacting problems → one message. Independent problems → one at a time.'),

  // ---------------- 3.6 CI/CD ----------------
  q('d3-22', '3.6', 5, 2,
    'Your CI job needs Claude Code\'s review findings in a machine-parseable format to post as inline PR comments. Which flags?',
    [
      'claude -p "…" --output-format json --json-schema <schema>',
      'claude --interactive --format pretty',
      'claude -p "…" --verbose',
      'claude --resume ci-review',
    ], 0,
    [
      'Correct. -p for non-interactive, --output-format json plus --json-schema for structured findings.',
      'Interactive mode hangs in CI; these flags aren\'t the documented ones.',
      'Verbose output is for debugging, not structured findings.',
      'Resuming sessions isn\'t how CI gets structured output.',
    ],
    'CI structured output: -p + --output-format json + --json-schema.'),

  q('d3-23', '3.6', 5, 2,
    'After a developer pushes fixes, your CI re-review posts the same 12 comments again, annoying the team. What should you change?',
    [
      'Include prior review findings in context and instruct Claude to report only new or still-unaddressed issues.',
      'Turn off reviews after the first push.',
      'Lower the temperature.',
      'Run the review in batch mode.',
    ], 0,
    [
      'Correct. Give the reviewer its previous findings so it can avoid duplicates.',
      'Misses new issues introduced by later commits.',
      'Doesn\'t give it the knowledge needed to avoid repeats.',
      'Batch mode is unsuitable for blocking PR feedback and doesn\'t fix duplication.',
    ],
    'Re-reviews need the previous findings in context.'),

  q('d3-24', '3.6', 5, 3,
    'The same Claude session that generated a feature is asked to review it in CI, and it approves code with subtle bugs. Why, and what\'s better?',
    [
      'A session retains its own reasoning and is less likely to question its decisions; use an independent review instance.',
      'The session ran out of tokens; use a bigger context window.',
      'Reviews need temperature 1.0 to be creative.',
      'Claude can\'t review code it wrote; use a different model family.',
    ], 0,
    [
      'Correct. Session context isolation: an independent reviewer without the generator\'s reasoning catches more.',
      'Context size isn\'t the issue.',
      'Temperature doesn\'t fix confirmation bias.',
      'A separate Claude instance works; it doesn\'t need to be a different model family.',
    ],
    'Don\'t let the author review itself — use a fresh instance.'),

  q('d3-25', '3.6', 5, 2,
    'CI-generated tests are low value: they duplicate existing tests and ignore your fixture helpers. What two changes help most?',
    [
      'Document testing standards and available fixtures in CLAUDE.md, and include existing test files in context.',
      'Generate more tests and filter the duplicates manually.',
      'Ask for "high-quality tests" in the prompt.',
      'Use the Batches API for cheaper generation.',
    ], 0,
    [
      'Correct. CLAUDE.md gives CI-invoked Claude Code the project context; existing tests in context prevent duplicates.',
      'Wastes compute and reviewer time.',
      'Vague; no new information.',
      'Cheaper bad tests are still bad tests.',
    ],
    'Better CI tests: standards + fixtures in CLAUDE.md, existing tests in context.'),
];
