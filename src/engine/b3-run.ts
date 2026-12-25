/** Runtime bodies for Popular Batch 3 scripts (kinds prefixed 'b3:'). Replay-safe via api.once / api.ask. */
import type { Card, Game, Player } from './engine';
import { putStackCopy, applyCopyPlus, millCount, putInGy,
  addCounters, addDelayed, copyStackEvent, CARDS, castNowStep, changeControl, cmc, createToken, ctr, ctl, def, dealDamage, destroy,
  discardCard, draw, emit, enter, exileCard, findCard, gainLife, isType, isTypeOrSub, locate, log, loseLife, moveCard,
  opponents, pay, phaseOut, validSlot, power, rand, sacrifice, shuffle, subtypes, toughness, winGame, becomeCopy,
} from './engine';
import type { FrcApi } from './frc';
import type { TokenSpec } from './types';
import { nm, allBf } from './scripts/kit';
import { p4bSearchPool } from './rules/p4b';
import { poolAdd } from './rules/mana-prov';

export function tgt(g: Game, ctx: FrcApi['ctx'], i = 0): Card | undefined {
  const t = ctx.item.targets?.[i] ?? (i === 0 ? ctx.item.target : undefined);
  if (t?.card !== undefined) return findCard(g, t.card) ?? locate(g, t.card)?.c;
  return undefined;
}
export function tgtCards(g: Game, ctx: FrcApi['ctx']): Card[] {
  return (ctx.item.targets ?? []).flatMap(t => t?.card !== undefined ? [findCard(g, t.card) ?? locate(g, t.card)?.c] : []).filter((c): c is Card => !!c);
}
export function srcOf(g: Game, ctx: FrcApi['ctx']) { return findCard(g, ctx.item.sourceUid); }
const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
const INSECT: TokenSpec = { name: 'Insect', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Insect'] };
const SPIRIT: TokenSpec = { name: 'Spirit', p: 1, t: 1, colors: [], types: ['Creature'], sub: ['Spirit'] };
const GOBLIN: TokenSpec = { name: 'Goblin', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Goblin'] };
const isLandCard = (c: Card) => isType(c, 'Land');
const isNonland = (c: Card) => !isType(c, 'Land');

export function milled(g: Game, pid: number, n: number): Card[] {
  const p = g.players[pid]; const k = Math.min(millCount(g, pid, n), p.library.length);
  const cs = p.library.splice(p.library.length - k, k).reverse();
  for (const c of cs) putInGy(g, c, 'library');
  if (cs.length) log(g, `${p.name} mills ${cs.map(nm).join(', ')}.`);
  return cs;
}
export function pickCards(api: FrcApi, k: string, pid: number, cards: Card[], min: number, max: number, zone: string, text: string): Card[] {
  if (!cards.length || max <= 0) return [];
  const a = api.ask<number[]>(api.key + k, { pid, kind: 'pick', cards, min, max, zone, text });
  return a.map(u => cards.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, max);
}
export function yes(api: FrcApi, k: string, pid: number, text: string): boolean {
  return api.ask<boolean>(api.key + k, { pid, kind: 'may', text });
}
export function choosePlayer(api: FrcApi, k: string, pid: number, players: number[], text: string): number | undefined {
  if (!players.length) return undefined;
  if (players.length === 1) return players[0];
  return api.ask<number>(api.key + k, { pid, kind: 'player', players, text });
}
/** Search pid's library for up to n cards matching pred; returns the chosen cards (removed from library). Emits the search event. */
export function searchLib(api: FrcApi, k: string, pid: number, pred: (c: Card) => boolean, n: number, text: string): Card[] {
  const { g } = api; const p = g.players[pid];
  emit(g, 'searchLib', { player: pid });
  const lib = p4bSearchPool(g, pid, pid, p.library.filter(pred), api.ctx.ans, api.key + k);
  const cs = pickCards(api, k, pid, lib, 0, Math.min(n, lib.length), 'library', text);
  p.library = p.library.filter(x => !cs.includes(x));
  return cs;
}
export function tokenCopy(g: Game, pid: number, t: Card, o: { addSub?: string[]; kw?: string[]; pt?: { p: number; t: number }; addTypes?: string[] } = {}): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t);
  const d = { ...base, id: `${base.id}#b3${g.nextUid++}`, legendary: base.legendary };
  if (o.addSub) d.sub = [...new Set([...(base.sub ?? []), ...o.addSub])];
  if (o.addTypes) d.types = [...new Set([...(base.types ?? []), ...o.addTypes])];
  if (o.kw) d.keywords = [...new Set([...(base.keywords ?? []), ...o.kw])];
  if (o.pt) { d.power = o.pt.p; d.toughness = o.pt.t; }
  d.token = true;
  CARDS[d.id] = d;
  return createToken(g, pid, d.id);
}
/** Make a copy card of c (a copy of a card, CR 707.12) in pid's exile, then offer to cast it for free. Uncast copies cease to exist. */
function castCardCopy(api: FrcApi, k: string, pid: number, c: Card, free: boolean, limitMv?: number): boolean {
  const { g, ctx } = api;
  const ck = `copy:${k}`;
  if (!(ck in ctx.ans)) {
    const cp: Card = { uid: g.nextUid++, id: c.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0, isCopy: true };
    g.players[pid].exile.push(cp);
    ctx.ans[ck] = cp.uid;
  }
  const cp = locate(g, ctx.ans[ck] as number)?.c;
  if (!cp) return false;
  if (limitMv !== undefined && cmc(def(cp)) > limitMv) { dropCopy(g, cp); return false; }
  const cast = castNowStep(g, ctx, api.key + ':cast:' + k, pid, cp, free);
  if (!cast && locate(g, cp.uid)?.zone === 'exile') dropCopy(g, cp);
  return cast;
}
function dropCopy(g: Game, cp: Card) { for (const p of g.players) p.exile = p.exile.filter(x => x !== cp); }

