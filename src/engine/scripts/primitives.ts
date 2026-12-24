/** Reusable mechanic primitives for hand-written card scripts (engine cleanup Phase 0c).
 * These are parameterized builders that hand-written entries call; they are not generated scripts.
 * Each primitive is one existing hand-written implementation, moved here unchanged, so behaviour is identical.
 * Later phases route more entries through them (and through the single-source engine hooks) one card at a time. */
import type { Card, Game } from '../state-types';
import type { CardDef, TokenSpec } from '../types';
import { CARDS, addCounters, createToken, def, findCard, locate, log, moveCard } from '../engine';
import { mill, nm, popTop } from './kit';

/** Predefined tokens used by many cards. */
export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };

/** token copy of t under pid's control (the Batch 4g implementation; `tag` keeps the generated id prefix of the caller) */
export function tokenCopy(g: Game, pid: number, t: Card, o: { tapped?: boolean } = {}, tag = 'b4g'): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t);
  const d: CardDef = { ...base, id: `${base.id}#${tag}${g.nextUid++}` };
  CARDS[d.id] = d;
  return createToken(g, pid, d.id, { tapped: o.tapped });
}

/** return an exiled card to the battlefield (under ctl if given) (Batch 4g) */
export function retFromExile(g: Game, uid: number, o: { ctl?: number; counter?: boolean } = {}) {
  const l = locate(g, uid); if (!l || l.zone !== 'exile') return undefined;
  moveCard(g, l.c, 'battlefield', { ctl: o.ctl ?? l.c.owner });
  const c = findCard(g, uid); if (c && o.counter) addCounters(g, c, '+1/+1', 1);
  return c;
}

/** put a card from hand onto the battlefield (optionally tapped) (Batch 4g) */
export function putFromHand(g: Game, pid: number, c: Card, tapped = false) { const p = g.players[pid]; if (!p.hand.includes(c)) return; p.hand = p.hand.filter(x => x !== c); moveCard(g, c, 'battlefield', { ctl: pid, tapped }); log(g, `${p.name} puts ${nm(c)} onto the battlefield${tapped ? ' tapped' : ''}.`); }

export { mill, popTop };
