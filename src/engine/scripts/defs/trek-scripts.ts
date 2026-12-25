/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/trek-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Exact Oracle patches for Star Trek Commander cards the generic compiler couldn't fully parse. */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...ss: Static[]) => { (d.statics ??= []).push(...ss); };
export const YOUR_CREATURES: Filter = { types: ['Creature'], ctrl: 'you' };
export const BORG: TokenSpec = { name: 'Borg', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Borg'] };
export const KLINGON: TokenSpec = { name: 'Klingon Warrior', p: 2, t: 1, colors: ['R'], types: ['Creature'], sub: ['Klingon', 'Warrior'], kws: ['haste'] };
export const TRIBBLE: TokenSpec = { name: 'Tribble', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Tribble'] };
export const ART_CREATURE: Filter = { types: ['Artifact', 'Creature'], ctrl: 'you' };
export const TY_KW: Filter = { anyType: ['Klingon', 'Warrior'] };

export const TREK_SCRIPTS: Record<string, Record<string, Patch>> = {







































































};
