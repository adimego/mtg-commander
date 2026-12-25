/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/soc-leftovers.ts. The card entries moved to the mechanic modules in ../. */
/** Exact Oracle patches for remaining Secrets of Strixhaven Commander leftovers. */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static, Modes } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...ss: Static[]) => { (d.statics ??= []).push(...ss); };
export const YOUR_CREATURES: Filter = { types: ['Creature'], ctrl: 'you' };

export const INKLING: TokenSpec = { name: 'Inkling', p: 2, t: 1, colors: ['W', 'B'], types: ['Creature'], sub: ['Inkling'], kws: ['flying'] };
export const CAT: TokenSpec = { name: 'Cat', p: 2, t: 2, colors: ['W'], types: ['Creature'], sub: ['Cat'] };
export const PEST: TokenSpec = { name: 'Pest', p: 1, t: 1, colors: ['B', 'G'], types: ['Creature'], sub: ['Pest'], ext: { text: 'When this creature dies, you gain 1 life.', triggers: [{ on: 'x', ev: 'dies', subj: 'self', label: 'gain 1 life', effects: [{ op: 'gain', n: 1, pl: 'you' }] }] } };
export const SPAWN: TokenSpec = { name: 'Eldrazi Spawn', p: 0, t: 1, colors: [], types: ['Creature'], sub: ['Eldrazi', 'Spawn'], ext: { text: 'Sacrifice this creature: Add {C}.', mana: [{ add: ['C'], sac: true }] } };
export const ELEMENTAL: TokenSpec = { name: 'Elemental', p: 3, t: 3, colors: ['U', 'R'], types: ['Creature'], sub: ['Elemental'], kws: ['flying'] };
export const ELEM11: TokenSpec = { name: 'Elemental', p: 1, t: 1, colors: ['U', 'R'], types: ['Creature'], sub: ['Elemental'] };
export const FRACTAL: TokenSpec = { name: 'Fractal', p: 0, t: 0, colors: ['G', 'U'], types: ['Creature'], sub: ['Fractal'] };
export const SPIRIT_RW: TokenSpec = { name: 'Spirit', p: 3, t: 2, colors: ['R', 'W'], types: ['Creature'], sub: ['Spirit'] };
export const BOAR: TokenSpec = { name: 'Boar', p: 2, t: 2, colors: ['G'], types: ['Creature'], sub: ['Boar'] };
export const MYR: TokenSpec = { name: 'Phyrexian Myr', p: 2, t: 1, colors: ['U'], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Myr'] };
export const ZOMBIE: TokenSpec = { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'], kws: ['decayed'] };
export const FOOD: TokenSpec = { name: 'Food', colors: [], types: ['Artifact'], preset: 'Food' };
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };

export const SOC_LEFTOVERS: Record<string, Record<string, Patch>> = {
};

export type { CardDef, Effect, Static };
