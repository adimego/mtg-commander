/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/ecc-scripts.ts. The card entries moved to the mechanic modules in ../. */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };

export const ELF: TokenSpec = { name: 'Elf Warrior', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Elf', 'Warrior'] };
export const SNAKE: TokenSpec = { name: 'Snake', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Snake'], kws: ['deathtouch'] };
export const ELEMENTAL_RG: TokenSpec = { name: 'Elemental', p: 5, t: 5, colors: ['R', 'G'], types: ['Creature'], sub: ['Elemental'] };
export const ELEMENTAL_W: TokenSpec = { name: 'Elemental', p: 4, t: 4, colors: ['W'], types: ['Creature'], sub: ['Elemental'], kws: ['flying'] };
export const SAPROLING: TokenSpec = { name: 'Saproling', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Saproling'] };
export const RHINO: TokenSpec = { name: 'Rhino Warrior', p: 4, t: 4, colors: ['G'], types: ['Creature'], sub: ['Rhino', 'Warrior'] };
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };

export const GY_CREATURE: TSlot = { who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' };
export const GY_CREATURE_ANY: TSlot = { who: 'card', f: { types: ['Creature'] }, zoneOwner: 'any' };
export const GY_CREATURE_OPP: TSlot = { who: 'card', f: { types: ['Creature'] }, zoneOwner: 'opp' };
export const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };

export const ECC_SCRIPTS: Record<string, Record<string, Patch>> = {
};
