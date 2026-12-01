// Session: host-authoritative sync engine over pluggable transports.

import { START_NODE } from './questions';
import { applyOp, deleteRoomLocal, loadRoom, newRoom, saveRoom } from './store';
import {
  BcTransport,
  NtfyTransport,
  NullTransport,
  PeerGuest,
  PeerHost,
  type Transport,
} from './sync';
import type { Envelope, Member, Op, Role, RoomState } from './types';

const topic = (code: string) => `admc-room-${code}`;

export type ConnStatus = 'offline-solo' | 'connecting' | 'open' | 'degraded' | 'no-host';

export class Session {
  role: Role;
  code: string;
  selfId: string;
  selfName: string;
  state: RoomState;
  members: Member[] = [];
  status: ConnStatus = 'connecting';
  deleted = false;
  private transports: Transport[] = [];
  private seen = new Set<string>();
  private listeners = new Set<() => void>();
  private timers: number[] = [];
  private gotState = false;

  private constructor(role: Role, code: string, name: string, state: RoomState) {
    this.role = role;
    this.code = code;
    this.selfName = name;
    this.state = state;
    this.selfId = Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  private static localOk() {
    return !new URLSearchParams(location.search).has('nolocal');
  }

  static createHost(code: string, hostName: string): Session {
    const prev = loadRoom(code);
    const s = new Session('host', code, hostName, prev ?? newRoom(code, hostName));
    s.state.hostName = hostName;
    const ts: Transport[] = [new PeerHost(code), new NtfyTransport(topic(code))];
    if (Session.localOk()) ts.push(new BcTransport(topic(code), s.selfId));
    s.attach(ts);
    s.heartbeat();
    return s;
  }

  static createSolo(code: string, name: string): Session {
    const prev = loadRoom(code);
    const s = new Session('solo', code, name, prev ?? newRoom(code, name));
    s.status = 'offline-solo';
    s.attach([new NullTransport()]);
    return s;
  }

  static join(code: string, name: string): Session {
    const prev = loadRoom(code);
    const s = new Session(
      'guest',
      code,
      name,
      prev ?? {
        roomId: code,
        createdAt: Date.now(),
        path: [START_NODE],
        cursor: 0,
        answers: {},
        version: -1,
        hostName: '',
        done: false,
      },
    );
    const ts: Transport[] = [new PeerGuest(code)];
    if (Session.localOk()) ts.push(new BcTransport(topic(code), s.selfId));
    s.attach(ts);
    // If peer doesn't deliver state quickly, add ntfy in parallel (host listens on both).
    s.timers.push(
      window.setTimeout(() => {
        if (!s.gotState) s.attach([new NtfyTransport(topic(code))]);
      }, 5000),
    );
    // Greet soon after join, retry while no state, then a slow keepalive.
    const greet = () => {
      if (s.deleted) return;
      s.broadcast({ k: 'hello', from: s.selfId, name: s.selfName, role: 'guest' });
      if (!s.gotState) {
        s.status = 'no-host';
        s.emit();
      }
    };
    s.timers.push(window.setTimeout(greet, 1500));
    s.timers.push(
      window.setInterval(() => {
        if (!s.gotState) greet();
      }, 6000),
      window.setInterval(greet, 30000),
    );
    return s;
  }

  private attach(ts: Transport[]) {
    for (const t of ts) {
      t.onMessage = (env) => this.handle(t, env);
      t.onStatus = () => this.refreshStatus();
      this.transports.push(t);
    }
    this.refreshStatus();
  }

  private refreshStatus() {
    if (this.role === 'solo') this.status = 'offline-solo';
    else if (this.role === 'host') this.status = 'open';
    else if (!this.gotState) this.status = 'connecting';
    this.emit();
  }

  private broadcast(env: Envelope) {
    env.mid = Math.random().toString(36).slice(2);
    for (const t of this.transports) {
      try {
        t.send(env);
      } catch {
        /* transport down */
      }
    }
  }

  private membersList(): Member[] {
    return [...this.members];
  }

  private handle(t: Transport, env: Envelope) {
    if (env.mid) {
      if (this.seen.has(env.mid)) return;
      this.seen.add(env.mid);
      if (this.seen.size > 5000) this.seen.clear();
    }
    if (env.from === this.selfId) return;
    if (this.role === 'host') this.hostHandle(t, env);
    else if (this.role === 'guest') this.guestHandle(env);
  }

  private hostHandle(_t: Transport, env: Envelope) {
    switch (env.k) {
      case 'op': {
        // Guests may only contribute quotes/notes; navigation and
        // answer selection stay host-only to avoid path conflicts.
        if (env.op.t !== 'field') break;
        const next = applyOp(this.state, env.op);
        if (next !== this.state) {
          this.state = next;
          saveRoom(this.state);
          this.pushState();
        }
        break;
      }
      case 'hello':
      case 'ping': {
        const name = env.k === 'hello' ? env.name : env.name;
        const m = this.members.find((x) => x.id === env.from);
        if (m) m.lastSeen = Date.now();
        else this.members.push({ id: env.from, name, role: 'guest', lastSeen: Date.now() });
        this.members = this.members.filter((x) => Date.now() - x.lastSeen < 5 * 60_000);
        if (env.k === 'hello') this.pushState();
        this.emit();
        break;
      }
      default:
        break;
    }
  }

  private guestHandle(env: Envelope) {
    switch (env.k) {
      case 'state': {
        if (env.state.version >= this.state.version) {
          this.state = env.state;
          this.applyPendingFields();
          if (env.members) this.members = env.members;
          this.gotState = true;
          this.status = 'open';
          saveRoom(this.state);
          this.emit();
        }
        break;
      }
      case 'deleted':
        this.deleted = true;
        deleteRoomLocal(this.code);
        this.emit();
        break;
      default:
        break;
    }
  }

  private pushState() {
    this.broadcast({
      k: 'state',
      from: this.selfId,
      state: this.state,
      members: [{ id: this.selfId, name: this.selfName, role: 'host', lastSeen: Date.now() }, ...this.membersList()],
    });
    this.emit();
  }

  private heartbeat() {
    this.timers.push(
      window.setInterval(() => {
        this.members = this.members.filter((x) => Date.now() - x.lastSeen < 5 * 60_000);
        this.pushState();
      }, 30000),
    );
  }

  /** Host/solo: apply locally + broadcast. Guest: send op to host. */
  sendOp(op: Op) {
    if (this.role === 'guest') {
      this.broadcast({ k: 'op', from: this.selfId, op });
      return;
    }
    const next = applyOp(this.state, op);
    if (next !== this.state) {
      this.state = next;
      saveRoom(this.state);
      this.pushState();
    }
  }

  // Guest-side optimistic field values not yet confirmed in a host broadcast.
  private pendingFields: { nodeId: string; field: 'quote' | 'note'; value: string; at: number }[] = [];

  private applyPendingFields() {
    const now = Date.now();
    this.pendingFields = this.pendingFields.filter((p) => {
      if (now - p.at > 60_000) return false;
      const cur = this.state.answers[p.nodeId]?.[p.field];
      if (cur === p.value) return false; // host confirmed it
      // Re-apply locally so the user's text isn't lost to an older broadcast.
      const prev = this.state.answers[p.nodeId];
      this.state = {
        ...this.state,
        answers: {
          ...this.state.answers,
          [p.nodeId]: {
            optionKey: prev?.optionKey ?? '',
            quote: prev?.quote ?? '',
            note: prev?.note ?? '',
            answeredBy: prev?.answeredBy ?? this.selfName,
            answeredAt: prev?.answeredAt ?? now,
            updatedAt: now,
            [p.field]: p.value,
          },
        },
      };
      return true;
    });
  }

  /** Guests may optimistically apply field ops locally for instant feedback. */
  sendField(nodeId: string, field: 'quote' | 'note', value: string) {
    const op: Op = { t: 'field', nodeId, field, value, by: this.selfName };
    if (this.role === 'guest') {
      this.pendingFields.push({ nodeId, field, value, at: Date.now() });
      this.applyPendingFields();
      this.broadcast({ k: 'op', from: this.selfId, op });
      this.emit();
      return;
    }
    this.sendOp(op);
  }

  deleteRoom() {
    if (this.role === 'host') this.broadcast({ k: 'deleted', from: this.selfId });
    deleteRoomLocal(this.code);
    this.deleted = true;
    this.emit();
  }

  onUpdate(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  private emit() {
    for (const cb of this.listeners) cb();
  }

  close() {
    for (const t of this.transports) t.close();
    for (const id of this.timers) {
      clearInterval(id);
      clearTimeout(id);
    }
    this.timers = [];
  }
}
