import { lookupHandler } from './handlers';
/** Exact resolution for Secrets of Strixhaven Commander cards the generic compiler can't express. Replay-safe. */
import type { Card, CardDef, Effect, Game, TokenSpec } from '../../engine';
import { millCount, putInGy,
  addCounters, becomeCopy, putStackCopy, applyCopyPlus, CARDS, createToken, def, draw, findCard, isPermanentCard, isType, locate, log, loseLife, moveCard,
  pay, planPayment, power, sacrifice, canBeAttackedPw,
} from '../../engine';
import type { FrcApi } from './frc';
import { runSocLeftovers } from './soc-leftovers-run';
import { nm, srcOf as srcCard } from '../kit';

/** Phase 2a: Twinning Staff extras for one copying event of the spell whose card uid is `uid`. */
export const twinPlus = (g: Game, ctx: FrcApi['ctx'], k: string, uid: number, ctl: number) => {
  const orig = g.stack.find(s => s.kind === 'spell' && s.card?.uid === uid);
  if (orig?.card) applyCopyPlus(g, orig, { controller: ctl, ctx, key: `${k}:${ctl}:${uid}` });
};

export const copyStackSpell = (g: Game, ctx: FrcApi['ctx'], api: FrcApi, uid: number, ctl: number) => {
  const orig = g.stack.find(s => s.kind === 'spell' && s.card?.uid === uid);
  if (!orig?.card) return;
  api.once(`copy:${ctl}:${uid}:${g.stack.length}`, () => {
    putStackCopy(g, orig, { controller: ctl });
    log(g, `${g.players[ctl].name} copies ${nm(orig.card!)}.`);
  });
};

export function runSoc(kind: string | undefined, api: FrcApi): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = srcCard(g, ctx);

  const h = lookupHandler('soc', kind);
  if (h) return h(api, kind);
  return runSocLeftovers(kind, api);
}

export const INKLING: TokenSpec = { name: 'Inkling', p: 2, t: 1, colors: ['W', 'B'], types: ['Creature'], sub: ['Inkling'], kws: ['flying'] };
export const SPIRIT_RW: TokenSpec = { name: 'Spirit', p: 3, t: 2, colors: ['R', 'W'], types: ['Creature'], sub: ['Spirit'] };
export const FRACTAL: TokenSpec = { name: 'Fractal', p: 0, t: 0, colors: ['G', 'U'], types: ['Creature'], sub: ['Fractal'] };
export const ELEMENTAL_UR = (x: number): TokenSpec => ({ name: 'Elemental', p: x, t: x, colors: ['U', 'R'], types: ['Creature'], sub: ['Elemental'], kws: ['flying', 'haste'] });

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { nm, log, createToken, CARDS, def, isType, srcCard, moveCard, putInGy, millCount, sacrifice, canBeAttackedPw, draw, findCard, loseLife, becomeCopy, pay, planPayment, power, addCounters, locate };
export type { CardDef, FrcApi, Card, Effect };
