import type { Game, Card } from '../engine';
import type { CardDef, Color, Cost } from '../types';
import { ctl, def } from '../engine';

// ---------------- Phase 3a: choices during casting ----------------
// - March cycle: optional additional cost "exile any number of <color> cards from your hand", {2} less per card.
// - Defiler cycle: optional additional cost "pay 2 life" on <color> permanent spells, {C} less if paid (only that color).
// - K'rrik: for each {B} in a cost, you may pay 2 life rather than that mana.

export interface CastChoiceOpts { p3aPitch?: number[]; p3aDefiler?: number; p3aLifePips?: number }

const isPermanentSpell = (d: CardDef) => d.types.some(t => ['Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Battle', 'Land'].includes(t));

/** Hand cards that may be exiled to pay a pitch additional cost. */
export function p3aPitchCands(g: Game, pid: number, c: Card): Card[] {
  const pc = def(c).p3aPitch; if (!pc) return [];
  return g.players[pid].hand.filter(q => q !== c && def(q).colors.includes(pc.color));
}

/** Defiler-style sources that apply to this spell, and the most life payments they allow. */
export function p3aDefilerMax(g: Game, pid: number, c: Card): { n: number; life: number; color: Color } | undefined {
  const d = def(c); if (!isPermanentSpell(d)) return undefined;
  let n = 0; let life = 2; let color: Color | undefined;
  for (const s of g.players[pid].battlefield) {
    const df = def(s).p3aDefiler; if (!df || ctl(s) !== pid) continue;
    if (!d.colors.includes(df.color)) continue;
    n++; life = df.life; color = df.color;
  }
  return n && color ? { n, life, color } : undefined;
}

/** Colored pips of `col` in a cost that K'rrik-style effects can replace with life. */
export const p3aPips = (cost: Cost, col: Color) => (cost as unknown as Record<string, number>)[col] ?? 0;

/** Does this player control a K'rrik-style effect for `col`? */
export function p3aLifePipColor(g: Game, pid: number): Color | undefined {
  for (const s of g.players[pid].battlefield) { const k = def(s).p3aLifePip; if (k && ctl(s) === pid) return k; }
  return undefined;
}

/** Apply a generic reduction to a cost (generic mana first). */
export function p3aReduceGeneric(cost: Cost, n: number) { cost.generic = Math.max(0, cost.generic - n); }

/** Apply a colored reduction that "reduces only the amount of <color> mana you pay". */
export function p3aReduceColor(cost: Cost, col: Color, n: number) {
  const k = col as unknown as keyof Cost; const have = (cost[k] as number | undefined) ?? 0;
  (cost as unknown as Record<string, number>)[col] = Math.max(0, have - n);
}

import { planPayment } from './mana';
import type { PayOpts } from './mana';

export interface P3aPlan { pitch: Card[]; defiler: number; defilerLife: number; defilerColor?: Color; ok: boolean }

/**
 * Resolve the Phase 3a optional additional costs for a spell and reduce `cost` accordingly.
 * Omitted choices are automatic: pitch / pay life only when the spell couldn't be cast otherwise.
 * Returns ok=false when an explicit choice is illegal.
 */
export function p3aApplyCastChoices(g: Game, pid: number, c: Card, cost: Cost, o: CastChoiceOpts, payOpts: PayOpts): P3aPlan {
  const p = g.players[pid]; const d = def(c);
  const out: P3aPlan = { pitch: [], defiler: 0, defilerLife: 0, ok: true };
  const payable = () => !!planPayment(p, cost, { ...payOpts, p3aLifePips: o.p3aLifePips });
  // Defiler: each source allows one "pay N life" for one less colored mana.
  const df = p3aDefilerMax(g, pid, c);
  if (df) {
    const pips = p3aPips(cost, df.color);
    let k: number;
    if (o.p3aDefiler !== undefined) {
      k = o.p3aDefiler;
      if (k < 0 || k > df.n || p.life <= df.life * k) { out.ok = false; return out; }
    } else {
      k = 0;
      if (pips > 0 && !payable()) for (let j = 1; j <= Math.min(df.n, pips); j++) { if (p.life <= df.life * j) break; const save = { ...cost }; p3aReduceColor(save, df.color, j); if (planPayment(p, save, payOpts)) { k = j; break; } }
    }
    if (k > 0) { p3aReduceColor(cost, df.color, k); out.defiler = k; out.defilerLife = df.life * k; out.defilerColor = df.color; }
  }
  // March cycle pitch
  if (d.p3aPitch) {
    const cands = p3aPitchCands(g, pid, c);
    if (o.p3aPitch !== undefined) {
      const ids = [...new Set(o.p3aPitch)];
      const cs = ids.map(u => cands.find(q => q.uid === u));
      if (cs.some(q => !q)) { out.ok = false; return out; }
      out.pitch = cs as Card[];
    } else if (!payable()) {
      const sorted = [...cands].sort((a, b) => cmcOf(a) - cmcOf(b));
      for (let j = 1; j <= sorted.length; j++) { const save = { ...cost }; p3aReduceGeneric(save, d.p3aPitch.less * j); if (planPayment(p, save, payOpts)) { out.pitch = sorted.slice(0, j); break; } }
    }
    if (out.pitch.length) p3aReduceGeneric(cost, d.p3aPitch.less * out.pitch.length);
  }
  return out;
}
const cmcOf = (c: Card) => { const k = def(c).cost; return (k.generic ?? 0) + (['W', 'U', 'B', 'R', 'G', 'C'] as const).reduce((s, x) => s + ((k as unknown as Record<string, number>)[x] ?? 0), 0) + (k.hyb?.length ?? 0) + (k.phy?.length ?? 0); };

/** Phase 3a UI: how many colored pips of a K'rrik-style effect this cast/activation has (0 = no choice to offer). */
export function p3aLifePipChoices(g: Game, pid: number, f: { kind: string; uid: number; idx?: number; x?: number }): number {
  const col = p3aLifePipColor(g, pid); if (!col) return 0;
  const c = [...g.players[pid].hand, ...g.players[pid].command, ...g.players[pid].battlefield, ...g.players[pid].graveyard, ...g.players[pid].exile].find(x => x.uid === f.uid);
  if (!c) return 0;
  if (f.kind === 'ability') { const a = def(c).abilities?.[f.idx ?? 0]; if (!a?.mana) return 0; return p3aPips(a.mana, col); }
  if (f.kind !== 'cast') return 0;
  return p3aPips(def(c).cost, col);
}
