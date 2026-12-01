export type Role = 'host' | 'guest' | 'solo';
export type Lang = 'zh' | 'ru';

export interface AnswerRec {
  optionKey: string;
  quote: string; // teacher's original words
  note: string; // supplementary note
  answeredBy: string; // display name
  answeredAt: number;
  updatedAt: number;
}

export interface RoomState {
  roomId: string;
  createdAt: number;
  path: string[]; // reachable node chain, path[0] = START_NODE
  cursor: number; // index into path = currently displayed node
  answers: Record<string, AnswerRec>;
  version: number; // bumped by host on each change
  hostName: string;
  done: boolean;
}

export type Op =
  | { t: 'answer'; nodeId: string; optionKey: string; by: string }
  | { t: 'field'; nodeId: string; field: 'quote' | 'note'; value: string; by: string }
  | { t: 'back'; by: string }
  | { t: 'fwd'; by: string }
  | { t: 'jump'; nodeId: string; by: string }
  | { t: 'finish'; by: string }
  | { t: 'reopen'; by: string };

export type Envelope =
  | { k: 'op'; from: string; mid?: string; op: Op }
  | { k: 'state'; from: string; mid?: string; state: RoomState; members?: Member[] }
  | { k: 'hello'; from: string; mid?: string; name: string; role: Role }
  | { k: 'ping'; from: string; mid?: string; name: string }
  | { k: 'deleted'; from: string; mid?: string };

export interface Member {
  id: string;
  name: string;
  role: Role;
  lastSeen: number;
}
