import { lookupHandler } from './handlers';
/** Runtime bodies for Popular Batch 4d scripts (kinds prefixed 'b4d:'). Replay-safe via api.once / api.ask. */
import type { Card, Game, StackItem } from '../../engine';
import { canBeAttackedPw, CARDS, becomeCopy, chooseTargetsForCopy, opponents, power, toughness, subtypes, layer, planPayment, pay, runSub,
  addCounters, cmc, createToken, putStackCopy, applyCopyPlus, ctl, def, draw, emit, findCard, gainLife, isType, locate, log, loseLife, moveCard, sacrifice, shuffle, exileCard, putInGy, destroy, hasPStatic, rand, hasKw,
} from '../../engine';
import type { FrcApi } from './frc';
import type { CardDef, Effect, TriggerDef } from '../../types';
import { milled, pickCards, tgt } from './b3-run';
import { nm, allBf, yes } from '../kit';
import { p4bSearchPool } from '../../rules/p4b';

export const TREASURE = { preset: 'Treasure', name: 'Treasure', colors: [], types: ['Artifact'] } as never;

/** Snapshot of every activated ability put on the stack, so "copy that ability" works even after it resolved. */
export const activatedAbilities = new WeakMap<Game, Map<number, StackItem>>();
export function recordActivated(g: Game, item: StackItem) { let m = activatedAbilities.get(g); if (!m) { m = new Map(); activatedAbilities.set(g, m); } m.set(item.id, { ...item }); }

export type CopyOpts = { addTypes?: string[]; addSub?: string[]; kw?: string[]; pt?: { p: number; t: number }; colors?: string[]; nl?: boolean; triggers?: TriggerDef[]; keepLegendRuleOff?: boolean };
/** Create a token that's a copy of card/permanent `t` with copy exceptions. */
export function tokenCopyOf(g: Game, pid: number, t: Card, o: CopyOpts = {}, tokOpts: { tapped?: boolean; attackingLike?: Card } = {}): Card {
  const base = (t.lkiDef && !CARDS[t.id]) ? t.lkiDef : (CARDS[t.origId && !CARDS[t.id] ? t.origId : t.id] ?? def(t));
  const d: CardDef = { ...base, id: `${base.id}#b4d${g.nextUid++}`, token: true };
  if (o.nl) { d.legendary = false; d.typeLine = d.typeLine?.replace(/^Legendary /, ''); }
  if (o.addTypes) d.types = [...new Set([...(base.types ?? []), ...o.addTypes])];
  if (o.addSub) d.sub = [...new Set([...(base.sub ?? []), ...o.addSub])];
  if (o.kw) d.keywords = [...new Set([...(base.keywords ?? []), ...o.kw])];
  if (o.pt) { d.power = o.pt.p; d.toughness = o.pt.t; }
  if (o.colors) d.colors = o.colors as CardDef['colors'];
  if (o.triggers) d.triggers = [...(base.triggers ?? []), ...o.triggers];
  if (o.addTypes || o.addSub) d.typeLine = `${d.legendary ? 'Legendary ' : ''}${d.types.join(' ')}${d.sub?.length ? ' — ' + d.sub.join(' ') : ''}`;
  CARDS[d.id] = d;
  const c = createToken(g, pid, d.id, tokOpts);
  log(g, `${g.players[pid].name} creates a token that's a copy of ${base.name}.`);
  return c;
}
export const delayed = (g: Game, ctx: FrcApi['ctx'], at: 'endStep' | 'upkeep' | 'endCombat', turnAfter: number, label: string, effects: Effect[]) =>
  (g.delayed ??= []).push({ at, turnAfter, controller: ctx.item.controller, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label, effects });
export const nextEndStepSac = (g: Game, ctx: FrcApi['ctx'], c: Card) => delayed(g, ctx, 'endStep', g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, `sacrifice ${nm(c)}`, [{ op: 'sacUid', who: `uid:${c.uid}` } as Effect]);

