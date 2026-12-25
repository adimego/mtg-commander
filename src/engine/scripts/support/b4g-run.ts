import { lookupHandler } from './handlers';
/** Runtime bodies for Popular Batch 4g scripts (kinds prefixed 'b4g:'). Replay-safe via api.once / api.ask. */
import { p4bSearchPool } from '../../rules/p4b';
import type { FrcApi } from './frc';
import {
  CARDS, addCounters, addDelayed, changeControl, checkState, cmc, createToken, ctr, ctl, dealDamage, def, destroy, discardCard,
  draw, exileCard, findCard, gainLife, hasKw, isCommander, isType, isTypeOrSub, layer, locate, log, loseLife, moveCard, nextTs, opponents, pay, planPayment,
  power, rand, sacrifice, shuffle, subtypes, toughness, emit, phaseOut, winGame, proliferateChoose, castNowStep, isPermanentCard, maxHandSize,
} from '../../engine';
import { addTempRepl } from '../../replacements';
import type { Card, Game, Target, Pending } from '../../engine';
import type { CardDef, TokenSpec, Effect } from '../../types';
import { nm, yes, ownerOf, pname, creaturesOf, mill, pick, choose, isHistoric, nextEnd } from '../kit';
import { retFromExile, putFromHand, tokenCopy as copyToken } from '../primitives';
import { poolAdd } from '../../rules/mana-prov';

export const all = (g: Game) => g.players.flatMap(p => p.battlefield);
export const tgt = (api: FrcApi, i = 0): Target | undefined => api.ctx.item.targets?.[i] ?? (i === 0 ? api.ctx.item.target : undefined);
export const tgtCard = (api: FrcApi, i = 0): Card | undefined => { const t = tgt(api, i); return t?.card !== undefined ? (findCard(api.g, t.card) ?? locate(api.g, t.card)?.c) : undefined; };
export const tgtPlayer = (api: FrcApi, i = 0): number | undefined => { const t = tgt(api, i); if (!t) return undefined; if (t.player !== undefined) return t.player; const c = t.card !== undefined ? findCard(api.g, t.card) : undefined; return c ? ctl(c) : undefined; };
export const bf = (g: Game, pid: number) => g.players[pid].battlefield;
export const allCreatures = (g: Game) => all(g).filter(c => isType(c, 'Creature'));
export const src = (api: FrcApi) => findCard(api.g, api.ctx.item.sourceUid) ?? locate(api.g, api.ctx.item.sourceUid)?.c;
export const ev = (api: FrcApi) => api.ctx.item.evCard;
export const drawnThis = (g: Game, pid: number) => { const d = g.players[pid].drawn; return d && d.turn === g.turn ? d.n : 0; };
export const landsOf = (g: Game, pid: number) => bf(g, pid).filter(c => isType(c, 'Land'));
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const S = (kind: string, extra: Record<string, unknown> = {}) => ({ op: 'script', kind: 'b4g:' + kind, ...extra }) as Effect;

/** delayed "at the beginning of the next end step" */
/** return an exiled card to the battlefield (under ctl if given) */
/** put a card from hand onto the battlefield (optionally tapped) */

/** token copy of t under pid's control */

