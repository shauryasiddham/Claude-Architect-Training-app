import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { bridge, type TutorStatus } from './bridge';
import { useStore, type ChatMessage } from './store';
import { TUTOR_SYSTEM_PROMPT } from './prompts';

export interface Attachment { label: string; content: string }

interface TutorCtx {
  status: TutorStatus | null;
  checking: boolean;
  refreshStatus: () => Promise<void>;
  streaming: boolean;
  activeTool: string | null;
  ask: (text: string, attachment?: Attachment) => void;
  stop: () => void;
  newChat: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  draftAttachment: Attachment | null;
  setDraftAttachment: (a: Attachment | null) => void;
}

const Ctx = createContext<TutorCtx | null>(null);
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function TutorProvider({ children }: { children: ReactNode }) {
  const { data, update, setSettings } = useStore();
  const [status, setStatus] = useState<TutorStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [draftAttachment, setDraftAttachment] = useState<Attachment | null>(null);
  const reqRef = useRef<{ requestId: string; msgId: string } | null>(null);
  const settingsRef = useRef(data.settings);
  settingsRef.current = data.settings;
  const sessionRef = useRef(data.chat.sessionId);
  sessionRef.current = data.chat.sessionId;

  const refreshStatus = useCallback(async () => {
    setChecking(true);
    try {
      setStatus(await bridge.tutor.status({ customPath: settingsRef.current.claudePath || undefined }));
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => { refreshStatus(); }, [refreshStatus, data.settings.claudePath]);

  const patchMsg = useCallback((msgId: string, fn: (m: ChatMessage) => ChatMessage) => {
    update((d) => ({ ...d, chat: { ...d.chat, messages: d.chat.messages.map((m) => (m.id === msgId ? fn(m) : m)) } }));
  }, [update]);

  useEffect(() => {
    return bridge.tutor.onEvent((e) => {
      const cur = reqRef.current;
      if (!cur || e.requestId !== cur.requestId) return;
      switch (e.type) {
        case 'session':
          update((d) => ({ ...d, chat: { ...d.chat, sessionId: e.sessionId } }));
          break;
        case 'delta':
          setActiveTool(null);
          patchMsg(cur.msgId, (m) => ({ ...m, text: m.text + e.text }));
          break;
        case 'tool':
          setActiveTool(e.name);
          patchMsg(cur.msgId, (m) => ({ ...m, tools: [...(m.tools || []), e.name] }));
          break;
        case 'done':
          if (e.sessionId) update((d) => ({ ...d, chat: { ...d.chat, sessionId: e.sessionId } }));
          setStreaming(false); setActiveTool(null); reqRef.current = null;
          break;
        case 'error':
          patchMsg(cur.msgId, (m) => ({ ...m, error: e.error }));
          // A resumable session that errored (e.g. deleted on disk) shouldn't poison the next message.
          if (/No conversation found|session/i.test(e.error)) update((d) => ({ ...d, chat: { ...d.chat, sessionId: undefined } }));
          setStreaming(false); setActiveTool(null); reqRef.current = null;
          break;
        case 'cancelled':
          patchMsg(cur.msgId, (m) => ({ ...m, text: m.text + (m.text ? '\n\n' : '') + '_Stopped._' }));
          setStreaming(false); setActiveTool(null); reqRef.current = null;
          break;
      }
    });
  }, [patchMsg, update]);

  const ask = useCallback((text: string, attachment?: Attachment) => {
    if (reqRef.current) return;
    const s = settingsRef.current;
    const userMsg: ChatMessage = { id: uid(), role: 'user', text, context: attachment?.label, ts: Date.now() };
    const asst: ChatMessage = { id: uid(), role: 'assistant', text: '', ts: Date.now() };
    update((d) => ({ ...d, chat: { ...d.chat, messages: [...d.chat.messages, userMsg, asst] } }));
    const requestId = uid();
    reqRef.current = { requestId, msgId: asst.id };
    setStreaming(true);
    setSettings({ tutorOpen: true });
    const message = attachment ? `${attachment.content}\n\n---\nLearner's message: ${text}` : text;
    bridge.tutor.send({
      requestId,
      message,
      sessionId: sessionRef.current,
      systemPrompt: TUTOR_SYSTEM_PROMPT,
      model: s.tutorModel,
      allowWeb: s.allowWeb,
      customPath: s.claudePath || undefined,
    });
  }, [update, setSettings]);

  const stop = useCallback(() => {
    if (reqRef.current) bridge.tutor.cancel(reqRef.current.requestId);
  }, []);

  const newChat = useCallback(() => {
    stop();
    update((d) => ({ ...d, chat: { messages: [] } }));
  }, [stop, update]);

  const value = useMemo<TutorCtx>(() => ({
    status, checking, refreshStatus, streaming, activeTool, ask, stop, newChat,
    open: data.settings.tutorOpen,
    setOpen: (v: boolean) => setSettings({ tutorOpen: v }),
    draftAttachment, setDraftAttachment,
  }), [status, checking, refreshStatus, streaming, activeTool, ask, stop, newChat, data.settings.tutorOpen, setSettings, draftAttachment]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTutor() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTutor outside provider');
  return c;
}
