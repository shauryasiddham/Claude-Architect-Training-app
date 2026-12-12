// Typed access to the Electron preload API, with a browser fallback so the UI can be
// previewed (and tested) in a normal browser via `vite`.

export interface TutorStatus {
  installed: boolean;
  loggedIn: boolean | null;
  path: string | null;
  version?: string | null;
  authMethod?: string | null;
}

export type TutorEvent =
  | { requestId: string; type: 'session'; sessionId: string; model?: string }
  | { requestId: string; type: 'delta'; text: string }
  | { requestId: string; type: 'tool'; name: string }
  | { requestId: string; type: 'done'; sessionId?: string; durationMs?: number }
  | { requestId: string; type: 'error'; error: string; sessionId?: string }
  | { requestId: string; type: 'cancelled' };

export interface TutorSendRequest {
  requestId: string;
  message: string;
  sessionId?: string;
  systemPrompt: string;
  model: string;
  allowWeb: boolean;
  customPath?: string;
}

export type UpdatePhase = 'idle' | 'checking' | 'up-to-date' | 'available' | 'downloading' | 'ready' | 'error';

export interface UpdateState {
  phase: UpdatePhase;
  current: string;
  latest: string | null;
  notes: string;
  progress: number;
  error: string | null;
  lastChecked: number | null;
  autoDownload: boolean;
  support: { ok: boolean; reason?: string; message?: string };
}

export interface KeystoneBridge {
  platform: string;
  store: { load(): Promise<unknown>; save(data: unknown): Promise<boolean>; path(): Promise<string> };
  tutor: {
    status(opts?: { customPath?: string }): Promise<TutorStatus>;
    send(req: TutorSendRequest): Promise<{ started: boolean }>;
    cancel(requestId: string): Promise<boolean>;
    onEvent(cb: (e: TutorEvent) => void): () => void;
  };
  forge: {
    generate(req: { prompt: string; schema: object; model: string; systemPrompt?: string; allowWeb: boolean; customPath?: string }): Promise<{ ok: boolean; data?: unknown; error?: string }>;
  };
  updates: {
    state(): Promise<UpdateState>;
    check(): Promise<UpdateState>;
    download(): Promise<UpdateState>;
    setAuto(on: boolean): Promise<UpdateState>;
    install(): Promise<boolean>;
    moveToApplications(): Promise<boolean>;
    onState(cb: (s: UpdateState) => void): () => void;
  };
  version(): Promise<string>;
  onFlush(cb: () => Promise<unknown> | void): () => void;
  openExternal(url: string): Promise<boolean>;
  setTheme(theme: string): Promise<boolean>;
}

declare global {
  interface Window { keystone?: KeystoneBridge }
}

const LS_KEY = 'keystone-progress';

function browserFallback(): KeystoneBridge {
  const listeners = new Set<(e: TutorEvent) => void>();
  const emit = (e: TutorEvent) => listeners.forEach((l) => l(e));
  return {
    platform: 'browser',
    store: {
      load: async () => {
        const raw = localStorage.getItem(LS_KEY);
        return raw ? JSON.parse(raw) : null;
      },
      save: async (data) => {
        localStorage.setItem(LS_KEY, JSON.stringify(data));
        return true;
      },
      path: async () => 'localStorage',
    },
    tutor: {
      status: async () => ({ installed: false, loggedIn: null, path: null }),
      send: async ({ requestId }) => {
        const text =
          'You are viewing Keystone in a **browser preview**. The AI tutor runs through the Claude Code CLI on your Mac, so open the desktop app to chat with it.';
        setTimeout(() => {
          emit({ requestId, type: 'delta', text });
          emit({ requestId, type: 'done' });
        }, 300);
        return { started: true };
      },
      cancel: async () => true,
      onEvent: (cb) => {
        listeners.add(cb);
        return () => listeners.delete(cb);
      },
    },
    forge: { generate: async () => ({ ok: false, error: 'NOT_INSTALLED' }) },
    updates: (() => {
      const st: UpdateState = {
        phase: 'idle', current: 'preview', latest: null, notes: '', progress: 0, error: null, lastChecked: null, autoDownload: true,
        support: { ok: false, reason: 'browser', message: 'Updates are only available in the desktop app.' },
      };
      return {
        state: async () => st,
        check: async () => st,
        download: async () => st,
        setAuto: async () => st,
        install: async () => false,
        moveToApplications: async () => false,
        onState: () => () => {},
      };
    })(),
    version: async () => 'preview',
    onFlush: () => () => {},
    openExternal: async (url) => {
      window.open(url, '_blank', 'noopener');
      return true;
    },
    setTheme: async () => true,
  };
}

export const bridge: KeystoneBridge = window.keystone ?? browserFallback();
export const isDesktop = !!window.keystone;
