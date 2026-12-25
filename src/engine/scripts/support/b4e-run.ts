import { lookupHandler } from './handlers';
/** Runtime bodies for Popular Batch 4e scripts (kinds prefixed 'b4e:'). Replay-safe via api.once / api.ask. */
import type { FrcApi } from './frc';
import { becomeCopy as _bc, nextTs, layer, power, ctl, def, findCard, locate, log, moveCard, exileCard, destroy, isType, hasKw, addCounters, enter } from '../../engine';
import type { CE } from '../../engine';
import { CARDS } from '../../engine';
import { nm } from '../kit';
void _bc; void enter; void CARDS;


export function runB4eImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, once } = api;
  const h = lookupHandler('b4e-run', kind);
    return h ? h(api, kind) : false;
  return false;
}
void power; void ctl;

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { nm, log, moveCard, locate, exileCard, findCard, hasKw, isType, layer, nextTs, addCounters, destroy };
export type { FrcApi, CE };
