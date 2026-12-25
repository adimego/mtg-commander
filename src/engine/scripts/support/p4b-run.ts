import { lookupHandler } from './handlers';
/** Engine cleanup Phase 4b runtime (kinds prefixed 'p4b:'). */
import type { Card, Game } from '../../engine';
import { CARDS, addPlayerCounters, createToken, def, exileCard, findCard, frontFace, isType, locate, log, moveCard } from '../../engine';
import type { FrcApi } from '../../core/registry';

export const creaturesOnBf = (g: Game) => g.players.flatMap(p => p.battlefield).filter(c => isType(c, 'Creature'));

/** Exile a permanent; if it ends up in exile (tokens cease to exist), it is airbent. */
export function p4bAirbend(g: Game, c: Card): void {
  exileCard(g, c);
  if (!c.token && g.players.some(q => q.exile.includes(c))) { c.p4bAirbend = true; log(g, `${def(c).name} is airbent (its owner may cast it from exile for {2}).`); }
}

export function runP4bImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, once } = api;
  const h = lookupHandler('p4b-run', kind);
    return h ? h(api, kind) : false;
  return false;
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, CARDS, moveCard, exileCard, findCard, frontFace, def, addPlayerCounters, locate, createToken };
export type { FrcApi, Card };
