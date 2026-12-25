/** Registers the hand-written runtime modules with the engine registry (engine cleanup Phase 0, step M2).
 * Order matters: it is the order `scriptOp` used to try the runners in. Importing this module has the side effect
 * of registering; it is imported by scripts.ts (card scripts), the app entry and the vitest setup. */
import { registerScriptRunner, registerEngineHooks } from '../core/registry';
import { runFrc, ensureIncubator } from '../frc';
import { runTrek } from '../trek';
import { runSoc } from '../soc';
import { runFic } from '../fic';
import { runEcc } from '../ecc';
import { runEoc } from '../eoc';
import { runFdc } from '../fdc';
import { runB3 } from '../b3';
import { runB4 } from '../b4';
import { recordActivated } from '../b4d-run';
import { b4gScan, applyB4gLayers } from '../b4g-run';
import { flushZoneBatches } from '../rules/zone-events';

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
