// Source: "Claude Certified Architect – Foundations Certification Exam Guide", v0.2 (June 30, 2026).
import type { Domain, Scenario, TaskStatement } from './types';

export const EXAM = {
  name: 'Claude Certified Architect – Foundations',
  code: 'CCA-F',
  questions: 60,
  minutes: 120,
  passScaled: 720,
  scaleMin: 100,
  scaleMax: 1000,
  scenariosPerExam: 4,
  questionsPerScenario: 15,
  fee: '$125 USD',
  validity: '12 months',
  guideVersion: 'Exam guide v0.2 · June 30, 2026',
};

export const DOMAINS: Domain[] = [
  { id: 1, name: 'Agentic Architecture & Orchestration', short: 'Agents', weight: 27, color: 'var(--d1)', blurb: 'Agent loops, coordinators and subagents, hooks, sessions — how autonomous Claude systems are wired.' },
  { id: 2, name: 'Tool Design & MCP Integration', short: 'Tools & MCP', weight: 18, color: 'var(--d2)', blurb: 'Writing tools Claude can pick correctly, structured errors, MCP servers and built-in tools.' },
  { id: 3, name: 'Claude Code Configuration & Workflows', short: 'Claude Code', weight: 20, color: 'var(--d3)', blurb: 'CLAUDE.md, rules, slash commands, skills, plan mode and Claude Code in CI.' },
  { id: 4, name: 'Prompt Engineering & Structured Output', short: 'Prompting', weight: 20, color: 'var(--d4)', blurb: 'Explicit criteria, few-shot examples, JSON schemas via tool use, retries, batches, multi-pass review.' },
  { id: 5, name: 'Context Management & Reliability', short: 'Context', weight: 15, color: 'var(--d5)', blurb: 'Keeping the right facts in context, escalation, error propagation, human review, provenance.' },
];

export const TASKS: TaskStatement[] = [
  { id: '1.1', domain: 1, title: 'Design and implement agentic loops for autonomous task execution' },
  { id: '1.2', domain: 1, title: 'Orchestrate multi-agent systems with coordinator-subagent patterns' },
  { id: '1.3', domain: 1, title: 'Configure subagent invocation, context passing, and spawning' },
  { id: '1.4', domain: 1, title: 'Implement multi-step workflows with enforcement and handoff patterns' },
  { id: '1.5', domain: 1, title: 'Apply Agent SDK hooks for tool call interception and data normalization' },
  { id: '1.6', domain: 1, title: 'Design task decomposition strategies for complex workflows' },
  { id: '1.7', domain: 1, title: 'Manage session state, resumption, and forking' },
  { id: '2.1', domain: 2, title: 'Design effective tool interfaces with clear descriptions and boundaries' },
  { id: '2.2', domain: 2, title: 'Implement structured error responses for MCP tools' },
  { id: '2.3', domain: 2, title: 'Distribute tools appropriately across agents and configure tool choice' },
  { id: '2.4', domain: 2, title: 'Integrate MCP servers into Claude Code and agent workflows' },
  { id: '2.5', domain: 2, title: 'Select and apply built-in tools (Read, Write, Edit, Bash, Grep, Glob) effectively' },
  { id: '3.1', domain: 3, title: 'Configure CLAUDE.md files with appropriate hierarchy, scoping, and modular organization' },
  { id: '3.2', domain: 3, title: 'Create and configure custom slash commands and skills' },
  { id: '3.3', domain: 3, title: 'Apply path-specific rules for conditional convention loading' },
  { id: '3.4', domain: 3, title: 'Determine when to use plan mode vs direct execution' },
  { id: '3.5', domain: 3, title: 'Apply iterative refinement techniques for progressive improvement' },
  { id: '3.6', domain: 3, title: 'Integrate Claude Code into CI/CD pipelines' },
  { id: '4.1', domain: 4, title: 'Design prompts with explicit criteria to improve precision and reduce false positives' },
  { id: '4.2', domain: 4, title: 'Apply few-shot prompting to improve output consistency and quality' },
  { id: '4.3', domain: 4, title: 'Enforce structured output using tool use and JSON schemas' },
  { id: '4.4', domain: 4, title: 'Implement validation, retry, and feedback loops for extraction quality' },
  { id: '4.5', domain: 4, title: 'Design efficient batch processing strategies' },
  { id: '4.6', domain: 4, title: 'Design multi-instance and multi-pass review architectures' },
  { id: '5.1', domain: 5, title: 'Manage conversation context to preserve critical information across long interactions' },
  { id: '5.2', domain: 5, title: 'Design effective escalation and ambiguity resolution patterns' },
  { id: '5.3', domain: 5, title: 'Implement error propagation strategies across multi-agent systems' },
  { id: '5.4', domain: 5, title: 'Manage context effectively in large codebase exploration' },
  { id: '5.5', domain: 5, title: 'Design human review workflows and confidence calibration' },
  { id: '5.6', domain: 5, title: 'Preserve information provenance and handle uncertainty in multi-source synthesis' },
];