/** Put a copy of stack item `orig` on the stack; asks about new targets when allowed. */
export function copyStackItem(g: Game, api: FrcApi, orig: StackItem, k: string, newTargets: boolean) {
  const { me, P, once } = api;
  const nts = newTargets ? chooseTargetsForCopy(g, api.ctx, api.key + k, me, orig) : (orig.targets ?? (orig.target ? [orig.target] : []));
  once(`cp${k}`, () => {
    putStackCopy(g, orig, { controller: me, targets: nts, token: 'permTypes' });
    log(g, `${P.name} copies ${orig.card ? nm(orig.card) : `"${orig.label}"`}.`);
  });
}
export const isPermanentCard = (d: CardDef) => d.types.some(t => ['Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle'].includes(t));
export const stackTarget = (g: Game, ctx: FrcApi['ctx']) => { const id = (ctx.item.targets ?? []).find(t => t?.stack !== undefined)?.stack; return id === undefined ? undefined : g.stack.find(s => s.id === id); };
export const evSpell = (g: Game, ctx: FrcApi['ctx']) => { const sc = ctx.item.evCard; return sc ? g.stack.find(s => s.kind === 'spell' && s.card?.uid === sc.uid) : undefined; };

export const bottomRandom = (g: Game, lib: Card[], cs: Card[]) => { for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [cs[i], cs[j]] = [cs[j], cs[i]]; } lib.unshift(...cs); };
export const canSearch = (g: Game, pid: number) => !hasPStatic(g, opponents(g, pid).map(o => o.id), 'noSearch');
/** Search pid's library (and optionally graveyard) with predicate; returns chosen cards removed from their zones. */
export function searchZones(api: FrcApi, k: string, pid: number, pred: (c: Card) => boolean, n: number, text: string, gy = false): { c: Card; from: 'library' | 'graveyard' }[] {
  const { g } = api; const p = g.players[pid];
  if (!canSearch(g, pid)) { log(g, `${p.name} can't search their library.`); if (!gy) return []; }
  { const sk = `searched:${api.key}:${pid}`; if (!(sk in api.ctx.ans)) { api.ctx.ans[sk] = true; emit(g, 'searchLib', { player: pid }); } } // one search per resolution (Krosan Verge searches once for two cards)
  const snapK = String(api.e.kind ?? '').includes('krosanVerge') || /Gate cards/.test(text) ? 'p4bOneSearch' : api.key + k;
  const pool = [...(canSearch(g, pid) ? p4bSearchPool(g, api.me, pid, p.library, api.ctx.ans, snapK) : []), ...(gy ? p.graveyard : [])].filter(pred);
  const cs = pickCards(api, k, pid, pool, 0, Math.min(n, pool.length), 'library', text);
  return cs.map(c => ({ c, from: p.graveyard.includes(c) ? 'graveyard' as const : 'library' as const })).map(x => { const z = g.players[pid][x.from]; g.players[pid][x.from] = z.filter(y => y !== x.c); return x; });
}
export const isLandType = (c: Card, t: string) => subtypes(def(c)).includes(t) || (def(c).types.includes('Land') && subtypes(def(c)).includes(t));
export const hasManaAbility = (c: Card) => { const d = def(c); return !!(d.mana?.length) || !!(d.abilities ?? []).some(a => a.manaAb) || (d.types.includes('Land') && subtypes(d).some(s => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].includes(s))); };

export function runB4dImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = findCard(g, ctx.item.sourceUid);
  const h = lookupHandler('b4d-run', kind);
    return h ? h(api, kind) : false;
  void e; void subtypes; void power; void exileCard; void isLandType;
  return true;
}
export const DINO = { name: 'Dinosaur', p: 3, t: 1, colors: ['R'], types: ['Creature'], sub: ['Dinosaur'] } as never;
import { enter } from '../../engine';
export function enter0(g: Game, c: Card, pid: number, tapped = true) { enter(g, c, pid, { tapped }); }
export function log0(ctx: FrcApi['ctx'], f: () => void) { const k = 'logged'; if (k in ctx.ans) return; ctx.ans[k] = true; f(); }
export function gyTypes(g: Game, pid: number): number { const T = new Set(['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery']); const have = new Set<string>(); for (const c of g.players[pid].graveyard) for (const ty of def(c).types) { const t = ty === 'Tribal' ? 'Kindred' : ty; if (T.has(t)) have.add(t); } return have.size; }

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { findCard, locate, tgt, log, gainLife, createToken, isType, nm, shuffle, def, subtypes, pickCards, toughness, loseLife, opponents, cmc, sacrifice, yes, putInGy, hasKw, power, moveCard, milled, enter, destroy, ctl, runSub, applyCopyPlus, pay, planPayment, layer, CARDS, becomeCopy, allBf, rand, canBeAttackedPw };
export type { TriggerDef, FrcApi, Card, Effect, CardDef };
