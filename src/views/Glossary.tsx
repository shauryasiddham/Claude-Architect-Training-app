import { useMemo, useState } from 'react';
import { Search, MessageCircleQuestion } from 'lucide-react';
import { GLOSSARY } from '../data/glossary';
import { DOMAINS, domainById } from '../data/syllabus';
import { useTutor } from '../lib/tutor';

export function Glossary() {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState<number>(0);
  const tutor = useTutor();
  const items = useMemo(() => {
    const ql = query.toLowerCase();
    return GLOSSARY.filter((g) => (!domain || g.domain === domain) && (!ql || g.term.toLowerCase().includes(ql) || g.def.toLowerCase().includes(ql)));
  }, [query, domain]);

  return (
    <div className="page">
      <div className="eyebrow">Glossary</div>
      <h1 className="display">Speak the <em>language.</em></h1>
      <p className="lede">{GLOSSARY.length} terms the exam expects you to know. Click the tutor icon on any term to get an example.</p>
      <div className="row mt-l wrap">
        <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
          <Search style={{ position: 'absolute', left: 12, top: 11, width: 17, height: 17, color: 'var(--ink-3)' }} />
          <input className="input" style={{ paddingLeft: 38 }} placeholder="Search terms…" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
        </div>
        <div className="seg">
          <button className={!domain ? 'on' : ''} onClick={() => setDomain(0)}>All</button>
          {DOMAINS.map((d) => <button key={d.id} className={domain === d.id ? 'on' : ''} onClick={() => setDomain(d.id)}>D{d.id}</button>)}
        </div>
      </div>
      <dl className="gloss mt-l">
        {items.map((g) => (
          <div key={g.term} className="card gloss-item">
            <dt>
              {g.domain && <span className="dot-sm" style={{ background: domainById(g.domain).color }} />}
              <span style={{ flex: 1 }}>{g.term}</span>
              <button className="btn icon sm ghost" title="Ask the tutor for an example" onClick={() => tutor.ask(`Explain "${g.term}" with a concrete example from a real Claude project, and show how it might appear in an exam question.`)}><MessageCircleQuestion /></button>
            </dt>
            <dd>{g.def}</dd>
          </div>
        ))}
      </dl>
      {!items.length && <div className="empty">No terms match "{query}".</div>}
    </div>
  );
}