export const SCENARIOS: Scenario[] = [
  { id: 1, name: 'Customer Support Resolution Agent', domains: [1, 2, 5], context: 'You are building a customer support resolution agent using the Claude Agent SDK. It handles high-ambiguity requests like returns, billing disputes and account issues, with backend access through custom MCP tools (get_customer, lookup_order, process_refund, escalate_to_human). Target: 80%+ first-contact resolution while knowing when to escalate.' },
  { id: 2, name: 'Code Generation with Claude Code', domains: [3, 5], context: 'Your team uses Claude Code for code generation, refactoring, debugging and documentation. You need to integrate it into your workflow with custom slash commands and CLAUDE.md configuration, and know when to use plan mode vs direct execution.' },
  { id: 3, name: 'Multi-Agent Research System', domains: [1, 2, 5], context: 'A coordinator agent (Claude Agent SDK) delegates to specialized subagents: web search, document analysis, synthesis, and report generation. The system researches topics and produces comprehensive, cited reports.' },
  { id: 4, name: 'Developer Productivity with Claude', domains: [2, 3, 1], context: 'You are building developer productivity tools with the Claude Agent SDK. The agent helps engineers explore unfamiliar codebases, understand legacy systems, generate boilerplate and automate repetitive tasks using built-in tools (Read, Write, Bash, Grep, Glob) plus MCP servers.' },
  { id: 5, name: 'Claude Code for Continuous Integration', domains: [3, 4], context: 'You are integrating Claude Code into your CI/CD pipeline for automated code review, test generation and pull-request feedback. Prompts must give actionable feedback and minimize false positives.' },
  { id: 6, name: 'Structured Data Extraction', domains: [4, 5], context: 'You are building a system that extracts information from unstructured documents, validates output against JSON schemas, keeps accuracy high, handles edge cases gracefully and integrates with downstream systems.' },
];

export const OUT_OF_SCOPE = [
  'Fine-tuning or training custom models',
  'API authentication, billing, account management',
  'Deploying/hosting MCP servers (infra, networking, containers)',
  "Claude's internal architecture, training, weights",
  'Constitutional AI, RLHF, safety training methods',
  'Embedding models / vector database internals',
  'Computer use (browser/desktop automation)',
  'Vision / image analysis',
  'Streaming API / server-sent events implementation',
  'Rate limits, quotas, pricing calculations',
  'OAuth, key rotation, auth protocol details',
  'Specific cloud provider configs (AWS, GCP, Azure)',
  'Benchmarks and model comparison metrics',
  'Prompt caching implementation details (beyond knowing it exists)',
  'Token counting / tokenization specifics',
];

export const taskById = (id: string) => TASKS.find((t) => t.id === id)!;
export const domainById = (id: number) => DOMAINS.find((d) => d.id === id)!;
export const scenarioById = (id: number) => SCENARIOS.find((s) => s.id === id)!;
export const domainOfTask = (taskId: string) => Number(taskId.split('.')[0]) as 1 | 2 | 3 | 4 | 5;
