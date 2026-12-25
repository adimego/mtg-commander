import { lookupHandler } from './handlers';
/** Runtime bodies for Popular Batch 3 scripts (kinds prefixed 'b3:'). Replay-safe via api.once / api.ask. */
import type { Card, Game, Player } from '../../engine';
import { putStackCopy, applyCopyPlus, millCount, putInGy,
  addCounters, addDelayed, copyStackEvent, CARDS, castNowStep, changeControl, cmc, createToken, ctr, ctl, def, dealDamage, destroy,
  discardCard, draw, emit, enter, exileCard, findCard, gainLife, isType, isTypeOrSub, locate, log, loseLife, moveCard,
  opponents, pay, phaseOut, validSlot, power, rand, sacrifice, shuffle, subtypes, toughness, winGame, becomeCopy,
} from '../../engine';
import type { FrcApi } from './frc';
import type { TokenSpec } from '../../types';
import { nm, allBf } from '../kit';
import { p4bSearchPool } from '../../rules/p4b';
import { poolAdd } from '../../rules/mana-prov';

export function tgt(g: Game, ctx: FrcApi['ctx'], i = 0): Card | undefined {
  const t = ctx.item.targets?.[i] ?? (i === 0 ? ctx.item.target : undefined);
  if (t?.card !== undefined) return findCard(g, t.card) ?? locate(g, t.card)?.c;
  return undefined;
}
export function tgtCards(g: Game, ctx: FrcApi['ctx']): Card[] {
  return (ctx.item.targets ?? []).flatMap(t => t?.card !== undefined ? [findCard(g, t.card) ?? locate(g, t.card)?.c] : []).filter((c): c is Card => !!c);
}
export function srcOf(g: Game, ctx: FrcApi['ctx']) { return findCard(g, ctx.item.sourceUid); }
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const INSECT: TokenSpec = { name: 'Insect', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Insect'] };
export const SPIRIT: TokenSpec = { name: 'Spirit', p: 1, t: 1, colors: [], types: ['Creature'], sub: ['Spirit'] };
export const GOBLIN: TokenSpec = { name: 'Goblin', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Goblin'] };
export const isLandCard = (c: Card) => isType(c, 'Land');
export const isNonland = (c: Card) => !isType(c, 'Land');

export function milled(g: Game, pid: number, n: number): Card[] {
  const p = g.players[pid]; const k = Math.min(millCount(g, pid, n), p.library.length);
  const cs = p.library.splice(p.library.length - k, k).reverse();
  for (const c of cs) putInGy(g, c, 'library');
  if (cs.length) log(g, `${p.name} mills ${cs.map(nm).join(', ')}.`);
  return cs;
}
export function pickCards(api: FrcApi, k: string, pid: number, cards: Card[], min: number, max: number, zone: string, text: string): Card[] {
  if (!cards.length || max <= 0) return [];
  const a = api.ask<number[]>(api.key + k, { pid, kind: 'pick', cards, min, max, zone, text });
  return a.map(u => cards.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, max);
}
export function yes(api: FrcApi, k: string, pid: number, text: string): boolean {
  return api.ask<boolean>(api.key + k, { pid, kind: 'may', text });
}
export function choosePlayer(api: FrcApi, k: string, pid: number, players: number[], text: string): number | undefined {
  if (!players.length) return undefined;
  if (players.length === 1) return players[0];
  return api.ask<number>(api.key + k, { pid, kind: 'player', players, text });
}
/** Search pid's library for up to n cards matching pred; returns the chosen cards (removed from library). Emits the search event. */
export function searchLib(api: FrcApi, k: string, pid: number, pred: (c: Card) => boolean, n: number, text: string): Card[] {
  const { g } = api; const p = g.players[pid];
  emit(g, 'searchLib', { player: pid });
  const lib = p4bSearchPool(g, pid, pid, p.library.filter(pred), api.ctx.ans, api.key + k);
  const cs = pickCards(api, k, pid, lib, 0, Math.min(n, lib.length), 'library', text);
  p.library = p.library.filter(x => !cs.includes(x));
  return cs;
}
export function tokenCopy(g: Game, pid: number, t: Card, o: { addSub?: string[]; kw?: string[]; pt?: { p: number; t: number }; addTypes?: string[] } = {}): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t);
  const d = { ...base, id: `${base.id}#b3${g.nextUid++}`, legendary: base.legendary };
  if (o.addSub) d.sub = [...new Set([...(base.sub ?? []), ...o.addSub])];
  if (o.addTypes) d.types = [...new Set([...(base.types ?? []), ...o.addTypes])];
  if (o.kw) d.keywords = [...new Set([...(base.keywords ?? []), ...o.kw])];
  if (o.pt) { d.power = o.pt.p; d.toughness = o.pt.t; }
  d.token = true;
  CARDS[d.id] = d;
  return createToken(g, pid, d.id);
}
/** Make a copy card of c (a copy of a card, CR 707.12) in pid's exile, then offer to cast it for free. Uncast copies cease to exist. */
export function castCardCopy(api: FrcApi, k: string, pid: number, c: Card, free: boolean, limitMv?: number): boolean {
  const { g, ctx } = api;
  const ck = `copy:${k}`;
  if (!(ck in ctx.ans)) {
    const cp: Card = { uid: g.nextUid++, id: c.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0, isCopy: true };
    g.players[pid].exile.push(cp);
    ctx.ans[ck] = cp.uid;
  }
  const cp = locate(g, ctx.ans[ck] as number)?.c;
  if (!cp) return false;
  if (limitMv !== undefined && cmc(def(cp)) > limitMv) { dropCopy(g, cp); return false; }
  const cast = castNowStep(g, ctx, api.key + ':cast:' + k, pid, cp, free);
  if (!cast && locate(g, cp.uid)?.zone === 'exile') dropCopy(g, cp);
  return cast;
}
export function dropCopy(g: Game, cp: Card) { for (const p of g.players) p.exile = p.exile.filter(x => x !== cp); }

export function runB3Impl(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e; void ask;
  const h = lookupHandler('b3-run', kind);
    return h ? h(api, kind) : false;
  return true;
}

export function exileSelf(api: FrcApi) {
  const self = api.ctx.item.card;
  api.once('exileSelf', () => { if (!self) return; const l = locate(api.g, self.uid); if (l && l.zone !== 'exile') { moveCard(api.g, self, 'exile'); log(api.g, `${nm(self)} is exiled.`); } });
}
/** Chain of Vapor copy: cast a copy controlled by `pid`. */
export function castCardCopyAs(api: FrcApi, k: string, pid: number, c: Card) { castCardCopy(api, k, pid, c, true); }
export const STAGE_ABILITY = { label: "Become a copy of target land, except it has this ability", mana: { generic: 2 }, tap: true, tslots: [{ who: 'perm' as const, f: { types: ['Land'] } }], effects: [{ op: 'script', kind: 'b3:stageCopy' }] };
void INSECT; void isTypeOrSub; void phaseOut;

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, createToken, rand, loseLife, opponents, draw, shuffle, enter, def, cmc, isType, nm, changeControl, findCard, moveCard, pay, locate, power, dealDamage, addCounters, exileCard, gainLife, subtypes, CARDS, toughness, addDelayed, destroy, ctl, poolAdd, applyCopyPlus, copyStackEvent, putStackCopy, winGame, sacrifice, becomeCopy, discardCard, allBf, castNowStep, putInGy, ctr, validSlot };
export type { FrcApi, Card };
