import { runB4eImpl } from './b4e-run';
/** Runtime for Popular Batch 4 hand-written card scripts. Replay-safe via api.once / api.ask. */
import type { FrcApi } from './frc';
export function runB4(kind: string | undefined, api: FrcApi): boolean {
  if (kind?.startsWith('p3c:')) return runP3cImpl(kind.slice(4), api);
  if (kind?.startsWith('p3d:')) return runP3dImpl(kind.slice(4), api);
  if (kind?.startsWith('p4b:')) return runP4bImpl(kind.slice(4), api);
  if (kind?.startsWith('b4d:')) return runB4dImpl(kind.slice(4), api);
  if (kind?.startsWith('b4e:')) return runB4eImpl(kind.slice(4), api);
  if (kind?.startsWith('b4f:')) return runB4fImpl(kind.slice(4), api);
  if (kind?.startsWith('b4g:')) return runB4gImpl(kind.slice(4), api);
  if (!kind || !kind.startsWith('b4:')) return false;
  return runB4Impl(kind.slice(3), api);
}
import { runB4Impl } from './b4-run';
import { runB4dImpl } from './b4d-run';
import { runB4fImpl } from './b4f-run';
import { runB4gImpl } from './b4g-run';
import { runP3cImpl } from './p3c-run';
import { runP3dImpl } from './p3d-run';
import { runP4bImpl } from './p4b-run';
