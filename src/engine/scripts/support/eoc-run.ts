import { lookupHandler } from './handlers';
/** Runtime for EOC leftover scripts. Replay-safe via api.once / api.ask. */
import { p4bSearchPool } from '../../rules/p4b';
import type { Card, Game } from '../../engine';
import { emit, putInGy,
  addCounters, addDelayed, amt, CARDS, cmc, createToken, ctr, ctl, def, dealDamage, draw, enter, exileCard,
  findCard, isType, layer, locate, log, loseLife, moveCard, opponents, pay, phaseOut, power, sacrifice,
  shuffle,
} from '../../engine';
import type { FrcApi } from './frc';
import type { CardDef, Color } from '../../types';
import { nm, allBf, popTop, tgtPl, srcOf, evC, tgtCard as tgt } from '../kit';

export function totalCtrs(c: Card): number {
  return Object.values(c.counters ?? {}).reduce((s, n) => s + (n > 0 ? n : 0), 0);
}

export function runEocLeftovers(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const h = lookupHandler('eoc-run', kind);
    return h ? h(api, kind) : false;
  return true;
}

void evC;

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, createToken, evC, srcOf, isType, addCounters, def, cmc, nm, popTop, sacrifice, draw, loseLife, opponents, shuffle, enter, p4bSearchPool, emit, moveCard, locate, dealDamage, tgtPl, tgt, ctl, allBf, findCard, CARDS, putInGy, pay, amt, layer, addDelayed, phaseOut };
export type { Color, FrcApi, Card, CardDef };
