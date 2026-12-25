/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/b4e-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Popular Batch 4e: hand-written rules for granted abilities and type changes.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Static, CEFx } from '../../types';

export type Patch = (d: CardDef) => void;
export const E = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4e:' + kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };

export const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
export const YOUR_CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'], ctrl: 'you' } };
export const TREASURE = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };

/** "When this creature dies, return it to the battlefield tapped under its owner's control …" */
export const diesReturn = (kind: string, extra: Effect[] = [], label = 'return it to the battlefield tapped under its owner\'s control'): CEFx =>
  ({ grant: { triggers: [T('dies', [E(kind), ...extra], { subj: 'self', label })] } });
export const grantEot = (ce: CEFx, who = 't0'): Effect => ({ op: 'becomes', who, until: 'eot', ce });

export const CD_PLAYER_DRAW: TriggerDef = T('combatDamagePlayer', [{ op: 'draw', n: 1 }], { subj: 'self', label: 'draw a card' });

export const B4E_SCRIPTS: Record<string, Record<string, Patch>> = {
};
void YOUR_CREATURE;

export type { Effect, CardDef, Static };
