/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/fic-leftovers.ts. The card entries moved to the mechanic modules in ../. */
/** Remaining FIC leftover scripts (exact unparsed keys, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static } from '../../types';
import { S, T, trig, spell, abil, st, HERO, MOOGLE, REBEL, SOLDIER, TREASURE, ZOMBIE } from './fic-scripts';

export type Patch = (d: CardDef) => void;
export const C: Filter = { types: ['Creature'], ctrl: 'you' };
export const EQ: Filter = { anyType: ['Equipment'], ctrl: 'you' };
export const SPIRIT: TokenSpec = { name: 'Spirit', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Spirit'], kws: ['flying'] };
export const WIZARD: TokenSpec = { name: 'Wizard', p: 0, t: 1, colors: ['B'], types: ['Creature'], sub: ['Wizard'], ext: { text: 'Whenever you cast a noncreature spell, this creature deals 1 damage to each opponent.', triggers: [{ on: 'x', ev: 'cast', pl: 'you', filter: 'noncreature', label: '1 damage to each opponent', effects: [{ op: 'damage', n: 1, pl: 'opps' }] }] } };
export const BLACKJACK: TokenSpec = { name: 'The Blackjack', p: 3, t: 3, colors: [], types: ['Artifact'], sub: ['Vehicle'], kws: ['flying'], legendary: true, ext: { text: 'Crew 2', abilities: [{ label: 'Crew 2', crew: 2, effects: [] }] } };

export const FIC_LEFTOVERS: Record<string, Record<string, Patch>> = {


};

export { TREASURE, T, trig, S, spell, REBEL, abil, st, SOLDIER };
export type { TSlot };
