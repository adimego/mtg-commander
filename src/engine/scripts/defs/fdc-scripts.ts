/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/fdc-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Leftover Oracle scripts for Foundations Commander. Keys must match classify() unparsed lines. */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static, Cost } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, s: Static) => { (d.statics ??= []).push(s); };
export const mana = (d: CardDef, m: NonNullable<CardDef['mana']>[number]) => { (d.mana ??= []).push(m); };

export const ZOMBIE: TokenSpec = { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'] };
export const ANGEL: TokenSpec = { name: 'Angel', p: 4, t: 4, colors: ['W'], types: ['Creature'], sub: ['Angel'], kws: ['flying'] };
export const SPIDER: TokenSpec = { name: 'Spider', p: 1, t: 2, colors: ['G'], types: ['Creature'], sub: ['Spider'], kws: ['reach'] };
export const BEAST: TokenSpec = { name: 'Phyrexian Beast', p: 4, t: 4, colors: ['G'], types: ['Creature'], sub: ['Phyrexian', 'Beast'] };
export const DRAGON: TokenSpec = { name: 'Dragon', p: 4, t: 4, colors: ['R'], types: ['Creature'], sub: ['Dragon'], kws: ['flying'] };
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const ANY: TSlot = { who: 'any', harm: true };
export const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
export const YOUR_CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'], ctrl: 'you' } };
export const OPP_CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true };
export const NONLAND: TSlot = { who: 'perm', f: { notTypes: ['Land'] }, harm: true };
export const ATTACKER: TSlot = { who: 'perm', f: { types: ['Creature'], attacking: true } };
export const GY_CREATURE: TSlot = { who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' };
export const YOUR_ART: Filter = { types: ['Artifact'], ctrl: 'you' };
export const eachOpp = (f: Filter, opt = true): TSlot[] => [0, 1, 2].map(i => ({ who: 'perm' as const, f, opt, oppIdx: i, harm: true }));

export const FDC_SCRIPTS: Record<string, Record<string, Patch>> = {
};

export type { Static };
