// Transport layer: real-time sync between two phones.
// Primary: PeerJS public cloud (WebRTC DataChannel, no account needed).
// Fallback: ntfy.sh public topic (HTTP POST + SSE, no account needed).
// Same-device: BroadcastChannel (for testing and local multi-tab).

import Peer from 'peerjs';
import type { DataConnection } from 'peerjs';
import type { Envelope } from './types';

export type TStatus = 'connecting' | 'open' | 'degraded' | 'closed';

export interface Transport {
  name: string;
  send(env: Envelope): void;
  onMessage: ((env: Envelope) => void) | null;
  onStatus: ((s: TStatus, detail?: string) => void) | null;
  close(): void;
}

const CHUNK_BYTES = 2600; // ntfy.sh message limit is ~4KB; stay under it

function encodeBytes(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}
function decodeBytes(b: Uint8Array): string {
  return new TextDecoder().decode(b);
}

async function compress(s: string): Promise<string> {
  try {
    const cs = new CompressionStream('deflate-raw');
    const stream = new Blob([s]).stream().pipeThrough(cs);
    const buf = await new Response(stream).arrayBuffer();
    return 'z:' + btoa(String.fromCharCode(...new Uint8Array(buf)));
  } catch {
    return 'r:' + s;
  }
}
async function decompress(s: string): Promise<string> {
  if (s.startsWith('z:')) {
    const bin = Uint8Array.from(atob(s.slice(2)), (c) => c.charCodeAt(0));
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([bin]).stream().pipeThrough(ds);
    return await new Response(stream).text();
  }
  return s.slice(2);
}

// ---------- chunking helpers for message-based transports ----------
type ChunkMsg = { c: string; i: number; n: number; d: string } | { c: string; i: number; n: number; d: string } | Envelope;

export class Chunker {
  private parts = new Map<string, { n: number; data: string[] }>();
  // Split an already-stringified payload into chunk frames if needed.
  frames(payload: string): string[] {
    const bytes = encodeBytes(payload);
    if (bytes.length <= CHUNK_BYTES) return [payload];
    const total = Math.ceil(bytes.length / CHUNK_BYTES);
    const id = Math.random().toString(36).slice(2, 10);
    const frames: string[] = [];
    for (let i = 0; i < total; i++) {
      const slice = bytes.slice(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES);
      frames.push(JSON.stringify({ c: id, i, n: total, d: btoa(String.fromCharCode(...slice)) }));
    }
    return frames;
  }
  // Returns a complete payload string or null if more chunks pending.
  feed(raw: string): string | null {
    let obj: ChunkMsg;
    try {
      obj = JSON.parse(raw);
    } catch {
      return raw; // packed payload (z:/r: prefixed), not a chunk frame
    }
    if (obj && typeof obj === 'object' && 'c' in obj && 'd' in obj && typeof obj.c === 'string') {
      const e = this.parts.get(obj.c) ?? { n: obj.n, data: new Array(obj.n).fill('') };
      e.data[obj.i] = obj.d;
      this.parts.set(obj.c, e);
      if (e.data.every((x) => x !== '')) {
        this.parts.delete(obj.c);
        const joined = e.data.join('');
        const bytes = Uint8Array.from(atob(joined), (ch) => ch.charCodeAt(0));
        return decodeBytes(bytes);
      }
      return null;
    }
    return raw; // whole envelope, no chunking
  }
}

// ---------- ntfy.sh transport ----------
export class NtfyTransport implements Transport {
  name = 'ntfy';
  onMessage: ((env: Envelope) => void) | null = null;
  onStatus: ((s: TStatus, d?: string) => void) | null = null;
  private topic: string;
  private es: EventSource | null = null;
  private chunker = new Chunker();
  private closed = false;
  private retry = 0;

  constructor(topic: string) {
    this.topic = topic;
    this.connect();
  }
  private connect() {
    if (this.closed) return;
    this.onStatus?.(this.retry ? 'degraded' : 'connecting', 'ntfy');
    try {
      this.es = new EventSource(`https://ntfy.sh/${this.topic}/sse`);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.es.onopen = () => {
      this.retry = 0;
      this.onStatus?.('open', 'ntfy');
    };
    this.es.onerror = () => {
      this.es?.close();
      this.scheduleRetry();
    };
    this.es.onmessage = async (ev) => {
      try {
        const outer = JSON.parse(ev.data);
        if (outer.event !== 'message') return;
        const packed = this.chunker.feed(String(outer.message ?? ''));
        if (!packed) return;
        const env = JSON.parse(await decompress(packed)) as Envelope;
        this.onMessage?.(env);
      } catch {
        /* bad frame */
      }
    };
  }
  private scheduleRetry() {
    if (this.closed) return;
    this.retry++;
    this.onStatus?.(this.retry > 3 ? 'closed' : 'degraded', 'ntfy');
    if (this.retry <= 8) setTimeout(() => this.connect(), Math.min(20000, 1000 * this.retry));
  }
  send(env: Envelope) {
    compress(JSON.stringify(env)).then((packed) => {
      for (const frame of this.chunker.frames(packed)) {
        void fetch(`https://ntfy.sh/${this.topic}`, {
          method: 'POST',
          body: frame,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }).catch(() => this.onStatus?.('degraded', 'ntfy-send'));
      }
    });
  }
  close() {
    this.closed = true;
    this.es?.close();
    this.onStatus?.('closed');
  }
}

// ---------- PeerJS transport (host side: accepts many conns) ----------
const peerId = (code: string) => `admc-${code}`;

export class PeerHost implements Transport {
  name = 'peer';
  onMessage: ((env: Envelope) => void) | null = null;
  onStatus: ((s: TStatus, d?: string) => void) | null = null;
  private peer: Peer;
  private conns = new Set<DataConnection>();
  private closed = false;

