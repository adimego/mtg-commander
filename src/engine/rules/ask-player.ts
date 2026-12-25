import type { FrcApi } from '../core/registry';
import type { Decision } from '../state-types';

type Body = { pid: number; kind: string; text: string } & Record<string, unknown>;

/**
 * Engine cleanup Phase 3c: shared opponent-choice prompt.
 * Asks player `d.pid` (the controller or another player, human or AI). A human player, including a second
 * human sharing the screen, gets the normal decision dialog addressed to them; an AI player uses `ai`
 * when given, otherwise the generic AI decision. Answers are stored in the resolution context, so the
 * question is asked once and replays reuse the answer.
 * `hidden` marks choices made from hidden information (a library search, a hand), so the UI puts up a
 * pass-the-device curtain before showing the choice to a human other than the local player.
 */
export function askPlayer<T>(api: FrcApi, k: string, d: Body, ai?: () => T, hidden = false): T {
  const key = api.key + k;
  const body = { ...d, p3cBy: d.pid, ...(hidden ? { p3cHidden: true } : {}) };
  if (key in api.ctx.ans) return api.ctx.ans[key] as T;
  if (!api.g.players[d.pid].human && ai) { const a = ai(); api.ctx.ans[key] = a; return a; }
  return api.ask<T>(k, body);
}
export type { Decision };
