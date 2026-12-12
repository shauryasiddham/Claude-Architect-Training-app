import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Globe, Paperclip, PanelRightClose, Plus, Square, Terminal, X, RefreshCw, GraduationCap } from 'lucide-react';
import { useTutor } from '../lib/tutor';
import { useStore } from '../lib/store';
import { Markdown } from './bits';
import { isDesktop } from '../lib/bridge';

const STARTERS = [
  'What is an agentic loop? Explain like I\'m new to this.',
  'Quiz me on my weakest domain — one question at a time.',
  'What\'s the difference between hooks and prompt instructions?',
  'Give me a 7-day study plan for the CCA-F exam.',
];

export function TutorPanel() {
  const tutor = useTutor();
  const { data } = useStore();
  const [text, setText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const msgs = data.chat.messages;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, tutor.streaming]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  }, [text]);

  useEffect(() => {
    if (tutor.draftAttachment) taRef.current?.focus();
  }, [tutor.draftAttachment]);

  const send = (t = text) => {
    const v = t.trim();
    if (!v || tutor.streaming) return;
    tutor.ask(v, tutor.draftAttachment ?? undefined);
    tutor.setDraftAttachment(null);
    setText('');
  };

  if (!tutor.open) return null;
  const st = tutor.status;
  const ready = st?.installed && st.loggedIn !== false;

  return (
    <aside className="tutor">
      <div className="tutor-head drag">
        <div className="row no-drag" style={{ gap: 10 }}>
          <div className="tutor-avatar"><GraduationCap /></div>
          <div>
            <div className="h3" style={{ fontSize: 16 }}>Tutor</div>
            <div className="small muted row" style={{ gap: 6 }}>
              <span className="status-dot" data-state={!st ? 'checking' : ready ? 'ok' : 'off'} />
              {!st ? 'Checking…' : ready ? `Claude ${data.settings.tutorModel} · your subscription` : st.installed ? 'Not signed in' : 'Claude Code not found'}
            </div>
          </div>
        </div>
        <div className="row no-drag" style={{ gap: 2 }}>
          <button className="btn icon ghost sm" title="New chat" onClick={tutor.newChat}><Plus /></button>
          <button className="btn icon ghost sm" title="Hide tutor (⌘J)" onClick={() => tutor.setOpen(false)}><PanelRightClose /></button>
        </div>
      </div>

      <div className="tutor-scroll" ref={scrollRef}>
        {st && !ready && <SetupGuide />}
        {!msgs.length && ready && (
          <div className="tutor-empty rise">
            <div className="display" style={{ fontSize: 30 }}>Ask me <em>anything.</em></div>
            <p className="muted small">I know the whole CCA-F syllabus. I'll explain step by step, quiz you, and tell you honestly when your reasoning is off. Questions you're working on can be sent to me with one click.</p>
            <div className="stack" style={{ gap: 8, marginTop: 14 }}>
              {STARTERS.map((s) => (
                <button key={s} className="starter" onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={`msg ${m.role}`}>
            {m.context && <div className="msg-ctx"><Paperclip /> {m.context}</div>}
            {m.role === 'user' ? (
              <div className="bubble">{m.text}</div>
            ) : (
              <div className="answer">
                {m.tools?.length ? <div className="msg-ctx"><Globe /> Looked up: {[...new Set(m.tools)].join(', ')}</div> : null}
                {m.text ? <Markdown>{m.text}</Markdown> : !m.error && <Typing tool={tutor.activeTool} />}
                {m.error && <ErrorNote error={m.error} />}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="tutor-input">
        {tutor.draftAttachment && (
          <div className="attach-chip"><Paperclip /> <span>{tutor.draftAttachment.label}</span>
            <button onClick={() => tutor.setDraftAttachment(null)}><X /></button></div>
        )}
        <div className="composer">
          <textarea
            ref={taRef}
            rows={1}
            value={text}
            placeholder={ready ? 'Ask a question…' : 'Set up Claude Code to chat'}
            disabled={!ready && isDesktop}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
            }}
          />
          {tutor.streaming ? (
            <button className="send stop" title="Stop" onClick={tutor.stop}><Square /></button>
          ) : (
            <button className="send" title="Send (↵)" disabled={!text.trim()} onClick={() => send()}><ArrowUp /></button>
          )}
        </div>
        <div className="tiny muted">Runs on your Claude plan through Claude Code. Uses your plan's usage limits, not paid API credits.</div>
      </div>
    </aside>
  );
}

function Typing({ tool }: { tool: string | null }) {
  return (
    <div className="typing">
      <span /><span /><span />
      {tool && <em className="small muted" style={{ marginLeft: 8 }}>{tool === 'web_search' || tool === 'WebSearch' ? 'Searching the web…' : tool === 'web_fetch' || tool === 'WebFetch' ? 'Reading a page…' : `Using ${tool}…`}</em>}
    </div>
  );
}

function ErrorNote({ error }: { error: string }) {
  let text = error;
  if (error === 'NOT_INSTALLED') text = 'Claude Code isn\'t installed (or Keystone can\'t find it). See the setup steps above, or set its path in Settings.';
  else if (error === 'NOT_LOGGED_IN') text = 'Claude Code isn\'t signed in. Open Terminal, run `claude`, then type `/login` and sign in with your Claude Pro account.';
  else if (error.startsWith('USAGE_LIMIT')) text = 'You\'ve hit your Claude plan\'s usage limit for now. It resets after a few hours. Practice questions still work offline!';
  return <div className="callout bad small" style={{ marginTop: 6 }}><Markdown>{text}</Markdown></div>;
}

function SetupGuide() {
  const tutor = useTutor();
  const st = tutor.status;
  return (
    <div className="setup rise">
      <div className="row" style={{ gap: 10, marginBottom: 6 }}>
        <Terminal style={{ width: 18, height: 18, color: 'var(--accent)' }} />
        <div className="h3" style={{ fontSize: 16 }}>Connect your Claude subscription</div>
      </div>
      <p className="small muted" style={{ marginTop: 0 }}>
        {isDesktop
          ? 'The tutor uses Claude Code, which signs in with your Claude Pro plan, so there\'s no API key and no extra cost. One-time setup:'
          : 'You\'re in the browser preview. Open the Keystone desktop app to use the tutor.'}
      </p>
      {isDesktop && (
        <ol className="steps">
          <li className={st?.installed ? 'done' : ''}>Open <b>Terminal</b> and install Claude Code:<code className="block">curl -fsSL https://claude.ai/install.sh | bash</code></li>
          <li className={st?.loggedIn ? 'done' : ''}>Run <code>claude</code>, type <code>/login</code> and choose your <b>Claude subscription</b> (Pro).</li>
          <li>Come back here and press <b>Check again</b>.</li>
        </ol>
      )}
      {isDesktop && (
        <button className="btn sm" onClick={tutor.refreshStatus} disabled={tutor.checking}>
          <RefreshCw className={tutor.checking ? 'spin' : ''} /> Check again
        </button>
      )}
    </div>
  );
}
