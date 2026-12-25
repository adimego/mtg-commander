/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/p4b-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Engine cleanup Phase 4b: card scripts (runtime kinds prefixed 'p4b:'). */
import type { CardDef, Effect, Static, TriggerDef, TSlot } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string): Effect => ({ op: 'script', kind: 'p4b:' + kind });

export const P4B_SCRIPTS: Record<string, Record<string, Patch>> = {
};

export const NL = { notTypes: ['Land'] };
export const airbendTrig = (tslots: TSlot[], label: string): Patch => d => { (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label, tslots, effects: [S('airbendTargets')] }); };
export const MORE: Record<string, Record<string, Patch>> = {
};
Object.assign(P4B_SCRIPTS, MORE);

export const manyAir = (slot: TSlot, n = 40): TSlot[] => Array.from({ length: n }, () => ({ ...slot, opt: true, grp: 90 }));
export const ALLY = { name: 'Ally', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Ally'] };
export const MORE2: Record<string, Record<string, Patch>> = {
};
Object.assign(P4B_SCRIPTS, MORE2);

export type { TriggerDef, Static, Effect, CardDef };
