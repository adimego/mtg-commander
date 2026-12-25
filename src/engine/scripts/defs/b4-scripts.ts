/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/b4-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Popular Batch 4: hand-written rules for exact Oracle lines in ranks 1,001–2,000 the generic compiler can't express.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import { B4E_SCRIPTS } from './b4e-scripts';
import { B4F_SCRIPTS } from './b4f-scripts';
import { B4G_SCRIPTS } from './b4g-scripts';
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, ActAbility, Static, Cost, Modes } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4:' + kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
export const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
export const cost = (generic: number, cols: Partial<Cost> = {}): Cost => ({ generic, ...cols });
export const modal = (d: CardDef, m: Modes) => { d.spell = { effects: [], modes: m }; };
/** Fill in spree / pawprint mode i (the generic compiler left a placeholder with this mode's label). */
export const mode = (d: CardDef, i: number, md: { effects: Effect[]; tslots?: TSlot[]; label?: string }) => {
  const l = d.spell?.modes?.list; if (!l?.[i]) throw new Error(`b4: no mode ${i} on ${d.name}`);
  l[i] = { ...l[i], ...md, tslots: md.tslots ?? [] };
};

export const SPAWN: TokenSpec = { name: 'Eldrazi Spawn', p: 0, t: 1, colors: [], types: ['Creature'], sub: ['Eldrazi', 'Spawn'], ext: { text: 'Sacrifice this token: Add {C}.', mana: [{ add: ['C'], sac: true }] } };
export const SCION: TokenSpec = { name: 'Eldrazi Scion', p: 1, t: 1, colors: [], types: ['Creature'], sub: ['Eldrazi', 'Scion'], ext: { text: 'Sacrifice this token: Add {C}.', mana: [{ add: ['C'], sac: true }] } };
export const KOMA_COIL: TokenSpec = { name: "Koma's Coil", p: 3, t: 3, colors: ['U'], types: ['Creature'], sub: ['Serpent'] };
export const SQUIRREL: TokenSpec = { name: 'Squirrel', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Squirrel'] };
export const THOPTER: TokenSpec = { name: 'Thopter', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Thopter'], kws: ['flying'] };
export const FOOD: TokenSpec = { name: 'Food', colors: [], types: ['Artifact'], preset: 'Food' };
export const KRAKEN: TokenSpec = { name: 'Kraken', p: 8, t: 8, colors: ['U'], types: ['Creature'], sub: ['Kraken'] };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };
export const spellT = spell;
export const YOUR_CREATURES = { all: { ctrl: 'you' as const, types: ['Creature'] } };

export const B4_SCRIPTS: Record<string, Record<string, Patch>> = {
};

// ======================= Popular Batch 4d: copies, search and look-at-top =======================
export const D = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4d:' + kind, ...extra });
export const YOUR_CREATURE_T: TSlot = { who: 'perm', f: { types: ['Creature'], ctrl: 'you' }, harm: false };
export const B4D_SCRIPTS: Record<string, Record<string, Patch>> = {
};
for (const [k, v] of Object.entries(B4D_SCRIPTS)) B4_SCRIPTS[k] = { ...(B4_SCRIPTS[k] ?? {}), ...v };

void st; void cost;

for (const [k, v] of Object.entries(B4E_SCRIPTS)) B4_SCRIPTS[k] = { ...(B4_SCRIPTS[k] ?? {}), ...v };

for (const [k, v] of Object.entries(B4F_SCRIPTS)) B4_SCRIPTS[k] = { ...(B4_SCRIPTS[k] ?? {}), ...v };

for (const [k, v] of Object.entries(B4G_SCRIPTS)) B4_SCRIPTS[k] = { ...(B4_SCRIPTS[k] ?? {}), ...v };

export type { TSlot, Effect, CardDef };