// ---------------- scans ----------------
export interface B4gState {
  zones: Record<number, string>; bf: Record<number, number>; copies: number[]; gyLeave: Record<number, Card[]>; gyEnter: Record<number, { c: Card; from: string }[]>;
  landsIn: Record<number, { turn: number; n: number }>; desc: Record<number, number>; exBf: Card[]; init?: boolean;
}
export const ZONES = ['hand', 'library', 'graveyard', 'exile', 'command'] as const;
export function snapshot(g: Game) {
  const zones: Record<number, string> = {}; const bfz: Record<number, number> = {};
  for (const p of g.players) {
    for (const c of p.battlefield) { zones[c.uid] = 'battlefield'; bfz[c.uid] = p.id; }
    for (const z of ZONES) for (const c of p[z]) zones[c.uid] = z;
  }
  for (const it of g.stack) if (it.card) zones[it.card.uid] = 'stack';
  return { zones, bfz };
}
/** Tokens and copies that left the battlefield cease to exist; they never reach exile. */
export function b4gScan(g: Game) {
  if (!g.started) return;
  const st: B4gState = (g.b4g ??= { zones: {}, bf: {}, copies: [], gyLeave: {}, gyEnter: {}, landsIn: {}, desc: {}, exBf: [] });
  const now = snapshot(g);
 
  if (st.init) {
    const useGy = g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gGyLeave')));
    const useLib = g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gLibGy')));
    const useEx = g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gExBf')));
    for (const p of g.players) {
      // graveyard departures / arrivals
      for (const [uidS, z] of Object.entries(st.zones)) {
        const uid = +uidS; if (z !== 'graveyard') continue;
        const nz = now.zones[uid]; if (nz === 'graveyard') continue;
        const c = locate(g, uid)?.c; if (!c) continue;
        // whose graveyard: owner
        (st.gyLeave[ownerOf(c)] ??= []).push(c);
      }
      for (const c of p.graveyard) {
        const pz = st.zones[c.uid];
        (st.gyEnter[p.id] ??= []).push({ c, from: pz });
        if (isPermanentCard(def(c))) st.desc[p.id] = g.turn;
      }
      void useGy; void useLib;
    }
    if (useEx) for (const [uidS, ctlId] of Object.entries(st.bf)) {
      const uid = +uidS; if (now.zones[uid] !== 'exile') continue;
      const c = locate(g, uid)?.c; if (c && isType(c, 'Creature')) st.exBf.push(c);
    }
    // lands that entered under a player's control
    for (const [uidS, pid] of Object.entries(now.bfz)) {
      const uid = +uidS; if (st.bf[uid] !== undefined) continue;
      const c = findCard(g, uid); if (!c || !isType(c, 'Land')) continue;
      const L = st.landsIn[pid]; st.landsIn[pid] = { turn: g.turn, n: (L && L.turn === g.turn ? L.n : 0) + 1 };
    }
    // spell copies (magecraft)
    if (g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gCopy')))) {
      for (const it of g.stack) if (it.kind === 'spell' && it.card?.isCopy && !st.copies.includes(it.id)) {
        st.copies.push(it.id);
        if (isType(it.card, 'Instant') || isType(it.card, 'Sorcery')) emit(g, 'b4gCopy', { player: it.controller }, it.card);
      }
    }
  }
  // batch graveyard triggers
  for (const [pidS, cs] of Object.entries(st.gyLeave)) {
    const pid = +pidS; st.gyLeave[pid] = [];
    if (cs.length) emitBatch(g, 'b4gGyLeave', pid);
  }
  for (const [pidS, cs] of Object.entries(st.gyEnter)) {
    const pid = +pidS; st.gyEnter[pid] = [];
    const crea = cs.filter(x => x.from === 'library' && isType(x.c, 'Creature'));
    if (crea.length) emitBatch(g, 'b4gLibGy', pid, crea.map(x => x.c));
  }
  for (const c of st.exBf.splice(0)) emit(g, 'b4gExBf', { player: ctl(c) }, c);
  st.zones = now.zones; st.bf = now.bfz; st.init = true;
  st.copies = st.copies.filter(id => g.stack.some(it => it.id === id));
}
export function emitBatch(g: Game, type: string, pid: number, cards?: Card[]) {
  const n0 = g.pending.length;
  emit(g, type, { player: pid }, undefined, undefined);
  if (cards) for (const q of g.pending.slice(n0)) (q as Pending & { b4gCards?: Card[] }).b4gCards = cards;
}