export function runB3Impl(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e; void ask;
  switch (kind) {
    case 'veil': once('x', () => { P.uncSpellsT = g.turn; P.hexUB = g.turn; log(g, `Spells ${P.name} controls can't be countered this turn; ${P.name} and their permanents gain hexproof from blue and from black.`); }); break;
    case 'valakutAwake': {
      const cs = pickCards(api, '', me, [...P.hand], 0, P.hand.length, 'hand', `${srcName}: put any number of cards from your hand on the bottom of your library.`);
      once('x', () => { for (const c of cs) { P.hand = P.hand.filter(x => x !== c); P.library.unshift(c); } draw(g, me, cs.length + 1); log(g, `${P.name} puts ${cs.length} card${cs.length === 1 ? '' : 's'} on the bottom and draws ${cs.length + 1}.`); });
      break; }
    case 'necroDiscard': { const c = ctx.item.evCard; once('x', () => { if (!c) return; const l = locate(g, c.uid); if (l?.zone === 'graveyard') { moveCard(g, c, 'exile'); log(g, `${srcName} exiles ${nm(c)}.`); } }); break; }
    case 'necroDraw': once('x', () => {
      const c = P.library.pop(); if (!c) return;
      P.exile.push(c); c.necroBy = me;
      log(g, `${srcName} exiles the top card of ${P.name}'s library face down.`);
      addDelayed(g, ctx, { at: 'endStep', pid: me, label: `${srcName}: put the exiled card into your hand`, effects: [{ op: 'script', kind: 'b3:necroRet', n: c.uid } as never] });
    }); break;
    case 'necroRet': once('x', () => { const c = locate(g, e.n as number)?.c; if (c && locate(g, c.uid)?.zone === 'exile') { moveCard(g, c, 'hand'); log(g, `${P.name} puts ${nm(c)} into their hand (${srcName}).`); } }); break;
    case 'gsz': {
      const x = ctx.item.x ?? 0;
      const cs = searchLib(api, '', me, c => isType(c, 'Creature') && def(c).colors.includes('G') && cmc(def(c)) <= x, 1, `${srcName}: search for a green creature card with mana value ${x} or less.`);
      once('x', () => { for (const c of cs) enter(g, c, me, {}); shuffle(g, P.library); });
      once('s', () => { ctx.item.awayTo = 'shuffleIn'; });
      break; }
    case 'wishclaw': {
      const src = srcOf(g, ctx); if (!src) break;
      const opp = choosePlayer(api, ':o', me, opponents(g, me).map(o => o.id), `${srcName}: which opponent gains control of it?`);
      once('x', () => { if (opp !== undefined && findCard(g, src.uid)) { changeControl(g, src, opp); log(g, `${g.players[opp].name} gains control of ${nm(src)}.`); } });
      break; }
    case 'ripples': {
      const mk = 'milled';
      if (!(mk in ctx.ans)) { ctx.ans[mk] = milled(g, me, 3).map(c => c.uid); }
      const ids = ctx.ans[mk] as number[];
      const pool = ids.map(u => locate(g, u)).filter(l => l?.zone === 'graveyard').map(l => l!.c);
      if (!pool.length) break;
      if (!yes(api, ':pay', me, `${srcName}: pay {1} and 3 life to put a card from among the milled cards into your hand?`)) break;
      const pk = 'paid';
      if (!(pk in ctx.ans)) ctx.ans[pk] = P.life >= 3 && pay(g, P, { generic: 1 });
      if (!ctx.ans[pk]) break;
      once('life', () => { loseLife(g, me, 3); log(g, `${P.name} pays {1} and 3 life.`); });
      const pick = pickCards(api, ':c', me, pool, 1, 1, 'graveyard', `${srcName}: put a card from among the milled cards into your hand.`);
      once('h', () => { if (pick[0]) { moveCard(g, pick[0], 'hand'); log(g, `${P.name} puts ${nm(pick[0])} into their hand.`); } });
      break; }
    case 'probe': { const pid = ctx.item.targets?.[0]?.player ?? ctx.item.target?.player; once('x', () => { if (pid === undefined) return; log(g, `${P.name} looks at ${g.players[pid].name}'s hand: ${g.players[pid].hand.map(nm).join(', ') || '(empty)'}.`); }); break; }
    case 'rtfCopy': {
      const sid = ctx.item.targets?.[0]?.stack; const orig = g.stack.find(s => s.id === sid);
      if (!orig) break;
      once('x', () => {
        copyStackEvent(g, orig, { controller: me, copies: [undefined], token: 'none', ctx, key });
        log(g, `${P.name} copies ${orig.label}.`);
      });
      if (orig.card) applyCopyPlus(g, orig, { controller: me, token: 'none', ctx, key });
      break; }
    case 'flashTurn': once('x', () => { P.flashAll = g.turn; log(g, `${P.name} may cast spells this turn as though they had flash.`); }); break;
    case 'feastFamine': {
      const pid = ctx.item.event?.player;
      if (pid !== undefined) { const q = g.players[pid]; const cs = pickCards(api, '', pid, [...q.hand], 1, 1, 'hand', `${srcName}: discard a card.`); once('d', () => { if (cs[0] && q.hand.includes(cs[0])) discardCard(g, cs[0]); }); }
      once('u', () => { for (const c of P.battlefield) if (isType(c, 'Land')) c.tapped = false; log(g, `${P.name} untaps all lands they control.`); });
      break; }
    case 'exileStack': {
      const ids = (ctx.item.targets ?? []).flatMap(t => t?.stack !== undefined ? [t.stack] : []);
      once('x', () => { for (const id of ids) { const it = g.stack.find(s => s.id === id); if (!it || it.kind !== 'spell' || !it.card) continue; g.stack = g.stack.filter(s => s !== it); if (!it.card.isCopy) { const own = g.players[it.card.owner]; own.exile.push(it.card); } log(g, `${srcName} exiles ${it.label}.`); } });
      break; }
    case 'secondHarvest': once('x', () => { const toks = P.battlefield.filter(c => c.token); for (const t of toks) tokenCopy(g, me, t); log(g, `${srcName} copies ${toks.length} token${toks.length === 1 ? '' : 's'}.`); }); break;
    case 'talonPut': { const c = ctx.item.card ?? locate(g, ctx.item.sourceUid)?.c; once('x', () => { if (c && locate(g, c.uid)?.zone === 'hand') { P.hand = P.hand.filter(x => x !== c); enter(g, c, me, {}); } }); break; }
    case 'maze': { const c = tgt(g, ctx); once('x', () => { if (!c || !findCard(g, c.uid)) return; c.tapped = false; c.mazeT = g.turn; log(g, `${nm(c)} is untapped; combat damage to and from it is prevented this turn.`); }); break; }
    case 'sawInHalf': {
      const c = tgt(g, ctx); if (!c) break;
      const ownerCtl = ctl(c); const p0 = power(g, c), t0 = toughness(g, c);
      once('x', () => {
        if (!destroy(g, c, 'dies')) return;
        const l = locate(g, c.uid); if (!l || (l.zone !== 'graveyard' && !g.players.some(q => q.command.includes(c)))) return;
        const pt = { p: Math.ceil(p0 / 2), t: Math.ceil(t0 / 2) };
        for (let i = 0; i < 2; i++) tokenCopy(g, ownerCtl, c, { pt });
        log(g, `${g.players[ownerCtl].name} creates two ${pt.p}/${pt.t} copies of ${nm(c)}.`);
      });
      break; }
    case 'gravePact': {
      for (const q of g.players) if (q.id !== me && !q.lost) {
        const cs = q.battlefield.filter(c => isType(c, 'Creature'));
        const pick = pickCards(api, `:${q.id}`, q.id, cs, 1, 1, 'battlefield', `${srcName}: sacrifice a creature.`);
        once(`s${q.id}`, () => { if (pick[0] && findCard(g, pick[0].uid)) sacrifice(g, pick[0]); });
      }
      break; }
    case 'sixAttack': {
      const mk = 'milled'; if (!(mk in ctx.ans)) ctx.ans[mk] = milled(g, me, 3).map(c => c.uid);
      const pool = (ctx.ans[mk] as number[]).map(u => locate(g, u)).filter(l => l?.zone === 'graveyard').map(l => l!.c).filter(isLandCard);
      const pick = pickCards(api, ':l', me, pool, 0, 1, 'graveyard', `${srcName}: you may put a land card from among them into your hand.`);
      once('h', () => { if (pick[0]) moveCard(g, pick[0], 'hand'); });
      break; }
    case 'tibalt': {
      const sid = ctx.item.targets?.[0]?.stack; const it = g.stack.find(s => s.id === sid && s.kind === 'spell');
      if (!it || !it.card) break;
      const owner = it.controller; const q = g.players[owner]; const spellName = nm(it.card);
      once('c', () => { g.stack = g.stack.filter(s => s !== it); if (!it.card!.isCopy) putInGy(g, it.card!, 'stack', it.controller); log(g, `${srcName} counters ${spellName}.`); });
      const rk = 'roll'; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(rand(g) * 3);
      once('m', () => { milled(g, owner, ctx.ans[rk] as number); });
      const ek = 'exiled';
      if (!(ek in ctx.ans)) {
        const ex: Card[] = []; let found: Card | undefined;
        while (q.library.length) { const c = q.library.pop()!; q.exile.push(c); ex.push(c); if (isNonland(c) && nm(c) !== spellName) { found = c; break; } }
        ctx.ans[ek] = ex.map(c => c.uid); ctx.ans['found'] = found?.uid ?? -1;
      }
      const found = (ctx.ans['found'] as number) >= 0 ? locate(g, ctx.ans['found'] as number)?.c : undefined;
      let cast = false;
      if (found && locate(g, found.uid)?.zone === 'exile') cast = castNowStep(g, ctx, key + ':cast', owner, found, true);
      once('b', () => {
        const ex = (ctx.ans[ek] as number[]).map(u => locate(g, u)).filter(l => l?.zone === 'exile').map(l => l!.c);
        for (const c of ex) { q.exile = q.exile.filter(x => x !== c); q.library.unshift(c); }
        shuffle(g, ex);
        log(g, `${q.name} puts ${ex.length} exiled card${ex.length === 1 ? '' : 's'} on the bottom in a random order.`);
      });
      void cast;
      break; }
    case 'hydro': {
      const src = srcOf(g, ctx); const sid = ctx.item.targets?.[0]?.stack; const it = g.stack.find(s => s.id === sid);
      if (!src || !it) break;
      if (!yes(api, '', me, `${srcName}: change the target of ${it.label} to ${nm(src)}?`)) break;
      once('x', () => {
        const ts = it.targets ?? [];
        const i0 = ts.findIndex(Boolean); if (i0 < 0) return;
        const slot = it.tslots?.[i0]; if (!slot) return;
        if (!(slot.who === 'perm' || slot.who === 'any' || slot.who === 'spellOrPerm')) { log(g, `${nm(src)} isn't a legal target for ${it.label}.`); return; }
        const legal = validSlot(g, it.controller, slot, { card: src.uid }, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((t, i) => i === i0 ? undefined : t), takenSlots: it.tslots });
        if (!legal) { log(g, `${nm(src)} isn't a legal target for ${it.label}.`); return; }
        ts[i0] = { card: src.uid }; it.target = ts.find(Boolean);
        log(g, `${it.label} now targets ${nm(src)}.`);
      });
      break; }
    case 'strionic': {
      const sid = ctx.item.targets?.[0]?.stack; const orig = g.stack.find(s => s.id === sid && s.kind === 'trigger' && s.controller === me);
      if (!orig) break;
      once('x', () => { putStackCopy(g, orig); log(g, `${P.name} copies "${orig.label}".`); });
      break; }
    case 'copperDragon': {
      const rk = 'roll'; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(rand(g) * 20);
      once('x', () => { const n = ctx.ans[rk] as number; for (let i = 0; i < n; i++) createToken(g, me, TREASURE); log(g, `${srcName} rolls ${n}: ${P.name} creates ${n} Treasure tokens.`); });
      break; }
    case 'archdruidSearch': {
      const cs = searchLib(api, '', me, c => isType(c, 'Creature') || isType(c, 'Land'), 1, `${srcName}: search for a creature or land card.`);
      once('x', () => { const c = cs[0]; if (c) { if (isType(c, 'Land')) enter(g, c, me, { tapped: true }); else { P.hand.push(c); log(g, `${P.name} reveals ${nm(c)} and puts it into their hand.`); } } shuffle(g, P.library); });
      break; }
    case 'archdruidFight': {
      const a = tgt(g, ctx, 0), b = tgt(g, ctx, 1);
      once('x', () => { if (a && findCard(g, a.uid)) addCounters(g, a, '+1/+1', 1); });
      once('d', () => { if (a && b && findCard(g, a.uid) && findCard(g, b.uid)) dealDamage(g, a.id, a, { card: b }, Math.max(0, power(g, a))); });
      break; }
    case 'torment': {
      const x = ctx.item.x ?? 0;
      for (let i = 0; i < x; i++) for (const q of opponents(g, me)) {
        if (q.lost) continue;
        const perms = q.battlefield.filter(c => !isType(c, 'Land'));
        const opts = ['Lose 3 life', ...(perms.length ? ['Sacrifice a nonland permanent'] : []), ...(q.hand.length ? ['Discard a card'] : [])];
        const ch = opts.length === 1 ? opts[0] : api.ask<string>(`${key}:${i}:${q.id}`, { pid: q.id, kind: 'color', options: opts, text: `${srcName} (${i + 1}/${x}): lose 3 life, sacrifice a nonland permanent, or discard a card?` });
        if (ch === 'Sacrifice a nonland permanent') { const pick = pickCards(api, `:s${i}:${q.id}`, q.id, perms, 1, 1, 'battlefield', `${srcName}: sacrifice a nonland permanent.`); once(`s${i}:${q.id}`, () => { if (pick[0] && findCard(g, pick[0].uid)) sacrifice(g, pick[0]); }); }
        else if (ch === 'Discard a card') { const pick = pickCards(api, `:d${i}:${q.id}`, q.id, [...q.hand], 1, 1, 'hand', `${srcName}: discard a card.`); once(`d${i}:${q.id}`, () => { if (pick[0] && q.hand.includes(pick[0])) discardCard(g, pick[0]); }); }
        else once(`l${i}:${q.id}`, () => loseLife(g, q.id, 3));
      }
      break; }
    case 'tribute': { const c = ctx.item.evCard; once('x', () => { if (!c) return; if (power(g, c) >= 3) draw(g, me, 1); else if (findCard(g, c.uid)) addCounters(g, c, '+1/+1', 2); }); break; }
    case 'earthCrystal': {
      const a = tgt(g, ctx, 0), b = tgt(g, ctx, 1);
      if (a && b && a !== b) {
        const opts = [`Both on ${nm(a)}`, 'One on each', `Both on ${nm(b)}`];
        const ch = api.ask<string>(key, { pid: me, kind: 'color', options: opts, text: `${srcName}: distribute two +1/+1 counters.` });
        once('x', () => { if (ch === opts[0]) addCounters(g, a, '+1/+1', 2); else if (ch === opts[2]) addCounters(g, b, '+1/+1', 2); else { addCounters(g, a, '+1/+1', 1); addCounters(g, b, '+1/+1', 1); } });
      } else { const t = a ?? b; once('x', () => { if (t && findCard(g, t.uid)) addCounters(g, t, '+1/+1', 2); }); }
      break; }
    case 'impsLife': { const sid = ctx.item.targets?.[0]?.stack; const it = g.stack.find(s => s.id === sid); const mv = it?.card ? cmc(def(it.card)) : (ctx.ans['mv'] as number | undefined); once('x', () => { if (mv) loseLife(g, me, mv); }); break; }
    case 'riteOfFlame': once('x', () => { const n = 2 + g.players.reduce((s, q) => s + q.graveyard.filter(c => nm(c) === 'Rite of Flame').length, 0); for (let i = 0; i < n; i++) poolAdd(P, 'R', ctx.item.card); log(g, `${P.name} adds ${'{R}'.repeat(n)}.`); }); break;
    case 'plaguecrafter': {
      for (const q of g.players) {
        if (q.lost) continue;
        const cs = q.battlefield.filter(c => isType(c, 'Creature') || isType(c, 'Planeswalker'));
        if (cs.length) { const pick = pickCards(api, `:${q.id}`, q.id, cs, 1, 1, 'battlefield', `${srcName}: sacrifice a creature or planeswalker.`); once(`s${q.id}`, () => { if (pick[0] && findCard(g, pick[0].uid)) sacrifice(g, pick[0]); }); }
        else { const pick = pickCards(api, `:d${q.id}`, q.id, [...q.hand], 1, 1, 'hand', `${srcName}: discard a card.`); once(`d${q.id}`, () => { if (pick[0] && q.hand.includes(pick[0])) discardCard(g, pick[0]); }); }
      }
      break; }
    case 'altar': { const pid = ctx.item.targets?.[0]?.player; const sac = ctx.item.evCard; once('x', () => { if (pid === undefined || !sac) return; milled(g, pid, Math.max(0, sac.lki?.p ?? (def(sac).power ?? 0))); }); break; }
    case 'floodMaw': {
      const gift = !!ctx.item.card?.giftPromised;
      void gift;
      const c = tgt(g, ctx); once('x', () => { if (c && findCard(g, c.uid)) { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to its owner's hand.`); } });
      break; }
    case 'noMaxHand': once('x', () => { P.noMaxHandP = true; log(g, `${P.name} has no maximum hand size for the rest of the game.`); }); break;
    case 'windbrisk': {
      const src = srcOf(g, ctx); if (!src) break;
      if ((P.atkN ?? 0) < 3) { log(g, `${srcName}: you haven't attacked with three or more creatures this turn.`); break; }
      const ex = g.players.flatMap(q => q.exile).find(c => c.exBy === src.uid);
      if (!ex) break;
      castNowStep(g, ctx, key + ':cast', me, ex, true);
      break; }
    case 'midnight': {
      const src = srcOf(g, ctx);
      once('x', () => {
        for (const c of [...P.hand, ...P.graveyard]) { const l = locate(g, c.uid); if (!l) continue; (l.p[l.zone] as Card[]).splice((l.p[l.zone] as Card[]).indexOf(c), 1); P.library.push(c); }
        shuffle(g, P.library); draw(g, me, 7);
        if (src && findCard(g, src.uid)) exileCard(g, src);
        log(g, `${srcName}: ${P.name} shuffles their hand and graveyard into their library and draws seven.`);
      });
      break; }
    case 'terra': {
      const src = srcOf(g, ctx); if (!src || src.terraT === g.turn) break;
      const n = ctx.item.event?.amount ?? 0; if (n <= 0) break;
      if (!yes(api, '', me, `${srcName}: draw ${n} card${n === 1 ? '' : 's'}?`)) break;
      once('x', () => { src.terraT = g.turn; draw(g, me, n); });
      break; }
    case 'whip': {
      const c = tgt(g, ctx); if (!c) break;
      once('x', () => {
        if (locate(g, c.uid)?.zone !== 'graveyard') return;
        moveCard(g, c, 'battlefield', { ctl: me });
        const live = findCard(g, c.uid); if (!live) return;
        (live.kw ??= []).push('haste'); live.whipExile = true;
        addDelayed(g, ctx, { at: 'endStep', label: `exile ${nm(live)} (Whip of Erebos)`, effects: [{ op: 'exile', who: `uid:${live.uid}` }] });
        log(g, `${nm(live)} returns with haste; it's exiled at the next end step.`);
      });
      break; }
    case 'doubleSelf': { const src = srcOf(g, ctx); once('x', () => { if (src) { const n = ctr(src, '+1/+1'); if (n > 0) addCounters(g, src, '+1/+1', n); } }); break; }
    case 'mockingbird': {
      const s = ctx.item.card; if (!s) break;
      const spent = s.spentCast ?? 0;
      const cands = allBf(g).filter(c => c !== s && isType(c, 'Creature') && !c.faceDown && cmc(def(c)) <= spent);
      const pick = pickCards(api, '', me, cands, 0, 1, 'battlefield', `${srcName}: you may have it enter as a copy of a creature with mana value ${spent} or less.`);
      once('x', () => { if (pick[0]) becomeCopy(g, s, pick[0], { addSub: ['Bird'], kw: ['flying'] }); });
      break; }
    case 'flare': once('x', () => { P.lifeLockT = g.turn; log(g, `${P.name}'s life total can't change this turn.`); }); break;
    case 'spelunking': {
      once('d', () => draw(g, me, 1));
      const lands = P.hand.filter(isLandCard);
      const pick = pickCards(api, '', me, lands, 0, 1, 'hand', `${srcName}: you may put a land card from your hand onto the battlefield.`);
      once('p', () => { const c = pick[0]; if (c && P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); enter(g, c, me, {}); if (subtypes(def(c)).includes('Cave')) { gainLife(g, me, 4); } } });
      break; }
    case 'orchard': { const pid = ctx.item.targets?.[0]?.player; once('x', () => { if (pid !== undefined && !g.players[pid].lost) createToken(g, pid, SPIRIT); }); break; }
    case 'kaya': {
      const host = ctx.item.evCard; if (!host) break;
      const l = locate(g, host.uid);
      const died = l && (l.zone === 'graveyard' || (l.zone === 'command'));
      const exiled = l?.zone === 'exile';
      if (!died && !exiled) break;
      if (died && !isType(host, 'Creature') && !isType(host, 'Planeswalker')) break;
      once('x', () => { moveCard(g, host, 'battlefield', { ctl: me }); log(g, `${srcName} returns ${nm(host)} to the battlefield under ${P.name}'s control.`); });
      break; }
    case 'bloodchief': {
      const c = ctx.item.evCard; const pid = c ? c.owner : ctx.item.event?.player;
      if (pid === undefined) break;
      if (!yes(api, '', me, `${srcName}: ${g.players[pid].name} loses 2 life and you gain 2 life?`)) break;
      once('x', () => { loseLife(g, pid, 2); gainLife(g, me, 2); });
      break; }
    case 'harness': { const src = srcOf(g, ctx); once('x', () => { if (src) { src.harnessed = true; log(g, `${nm(src)} is harnessed.`); } }); break; }
    case 'isochronEtb': {
      const src = srcOf(g, ctx); if (!src) break;
      const cands = P.hand.filter(c => isType(c, 'Instant') && cmc(def(c)) <= 2);
      const pick = pickCards(api, '', me, cands, 0, 1, 'hand', `${srcName}: you may exile an instant card with mana value 2 or less from your hand (imprint).`);
      once('x', () => { const c = pick[0]; if (c && P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); P.exile.push(c); c.exBy = src.uid; log(g, `${nm(src)} imprints ${nm(c)}.`); } });
      break; }
    case 'isochronCast': {
      const src = srcOf(g, ctx); if (!src) break;
      const c = g.players.flatMap(q => q.exile).find(x => x.exBy === src.uid); if (!c) break;
      if (!yes(api, '', me, `${srcName}: copy ${nm(c)}?`)) break;
      castCardCopy(api, 'iso', me, c, true);
      break; }
    case 'eldritch': {
      const sac = ctx.item.evCard; const x = 2 + (sac ? cmc(CARDS[sac.origId ?? sac.id] ?? def(sac)) : 0);
      const cs = searchLib(api, '', me, c => isType(c, 'Creature') && cmc(def(c)) <= x, 1, `${srcName}: search for a creature card with mana value ${x} or less.`);
      once('x', () => { if (cs[0]) enter(g, cs[0], me, {}); shuffle(g, P.library); });
      exileSelf(api);
      break; }
    case 'urza': {
      once('s', () => { shuffle(g, P.library); const c = P.library.pop(); if (c) { P.exile.push(c); c.mayPlay = g.turn; c.mayFree = g.turn; log(g, `${srcName} exiles ${nm(c)}; ${P.name} may play it this turn without paying its mana cost.`); } });
      break; }
    case 'buster': {
      const n = ctx.item.event?.amount ?? 0;
      const cands = P.hand.filter(c => !isType(c, 'Land') && cmc(def(c)) <= n);
      if (!cands.length) break;
      const pick = pickCards(api, '', me, cands, 0, 1, 'hand', `${srcName}: you may cast a spell with mana value ${n} or less from your hand without paying its mana cost.`);
      if (pick[0]) castNowStep(g, ctx, key + ':cast', me, pick[0], true);
      break; }
    case 'rangerCaptain': once('x', () => { for (const o of opponents(g, me)) o.ncLockT = g.turn; log(g, `Opponents can't cast noncreature spells this turn.`); }); break;
    case 'etali': {
      const ek = 'ex';
      if (!(ek in ctx.ans)) {
        const found: number[] = [];
        for (const q of g.players) { if (q.lost) continue; while (q.library.length) { const c = q.library.pop()!; q.exile.push(c); if (isNonland(c)) { found.push(c.uid); break; } } }
        ctx.ans[ek] = found;
      }
      const found = (ctx.ans[ek] as number[]).map(u => locate(g, u)).filter(l => l?.zone === 'exile').map(l => l!.c);
      if (!found.length) break;
      const pick = pickCards(api, ':o', me, found, 0, found.length, 'exile', `${srcName}: choose spells to cast without paying their mana costs (cast one at a time).`);
      const order = ctx.ans['order'] as number[] | undefined ?? (ctx.ans['order'] = pick.map(c => c.uid)) as number[];
      for (const u of order) { const c = locate(g, u); if (c?.zone === 'exile') castNowStep(g, ctx, `${key}:cast:${u}`, me, c.c, true); }
      break; }
    case 'etaliPoison': { const pid = ctx.item.event?.player; const n = ctx.item.event?.amount ?? 0; once('x', () => { if (pid === undefined || n <= 0) return; const q = g.players[pid]; q.poison = (q.poison ?? 0) + n; log(g, `${q.name} gets ${n} poison counter${n === 1 ? '' : 's'} (${q.poison}).`); }); break; }
    case 'mizzix': {
      const c = tgt(g, ctx);
      if (c && locate(g, c.uid)?.zone === 'graveyard') { once('e', () => { moveCard(g, c, 'exile'); }); castCardCopy(api, 'm0', me, c, true); }
      exileSelf(api);
      break; }
    case 'mizzixAll': {
      const ek = 'all';
      if (!(ek in ctx.ans)) { const cs = P.graveyard.filter(c => isType(c, 'Instant') || isType(c, 'Sorcery')); for (const c of cs) moveCard(g, c, 'exile'); ctx.ans[ek] = cs.map(c => c.uid); }
      for (const u of ctx.ans[ek] as number[]) { const c = locate(g, u)?.c; if (c) castCardCopy(api, `m${u}`, me, c, true); }
      exileSelf(api);
      break; }
    case 'beseech': {
      const ck = 'found';
      if (!(ck in ctx.ans)) { const cs = searchLib(api, '', me, () => true, 1, `${srcName}: search for a card and exile it face down.`); shuffle(g, P.library); if (cs[0]) P.exile.push(cs[0]); ctx.ans[ck] = cs[0]?.uid ?? -1; }
      const c = (ctx.ans[ck] as number) >= 0 ? locate(g, ctx.ans[ck] as number)?.c : undefined;
      if (!c || locate(g, c.uid)?.zone !== 'exile') break;
      let cast = false;
      const bargained = !!ctx.item.card?.bargained;
      if (bargained && !isType(c, 'Land') && cmc(def(c)) <= 4) cast = castNowStep(g, ctx, key + ':cast', me, c, true);
      once('h', () => { if (!cast && locate(g, c.uid)?.zone === 'exile') { moveCard(g, c, 'hand'); log(g, `${P.name} puts ${nm(c)} into their hand.`); } });
      break; }
    case 'monument': {
      const src = srcOf(g, ctx); if (!src) break;
      if (src.monT !== g.turn) { src.monT = g.turn; src.monUsed = []; }
      const opts = ['Draw a card', 'Create a Treasure token', 'Each opponent loses 3 life'].filter(o => !(src.monUsed ?? []).includes(o));
      if (!opts.length) break;
      const ch = opts.length === 1 && !P.human ? opts[0] : api.ask<string>(key, { pid: me, kind: 'color', options: opts, text: `${srcName}: choose one that hasn't been chosen this turn.` });
      once('x', () => {
        (src.monUsed ??= []).push(ch);
        if (ch === 'Draw a card') draw(g, me, 1);
        else if (ch === 'Create a Treasure token') createToken(g, me, TREASURE);
        else for (const o of opponents(g, me)) loseLife(g, o.id, 3);
      });
      break; }
    case 'recon': { const c = tgt(g, ctx); once('x', () => { if (!c || !findCard(g, c.uid)) return; delete c.attacking; delete c.blocking; delete c.blockedBy; delete c.atkPw; c.tapped = false; for (const b of allBf(g)) if (b.blocking === c.uid) delete b.blocking; log(g, `${nm(c)} is removed from combat and untapped.`); }); break; }
    case 'breach': {
      once('m', () => { for (const q of g.players) if (!q.lost) milled(g, q.id, 10); });
      const chosen: Card[] = [];
      for (const q of g.players) {
        const pool = q.graveyard.filter(c => isType(c, 'Creature') || isType(c, 'Planeswalker'));
        if (!pool.length) continue;
        chosen.push(...pickCards(api, `:${q.id}`, me, pool, 1, 1, 'graveyard', `${srcName}: choose a creature or planeswalker card in ${q.name}'s graveyard.`));
      }
      once('p', () => { for (const c of chosen) if (locate(g, c.uid)?.zone === 'graveyard') moveCard(g, c, 'battlefield', { ctl: me }); for (const c of P.battlefield) if (isType(c, 'Creature') && !subtypes(def(c)).includes('Phyrexian')) (g.ces ??= []).push({ ts: 0, uid: c.uid, until: 'perm', by: me, addSub: ['Phyrexian'] } as never); });
      break; }
    case 'kodama': {
      const c = (ctx.item as { subj?: Card }).subj ?? undefined;
      void c;
      const src = ctx.item.evCard;
      void src;
      const cs = searchLib(api, '', me, c => !!def(c).basic && isType(c, 'Land'), 1, `${srcName}: search for a basic land card.`);
      once('x', () => { if (cs[0]) enter(g, cs[0], me, { tapped: true }); shuffle(g, P.library); });
      break; }
    case 'burgeon': {
      const lands = P.hand.filter(isLandCard);
      const pick = pickCards(api, '', me, lands, 0, 1, 'hand', `${srcName}: you may put a land card from your hand onto the battlefield.`);
      once('x', () => { const c = pick[0]; if (c && P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); enter(g, c, me, {}); } });
      break; }
    case 'scrap': {
      const died = ctx.item.evCard; const mv = died ? cmc(CARDS[died.origId ?? died.id] ?? def(died)) : 0;
      const t = tgt(g, ctx);
      once('x', () => { if (t && locate(g, t.uid)?.zone === 'graveyard' && cmc(def(t)) < mv) { moveCard(g, t, 'hand'); log(g, `${nm(t)} returns to hand.`); } else if (t) log(g, `${nm(t)} doesn't have lesser mana value than ${died ? nm(died) : 'the artifact'}.`); });
      break; }
    case 'bristly': once('x', () => { for (const c of P.battlefield) if (isType(c, 'Creature')) { const n = ctr(c, '+1/+1'); if (n > 0) addCounters(g, c, '+1/+1', n); } }); break;
    case 'taintedPact': {
      const ek = 'seen'; ctx.ans[ek] ??= [] as number[];
      for (let guard = 0; guard < 200; guard++) {
        const seen = (ctx.ans[ek] as number[]);
        const stepK = `step${seen.length}`;
        if (!(stepK in ctx.ans)) {
          const c = P.library.pop(); if (!c) { ctx.ans[stepK] = -1; break; }
          P.exile.push(c); ctx.ans[stepK] = c.uid;
          const dup = seen.some(u => { const o = locate(g, u)?.c; return !!o && nm(o) === nm(c); });
          seen.push(c.uid);
          ctx.ans[stepK + 'dup'] = dup;
        }
        const u = ctx.ans[stepK] as number; if (u < 0) break;
        if (ctx.ans[stepK + 'dup']) break;
        const c = locate(g, u)?.c; if (!c || locate(g, u)?.zone !== 'exile') continue;
        if (yes(api, ':take' + seen.length, me, `${srcName}: put ${nm(c)} into your hand?`)) { once('h' + seen.length, () => { moveCard(g, c, 'hand'); }); break; }
      }
      break; }
    case 'grim': { const c = tgt(g, ctx); const x = ctx.item.x ?? 0; once('x', () => { if (c && findCard(g, c.uid) && x > 0) { c.pp -= x; c.pt -= x; log(g, `${nm(c)} gets -${x}/-${x} until end of turn.`); } }); break; }
    case 'hearthHome': {
      const t = tgt(g, ctx);
      once('e', () => { if (t && findCard(g, t.uid)) { exileCard(g, t); ctx.ans['ex'] = locate(g, t.uid)?.zone === 'exile' ? t.uid : -1; } });
      const cs = searchLib(api, '', me, c => !!def(c).basic && isType(c, 'Land'), 1, `${srcName}: search for a basic land card.`);
      once('p', () => {
        const u = ctx.ans['ex'] as number | undefined; const x = u !== undefined && u >= 0 ? locate(g, u)?.c : undefined;
        if (x && locate(g, x.uid)?.zone === 'exile') moveCard(g, x, 'battlefield', { ctl: me });
        if (cs[0]) enter(g, cs[0], me, {});
        shuffle(g, P.library);
      });
      break; }
    case 'archway': once('x', () => { P.nextImproviseT = g.turn; log(g, `The next spell ${P.name} casts this turn has improvise.`); }); break;
    case 'consultation': {
      const names = [...new Set(P.library.map(nm))].sort();
      if (!names.length) break;
      const chosen = names.length === 1 ? names[0] : api.ask<string>(key, { pid: me, kind: 'color', options: names.slice(0, 60), text: `${srcName}: choose a card name.` });
      once('x', () => {
        for (let i = 0; i < 6 && P.library.length; i++) { const c = P.library.pop()!; P.exile.push(c); }
        while (P.library.length) { const c = P.library.pop()!; if (nm(c) === chosen) { P.hand.push(c); log(g, `${P.name} reveals ${nm(c)} and puts it into their hand.`); break; } P.exile.push(c); }
      });
      break; }
    case 'fieldOfRuin': {
      for (const q of g.players) {
        if (q.lost) continue;
        const cs = searchLib(api, `:${q.id}`, q.id, c => !!def(c).basic && isType(c, 'Land'), 1, `Search your library for a basic land card.`);
        once(`p${q.id}`, () => { if (cs[0]) enter(g, cs[0], q.id, {}); shuffle(g, q.library); });
      }
      break; }
    case 'approach': {
      const self = ctx.item.card;
      once('x', () => {
        const prior = (P.approachCasts ?? 0) >= 2;
        if (self && self.castFrom === 'hand' && prior && (P.approachCasts ?? 0) > 1) { winGame(g, me); return; }
        ctx.item.awayTo = 'seventh';
        gainLife(g, me, 7);
      });
      break; }
    case 'krenko': { const src = srcOf(g, ctx); once('x', () => { if (!src) return; addCounters(g, src, '+1/+1', 1); const n = Math.max(0, power(g, src)); for (let i = 0; i < n; i++) createToken(g, me, GOBLIN); }); break; }
    case 'agadeem': {
      const x = ctx.item.x ?? 0; const seen = new Set<number>();
      once('x', () => { for (const c of tgtCards(g, ctx)) { const mv = cmc(def(c)); if (mv > x || seen.has(mv)) continue; if (locate(g, c.uid)?.zone !== 'graveyard') continue; seen.add(mv); moveCard(g, c, 'battlefield', { ctl: me }); } });
      break; }
    case 'mechanized': {
      const src = srcOf(g, ctx); const host = src?.attachedTo !== undefined ? findCard(g, src.attachedTo) : undefined;
      once('x', () => {
        if (host) tokenCopy(g, me, host);
        const counts = new Map<string, number>();
        for (const c of P.battlefield) if (isType(c, 'Artifact')) counts.set(nm(c), (counts.get(nm(c)) ?? 0) + 1);
        if ([...counts.values()].some(n => n >= 8)) winGame(g, me);
      });
      break; }
    case 'chainOfVapor': {
      const c = tgt(g, ctx); if (!c) break;
      const who = ctl(c);
      once('b', () => { if (findCard(g, c.uid)) { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to its owner's hand.`); } });
      const q = g.players[who]; const lands = q.battlefield.filter(x => isType(x, 'Land'));
      if (!lands.length || q.lost) break;
      if (!yes(api, ':sac', who, `${srcName}: sacrifice a land to copy ${srcName}?`)) break;
      const pick = pickCards(api, ':l', who, lands, 1, 1, 'battlefield', `${srcName}: sacrifice a land.`);
      once('s', () => { if (pick[0] && findCard(g, pick[0].uid)) sacrifice(g, pick[0]); ctx.ans['sacked'] = !!pick[0]; });
      if (!ctx.ans['sacked']) break;
      if (!yes(api, ':copy', who, `${srcName}: copy ${srcName}?`)) break;
      const self = ctx.item.card; if (!self) break;
      castCardCopyAs(api, 'cov', who, self);
      break; }
    case 'lastMarch': {
      once('d', () => { const n = Math.max(0, ...P.battlefield.filter(c => isType(c, 'Creature')).map(c => toughness(g, c))); draw(g, me, n); });
      const cs = P.hand.filter(c => isType(c, 'Creature'));
      const pick = pickCards(api, '', me, cs, 0, cs.length, 'hand', `${srcName}: put any number of creature cards from your hand onto the battlefield.`);
      once('p', () => { for (const c of pick) if (P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); enter(g, c, me, {}); } });
      break; }
    case 'eerie': {
      const ids: number[] = [];
      once('x', () => { for (const c of tgtCards(g, ctx)) if (findCard(g, c.uid)) { exileCard(g, c); if (locate(g, c.uid)?.zone === 'exile') ids.push(c.uid); } if (ids.length) addDelayed(g, ctx, { at: 'endStep', label: 'return the exiled creatures', effects: ids.map(u => ({ op: 'ret', who: `uid:${u}`, dest: 'battlefield' as const, zone: 'exile' as const })) }); });
      break; }
    case 'kardur': {
      const src = srcOf(g, ctx);
      once('x', () => { for (const o of opponents(g, me)) for (const c of o.battlefield) if (isType(c, 'Creature')) c.kardurBy = me; log(g, `Until ${P.name}'s next turn, creatures opponents control attack each combat if able and attack a player other than ${P.name} if able.`); void src; });
      break; }
    case 'stageCopy': {
      const src = srcOf(g, ctx); const t = tgt(g, ctx);
      once('x', () => { if (src && t && findCard(g, t.uid)) becomeCopy(g, src, t, { abil: [STAGE_ABILITY] }); });
      break; }
    case 'led': {
      once('d', () => { for (const c of [...P.hand]) discardCard(g, c); });
      const col = api.ask<string>(key, { pid: me, kind: 'color', options: ['W', 'U', 'B', 'R', 'G'], text: `${srcName}: add three mana of any one color.` });
      once('m', () => { for (let i = 0; i < 3; i++) poolAdd(P, col, findCard(g, ctx.item.sourceUid) ?? ctx.item.card); });
      break; }
    default:
      return false;
  }
  return true;
}

function exileSelf(api: FrcApi) {
  const self = api.ctx.item.card;
  api.once('exileSelf', () => { if (!self) return; const l = locate(api.g, self.uid); if (l && l.zone !== 'exile') { moveCard(api.g, self, 'exile'); log(api.g, `${nm(self)} is exiled.`); } });
}
/** Chain of Vapor copy: cast a copy controlled by `pid`. */
function castCardCopyAs(api: FrcApi, k: string, pid: number, c: Card) { castCardCopy(api, k, pid, c, true); }
const STAGE_ABILITY = { label: "Become a copy of target land, except it has this ability", mana: { generic: 2 }, tap: true, tslots: [{ who: 'perm' as const, f: { types: ['Land'] } }], effects: [{ op: 'script', kind: 'b3:stageCopy' }] };
void INSECT; void isTypeOrSub; void phaseOut;
