import { lookupHandler } from './handlers';
/** Runtime for SOC leftover scripts. Replay-safe via api.once / api.ask. */
import { p4bSearchPool } from '../../rules/p4b';
import type { Card, CardDef, Effect, Game, TokenSpec } from '../../engine';
import { emit, millCount, putInGy,
  addCounters, becomeCopy, putStackCopy, applyCopyPlus, CARDS, cmc, createToken, ctr, def, dealDamage, draw, enter, exileCard, findCard,
  isPermanentCard, isType, isTypeOrSub, locate, log, loseLife, moveCard, opponents, power, sacrifice, shuffle,
  subtypes, toughness, alive,
} from '../../engine';
import type { FrcApi } from './frc';
import { nm, popTop, srcOf as srcCard, evC, tgtCard as tgt } from '../kit';
import { poolAdd } from '../../rules/mana-prov';

export const INKLING: TokenSpec = { name: 'Inkling', p: 2, t: 1, colors: ['W', 'B'], types: ['Creature'], sub: ['Inkling'], kws: ['flying'] };
export const PEST: TokenSpec = { name: 'Pest', p: 1, t: 1, colors: ['B', 'G'], types: ['Creature'], sub: ['Pest'], ext: { text: 'When this creature dies, you gain 1 life.', triggers: [{ on: 'x', ev: 'dies', subj: 'self', label: 'gain 1 life', effects: [{ op: 'gain', n: 1, pl: 'you' }] }] } };
export const FRACTAL: TokenSpec = { name: 'Fractal', p: 0, t: 0, colors: ['G', 'U'], types: ['Creature'], sub: ['Fractal'] };
export const FOOD: TokenSpec = { name: 'Food', colors: [], types: ['Artifact'], preset: 'Food' };
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const ELEM_UR = (p: number, t: number, kws?: string[]): TokenSpec => ({ name: 'Elemental', p, t, colors: ['U', 'R'], types: ['Creature'], sub: ['Elemental'], kws });

export function evX(ctx: FrcApi['ctx']): number { return ctx.item.x ?? evC(ctx)?.x ?? 0; }
/** Phase 2a: Twinning Staff extras for one copying event of the spell whose card uid is `uid`. */
export function twinPlus(g: Game, ctx: FrcApi['ctx'], uid: number, ctl: number) {
  const orig = g.stack.find(s => s.kind === 'spell' && s.card?.uid === uid);
  if (orig?.card) applyCopyPlus(g, orig, { controller: ctl, ctx, key: `twin:${ctl}:${uid}` });
}
export function copySpell(g: Game, api: FrcApi, uid: number, ctl: number, twin = true) {
  const orig = g.stack.find(s => s.kind === 'spell' && s.card?.uid === uid);
  if (!orig?.card) return;
  api.once(`copy:${ctl}:${uid}:${g.stack.length}`, () => {
    putStackCopy(g, orig, { controller: ctl });
    void twin;
    log(g, `${g.players[ctl].name} copies ${nm(orig.card!)}.`);
  });
}
export function bottomRandom(p: { library: Card[] }, cs: Card[]) {
  for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cs[i], cs[j]] = [cs[j], cs[i]]; }
  p.library.unshift(...cs);
}
export function mayCastFree(api: FrcApi, c: Card, text: string): boolean {
  const { g, me, ask, key } = api;
  const loc = locate(g, c.uid);
  if (!loc) return false;
  return !!ask<boolean>(key + ':cast:' + c.uid, { pid: me, kind: 'may', text });
}
export function delayExileCreated(g: Game, ctx: FrcApi['ctx'], me: number, cs: Card[]) {
  for (const c of cs) (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn - 1, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: `exile ${nm(c)}`, effects: [{ op: 'exileUid', n: c.uid } as Effect] });
}
export function doubleP1(g: Game, c: Card) {
  const n = ctr(c, '+1/+1');
  if (n > 0) { addCounters(g, c, '+1/+1', n); log(g, `${nm(c)} doubles its +1/+1 counters.`); }
}

export function runSocLeftovers(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = srcCard(g, ctx);

  const h = lookupHandler('soc-leftovers-run', kind);
    return h ? h(api, kind) : false;
}

export function hasDecayed(c: Card) { return (def(c).keywords ?? []).includes('decayed') || (c.skw ?? []).includes('decayed') || (c.kw ?? []).includes('decayed'); }

export type Player = Game['players'][number];

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { nm, log, moveCard, locate, tgt, srcCard, def, subtypes, evC, createToken, cmc, findCard, becomeCopy, draw, dealDamage, isType, ctr, exileCard, enter, popTop, loseLife, shuffle, poolAdd, sacrifice, alive, opponents, putInGy, millCount, p4bSearchPool, emit, isPermanentCard, addCounters, toughness, power };
export type { FrcApi, Effect, Card };
