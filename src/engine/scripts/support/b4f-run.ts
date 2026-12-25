import { lookupHandler } from './handlers';
/** Runtime bodies for Popular Batch 4f scripts (kinds prefixed 'b4f:'). Replay-safe via api.once / api.ask. */
import { p4bSearchPool } from '../../rules/p4b';
import type { FrcApi } from './frc';
import {
  CARDS, addCounters, addDelayed, canBeAttackedPw, castNowStep, changeControl, checkState, cmc, createToken, ctr, ctl, dealDamage, def, destroy, discardCard,
  draw, exileCard, findCard, gainLife, hasKw, isCommander, isType, isTypeOrSub, layer, locate, log, loseLife, moveCard, nextTs, opponents, pay, planPayment,
  power, rand, sacrifice, shuffle, subtypes, toughness, emit,
} from '../../engine';
import type { CE } from '../../engine';
import type { Card, Game, Target } from '../../engine';
import type { CardDef, TokenSpec } from '../../types';
import { nm, yes, ownerOf, pname, creaturesOf, mill, pick, choose } from '../kit';

export const CW: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
export const all = (g: Game) => g.players.flatMap(p => p.battlefield);
export const tgt = (api: FrcApi, i = 0): Target | undefined => api.ctx.item.targets?.[i] ?? (i === 0 ? api.ctx.item.target : undefined);
export const tgtCard = (api: FrcApi, i = 0): Card | undefined => { const t = tgt(api, i); return t?.card !== undefined ? findCard(g0(api), t.card) : undefined; };
export const g0 = (api: FrcApi) => api.g;
export const isPerm = (c: Card) => ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle'].some(t => isType(c, t));
export const bf = (g: Game, pid: number) => g.players[pid].battlefield;
export const src = (api: FrcApi) => findCard(api.g, api.ctx.item.sourceUid) ?? locate(api.g, api.ctx.item.sourceUid)?.c;
export const ev = (api: FrcApi) => api.ctx.item.evCard;
export const evs = (api: FrcApi): Card[] => (api.ctx.item as { evCards?: Card[] }).evCards ?? (api.ctx.item.evCard ? [api.ctx.item.evCard] : []);
export const you = (g: Game, pid: number) => pid === 0 && g.players[0].human ? 'You' : pname(g, pid);

/** mill N cards of pid (library top is the end of the array) */
export const G = (globalThis as unknown as { __b4fGame?: Game });
export function b4fCurrentGame(): Game { return G.__b4fGame!; }
void b4fCurrentGame;

/** Double a creature's power (CR 701.10a): +X/+0 where X is its power. */
export function doublePower(g: Game, c: Card, tough = false) { const p = power(g, c); const t = tough ? toughness(g, c) : 0; c.pp += p; c.pt += t; }
export const ferocious = (g: Game, pid: number) => creaturesOf(g, pid).some(c => power(g, c) >= 4);

