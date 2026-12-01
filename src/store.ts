import { NODE_MAP, START_NODE } from './questions';
import type { AnswerRec, Op, RoomState } from './types';

export function newRoom(roomId: string, hostName: string): RoomState {
  return {
    roomId,
    createdAt: Date.now(),
    path: [START_NODE],
    cursor: 0,
    answers: {},
    version: 0,
    hostName,
    done: false,
  };
}

export function currentNode(state: RoomState): string {
  return state.path[Math.min(state.cursor, state.path.length - 1)];
}

/** Walk from START_NODE following recorded answers; returns the reachable
 * node chain and the subset of answers that lie on it. */
function walk(answers: Record<string, AnswerRec>): {
  path: string[];
  keep: Record<string, AnswerRec>;
  done: boolean;
} {
  const keep: Record<string, AnswerRec> = {};
  const path: string[] = [START_NODE];
  let node = START_NODE;
  let done = false;
  for (let i = 0; i < 200; i++) {
    const a = answers[node];
    if (!a || !a.optionKey) break;
    const opt = NODE_MAP[node]?.options.find((o) => o.key === a.optionKey);
    if (!opt) break;
    keep[node] = a;
    if (opt.next === 'complete' || !NODE_MAP[opt.next]) {
      done = opt.next === 'complete';
      break;
    }
    node = opt.next;
    path.push(node);
  }
  return { path, keep, done };
}

export function applyOp(state: RoomState, op: Op): RoomState {
  const s: RoomState = { ...state, answers: { ...state.answers }, path: [...state.path] };
  const now = Date.now();
  switch (op.t) {
    case 'answer': {
      const node = NODE_MAP[op.nodeId];
      const opt = node?.options.find((o) => o.key === op.optionKey);
      if (!node || !opt) return state;
      const prev = s.answers[op.nodeId];
      s.answers[op.nodeId] = {
        optionKey: op.optionKey,
        quote: prev?.quote ?? '',
        note: prev?.note ?? '',
        answeredBy: op.by,
        answeredAt: prev?.answeredAt ?? now,
        updatedAt: now,
      };
      const w = walk(s.answers);
      s.answers = w.keep;
      s.path = w.path;
      s.done = w.done;
      s.cursor = s.path.length - 1;
      s.version++;
      return s;
    }
    case 'field': {
      const prev = s.answers[op.nodeId];
      const rec: AnswerRec = prev ?? {
        optionKey: '',
        quote: '',
        note: '',
        answeredBy: op.by,
        answeredAt: now,
        updatedAt: now,
      };
      s.answers[op.nodeId] = { ...rec, [op.field]: op.value, updatedAt: now };
      s.version++;
      return s;
    }
    case 'back':
      if (s.cursor > 0) {
        s.cursor--;
        s.version++;
      }
      return s;
    case 'fwd':
      if (s.cursor < s.path.length - 1) {
        s.cursor++;
        s.version++;
      }
      return s;
    case 'jump': {
      const idx = s.path.indexOf(op.nodeId);
      if (idx >= 0 && idx !== s.cursor) {
        s.cursor = idx;
        s.version++;
      }
      return s;
    }
    case 'finish':
      if (!s.done) {
        s.done = true;
        s.version++;
      }
      return s;
    case 'reopen':
      if (s.done) {
        s.done = false;
        s.version++;
      }
      return s;
    default:
      return state;
  }
}

const LS_KEY = (id: string) => `ac-room-${id}`;
const LS_LAST = 'ac-last-room';

export function saveRoom(state: RoomState) {
  try {
    localStorage.setItem(LS_KEY(state.roomId), JSON.stringify(state));
    localStorage.setItem(LS_LAST, state.roomId);
  } catch {
    /* storage unavailable */
  }
}

export function loadRoom(roomId: string): RoomState | null {
  try {
    const raw = localStorage.getItem(LS_KEY(roomId));
    return raw ? (JSON.parse(raw) as RoomState) : null;
  } catch {
    return null;
  }
}

export function lastRoomId(): string | null {
  try {
    return localStorage.getItem(LS_LAST);
  } catch {
    return null;
  }
}

export function deleteRoomLocal(roomId: string) {
  try {
    localStorage.removeItem(LS_KEY(roomId));
    if (localStorage.getItem(LS_LAST) === roomId) localStorage.removeItem(LS_LAST);
  } catch {
    /* noop */
  }
}

export function genRoomId(): string {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  let s = '';
  for (const b of arr) s += abc[b % abc.length];
  return s;
}
