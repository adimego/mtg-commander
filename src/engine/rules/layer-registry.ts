import type { Game } from '../engine';

// ---------------- Phase 2d: continuous-effect layer registry ----------------
// Continuous effects that used to be scattered as inline loops and name-specific patches at the end of layer()
// (Coat of Arms, Mirror Box, Frostcliff Siege, Wonder, applyEocLayers, applyFdcLayers, the Batch 4g onLayer hook)
// are registered here once, each with the CR 613 layer it applies in, and layer() runs them through
// `runLayerEffects`. Effects are applied in registration order within their position in layer(), which is the order layer() ran them before, so
// existing cards keep exactly the same results; the recorded CR layer documents where each effect belongs.

/** CR 613 layers. */
export type CrLayer = 1 | 2 | 3 | 4 | 5 | 6 | '7a' | '7b' | '7c' | '7d' | 'rules';
export const CR_LAYER_ORDER: CrLayer[] = [1, 2, 3, 4, 5, 6, '7a', '7b', '7c', '7d', 'rules'];

export interface LayerEffect {
  name: string;
  /** CR 613 layer this effect applies in ('rules' for game-rule changes such as maximum hand size). */
  layer: CrLayer;
  apply: (g: Game) => void;
  /** Position in layer(): 'a' before the mana/colour bookkeeping, 'b' after it (keeps the original order). */
  phase: 'a' | 'b';
  /** Source permanent uid, when the effect belongs to one object. */
  source?: number;
  /** Timestamp (CR 613.7); ties keep registration order. */
  timestamp?: number;
  /** Duration: static effects last while their source applies; others end at cleanup or on leaving. */
  duration?: 'static' | 'eot' | 'untilLeaves';
}

/** Effects registered at runtime for a specific object (timestamped continuous effects). */
const dynamic: LayerEffect[] = [];
let nextTs = 1;
export function addLayerEffect(e: Omit<LayerEffect, 'timestamp'> & { timestamp?: number }): LayerEffect {
  const r = { duration: 'static' as const, ...e, timestamp: e.timestamp ?? nextTs++ };
  dynamic.push(r); return r;
}
export function removeLayerEffect(e: LayerEffect) { const i = dynamic.indexOf(e); if (i >= 0) dynamic.splice(i, 1); }
export function clearLayerEffects(pred: (e: LayerEffect) => boolean) { for (let i = dynamic.length - 1; i >= 0; i--) if (pred(dynamic[i])) dynamic.splice(i, 1); }

const effects: LayerEffect[] = [];

/** Register a continuous effect. Registering the same name again replaces it (hot reload safe). */
export function registerLayerEffect(e: LayerEffect) {
  const i = effects.findIndex(x => x.name === e.name);
  if (i >= 0) effects[i] = e; else effects.push(e);
}

/** Registered continuous effects, in application order. */
export function layerEffects(): readonly LayerEffect[] { return [...effects, ...dynamic]; }

/** Apply every registered continuous effect. */
const rank = (l: CrLayer) => CR_LAYER_ORDER.indexOf(l);
/** Apply registered continuous effects for a position in layer(): CR layer order, then timestamp, then registration order. */
export function runLayerEffects(g: Game, phase: 'a' | 'b') {
  const list = [...effects, ...dynamic].map((e, i) => ({ e, i })).filter(x => x.e.phase === phase);
  list.sort((a, b) => rank(a.e.layer) - rank(b.e.layer) || (a.e.timestamp ?? 0) - (b.e.timestamp ?? 0) || a.i - b.i);
  for (const { e } of list) e.apply(g);
}
