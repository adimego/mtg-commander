/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/b4f-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Popular Batch 4f: hand-written rules for unique cards (first half of group O by rank).
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Static } from '../../types';

export type Patch = (d: CardDef) => void;
export const E = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4f:' + kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };

export const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
export const YOUR_CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'], ctrl: 'you' } };
export const ANY: TSlot = { who: 'any', harm: true };
export const GY_CREATURE: TSlot = { who: 'card', f: { types: ['Creature'] }, zoneOwner: 'any' };

export const B4F_SCRIPTS: Record<string, Record<string, Patch>> = {

};
