// Domain 5 — Context Management & Reliability (15%). Original Keystone questions.
import { q } from './q';

export const D5 = [
  // ---------------- 5.1 Conversation context ----------------
  q('d5-01', '5.1', 1, 2,
    'In a long support chat, your agent summarizes older turns to save context. Later it offers a $50 credit, though the customer was promised $85 early on. What design prevents this?',
    [
      'Keep transactional facts (amounts, dates, order numbers, promises) in a persistent "case facts" block included in every prompt, outside the summarized history.',
      'Summarize more aggressively so the context has more room.',
      'Never summarize; let context overflow.',
      'Ask the customer to repeat important numbers.',
    ], 0,
    [
      'Correct. Progressive summarization blurs numbers and commitments; a separate facts block preserves them exactly.',
      'More aggressive summarization loses more detail.',
      'Eventually fails when the context limit is reached.',
      'Bad experience, and the agent may still misremember.',
    ],
    'Critical numbers live in a case-facts block, never only in a summary.'),

  q('d5-02', '5.1', 3, 2,
    'Your synthesis agent receives 40 pages of aggregated findings and consistently omits findings from the middle. What should you do?',
    [
      'Put a key-findings summary at the beginning and organize the details with explicit section headers.',
      'Shuffle the findings randomly each time.',
      'Put the most important findings in the middle.',
      'Split the input into 40 separate API calls and concatenate the outputs.',
    ], 0,
    [
      'Correct. This mitigates the "lost in the middle" effect, where models process beginnings and ends best.',
      'Randomness doesn\'t fix position effects.',
      'The middle is where things get lost.',
      'Loses the cross-finding synthesis.',
    ],
    'Lost in the middle → key summary first + clear section headers.'),

  q('d5-03', '5.1', 1, 2,
    'Each lookup_order call returns 40+ fields, but only 5 matter for returns. After a few lookups, context is bloated. Best fix?',
    [
      'Trim tool outputs to the relevant fields before they accumulate in context.',
      'Use a model with a larger context window.',
      'Ask the agent to ignore irrelevant fields.',
      'Call lookup_order less often by guessing order details.',
    ], 0,
    [
      'Correct. Trimming verbose tool outputs keeps context focused and cheaper.',
      'Delays the problem and costs more.',
      'The tokens are still consumed.',
      'Guessing causes errors.',
    ],
    'Trim tool results to what matters before they pile up.'),

  q('d5-04', '5.1', 1, 1,
    'Your chatbot forgets what the user said two messages ago. Using the Messages API, what\'s the most likely cause?',
    [
      'The complete conversation history isn\'t being sent with each new request.',
      'The model has a 2-message memory limit.',
      'max_tokens is too low.',
      'The system prompt is too long.',
    ], 0,
    [
      'Correct. The API is stateless — you must send the full history each time.',
      'No such limit.',
      'Affects output length, not memory.',
      'Unrelated to memory of earlier turns.',
    ],
    'The API is stateless: resend the conversation every time.'),

  q('d5-05', '5.1', 3, 3,
    'A downstream report agent has a small context budget and keeps truncating its input from the analysis agents. What upstream change helps most?',
    [
      'Have upstream agents return structured data (key facts, citations, relevance scores) instead of verbose prose and reasoning chains.',
      'Have upstream agents write longer, more thorough summaries.',
      'Give the report agent all raw source documents instead.',
      'Remove citations to save space.',
    ], 0,
    [
      'Correct. Compact structured outputs fit tight downstream budgets without losing key facts.',
      'Makes truncation worse.',
      'Much larger.',
      'Destroys provenance.',
    ],
    'Upstream agents should hand off structured essentials, not essays.'),

  // ---------------- 5.2 Escalation ----------------
  q('d5-06', '5.2', 1, 1,
    'A customer\'s first message is: "I want to speak to a human." What should the agent do?',
    [
      'Honor the request and escalate immediately, without first attempting investigation.',
      'Try to solve the issue first, then escalate if it fails.',
      'Ask why they want a human.',
      'Run sentiment analysis to decide.',
    ], 0,
    [
      'Correct. Explicit requests for a human should be honored immediately.',
      'Ignores the customer\'s explicit preference.',
      'Adds friction.',
      'Unnecessary — the request is explicit.',
    ],
    'Explicit request for a human → escalate now.'),

  q('d5-07', '5.2', 1, 2,
    'A frustrated customer complains about a late delivery that the agent can easily fix by reshipping. They haven\'t asked for a human. What\'s best?',
    [
      'Acknowledge the frustration and offer the resolution; escalate only if they reiterate that they want a human.',
      'Escalate immediately because the customer is upset.',
      'Ignore the emotion and process the reshipment silently.',
      'Offer a discount without fixing the issue.',
    ], 0,
    [
      'Correct. Frustration alone isn\'t an escalation trigger when the issue is within the agent\'s capability.',
      'Sentiment is an unreliable proxy for complexity.',
      'Poor experience.',
      'Doesn\'t resolve the issue.',
    ],
    'Upset ≠ escalate. Acknowledge, resolve, escalate if they insist.'),

  q('d5-08', '5.2', 1, 3,
    'A customer asks you to match a competitor\'s price. Your policy covers price adjustments on your own site but says nothing about competitors. What should the agent do?',
    [
      'Escalate, because the policy is silent on this specific request (a policy gap).',
      'Approve the match to keep the customer happy.',
      'Deny it, since the policy doesn\'t mention competitors.',
      'Invent a reasonable policy and apply it.',
    ], 0,
    [
      'Correct. Policy gaps or ambiguity are a key escalation trigger.',
      'Creates unauthorized policy.',
      'Also an unauthorized interpretation.',
      'Agents shouldn\'t make up policy.',
    ],
    'Policy silent or ambiguous → escalate.'),

  q('d5-09', '5.2', 1, 2,
    'get_customer returns three customers named "Alex Chen." What should the agent do?',
    [
      'Ask the customer for an additional identifier (email, order number, postcode).',
      'Pick the one with the most recent order.',
      'Pick the first result.',
      'Merge the three accounts.',
    ], 0,
    [
      'Correct. Multiple matches require clarification, not heuristic selection.',
      'A heuristic that can expose another person\'s data.',
      'Arbitrary and risky.',
      'Destructive and wrong.',
    ],
    'Multiple matches → ask for another identifier.'),

  q('d5-10', '5.2', 1, 2,
    'Which of these is an APPROPRIATE escalation trigger?',
    [
      'The agent cannot make meaningful progress after reasonable attempts.',
      'The customer uses capital letters.',
      'The case involves more than two tool calls.',
      'The agent\'s self-reported confidence is below 6/10.',
    ], 0,
    [
      'Correct. Inability to progress, explicit human requests and policy gaps are the appropriate triggers.',
      'Sentiment cues are unreliable.',
      'Normal cases often use several tools.',
      'Self-reported confidence is poorly calibrated.',
    ],
    'Escalate on: human requested, policy gap, no progress.'),

  // ---------------- 5.3 Error propagation ----------------
  q('d5-11', '5.3', 3, 2,
    'Why is returning "search unavailable" to the coordinator a poor error design?',
    [
      'The generic status hides context (what failed, what was tried, partial results) the coordinator needs to choose a recovery strategy.',
      'It is too long.',
      'Coordinators cannot read error messages.',
      'It should be an exception instead.',
    ], 0,
    [
      'Correct. Structured error context enables intelligent recovery.',
      'Length isn\'t the issue.',
      'They can — if the message is informative.',
      'An exception that kills the workflow is another anti-pattern.',
    ],
    'Generic errors starve the coordinator of decision-making context.'),

  q('d5-12', '5.3', 3, 2,
    'Which pair are BOTH anti-patterns in multi-agent error handling?',
    [
      'Silently returning empty results as success, and terminating the whole workflow on a single subagent failure.',
      'Retrying transient errors locally, and returning partial results.',
      'Structured error context, and coverage annotations.',
      'Local recovery, and propagating unresolved errors with context.',
    ], 0,
    [
      'Correct. Both hide or overreact to failures.',
      'These are recommended practices.',
      'Recommended practices.',
      'Recommended practices.',
    ],
    'Don\'t hide failures, and don\'t blow everything up over one.'),

  q('d5-13', '5.3', 3, 3,
    'Two of six sources were unavailable during research. How should the final synthesis reflect this?',
    [
      'Include coverage annotations showing which findings are well supported and which areas have gaps because of unavailable sources.',
      'Omit any mention; the report is still useful.',
      'Refuse to produce a report until all sources work.',
      'Fill the gaps with the model\'s general knowledge without labeling it.',
    ], 0,
    [
      'Correct. Readers need to know where the evidence is thin.',
      'Misleads readers about completeness.',
      'Overreacts; partial results still have value.',
      'Unlabeled, unsourced content undermines trust.',
    ],
    'Be explicit about coverage gaps.'),

  // ---------------- 5.4 Large codebase exploration ----------------
  q('d5-14', '5.4', 4, 2,
    'Two hours into exploring a codebase, the agent starts talking about "typical patterns" instead of the specific classes it found earlier. What is happening, and what helps?',
    [
      'Context degradation; have the agent keep a scratchpad file of key findings and refer back to it.',
      'The model is tired; take a break.',
      'The codebase changed; re-clone it.',
      'The model is hallucinating because the temperature is too low.',
    ], 0,
    [
      'Correct. Scratchpad files persist key findings across context boundaries.',
      'Models don\'t get tired; context degrades.',
      'Nothing suggests the code changed.',
      'Temperature isn\'t the cause.',
    ],
    'Long sessions degrade → persist findings to a scratchpad.'),

  q('d5-15', '5.4', 4, 2,
    'You need to answer "trace all the refund flow dependencies" in a huge repo without flooding the main conversation. What should the main agent do?',
    [
      'Spawn a subagent for that specific question and keep the main agent on high-level coordination.',
      'Read every file mentioning "refund" in the main context.',
      'Ask the user to trace it manually.',
      'Use /clear and start over.',
    ], 0,
    [
      'Correct. Subagent delegation isolates verbose exploration.',
      'Floods context.',
      'Pushes work to the user.',
      'Throws away progress.',
    ],
    'Delegate deep dives to subagents; keep the main agent strategic.'),

  q('d5-16', '5.4', 4, 3,
    'A long multi-agent migration crashed halfway. How should it have been designed for recovery?',
    [
      'Each agent exports its state to a known location; on resume the coordinator loads a manifest and injects that state into the agents\' prompts.',
      'Restart everything from the beginning.',
      'Rely on the model to remember where it was.',
      'Keep everything in one agent to avoid crashes.',
    ], 0,
    [
      'Correct. Structured state persistence with manifests enables crash recovery.',
      'Wasteful.',
      'New sessions don\'t remember anything.',
      'Doesn\'t prevent crashes and loses specialization.',
    ],
    'Crash recovery = state exports + manifest loaded on resume.'),

  q('d5-17', '5.4', 2, 1,
    'Your Claude Code session is filling up with verbose discovery output, but you want to keep going. Which command reduces context usage?',
    ['/compact', '/memory', '/review', '--resume'], 0,
    [
      'Correct. /compact reduces context usage during long sessions.',
      'Shows loaded memory files.',
      'Not a context-management command.',
      'Resumes a session; doesn\'t reduce context.',
    ],
    '/compact when context fills with noise.'),

  q('d5-18', '5.4', 4, 2,
    'Exploration phase 1 is done; phase 2 will use fresh subagents. How do you carry knowledge forward?',
    [
      'Summarize key findings from phase 1 and inject the summary into the phase 2 subagents\' initial context.',
      'Phase 2 subagents automatically inherit phase 1\'s context.',
      'Give phase 2 the full phase 1 transcript.',
      'Start phase 2 without any context so it\'s unbiased.',
    ], 0,
    [
      'Correct. A summary keeps phase 2 informed and its context lean.',
      'Subagents don\'t inherit context.',
      'Bloated and noisy.',
      'Wastes effort rediscovering everything.',
    ],
    'Between phases: summarize, then inject.'),

  // ---------------- 5.5 Human review & calibration ----------------
  q('d5-19', '5.5', 6, 2,
    'Your extraction system reports 97% overall accuracy, and leadership wants to remove human review. What should you check first?',
    [
      'Accuracy by document type and by field — the aggregate may hide poor performance on specific segments.',
      'Nothing; 97% is excellent.',
      'Whether the model is the newest version.',
      'Average processing time.',
    ], 0,
    [
      'Correct. Aggregates can mask, say, 60% accuracy on handwritten forms.',
      'The aggregate may be hiding a failing segment.',
      'Version doesn\'t validate accuracy.',
      'Speed isn\'t accuracy.',
    ],
    'Segment accuracy by doc type and field before automating.'),

  q('d5-20', '5.5', 6, 3,
    'After automating high-confidence extractions, how do you keep measuring error rates and catch new failure patterns?',
    [
      'Stratified random sampling of high-confidence extractions for ongoing human review.',
      'Review only low-confidence extractions.',
      'Stop reviewing once automation starts.',
      'Review the first 100 extractions each month.',
    ], 0,
    [
      'Correct. Stratified sampling measures error rates and detects novel patterns across segments.',
      'Misses errors that are confidently wrong.',
      'Errors go undetected.',
      'Not random or stratified; biased.',
    ],
    'Keep sampling the "confident" outputs.'),

  q('d5-21', '5.5', 6, 3,
    'You want field-level confidence scores to route extractions to human review. What makes them trustworthy?',
    [
      'Calibrate the review thresholds against a labeled validation set.',
      'Use the raw scores the model outputs as-is.',
      'Average them across all fields into one score.',
      'Set every threshold to 0.5.',
    ], 0,
    [
      'Correct. Calibration with labeled data turns scores into reliable routing signals.',
      'Raw self-reported scores are poorly calibrated.',
      'Hides field-level problems.',
      'Arbitrary.',
    ],
    'Confidence scores need calibration against labeled data.'),

  q('d5-22', '5.5', 6, 2,
    'Reviewer capacity is limited. Which extractions should get human review first?',
    [
      'Low-confidence extractions and those from ambiguous or contradictory source documents.',
      'The newest extractions.',
      'Random extractions only.',
      'The longest documents.',
    ], 0,
    [
      'Correct. Prioritize the highest-risk items.',
      'Recency doesn\'t indicate risk.',
      'Useful for measurement, but not for prioritizing limited capacity.',
      'Length isn\'t risk.',
    ],
    'Spend human attention where risk is highest.'),

  // ---------------- 5.6 Provenance ----------------
  q('d5-23', '5.6', 3, 2,
    'Your final reports contain accurate facts but nobody can tell which source supports which claim. What design fixes this?',
    [
      'Require subagents to output structured claim–source mappings (URL, document, excerpt) that synthesis must preserve and merge.',
      'Add a bibliography of every URL visited at the end.',
      'Ask synthesis to "cite sources."',
      'Remove claims without sources.',
    ], 0,
    [
      'Correct. Attribution gets lost during summarization unless claim–source mappings are carried through.',
      'Doesn\'t link claims to sources.',
      'It can\'t cite what was never passed.',
      'Loses valid findings.',
    ],
    'Carry claim→source mappings through every step.'),

  q('d5-24', '5.6', 3, 2,
    'Two credible sources report different market sizes ($4.2B vs. $5.1B). How should the system handle it?',
    [
      'Include both values with source attribution and annotate the conflict.',
      'Pick the larger number.',
      'Average them to $4.65B.',
      'Drop both to avoid confusion.',
    ], 0,
    [
      'Correct. Annotate conflicts rather than silently choosing.',
      'Arbitrary.',
      'Invents a number no source reported.',
      'Loses valuable information.',
    ],
    'Conflicting sources → show both and attribute them.'),

  q('d5-25', '5.6', 3, 3,
    'A report claims a "contradiction": one source says 30% adoption, another 55%. On inspection, one is from 2019 and the other from 2024. What design prevents this mistake?',
    [
      'Require subagents to include publication/collection dates in their structured outputs.',
      'Always prefer the newer source and discard the older one.',
      'Average the two figures.',
      'Exclude statistics from reports.',
    ], 0,
    [
      'Correct. Dates let the system read temporal differences correctly rather than as contradictions.',
      'Loses the trend information.',
      'Meaningless across years.',
      'Removes valuable content.',
    ],
    'Always capture dates — differences over time aren\'t contradictions.'),

  q('d5-26', '5.6', 3, 2,
    'Your report converts everything — financial data, news and technical findings — into uniform bullet points, which reads poorly. What\'s recommended?',
    [
      'Render each content type appropriately: financial data as tables, news as prose, technical findings as structured lists.',
      'Use only prose for consistency.',
      'Use only tables for consistency.',
      'Let the user reformat manually.',
    ], 0,
    [
      'Correct. Match the format to the content type.',
      'Loses the scannability of tables.',
      'News reads poorly as tables.',
      'Pushes work to the user.',
    ],
    'Format follows content type.'),

  q('d5-27', '5.6', 3, 3,
    'Document analysis finds conflicting values in two sources. Where should the reconciliation decision be made?',
    [
      'Analysis completes with both values included and annotated; the coordinator decides how to reconcile before passing to synthesis.',
      'The analysis agent should silently pick the most credible value.',
      'The synthesis agent should average them.',
      'The report agent should decide on formatting grounds.',
    ], 0,
    [
      'Correct. Keep conflicts visible and let the coordinator decide.',
      'Hides the conflict from the rest of the system.',
      'Invents data.',
      'Formatting isn\'t a basis for reconciliation.',
    ],
    'Surface conflicts upward; don\'t resolve them silently downstream.'),
];
