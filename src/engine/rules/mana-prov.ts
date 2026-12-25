import { def, subtypes } from '../engine';
import type { Card, Player } from '../engine';

// ---------------- Phase 2c: mana provenance ----------------
// Each unit of mana in a player's pool remembers the source that produced it. The pool itself stays a plain
// string[] (the UI renders entries as CSS classes and spend restrictions read '@' tags), so provenance lives in a
// parallel array `p.poolProv`, aligned by index with `p.pool`. Every pool mutation goes through the helpers below
// (or updates poolProv alongside), and a length mismatch (e.g. a test assigning `p.pool` directly) is treated as
// "unknown source" rather than misattributed.

/** Snapshot of the source that produced a unit of mana, taken when the mana was produced. */
export interface ManaProv {
  uid: number;
  id: string;
  name: string;
  types: string[];
  subs: string[];
  legendary?: boolean;
  snow?: boolean;
  basic?: boolean;
}

const isProv = (x: Card | ManaProv): x is ManaProv => Array.isArray((x as ManaProv).types) && !('owner' in x);

export function provOf(c: Card | undefined | null): ManaProv | undefined {
  if (!c) return undefined;
  const d = def(c);
  const subs = [...subtypes(d)];
  return {
    uid: c.uid, id: c.id, name: d.name, types: [...d.types], subs,
    legendary: d.legendary || undefined, basic: d.basic || undefined,
    snow: /\bsnow\b/i.test(d.typeLine ?? '') || undefined,
  };
}

/** Provenance array aligned with p.pool (unknown entries are undefined). */
export function provArr(p: Player): (ManaProv | undefined)[] {
  if (!p.poolProv || p.poolProv.length !== p.pool.length) p.poolProv = p.pool.map(() => undefined);
  return p.poolProv;
}

/** Add mana units to a player's pool, recording the producing source. */
export function poolAdd(p: Player, syms: string | readonly string[], src?: Card | ManaProv | null) {
  const list = Array.isArray(syms) ? syms : [syms];
  const a = provArr(p);
  const pv = !src ? undefined : isProv(src) ? src : provOf(src);
  p.pool.push(...list);
  for (let i = 0; i < list.length; i++) a.push(pv);
  return p;
}

/** Remove the last unit (assist payments). */
export function poolPop(p: Player) { const a = provArr(p); a.pop(); return p.pool.pop(); }

/** Keep only the pool entries whose indexes satisfy `keep`, preserving provenance. */
export function poolKeepIdx(p: Player, keep: (i: number) => boolean) {
  const a = provArr(p);
  const idx = p.pool.map((_, i) => i).filter(keep);
  p.pool = idx.map(i => p.pool[i]);
  p.poolProv = idx.map(i => a[i]);
}

/** Does this provenance describe mana from a source matching a category? */
export function provIs(pv: ManaProv | undefined, what: 'treasure' | 'creature' | 'artifact' | 'land' | 'snow' | 'legendary' | 'basicLand' | 'desert' | 'cave'): boolean {
  if (!pv) return false;
  switch (what) {
    case 'treasure': return pv.subs.includes('Treasure') || pv.name === 'Treasure';
    case 'creature': return pv.types.includes('Creature');
    case 'artifact': return pv.types.includes('Artifact');
    case 'land': return pv.types.includes('Land');
    case 'snow': return !!pv.snow;
    case 'legendary': return !!pv.legendary;
    case 'basicLand': return pv.types.includes('Land') && !!pv.basic;
    case 'desert': return pv.subs.includes('Desert');
    case 'cave': return pv.subs.includes('Cave');
  }
}