export const CAT: TokenSpec = { name: 'Cat', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Cat'] };
export const SOLDIER: TokenSpec = { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] };
export const ELEPHANT: TokenSpec = { name: 'Elephant', p: 3, t: 3, colors: ['G'], types: ['Creature'], sub: ['Elephant'] };
export const GNOME: TokenSpec = { name: 'Gnome', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Gnome'] };
export const WURM_DT: TokenSpec = { name: 'Phyrexian Wurm', p: 3, t: 3, colors: [], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Wurm'], kws: ['deathtouch'] };
export const WURM_LL: TokenSpec = { name: 'Phyrexian Wurm', p: 3, t: 3, colors: [], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Wurm'], kws: ['lifelink'] };
export const VAMPIRE: TokenSpec = { name: 'Vampire', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Vampire'], kws: ['lifelink'] };

export function delayed(g: Game, api: FrcApi, label: string, effects: import('../../types').Effect[], evCard?: Card) {
  addDelayed(g, api.ctx, { at: 'endStep', label, effects, evCard });
}
export const S = (kind: string, extra: Record<string, unknown> = {}) => ({ op: 'script', kind: 'b4f:' + kind, ...extra }) as import('../../types').Effect;

/** token copy of t (Ocelot Pride) */
export function copyToken(g: Game, pid: number, t: Card): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t);
  const d: CardDef = { ...base, id: `${base.id}#b4f${g.nextUid++}` };
  CARDS[d.id] = d;
  const c = createToken(g, pid, d.id);
  c.copyOfUid = t.uid;
  return c;
}

/** defender choice for a token that enters tapped and attacking (CR 508.4) */
export function chooseDefender(api: FrcApi, k: string, tok: Card) {
  const { g, me } = api;
  const foes = opponents(g, me);
  const pws = foes.flatMap(o => o.battlefield.filter(c => isType(c, 'Planeswalker') && canBeAttackedPw(g, c)));
  const opts = [...foes.map(o => o.name), ...pws.map(w => `${nm(w)} (${pname(g, ctl(w))})`)];
  if (!opts.length) return;
  const pickO = choose(api, k, me, opts, `${nm(tok)} enters tapped and attacking. Choose what it attacks.`);
  const i = opts.indexOf(pickO);
  tok.attacking = i < foes.length ? foes[Math.max(0, i)].id : ctl(pws[i - foes.length]);
  if (i >= foes.length) tok.atkPw = pws[i - foes.length].uid; else delete tok.atkPw;
  tok.atkT = g.turn; tok.blockedBy = [];
}

export function runB4fImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, once } = api;
  G.__b4fGame = g;
  const item = ctx.item;
  const h = lookupHandler('b4f-run', kind);
    return h ? h(api, kind) : false;
  return false;
}

export function scry1(api: FrcApi) {
  const { g, me, P } = api;
  if (!P.library.length) return;
  const top = P.library[P.library.length - 1];
  const bottom = yes(api, ':scry', me, `Scry 1: put ${nm(top)} on the bottom of your library?`);
  if (bottom) { P.library.pop(); P.library.unshift(top); }
}
export function surveil1(api: FrcApi) {
  const { g, me, P } = api;
  if (!P.library.length) return;
  const top = P.library[P.library.length - 1];
  const gy = yes(api, ':surveil', me, `Surveil 1: put ${nm(top)} into your graveyard?`);
  if (gy) { P.library.pop(); P.graveyard.push(top); }
}
export function spellToGy(g: Game, it: { card?: Card; controller: number }) { const c = it.card; if (!c) return; if (c.p4bGyExile) { delete c.p4bGyExile; for (const p of g.players) p.exile = p.exile.filter(x => x !== c); g.players[c.owner].exile.push(c); log(g, `${nm(c)} is exiled instead of being put into a graveyard.`); return; } for (const p of g.players) p.exile = p.exile.filter(x => x !== c); g.players[c.owner].graveyard.push(c); }
export function counterItem(g: Game, it: Game['stack'][number], me: number) {
  if (it.uncounterable) { log(g, `${it.label} can't be countered.`); return; }
  g.stack = g.stack.filter(x => x !== it);
  log(g, `${it.label} is countered.`);
  if (it.kind === 'spell' && it.card) { const c = it.card; if (it.flashback) { g.players[c.owner].exile.push(c); log(g, `${nm(c)} is exiled (flashback).`); } else spellToGy(g, it); }
  void me;
}
export function flip(c: Card) { const b = CARDS[c.id]?.back; if (!b) return; CARDS[b.id] ??= b; c.face = c.id; c.id = b.id; }
export const EMBLEM: CardDef = { id: 'emb-sephiroth', name: 'Sephiroth Emblem', types: [], cost: { generic: 0 }, colors: [], text: 'Whenever a creature dies, target opponent loses 1 life and you gain 1 life.', typeLine: 'Emblem',
  triggers: [{ on: 'x', ev: 'dies', subj: 'any', f: { types: ['Creature'] }, label: 'target opponent loses 1 life and you gain 1 life', effects: [{ op: 'script', kind: 'b4f:emblemDie' }] }] } as CardDef;
