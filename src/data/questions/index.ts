import type { Question } from '../types';
import { OFFICIAL } from './official';
import { D1 } from './d1';
import { D2 } from './d2';
import { D3 } from './d3';
import { D4 } from './d4';
import { D5 } from './d5';
import { BALANCE_D1D2 } from './balance-d1d2';
import { BALANCE_D3D4D5 } from './balance-d3d4d5';
import { CORRECT_REWRITES } from './balance-correct';

const OPTION_REWRITES = { ...BALANCE_D1D2, ...BALANCE_D3D4D5 };

// Explanations that changed because the distractor they explain was replaced.
const WHY_REWRITES: Record<string, Partial<Record<0 | 1 | 2 | 3, string>>> = {
  'd2-13': { 3: 'Not a valid tool_choice type. "any" is the value that requires some tool call.' },
  'd2-17': { 3: '.env files hold environment variables; MCP servers are configured in ~/.claude.json (personal) or .mcp.json (team).' },
  'd2-22': { 3: 'Possible but clumsy and slow. Grep is the purpose-built content search.' },
  'd2-23': { 2: 'Read loads a file\'s contents; it can\'t find files by name pattern.' },
};

function balance(q: Question): Question {
  const options = OPTION_REWRITES[q.id];
  const why = WHY_REWRITES[q.id];
  const correct = CORRECT_REWRITES[q.id];
  if (!options && !why && !correct) return q;
  const nextOptions = [...(options ?? q.options)] as Question['options'];
  if (correct) nextOptions[q.answer] = correct;
  const nextWhy = [...q.why] as Question['why'];
  if (why) for (const [i, w] of Object.entries(why)) nextWhy[Number(i)] = w as string;
  return { ...q, options: nextOptions, why: nextWhy };
}

export const BUILT_IN_QUESTIONS: Question[] = [...OFFICIAL, ...[...D1, ...D2, ...D3, ...D4, ...D5].map(balance)];
export const OPTION_REWRITE_IDS = [...Object.keys(OPTION_REWRITES), ...Object.keys(CORRECT_REWRITES)];
