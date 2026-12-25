import { lookupHandler } from './handlers';
/** Runtime for ECC leftover scripts. Replay-safe via api.once / api.ask. */
import type { Card, Game } from '../../engine';
import {
  addCounters, addDelayed, amt, CARDS, castNowStep, changeControl, cmc, createToken, ctr, def, dealDamage,
  draw, enter, exileCard, findCard, isPermanentCard, isType, isTypeOrSub, layer, locate, log, loseLife, moveCard,
  opponents, pay, power, sacrifice, shuffle, toughness,
} from '../../engine';
import type { FrcApi } from './frc';
import { nm, allBf, popTop, tgtPl, srcOf, evC, tgtCard as tgt } from '../kit';
import { poolAdd } from '../../rules/mana-prov';

export function totalCtrs(c: Card): number {
  return Object.values(c.counters ?? c.lastCtrs ?? {}).reduce((s, n) => s + (n > 0 ? n : 0), 0);
}

export function runEccLeftovers(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const h = lookupHandler('ecc-run', kind);
    return h ? h(api, kind) : false;
  return true;
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { nm, addDelayed, log, enter, def, isTypeOrSub, evC, sacrifice, pay, findCard, createToken, isType, tgtPl, draw, power, allBf, opponents, shuffle, popTop, srcOf, loseLife, locate, cmc, moveCard, isPermanentCard, tgt, exileCard, castNowStep, poolAdd, addCounters, changeControl, dealDamage, amt, layer, toughness };
export type { Card, FrcApi };
