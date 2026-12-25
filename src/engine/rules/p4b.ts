/** Engine cleanup Phase 4b: cast from any graveyard (The Great Work), library-search replacement (Aven Mindcensor), airbend (Avatar's Wrath). */
import type { Card, Game } from '../engine';
import { ctl, def, opponents } from '../engine';

/** Aven Mindcensor: an opponent of `searcher` controls a permanent with the search-top-four replacement. */
export function p4bSearchLimited(g: Game, searcher: number): boolean {
  return opponents(g, searcher).some(o => o.battlefield.some(s => (def(s).statics ?? []).some(st => (st.k as string) === 'p4bSearchTop4')));
}

/** Uids of the top four cards of `libOwner`'s library (top = end of the array). */
function topFour(g: Game, libOwner: number): number[] {
  return g.players[libOwner].library.slice(-4).map(c => c.uid);
}

/**
 * Restrict a library-search candidate pool to the cards the searcher may search.
 * `snapKey` names one search instruction: the top four are snapshotted in the resolution answers the first
 * time the search looks, so later picks of the same search (Krosan Verge's Forest and Plains) use the same four
 * cards even after one of them was removed. A separate search uses a different key.
 */
export function p4bSearchPool(g: Game, searcher: number, libOwner: number, pool: Card[], ans?: Record<string, unknown>, snapKey = 'main'): Card[] {
  if (!p4bSearchLimited(g, searcher)) return pool;
  let allowed: number[];
  const k = `p4bSnap:${libOwner}:${snapKey}`;
  if (ans) {
    if (!(k in ans)) ans[k] = topFour(g, libOwner);
    allowed = ans[k] as number[];
  } else allowed = topFour(g, libOwner);
  const lib = g.players[libOwner].library;
  return pool.filter(c => allowed.includes(c.uid) && lib.includes(c));
}

/** The Great Work chapter III: `pid` may cast instant and sorcery spells from any graveyard this turn. */
export function p4bAnyGyOk(g: Game, pid: number, c: Card): boolean {
  if (g.players[pid].p4bAnyGyT !== g.turn) return false;
  const d = def(c);
  if (!(d.types.includes('Instant') || d.types.includes('Sorcery'))) return false;
  return g.players.some(q => q.graveyard.includes(c));
}

/** Airbend: while `c` is exiled, its owner may cast it for {2}. */
export function p4bAirbendOk(g: Game, pid: number, c: Card): boolean {
  return !!c.p4bAirbend && c.owner === pid && g.players[pid].exile.includes(c) && !def(c).types.includes('Land');
}

/** Avatar's Wrath: `pid` is an opponent of a player whose "until your next turn" hands-only restriction is active. */
export function p4bHandsOnly(g: Game, pid: number): boolean {
  return (g.p4bHandsOnly ?? []).some(by => by !== pid && !g.players[by]?.lost);
}
export { ctl };
