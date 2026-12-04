/**
 * The live link to an AI agent (Phase 3 of the agent plan): when the editor runs from the local server (npm start),
 * an agent's MCP tools (server/mcp.mjs) work on the game open here. The editor asks the local server for the agent's
 * next request (server/index.mjs holds the question until there is one) and answers it:
 * - get: the game as it is now, so the agent sees the owner's own changes;
 * - set: the agent's changed game, put in as ONE undo step with the words «هوش مصنوعی: …»;
 * - undo: undoes the last step, only if it was the agent's.
 * A switch lets the owner stop the agent; while it is off every request is refused.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProject } from '../format/types';
import { stepLabel, type EditorState } from './state';
import { isStandaloneEditor } from './serverMode';

export const AGENT_PREFIX = 'هوش مصنوعی: ';

export type AgentRequest =
  | { id: string; kind: 'get' }
  | { id: string; kind: 'set'; project: GameProject; label: string }
  | { id: string; kind: 'undo' };
export interface AgentReply {
  project?: GameProject;
  sceneId?: string;
  ok?: boolean;
  label?: string;
  /** Why the request was not done, in English, for the agent. */
  refused?: string;
}

const STORE = 'agent-allowed';
const OFF = 'The owner has switched the AI agent off in the editor («اجازه به هوش مصنوعی»). Nothing was changed. Ask the owner to switch it on, or work on a game file instead (open_game).';
/** An agent counts as connected for this long after its last request. */
const CONNECTED_MS = 60000;

function readAllowed(): boolean {
  try {
    return localStorage.getItem(STORE) !== '0';
  } catch {
    return true;
  }
}

export interface AgentLink {
  /** Whether the agent may read and change the game. */
  allowed: boolean;
  setAllowed: (on: boolean) => void;
  /** The local server answers (the editor runs from npm start), or an agent has spoken: the switch is shown. */
  shown: boolean;
  /** An agent made a request in the last minute. */
  connected: boolean;
  /** What the agent did last, in Persian. */
  last: string | null;
  /** Answers one request (the server's, or a test's). */
  answer: (request: AgentRequest) => AgentReply;
}

/**
 * `state`: the editor now. `apply`: puts a changed game in as one undo step with these words, and gives the game as
 * put in (copies of a template kept in step with it, as after any change in the editor). `undo`: one step back.
 */
export function useAgentLink(state: EditorState, apply: (project: GameProject, label: string) => GameProject, undo: () => void): AgentLink {
  const [allowed, setAllowedState] = useState(readAllowed);
  const [server, setServer] = useState(false);
  const [agentAt, setAgentAt] = useState(0);
  const [last, setLast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const live = useRef({ state, apply, undo, allowed });
  live.current = { state, apply, undo, allowed };

  const setAllowed = useCallback((on: boolean) => {
    setAllowedState(on);
    try {
      localStorage.setItem(STORE, on ? '1' : '0');
    } catch {}
  }, []);

  const answer = useCallback((request: AgentRequest): AgentReply => {
    const { state, apply, undo, allowed } = live.current;
    setAgentAt(Date.now());
    if (!allowed) return { refused: OFF };
    if (request.kind === 'get') return { project: state.project, sceneId: state.sceneId };
    if (request.kind === 'set') {
      const label = AGENT_PREFIX + request.label;
      const put = apply(request.project, label);
      // The next request may come before the editor has drawn this one: it answers from the game just put in.
      live.current = { ...live.current, state: { ...state, project: put } };
      setLast(request.label);
      return put === request.project ? { ok: true } : { ok: true, project: put };
    }
    const label = stepLabel(state.project);
    if (!label?.startsWith(AGENT_PREFIX) || state.past.length === 0) {
      return { refused: 'The last step in the editor is not the agent\'s (the owner has changed something since), so it is not undone. Make the change you want instead.' };
    }
    undo();
    const back = state.past.at(-1)!;
    live.current = { ...live.current, state: { ...state, project: back, past: state.past.slice(0, -1) } };
    setLast(`برگشت (${label.slice(AGENT_PREFIX.length)})`);
    return { ok: true, label: label.slice(AGENT_PREFIX.length), project: back };
  }, []);

  // Asks the live server for the agent's next request. Not in a standalone editor (file or headless HTTP).
  useEffect(() => {
    if (isStandaloneEditor()) return;
    let stopped = false;
    const control = new AbortController();
    const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
    void (async () => {
      while (!stopped) {
        try {
          const response = await fetch('/api/agent/next', {
            method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store', signal: control.signal,
            body: JSON.stringify({ allowed: live.current.allowed }),
          });
          if (!response.ok) {
            // An older local server without the link, or another kind of server.
            setServer(false);
            await pause(10000);
            continue;
          }
          const body = (await response.json()) as { request?: AgentRequest; agentAgo?: number };
          setServer(true);
          if (typeof body.agentAgo === 'number' && body.agentAgo < CONNECTED_MS) setAgentAt(Date.now() - body.agentAgo);
          if (body.request) {
            const reply = answer(body.request);
            await fetch('/api/agent/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: body.request.id, reply }) });
          }
        } catch {
          if (stopped) return;
          setServer(false);
          await pause(3000);
        }
      }
    })();
    return () => {
      stopped = true;
      control.abort();
    };
    // A new round when the switch changes, so the server knows at once.
  }, [allowed, answer]);

  // "Connected" fades a minute after the agent's last request.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const connected = agentAt > 0 && Math.max(now, agentAt) - agentAt < CONNECTED_MS;
  return { allowed, setAllowed, shown: server || agentAt > 0, connected, last, answer };
}

/** The switch and what the agent is doing, in the top bar. */
export function AgentBadge({ link }: { link: AgentLink }) {
  if (!link.shown) return null;
  return (
    <span className={`agent-link${link.connected && link.allowed ? ' agent-on' : ''}`} data-agent-link>
      <label title="یک هوش مصنوعی (مثل Claude یا Codex) با ابزارهای بازی‌ساز می‌تواند همین بازی را بخواند و عوض کند. هر کارش یک قدم است که با «یک قدم به عقب» برمی‌گردد.">
        <input type="checkbox" data-agent-allow checked={link.allowed} onChange={(e) => link.setAllowed(e.target.checked)} />
        اجازه به هوش مصنوعی
      </label>
      {link.allowed && link.connected && (
        <span className="agent-status" data-agent-status aria-live="polite">
          🤖 وصل است{link.last ? <>: <bdi>{link.last}</bdi></> : null}
        </span>
      )}
    </span>
  );
}
