// Leitner-style spaced repetition. Wrong answers come back within minutes; each correct
// answer pushes the next review further out. "Guessed" correct answers don't promote.

export interface SrsCard {
  box: number; // 0..5
  due: number; // epoch ms
  reps: number;
  lapses: number;
  last: number;
}

const MIN = 60_000;
const DAY = 86_400_000;
export const INTERVALS = [10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];

export type Confidence = 'sure' | 'unsure' | 'guess';

export function schedule(prev: SrsCard | undefined, correct: boolean, confidence: Confidence | undefined, now = Date.now()): SrsCard {
  const card: SrsCard = prev ? { ...prev } : { box: 0, due: now, reps: 0, lapses: 0, last: now };
  card.reps += 1;
  card.last = now;
  if (!correct) {
    card.lapses += 1;
    card.box = 0;
  } else if (confidence === 'guess') {
    card.box = Math.max(1, card.box); // right, but by luck: review again soon
  } else if (confidence === 'unsure') {
    card.box = Math.min(card.box + 1, 2);
  } else {
    card.box = Math.min(card.box + 1, INTERVALS.length - 1);
  }
  card.due = now + INTERVALS[card.box];
  return card;
}

export const isDue = (c: SrsCard, now = Date.now()) => c.due <= now;
export const isMastered = (c: SrsCard) => c.box >= 4;
