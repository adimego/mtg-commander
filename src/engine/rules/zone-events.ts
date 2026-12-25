// Phase 2b: single-source batched zone-change events.
// Every zone move is recorded as it happens (moveCard, putInGy, discardCard, enter, and a snapshot diff that
// catches direct zone mutations in scripts). Recorded moves are grouped into simultaneous batches and flushed
// once per effect (afterEffect), at state-based actions, and before triggered abilities are put on the stack.
// "Whenever one or more ..." triggers listen to the batch events below, so each fires once per batch and the
// trigger carries the exact cards of the batch (b4gCards), even when a card left and came back within one effect.
import type { Card, Game, Pending } from '../engine';
import { ctl, emit, findCard, locate, matches, unmarkOnceTrig } from '../engine';
import type { TriggerDef } from '../types';

export interface ZoneMove {
  card: Card;
  from: string;
  to: string;
  /** player who discarded the card */
  discarder?: number;
  /** controller of the permanent before it left the battlefield / after it entered */
  ctlBefore?: number;
  ctlAfter?: number;
  /** the card was played as a land */
  played?: boolean;
}

interface ZState { moves: ZoneMove[]; zones: Record<number, string>; bf: Record<number, number>; init?: boolean; flushing?: boolean }
const ZS = ['hand', 'library', 'graveyard', 'exile', 'command'] as const;

const state = (g: Game): ZState => ((g as Game & { zb?: ZState }).zb ??= { moves: [], zones: {}, bf: {} });

function snapshot(g: Game) {
  const zones: Record<number, string> = {}; const bfz: Record<number, number> = {};
  for (const p of g.players) {
    for (const c of p.battlefield) { zones[c.uid] = 'battlefield'; bfz[c.uid] = p.id; }
    for (const z of ZS) for (const c of p[z]) zones[c.uid] = z;
  }
  for (const it of g.stack) if (it.card) zones[it.card.uid] = 'stack';
  return { zones, bfz };
}

/** Record one zone move. */
export function recordMove(g: Game, m: ZoneMove) {
  if (!g.started) return;
  state(g).moves.push(m);
}

/** Record a discard (the card then goes to the graveyard, or to exile for madness). */
export function recordDiscard(g: Game, c: Card, pid: number) {
  recordMove(g, { card: c, from: 'hand', to: 'discard', discarder: pid });
}

/** Add moves that happened through direct zone mutations since the last snapshot. */
function diffSnapshot(g: Game, st: ZState) {
  const now = snapshot(g);
  if (st.init) {
    const touched = new Set(st.moves.map(m => m.card.uid));
    for (const [uidS, z] of Object.entries(st.zones)) {
      const uid = +uidS; const nz = now.zones[uid];
      if (nz === z || touched.has(uid)) continue;
      const c = locate(g, uid)?.c; if (!c) continue;
      st.moves.push({ card: c, from: z, to: nz ?? 'gone', ctlBefore: st.bf[uid], ctlAfter: now.bfz[uid] });
    }
    for (const [uidS, nz] of Object.entries(now.zones)) {
      const uid = +uidS; if (st.zones[uid] !== undefined || touched.has(uid)) continue;
      const c = locate(g, uid)?.c; if (!c) continue;
      st.moves.push({ card: c, from: 'none', to: nz, ctlAfter: now.bfz[uid] });
    }
  }
  st.zones = now.zones; st.bf = now.bfz; st.init = true;
}

type BatchCard = { c: Card; from: string; to: string; ctl?: number; played?: boolean };

function emitBatch(g: Game, type: string, pid: number, cards: BatchCard[]) {
  if (!cards.length) return;
  const n0 = g.pending.length;
  emit(g, type, { player: pid, amount: cards.length }, undefined, undefined);
  for (const q of g.pending.slice(n0)) {
    const t = q.trig as TriggerDef & { zbFrom?: string[]; zbCtl?: 'you' | 'opp'; zbNotPlayed?: boolean; zbYourTurn?: boolean };
    let cs = cards;
    if (t.zbFrom) cs = cs.filter(x => t.zbFrom!.includes(x.from));
    if (t.zbCtl) cs = cs.filter(x => t.zbCtl === 'you' ? x.ctl === q.controller : x.ctl !== undefined && x.ctl !== q.controller);
    if (t.zbNotPlayed) cs = cs.filter(x => !x.played);
    if (t.zbYourTurn && g.active !== q.controller) cs = [];
    if (t.f) cs = cs.filter(x => matches(g, x.c, t.f, q.controller, q.sourceUid));
    if (!cs.length) { g.pending = g.pending.filter(x => x !== q); if (t.once) { const src = findCard(g, q.sourceUid); if (src) unmarkOnceTrig(src, t, g.turn); } continue; }
    (q as Pending & { b4gCards?: Card[] }).b4gCards = cs.map(x => x.c);
    if (q.event) q.event = { ...q.event, amount: cs.length };
  }
}

/** Group recorded moves into batches and emit the batch events. */
export function flushZoneBatches(g: Game) {
  if (!g.started) return;
  const st = state(g);
  if (st.flushing) return;
  st.flushing = true;
  try {
    diffSnapshot(g, st);
    const moves = st.moves.splice(0);
    if (!moves.length) return;
    const byPlayer = <T>(map: Map<number, T[]>, pid: number, v: T) => { const a = map.get(pid) ?? []; a.push(v); map.set(pid, a); };
    const disc = new Map<number, BatchCard[]>();
    const toGy = new Map<number, BatchCard[]>();
    const leaveGy = new Map<number, BatchCard[]>();
    const enter = new Map<number, BatchCard[]>();
    const toExile = new Map<number, BatchCard[]>();
    for (const m of moves) {
      const c = m.card;
      if (m.to === 'discard') { byPlayer(disc, m.discarder ?? c.owner, { c, from: 'hand', to: 'discard' }); continue; }
      if (m.to === 'graveyard' && m.from !== 'graveyard') byPlayer(toGy, c.owner, { c, from: m.from, to: m.to, ctl: m.ctlBefore });
      if (m.from === 'graveyard' && m.to !== 'graveyard') byPlayer(leaveGy, c.owner, { c, from: m.from, to: m.to });
      if (m.to === 'battlefield' && m.from !== 'battlefield') enter.set(-1, [...(enter.get(-1) ?? []), { c, from: m.from, to: m.to, ctl: m.ctlAfter ?? ctl(c), played: m.played }]);
      if (m.to === 'exile' && m.from !== 'exile') byPlayer(toExile, c.owner, { c, from: m.from, to: m.to });
    }
    for (const [pid, cs] of disc) emitBatch(g, 'zbDiscard', pid, cs);
    if (disc.size) emitBatch(g, 'zbDiscardAny', [...disc.keys()][0], [...disc.values()].flat());
    for (const [pid, cs] of toGy) emitBatch(g, 'zbToGy', pid, cs);
    for (const [pid, cs] of leaveGy) emitBatch(g, 'zbLeaveGy', pid, cs);
    for (const [, cs] of enter) for (const p of g.players) emitBatch(g, 'zbEnter', p.id, cs);
    for (const [pid, cs] of toExile) emitBatch(g, 'zbToExile', pid, cs);
  } finally { st.flushing = false; }
}
