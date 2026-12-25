/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/eoc-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Leftover Oracle scripts for Edge of Eternities Commander. Keys must match classify() unparsed lines. */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, s: Static) => { (d.statics ??= []).push(s); };

export const LANDER: TokenSpec = { name: 'Lander', colors: [], types: ['Artifact'], preset: 'Lander' };
export const BEAST: TokenSpec = { name: 'Beast', p: 4, t: 4, colors: ['G'], types: ['Creature'], sub: ['Beast'] };
export const INSECT: TokenSpec = { name: 'Insect', p: 1, t: 1, colors: ['B'], types: ['Creature'], sub: ['Insect'], kws: ['flying'] };
export const GNOME: TokenSpec = { name: 'Gnome', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Gnome'] };
export const ANY: TSlot = { who: 'any', harm: true };
export const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
export const OTHER_CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'], other: true }, opt: true };
export const ARTIFACT: TSlot = { who: 'perm', f: { types: ['Artifact'] } };
export const OTHER_ARTIFACT: TSlot = { who: 'perm', f: { types: ['Artifact'], other: true }, opt: true };
export const PERM: TSlot = { who: 'perm' };
export const GY_ART: TSlot = { who: 'card', f: { types: ['Artifact'] }, zoneOwner: 'you' };
export const GY_LAND: TSlot = { who: 'card', f: { types: ['Land'] }, zoneOwner: 'any', opt: true };
export const YOUR_NONLAND_PERM: Filter = { notTypes: ['Land'], ctrl: 'you' };

export const EOC_SCRIPTS: Record<string, Record<string, Patch>> = {
};

void YOUR_NONLAND_PERM;
void BEAST;
