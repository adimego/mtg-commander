import { lookupHandler } from './handlers';
/** Runtime for FDC leftover scripts. Replay-safe via api.once / api.ask. */
import type { Card, Game } from '../../engine';
import { putInGy,
  addCounters, addDelayed, canCast, CARDS, cmc, createToken, ctr, ctl, def, dealDamage, destroy,
  discardCard, draw, enter, exileCard, findCard, hasKw, isType, isTypeOrSub, locate, log, moveCard,
  opponents, pay, power, sacrifice, shuffle, toughness,
} from '../../engine';
import type { FrcApi } from './frc';
import type { TokenSpec } from '../../types';
import { nm, allBf, popTop, tgtPl, srcOf, tgtCard as tgt } from '../kit';
import { poolAdd } from '../../rules/mana-prov';

export const ZOMBIE: TokenSpec = { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'] };
export const SPIDER: TokenSpec = { name: 'Spider', p: 1, t: 2, colors: ['G'], types: ['Creature'], sub: ['Spider'], kws: ['reach'] };
export const BEAST: TokenSpec = { name: 'Phyrexian Beast', p: 4, t: 4, colors: ['G'], types: ['Creature'], sub: ['Phyrexian', 'Beast'] };
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };

export function maxLife(g: Game): number { return Math.max(...g.players.filter(p => !p.lost).map(p => p.life)); }
export function coloredPerm(c: Card): boolean { return def(c).colors.length > 0; }

export function runFdcLeftovers(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const h = lookupHandler('fdc-run', kind);
    return h ? h(api, kind) : false;
  return true;
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, createToken, def, isTypeOrSub, power, dealDamage, isType, opponents, ctl, tgt, cmc, sacrifice, shuffle, nm, enter, draw, popTop, destroy, srcOf, discardCard, allBf, putInGy, findCard, moveCard, tgtPl, pay, locate, exileCard, addDelayed, toughness, poolAdd, canCast, ctr, addCounters, hasKw };
export type { FrcApi, Card, Game };
