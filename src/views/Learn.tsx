import { ArrowLeft, ArrowRight, Check, Clock, MessageCircleQuestion, ListChecks } from 'lucide-react';
import { useStore } from '../lib/store';
import { useNav } from '../lib/nav';
import { useTutor } from '../lib/tutor';
import { LESSONS } from '../data/lessons';
import { domainById, EXAM } from '../data/syllabus';
import { Markdown, Ring } from '../components/bits';
import { lessonContext } from '../lib/prompts';
import { shuffle } from '../lib/analytics';

export function Learn({ lessonId, section }: { lessonId?: string; section?: number }) {
  if (lessonId) return <Reader lessonId={lessonId} index={section ?? 0} />;
  return <LessonList />;
}

function LessonList() {
  const { data } = useStore();
  const { go } = useNav();
  return (
    <div className="page">
      <div className="eyebrow">Learn</div>
      <h1 className="display">The syllabus, <em>explained.</em></h1>
      <p className="lede">Every task statement in the official exam guide, written for a beginner. Each section ends with a quick quiz on exactly that topic, and the tutor can go deeper on anything.</p>
      <div className="lesson-grid mt-l">
        {LESSONS.map((l, li) => {
          const done = l.sections.filter((_, i) => data.lessonsDone[`${l.id}:${i}`]).length;
          const color = l.domain ? domainById(l.domain).color : 'var(--ink)';
          return (
            <button key={l.id} className="card hover pad lesson-card rise" style={{ animationDelay: `${li * 50}ms` }}
              onClick={() => go({ name: 'learn', lessonId: l.id, section: Math.min(done, l.sections.length - 1) })}>
              <span className="num-big" style={{ color }}>{l.domain || '0'}</span>
              <div className="eyebrow" style={{ color }}>{l.domain ? `Domain ${l.domain} · ${domainById(l.domain).weight}%` : 'Foundations'}</div>
              <div className="h3" style={{ marginTop: 8, fontSize: 19, paddingRight: 40 }}>{l.title}</div>
              <div className="small muted" style={{ marginTop: 6 }}>{l.subtitle}</div>
              <div className="spacer" />
              <div className="row mt" style={{ gap: 10 }}>
                <Ring value={done / l.sections.length} size={30} stroke={4} color={color} />
                <span className="small muted">{done}/{l.sections.length} sections</span>
                <span className="spacer" />
                <span className="small muted row" style={{ gap: 4 }}><Clock style={{ width: 13, height: 13 }} />{l.minutes} min</span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="callout mt-xl small">
        <b>Source:</b> content mirrors the official <i>{EXAM.name}</i> exam guide ({EXAM.guideVersion}). Product details move fast, so when something looks off, ask the tutor to check it against current docs.
      </div>
    </div>
  );
}

function Reader({ lessonId, index }: { lessonId: string; index: number }) {
  const { data, update, questions } = useStore();
  const { go } = useNav();
  const tutor = useTutor();
  const lesson = LESSONS.find((l) => l.id === lessonId)!;
  const sec = lesson.sections[index];
  const key = `${lesson.id}:${index}`;
  const done = !!data.lessonsDone[key];
  const color = lesson.domain ? domainById(lesson.domain).color : 'var(--accent)';
  const quizPool = sec.task === 'primer'
    ? questions.filter((q) => q.difficulty === 1 && q.source !== 'forge')
    : questions.filter((q) => q.task === sec.task);
  const quiz = shuffle(quizPool).sort((a, b) => a.difficulty - b.difficulty).slice(0, 4);

  const markDone = () => update((d) => ({ ...d, lessonsDone: { ...d.lessonsDone, [key]: Date.now() } }));
  const nextIdx = index + 1 < lesson.sections.length ? index + 1 : null;
  const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1];

  const continueOn = () => {
    markDone();
    if (nextIdx != null) go({ name: 'learn', lessonId, section: nextIdx });
    else if (nextLesson) go({ name: 'learn', lessonId: nextLesson.id, section: 0 });
    else go({ name: 'learn' });
  };

  return (
    <div className="page">
      <button className="btn sm ghost" onClick={() => go({ name: 'learn' })} style={{ marginLeft: -10 }}><ArrowLeft /> All lessons</button>
      <div className="reader mt">
        <nav className="toc">
          <div className="eyebrow" style={{ color, padding: '0 10px 8px' }}>{lesson.domain ? `Domain ${lesson.domain}` : 'Foundations'}</div>
          {lesson.sections.map((s, i) => (
            <button key={i} className={i === index ? 'on' : ''} onClick={() => go({ name: 'learn', lessonId, section: i })}>
              <span className={`tick ${data.lessonsDone[`${lesson.id}:${i}`] ? 'done' : ''}`}>{data.lessonsDone[`${lesson.id}:${i}`] && <Check />}</span>
              <span>{s.task !== 'primer' && <b className="num" style={{ color }}>{s.task}&nbsp;</b>}{s.title}</span>
            </button>
          ))}
        </nav>
        <article className="reader-body rise" key={key}>
          <div className="eyebrow">{lesson.title} · {index + 1} of {lesson.sections.length}</div>
          <h1 className="display" style={{ fontSize: 40 }}>{sec.title}</h1>
          <div className="mt-l"><Markdown>{sec.body}</Markdown></div>

          <div className="card pad paper mt-l">
            <div className="row between wrap" style={{ gap: 12 }}>
              <div>
                <div className="h3">Check your understanding</div>
                <div className="small muted">{quiz.length} quick questions on this topic, with instant feedback.</div>
              </div>
              <div className="row">
                <button className="btn" onClick={() => tutor.ask('Explain this section to me again in a different way, then ask me one question to check I understood.', { label: `${lesson.title} › ${sec.title}`, content: lessonContext(lesson.title, sec.title, sec.body) })}>
                  <MessageCircleQuestion /> Ask the tutor
                </button>
                <button className="btn primary" disabled={!quiz.length} onClick={() => { markDone(); go({ name: 'session', title: sec.title, questions: quiz, mode: 'lesson', back: { name: 'learn', lessonId, section: index } }); }}>
                  <ListChecks /> Quiz me
                </button>
              </div>
            </div>
          </div>

          <div className="footer-bar mt-l">
            {index > 0 && <button className="btn ghost" onClick={() => go({ name: 'learn', lessonId, section: index - 1 })}><ArrowLeft /> Previous</button>}
            <span className="spacer" />
            {done && <span className="small muted row" style={{ gap: 4 }}><Check style={{ width: 14, height: 14, color: 'var(--good)' }} /> Understood</span>}
            <button className="btn primary lg" onClick={continueOn}>
              {nextIdx != null ? 'Got it — next section' : nextLesson ? `Next: ${nextLesson.title}` : 'Finish'} <ArrowRight />
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
