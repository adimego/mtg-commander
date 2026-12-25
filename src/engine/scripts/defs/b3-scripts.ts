/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/b3-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Popular Batch 3: hand-written rules for exact Oracle lines in the top 1,000 the generic compiler can't express.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static, Cost } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b3:' + kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
export const mana = (d: CardDef, m: NonNullable<CardDef['mana']>[number]) => { (d.mana ??= []).push(m); };
export const many = (slot: TSlot, n = 16): TSlot[] => Array.from({ length: n }, () => ({ ...slot, opt: true, grp: 90 }));
export const cost = (generic: number, cols: Partial<Cost> = {}): Cost => ({ generic, ...cols });

export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const YOUR_CREATURES: Filter = { types: ['Creature'], ctrl: 'you' };
export const LANDFALL = { ev: 'etb', subj: 'any' as const, f: { ctrl: 'you' as const, types: ['Land'] } };

export const STAGE_COPY: ActAbility = { label: "Become a copy of target land, except it has this ability", mana: cost(2), tap: true, tslots: [{ who: 'perm', f: { types: ['Land'] } }], effects: [S('stageCopy')] };

export const B3_SCRIPTS: Record<string, Record<string, Patch>> = {
};

export type { Filter, TSlot, Static, Effect };
