/** Phase 5a: lookup table for hand-written runtime bodies that now live in the mechanic modules.
 *
 * Mechanic modules import the per-origin support modules (for their helpers) and register their bodies here when
 * they are evaluated. Support modules only read this table when a script runs, so the import cycle
 * support -> mechanic -> support never observes an uninitialised handler. `scripts/register.ts` imports every
 * mechanic module before any game can run. */
import type { FrcApi } from '../../core/registry';

export type Handler = (api: FrcApi, kind: string) => boolean;
const table: Record<string, Record<string, Handler>> = {};

/** Register bodies for one origin runner, keyed by the kind as that runner sees it (prefix already stripped). */
export function registerHandlers(origin: string, handlers: Record<string, Handler>) {
  table[origin] = { ...(table[origin] ?? {}), ...handlers };
}
export function lookupHandler(origin: string, kind: string | undefined): Handler | undefined {
  return kind === undefined ? undefined : table[origin]?.[kind];
}
