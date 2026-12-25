import { lookupHandler } from './handlers';
/** Runtime for FIC leftover scripts. Replay-safe via api.once / api.ask. */
import { p4bSearchPool } from '../../rules/p4b';
import type { Card, CardDef, Effect, Game, TokenSpec } from '../../engine';
import { emit, proliferateChoose, millCount, putInGy,
  addCounters, becomeCopy, CARDS, cmc, createToken, ctr, def, dealDamage, draw, enter, exileCard, findCard,
  isType, locate, log, loseLife, moveCard, opponents, power, sacrifice, shuffle,
  alive, changeControl, pay,
} from '../../engine';
import type { FrcApi } from './frc';
import { nm, popTop, tgtPl, srcOf as srcCard, evC } from '../kit';

export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const SOLDIER: TokenSpec = { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] };
export const SPIRIT: TokenSpec = { name: 'Spirit', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Spirit'], kws: ['flying'] };
export const WIZARD: TokenSpec = { name: 'Wizard', p: 0, t: 1, colors: ['B'], types: ['Creature'], sub: ['Wizard'], ext: { text: 'Whenever you cast a noncreature spell, this creature deals 1 damage to each opponent.', triggers: [{ on: 'x', ev: 'cast', pl: 'you', filter: 'noncreature', label: '1 damage to each opponent', effects: [{ op: 'damage', n: 1, pl: 'opps' }] }] } };
export const HERO: TokenSpec = { name: 'Hero', p: 1, t: 1, colors: [], types: ['Creature'], sub: ['Hero'] };

export function tgt(g: Game, ctx: FrcApi['ctx'], i = 0): Card | undefined {
  const t = ctx.item.targets?.[i];
  if (t?.card !== undefined) return findCard(g, t.card) ?? locate(g, t.card)?.c;
  if (t?.player !== undefined) return undefined;
  return undefined;
}
export function evX(ctx: FrcApi['ctx']): number { return ctx.item.x ?? evC(ctx)?.x ?? ctx.item.event?.amount ?? 0; }
export function evPl(ctx: FrcApi['ctx']): number | undefined { return ctx.item.event?.player ?? ctx.item.evCard?.owner; }
export function bf(g: Game) { return g.players.flatMap(p => p.battlefield); }
export function equipped(g: Game, c: Card): boolean {
  return bf(g).some(x => x.attachedTo === c.uid && (def(x).sub ?? []).includes('Equipment'));
}
export function kindsOn(c: Card): string[] { return Object.keys(c.counters ?? {}).filter(k => (c.counters?.[k] ?? 0) > 0); }
export function allCtrs(c: Card): Record<string, number> { return { ...(c.counters ?? {}), ...(c.lastCtrs ?? {}) }; }

export function runFicLeftovers(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;

  const h = lookupHandler('fic-run', kind);
    return h ? h(api, kind) : false;
}

export function lifeLostThisTurn(p: Game['players'][number], g: Game): boolean {
  const r = p as unknown as Record<string, unknown>;
  for (const k of ['lifeLostThisTurn', 'lostLife', 'lostLifeT', 'llT', 'lifeLostT']) {
    const v = r[k];
    if (typeof v === 'number' && (v === g.turn || v > 0) && !(k.endsWith('T') && v !== g.turn && v < 100)) {
      if (k.endsWith('T') || k.endsWith('Turn')) return v === g.turn;
      if (v > 0) return true;
    }
  }
  return !!(p as { lifeLostThisTurn?: number }).lifeLostThisTurn;
}
export function isModified(g: Game, c: Card): boolean {
  if (kindsOn(c).length) return true;
  return bf(g).some(x => x.attachedTo === c.uid);
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { nm, log, createToken, isType, exileCard, opponents, srcCard, def, alive, power, cmc, enter, dealDamage, putInGy, millCount, popTop, draw, tgtPl, shuffle, p4bSearchPool, emit, moveCard, pay, evC, addCounters, sacrifice, locate, loseLife, becomeCopy, changeControl, findCard, ctr, proliferateChoose };
export type { Card, FrcApi, Game, Effect };
