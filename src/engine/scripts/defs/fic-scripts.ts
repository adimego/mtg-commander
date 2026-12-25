/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/fic-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Exact Oracle patches for Final Fantasy Commander leftovers the generic compiler doesn't fully parse. */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static, Modes, Cond, Cost } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...ss: Static[]) => { (d.statics ??= []).push(...ss); };
export const mana = (d: CardDef, m: NonNullable<CardDef['mana']>[number]) => { (d.mana ??= []).push(m); };
export const C: Filter = { types: ['Creature'], ctrl: 'you' };
export const HERO: TokenSpec = { name: 'Hero', p: 1, t: 1, colors: [], types: ['Creature'], sub: ['Hero'] };
export const MOOGLE: TokenSpec = { name: 'Moogle', p: 1, t: 2, colors: ['W'], types: ['Creature'], sub: ['Moogle'], kws: ['lifelink'] };
export const REBEL: TokenSpec = { name: 'Rebel', p: 2, t: 2, colors: ['R'], types: ['Creature'], sub: ['Rebel'] };
export const SOLDIER: TokenSpec = { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] };
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const ZOMBIE: TokenSpec = { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'] };
export const EQ: Filter = { anyType: ['Equipment'], ctrl: 'you' };
export const parseModes = (list: Modes['list'], min = 1, max = 1): Modes => ({ min, max, list });

export const FIC_SCRIPTS: Record<string, Record<string, Patch>> = {



};


export type { TriggerDef };
