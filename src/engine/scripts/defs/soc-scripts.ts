/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/soc-scripts.ts. The card entries moved to the mechanic modules in ../. */
/** Exact Oracle patches for Secrets of Strixhaven Commander cards the generic compiler couldn't fully parse. */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, Cond } from '../../types';
import { SOC_LEFTOVERS } from './soc-leftovers';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const YOUR_CREATURES: Filter = { types: ['Creature'], ctrl: 'you' };
export const classN = (n: number): Cond => ({ k: 'ctrGE', kind: 'class', n });

export const CONTRACT: TokenSpec = {
  name: 'Contract', colors: ['W'], types: ['Enchantment'], sub: ['Aura'],
  ext: {
    text: 'Whenever enchanted creature attacks, it gets +2/+0 until end of turn if it\'s attacking one of your opponents. Otherwise, its controller loses 2 life.',
    triggers: [{ on: 'x', ev: 'attacks', subj: 'attached', label: 'Contract', effects: [S('contractAtk')] }],
  },
};

export const SOC_SCRIPTS: Record<string, Record<string, Patch>> = {
};


Object.assign(SOC_SCRIPTS, SOC_LEFTOVERS);

export type { TSlot, Effect };
