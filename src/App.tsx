import { useEffect } from 'react';
import { GraduationCap } from 'lucide-react';
import { StoreProvider, useStore } from './lib/store';
import { TutorProvider, useTutor } from './lib/tutor';
import { NavProvider, useNav } from './lib/nav';
import { Sidebar } from './components/Sidebar';
import { TutorPanel } from './components/TutorPanel';
import { Dashboard } from './views/Dashboard';
import { Learn } from './views/Learn';
import { Practice, Review } from './views/Practice';
import { Session } from './views/Session';
import { ExamSetup, ExamRun, ExamResultView } from './views/Exam';
import { Stats } from './views/Stats';
import { Glossary } from './views/Glossary';
import { Forge } from './views/Forge';
import { Settings } from './views/Settings';

function Router() {
  const { route } = useNav();
  switch (route.name) {
    case 'home': return <Dashboard />;
    case 'learn': return <Learn lessonId={route.lessonId} section={route.section} />;
    case 'practice': return <Practice />;
    case 'session': return <Session key={route.title + route.questions.map((q) => q.id).join()} title={route.title} questions={route.questions} mode={route.mode} back={route.back} />;
    case 'review': return <Review />;
    case 'exam': return <ExamSetup />;
    case 'exam-run': return <ExamRun />;
    case 'exam-result': return <ExamResultView id={route.id} />;
    case 'stats': return <Stats />;
    case 'glossary': return <Glossary />;
    case 'forge': return <Forge />;
    case 'settings': return <Settings />;
  }
}

function Shell() {
  const { ready } = useStore();
  const tutor = useTutor();
  const { route } = useNav();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey && e.key.toLowerCase() === 'j') { e.preventDefault(); tutor.setOpen(!tutor.open); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutor]);

  if (!ready) return null;
  return (
    <div className="app" style={{ gridTemplateColumns: tutor.open ? '232px 1fr 400px' : '232px 1fr' }}>
      <Sidebar />
      <main className="main">
        <div className="main-top drag" />
        <div className="main-scroll" key={route.name}>
          <Router />
        </div>
      </main>
      <TutorPanel />
      {!tutor.open && (
        <button className="tutor-fab no-drag" onClick={() => tutor.setOpen(true)} title="Open tutor (⌘J)">
          <GraduationCap /> Ask tutor
        </button>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <NavProvider>
        <TutorProvider>
          <Shell />
        </TutorProvider>
      </NavProvider>
    </StoreProvider>
  );
}
