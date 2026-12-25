import { lookupHandler } from './handlers';
/** Engine cleanup Phase 3d: small mechanics (Curses / enchant player, boast, bestow, conditional flash, attach any number). Runtime bodies (kinds prefixed 'p3d:'). */
import { p4bSearchPool } from '../../rules/p4b';
import type { Card, Game } from '../../engine';
import { addCounters, becomeCopy, cmc, createToken, def, pay, ctl, dealDamage, draw, emit, enter, findCard, gainLife, hasKw, hasPStatic, isType, locate, log, loseLife, moveCard, opponents, planPayment, protFromSrc, sacrifice, shuffle, subtypes } from '../../engine';
import { validSlot } from '../../rules/targeting';
import { askPlayer } from '../../rules/ask-player';
import type { FrcApi } from '../../core/registry';
import type { TokenSpec } from '../../types';
import { mill, nm } from '../kit';

export const GOLD: TokenSpec = { name: 'Gold', colors: [], types: ['Artifact'], sub: ['Gold'], preset: 'Gold' };
export const INSECT: TokenSpec = { name: 'Insect', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Insect'] };
export const ZOMBIE: TokenSpec = { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'], kws: ['decayed'] };

/** Players (other than the Curse's controller) who attacked the enchanted player in this attack. */
export function attackingOpponents(g: Game, me: number, ep: number): number[] {
  return opponents(g, me).map(o => o.id).filter(pid => g.players[pid].battlefield.some(c => c.attacking === ep));
}

export function runP3dImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
  const h = lookupHandler('p3d-run', kind);
    return h ? h(api, kind) : false;
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { ctl, emit, nm, log, findCard, moveCard, isType, locate, sacrifice, askPlayer, validSlot, protFromSrc, subtypes, def, draw, gainLife, createToken, loseLife, mill, addCounters, shuffle, p4bSearchPool, cmc, opponents, hasPStatic, dealDamage, becomeCopy, pay, planPayment };
export type { FrcApi, Card };
