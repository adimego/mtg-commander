import { lookupHandler } from './handlers';
/** Exact resolution for Reality Fracture cards the generic compiler can't express. Replay-safe: library moves happen once, then decisions re-read the same cards. */
import type { Card, CardDef, Cost, Effect, Game, Player, ResCtx, Target, TokenSpec } from '../../engine';
import { millCount, putInGy,
  addCounters, becomeCopy, putStackCopy, applyCopyPlus, CARDS, castNowStep, changeControl, cmc, createToken, def, destroy, discardCard, draw, enter,
  exileCard, findCard, gainLife, hasPStatic, isPermanentCard, isType, isTypeOrSub, legalTargets, locate, log, loseLife,
  moveCard, opponents, pay, phaseOut, planPayment, shuffle,
} from '../../engine';

import type { FrcApi } from '../../core/registry';
import { poolAdd } from '../../rules/mana-prov';
export type { FrcApi };
/** Incubator // Phyrexian, the double-faced incubate token. Both faces stay linked so a copy of either face can still transform. */
export const INCUBATOR_ID = 'tok-incubator';
export const PHYREXIAN_ID = 'tok-incubator--back';
export const PHYREXIAN: CardDef = { id: PHYREXIAN_ID, name: 'Phyrexian', types: ['Artifact', 'Creature'], sub: ['Phyrexian'], cost: { generic: 0 }, colors: [], power: 0, toughness: 0, text: '', typeLine: 'Token Artifact Creature — Phyrexian', token: true };
export const INCUBATOR: CardDef = { id: INCUBATOR_ID, name: 'Incubator', types: ['Artifact'], sub: ['Incubator'], cost: { generic: 0 }, colors: [], text: '{2}: Transform this artifact.', typeLine: 'Token Artifact — Incubator', token: true, back: PHYREXIAN, abilities: [{ label: 'Transform', mana: { generic: 2 }, effects: [{ op: 'transform', who: 'self' }] }] };
PHYREXIAN.back = INCUBATOR;
export function ensureIncubator() { CARDS[PHYREXIAN_ID] ??= PHYREXIAN; CARDS[INCUBATOR_ID] ??= INCUBATOR; return INCUBATOR_ID; }
/** How much the caster wants a card. The opponent splits so the better pile is as weak as possible; the caster takes the stronger one. */
export function foilValue(g: Game, pid: number, c: Card): number {
  const d = def(c);
  const lands = g.players[pid].battlefield.filter(x => isType(x, 'Land')).length;
  if (isType(c, 'Land')) return lands < 3 ? 7 : lands < 5 ? 4 : 1;
  const mv = cmc(d);
  let s = mv + 1;
  if (isType(c, 'Creature')) s += (d.power ?? 0) + Math.ceil((d.toughness ?? 0) / 2) + (d.keywords?.length ?? 0);
  if (isType(c, 'Planeswalker')) s += (d.loyalty ?? 0) + 3;
  if (mv <= lands + 1) s += 2;
  return s;
}
export const pileScore = (g: Game, pid: number, cs: Card[]) => cs.reduce((s, c) => s + foilValue(g, pid, c), 0);
/** Partition into two piles that minimize the value of the pile the caster will take. */
export function splitPiles(g: Game, caster: number, cards: Card[]): number[] {
  const sc = cards.map(c => foilValue(g, caster, c));
  const n = cards.length;
  let bestMax = Infinity, bestGap = Infinity, best = 0;
  for (let mask = 0; mask < (1 << n); mask++) {
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) a += sc[i]; else b += sc[i];
    const mx = Math.max(a, b), gap = Math.abs(a - b);
    if (mx < bestMax || (mx === bestMax && gap < bestGap)) { bestMax = mx; bestGap = gap; best = mask; }
  }
  return cards.filter((_, i) => best & (1 << i)).map(c => c.uid);
}
export const HOLD = new WeakMap<Game, Map<string, unknown>>();
export function held<T>(g: Game, key: string, take: () => T): T {
  let m = HOLD.get(g); if (!m) HOLD.set(g, m = new Map());
  if (!m.has(key)) m.set(key, take());
  return m.get(key) as T;
}
export function revealUntil(p: Player, n: number, ok: (c: Card) => boolean): { hits: Card[]; rest: Card[] } {
  const hits: Card[] = []; const rest: Card[] = [];
  while (p.library.length && hits.length < n) { const c = p.library.pop()!; (ok(c) ? hits : rest).push(c); }
  return { hits, rest };
}
export const historicPerm = (c: Card) => isPermanentCard(def(c)) && isTypeOrSub(def(c), 'Historic');
export const MITE: TokenSpec = { name: 'Phyrexian Mite', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Mite'], kws: ['toxic 1', '_cantblock'] };
export const SPIRIT: TokenSpec = { name: 'Spirit', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Spirit'], kws: ['flying'] };
export const SHARK = (x: number): TokenSpec => ({ name: 'Shark', p: Math.max(0, x), t: Math.max(0, x), colors: ['U'], types: ['Creature'], sub: ['Shark'], kws: ['flying'] });
export const GOBLIN: TokenSpec = { name: 'Goblin', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Goblin'] };
export const GINGER: TokenSpec = {
  name: 'Gingerbrute', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Food', 'Golem'], kws: ['haste'], mv: 1,
  ext: { text: "{1}: This creature can't be blocked this turn except by creatures with haste.\n{2}, {T}, Sacrifice this token: You gain 3 life.", abilities: [
    { label: "Can't be blocked this turn except by creatures with haste", mana: { generic: 1 }, effects: [{ op: 'grant', who: 'self', kw: ['_hasteonly'] }] },
    { label: 'Gain 3 life', mana: { generic: 2 }, tap: true, sac: true, effects: [{ op: 'gain', n: 3, pl: 'you' }] },
  ] },
};
export const JACE_TOK: TokenSpec = {
  name: 'Jace', colors: ['U'], types: ['Planeswalker'], sub: ['Jace'],
  ext: { text: '−1: Surveil 1.\n−3: Draw a card.', abilities: [
    { label: '−1: Surveil 1', loyalty: -1, sorcery: true, effects: [{ op: 'surveil', n: 1 }] },
    { label: '−3: Draw a card', loyalty: -3, sorcery: true, effects: [{ op: 'draw', n: 1, pl: 'you' }] },
  ] },
};
export const CARD_TYPES = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Land', 'Planeswalker', 'Sorcery'];
export const spellMv = (c: Card) => cmc(def(c)) + (c.x ?? 0) * (CARDS[c.face ?? c.id]?.cost.x ?? def(c).cost.x ?? 0);
export const typesOf = (c: Card) => CARD_TYPES.filter(t => def(c).types.includes(t));
export function delayEnd(g: Game, ctx: ResCtx, label: string, effects: Effect[]) {
  (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: ctx.item.controller, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label, effects });
}
export function exileYours(g: Game, pid: number): number {
  const cs = g.players[pid].battlefield.filter(c => isType(c, 'Creature'));
  for (const c of [...cs]) exileCard(g, c);
  return cs.length;
}
export function dropCreatures(g: Game, pid: number, hits: Card[], rest: Card[]) {
  const p = g.players[pid];
  for (const c of hits) enter(g, c, pid, {});
  shuffle(g, rest); p.library.unshift(...rest);
  log(g, `${p.name} puts ${hits.map(c => def(c).name).join(', ') || 'no creatures'} onto the battlefield and shuffles the rest back.`);
}

export function runFrc(kind: string | undefined, a: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
  const h = lookupHandler('frc', kind);
    return h ? h(a, kind!) : false;
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, addCounters, createToken, exileCard, isType, destroy, gainLife, discardCard, draw, findCard, def, shuffle, enter, changeControl, opponents, loseLife, cmc, moveCard, applyCopyPlus, putStackCopy, locate, legalTargets, CARDS, becomeCopy, pay, planPayment, poolAdd, castNowStep, putInGy, millCount, isTypeOrSub, phaseOut };
export type { Card, Target, Cost };
