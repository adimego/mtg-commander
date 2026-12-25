import { lookupHandler } from './handlers';
/** Runtime bodies for Popular Batch 4 scripts (kinds prefixed 'b4:'). Replay-safe via api.once / api.ask. */
import type { Card, Game } from '../../engine';
import { proliferateChoose, opponents, power, subtypes, layer,
  changeControl, planPayment, pay,
  addCounters, addPlayerCounters, COLORS, cmc, createToken, ctl, dealDamage, def, destroy, discardCard, draw, emit, findCard, gainLife, isType, locate, log, loseLife, moveCard, refPlayers, sacrifice, shuffle,
} from '../../engine';
import type { FrcApi } from './frc';
import type { TokenSpec } from '../../types';
import { milled, pickCards, tgt, yes } from './b3-run';
import { addTempRepl } from '../../replacements';
import { nm, allBf } from '../kit';
import { poolAdd } from '../../rules/mana-prov';

export const frontFaceSafe = (c: Card) => { if (c.face) { c.id = c.face; delete c.face; } };
export const MARIT_LAGE: TokenSpec = { name: 'Marit Lage', legendary: true, p: 20, t: 20, colors: ['B'], types: ['Creature'], sub: ['Avatar'], kws: ['flying', 'indestructible'] };
export const SOLDIER: TokenSpec = { name: 'Human Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Human', 'Soldier'] };
export const OGRE: TokenSpec = { name: 'Ogre', p: 3, t: 3, colors: ['R'], types: ['Creature'], sub: ['Ogre'] };
export const SPIDER: TokenSpec = { name: 'Spider', p: 2, t: 2, colors: ['G'], types: ['Creature'], sub: ['Spider'], kws: ['reach'] };
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const COMBAT_STEPS = ['beginCombat', 'attackers', 'blockers', 'firstStrike', 'damage', 'endCombat'];
export const playerTarget = (api: FrcApi): number | undefined => (api.ctx.item.targets ?? []).find(t => t?.player !== undefined)?.player;

export function runB4Impl(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key; void createToken;
  const h = lookupHandler('b4-run', kind);
    return h ? h(api, kind) : false;
  void ctl;
  return true;
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { nm, log, findCard, tgt, createToken, isType, pay, yes, planPayment, ctl, moveCard, pickCards, milled, emit, draw, addTempRepl, allBf, shuffle, opponents, locate, def, cmc, poolAdd, COLORS, power, layer, subtypes, addCounters, destroy, dealDamage, proliferateChoose, addPlayerCounters, sacrifice, changeControl, gainLife, refPlayers, loseLife, discardCard };
export type { FrcApi, Card };