export function applyB4gLayers(g: Game) {
  const all0 = all(g);
  // Thran Power Suit: equipped creature gets +1/+1 for each Aura and Equipment attached to it and has ward {2}.
  for (const eq of all0) if (def(eq).name === 'Thran Power Suit' && eq.attachedTo !== undefined) {
    const h = findCard(g, eq.attachedTo); if (!h) continue;
    const n = all0.filter(x => x.attachedTo === h.uid && (subtypes(def(x)).includes('Aura') || subtypes(def(x)).includes('Equipment'))).length;
    h.sp = (h.sp ?? 0) + n; h.st = (h.st ?? 0) + n; h.eff = { ...def(h), ward: (def(h).ward ?? 0) + 2 };
  }
  // Nighthawk Scavenger: power = 1 + card types among opponents' graveyards
  for (const c of all0) if (def(c).name === 'Nighthawk Scavenger') {
    const T = new Set<string>(); for (const o of opponents(g, ctl(c))) for (const x of o.graveyard) for (const ty of def(x).types) if (ty !== 'Tribal') T.add(ty); else T.add('Kindred');
    c.sp = (c.sp ?? 0) + (1 + T.size) - (def(c).power ?? 0);
  }
  // Brawn: graveyard + Forest
  for (const p of g.players) if (p.graveyard.some(c => def(c).name === 'Brawn') && p.battlefield.some(c => isType(c, 'Land') && subtypes(def(c)).includes('Forest'))) for (const c of creaturesOf(g, p.id)) (c.skw ??= []).push('trample');
  // Jin-Gitaxias: each opponent's maximum hand size reduced by seven
  for (const p of g.players) p.b4gHandMinus = all0.filter(c => def(c).name === 'Jin-Gitaxias, Core Augur' && ctl(c) !== p.id).length * 7;
}
void maxHandSize;

// ---------------- runtime ----------------
export function runB4gImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
  const h = lookupHandler('b4g-run', kind);
    return h ? h(api, kind) : false;
}

export function massacreHit(g: Game, me: number, srcUid: number) {
  for (const c of allCreatures(g)) if (c.uid !== srcUid) { c.pp -= 1; c.pt -= 1; }
  layer(g); log(g, `Each creature other than Massacre Girl gets -1/-1 until end of turn.`);
  void me;
}
export function attackedThisTurn(g: Game, pid: number) { return (g.players[pid].atkN ?? 0) > 0; }
export function canCastNowOk(g: Game, pid: number, c: Card) { void g; void pid; return !isType(c, 'Land'); }
export function flip(c: Card) { const b = CARDS[c.id]?.back; if (!b) return; CARDS[b.id] ??= b; c.face = c.id; c.id = b.id; }
export function runScry(api: FrcApi, n: number) {
  const { g, me, P } = api; const k = Math.min(n, P.library.length); if (!k) return;
  const top = P.library.slice(-k).reverse();
  const a = api.ask<{ top: number[]; away: number[] }>(api.key + ':scry', { pid: me, kind: 'scry', cards: top, mode: 'scry', text: `Scry ${k}.` });
  api.once('scry', () => { for (const c of top) P.library = P.library.filter(x => x !== c); for (const u of [...a.top].reverse()) { const c = top.find(x => x.uid === u); if (c) P.library.push(c); } for (const u of a.away) { const c = top.find(x => x.uid === u); if (c) P.library.unshift(c); } });
}
export function searchBasic(api: FrcApi, k: string, pid: number) {
  const { g } = api; const p = g.players[pid];
  const pool = p4bSearchPool(g, pid, pid, p.library.filter(c => def(c).basic && isType(c, 'Land')), api.ctx.ans, api.key + k);
  if (!pool.length) { shuffle(g, p.library); return; }
  emit(g, 'searchLib', { player: pid });
  const c = pick(api, k, pid, pool, 0, 1, 'library', `Search your library for a basic land card.`)[0];
  api.once('sb' + k, () => { if (c && p.library.includes(c)) { p.library = p.library.filter(x => x !== c); moveCard(g, c, 'battlefield', { ctl: pid, tapped: true }); } shuffle(g, p.library); });
}
export const REPL_RING: TokenSpec = { name: 'Replicated Ring', colors: [], types: ['Artifact'], sub: [], ext: { text: '{T}: Add one mana of any color.', mana: [{ add: ['ANY'] }] } };
export const EVERYWHERE: TokenSpec = { name: 'Everywhere', colors: [], types: ['Land'], sub: ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'] };

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, copyToken, def, isTypeOrSub, isType, pname, createToken, draw, opponents, choose, nm, power, findCard, checkState, destroy, gainLife, putFromHand, pick, yes, mill, discardCard, nextEnd, exileCard, retFromExile, changeControl, ctl, layer, moveCard, locate, sacrifice, cmc, rand, creaturesOf, dealDamage, ownerOf, isCommander, poolAdd, toughness, castNowStep, ctr, addCounters, shuffle, isPermanentCard, pay, planPayment, winGame, loseLife, proliferateChoose, nextTs, subtypes, phaseOut, isHistoric, addTempRepl };
export type { FrcApi, Card, Game };
