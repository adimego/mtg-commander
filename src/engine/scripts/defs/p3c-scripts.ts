/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/p3c-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Engine cleanup Phase 3c: card scripts for opponent-choice cards (runtime kinds prefixed 'p3c:'). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Cost } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'p3c:' + kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };
export const OPP: TSlot = { who: 'opp' };
export const PLAYER: TSlot = { who: 'player' };

export const P3C_SCRIPTS: Record<string, Record<string, Patch>> = {
};

export type { TriggerDef, Cost, ActAbility };
