/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/b4g-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Popular Batch 4g: hand-written rules for the second half of group O.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Static } from '../../types';

export type Patch = (d: CardDef) => void;
export const E = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4g:' + kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, ...(tslots ? { tslots } : {}) }; };
export const cost = (generic: number, c: Record<string, number> = {}) => ({ generic, ...c });

export const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
export const PLAYER: TSlot = { who: 'player' };
export const sword = (a: string, b: string): Patch => d => st(d, { who: 'attached', p: 2, t: 2, k: 'pt' }, { who: 'attached', kws: [`protection from ${a}`, `protection from ${b}`], k: 'kw' });

export const B4G_SCRIPTS: Record<string, Record<string, Patch>> = {
};

export type { CardDef };
