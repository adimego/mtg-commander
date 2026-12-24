/** Script runtime registry and engine hook registry (engine cleanup Phase 0, step M1/M2).
 *
 * engine.ts used to import the hand-written runtime modules (frc, trek, soc, fic, ecc, eoc, fdc, b3, b4, b4d-run, b4g-run),
 * and those modules import engine.ts, which made an import cycle. Now engine.ts only reads this registry, and
 * `../scripts/register.ts` fills it in. The registry imports only types, so there is no runtime cycle.
 *
 * Runners are kept in registration order, which `register.ts` sets to the old dispatch order in `scriptOp`. */
import type { Effect } from '../types';
import type { Game, Player, ResCtx, StackItem } from '../state-types';

/** Runtime context handed to hand-written script bodies (defined here so the registry does not depend on a run module). */
export interface FrcApi {
  g: Game; ctx: ResCtx; e: Effect; key: string; me: number; P: Player; srcName: string;
  once: (k: string, f: () => void) => void;
  ask: <T>(k: string, d: { pid: number; kind: string; text: string } & Record<string, unknown>) => T;
}

export type ScriptRunner = (kind: string | undefined, api: FrcApi) => boolean;

const runners: { name: string; run: ScriptRunner }[] = [];
/** Register a runtime for hand-written script kinds. Registering the same name again replaces it (hot reload safe). */
export function registerScriptRunner(name: string, run: ScriptRunner) {
  const i = runners.findIndex(r => r.name === name);
  if (i >= 0) runners[i] = { name, run }; else runners.push({ name, run });
}
/** Registered runners, in dispatch order. */
export function scriptRunners(): readonly { name: string; run: ScriptRunner }[] { return runners; }

export interface EngineHooks {
  /** after each resolved effect and at state-based actions (Batch 4g zone snapshot scan) */
  afterEffect?: (g: Game) => void;
  onSba?: (g: Game) => void;
  /** end of layer() (Batch 4g name-specific continuous effects) */
  onLayer?: (g: Game) => void;
  /** when an activated ability goes on the stack */
  onActivated?: (g: Game, item: StackItem) => void;
  /** incubator token id for incubate */
  incubatorId?: () => string;
}
const hooks: EngineHooks = {};
export function registerEngineHooks(h: EngineHooks) { Object.assign(hooks, h); }
export function engineHooks(): Readonly<EngineHooks> { return hooks; }
