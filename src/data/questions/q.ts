import type { Question, ScenarioId } from '../types';

type Four = [string, string, string, string];

/** Compact constructor so the question bank stays readable. */
export function q(
  id: string,
  task: string,
  scenario: ScenarioId,
  difficulty: 1 | 2 | 3,
  stem: string,
  options: Four,
  answer: 0 | 1 | 2 | 3,
  why: Four,
  takeaway: string,
  source: Question['source'] = 'keystone',
): Question {
  return { id, task, scenario, difficulty, stem, options, answer, why, takeaway, source };
}
