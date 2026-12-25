import { lookupHandler } from './handlers';
/** Engine cleanup Phase 3c: opponent-choice cards. Runtime bodies (kinds prefixed 'p3c:'). Replay-safe via api.once / api.ask. */
import type { Card, Game } from '../../engine';
import {
  addCounters, changeControl, cmc, createToken, ctl, def, discardCard, draw, emit, enter, exileCard, findCard, hasPStatic,
  isType, locate, log, loseLife, moveCard, opponents, putInGy, sacrifice, shuffle, subtypes, typeOptions,
} from '../../engine';
import type { FrcApi } from '../../core/registry';
import type { TokenSpec } from '../../types';
import { askPlayer } from '../../rules/ask-player';
import { nm } from '../kit';
import { p4bSearchPool } from '../../rules/p4b';

export const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
export const VAMPIRE: TokenSpec = { name: 'Vampire', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Vampire'], kws: ['lifelink'] };

export const val = (c: Card) => { const d = def(c); return (isType(c, 'Creature') ? (d.power ?? 0) + (d.toughness ?? 0) : 0) + cmc(d) + (isType(c, 'Planeswalker') ? 3 : 0) + (isType(c, 'Land') ? -1 : 0); };
export const best = (cs: Card[], n: number) => [...cs].sort((a, b) => val(b) - val(a)).slice(0, n);
export const worst = (cs: Card[], n: number) => [...cs].sort((a, b) => val(a) - val(b)).slice(0, n);
export const canSearch = (g: Game, pid: number) => !hasPStatic(g, opponents(g, pid).map(o => o.id), 'noSearch');
export const targetsOf = (api: FrcApi) => (api.ctx.item.targets ?? []).filter((t): t is NonNullable<typeof t> => !!t);
export const playerTargets = (api: FrcApi) => targetsOf(api).map(t => t.player).filter((p): p is number => p !== undefined);
/** APNAP order starting with the active player. */
export const apnap = (g: Game, pids: number[]) => { const n = g.players.length; return [...pids].sort((a, b) => ((a - g.active + n) % n) - ((b - g.active + n) % n)); };
export const distinctNames = (cs: Card[]) => new Set(cs.map(c => def(c).name)).size === cs.length;

/** Library search by `pid` for up to `max` cards (optionally with different names). Announces the search. */
export function searchLib(api: FrcApi, k: string, pid: number, pred: (c: Card) => boolean, max: number, text: string, distinct: boolean): Card[] {
  const { g } = api; const p = g.players[pid];
  if (!canSearch(g, pid)) { log(g, `${p.name} can't search their library.`); return []; }
  const sk = `searched:${api.key}:${k}:${pid}`; if (!(sk in api.ctx.ans)) { api.ctx.ans[sk] = true; emit(g, 'searchLib', { player: pid }); }
  const pool = p4bSearchPool(g, pid, pid, p.library.filter(pred), api.ctx.ans, api.key + k);
  const m = Math.min(max, pool.length);
  let chosen: Card[] = [];
  if (m > 0) {
    if (!distinct) {
      const a = askPlayer<number[]>(api, k, { pid, kind: 'pick', cards: [...pool], min: 0, max: m, zone: 'library', text }, () => best(pool, m).map(c => c.uid), true);
      chosen = a.map(u => pool.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m);
    } else {
      for (let i = 0; i < m; i++) {
        const left = pool.filter(c => !chosen.includes(c) && !chosen.some(x => def(x).name === def(c).name));
        if (!left.length) break;
        const a = askPlayer<number[]>(api, `${k}:${i}`, { pid, kind: 'pick', cards: [...left], min: 0, max: 1, zone: 'library', text: `${text} (${chosen.length}/${m} chosen${chosen.length ? ': ' + chosen.map(nm).join(', ') : ''})` }, () => chosen.length === 0 || i < m ? best(left, 1).map(c => c.uid) : [], true);
        const c = left.find(x => x.uid === a[0]); if (!c) break; chosen.push(c);
      }
    }
  }
  // The found cards stay in the library until the caller moves them (revealed cards are still in the library).
  return chosen;
}


/** "An opponent" (not targeted): the controller picks which opponent chooses when there is more than one. */
export function anyOpponent(api: FrcApi, k: string): number | undefined {
  const { g, me, srcName } = api;
  const os = opponents(g, me).filter(o => !o.lost);
  if (!os.length) return undefined;
  if (os.length === 1) return os[0].id;
  const a = askPlayer<number>(api, k, { pid: me, kind: 'player', players: os.map(o => o.id), text: `${srcName}: choose an opponent to make the choice.` }, () => os[0].id);
  return os.some(o => o.id === a) ? a : os[0].id;
}

/** Opponent picks `n` of `found`; returns the chosen cards (all of them if there are not more than `n`). */
export function oppChoose(api: FrcApi, opp: number | undefined, found: Card[], n: number, text: string, aiPick: (cs: Card[], n: number) => Card[]): Card[] {
  const { g } = api;
  const k = Math.min(n, found.length);
  if (k <= 0 || opp === undefined || g.players[opp].lost) return [];
  let chosen: Card[];
  if (k === found.length) chosen = [...found];
  else {
    const a = askPlayer<number[]>(api, ':opp', { pid: opp, kind: 'pick', cards: [...found], min: k, max: k, zone: 'revealed', text }, () => aiPick(found, k).map(c => c.uid));
    chosen = a.map(u => found.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
    for (const c of found) if (chosen.length < k && !chosen.includes(c)) chosen.push(c);
  }
  log(g, `${g.players[opp].name} chooses ${chosen.map(nm).join(', ') || 'nothing'}.`);
  return chosen;
}

export function runP3cImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
  const h = lookupHandler('p3c-run', kind);
    return h ? h(api, kind) : false;
  void distinctNames; void locate; void enter; void exileCard; void moveCard;
  return false;
}

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, createToken, nm, findCard, def, isType, askPlayer, ctl, draw, changeControl, opponents, shuffle, putInGy, moveCard, loseLife, cmc, addCounters, subtypes, typeOptions, sacrifice, discardCard };
export type { FrcApi, Card };
