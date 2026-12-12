export type DomainId = 1 | 2 | 3 | 4 | 5;
export type ScenarioId = 1 | 2 | 3 | 4 | 5 | 6;

export interface Domain {
  id: DomainId;
  name: string;
  short: string;
  weight: number; // percent of scored content
  color: string;
  blurb: string;
}

export interface TaskStatement {
  id: string; // e.g. "1.3"
  domain: DomainId;
  title: string;
}

export interface Scenario {
  id: ScenarioId;
  name: string;
  context: string;
  domains: DomainId[];
}

export interface Question {
  id: string;
  task: string; // task statement id, e.g. "2.2"
  scenario: ScenarioId;
  difficulty: 1 | 2 | 3;
  stem: string;
  /** Exactly four options. The correct one is options[answer]. Order is shuffled at display time. */
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  /** Why each option is right or wrong, aligned with `options`. Never refers to letters. */
  why: [string, string, string, string];
  /** One-sentence principle to remember. */
  takeaway: string;
  source: 'official' | 'keystone' | 'forge';
}

export interface LessonSection {
  task: string; // task statement id or "intro"
  title: string;
  body: string; // markdown
}

export interface Lesson {
  id: string; // "primer" | "d1".."d5"
  domain: DomainId | 0;
  title: string;
  subtitle: string;
  minutes: number;
  sections: LessonSection[];
}

export interface GlossaryTerm {
  term: string;
  def: string;
  domain?: DomainId;
}