  constructor(code: string, onConn?: (open: boolean) => void) {
    this.peer = new Peer(peerId(code), { debug: 0 });
    this.peer.on('open', () => this.onStatus?.('open', 'peer'));
    this.peer.on('connection', (c) => {
      c.on('open', () => {
        this.conns.add(c);
        onConn?.(true);
      });
      c.on('data', (d) => {
        try {
          this.onMessage?.(d as Envelope);
        } catch {
          /* bad frame */
        }
      });
      c.on('close', () => {
        this.conns.delete(c);
        onConn?.(false);
      });
      c.on('error', () => this.conns.delete(c));
    });
    this.peer.on('error', (e) => {
      if (this.closed) return;
      const t = String(e.type);
      if (t === 'unavailable-id' || t === 'network' || t === 'server-error' || t === 'socket-error') {
        this.onStatus?.('degraded', `peer:${t}`);
      }
    });
    this.peer.on('disconnected', () => {
      if (this.closed) return;
      this.onStatus?.('degraded', 'peer-reconnect');
      try {
        this.peer.reconnect();
      } catch {
        /* noop */
      }
    });
  }
  send(env: Envelope) {
    for (const c of this.conns) {
      try {
        c.send(env);
      } catch {
        this.conns.delete(c);
      }
    }
  }
  close() {
    this.closed = true;
    this.conns.clear();
    this.peer.destroy();
    this.onStatus?.('closed');
  }
}

export class PeerGuest implements Transport {
  name = 'peer';
  onMessage: ((env: Envelope) => void) | null = null;
  onStatus: ((s: TStatus, d?: string) => void) | null = null;
  private peer: Peer;
  private conn: DataConnection | null = null;
  private closed = false;

  constructor(code: string) {
    this.onStatus?.('connecting', 'peer');
    this.peer = new Peer({ debug: 0 });
    this.peer.on('open', () => {
      const c = this.peer.connect(peerId(code), { reliable: true });
      this.conn = c;
      c.on('open', () => this.onStatus?.('open', 'peer'));
      c.on('data', (d) => {
        try {
          this.onMessage?.(d as Envelope);
        } catch {
          /* bad frame */
        }
      });
      c.on('close', () => {
        if (!this.closed) this.onStatus?.('degraded', 'peer-conn-closed');
      });
      c.on('error', () => this.onStatus?.('degraded', 'peer-conn-err'));
    });
    this.peer.on('error', (e) => {
      if (this.closed) return;
      this.onStatus?.('degraded', `peer:${String(e.type)}`);
    });
    this.peer.on('disconnected', () => {
      if (this.closed) return;
      try {
        this.peer.reconnect();
      } catch {
        /* noop */
      }
    });
  }
  send(env: Envelope) {
    try {
      this.conn?.send(env);
    } catch {
      this.onStatus?.('degraded', 'peer-send');
    }
  }
  close() {
    this.closed = true;
    this.peer.destroy();
    this.onStatus?.('closed');
  }
}

// ---------- BroadcastChannel (same-device tabs; also used for tests) ----------
export class BcTransport implements Transport {
  name = 'bc';
  onMessage: ((env: Envelope) => void) | null = null;
  onStatus: ((s: TStatus, d?: string) => void) | null = null;
  private bc: BroadcastChannel;
  private self: string;
  constructor(topic: string, self: string) {
    this.bc = new BroadcastChannel(topic);
    this.self = self;
    this.bc.onmessage = (e) => {
      const env = e.data as Envelope & { _self?: string };
      if (env._self === this.self) return;
      this.onMessage?.(env as Envelope);
    };
    queueMicrotask(() => this.onStatus?.('open', 'bc'));
  }
  send(env: Envelope) {
    this.bc.postMessage({ ...env, _self: this.self });
  }
  close() {
    this.bc.close();
    this.onStatus?.('closed');
  }
}

// ---------- Null transport (solo offline mode) ----------
export class NullTransport implements Transport {
  name = 'local';
  onMessage: ((env: Envelope) => void) | null = null;
  onStatus: ((s: TStatus, d?: string) => void) | null = null;
  constructor() {
    queueMicrotask(() => this.onStatus?.('open', 'local'));
  }
  send() {
    /* solo mode */
  }
  close() {
    this.onStatus?.('closed');
  }
}