export function emblem(g: Game, pid: number) { CARDS[EMBLEM.id] ??= EMBLEM; const em: Card = { uid: g.nextUid++, id: EMBLEM.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 }; em.ts = nextTs(g); (g.players[pid].emblems ??= []).push(em); log(g, `${pname(g, pid)} gets an emblem with "Whenever a creature dies, target opponent loses 1 life and you gain 1 life."`); }

/** Misdirection / Spellskite: change a target. */
export function retargetTo(api: FrcApi, skite: boolean): boolean {
  const { g, ctx, me } = api;
  const t = tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
  const ts = it.targets ?? (it.target ? [it.target] : []);
  const idxs = ts.map((z, i) => z ? i : -1).filter(i => i >= 0);
  if (!idxs.length) return true;
  let i0 = idxs[0];
  if (skite && idxs.length > 1) { const opts = idxs.map(i => String(i + 1)); i0 = +choose(api, ':i', me, opts, 'Spellskite: choose which target to change.') - 1; }
  const slot = it.tslots?.[i0]; if (!slot) return true;
  const cur = ts[i0]!;
  if (skite) {
    const self = findCard(g, ctx.item.sourceUid); if (!self) return true;
    api.once('x', () => { /* legality checked below */ });
    const legal = slotOk(g, it, slot, { card: self.uid }, i0);
    if (!legal || cur.card === self.uid) { log(g, `Spellskite can't become the target.`); return true; }
    api.once('c', () => { ts[i0] = { card: self.uid }; it.targets = ts; it.target = ts.find(Boolean); log(g, `Spellskite becomes a target of ${it.label}.`); });
    return true;
  }
  // Misdirection: choose a different legal target
  const legal = slotTargetsOf(g, it, slot, i0).filter(z => !(z.card === cur.card && z.player === cur.player && z.stack === cur.stack));
  if (!legal.length) return true;
  const labels = legal.map(z => z.card !== undefined ? nm(findCard(g, z.card) ?? locate(g, z.card)!.c) : z.player !== undefined ? pname(g, z.player) : 'spell');
  const ch = choose(api, ':n', me, labels, `Misdirection: choose the new target of ${it.label}.`);
  const nt = legal[Math.max(0, labels.indexOf(ch))];
  api.once('x', () => { ts[i0] = nt; it.targets = ts; it.target = ts.find(Boolean); log(g, `${it.label}'s target is changed.`); });
  return true;
}
import { slotTargets, validSlot } from '../../engine';
export function slotTargetsOf(g: Game, it: Game['stack'][number], slot: import('../../types').TSlot, i0: number) {
  const ts = it.targets ?? [];
  return slotTargets(g, it.controller, slot, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((t, i) => i === i0 ? undefined : t), takenSlots: it.tslots });
}
export function slotOk(g: Game, it: Game['stack'][number], slot: import('../../types').TSlot, t: Target, i0: number) {
  const ts = it.targets ?? [];
  return validSlot(g, it.controller, slot, t, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((z, i) => i === i0 ? undefined : z), takenSlots: it.tslots });
}
void shuffle; void isCommander; void VAMPIRE; void you; void subtypes;

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, createToken, locate, destroy, ctl, findCard, nm, moveCard, def, isTypeOrSub, pick, isType, draw, dealDamage, opponents, creaturesOf, shuffle, subtypes, CARDS, p4bSearchPool, emit, yes, sacrifice, mill, loseLife, cmc, pname, discardCard, pay, planPayment, gainLife, toughness, layer, nextTs, ctr, addCounters, rand, choose, power, castNowStep, ownerOf, exileCard, changeControl, checkState };
export type { FrcApi, Card, CE };
