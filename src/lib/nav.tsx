import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Question } from '../data/types';

export type Route =
  | { name: 'home' }
  | { name: 'learn'; lessonId?: string; section?: number }
  | { name: 'practice' }
  | { name: 'session'; title: string; questions: Question[]; mode: 'practice' | 'review' | 'lesson'; back?: Route }
  | { name: 'review' }
  | { name: 'exam' }
  | { name: 'exam-run' }
  | { name: 'exam-result'; id: string }
  | { name: 'stats' }
  | { name: 'glossary' }
  | { name: 'forge' }
  | { name: 'settings' };

interface NavCtx { route: Route; go: (r: Route) => void }
const Ctx = createContext<NavCtx | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const go = (r: Route) => {
    setRoute(r);
    document.querySelector('.main-scroll')?.scrollTo({ top: 0 });
  };
  return <Ctx.Provider value={{ route, go }}>{children}</Ctx.Provider>;
}

export function useNav() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useNav outside provider');
  return c;
}
