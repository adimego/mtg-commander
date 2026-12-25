/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/p3d-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Engine cleanup Phase 3d: card scripts for small mechanics (runtime kinds prefixed 'p3d:'). */
import type { CardDef, Effect, TriggerDef, Static, ActAbility } from '../../types';

export type Patch = (d: CardDef) => void;
export const S = (kind: string): Effect => ({ op: 'script', kind: 'p3d:' + kind });
export const T = (ev: string, kind: string, p3dEnc: TriggerDef['p3dEnc'], label: string, extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label, effects: [S(kind)], p3dEnc, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const stat = (d: CardDef, ...ss: Static[]) => { (d.statics ??= []).push(...ss); };

export const ATTACKED = 'whenever enchanted player is attacked, ';
export const boast = (label: string, kind: string, extra: Partial<ActAbility> = {}) => (d: CardDef) => { (d.abilities ??= []).push({ label, p3dBoast: true, effects: [S(kind)], ...extra }); };
export const P3D_BOAST: Record<string, Record<string, Patch>> = {
};
export const P3D_SCRIPTS: Record<string, Record<string, Patch>> = {
};

export type { Static };
