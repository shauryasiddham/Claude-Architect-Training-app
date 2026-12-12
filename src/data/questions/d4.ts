// Domain 4 — Prompt Engineering & Structured Output (20%). Original Keystone questions.
import { q } from './q';

export const D4 = [
  // ---------------- 4.1 Explicit criteria ----------------
  q('d4-01', '4.1', 5, 2,
    'Your CI reviewer flags many trivial "inaccurate comment" issues. The prompt says "check that comments are accurate." What change best improves precision?',
    [
      'Use explicit criteria: "flag a comment only when its claimed behavior contradicts what the code actually does."',
      'Add "be conservative" to the prompt.',
      'Add "only report high-confidence findings."',
      'Ask the model to rate each finding 1–10 and drop those below 7.',
    ], 0,
    [
      'Correct. Specific categorical criteria beat vague instructions.',
      'General caution instructions don\'t meaningfully improve precision.',
      'Confidence-based filtering is unreliable compared to explicit criteria.',
      'Self-rated confidence is poorly calibrated.',
    ],
    'Precision comes from explicit criteria, not "be careful."'),

  q('d4-02', '4.1', 5, 2,
    'Developers have started ignoring ALL review comments because the "naming style" category produces 70% false positives. What\'s the best short-term move?',
    [
      'Temporarily disable the high-false-positive category to restore trust while you improve its prompt.',
      'Keep it on; developers will adjust.',
      'Disable all categories until everything is perfect.',
      'Add a disclaimer to every comment.',
    ], 0,
    [
      'Correct. High-FP categories undermine trust in accurate categories; switch the noisy one off while fixing it.',
      'Trust keeps eroding across all categories.',
      'Throws away valuable, accurate categories.',
      'Doesn\'t reduce noise.',
    ],
    'One noisy category poisons trust in all of them.'),

  q('d4-03', '4.1', 5, 3,
    'Severity labels from your reviewer are inconsistent — similar bugs get "high" one day and "low" the next. What fixes this?',
    [
      'Define explicit severity criteria with concrete code examples for each level.',
      'Use a temperature of 0.',
      'Let the model choose its own severity scale.',
      'Ask for severity on a 1–100 scale for more precision.',
    ], 0,
    [
      'Correct. Concrete examples per level anchor classification.',
      'Reduces randomness but not ambiguity in the definitions.',
      'More ambiguity, not less.',
      'Finer scales without definitions increase inconsistency.',
    ],
    'Consistent severity = defined levels + example per level.'),

  q('d4-04', '4.1', 5, 2,
    'Which review prompt is most likely to minimize false positives?',
    [
      '"Report: bugs that cause incorrect behavior, security vulnerabilities. Skip: style preferences, naming, patterns that match existing local conventions."',
      '"Review this code thoroughly and report everything you find."',
      '"Be a strict senior engineer."',
      '"Only report important issues."',
    ], 0,
    [
      'Correct. It defines what to report and what to skip.',
      'Invites noise.',
      'A persona without criteria.',
      '"Important" is undefined.',
    ],
    'Say exactly what to report AND what to skip.'),

  // ---------------- 4.2 Few-shot ----------------
  q('d4-05', '4.2', 5, 2,
    'Detailed instructions describing your desired comment format (location, issue, severity, suggested fix) still produce inconsistent formatting. What is the most effective technique?',
    [
      'Add few-shot examples showing exactly that output format.',
      'Repeat the format instructions three times.',
      'Ask the model to "follow the format strictly."',
      'Switch to a smaller model.',
    ], 0,
    [
      'Correct. Few-shot examples are the most effective way to get consistent formatting when instructions alone aren\'t enough.',
      'Repetition rarely fixes ambiguity.',
      'Vague emphasis.',
      'Unrelated and probably worse.',
    ],
    'Inconsistent format → show 2–4 examples.'),

  q('d4-06', '4.2', 1, 3,
    'Your agent struggles with ambiguous requests, e.g. "I want my money back" (refund vs. billing dispute). What kind of few-shot examples help most?',
    [
      '2–4 targeted examples of ambiguous cases that show the reasoning for choosing one action over plausible alternatives.',
      '20 examples of easy, unambiguous requests.',
      'One example per tool with no reasoning.',
      'Examples copied from a different company\'s support bot.',
    ], 0,
    [
      'Correct. Targeted examples with reasoning teach judgment that generalizes to new cases.',
      'Easy cases don\'t teach how to handle ambiguity.',
      'No reasoning to generalize from.',
      'Different policies and tools — misleading.',
    ],
    'Few-shot for judgment: ambiguous cases + why this choice beat the alternatives.'),

  q('d4-07', '4.2', 6, 2,
    'Your extractor returns null for "dimensions" whenever documents use informal measurements like "about 6 ft by 3 ft." What helps most?',
    [
      'Add few-shot examples showing correct extraction from varied, informal formats.',
      'Make "dimensions" a required field.',
      'Tell the model to "try harder" on dimensions.',
      'Remove the field from the schema.',
    ], 0,
    [
      'Correct. Few-shot examples help the model handle varied structures and reduce empty extractions.',
      'Making it required risks fabricated values when the info truly is absent.',
      'Vague.',
      'Loses needed data.',
    ],
    'Format variety → few-shot examples of that variety.'),

  q('d4-08', '4.2', 5, 3,
    'Why do few-shot examples that distinguish acceptable code patterns from genuine issues reduce false positives better than a list of rules?',
    [
      'They let the model generalize judgment to novel patterns instead of matching only pre-specified cases.',
      'They use fewer tokens than rules.',
      'Models ignore rules entirely.',
      'They make the model more conservative in general.',
    ], 0,
    [
      'Correct. Examples demonstrate the boundary, enabling generalization.',
      'Usually more tokens, not fewer.',
      'Models do follow rules; rules just don\'t cover every case.',
      'It\'s about a clearer boundary, not general conservatism.',
    ],
    'Examples teach where the line is, so the model can generalize.'),

  // ---------------- 4.3 Structured output ----------------
  q('d4-09', '4.3', 6, 1,
    'What is the most reliable way to get schema-compliant JSON from Claude?',
    [
      'Define a tool whose input_schema is your JSON schema and read the structured input from the tool_use block.',
      'Ask for JSON in the prompt and parse the text.',
      'Ask for JSON and add "no markdown" to the prompt.',
      'Ask for YAML, which is easier to generate.',
    ], 0,
    [
      'Correct. Tool use with JSON schemas is the most reliable approach and eliminates JSON syntax errors.',
      'Works often, but may include syntax errors or extra text.',
      'Still free-text parsing.',
      'Same problem in a different format.',
    ],
    'Structured output → tool_use + JSON schema.'),

  q('d4-10', '4.3', 6, 2,
    'Your invoice schema is enforced via tool use, so the JSON is always valid. Yet line items sometimes don\'t add up to the total. Why?',
    [
      'Strict schemas prevent syntax errors but not semantic errors like totals that don\'t sum.',
      'The schema is too strict.',
      'Tool use is broken; switch to prompt-based JSON.',
      'The model needs a bigger context window.',
    ], 0,
    [
      'Correct. You need separate semantic validation for business logic.',
      'Strictness isn\'t the cause.',
      'Prompt-based JSON would add syntax errors on top.',
      'Unrelated.',
    ],
    'Valid JSON ≠ correct data. Validate semantics separately.'),

  q('d4-11', '4.3', 6, 2,
    'Contracts sometimes have no "renewal date." Your schema marks it required, and Claude invents plausible dates. Best fix?',
    [
      'Make the field optional/nullable so the model can return null when the information isn\'t present.',
      'Tell the model never to invent dates.',
      'Default the field to today\'s date.',
      'Remove contracts without renewal dates from processing.',
    ], 0,
    [
      'Correct. Required fields pressure the model to fabricate values to satisfy the schema.',
      'Fighting the schema\'s pressure with prose is unreliable.',
      'Silently wrong data.',
      'Loses valid documents.',
    ],
    'Might be missing → nullable. Required fields invite fabrication.'),

  q('d4-12', '4.3', 6, 2,
    'You categorize support emails into a fixed enum, but new categories keep appearing and get forced into the wrong bucket. Better schema design?',
    [
      'Add an "other" enum value plus a free-text detail field (and "unclear" for ambiguous cases).',
      'Remove the enum and accept any string.',
      'Add 50 more enum values.',
      'Map new categories to the closest existing one.',
    ], 0,
    [
      'Correct. The "other" + detail pattern keeps structure while being extensible.',
      'Loses consistency for downstream systems.',
      'Bloats the schema and still won\'t cover everything.',
      'Silently misclassifies.',
    ],
    'Extensible enums: "other" + detail, "unclear" for ambiguity.'),

  q('d4-13', '4.3', 6, 3,
    'You have three extraction tools (invoice, receipt, contract) and don\'t know the document type in advance. You must get structured output, never plain text. Which tool_choice?',
    ['"any"', '"auto"', 'Force extract_invoice', '"none"'], 0,
    [
      'Correct. "any" guarantees a tool call while letting the model choose the right schema.',
      'May return plain text.',
      'Wrong for receipts and contracts.',
      'Prevents tool use entirely.',
    ],
    'Unknown doc type + must be structured → tool_choice "any".'),

  q('d4-14', '4.3', 6, 2,
    'Source documents write dates as "3/4/25", "March 4th", and "2025-03-04". Your strict schema has a date string field. What else should you add?',
    [
      'Format normalization rules in the prompt (e.g., "output dates as YYYY-MM-DD") alongside the strict schema.',
      'Nothing — the schema handles normalization.',
      'Three separate date fields, one per format.',
      'A regex post-processor that guesses formats.',
    ], 0,
    [
      'Correct. Schemas enforce shape; prompts tell the model how to normalize inconsistent sources.',
      'A plain string type doesn\'t specify a format.',
      'Pushes the problem downstream.',
      'Guessing "3/4/25" is ambiguous without context the model has.',
    ],
    'Strict schema + normalization rules in the prompt.'),

  // ---------------- 4.4 Validation & retry ----------------
  q('d4-15', '4.4', 6, 2,
    'Pydantic validation fails on an extraction. What should the retry request include?',
    [
      'The original document, the failed extraction, and the specific validation errors.',
      'Only the original prompt again.',
      'Only the validation error message.',
      'A request to "try again more carefully."',
    ], 0,
    [
      'Correct. Retry-with-error-feedback gives the model everything it needs to self-correct.',
      'Likely reproduces the same error.',
      'Missing the document and prior attempt.',
      'Vague.',
    ],
    'Retry with: document + bad output + exact errors.'),

  q('d4-16', '4.4', 6, 2,
    'An extraction keeps failing validation because "PO number" is missing. The PO number is only in a separate purchase-order PDF that isn\'t provided. Will retries help?',
    [
      'No — retries can\'t fix information that is absent from the source; route it differently (e.g., mark null / human review / fetch the other document).',
      'Yes — retry up to 10 times.',
      'Yes — retry with a higher temperature.',
      'Yes — retry with a larger model.',
    ], 0,
    [
      'Correct. Retries fix format/structure errors, not missing information.',
      'Wasted calls; may prompt fabrication.',
      'Randomness doesn\'t create data.',
      'No model can extract what isn\'t there.',
    ],
    'Retries fix format errors, not missing facts.'),

  q('d4-17', '4.4', 6, 3,
    'How can you design your extraction to flag invoices whose stated total doesn\'t match their line items?',
    [
      'Extract both "stated_total" and a "calculated_total" (and a conflict_detected boolean), then compare.',
      'Only extract the stated total.',
      'Ask the model to silently fix totals.',
      'Reject all invoices with more than 10 line items.',
    ], 0,
    [
      'Correct. Self-correction validation flows surface discrepancies instead of hiding them.',
      'Can\'t detect discrepancies.',
      'Hides real problems in the source data.',
      'Arbitrary.',
    ],
    'Extract both the stated and calculated value, then flag conflicts.'),

  q('d4-18', '4.4', 5, 3,
    'Developers dismiss many review findings but you can\'t tell why. What should you add to the structured findings to analyze false-positive patterns?',
    [
      'A detected_pattern field recording which code construct triggered each finding.',
      'A timestamp field.',
      'The model\'s confidence score only.',
      'The reviewer\'s full reasoning chain.',
    ], 0,
    [
      'Correct. Tracking detected_pattern lets you analyze which constructs lead to dismissals.',
      'Doesn\'t explain why findings were dismissed.',
      'Poorly calibrated and doesn\'t identify the pattern.',
      'Verbose and hard to aggregate.',
    ],
    'Add detected_pattern to make false positives analyzable.'),

  // ---------------- 4.5 Batches ----------------
  q('d4-19', '4.5', 6, 1,
    'Which is TRUE about the Message Batches API?',
    [
      '~50% cost savings, up to 24-hour processing, no guaranteed latency SLA.',
      'Guaranteed results within 1 hour at the same price.',
      'Supports multi-turn tool calling within one request.',
      'Results come back in the same order you submitted them, without identifiers.',
    ], 0,
    [
      'Correct.',
      'No such guarantee.',
      'Batches cannot execute tools mid-request and return results.',
      'You correlate results using custom_id.',
    ],
    'Batches: cheap, slow, no SLA, no mid-request tools, custom_id.'),

  q('d4-20', '4.5', 6, 2,
    '100 documents were submitted in a batch; 7 failed because they exceeded context limits. What\'s the right handling?',
    [
      'Identify the failures by custom_id and resubmit only those 7, chunked into smaller pieces.',
      'Resubmit the whole batch of 100.',
      'Resubmit the 7 unchanged.',
      'Give up on those documents.',
    ],
    0,
    [
      'Correct. Resubmit only failures, modified to fix the cause.',
      'Wastes cost on 93 successes.',
      'They\'ll fail again for the same reason.',
      'Unnecessary data loss.',
    ],
    'Batch failures: find by custom_id, fix, resubmit only those.'),

  q('d4-21', '4.5', 6, 3,
    'Your SLA promises results within 30 hours. Batches can take up to 24 hours. How often should you submit batches?',
    [
      'Every 4 hours: a document waits at most 4h for the next submission, plus up to 24h processing = 28h.',
      'Once a day.',
      'Once every 30 hours.',
      'Only when 10,000 documents have accumulated.',
    ], 0,
    [
      'Correct. Worst case = wait for the next submission + 24h processing, and that must stay under 30h. 4h + 24h = 28h leaves headroom.',
      'Up to 24h wait + 24h processing = 48h, breaking the SLA.',
      'Even worse.',
      'Unbounded wait time.',
    ],
    'Batch cadence = SLA − 24h processing (minus safety margin).'),

  q('d4-22', '4.5', 6, 2,
    'Before batch-processing 50,000 documents, what should you do to minimize resubmission costs?',
    [
      'Refine the prompt on a representative sample set first to maximize first-pass success.',
      'Submit everything immediately and fix errors later.',
      'Split into 50,000 synchronous calls instead.',
      'Use the shortest possible prompt.',
    ], 0,
    [
      'Correct. Sample-set refinement reduces costly iterative resubmissions.',
      'Expensive at scale.',
      'Loses the 50% savings.',
      'Short isn\'t the same as effective.',
    ],
    'Tune on a sample, then batch at scale.'),

  // ---------------- 4.6 Multi-instance review ----------------
  q('d4-23', '4.6', 5, 2,
    'Which approach is most effective for catching subtle issues in code Claude just generated?',
    [
      'A second, independent Claude instance reviewing it without the generator\'s reasoning context.',
      'Asking the same session to "double-check your work."',
      'Enabling extended thinking in the generating session.',
      'Generating the code twice and diffing.',
    ], 0,
    [
      'Correct. Independent review instances are more effective than self-review or extended thinking.',
      'The session retains its reasoning and tends to confirm itself.',
      'Still the same reasoning context.',
      'Doesn\'t provide a critical review.',
    ],
    'Fresh eyes: independent instance > self-review.'),

  q('d4-24', '4.6', 5, 3,
    'You want to route only uncertain review findings to senior engineers. What can a verification pass add?',
    [
      'Have the model self-report confidence alongside each finding, then calibrate routing thresholds.',
      'Send all findings to seniors.',
      'Send none; trust the model.',
      'Route randomly 10% of findings.',
    ], 0,
    [
      'Correct. Per-finding confidence enables calibrated review routing (calibrate it against real outcomes).',
      'Wastes scarce senior time.',
      'Ignores real risk.',
      'Not targeted.',
    ],
    'Per-finding confidence → calibrated routing.'),

  q('d4-25', '4.2', 6, 2,
    'Research papers cite sources in different styles — inline "(Smith, 2021)" in some, numbered bibliographies in others — and your citation extractor misses many. What helps most?',
    [
      'Few-shot examples demonstrating correct extraction from each document structure.',
      'A longer system prompt explaining citation styles in prose.',
      'Only process papers with numbered bibliographies.',
      'Use regex instead of Claude.',
    ], 0,
    [
      'Correct. Few-shot examples demonstrate handling of varied structures.',
      'Less effective than showing examples.',
      'Drops valid data.',
      'Brittle across styles.',
    ],
    'Varied structures → examples of each structure.'),
];
