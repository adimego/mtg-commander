/** Runtime for Popular Batch 3 hand-written card scripts. Replay-safe via api.once / api.ask. */
import type { FrcApi } from './frc';
export function runB3(kind: string | undefined, api: FrcApi): boolean {
  if (!kind || !kind.startsWith('b3:')) return false;
  return runB3Impl(kind.slice(3), api);
}
import { runB3Impl } from './b3-run';
