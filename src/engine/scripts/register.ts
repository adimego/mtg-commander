/** Registers the hand-written runtime modules with the engine registry (engine cleanup Phase 0, step M2).
 * Order matters: it is the order `scriptOp` used to try the runners in. Importing this module has the side effect
 * of registering; it is imported by scripts.ts (card scripts), the app entry and the vitest setup.
 *
 * Engine cleanup Phase 5a: the runtime bodies live in mechanic-grouped modules (./tokens, ./library, ...), reached
 * through the per-origin dispatch tables in ./support (one per former batch module). Kind strings are unchanged. */
import { registerScriptRunner, registerEngineHooks } from '../core/registry';
import type { FrcApi } from '../core/registry';
import { runFrc, ensureIncubator } from './support/frc';
import { runTrek } from './support/trek';
import { runSoc } from './support/soc';
import { runFicLeftovers } from './support/fic-run';
import { runEccLeftovers } from './support/ecc-run';
import { runEocLeftovers } from './support/eoc-run';
import { runFdcLeftovers } from './support/fdc-run';
import { runB3Impl } from './support/b3-run';
import { runB4Impl } from './support/b4-run';
import { runB4dImpl, recordActivated } from './support/b4d-run';
import { runB4eImpl } from './support/b4e-run';
import { runB4fImpl } from './support/b4f-run';
import { runB4gImpl, b4gScan, applyB4gLayers } from './support/b4g-run';
import { runP3cImpl } from './support/p3c-run';
import { runP3dImpl } from './support/p3d-run';
import { runP4bImpl } from './support/p4b-run';
import './tokens';
import './library';
import './graveyard';
import './copies';
import './combat';
import './costs-casting';
import './counters';
import './oneoff';
import { flushZoneBatches } from '../rules/zone-events';

// Former thin wrappers (fic.ts, ecc.ts, eoc.ts, fdc.ts, b3.ts, b4.ts), unchanged in behaviour.
function runFic(kind: string | undefined, api: FrcApi): boolean {
  if (!kind) return false;
  return runFicLeftovers(kind, api);
}
function runEcc(kind: string | undefined, api: FrcApi): boolean {
  if (!kind) return false;
  return runEccLeftovers(kind, api);
}
function runEoc(kind: string | undefined, api: FrcApi): boolean {
  if (!kind) return false;
  return runEocLeftovers(kind, api);
}
function runFdc(kind: string | undefined, api: FrcApi): boolean {
  if (!kind) return false;
  return runFdcLeftovers(kind, api);
}
function runB3(kind: string | undefined, api: FrcApi): boolean {
  if (!kind || !kind.startsWith('b3:')) return false;
  return runB3Impl(kind.slice(3), api);
}
function runB4(kind: string | undefined, api: FrcApi): boolean {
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

registerScriptRunner('frc', runFrc);
registerScriptRunner('trek', runTrek);
registerScriptRunner('soc', runSoc);
registerScriptRunner('fic', runFic);
registerScriptRunner('ecc', runEcc);
registerScriptRunner('eoc', runEoc);
registerScriptRunner('fdc', runFdc);
registerScriptRunner('b3', runB3);
registerScriptRunner('b4', runB4);
registerEngineHooks({ afterEffect: g => { b4gScan(g); flushZoneBatches(g); }, onSba: g => { b4gScan(g); flushZoneBatches(g); }, onLayer: applyB4gLayers, onActivated: recordActivated, incubatorId: ensureIncubator });
