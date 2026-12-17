/** Runtime for Popular Batch 4 hand-written card scripts. Replay-safe via api.once / api.ask. */
import type { FrcApi } from './frc';
export function runB4(kind: string | undefined, api: FrcApi): boolean {
  if (!kind || !kind.startsWith('b4:')) return false;
  return runB4Impl(kind.slice(3), api);
}
import { runB4Impl } from './b4-run';
