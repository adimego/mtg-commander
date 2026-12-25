import { p4bSearchPool } from './p4b';
import { exec_life } from './effects/life';
import { exec_damage } from './effects/damage';
import { exec_zones } from './effects/zones';
import { exec_permanents } from './effects/permanents';
import { exec_mana_stack } from './effects/mana-stack';
import { exec_copies } from './effects/copies';
import { putStackCopy, copyStackEvent, applyCopyPlus } from './copies';
import { exec_control_flow } from './effects/control-flow';
import { AI, CARDS, COLORS, G_, LAND_TYPES, MONARCH_SRC, addCounters, addPlayerCounters, addTempRepl, alive, applyControlAura, applyLeylineLuck, applyToGyRepl, answerDmgChoice, askAtkTax, atkTaxPend, attackers, becomeCopy, bloodletterMul, canCast, castSpell, changeControl, checkState, cmc, cmdAnswer, cmdHLToCommand, cmdHandLibResolve, cmdHandLibScan, cmdZoneOf, colorPips, condOk, copyModId, createToken, creatures, ctl, ctr, dealDamage, declareAttackers0, def, describeTarget, destroy, devotionTo, discardCard, draw, emit, engineHooks, enter, exileCard, expandManaSym, findAny, findCard, flipFace, flushTriggers, frontDef, frontFace, gainLife, givePriority, hasKw, hasPStatic, inst, isCommander, isPermanentCard, isType, isTypeOrSub, layer, leaveCleanup, legalTargets, lifeLocked, liveSources, locate, log, lose, loseLife, manaAvailable, manaMult, manaTag, manifestCard, matches, millCount, moveCard, nextLeyline, nextTs, nm, oppIds, opponents, partyCount, pay, planPayment, power, proliferateChoose, putInGy, rand, sacrifice, scriptRunners, shuffle, slotOf, slotTargets, spellSlots, subtypes, toGraveyardOrCommand, tokEnter, tokLeave, toughness, valgavothExile, validSlot, valueOf, winGame } from '../engine';
import type { Amt, CE, Card, Player, CardDef, Color, Cost, Decision, Effect, Filter, Game, ManaSym, PRef, Payment, Ref, ResCtx, StackItem, TCtx, Target, TokenSpec, Watch } from '../engine';
import { poolAdd, provIs } from './mana-prov';

// ---------------- resolution ----------------
const WAIT = { wait: true };
export const costText = (c: Cost) => `${c.x ? '{X}'.repeat(c.x) : ''}${c.generic ? `{${c.generic}}` : ''}${(c.hyb ?? []).map(h => `{${h.replace('|', '/')}}`).join('')}${(['W', 'U', 'B', 'R', 'G', 'C'] as const).map(k => `{${k}}`.repeat(c[k] || 0)).join('')}${(c.phy ?? []).map(k => `{${k}/P}`).join('')}${c.E ? '{E}'.repeat(c.E) : ''}` || '{0}';
export function addCost(a: Cost, b: Cost): Cost {
  const r: Cost = { generic: (a.generic ?? 0) + (b.generic ?? 0) };
  for (const k of ['W', 'U', 'B', 'R', 'G', 'C', 'x', 'life', 'E'] as const) { const n = (a[k] ?? 0) + (b[k] ?? 0); if (n) r[k] = n; }
  if (a.hyb?.length || b.hyb?.length) r.hyb = [...(a.hyb ?? []), ...(b.hyb ?? [])];
  if (a.phy?.length || b.phy?.length) r.phy = [...(a.phy ?? []), ...(b.phy ?? [])];
  return r;
}
/** Combined front+back face for Fuse. */
export function fusedDef(d: CardDef): CardDef | null {
  const b = d.back; if (!d.fuse || !b) return null;
  const tslots = [...spellSlots(d), ...spellSlots(b)];
  return { ...d, cost: addCost(d.cost, b.cost), colors: [...new Set([...d.colors, ...b.colors])] as Color[], spell: { effects: [...(d.spell?.effects ?? []), ...(b.spell?.effects ?? [])], tslots: tslots.length ? tslots : undefined } };
}
function withFused<T>(c: Card, fn: () => T): T {
  const f = frontDef(c); const fd = f && fusedDef(f); if (!fd) return fn();
  const nid = `${f.id}#fuse`; CARDS[nid] ??= { ...fd, id: nid };
  const id0 = c.id; const face0 = c.face; c.id = nid; delete c.face;
  try { return fn(); } finally { c.id = id0; if (face0) c.face = face0; else delete c.face; }
}
function resolveTop(g: Game): boolean {
  const it = g.stack.pop()!;
  const slots = it.tslots ?? (it.targetSpec ? [slotOf(it.targetSpec)] : []);
  const ts = it.targets ?? (it.target ? [it.target] : []);
  if (ts.some(Boolean)) {
    const x: TCtx = { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, xVal: it.x };
    const ok = ts.map((t, i) => !!t && !!slots[i] && validSlot(g, it.controller, { ...slots[i], opt: false }, t, { ...x, taken: ts.map((u, j) => j === i ? undefined : u), takenSlots: slots }));
    if (!ok.some(Boolean) && it.p3dBestow && it.card) { it.p3dBestow = false; it.targets = []; it.target = undefined; log(g, `${it.label}: its target is illegal, so it stops being bestowed and resolves as a creature spell.`); } // CR 702.103e
    else if (!ok.some(Boolean)) { log(g, `${it.label} fizzles (target is gone).`); if (it.card) spellAway(g, it); return true; }
    it.targets = ts.map((t, i) => (ok[i] ? t : undefined)); it.target = it.targets.find(Boolean);
  }
  if (it.ifc && !condOk(g, it.controller, it.ifc, findCard(g, it.sourceUid) ?? it.evCard ?? locate(g, it.sourceUid)?.c, it.event, it.evCard)) { log(g, `${it.label}: condition no longer true, no effect.`); return true; }
  if (it.kind === 'spell' && it.card?.giftPromised && it.card.giftTo !== undefined && def(it.card).gift === 'card') { draw(g, it.card.giftTo, 1); } else if (it.kind === 'spell' && it.card?.giftPromised && it.card.giftTo !== undefined && def(it.card).gift === 'fish') { createToken(g, it.card.giftTo, { name: 'Fish', p: 1, t: 1, colors: ['U'], types: ['Creature'], sub: ['Fish'] }, { tapped: true }); log(g, `${g.players[it.card.giftTo].name} creates a tapped 1/1 blue Fish creature token (gift).`); }
  if (it.kind === 'spell' && it.card && def(it.card).readAhead && isPermanentCard(def(it.card)) && !it.aeDone) { it.aeDone = true; it.effects = [...(def(it.card).asEnters ?? []), { op: 'script', kind: 'enterPerm' }, { op: 'script', kind: 'readAheadLore' }]; }
  else if (it.kind === 'spell' && isPermanentCard(def(it.card!)) && def(it.card!).asEnters && !it.aeDone) { it.aeDone = true; it.effects = [...def(it.card!).asEnters!, { op: 'script', kind: 'enterPerm' }]; }
  else if (it.kind === 'spell' && isPermanentCard(def(it.card!))) {
    const c = it.card!; const d = def(c); c.wasCast = true; delete c.p3dNecroUid;
    if (d.aura && d.aura.who === 'player') { const tp = it.target?.player; if (tp === undefined || g.players[tp].lost) { log(g, `${d.name} has no player to enchant.`); spellAway(g, it); return true; } enter(g, c, it.controller, {}); c.encP = tp; log(g, `${d.name} enchants ${g.players[tp].name}.`); } // Phase 3d: Auras that enchant a player
    else if (it.p3dBestow) { const host = it.target?.card; enter(g, c, it.controller, host !== undefined ? { attachTo: host } : {}); if (host !== undefined && c.attachedTo === host) { c.p3dBestowed = true; c.asEnch = true; log(g, `${d.name} is bestowed onto ${nm(findCard(g, host) ?? c)}.`); } }
    else if (d.aura) { const host = it.target?.card; if (host === undefined) { log(g, `${d.name} has nothing to enchant.`); spellAway(g, it); return true; } enter(g, c, it.controller, { attachTo: host }); }
    else enter(g, c, it.controller, {});
    if (c.enterCtr && findCard(g, c.uid)) { const ec = c.enterCtr; delete c.enterCtr; if (ec.kind === 'loyalty') c.counters = { ...(c.counters ?? {}), loyalty: ctr(c, 'loyalty') + ec.n }; else addCounters(g, c, ec.kind, ec.n); }
    if (c.sneakAtk) { const sa = c.sneakAtk; delete c.sneakAtk; c.sneakPaid = true; if (isType(c, 'Creature') && g.step !== 'end' && g.step !== 'cleanup' && g.step !== 'main2' && (sa.atkPw === undefined || findCard(g, sa.atkPw)) && !g.players[sa.attacking]?.lost) { c.tapped = true; c.attacking = sa.attacking; if (sa.atkPw !== undefined) c.atkPw = sa.atkPw; c.blockedBy = []; log(g, `${nm(c)} enters tapped and attacking.`); } else c.tapped = true; }
    if (c.warpCast) { delete c.warpCast; (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: it.controller, sourceId: c.id, sourceUid: c.uid, label: `exile ${nm(c)} (warp)`, effects: [{ op: 'warpExile', who: `uid:${c.uid}` }] }); }
    checkState(g); return true;
  }
  log(g, `${it.label.replace(/\.$/, "")} resolves.`);
  g.res = { item: it, i: 0, ans: {}, chosen: [], created: [] };
  return continueRes(g);
}
function spellAway(g: Game, it: StackItem, resolved = false) { if (!it.card) return; if (it.card.prepFor !== undefined || it.card.isCopy) return; // a copy ceases to exist
  if (it.card.faceDown && it.card.morphCast) { delete it.card.faceDown; delete it.card.eff; delete it.card.morphCast; log(g, `${CARDS[it.card.id].name} is revealed.`); }
  if (resolved && it.rebound && !it.flashback) { const c = it.card; frontFace(c); g.players[c.owner].exile.push(c); c.reboundT = g.turn; (g.delayed ??= []).push({ at: 'upkeep', pid: it.controller, turnAfter: g.turn, controller: it.controller, sourceId: c.id, sourceUid: c.uid, label: `Rebound — you may cast ${nm(c)} from exile without paying its mana cost.`, effects: [{ op: 'rebound' }] }); log(g, `${nm(c)} is exiled (rebound).`); return; }
  if (resolved && !it.flashback && def(it.card).adventure) { const c = it.card; frontFace(c); g.players[c.owner].exile.push(c); c.onAdv = true; log(g, `${nm(c)} goes on an adventure (exiled; its creature may be cast later).`); return; }
  frontFace(it.card);
  if (resolved && (it.awayTo === 'shuffleIn' || it.awayTo === 'seventh')) { const c = it.card; const own = g.players[c.owner]; frontFace(c);
    if (it.awayTo === 'shuffleIn') { own.library.push(c); shuffle(g, own.library); log(g, `${nm(c)} is shuffled into its owner's library.`); }
    else { own.library.splice(Math.max(0, own.library.length - 6), 0, c); log(g, `${nm(c)} is put into ${own.name}'s library seventh from the top.`); }
    return; }
  if (resolved && it.awayTo === 'bottom') { g.players[it.card.owner].library.unshift(it.card); log(g, `${nm(it.card)} is put on the bottom of its owner's library.`); return; }
  if (it.awayTo === 'exile') { g.players[it.card.owner].exile.push(it.card); log(g, `${nm(it.card)} is exiled.`); return; }
  if (it.card.p4bGyExile) { delete it.card.p4bGyExile; g.players[it.card.owner].exile.push(it.card); log(g, `${nm(it.card)} is exiled instead of being put into a graveyard.`); return; }
  if (it.card.exileAfter) { delete it.card.exileAfter; g.players[it.card.owner].exile.push(it.card); log(g, `${nm(it.card)} is exiled instead.`); return; }
  if (it.buyback) { g.players[it.card.owner].hand.push(it.card); log(g, `${nm(it.card)} is returned to its owner's hand (buyback).`); }
  else if (it.flashback) { g.players[it.card.owner].exile.push(it.card); log(g, `${nm(it.card)} is exiled (flashback).`); } else toGraveyardOrCommand(g, it.card, it.controller); }
function continueRes(g: Game): boolean {
  const ctx = g.res!;
  try { while (ctx.i < ctx.item.effects.length) { exec(g, ctx, ctx.item.effects[ctx.i], String(ctx.i)); ctx.i++; layer(g); cmdHandLibScan(g); hooksReady().afterEffect(g); if (g.decision?.key.startsWith('cmdhl:')) throw WAIT; } }
  catch (e) { if (e === WAIT) return false; throw e; }
  g.res = null;
  if (ctx.item.kind === 'spell') spellAway(g, ctx.item, true);
  checkState(g);
  return true;
}
/** Answer the current decision (human). */
export function answerDecision(g: Game, a: unknown) {
  const d = g.decision; if (!d) return false; g.decision = null;
  if (d.key.startsWith('cmdhl:')) {
    const uid = +d.key.slice(6); const pend = (g.cmdHLPend ??= []); const x = pend[0]?.uid === uid ? pend.shift() : undefined;
    const c = locate(g, uid)?.c;
    if (x && c) { if (a) cmdHLToCommand(g, c, x.zone); else log(g, `${g.players[c.owner].name} leaves ${nm(c)} in their ${x.zone}.`); }
    cmdHandLibResolve(g);
    if ((g.decision as Game['decision'])?.key.startsWith('cmdhl:')) return true;
    const ctx = g.res;
    if (ctx) { const mana = ctx.mana; if (continueRes(g) && !mana && g.winner === null) givePriority(g); else if (mana && !g.res) checkState(g); return true; }
    checkState(g);
    if (!g.decision && !g.res && !g.choice && g.priority !== null) flushTriggers(g);
    return true;
  }
  if (d.key.startsWith('cmdzone:')) {
    const uid = +d.key.slice(8); const zone = cmdZoneOf(g, uid); const c = locate(g, uid)?.c;
    if (c && zone) cmdAnswer(g, c, zone, !!a); else (g.cmdSeen ??= {})[uid] = null;
    checkState(g);
    if (!g.decision && !g.res && !g.choice && g.priority !== null) flushTriggers(g);
    return true;
  }
  if (d.key.startsWith('p3aDmg:')) { answerDmgChoice(g, !!a); if (!g.res && !g.decision && !g.choice && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('atkTax:')) {
    const P = atkTaxPend.get(g); if (!P) return false;
    const q = P.queue.shift()!;
    // Phase 3a: Phyrexian attack taxes answer with an option string.
    P.pay[q.uid] = typeof a === 'string' ? (a === 'Pay 2 life' ? 'life' : a.startsWith('Pay ')) : !!a;
    log(g, `${g.players[P.pid].name} ${a ? 'chooses to pay' : 'declines to pay'} {${q.n}} for ${findCard(g, q.uid) ? nm(findCard(g, q.uid)!) : 'a creature'} to attack.`);
    if (P.queue.length) { askAtkTax(g); return true; }
    declareAttackers0(g, P.pid, P.list);
    atkTaxPend.delete(g);
    checkState(g); if (!g.res && !g.decision && !g.choice && g.priority !== null) flushTriggers(g);
    return true;
  }
  if (d.key.startsWith('chekov:') && !g.res) {
    (g.chekovAns ??= {})[d.key] = a;
    draw(g, d.pid, g.drawOpen?.n ?? 1);
    if (g.decision) return true;
    if (g.chekovAfter === 'drawStep') {
      delete g.chekovAfter;
      emit(g, 'drawStep', { player: d.pid });
      checkState(g);
      if (g.winner === null) givePriority(g);
    }
    return true;
  }
  if (d.kind === 'cast') delete g.castNow;
  if (d.kind === 'order') {
    const order = (a as number[]).map(i => d.items[i]).filter(Boolean); const rest = d.items.filter(x => !order.includes(x));
    const mine = [...order, ...rest].reverse(); // first listed resolves first = goes on the stack last
    const N = g.players.length; const others = g.pending.filter(x => !d.items.includes(x));
    g.pending = [...others, ...mine].sort((x, y) => ((x.controller - g.active + N) % N) - ((y.controller - g.active + N) % N));
    g.ordered = true; flushTriggers(g); return true;
  }
  if (d.key.startsWith('ltype:')) { const c = findCard(g, +d.key.slice(6)); if (c) { c.chosenType = String(a); log(g, `${g.players[d.pid].name} chooses ${c.chosenType} for ${nm(c)}.`); layer(g);
      if ((c as Card & { shockAfter?: boolean }).shockAfter) { delete (c as Card & { shockAfter?: boolean }).shockAfter; checkState(g); g.decision = { key: `shock:${c.uid}`, pid: d.pid, kind: 'may', text: `Pay ${def(c).shock ?? 2} life so ${def(c).name} enters untapped?`, src: c.id } as Decision; return true; } }
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('ctype:')) { const c = findCard(g, +d.key.slice(6)); if (c) { setChosen(g, c, String(a)); log(g, `${g.players[d.pid].name} chooses ${c.chosenType} for ${nm(c)}.`); if ((def(c).statics ?? []).some(st => st.k === 'bannerKinship')) bannerCounters(g, c); layer(g); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('ccol:')) { const c = findCard(g, +d.key.slice(5)); if (c) { c.chosenColor = String(a) as Color; log(g, `${g.players[d.pid].name} chooses ${c.chosenColor} for ${nm(c)}.`); layer(g); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('shock:')) { const c = findCard(g, +d.key.slice(6)); if (c && a) { loseLife(g, d.pid, def(c).shock ?? 2); c.tapped = false; log(g, `${g.players[d.pid].name} pays ${def(c).shock} life; ${nm(c)} is untapped.`); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('unleash:')) { const c = findCard(g, +d.key.slice(8)); if (c && a) { addCounters(g, c, '+1/+1', 1); log(g, `${nm(c)} unleash: +1/+1 counter.`); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('riot:')) { const c = findCard(g, +d.key.slice(5)); if (c) { if (a) { c.kw = [...(c.kw ?? []), 'haste']; log(g, `${nm(c)} riot: haste.`); } else { addCounters(g, c, '+1/+1', 1); log(g, `${nm(c)} riot: +1/+1 counter.`); } } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('tribute:')) {
    const c = findCard(g, +d.key.slice(8));
    if (c) {
      delete c.tributePending;
      const n = def(c).tribute ?? 0;
      if (a && n) { addCounters(g, c, '+1/+1', n, d.pid); c.tributePaid = true; log(g, `${g.players[d.pid].name} pays tribute: ${nm(c)} gets ${n} +1/+1 counters.`); }
      else log(g, `${g.players[d.pid].name} doesn't pay tribute on ${nm(c)}.`);
      emit(g, 'etb', { player: ctl(c) }, c);
    }
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key.startsWith('leyline:')) {
    const loc = locate(g, +d.key.slice(8)); const c = loc?.c;
    if (c && a && loc?.zone === 'hand') { moveCard(g, c, 'battlefield', { ctl: d.pid }); log(g, `${g.players[d.pid].name} begins the game with ${nm(c)} on the battlefield.`); if (def(c).leylineLuck) { if (applyLeylineLuck(g, c, d.pid)) return true; } }
    nextLeyline(g); return true;
  }
  if (d.key.startsWith('luckexile:')) {
    const loc = locate(g, +d.key.slice(10)); const c = loc?.c; const p = g.players[d.pid];
    const u = Array.isArray(a) ? (a as number[])[0] : undefined; const x = u !== undefined ? p.hand.find(q => q.uid === u) : undefined;
    if (x) { p.hand = p.hand.filter(q => q !== x); p.exile.push(x); log(g, `${p.name} exiles ${nm(x)} (Gemstone Caverns).`); }
    nextLeyline(g); return true;
  }
  if (d.key.startsWith('frostnc:')) {
    const held = g.holdEnter; delete g.holdEnter;
    if (!held) return true;
    held.c.siegeMode = a === 'Temur' ? 'temur' : 'jeskai'; log(g, `${g.players[held.pid].name} chooses ${held.c.siegeMode === 'temur' ? 'Temur' : 'Jeskai'} (Frostcliff Siege).`);
    enter(g, held.c, held.pid);
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key.startsWith('mocknc:')) {
    const held = g.holdEnter; delete g.holdEnter;
    if (!held) return true;
    const u = Array.isArray(a) ? (a as number[])[0] : undefined; const t = u !== undefined ? findCard(g, u) : undefined;
    if (t && isType(t, 'Creature') && cmc(def(t)) <= 0) becomeCopy(g, held.c, t, { addSub: ['Bird'], kw: ['flying'] });
    held.c.mockDone = true; enter(g, held.c, held.pid);
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key.startsWith('diamond:')) {
    const held = g.holdEnter; delete g.holdEnter;
    if (!held) return true;
    const p = g.players[held.pid]; const lands = p.hand.filter(x => x !== held.c && isType(x, 'Land'));
    if (a && lands.length) { const land = lands.sort((x, y) => cmc(def(x)) - cmc(def(y)))[0]; discardCard(g, land); log(g, `${p.name} discards ${nm(land)} so ${nm(held.c)} can enter.`); held.c.enterPaid = true; enter(g, held.c, held.pid); }
    else { log(g, `${nm(held.c)} is put into ${p.name}'s graveyard (no land discarded).`); toGraveyardOrCommand(g, held.c); }
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key === 'cleanupDiscard' && d.kind === 'pick') {
    const p = g.players[d.pid];
    const uids = Array.isArray(a) ? [...new Set(a as number[])] : [];
    const chosen = uids.map(u => p.hand.find(c => c.uid === u)).filter((c): c is Card => !!c);
    if (chosen.length !== d.min) { g.decision = d; return false; }
    for (const c of chosen) discardCard(g, c);
    leaveCleanup(g);
    return true;
  }
  const ctx = g.res; if (!ctx) return false;
  ctx.ans[d.key] = a;
  const mana = ctx.mana;
  if (continueRes(g) && !mana && g.winner === null) givePriority(g);
  else if (mana && !g.res) checkState(g);
  return true;
}
type DOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
function ask<T>(g: Game, ctx: ResCtx, key: string, d: DOmit<Decision, 'key'>): T {
  if (key in ctx.ans) return ctx.ans[key] as T;
  const dd = { ...d, key, src: ctx.item.sourceId } as Decision;
  if (!g.players[d.pid].human) { const a = AI.decide(g, dd); ctx.ans[key] = a; return a as T; }
  g.decision = dd; throw WAIT;
}
const sameTarget = (a?: Target, b?: Target) => !!a && !!b && a.card === b.card && a.player === b.player && a.stack === b.stack;
/** Pick among legal targets for one slot, covering card, player, and any-target (card or player). */
function pickTargetAmong(g: Game, ctx: ResCtx, key: string, pid: number, legal: Target[], cur: Target, text: string): Target {
  const cards = legal.filter(x => x.card !== undefined);
  const players = legal.filter(x => x.player !== undefined);
  const stacks = legal.filter(x => x.stack !== undefined);
  const kinds: string[] = [];
  if (cards.length) kinds.push('A permanent or card');
  if (players.length) kinds.push('A player');
  if (stacks.length) kinds.push('A spell or ability');
  const kind = kinds.length <= 1 ? kinds[0] : ask<string>(g, ctx, `${key}:kind`, { pid, kind: 'color', options: kinds, text: `${text} Choose a kind of target.` });
  if (kind === 'A player') {
    const ids = [...new Set(players.map(x => x.player!))];
    const p = ids.length === 1 ? ids[0] : ask<number>(g, ctx, `${key}:p`, { pid, kind: 'player', players: ids, text });
    return { player: p };
  }
  if (kind === 'A spell or ability') {
    if (stacks.length <= 1) return stacks[0] ?? cur;
    const labels = stacks.map(s => { const it = g.stack.find(x => x.id === s.stack); const base = it ? it.label : `spell #${s.stack}`; return `${base} (#${s.stack})`; });
    const pick = ask<string>(g, ctx, `${key}:s`, { pid, kind: 'color', options: labels, text });
    return stacks[Math.max(0, labels.indexOf(pick))] ?? stacks[0];
  }
  const cands = cards.map(x => locate(g, x.card!)?.c).filter((c): c is Card => !!c);
  if (cands.length <= 1) return cands[0] ? { card: cands[0].uid } : cur;
  cands.sort((a, b) => (a.uid === cur.card ? 1 : 0) - (b.uid === cur.card ? 1 : 0));
  const a = ask<number[]>(g, ctx, `${key}:c`, { pid, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'any', text });
  return { card: a[0] };
}
/** You may choose new targets for a copy (Replicate, Storm, Casualty, Conspire, Twincast). May keep the original. */
export function chooseTargetsForCopy(g: Game, ctx: ResCtx, key: string, pid: number, orig: StackItem): (Target | undefined)[] {
  const slots = orig.tslots ?? (orig.targetSpec ? [slotOf(orig.targetSpec)] : []);
  const ts0 = orig.targets ?? (orig.target ? [orig.target] : []);
  if (!ts0.some(Boolean)) return ts0;
  const tctx = { selfStackId: orig.id, srcId: orig.sourceId, srcUid: orig.sourceUid };
  const legalPer = ts0.map((_, j) => slots[j] ? slotTargets(g, pid, slots[j], tctx) : [] as Target[]);
  const hasAlt = ts0.some((t, j) => legalPer[j].some(x => !sameTarget(x, t)));
  if (!hasAlt) return ts0;
  if (!g.players[pid].human) {
    // Prefer a different legal card target when one exists (existing Replicate AI). Leave player/stack targets alone so Storm / pings keep their aimed player.
    return ts0.map((t, j) => {
      if (!t || t.card === undefined) return t;
      return legalPer[j].find(x => x.card !== undefined && !sameTarget(x, t)) ?? t;
    });
  }
  const name = orig.card ? nm(orig.card) : orig.label;
  if (!ask<boolean>(g, ctx, `${key}:may`, { pid, kind: 'may', text: `Choose new targets for the copy of ${name}?` })) return ts0;
  return ts0.map((t, j) => {
    const legal = legalPer[j];
    if (!t || !slots[j] || !legal.some(x => !sameTarget(x, t))) return t;
    return pickTargetAmong(g, ctx, `${key}:t${j}`, pid, legal, t, `Choose a target for the copy of ${name}.`);
  });
}
const stackSpell = (g: Game, ctx: ResCtx) => g.stack.find(s => s.kind === 'spell' && s.card && (s.card.uid === ctx.item.evCard?.uid || s.card.uid === ctx.item.sourceUid || s.sourceUid === ctx.item.sourceUid));
function pushSpellCopies(g: Game, orig: StackItem, pid: number, copies: (Target | undefined)[][], logLine: string, ctx?: ResCtx, key?: string) {
  if (!orig.card) return;
  copyStackEvent(g, orig, { controller: pid, copies, ctx, key });
  log(g, logLine);
  // (replacement copies are added by the callers, outside their `once`)
}
/** Mirrormind Crown: the first time you would create tokens this turn, you may create that many copies of the equipped creature instead. Returns a card id (the copy) or the original token spec. */
function crownInstead(g: Game, ctx: ResCtx, key: string, pid: number, tok: TokenSpec): string | TokenSpec {
  const crown = g.players[pid]?.battlefield.find(c => def(c).crown && c.attachedTo !== undefined && c.crownT !== g.turn);
  const host = crown?.attachedTo !== undefined ? findCard(g, crown.attachedTo) : undefined;
  if (!crown || !host || !isType(host, 'Creature')) return tok;
  const yes = ask<boolean>(g, ctx, key, { pid, kind: 'may', text: `${nm(crown)}: create copies of ${nm(host)} instead?` });
  crown.crownT = g.turn;
  if (!yes) return tok;
  return (CARDS[host.origId ?? host.id] ?? def(host)).id;
}
const srcOf = (g: Game, ctx: ResCtx) => locate(g, ctx.item.sourceUid)?.c;
/** Resolve "mana value X or less" filters against the resolving ability's X. */
const fX = (g: Game, ctx: ResCtx, f: Filter | undefined): Filter | undefined => { if (!f || (!f.mvLEX && !f.mvEqX)) return f; const x = amt(g, ctx, 'X'); return { ...f, mvLEX: undefined, mvEqX: undefined, mvLE: x, ...(f.mvEqX ? { mvGE: x } : {}) }; };
export function refCards(g: Game, ctx: ResCtx, r: Ref | undefined): Card[] {
  if (!r) return [];
  if (typeof r === 'object' && (r.all.mvLEX || r.all.mvEqX)) r = { ...r, all: fX(g, ctx, r.all)! };
  if (typeof r === 'object') {
    const pid = ctx.item.controller;
    if (r.zone === 'graveyard') return g.players.flatMap(p => p.graveyard).filter(c => matches(g, c, r.all, pid));
    return g.players.flatMap(p => p.battlefield).filter(c => {
      if (r.all.ctrlT !== undefined) { const t = ctx.item.targets?.[r.all.ctrlT]; if (t?.player === undefined || ctl(c) !== t.player) return false; }
      return matches(g, c, r.all, pid, ctx.item.sourceUid);
    });
  }
  if (r === 'yours') return g.players[ctx.item.controller].battlefield;
  if (r === 'you') return [];
  if (r === 'self') { const s = srcOf(g, ctx); return s ? [s] : []; }
  if (r.startsWith('uid:')) { const l = locate(g, +r.slice(4)); return l ? [l.c] : []; }
  if (r === 'ev') return ctx.item.evCard ? [locate(g, ctx.item.evCard.uid)?.c ?? ctx.item.evCard] : [];
  if (r === 'evAll') { const es = (ctx.item as { b4gCards?: Card[] }).b4gCards ?? (ctx.item as { evCards?: Card[] }).evCards ?? (ctx.item.evCard ? [ctx.item.evCard] : []); return es.map(c => locate(g, c.uid)?.c ?? c); }
  if (r === 'created') return ctx.created;
  if (r === 'chosen') return ctx.chosen;
  if (r === 'attached') { const s = findCard(g, ctx.item.sourceUid); const h = s?.attachedTo !== undefined ? findCard(g, s.attachedTo) : undefined; return h ? [h] : []; }
  if (r === 'targets') return (ctx.item.targets ?? []).flatMap(t => (t?.card !== undefined ? [locate(g, t.card)?.c].filter((x): x is Card => !!x) : []));
  const rm = /^tr:(\d+)-(\d+)$/.exec(r); if (rm) { const out: Card[] = []; for (let i = +rm[1]; i <= +rm[2]; i++) { const t = ctx.item.targets?.[i]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (l) out.push(l.c); } return out; }
  const m = /^t(\d+)$/.exec(r); if (m) { const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : []))[+m[1]]; if (t?.card !== undefined) { const l = locate(g, t.card); return l ? [l.c] : []; } }
  return [];
}
export function refPlayers(g: Game, ctx: ResCtx, r: PRef | undefined): number[] {
  const me = ctx.item.controller;
  if (!r || r === 'you') return [me];
  if (r === 'opps') return opponents(g, me).map(p => p.id);
  if (r === 'all') return alive(g).map(p => p.id);
  if (r === 'evp') return ctx.item.event?.player !== undefined ? [ctx.item.event.player] : [];
  if (r === 'active') return [g.active];
  if (r === 'def') { const s = findCard(g, ctx.item.sourceUid); return s?.attacking !== undefined ? [s.attacking] : []; }
  const m = /^(ctl:|owner:)?(t\d+|ev|self)$/.exec(r);
  if (m) {
    if (!m[1] && m[2].startsWith('t')) { const t = (ctx.item.targets ?? [])[+m[2].slice(1)]; if (t?.player !== undefined) return [t.player]; }
    if (m[1] && m[2].startsWith('t')) { const t = (ctx.item.targets ?? [])[+m[2].slice(1)]; if (t?.stack !== undefined) { const it = g.stack.find(s => s.id === t.stack); return it ? [it.controller] : []; } }
    const cs = refCards(g, ctx, m[2]); return cs.length ? [ctl(cs[0])] : [];
  }
  return [];
}
export function amt(g: Game, ctx: ResCtx, a: Amt | undefined): number {
  if (a === undefined) return 0; if (typeof a === 'number') return a;
  const me = ctx.item.controller;
  if (typeof a === 'object' && 'maxOppArts' in a) return Math.max(0, ...opponents(g, me).map(o => o.battlefield.filter(x => isType(x, 'Artifact')).length));
  if (typeof a === 'string') {
    if (a === 'X') return ctx.item.x ?? findCard(g, ctx.item.sourceUid)?.x ?? 0;
    if (a === 'ev') return ctx.item.event?.amount ?? 0;
    if (a === 'excess') return ctx.excess ?? 0;
    if (a === 'speed') return g.players[me].speed ?? 0;
    if (a === 'spent') return ctx.item.event?.spent ?? 0;
    if (a === 'chosen') return ctx.chosen.length;
    if (a === 'created') return ctx.created.length;
    if (a === 'destroyed' || a === 'destroyedNonArt') return (ctx.ans[a] as number) ?? 0;
    if (a === 'kicked') return ctx.item.x ?? (ctx.item.kicked ? 1 : 0);
    return 0;
  }
  if ('pips' in a) { const c = ctx.item.evCard; return c ? colorPips(def(c), a.pips) : 0; }
  if ('maxPow' in a) return Math.max(0, ...g.players[me].battlefield.filter(c => isType(c, 'Creature') && matches(g, c, a.maxPow, me, ctx.item.sourceUid)).map(c => power(g, c)));
  if ('count' in a) {
    const pls = a.pl ? refPlayers(g, ctx, a.pl) : g.players.map(p => p.id);
    return pls.reduce((s, pid) => s + g.players[pid][a.zone ?? 'battlefield'].filter(c => matches(g, c, a.count, me, ctx.item.sourceUid)).length, 0);
  }
  if ('pow' in a || 'tough' in a) { const r = 'pow' in a ? a.pow : (a as { tough: Ref }).tough; const c = refCards(g, ctx, r)[0]; const lki = r === 'self' && !c ? ctx.item.srcLki : undefined; if (!c && !lki) return 0; const onBf = c && findCard(g, c.uid); const v = onBf ? ('pow' in a ? power(g, c!) : toughness(g, c!)) : (c?.lki ?? lki ?? { p: def(c!).power ?? 0, t: def(c!).toughness ?? 0 })['pow' in a ? 'p' : 't']; return Math.max(0, v); }
  if ('mv' in a) {
    // Phase 2c: a spell's mana value includes the chosen X, and a countered spell target is found via the stack item or its last known card.
    const tm = typeof a.mv === 'string' ? /^t(\d+)$/.exec(a.mv) : null;
    const tt = tm ? (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : []))[+tm[1]] : undefined;
    if (tt?.stack !== undefined) {
      const si = g.stack.find(x => x.id === tt.stack);
      const c = si?.card ?? (tt.card !== undefined ? locate(g, tt.card)?.c : undefined) ?? (ctx.ans['p2cTgt' + tm![1]] as Card | undefined);
      if (!c) return 0;
      const xs = def(c).cost.x;
      return cmc(def(c)) + (xs ? (si?.x ?? c.x ?? 0) * (typeof xs === 'number' ? xs : 1) : 0);
    }
    const c = refCards(g, ctx, a.mv)[0];
    if (c && a.mv === 'ev' && def(c).cost.x) { const si = g.stack.find(x => x.kind === 'spell' && x.card?.uid === c.uid); const xs = def(c).cost.x; return cmc(def(c)) + (si?.x ?? c.x ?? 0) * (typeof xs === 'number' ? xs : 1); }
    return c ? cmc(def(c)) : 0;
  }
  if ('cards' in a) return refPlayers(g, ctx, a.pl).reduce((s, pid) => s + g.players[pid][a.cards].filter(c => matches(g, c, a.f, me)).length, 0);
  if ('life' in a) return refPlayers(g, ctx, a.life).reduce((s, pid) => s + g.players[pid].life, 0);
  if ('mul' in a) return a.mul * amt(g, ctx, a.of);
  if ('minus' in a && typeof (a as { minus?: unknown }).minus === 'number') return Math.max(0, amt(g, ctx, (a as { minus: number; of: Amt }).of) - (a as { minus: number }).minus);
  if ('plus' in a && typeof (a as { plus?: unknown }).plus === 'number') return (a as { plus: number; of: Amt }).plus + amt(g, ctx, (a as { of: Amt }).of);
  if ('sum' in a && Array.isArray((a as { sum?: unknown }).sum)) return (a as { sum: Amt[] }).sum.reduce((s: number, x: Amt) => s + amt(g, ctx, x), 0);
  if ('half' in a) return Math.ceil(amt(g, ctx, a.half) / 2);
  if ('ctr' in a) { const c = refCards(g, ctx, a.who)[0]; return c ? ctr(c, a.ctr) : 0; }
  if ('devotion' in a) { const src = findCard(g, ctx.item.sourceUid); const cols = (a.devotion.length ? a.devotion : (src?.chosenColor ? [src.chosenColor] : [])) as Color[]; return devotionTo(g, me, cols); }
  if ('opps' in a) return opponents(g, me).length;
  if ('mvMaxNC' in a) { const P0 = g.players[me]; return Math.max(0, ...P0.battlefield.filter(x => !isType(x, 'Creature')).map(x => cmc(def(x))), ...P0.graveyard.filter(x => !isType(x, 'Creature')).map(x => cmc(def(x)))); }
  if ('lostWay' in a) return (ctx.ans['lostWay'] as number) ?? 0;
  if ('lifeLost' in a) return opponents(g, me).reduce((s, o) => s + o.lostLife, 0);
  if ('lifeGained' in a) return g.players[me].gained;
  if ('pool' in a) return g.players[me].pool.length;
  if ('mvSum' in a) return g.players[me].battlefield.filter(c => matches(g, c, a.mvSum, me)).reduce((s, c) => s + cmc(def(c)), 0);
  if ('colorsOf' in a) { const c = refCards(g, ctx, a.colorsOf)[0]; return c ? def(c).colors.length : 0; }
  if ('ffColors' in a) { const P = g.players[me]; const s = new Set<string>(P.battlefield.flatMap(c => def(c).colors)); if (P.spellCols?.turn === g.turn) for (const k of P.spellCols.cols) s.add(k); return s.size; }
  if ('permColors' in a) { return new Set(g.players[me].battlefield.flatMap(c => def(c).colors)).size; }
  if ('etbN' in a) return g.players[me].etbT === g.turn ? g.players[me].etbN ?? 0 : 0;
  if ('oppCowards' in a) return opponents(g, me).reduce((s, o) => s + creatures(o).filter(c => isTypeOrSub(def(c), 'Coward')).length, 0);
  if ('typeShare' in a) return sharedTypeCount(g, me);
  if ('atkOpps' in a) return (g.players[me].atkOpps ?? []).length;
  if ('uniqLands' in a) return new Set(g.players[me].battlefield.filter(c => isType(c, 'Land')).map(c => def(c).name)).size;
  if ('spells' in a) return g.players[me].spells?.turn === g.turn ? g.players[me].spells.n : 0;
  if ('mvMaxCmd' in a) return Math.max(0, ...g.players[me].command.map(c => cmc(def(c))), ...g.players[me].battlefield.filter(c => isCommander(g, c)).map(c => cmc(def(c))));
  if ('p2cSpentFrom' in a) { const spell = ctx.item.kind === 'spell' ? ctx.item.card : undefined; const cand = [spell, srcOf(g, ctx), ctx.item.evCard, ctx.item.card].find(x => !!x?.spentProv); return (cand?.spentProv ?? []).filter(pv => provIs(pv, a.p2cSpentFrom)).length; }
  if ('spentCols' in a) return (ctx.item.spentCols ?? ctx.item.x ?? 0) as number;
  if ('diedYou' in a) return g.players[me].diedT === g.turn ? g.players[me].diedN ?? 0 : 0;
  if ('powSum' in a) return g.players[me].battlefield.filter(c => matches(g, c, a.powSum, me)).reduce((s, c) => s + power(g, c), 0);
  if ('aurasOnIt' in a) { const src = findCard(g, ctx.item.sourceUid); if (!src) return 0; const host = src.attachedTo !== undefined ? findCard(g, src.attachedTo) : src; if (!host) return 0; const mantle = src !== host && def(src).name === 'Mantle of the Ancients'; return g.players.flatMap(q => q.battlefield).filter(x => x.attachedTo === host.uid && (subtypes(def(x)).includes('Aura') || (mantle && subtypes(def(x)).includes('Equipment')))).length; }
  if ('aurasOnYours' in a) return g.players[me].battlefield.filter(x => subtypes(def(x)).includes('Aura') && x.attachedTo !== undefined && (() => { const h = findCard(g, x.attachedTo!); return !!h && isType(h, 'Creature') && ctl(h) === me; })()).length;
  if ('cmdCasts' in a) return g.players[me].commanderCasts ?? Object.values(g.players[me].casts ?? {}).reduce((s, n) => s + n, 0);
  if ('domain' in a) return domainCount(g, me);
  if ('gyTypes' in a) return gyCardTypes(g, me);
  if ('gyTypesAll' in a) return gyCardTypesAll(g);
  if ('energy' in a) return g.players[me].energy ?? 0;
  if ('maxMv' in a) return Math.max(0, ...g.players.flatMap(p => p.battlefield).filter(c => matches(g, c, a.maxMv, me, -1)).map(c => cmc(def(c))));
  if ('maxOppHand' in a) return Math.max(0, ...opponents(g, me).map(o => o.hand.length));
  if ('party' in a) return partyCount(g, me);
  if ('died' in a) return g.died ?? 0;
  return 0;
}
const BASIC_LAND_TYPES = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
function domainCount(g: Game, pid: number): number {
  const have = new Set<string>();
  for (const c of g.players[pid].battlefield) if (isType(c, 'Land')) for (const ty of BASIC_LAND_TYPES) if (isTypeOrSub(def(c), ty)) have.add(ty);
  return have.size;
}
function gyCardTypesAll(g: Game): number {
  const T = new Set(['Artifact','Battle','Creature','Enchantment','Instant','Kindred','Land','Planeswalker','Sorcery']);
  const have = new Set<string>();
  for (const p of g.players) for (const c of p.graveyard) for (const ty of def(c).types) {
    if (ty === 'Tribal') have.add('Kindred');
    else if (T.has(ty)) have.add(ty);
  }
  return have.size;
}
function gyCardTypes(g: Game, pid: number): number {
  const T = new Set(['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery']);
  const have = new Set<string>();
  for (const c of g.players[pid].graveyard) for (const ty of def(c).types) {
    if (ty === 'Tribal') have.add('Kindred');
    else if (T.has(ty)) have.add(ty);
  }
  return have.size;
}
/** Greatest number of creatures pid controls that share a creature type (changeling is every type). */
function sharedTypeCount(g: Game, pid: number): number {
  const cs = creatures(g.players[pid]); if (!cs.length) return 0;
  const types = new Set<string>(); for (const c of cs) for (const t of subtypes(def(c))) if (!LAND_TYPES.includes(t)) types.add(t);
  let best = 0; for (const t of types) best = Math.max(best, cs.filter(c => isTypeOrSub(def(c), t)).length);
  const ch = cs.filter(c => hasKw(c, 'changeling')).length; return Math.max(best, ch);
}
/** Token multipliers: Mondrak doubles every token; Ojer Taq triples creature tokens. Each replacement multiplies. */
const tokMul = (g: Game, pid: number, creature = true) => {
  let m = g.players[pid].tokDouble === g.turn ? 2 : 1;
  for (const c of liveSources(g)) if (ctl(c) === pid) for (const st of def(c).statics ?? []) { if (st.k === 'tokenDouble') m *= 2; else if (st.k === 'tokenTriple' && creature) m *= 3; }
  return m;
};
const onBf = (g: Game, cs: Card[]) => cs.filter(c => !!findCard(g, c.uid));
const bestFirst = (g: Game, cs: Card[]) => [...cs].sort((a, b) => valueOf(g, b) - valueOf(g, a));
function assimilateCard(g: Game, c: Card, me: number, srcUid: number) {
  const loc = locate(g, c.uid);
  c.enterCtr = { kind: '+1/+1', n: (c.enterCtr?.kind === '+1/+1' ? (c.enterCtr.n ?? 0) : 0) + 1 };
  c.assimBy = srcUid;
  (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, addTypes: ['Artifact', 'Creature'], setCSub: ['Borg'] });
  if (loc?.zone === 'battlefield') {
    if (ctl(c) !== me) changeControl(g, c, me);
    const ec = c.enterCtr; delete c.enterCtr;
    if (ec) addCounters(g, c, ec.kind, ec.n);
    layer(g);
  } else {
    delete c.exBy;
    moveCard(g, c, 'battlefield', { ctl: me });
    const ec = c.enterCtr; delete c.enterCtr;
    if (ec && findCard(g, c.uid)) addCounters(g, c, ec.kind, ec.n);
  }
  log(g, `${g.players[me].name} assimilates ${nm(c)}.`);
}
function exec(g: Game, ctx: ResCtx, e: Effect, key: string): void {
  tokEnter(g, ctx, e);
  try { execBody(g, ctx, e, key); } finally { tokLeave(g, ctx); }
}
/** Locals of execBody shared with the per-family effect functions. */
export interface ExecEnv {
  me: number; P: Player;
  n: () => number;
  who: () => Card[];
  once: (k: string, f: () => void) => void;
  src: Card; srcName: string;
  legacyT: Target | undefined; tc: Card | undefined;
}

function execBody(g: Game, ctx: ResCtx, e: Effect, key: string): void {
  const me = ctx.item.controller; const P = g.players[me];
  const n = () => amt(g, ctx, e.n ?? 1);
  const who = () => refCards(g, ctx, e.who);
  const once = (k: string, f: () => void) => { const dk = `once:${key}:${k}`; if (ctx.ans[dk]) return; f(); ctx.ans[dk] = true; };
  const src = findCard(g, ctx.item.sourceUid) ?? srcOf(g, ctx) ?? ctx.item.card ?? ({ id: ctx.item.sourceId, uid: ctx.item.sourceUid, owner: me } as Card);
  const srcName = CARDS[ctx.item.sourceId].name; G_.CT_SRC = src;
  const legacyT = ctx.item.target; const tc = legacyT?.card !== undefined ? findCard(g, legacyT.card) : undefined;
  const env: ExecEnv = { me, P, n, who, once, src, srcName, legacyT, tc };
  if (exec_life(g, ctx, e, key, env)) return;
  if (exec_damage(g, ctx, e, key, env)) return;
  if (exec_zones(g, ctx, e, key, env)) return;
  if (exec_permanents(g, ctx, e, key, env)) return;
  if (exec_mana_stack(g, ctx, e, key, env)) return;
  if (exec_copies(g, ctx, e, key, env)) return;
  if (exec_control_flow(g, ctx, e, key, env)) return;
}
/** Card-specific resolution steps (src/engine/scripts.ts maps exact Oracle lines to these). Each must be replay-safe: state changes happen once, guarded by ctx.ans keys, before or after any ask(). */
/** Incubator token id, from the registered hook (was a direct call to frc's ensureIncubator). */
function hooksReady() { const h = engineHooks(); if (!h.onLayer) throw new Error('engine hooks not registered: import ./scripts/register'); return h as Required<typeof h>; }
function incubatorId(): string { return hooksReady().incubatorId(); }
function scriptOp(g: Game, ctx: ResCtx, e: Effect, key: string): void {
  const me = ctx.item.controller; const P = g.players[me]; const srcName = CARDS[ctx.item.sourceId]?.name ?? '';
  const once = (k: string, f: () => void) => { const dk = `once:${key}:${k}`; if (ctx.ans[dk]) return; f(); ctx.ans[dk] = true; };
  { const api = { g, ctx, e, key, me, P, srcName, once, ask: <T,>(k: string, d: { pid: number; kind: string; text: string } & Record<string, unknown>) => ask<T>(g, ctx, k, d as never) };
    for (const r of scriptRunners()) if (r.run(e.kind, api)) return; }
  switch (e.kind) {
    case 'retarget': exec(g, ctx, { ...e, op: 'retarget' }, key); break;
    case 'commandeer': exec(g, ctx, { ...e, op: 'commandeer' }, key); break;
    case 'selfAway': ctx.item.awayTo = e.dest as 'bottom' | 'exile'; break;
    case 'cutDeal': once('d', () => { let k = 0; for (const o of opponents(g, me)) { if (o.library.length) { draw(g, o.id, 1); k++; log(g, `${o.name} draws a card.`); } } if (k) { draw(g, me, k); log(g, `${P.name} draws ${k} card${k > 1 ? 's' : ''}.`); } }); break;
    case 'frogs': once('x', () => { for (const c of onBf(g, refCards(g, ctx, 'tr:0-2'))) { const pid = ctl(c); exileCard(g, c); draw(g, pid, 1); log(g, `${g.players[pid].name} draws a card.`); } }); break;
    case 'avenge': once('x', () => { const all = g.players.flatMap(q => q.battlefield.filter(c => isType(c, 'Creature'))); for (const c of all) destroy(g, c); const k = all.filter(c => !findCard(g, c.uid)).length; gainLife(g, me, k); log(g, `${P.name} gains ${k} life.`); }); break;
    case 'retHero': once('x', () => { const c = refCards(g, ctx, 't0')[0]; if (!c || locate(g, c.uid)?.zone !== 'graveyard') return; moveCard(g, c, 'battlefield', { ctl: me }); if (findCard(g, c.uid) && isTypeOrSub(def(c), 'Hero')) { addCounters(g, c, '+1/+1', e.n as number); log(g, `${nm(c)} enters with ${e.n} additional +1/+1 counter${e.n === 1 ? '' : 's'}.`); } }); break;
    case 'westCoast': { const x = ctx.item.x ?? 0; once('d', () => { draw(g, me, x); log(g, `${P.name} draws ${x} card${x === 1 ? '' : 's'}.`); }); if (x < 5) break;
      const cands = P.hand.filter(c => isTypeOrSub(def(c), 'Hero') && !isType(c, 'Land')); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key + 'p', { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'hand', text: `${srcName}: you may cast a Hero spell from your hand without paying its mana cost.` });
      const c = cands.find(y => y.uid === a[0]); if (c) castNowStep(g, ctx, key + 'c', me, c, true); break; }
    case 'chaosWarp': once('x', () => { const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c) return; const o = g.players[c.realOwner ?? c.owner]; moveCard(g, c, 'top', { quiet: true }); const i = o.library.indexOf(c); if (i >= 0) { o.library.splice(i, 1); o.library.push(c); } shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library.`); const t = o.library[o.library.length - 1]; if (!t) return; log(g, `${o.name} reveals ${nm(t)}.`); if (isPermanentCard(def(t))) moveCard(g, t, 'battlefield', { ctl: o.id }); }); break;
    case 'nyami': { const t = P.library[P.library.length - 1]; if (!t) break; const k0 = `u:${key}`; if (!(k0 in ctx.ans)) ctx.ans[k0] = t.uid; const c = P.library.find(y => y.uid === ctx.ans[k0]); if (!c) break;
      const put = isPermanentCard(def(c)) && ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: put ${nm(c)} onto the battlefield? (otherwise it goes to your hand)` });
      once('m', () => moveCard(g, c, put ? 'battlefield' : 'hand', { ctl: me })); break; }
    case 'genesis': case 'expressive': case 'wakanda': { const N = e.kind === 'genesis' ? 5 : e.kind === 'expressive' ? 3 : 6; const k0 = `u:${key}`; if (!(k0 in ctx.ans)) ctx.ans[k0] = P.library.slice(-N).map(c => c.uid);
      const cs = () => (ctx.ans[k0] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      if (e.kind === 'genesis') { const perm = cs().filter(c => isPermanentCard(def(c))); const a = perm.length ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: perm, min: 0, max: perm.length, zone: 'library', text: `${srcName}: put any number of permanent cards onto the battlefield; the rest go to your hand.` }) : [];
        once('m', () => { for (const c of cs()) moveCard(g, c, a.includes(c.uid) ? 'battlefield' : 'hand', { ctl: me }); }); break; }
      if (e.kind === 'expressive') { const all = cs(); if (!all.length) break; const h = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: all, min: 1, max: 1, zone: 'library', text: `${srcName}: put one into your hand.` });
        const r1 = all.filter(c => c.uid !== h[0]); const b = r1.length ? ask<number[]>(g, ctx, key + 'b', { pid: me, kind: 'pick', cards: r1, min: 1, max: 1, zone: 'library', text: `${srcName}: put one on the bottom of your library (the last is exiled; you may play it this turn).` }) : [];
        once('m', () => { for (const c of all) { if (c.uid === h[0]) moveCard(g, c, 'hand'); else if (c.uid === b[0]) moveCard(g, c, 'bottom'); else { moveCard(g, c, 'exile'); c.mayPlay = g.turn; } } }); break; }
      const all = cs(); const perm = all.filter(c => isPermanentCard(def(c)));
      const a = perm.length ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: perm, min: 0, max: 1, zone: 'library', text: `${srcName}: put a permanent card onto the battlefield with an indestructible counter.` }) : [];
      const r = perm.filter(c => c.uid !== a[0]); const b = r.length ? ask<number[]>(g, ctx, key + 'b', { pid: me, kind: 'pick', cards: r, min: 0, max: 1, zone: 'library', text: `${srcName}: you may put a permanent card into your hand.` }) : [];
      once('m', () => { for (const c of all) { if (c.uid === a[0]) { moveCard(g, c, 'battlefield', { ctl: me }); if (findCard(g, c.uid)) addCounters(g, c, 'indestructible', 1); } else moveCard(g, c, c.uid === b[0] ? 'hand' : 'graveyard'); } }); break; }
    case 'tchaka': { const cands = ctx.chosen.filter(c => locate(g, c.uid)?.zone === 'graveyard' && (isType(c, 'Artifact') || isType(c, 'Land'))); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'graveyard', text: `${srcName}: you may put an artifact or land card from among them into your hand.` });
      const c = cands.find(y => y.uid === a[0]); if (c) once('m', () => moveCard(g, c, 'hand')); break; }
    case 'titan': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const st = subtypes(def(s)); const all = hasKw(s, 'changeling') ? null : st;
      const k = P.battlefield.filter(c => c !== s && isType(c, 'Creature') && (all === null || hasKw(c, 'changeling') || all.some(t => isTypeOrSub(def(c), t)))).length; if (!k) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: draw ${k} card${k > 1 ? 's' : ''}, then discard a card?` })) break;
      once('d', () => { draw(g, me, k); log(g, `${P.name} draws ${k}.`); }); runSub(g, ctx, [{ op: 'discard', n: 1, pl: 'you' }], key + 'x'); break; }
    case 'villain': { const vp = ctx.item.event?.player; if (vp === undefined) break; const V = g.players[vp]; const nt = V.battlefield.filter(c => isType(c, 'Creature') && !c.token);
      const sac = nt.length > 0 && ask<boolean>(g, ctx, key, { pid: vp, kind: 'may', text: `${srcName}: villainous choice — sacrifice a nontoken creature? (otherwise you lose 2 life and ${P.name} draws two cards)` });
      if (sac) { const a = ask<number[]>(g, ctx, key + 's', { pid: vp, kind: 'pick', cards: nt, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a nontoken creature.' }); const c = nt.find(y => y.uid === a[0]); if (c) once('s', () => sacrifice(g, c)); }
      else once('l', () => { loseLife(g, vp, 2); draw(g, me, 2); log(g, `${V.name} loses 2 life; ${P.name} draws two cards.`); }); break; }
    case 'namor': { const s = findCard(g, ctx.item.sourceUid); if (!s || s.attacking === undefined) break; for (const c of P.battlefield) if (c !== s && c.attacking === s.attacking) c.pp += 2; log(g, `Other creatures attacking ${g.players[s.attacking].name} get +2/+0.`); break; }
    case 'alicia': once('x', () => { for (const q of g.players) for (const c of [...q.battlefield]) if (isType(c, 'Creature') && c.realOwner !== undefined && !g.players[c.realOwner].lost) changeControl(g, c, c.realOwner); g.steals = (g.steals ?? []).filter(s => findCard(g, s.uid) && ctl(findCard(g, s.uid)!) !== s.back); }); break;
    case 'discExile': { const c = ctx.item.evCard; if (!c || locate(g, c.uid)?.zone !== 'graveyard') break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile ${nm(c)} from your graveyard; you may play it ${e.until === 'yourNext' ? 'until the end of your next turn' : 'this turn'}?` })) break;
      once('x', () => { moveCard(g, c, 'exile'); const al = g.players.filter(q => !q.lost).map(q => q.id); const i = al.indexOf(me), j = al.indexOf(g.active); const k = i === j ? al.length : (i - j + al.length) % al.length; c.mayPlay = e.until === 'yourNext' ? g.turn + k : g.turn; }); break; }
    case 'glorious': { const s = findCard(g, ctx.item.sourceUid); const k0 = `u:${key}`;
      if (!(k0 in ctx.ans)) { if (!s) { ctx.ans[k0] = []; break; } sacrifice(g, s); const top = P.library.slice(-4); for (const c of top) moveCard(g, c, 'exile'); log(g, `${P.name} exiles the top four cards.`); ctx.ans[k0] = top.map(c => c.uid); }
      const ids = ctx.ans[k0] as number[]; for (let i = 0; i < ids.length; i++) { const c = P.exile.find(y => y.uid === ids[i]); if (c && !isType(c, 'Land')) castNowStep(g, ctx, `${key}:${i}`, me, c, true); }
      once('h', () => { for (const u of ids) { const c = P.exile.find(y => y.uid === u); if (c) moveCard(g, c, 'hand'); } }); break; }
    case 'photon': { const k0 = `n:${key}`; if (!(k0 in ctx.ans)) ctx.ans[k0] = ctx.item.event?.amount ?? 0; const n0 = ctx.ans[k0] as number; if (!n0) break;
      const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: COLORS, text: `${srcName}: add ${n0} mana of any one color (kept until end of turn).` });
      once('m', () => { for (let i = 0; i < n0; i++) poolAdd(P, `${col}@keep`, srcOf(g, ctx)); P.keepT = g.turn; log(g, `${P.name} adds ${n0} {${col}} (kept until end of turn).`); }); break; }
    case 'jail': once('x', () => { const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c) return; exileCard(g, c); if (locate(g, c.uid)?.zone === 'exile') (g.jail ??= []).push({ uid: c.uid, by: me }); }); break;
    case 'torch': once('x', () => { const v = ctx.item.event?.player; const k = ctx.item.event?.amount ?? 0; if (v === undefined || !k || !opponents(g, me).some(o => o.id === v)) return; for (const o of opponents(g, me)) if (o.id !== v) { dealDamage(g, ctx.item.sourceId, findCard(g, ctx.item.sourceUid), { player: o.id }, k); } }); break;
    case 'sheHulk': once('x', () => { const c = ctx.item.evCard && findCard(g, ctx.item.evCard.uid); if (!c) return; const k = (c.blockedBy ?? []).filter(u => findCard(g, u)).length; if (k) addCounters(g, c, '+1/+1', k); }); break;
    case 'copyCtrs': once('x', () => { const s = findCard(g, ctx.item.sourceUid); const kd = ctx.item.event?.kind; const k = ctx.item.event?.amount ?? 0; if (s && kd && k) addCounters(g, s, kd, k); }); break;
    case 'gySelf': once('x', () => { const s = locate(g, ctx.item.sourceUid); if (!s || s.zone !== 'graveyard') return; if (e.dest === 'hand') { moveCard(g, s.c, 'hand'); log(g, `${nm(s.c)} returns to ${P.name}'s hand.`); return; }
      const cm = P.battlefield.find(x => x.attacking !== undefined && isCommander(g, x) && x.owner === me); moveCard(g, s.c, 'battlefield', { ctl: me }); const c = findCard(g, s.c.uid); if (c) { c.tapped = true; if (cm) c.attacking = cm.attacking; log(g, `${nm(c)} returns tapped and attacking.`); } }); break;
    case 'throne': once('x', () => { if (P.battlefield.some(x => isCommander(g, x) && x.owner === me)) becomeMonarch(g, me); }); break;
    case 'typhoid': { const L = ['Mary — create a Treasure token', 'Typhoid — draw a card', 'Bloody Mary — each opponent loses 2 life and you gain 2 life']; const k0 = `r:${key}`;
      if (!(k0 in ctx.ans)) ctx.ans[k0] = P.discT === g.turn ? -1 : Math.floor(rand(g) * 3);
      let m = ctx.ans[k0] as number; if (m < 0) m = L.indexOf(ask<string>(g, ctx, key, { pid: me, kind: 'color', options: L, text: `${srcName}: you discarded a card this turn — choose one.` }));
      else once('l', () => log(g, `${srcName}: randomly chose ${L[m]}.`));
      runSub(g, ctx, [[{ op: 'token', n: 1, tok: { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } } as Effect], [{ op: 'draw', n: 1 } as Effect], [{ op: 'lose', n: 2, pl: 'opps' } as Effect, { op: 'gain', n: 2, pl: 'you' } as Effect]][m], key + 's'); break; }
    case 'kimoyo': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const L = ['AV Bead — draw a card', 'Communication Bead — two 1/1 Soldiers', 'Prime Bead — gain 3 life, blink'];
      const used = (s.chosenModes ??= []); const opts = L.filter((_, i) => !used.includes(i)); if (!opts.length) break;
      const m = L.indexOf(opts.length === 1 ? opts[0] : ask<string>(g, ctx, key, { pid: me, kind: 'color', options: opts, text: `${srcName}: choose one that hasn't been chosen.` }));
      once('u', () => used.push(m));
      if (m === 0) runSub(g, ctx, [{ op: 'draw', n: 1 }], key + 's'); else if (m === 1) runSub(g, ctx, [{ op: 'token', n: 2, tok: { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] } }], key + 's');
      else once('p', () => { gainLife(g, me, 3); log(g, `${P.name} gains 3 life.`); exileCard(g, s); s.chosenModes = []; if (locate(g, s.uid)?.zone === 'exile') moveCard(g, s, 'battlefield', { ctl: s.owner }); }); break; }
    case 'tragic': { const keep: number[] = [];
      for (const q of g.players.filter(x => !x.lost)) for (const ty of ['Artifact', 'Creature', 'Enchantment', 'Planeswalker']) { const cs = q.battlefield.filter(c => isType(c, ty) && !isType(c, 'Land') && !keep.includes(c.uid)); if (!cs.length) continue;
        const a = cs.length === 1 ? [cs[0].uid] : ask<number[]>(g, ctx, `${key}:${q.id}:${ty}`, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose ${ty === 'Artifact' || ty === 'Enchantment' ? 'an' : 'a'} ${ty.toLowerCase()} ${q.name} keeps.` }); keep.push(a[0]); }
      once('x', () => { for (const q of g.players) for (const c of [...q.battlefield]) if (!isType(c, 'Land') && !keep.includes(c.uid)) sacrifice(g, c); }); break; }
    case 'promise': { const keep: number[] = [];
      for (const q of g.players.filter(x => !x.lost)) { const cs = creatures(q); if (!cs.length) continue; const a = cs.length === 1 ? [cs[0].uid] : ask<number[]>(g, ctx, `${key}:${q.id}`, { pid: q.id, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose a creature to keep (it gets a vow counter); sacrifice the rest.` }); keep.push(a[0]); }
      once('x', () => { for (const q of g.players) for (const c of creatures(q)) { if (keep.includes(c.uid)) { addCounters(g, c, 'vow', 1); c.vowVs = me; } else sacrifice(g, c); } }); break; }
    case 'willie': { const v = ctx.item.event?.player; if (v === undefined || !opponents(g, me).some(o => o.id === v)) break; once('d', () => { draw(g, me, 1); log(g, `${P.name} draws a card.`); });
      if (!ask<boolean>(g, ctx, key, { pid: v, kind: 'may', text: `${srcName}: draw a card? If you do, you can't attack ${P.name} during your next turn.` })) break;
      once('o', () => { draw(g, v, 1); const al = g.players.filter(q => !q.lost).map(q => q.id); const i = al.indexOf(v), j = al.indexOf(g.active); const k = i === j ? al.length : (i - j + al.length) % al.length; (g.players[v].noAtkVs ??= []).push({ pid: me, t: g.turn + k }); log(g, `${g.players[v].name} draws a card and can't attack ${P.name} next turn.`); }); break; }
    case 'surfer': once('x', () => { const v = ctx.item.event?.player; const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (v === undefined || !c) return; const al = g.players.filter(q => !q.lost).map(q => q.id); const i = al.indexOf(me), j = al.indexOf(g.active); const k = i === j ? al.length : (i - j + al.length) % al.length; c.mustAtk = { pid: v, t: g.turn + k }; log(g, `${nm(c)} must attack ${g.players[v].name} each combat until the end of ${P.name}'s next turn.`); }); break;
    case 'galvanic': once('x', () => { (g.nextIS ??= []).push({ pid: me, turn: g.turn, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid }); }); break;
    case 'crucibleMana': { const cols: string[] = []; for (let i = 0; i < 4; i++) cols.push(ask<string>(g, ctx, `${key}:${i}`, { pid: me, kind: 'color', options: COLORS, text: `${srcName}: choose the color of mana ${i + 1} of 4.` })); once('m', () => { poolAdd(P, cols, srcOf(g, ctx)); log(g, `${P.name} adds ${cols.map(c => `{${c}}`).join('')}.`); }); break; }
    case 'copySame': case 'copySpell': case 'copySpellOnce': case 'copySpellCmd': { const sc = ctx.item.evCard; const orig = g.stack.find(s => s.kind === 'spell' && !!s.card && !!sc && s.card.uid === sc.uid); if (!orig || !orig.card) break;
      if (e.kind === 'copySame') { once('c', () => { copyStackEvent(g, orig, { controller: me, copies: [undefined], ctx, key }); log(g, `${P.name} copies ${nm(orig.card!)}.`); }); applyCopyPlus(g, orig, { controller: me, ctx, key }); break; }
      if (e.kind === 'copySpellOnce') { const s = findCard(g, ctx.item.sourceUid); if (!s || (s.copyT === g.turn && !ctx.ans[`t:${key}`])) break; if (!ask<boolean>(g, ctx, key + 'm', { pid: me, kind: 'may', text: `${srcName}: copy ${nm(orig.card)}? (only once each turn)` })) break; once('t', () => { s.copyT = g.turn; ctx.ans[`t:${key}`] = true; }); }
      const N = e.kind === 'copySpellCmd' ? P.commanderIds.reduce((s, id) => s + (P.casts[id] ?? 0), 0) : 1;
      const all: (Target | undefined)[][] = [];
      for (let i = 0; i < N; i++) all.push(chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, orig));
      for (let i = 0; i < N; i++) {
        const nts = all[i];
        once(`c${i}`, () => { putStackCopy(g, orig, { controller: me, targets: nts }); log(g, `${P.name} copies ${nm(orig.card!)}.`); });
      }
      // Phase 2a: one copying event; replacement copies (Twinning Staff) go on top once every copy of the event exists.
      if (N > 0) applyCopyPlus(g, orig, { controller: me, ctx, key });
      break; }
    case 'copyTrigMay': { const orig = g.stack.find(s => s.inst === e.n && s.kind === 'trigger'); if (!orig) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: copy "${orig.label}"?` })) break;
      const nts = chooseTargetsForCopy(g, ctx, key, me, orig);
      once('c', () => { putStackCopy(g, orig, { controller: me, targets: nts }); log(g, `${P.name} copies "${orig.label}".`); }); break; }
    case 'copyTrig': { const t0 = ctx.item.targets?.[0] ?? ctx.item.target; const orig = g.stack.find(s => s.id === t0?.stack && s.kind === 'trigger' && s.controller === me); if (!orig) break;
      for (let i = 0; i < 2; i++) {
        const nts = chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, orig);
        once(`c${i}`, () => { putStackCopy(g, orig, { targets: nts }); log(g, `${P.name} copies "${orig.label}".`); });
      } break; }
    case 'laser': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s) return; const k = P.discT === g.turn ? P.discN ?? 0 : 0; for (let i = 0; i < k; i++) tokenCopyAtk(g, ctx, me, s, s, { end: 'exile' }); }); break;
    case 'loki': once('x', () => { const s = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0]; if (!t) return; tokenCopyAtk(g, ctx, me, t, s, { addSub: 'Illusion', end: 'sac' }); }); break;
    case 'folkHero': once('x', () => { const sc = ctx.item.evCard; if (!sc) return; const st = subtypes(def(sc)); if (!st.length) return;
      for (const c of P.battlefield) if (c.owner === me && isType(c, 'Creature') && isCommander(g, c) && c.folkT !== g.turn && subtypes(def(c)).some(x => st.includes(x) && !['Equipment', 'Aura'].includes(x))) { c.folkT = g.turn; draw(g, me, 1); log(g, `${nm(c)} (Folk Hero): ${P.name} draws a card.`); } }); break;
    case 'heroic': once('x', () => { const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c) return; g.redirect = { pid: me, uid: c.uid, turn: g.turn }; log(g, `Until end of turn, damage to ${P.name} and their creatures is dealt to ${nm(c)} instead.`);
      (g.watch ??= []).push({ uid: c.uid, ev: 'dies', controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'put its counters on up to one creature you control and draw a card', effects: [{ op: 'script', kind: 'heroicDies' } as Effect], until: 'eot', by: me }); }); break;
    case 'heroicDies': { const dc = ctx.item.evCard; const cs = Object.entries(dc?.lastCtrs ?? dc?.counters ?? {}).filter(([, v]) => v > 0); const cands = creatures(P);
      if (cs.length && cands.length) { const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: put ${nm(dc!)}'s counters on up to one creature you control.` }); once('c', () => { const t = cands.find(x => x.uid === a[0]); if (t) for (const [k, v] of cs) addCounters(g, t, k, v); }); }
      once('d', () => { draw(g, me, 1); log(g, `${P.name} draws a card.`); }); break; }
    case 'archEnter': { const c = ctx.item.card; if (!c) break; const os = opponents(g, me); if (!os.length) break; const nmz = os.map(o => o.name);
      const pick = os.length === 1 ? nmz[0] : P.human ? ask<string>(g, ctx, key, { pid: me, kind: 'color', options: nmz, text: `${srcName}: choose an opponent to enchant.` }) : [...os].sort((a, b) => b.life - a.life)[0].name;
      c.encP = os[Math.max(0, nmz.indexOf(pick))].id; log(g, `${nm(c)} enchants ${pick}.`); break; }
    case 'archAtk': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s || s.encP === undefined || !attackers(g).some(a => a.attacking === s.encP)) return; loseLife(g, s.encP, 2); draw(g, me, 1); gainLife(g, me, 2); log(g, `${g.players[s.encP].name} loses 2 life; ${P.name} draws a card and gains 2 life.`); }); break;
    case 'archMove': { const s = findCard(g, ctx.item.sourceUid); const v = ctx.item.event?.player; if (!s || v === undefined || v === me || s.encP === v || !attackers(g).some(a => a.attacking === me)) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: attach it to ${g.players[v].name}?` })) break; once('x', () => { s.encP = v; log(g, `${nm(s)} now enchants ${g.players[v].name}.`); }); break; }
    case 'blackBolt': { const v = ctx.item.event?.player; if (v === undefined || v === me) break; const cands = g.players[v].battlefield.filter(c => !isType(c, 'Land') && !hasKw(c, 'hexproof') && !hasKw(c, 'shroud')); if (!cands.length) break;
      const a = P.human ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: destroy target nonland permanent ${g.players[v].name} controls.` }) : [[...cands].sort((x, y) => cmc(def(y)) - cmc(def(x)))[0].uid];
      once('x', () => { const t = cands.find(x => x.uid === a[0]); if (t && findCard(g, t.uid)) destroy(g, t); }); break; }
    case 'jewel': once('x', () => { const j = findCard(g, ctx.item.sourceUid); const v = ctx.item.event?.player; if (!j || v === undefined) return; draw(g, v, 3); changeControl(g, j, v); j.tapped = false; log(g, `${g.players[v].name} draws three cards and gains control of ${nm(j)}.`); }); break;
    case 'gogo': {
      const src = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0]; if (!src || !t) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: have it become a copy of ${nm(t)} until end of turn?` })) break;
      once('x', () => {
        becomeCopy(g, src, t, { name: def(src).name.includes('Gogo') ? 'Gogo, Mysterious Mime' : def(src).name, eot: true });
        for (const c of [src, t]) { c.pp = (c.pp ?? 0) + 2; c.kw = [...new Set([...(c.kw ?? []), 'haste', '_mustattack'])]; c.mustAtk = { pid: oppIds(g, me)[0] ?? me, t: g.turn }; }
        log(g, `${nm(src)} and ${nm(t)} get +2/+0, haste, and attack this turn if able.`);
      });
      break;
    }
    case 'grenzo': {
      const v = ctx.item.event?.player; if (v === undefined || v === me) break;
      const opts = ['Goad target creature that player controls', 'Exile the top card of that library; you may cast it this turn (any color of mana)'];
      const pick = P.human ? ask<string>(g, ctx, key + ':m', { pid: me, kind: 'color', options: opts, text: `${srcName}: choose one.` }) : (g.players[v].battlefield.some(c => isType(c, 'Creature')) && g.players[v].battlefield.filter(c => isType(c, 'Creature')).length ? opts[0] : opts[1]);
      if (pick === opts[0]) {
        const cands = g.players[v].battlefield.filter(c => isType(c, 'Creature') && !hasKw(c, 'hexproof') && !hasKw(c, 'shroud') && !(ctl(c) !== me && hasKw(c, 'protection from red') /* loose */));
        if (!cands.length) break;
        const a = P.human ? ask<number[]>(g, ctx, key + ':t', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: goad target creature ${g.players[v].name} controls.` }) : [[...cands].sort((x, y) => power(g, y) - power(g, x))[0].uid];
        once('g', () => { const c = cands.find(x => x.uid === a[0]); if (c) { c.goad = { by: me, turn: g.turn }; log(g, `${nm(c)} is goaded.`); } });
      } else {
        once('e', () => { const c = g.players[v].library.pop(); if (!c) return; P.exile.push(c); Object.assign(c, { mayPlay: g.turn, anyMana: true, playBy: me }); log(g, `${P.name} exiles ${nm(c)} and may cast it this turn (mana of any color).`); });
      }
      break;
    }
    case 'sylvan': {
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: draw two additional cards? If you do, choose two cards drawn this turn and pay 4 life or put each back.` })) break;
      once('d', () => { draw(g, me, 2); log(g, `${P.name} draws two additional cards.`); });
      const drawn = P.hand.filter(c => c.drawnT === g.turn);
      if (!drawn.length) break;
      const pick = drawn.length <= 2 ? drawn.map(c => c.uid) : ask<number[]>(g, ctx, key + ':c', { pid: me, kind: 'pick', cards: drawn, min: 2, max: 2, zone: 'hand', text: `${srcName}: choose two cards drawn this turn.` });
      const chosen = drawn.filter(c => pick.includes(c.uid)).slice(0, 2);
      for (const c of chosen) {
        const pay = P.life >= 4 && (!P.human || ask<boolean>(g, ctx, `${key}:l${c.uid}`, { pid: me, kind: 'may', text: `${srcName}: pay 4 life to keep ${nm(c)}?` }));
        if (pay && P.life >= 4) { loseLife(g, me, 4); log(g, `${P.name} pays 4 life to keep ${nm(c)}.`); }
        else { P.hand = P.hand.filter(x => x !== c); P.library.push(c); log(g, `${P.name} puts ${nm(c)} on top of their library.`); }
      }
      break;
    }
    case 'konrad': {
      const evc = ctx.item.evCard; const typ = ctx.item.event;
      if (ctx.item.trig?.ev === 'enterGy' && evc && (((evc as Card & { fromZone?: string }).fromZone === 'battlefield') || typ?.from === 'battlefield')) break;
      if (ctx.item.trig?.ev === 'leaveGy' && evc && !isType(evc, 'Creature')) break;
      once(`k:${ctx.item.sourceUid}:${evc?.uid ?? 0}:${ctx.item.trig?.ev ?? ''}`, () => {
        const src = findCard(g, ctx.item.sourceUid) ?? evc;
        for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, src, { player: o.id }, 1);
      });
      break;
    }
    case 'etali': once('x', () => {
      const ex: Card[] = [];
      for (const q of g.players.filter(p => !p.lost)) { const c = q.library.pop(); if (!c) continue; P.exile.push(c); c.mayPlay = g.turn; c.mayFree = g.turn; c.playBy = me; ex.push(c); log(g, `${q.name}'s ${nm(c)} is exiled.`); }
      ctx.chosen.push(...ex);
    });
      // may cast any number
      { const cands = ctx.chosen.filter(c => P.exile.includes(c) && !isType(c, 'Land'));
        if (!cands.length) break;
        const pick = P.human ? ask<number[]>(g, ctx, key + ':c', { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'exile', text: `${srcName}: you may cast any number of these spells without paying their mana costs.` }) : cands.filter(c => canCast(g, me, c, { free: true } as never) || true).map(c => c.uid);
        for (const c of cands.filter(x => pick.includes(x.uid))) castNowStep(g, ctx, `${key}:cast${c.uid}`, me, c, true);
      }
      break;
    case 'ragavan': once('x', () => {
      const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
      { const tok = createToken(g, me, TREASURE); ctx.created.push(tok); }
      const v = ctx.item.event?.player; if (v === undefined) return;
      const c = g.players[v].library.pop(); if (!c) return;
      P.exile.push(c); c.mayPlay = g.turn; c.playBy = me; log(g, `${P.name} creates a Treasure and exiles ${nm(c)}. They may cast it this turn.`);
    }); break;
    case 'finale': once('x', () => {
      const x = ctx.item.x ?? 0;
      const cands = [...p4bSearchPool(g, me, me, P.library, ctx.ans, key), ...P.graveyard].filter(c => isType(c, 'Creature') && cmc(def(c)) <= x);
      if (cands.length) {
        const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'library', text: `${srcName}: search your library and/or graveyard for a creature card with mana value ${x} or less.` });
        const c = cands.find(q => q.uid === a[0]);
        if (c) {
          const fromLib = P.library.includes(c);
          moveCard(g, c, 'battlefield', { ctl: me });
          if (fromLib) { shuffle(g, P.library); log(g, `${P.name} shuffles.`); }
        }
      } else { shuffle(g, P.library); }
      emit(g, 'searchLib', { player: me });
      if (x >= 10) for (const c of creatures(P)) { c.pp += x; c.pt += x; c.kw = [...new Set([...(c.kw ?? []), 'haste'])]; }
    }); break;
    case 'ozoGet': once(`o${ctx.item.evCard?.uid}`, () => {
      const ev = ctx.item.evCard; const s = findCard(g, ctx.item.sourceUid); if (!ev || !s) return;
      const ctrs = ev.lastCtrs ?? ev.counters ?? {};
      for (const [k, v] of Object.entries(ctrs)) if (v > 0) addCounters(g, s, k, v);
    }); break;
    case 'ozoMove': {
      const s = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0];
      if (!s || !t || !Object.values(s.counters ?? {}).some(n => n > 0)) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: move all counters from it onto ${nm(t)}?` })) break;
      once('m', () => { for (const [k, v] of Object.entries({ ...s.counters })) { if (v > 0) { addCounters(g, t, k, v); s.counters![k] = 0; } } if (s.counters) for (const k of Object.keys(s.counters)) if (!s.counters[k]) delete s.counters[k]; });
      break;
    }
    case 'dauthiPlay': {
      const cands = g.players.flatMap(q => q.exile).filter(c => c.owner !== me && ((c.counters ?? {})['void'] ?? 0) > 0);
      if (!cands.length) break;
      const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'exile', text: `${srcName}: choose an exiled card an opponent owns with a void counter on it.` });
      const c = cands.find(x => x.uid === a[0]); if (!c) break;
      c.mayPlay = g.turn; c.mayFree = g.turn; c.playBy = me; log(g, `${P.name} may play ${nm(c)} this turn without paying its mana cost.`);
      break;
    }
    case 'kutzil': {
      const ev = ctx.item.evCard; if (!ev || power(g, ev) <= (def(ev).power ?? 0)) break;
      once(`kz:${g.step}:${g.turn}`, () => { draw(g, me, 1); log(g, `${P.name} draws a card.`); });
      break;
    }
    case 'livingDeath': once('x', () => {
      const piled: Card[][] = g.players.map(q => [...q.graveyard.filter(c => isType(c, 'Creature'))]);
      for (let i = 0; i < g.players.length; i++) for (const c of piled[i]) moveCard(g, c, 'exile', { quiet: true });
      for (const q of g.players) for (const c of [...q.battlefield.filter(x => isType(x, 'Creature'))]) sacrifice(g, c);
      for (let i = 0; i < g.players.length; i++) for (const c of piled[i]) { const l = locate(g, c.uid); if (l?.zone === 'exile') moveCard(g, c, 'battlefield', { ctl: c.owner }); }
    }); break;
    case 'thassaOracle': once('x', () => {
      const x = devotionTo(g, me, ['U']);
      const size = P.library.length;
      const top = P.library.splice(Math.max(0, P.library.length - x), x).reverse();
      if (!top.length) { if (x >= size) winGame(g, me); return; }
      const a = top.length && P.human ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: top, min: 0, max: 1, zone: 'library', text: `${srcName}: put up to one of these cards on top of your library.` }) : [];
      const keep = top.find(c => a.includes(c.uid));
      const rest = top.filter(c => c !== keep);
      for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      P.library.unshift(...rest);
      if (keep) P.library.push(keep);
      log(g, `${P.name} puts ${rest.length} card${rest.length === 1 ? '' : 's'} on the bottom and ${keep ? nm(keep) + ' on top' : 'none on top'}.`);
      if (x >= size) winGame(g, me);
    }); break;
    case 'entish': once('x', () => {
      const n = creatures(P).some(c => power(g, c) >= 4) ? 3 : 2;
      const cands = p4bSearchPool(g, me, me, P.library.filter(c => isType(c, 'Land') && def(c).basic), ctx.ans, key);
      const pick = cands.slice(0, n);
      // let the player pick
      const a = P.human && cands.length > n ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: n, zone: 'library', text: `${srcName}: search for up to ${n} basic land cards.` }) : pick.map(c => c.uid);
      const cs = cands.filter(c => a.includes(c.uid)).slice(0, n);
      for (const c of cs) moveCard(g, c, 'battlefield', { tapped: true, ctl: me });
      shuffle(g, P.library); log(g, `${P.name} puts ${cs.map(nm).join(', ') || 'no lands'} onto the battlefield tapped and shuffles.`); emit(g, 'searchLib', { player: me });
    }); break;
    case 'zada': {
      const sc = ctx.item.evCard; if (!sc) break;
      const orig = g.stack.find(s => s.kind === 'spell' && !!s.card && s.card.uid === sc.uid); if (!orig || !orig.card) break;
      const src = findCard(g, ctx.item.sourceUid); if (!src) break;
      const ts = (orig.targets ?? (orig.target ? [orig.target] : [])).filter(Boolean);
      if (!ts.length || ts.some(t => t!.card !== src.uid)) break;
      const slots = orig.tslots ?? (orig.targetSpec ? [slotOf(orig.targetSpec)] : []);
      const others = P.battlefield.filter(c => c !== src && isType(c, 'Creature') && slots.every((sl, i) => !ts[i] || validSlot(g, me, { ...sl, opt: false }, { card: c.uid }, { srcId: orig.sourceId, srcUid: orig.sourceUid })));
      for (const c of others) {
        once(`z${c.uid}`, () => {
          const nts = (orig.targets ?? []).map(t => t && t.card !== undefined ? { card: c.uid } as Target : t);
          putStackCopy(g, orig, { targets: nts });
          log(g, `${P.name} copies ${nm(orig.card!)} targeting ${nm(c)} (Zada).`);
        });
      }
      if (others.length) applyCopyPlus(g, orig, { controller: orig.controller, ctx, key });
      break;
    }
    case 'witch': { const s = findCard(g, ctx.item.sourceUid) ?? locate(g, ctx.item.sourceUid)?.c; if (!s) break;
      once('e', () => { const cs = P.library.splice(Math.max(0, P.library.length - 2), 2); for (const c of cs) { c.exBy = s.uid; P.exile.push(c); } log(g, `${P.name} exiles the top ${cs.length} cards of their library face down.`); });
      const cands = P.exile.filter(x => x.exBy === s.uid && !isType(x, 'Land') && (!isType(x, 'Creature') || subtypes(def(x)).includes('Hero'))); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'exile', text: `${srcName}: you may cast a Hero or noncreature spell from among cards exiled with it without paying its mana cost.` });
      const c = cands.find(x => x.uid === a[0]); if (c) castNowStep(g, ctx, `${key}:cast`, me, c, true); break; }
    case 'gift': once('x', () => { const dc = ctx.item.evCard; if (!dc) return; const l = locate(g, dc.uid); if (!l || l.zone !== 'graveyard') return; moveCard(g, dc, 'battlefield', { ctl: dc.owner }); addDelayed(g, ctx, { at: 'endStep', label: 'return Gift of Immortality attached to that creature', effects: [{ op: 'script', kind: 'giftBack', n: dc.uid } as Effect] }); }); break;
    case 'giftBack': once('x', () => { const l = locate(g, ctx.item.sourceUid); const t = findCard(g, e.n as number); if (!l || l.zone !== 'graveyard' || !t) return; moveCard(g, l.c, 'battlefield'); l.c.attachedTo = t.uid; log(g, `${nm(l.c)} returns attached to ${nm(t)}.`); }); break;
    case 'conduit': { const done = `${key}:cast` in ctx.ans; let c: Card | undefined;
      if (!done) { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (!l || l.zone !== 'graveyard' || (P.spells?.turn === g.turn && P.spells.n > 0)) break; c = l.c; c.mayPlay = g.turn; }
      const cast = done ? !!ctx.ans[`${key}:cast`] : castNowStep(g, ctx, `${key}:cast`, me, c!, false); if (cast) once('n', () => { P.noCastT = g.turn; log(g, `${P.name} can't cast additional spells this turn.`); }); else if (c) delete c.mayPlay; break; }
    case 'thingDbl': { const cands = P.battlefield.filter(x => Object.values(x.counters ?? {}).some(v => v > 0)); if (!cands.length) break;
      const a = P.human ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'battlefield', text: `${srcName}: double the counters on any number of target permanents you control.` }) : cands.filter(x => !Object.keys(x.counters ?? {}).some(k => k === '-1/-1')).map(x => x.uid);
      once('x', () => { for (const c of cands.filter(x => a.includes(x.uid))) for (const [k, v] of Object.entries(c.counters ?? {})) if (v > 0) addCounters(g, c, k, v); }); break; }
    case 'ppack': once('x', () => { const is = P.graveyard.filter(x => isType(x, 'Instant') || isType(x, 'Sorcery')); if (!is.length) return; const c = is[Math.floor(rand(g) * is.length)]; moveCard(g, c, 'exile'); c.exBy = ctx.item.sourceUid; log(g, `${P.name} exiles ${nm(c)} (chosen at random).`);
      addDelayed(g, ctx, { at: 'upkeep', pid: me, label: `you may cast ${nm(c)} without paying its mana cost`, effects: [{ op: 'script', kind: 'ppCast', n: c.uid } as Effect] }); }); break;
    case 'ppCast': { const c = P.exile.find(x => x.uid === e.n); if (!c) break; c.exileAfter = true; const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (!cast) delete c.exileAfter; break; }
    case 'dilation': { const v = ctx.item.event?.player; if (v === undefined || v === me) break; const O = g.players[v];
      once('e', () => { const c = O.library.pop(); if (!c) return; O.exile.push(c); log(g, `${O.name} exiles ${nm(c)} from the top of their library.`); if (!isType(c, 'Land')) ctx.ans[`dil:${key}`] = c.uid as never; });
      const uid = ctx.ans[`dil:${key}`] as unknown as number | undefined; if (uid === undefined) break; const c = O.exile.find(x => x.uid === uid) ?? P.exile.find(x => x.uid === uid); if (!c) break;
      once('m', () => { O.exile = O.exile.filter(x => x !== c); if (!P.exile.includes(c)) P.exile.push(c); });
      const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (!cast) once('b', () => { if (P.exile.includes(c)) { P.exile = P.exile.filter(x => x !== c); O.exile.push(c); } }); break; }
    case 'extract': once('x', () => { for (const q of alive(g)) { const c = q.library.pop(); if (!c) continue; P.exile.push(c); Object.assign(c, { mayPlay: 1e9, playFree: true, playBy: me }); } log(g, `${P.name} exiles the top card of each player's library face down; they may play them for free while they remain exiled.`); }); break;
    case 'zemo': { const s = findCard(g, ctx.item.sourceUid); const done = `${key}:cast` in ctx.ans; let c: Card | undefined;
      if (!done) { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (!s || !l || l.zone !== 'graveyard' || cmc(def(l.c)) > power(g, s)) break; c = l.c; c.mayPlay = g.turn; c.exileAfter = true; }
      const cast = done ? !!ctx.ans[`${key}:cast`] : castNowStep(g, ctx, `${key}:cast`, me, c!, false); if (cast) { if (s) once('c', () => addCounters(g, s, '+1/+1', 1)); } else if (c) { delete c.mayPlay; delete c.exileAfter; } break; }
    case 'klaw': once('x', () => { const v = ctx.item.event?.player; if (v === undefined || v === me) return; const c = g.players[v].library.pop(); if (!c) return; P.exile.push(c); Object.assign(c, { mayPlay: 1e9, anyMana: true, playBy: me }); log(g, `${P.name} exiles the top card of ${g.players[v].name}'s library face down (may play it; any mana).`); }); break;
    case 'ladyLoki': { const sc = ctx.item.evCard; if (!sc || P.ladyT === g.turn) break; const d0 = def(sc); if (!(d0.types.includes('Instant') || d0.types.includes('Sorcery') || subtypes(d0).includes('Villain'))) break;
      once('e', () => { P.ladyT = g.turn; const i = g.stack.findIndex(s => s.kind === 'spell' && s.card?.uid === sc.uid); if (i >= 0) { g.stack.splice(i, 1); frontFace(sc); g.players[sc.owner].exile.push(sc); log(g, `${nm(sc)} is exiled.`); }
        let c: Card | undefined; while ((c = P.library.pop())) { P.exile.push(c); log(g, `${P.name} exiles ${nm(c)}.`); if (!isType(c, 'Land')) break; }
        if (c) { const k = Math.abs(cmc(d0) - cmc(def(c))); const s = findCard(g, ctx.item.sourceUid); for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, s, { player: o.id }, k); ctx.ans[`ll:${key}`] = c.uid as never; } });
      const uid = ctx.ans[`ll:${key}`] as unknown as number | undefined; const c = uid !== undefined ? P.exile.find(x => x.uid === uid) : undefined; if (c) castNowStep(g, ctx, `${key}:cast`, me, c, true); break; }
    case 'stilt': once('x', () => { const v = ctx.item.event?.player; const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c || v === undefined || ctl(c) !== v) return; const t = g.turn + alive(g).length; changeControl(g, c, me); (g.steals ??= []).push({ uid: c.uid, back: v, t }); c.noSacT = t; log(g, `${P.name} gains control of ${nm(c)} until the end of their next turn.`); }); break;
    case 'scheme': { const s = ctx.item.card; const conv = (s?.convokedBy ?? []).map(u => findCard(g, u)).filter((x): x is Card => !!x);
      for (const [i, c] of conv.entries()) { once(`d${i}`, () => { draw(g, ctl(c), 1); log(g, `${nm(c)} connives.`); }); const H = g.players[ctl(c)]; if (!H.hand.length) continue;
        const a = H.human ? ask<number[]>(g, ctx, `${key}:${i}`, { pid: H.id, kind: 'pick', cards: H.hand, min: 1, max: 1, zone: 'hand', text: `${nm(c)} connives: discard a card.` }) : [([...H.hand].sort((x, y) => (isType(y, 'Land') ? 1 : 0) - (isType(x, 'Land') ? 1 : 0) || cmc(def(x)) - cmc(def(y))))[0].uid];
        once(`x${i}`, () => { const dc = H.hand.find(x => x.uid === a[0]); if (!dc) return; discardCard(g, dc); if (!isType(dc, 'Land')) addCounters(g, c, '+1/+1', 1); }); } break; }
    case 'ccExile': { const dc = ctx.item.evCard; const s = findCard(g, ctx.item.sourceUid); if (!dc || !s || !P.graveyard.includes(dc)) break; if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile ${nm(dc)} from your graveyard?` })) break; once('x', () => { moveCard(g, dc, 'exile'); dc.exBy = s.uid; }); break; }
    case 'ccUse': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const cands = g.players.flatMap(q => q.exile.filter(x => x.exBy === s.uid)); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'exile', text: `${srcName}: put a card exiled with it into its owner's graveyard.` });
      once('x', () => { const c = cands.find(x => x.uid === a[0]); if (!c) return; delete c.exBy; moveCard(g, c, 'graveyard'); log(g, `${nm(c)} is put into ${g.players[c.owner].name}'s graveyard.`);
        createToken(g, me, isType(c, 'Land') ? { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } as TokenSpec : { name: 'Rogue', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Rogue'] }); }); break; }
    case 'icon': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s?.chosenType) return; P.flashT = { type: s.chosenType, turn: g.turn }; log(g, `The next ${s.chosenType} spell ${P.name} casts this turn has flash.`); }); break;
    case 'sfoes': { const s = findCard(g, ctx.item.sourceUid); if (!s || !P.library.length) break; if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile the top card of your library?` })) break;
      once('x', () => { for (const q of g.players) for (const x of q.exile) if (x.exBy === s.uid) { delete x.mayPlay; delete x.exBy; } const c = P.library.pop()!; P.exile.push(c); c.exBy = s.uid; c.mayPlay = 1e9; log(g, `${P.name} exiles ${nm(c)}; they may play it until they exile another card with ${nm(s)}.`); }); break; }
    case 'phaseT': once('x', () => { for (const t of ctx.item.targets ?? []) { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; if (c) phaseOut(g, c); } }); break;
    case 'vision': { const v = ctx.item.event?.player; if (v === undefined || v === g.active) break; const s = findCard(g, ctx.item.sourceUid); if (!s) break;
      const L = ['Put a +1/+1 counter on Vision', 'Vision phases out']; const m = L.indexOf(ask<string>(g, ctx, key, { pid: me, kind: 'color', options: L, text: `${srcName}: choose one.` }));
      once('x', () => { if (m === 1) phaseOut(g, s); else addCounters(g, s, '+1/+1', 1); }); break; }
    case 'suspendCast': { const c = P.exile.find(x => x.uid === ctx.item.sourceUid && x.suspended && !(x.counters?.time)); if (!c) break; if (isType(c, 'Creature')) c.susHaste = true;
      const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (!cast) { delete c.susHaste; delete c.suspended; } break; }
    case 'suspendT0': once('x', () => { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (!l || l.zone !== 'graveyard') return; moveCard(g, l.c, 'exile'); suspendCard(g, l.c, 2); }); break;
    case 'kang': once('x', () => { let c: Card | undefined; while ((c = P.library.pop())) { P.exile.push(c); log(g, `${P.name} exiles ${nm(c)}.`); if (!isType(c, 'Land')) break; } if (c) suspendCard(g, c, 2); }); break;
    case 'miracle': { const c = P.hand.find(x => x.uid === e.n); if (!c) break; castNowStep(g, ctx, `${key}:cast`, me, c, true); break; }
    case 'nzpTag': once('x', () => { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (l && l.zone === 'exile') { l.c.exBy = ctx.item.sourceUid; if (isType(l.c, 'Creature')) { draw(g, me, 1); log(g, `${P.name} draws a card.`); } } }); break;
    case 'nzpFlip': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s) return; const ex = g.players.flatMap(q => q.exile.filter(x => x.exBy === s.uid)); if (ex.filter(x => isType(x, 'Creature')).length < 4) return;
      const won = rand(g) < 0.5; log(g, `${P.name} flips a coin and ${won ? 'wins' : 'loses'} the flip.`); if (won) return; moveCard(g, s, 'graveyard'); log(g, `${P.name} sacrifices ${nm(s)}.`);
      const c = ex[Math.floor(rand(g) * ex.length)]; delete c.exBy; moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s hand.`); }); break;
    case 'kickCtr': { const c = ctx.item.card; if (c && c.x) c.enterCtr = { kind: '+1/+1', n: c.x }; break; }
    case 'batroc': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s) return; const k = power(g, s); for (const t of (ctx.item.targets ?? []).slice(0, s.x ?? 0)) { if (!t) continue; if (t.player !== undefined) dealDamage(g, s.id, s, { player: t.player }, k); else if (t.card !== undefined) { const c = findCard(g, t.card); if (c) dealDamage(g, s.id, s, { card: c }, k); } } }); break;
    case 'tpCounters': once('x', () => { const t = (ctx.item.targets ?? []).find(x => x?.player !== undefined); if (!t) return; for (const c of creatures(g.players[t.player!])) addCounters(g, c, '+1/+1', 1); }); break;
    case 'enterPerm': once('x', () => { const c = ctx.item.card; if (!c) return; ctx.item.card = undefined; c.wasCast = true; enter(g, c, me, {}); const ec = c.enterCtr; delete c.enterCtr; if (ec && findCard(g, c.uid)) { if (ec.kind === 'loyalty') c.counters = { ...(c.counters ?? {}), loyalty: ctr(c, 'loyalty') + ec.n }; else addCounters(g, c, ec.kind, ec.n); } }); break;
    case 'clone': case 'cloneSpark': { const s = ctx.item.card; if (!s || s.origId) break; const spark = e.kind === 'cloneSpark';
      const cands = P.battlefield.filter(c => c !== s && (isType(c, 'Creature') || (spark && isType(c, 'Planeswalker')))); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: you may have it be a copy of a ${spark ? 'creature or planeswalker' : 'creature'} you control.` });
      const t = cands.find(c => c.uid === a[0]); if (!t) break;
      once('x', () => { const nm0 = def(s).name; becomeCopy(g, s, t, spark ? { nonlegendary: true } : { name: nm0 }); if (spark) s.enterCtr = isType(t, 'Planeswalker') && !isType(t, 'Creature') ? { kind: 'loyalty', n: 1 } : { kind: '+1/+1', n: 1 }; }); break; }
    case 'mirage': once('x', () => { const s = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0]; if (s && t) becomeCopy(g, s, t, { eot: true }); }); break;
    case 'herb': { const cands = creatures(P); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: you may sacrifice a creature. If you do, it returns with three +1/+1 counters and you become the monarch.` });
      const c = cands.find(x => x.uid === a[0]); if (!c) break;
      once('s', () => { log(g, `${P.name} sacrifices ${nm(c)}.`); sacrifice(g, c); const l = locate(g, c.uid); if (l && l.zone === 'graveyard') { moveCard(g, c, 'battlefield'); addCounters(g, c, '+1/+1', 3); log(g, `${nm(c)} returns to the battlefield with three +1/+1 counters.`); } becomeMonarch(g, me); }); break; }
    case 'persistRet': { const u = e.n as number; const l = locate(g, u); if (!l || l.zone !== 'graveyard' || l.c.token) break; moveCard(g, l.c, 'battlefield', { ctl: l.c.owner }); if (findCard(g, u)) { addCounters(g, l.c, '-1/-1', 1); log(g, `${nm(l.c)} returns with a -1/-1 counter (persist).`); } break; }
    case 'perOppToken': { const opps = opponents(g, me); if (!opps.length || !e.tok) break; const spec = crownInstead(g, ctx, `${key}:crown`, me, e.tok); const cr = typeof spec === 'string' ? !!CARDS[spec]?.types.includes('Creature') : spec.types.includes('Creature'); const m = 1; for (const o of opps) for (let i = 0; i < m; i++) { const pws = o.battlefield.filter(c => isType(c, 'Planeswalker')); let atkPw: number | undefined; if (pws.length) { const labels = [o.name, ...pws.map(nm)]; const pick = ask<string>(g, ctx, `${key}:pw:${o.id}:${i}`, { pid: me, kind: 'color', options: labels, text: `${srcName}: this token attacks ${o.name} or a planeswalker they control.` }); const pw = pws.find(c => nm(c) === pick); if (pw) atkPw = pw.uid; } const c = createToken(g, me, spec, { tapped: true }); c.attacking = o.id; if (atkPw !== undefined) c.atkPw = atkPw; c.blockedBy = []; c.tapped = true; ctx.created.push(c); } log(g, `${P.name} creates ${m} attacking token${m === 1 ? '' : 's'} for each opponent.`); break; }
    case 'crackling': { const srcCard = findCard(g, ctx.item.sourceUid); for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, srcCard, { player: o.id }, 2); for (const o of opponents(g, me)) { const cs = creatures(o); if (!cs.length) continue; const mx = Math.max(...cs.map(c => power(g, c))); const tied = cs.filter(c => power(g, c) === mx); const u = tied.length === 1 ? tied[0].uid : ask<number[]>(g, ctx, `${key}:${o.id}`, { pid: o.id, kind: 'pick', cards: tied, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a creature with the greatest power (${mx}).` })[0]; const c = tied.find(x => x.uid === u) ?? tied[0]; log(g, `${o.name} sacrifices ${nm(c)}.`); sacrifice(g, c); } break; }
    case 'bridgeUnless': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const cands = P.battlefield.filter(c => !c.tapped && c !== s); if (cands.length && ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: tap an untapped permanent you control? If you don't, sacrifice it.` })) { const u = cands.length === 1 ? cands[0].uid : ask<number[]>(g, ctx, key + ':p', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: tap an untapped permanent.` })[0]; const c = cands.find(x => x.uid === u); if (c) { c.tapped = true; log(g, `${P.name} taps ${nm(c)}.`); break; } } log(g, `${P.name} sacrifices ${nm(s)}.`); sacrifice(g, s); break; }
    case 'ring': { const t = (ctx.item.targets ?? []).find(x => x?.card !== undefined); const c = t?.card !== undefined ? findCard(g, t.card) : undefined; if (!c) break; const srcUid = ctx.item.sourceUid; once('x', () => { exileCard(g, c); if (locate(g, c.uid)?.zone === 'exile') { (g.oRing ??= []).push({ uid: c.uid, src: srcUid }); log(g, `${nm(c)} is exiled until its captor leaves the battlefield.`); } }); break; }
    case 'siegeAtk': { const s = findCard(g, ctx.item.sourceUid); const link = s ? (g.oRing ?? []).find(r => r.src === s.uid) : undefined; const ex = link ? locate(g, link.uid) : undefined; if (!s || !ex || ex.zone !== 'exile') break; const faux: TokenSpec = { name: nm(ex.c), colors: def(ex.c).colors, types: def(ex.c).types.includes('Creature') ? def(ex.c).types : ['Creature'], p: def(ex.c).power, t: def(ex.c).toughness }; const spec = crownInstead(g, ctx, `${key}:crown`, me, faux); const id = typeof spec === 'string' ? spec : ex.c.id; const m = 1; const made: Card[] = []; for (const o of opponents(g, me)) for (let i = 0; i < m; i++) { const c = createToken(g, me, id, { tapped: true }); c.attacking = o.id; c.blockedBy = []; c.tapped = true; made.push(c); ctx.created.push(c); } for (const c of made) addDelayed(g, ctx, { at: 'endStep', pid: me, label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); if (made.length) log(g, `${P.name} creates a tapped and attacking copy of ${nm(ex.c)} for each opponent.`); break; }
    case 'stormsinger': { const s = findCard(g, ctx.item.sourceUid); const toks = P.battlefield.filter(c => c.token && isType(c, 'Creature') && c.enteredTurn === g.turn && c !== s); if (!toks.length) break; const faux: TokenSpec = { name: 'Token', colors: [], types: ['Creature'] }; const spec = crownInstead(g, ctx, `${key}:crown`, me, faux); const made: Card[] = []; if (typeof spec === 'string') { const m = toks.length; for (let i = 0; i < m; i++) { const c = createToken(g, me, spec, { tapped: true, attackingLike: s }); made.push(c); ctx.created.push(c); } } else for (const t of toks) { const m = 1; for (let i = 0; i < m; i++) { const c = createToken(g, me, t.id, { tapped: true, attackingLike: s }); made.push(c); ctx.created.push(c); } } for (const c of made) addDelayed(g, ctx, { at: 'endStep', label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); log(g, `${P.name} creates ${made.length} tapped and attacking token cop${made.length === 1 ? 'y' : 'ies'}.`); break; }
    case 'morningtide': { const ids: number[] = []; for (const t of ctx.item.targets ?? []) { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; if (!c || !isType(c, 'Creature')) continue; exileCard(g, c); if (locate(g, c.uid)?.zone === 'exile') ids.push(c.uid); } if (ids.length) addDelayed(g, ctx, { at: 'endStep', label: 'return the exiled creatures tapped', effects: ids.map(u => ({ op: 'ret', who: `uid:${u}`, dest: 'battlefield' as const, tapped: true, zone: 'exile' as const })) }); P.dmgShield = true; log(g, `Until ${P.name}'s next turn, damage that would be dealt to them is prevented.`); break; }
    case 'teferi': { P.teferi = true; for (const c of [...P.battlefield]) phaseOut(g, c); log(g, `Until ${P.name}'s next turn, their life total can't change and they have protection from everything.`); break; }
    case 'thriving': { const ban = (e.kind ?? 'C') as Color; const opts = COLORS.filter(k => k !== ban); const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: opts, text: `${srcName}: choose a color other than ${{ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' }[ban] ?? ban}.` }); if (ctx.item.card) ctx.item.card.chosenColor = col as Color; log(g, `${P.name} chooses ${col}.`); break; }
    case 'diesDraw': { if (ctx.item.evCard?.leftCtl === me) { draw(g, me, (e.n as number) ?? 2); log(g, `${P.name} draws ${(e.n as number) ?? 2} cards.`); } break; }
    case 'dieReturn': { const c = ctx.item.evCard; if (!c || c.token) break; const l = locate(g, c.uid); if (l?.zone === 'graveyard') { moveCard(g, c, 'battlefield', { tapped: true, ctl: c.owner }); log(g, `${nm(c)} returns to the battlefield tapped.`); } break; }
    case 'stormrender': { const c = ctx.item.evCard; if (c && c.leftAtk !== undefined) { draw(g, me, 1); log(g, `${nm(c)} was attacking: ${P.name} draws a card.`); } else { for (const o of opponents(g, me)) loseLife(g, o.id, 1); log(g, `Each opponent loses 1 life.`); } break; }
    case 'withinRange': { for (const o of opponents(g, me)) { const k = g.players.flatMap(q => q.battlefield).filter(c => c.attacking === o.id).length; if (k) { loseLife(g, o.id, k); log(g, `${o.name} loses ${k} life.`); } } break; }
    case 'lotus': { const x = sharedTypeCount(g, me); if (x <= 0) { log(g, `${P.name} adds no mana.`); break; } const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: [...COLORS], text: `${srcName}: add ${x} mana of one color.` }); for (let i = 0; i < x; i++) poolAdd(P, col, srcOf(g, ctx)); log(g, `${P.name} adds ${`{${col}}`.repeat(x)}.`); break; }
    case 'warToken': { const defs = [...new Set(attackers(g).map(a => a.attacking).filter((x): x is number => x !== undefined))]; if (!defs.length) break; const defId = defs.length === 1 ? defs[0] : ask<number>(g, ctx, key, { pid: me, kind: 'player', players: defs, text: `${srcName}: which player is the Warrior attacking?` }); const base: TokenSpec = { name: 'Warrior', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Warrior'] }; const spec = crownInstead(g, ctx, `${key}:crown`, me, base); const cr = typeof spec === 'string' ? !!CARDS[spec]?.types.includes('Creature') : true; const m = 1; const made: Card[] = []; for (let i = 0; i < m; i++) { const c = createToken(g, me, spec, { tapped: true }); c.attacking = defId; c.blockedBy = []; c.tapped = true; made.push(c); ctx.created.push(c); } for (const c of made) addDelayed(g, ctx, { at: 'endStep', label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); break; }
    case 'ojerDies': { const c = g.players.flatMap(q => q.graveyard).find(x => x.uid === ctx.item.sourceUid); if (!c || !CARDS[c.id]?.back) break; moveCard(g, c, 'battlefield', { tapped: true, transformed: true, ctl: c.owner }); log(g, `${nm(c)} returns tapped and transformed.`); break; }
    case 'assault': { if (!(g.active === me && (g.step === 'main1' || g.step === 'main2'))) break; g.extraCombats = (g.extraCombats ?? 0) + 1; P.untapAtk = g.turn; log(g, `${P.name} will get an additional combat after this main phase, and will untap each creature the next time they attack this turn.`); break; }
    case 'gornog': { const vs = ctx.item.event?.vs; if (vs === undefined) break; const cs = creatures(g.players[vs]).filter(c => !hasKw(c, 'hexproof') && !hasKw(c, 'shroud')); if (!cs.length) break; const u = cs.length === 1 ? cs[0].uid : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: target creature ${g.players[vs].name} controls becomes a Coward.` })[0]; const c = cs.find(x => x.uid === u); if (!c) break; (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, setCSub: ['Coward'] }); layer(g); log(g, `${nm(c)} becomes a Coward.`); break; }
    case 'flanking': {
      const atk = findCard(g, ctx.item.sourceUid); if (!atk) break;
      for (const u of atk.blockedBy ?? []) { const b = findCard(g, u); if (b && !hasKw(b, 'flanking')) { b.pp -= 1; b.pt -= 1; log(g, `Flanking: ${nm(b)} gets -1/-1 until end of turn.`); } }
      break;
    }
    case 'modular': {
      const src = ctx.item.evCard ?? findCard(g, ctx.item.sourceUid); const n = (src?.lastCtrs ?? src?.counters ?? {})['+1/+1'] ?? 0;
      const t = onBf(g, refCards(g, ctx, 't0'))[0];
      if (t && n > 0) { addCounters(g, t, '+1/+1', n); log(g, `Modular: move ${n} +1/+1 counter${n > 1 ? 's' : ''} onto ${nm(t)}.`); }
      break;
    }
    case 'graft': {
      const src = findCard(g, ctx.item.sourceUid); const dest = ctx.item.evCard && findCard(g, ctx.item.evCard.uid);
      if (!src || !dest || ctr(src, '+1/+1') <= 0) break;
      const yes = !P.human ? true : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Graft: move a +1/+1 counter from ${nm(src)} onto ${nm(dest)}?` });
      if (yes) { addCounters(g, src, '+1/+1', -1); addCounters(g, dest, '+1/+1', 1); log(g, `Graft: a +1/+1 counter moves onto ${nm(dest)}.`); }
      break;
    }
    case 'renown': {
      const c = findCard(g, ctx.item.sourceUid); if (!c || c.renowned) break;
      addCounters(g, c, '+1/+1', (e.n as number) ?? 1); c.renowned = true; log(g, `${nm(c)} becomes renowned.`);
      break;
    }
    case 'fabricate': {
      const c = findCard(g, ctx.item.sourceUid); const n = (e.n as number) ?? 1;
      const tokens = P.human ? !ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Fabricate ${n}: put ${n} +1/+1 counter${n > 1 ? 's' : ''} on ${c ? nm(c) : 'it'}? (No: create ${n} Servo token${n > 1 ? 's' : ''})` }) : n >= 3;
      if (!tokens && c) { addCounters(g, c, '+1/+1', n); log(g, `Fabricate: ${nm(c)} gets ${n} +1/+1 counter${n > 1 ? 's' : ''}.`); }
      else { for (let i = 0; i < n; i++) createToken(g, me, { name: 'Servo', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Servo'] }); log(g, `Fabricate: create ${n} Servo token${n > 1 ? 's' : ''}.`); }
      break;
    }
    case 'offspring': {
      const src = findCard(g, ctx.item.sourceUid); if (!src) break;
      const base = def(src);
      createToken(g, me, { name: base.name, p: 1, t: 1, colors: base.colors, types: base.types.filter(x => x !== 'Legendary'), sub: base.sub ?? [], kws: base.keywords });
      log(g, `Offspring: create a 1/1 token copy of ${nm(src)}.`);
      break;
    }
    case 'extort': {
      for (const o of opponents(g, me)) loseLife(g, o.id, 1);
      gainLife(g, me, opponents(g, me).length);
      log(g, `${P.name} extorts.`);
      break;
    }
    case 'rampage': {
      const c = findCard(g, ctx.item.sourceUid); if (!c) break;
      const extra = Math.max(0, (c.blockedBy?.length ?? 0) - 1); const n = ((e.n as number) ?? 1) * extra;
      if (n) { c.pp += n; c.pt += n; log(g, `Rampage: ${nm(c)} gets +${n}/+${n} until end of turn.`); }
      break;
    }
    case 'provoke': {
      const t = onBf(g, refCards(g, ctx, 't0'))[0]; const src = findCard(g, ctx.item.sourceUid);
      if (!t || !src) break;
      t.tapped = false;
      if (g.awaiting === 'block' || g.step === 'attackers' || g.step === 'blockers') { t.blocking = src.uid; src.blockedBy = [...(src.blockedBy ?? []), t.uid]; }
      log(g, `Provoke: ${nm(t)} untaps and blocks ${nm(src)} if able.`);
      break;
    }
    case 'ingest': {
      const pl = ctx.item.event?.player; if (pl === undefined) break;
      const Q = g.players[pl]; const top = Q.library.pop();
      if (top) { Q.exile.push(top); log(g, `Ingest: ${Q.name} exiles ${nm(top)}.`); }
      break;
    }
    case 'paidCopies': {
      const n = amt(g, ctx, e.n ?? 0);
      const spell = stackSpell(g, ctx);
      if (spell?.card && n > 0) {
        const copies = Array.from({ length: n }, (_, i) => chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, spell));
        once('c', () => { pushSpellCopies(g, spell, me, copies, `${P.name} copies ${nm(spell.card!)} (${e.text ?? 'copy'})${n > 1 ? ` ${n} times` : ''}.`, ctx, key); });
        if (spell?.card && n > 0) applyCopyPlus(g, spell, { controller: me, ctx, key });
      }
      break;
    }
    case 'storm': {
      const n = Math.max(0, (P.spells?.turn === g.turn ? P.spells.n : 1) - 1);
      const spell = stackSpell(g, ctx);
      if (spell?.card && n > 0) {
        const copies = Array.from({ length: n }, (_, i) => chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, spell));
        once('storm', () => { pushSpellCopies(g, spell, me, copies, `Storm: copy ${nm(spell.card!)} ${n} time${n > 1 ? 's' : ''}.`, ctx, key); });
        if (spell?.card && n > 0) applyCopyPlus(g, spell, { controller: me, ctx, key });
      }
      break;
    }
    case 'madnessCast': {
      const c = ctx.item.evCard ?? locate(g, ctx.item.sourceUid)?.c;
      if (!c || !def(c).madness) break;
      const loc = locate(g, c.uid);
      if (loc?.zone !== 'exile') break;
      g.castNow = { pid: me, uid: c.uid, free: false };
      const yes = !P.human ? canCast(g, me, c, { madness: true }) && cmc(def(c)) <= 5 : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Madness — cast ${nm(c)} for its madness cost?` });
      if (yes && canCast(g, me, c, { madness: true })) {
        if (!castSpell(g, me, c.uid, { madness: true })) { loc.p.exile = loc.p.exile.filter(x => x !== c); putInGy(g, c, 'exile'); }
      } else { loc.p.exile = loc.p.exile.filter(x => x !== c); putInGy(g, c, 'exile'); }
      delete g.castNow;
      break;
    }
    case 'miracleCast': {
      const c = ctx.item.evCard ?? locate(g, ctx.item.sourceUid)?.c;
      if (!c || !def(c).miracle || !P.hand.includes(c)) break;
      g.castNow = { pid: me, uid: c.uid, free: false };
      const yes = !P.human ? canCast(g, me, c, { miracle: true }) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Miracle — cast ${nm(c)} for its miracle cost?` });
      if (yes) castSpell(g, me, c.uid, { miracle: true });
      delete g.castNow;
      break;
    }
    case 'recover': {
      const c = locate(g, ctx.item.sourceUid)?.c; if (!c || !def(c).recover) break;
      const loc = locate(g, c.uid); if (loc?.zone !== 'graveyard') break;
      const cost = def(c).recover!;
      const can = !!planPayment(P, cost);
      const yes = can && (!P.human ? cmc(def(c)) >= 3 : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Recover — pay to return ${nm(c)} to your hand?` }));
      if (yes && pay(g, P, cost)) { loc.p.graveyard = loc.p.graveyard.filter(x => x !== c); P.hand.push(c); log(g, `${P.name} recovers ${nm(c)}.`); }
      else { loc.p.graveyard = loc.p.graveyard.filter(x => x !== c); P.exile.push(c); log(g, `${nm(c)} is exiled (recover).`); }
      break;
    }
    case 'transmute': {
      const src = locate(g, ctx.item.sourceUid)?.c ?? ctx.item.card;
      if (!src) break;
      const mv = cmc(def(src));
      const lib = p4bSearchPool(g, me, me, P.library.filter(x => cmc(def(x)) === mv), ctx.ans, key);
      emit(g, 'searchLib', { player: me });
      if (!lib.length) { shuffle(g, P.library); log(g, `${P.name} transmutes ${nm(src)} but finds nothing.`); break; }
      const u = P.human && lib.length > 1 ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: lib, min: 1, max: 1, zone: 'library', text: `Transmute — search for a card with mana value ${mv}` })[0] : lib.sort((a,b)=>cmc(def(b))-cmc(def(a)))[0].uid;
      const found = lib.find(x => x.uid === u) ?? lib[0];
      P.library = P.library.filter(x => x !== found); P.hand.push(found); shuffle(g, P.library);
      log(g, `${P.name} transmutes ${nm(src)} and finds ${nm(found)}.`);
      break;
    }
    case 'partnerWith': {
      const name = e.text; if (!name) break;
      const pid = (ctx.item.targets?.[0]?.player) ?? me;
      const Q = g.players[pid]; if (Q.lost) break;
      const yes = !Q.human ? true : ask<boolean>(g, ctx, key, { pid, kind: 'may', text: `Search your library for a card named ${name}?` });
      if (!yes) break;
      emit(g, 'searchLib', { player: pid });
      const found = p4bSearchPool(g, pid, pid, Q.library, ctx.ans, key).find(x => def(x).name === name);
      if (found) { Q.library = Q.library.filter(x => x !== found); Q.hand.push(found); log(g, `${Q.name} finds ${name}.`); }
      else log(g, `${Q.name} doesn't find ${name}.`);
      shuffle(g, Q.library);
      break;
    }
    case 'blitzSac': {
      const c = findCard(g, e.n as number); if (c && isType(c, 'Creature')) { log(g, `${nm(c)} is sacrificed (blitz).`); sacrifice(g, c); }
      break;
    }
    case 'exploit': {
      const cands = creatures(P).filter(x => x.uid !== ctx.item.sourceUid || true);
      if (!cands.length) break;
      const yes = !P.human ? cands.some(x => !isCommander(g, x) && valueOf(g, x) <= 4) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Exploit — sacrifice a creature?` });
      if (!yes) break;
      const u = cands.length === 1 ? cands[0].uid : ask<number[]>(g, ctx, key + 'p', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: 'Exploit — sacrifice a creature' })[0];
      const t = cands.find(x => x.uid === u); if (t) { sacrifice(g, t); const src = findCard(g, ctx.item.sourceUid); if (src) { src.exploited = true; emit(g, 'exploit', { player: me }, src); } }
      break;
    }
    case 'forMirrodin': {
      const eq = findCard(g, ctx.item.sourceUid);
      const tok = createToken(g, me, { name: 'Rebel', p: 2, t: 2, colors: ['R'], types: ['Creature'], sub: ['Rebel'] });
      if (eq) { eq.attachedTo = tok.uid; log(g, `For Mirrodin!: a Rebel enters and ${nm(eq)} is attached to it.`); }
      break;
    }
    case 'cumUpkeep': {
      const c = findCard(g, ctx.item.sourceUid); const cost = c ? def(c).cumUpkeep : undefined;
      if (!c || !cost) break;
      addCounters(g, c, 'age', 1);
      const n = ctr(c, 'age');
      const payC: Cost = { generic: (cost.generic ?? 0) * n };
      for (const k of COLORS) if (cost[k]) payC[k] = (cost[k] ?? 0) * n;
      if (cost.C) payC.C = cost.C * n;
      if (cost.life) payC.life = cost.life * n;
      if (cost.hyb) payC.hyb = Array.from({ length: n }, () => cost.hyb!).flat();
      const can = !!planPayment(P, payC);
      const yes = can && (!P.human ? (valueOf(g, c) >= 3 || isCommander(g, c)) && manaAvailable(P) >= (payC.generic ?? 0) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${nm(c)}: pay cumulative upkeep (${n})? If you don't, sacrifice it.` }));
      if (yes && pay(g, P, payC)) log(g, `${P.name} pays cumulative upkeep on ${nm(c)}.`);
      else { log(g, `${P.name} doesn't pay cumulative upkeep and sacrifices ${nm(c)}.`); sacrifice(g, c); }
      break;
    }
    case 'fading': {
      const c = findCard(g, ctx.item.sourceUid); if (!c) break;
      if (ctr(c, 'fade') > 0) { addCounters(g, c, 'fade', -1); log(g, `${nm(c)} loses a fade counter.`); }
      else { log(g, `${nm(c)} has no fade counters and is sacrificed.`); sacrifice(g, c); }
      break;
    }
    case 'vanishing': {
      const c = findCard(g, ctx.item.sourceUid); if (!c) break;
      if (ctr(c, 'time') > 0) {
        addCounters(g, c, 'time', -1);
        log(g, `${nm(c)} loses a time counter.`);
        if (ctr(c, 'time') === 0) { log(g, `${nm(c)} is sacrificed (vanishing).`); sacrifice(g, c); }
      }
      break;
    }
    case 'adapt': {
      const c = findCard(g, ctx.item.sourceUid); const n = typeof e.n === 'number' ? e.n : 0;
      if (!c || n <= 0) break;
      if (ctr(c, '+1/+1') > 0) { log(g, `${nm(c)} already has a +1/+1 counter and doesn't adapt.`); break; }
      addCounters(g, c, '+1/+1', n); log(g, `${nm(c)} adapts and gets ${n} +1/+1 counters.`);
      break;
    }
    case 'scavenge': {
      const src = locate(g, ctx.item.sourceUid)?.c ?? ctx.item.card;
      const t = ctx.item.targets?.[0]?.card !== undefined ? findCard(g, ctx.item.targets[0].card!) : undefined;
      if (!src || !t) break;
      const n = def(src).power ?? 0;
      if (n > 0) { addCounters(g, t, '+1/+1', n); log(g, `${P.name} scavenges ${nm(src)} onto ${nm(t)} (${n} +1/+1).`); }
      break;
    }
    case 'embalm':
    case 'eternalize': {
      const src = locate(g, ctx.item.sourceUid)?.c ?? ctx.item.card; if (!src) break;
      const base = CARDS[src.id] ?? def(src);
      const eternal = e.kind === 'eternalize';
      const d: CardDef = {
        ...base, id: `${base.id}#${e.kind}${g.nextUid}`,
        colors: eternal ? ['B'] : ['W'],
        cost: { generic: 0 },
        power: eternal ? 4 : base.power,
        toughness: eternal ? 4 : base.toughness,
        types: [...new Set([...(base.types ?? []), 'Creature'])],
        sub: [...new Set([...(base.sub ?? []), 'Zombie'])],
        embalm: undefined, eternalize: undefined, abilities: (base.abilities ?? []).filter(a => a.zone !== 'graveyard'),
      };
      d.typeLine = `${d.types.join(' ')}${d.sub?.length ? ' — ' + d.sub.join(' ') : ''}`;
      CARDS[d.id] = d;
      createToken(g, me, d.id);
      log(g, `${P.name} ${eternal ? 'eternalizes' : 'embalms'} ${base.name}.`);
      break;
    }
    case 'learn': {
      if (!P.hand.length) break;
      const yes = !P.human ? P.hand.some(c => cmc(def(c)) <= 2 && !isCommander(g, c)) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: 'Learn — discard a card? If you do, draw a card.' });
      if (!yes) break;
      const cs = P.hand.filter(c => !isCommander(g, c));
      const u = !P.human ? cs.slice().sort((a, b) => cmc(def(a)) - cmc(def(b)))[0]?.uid : (cs.length === 1 ? cs[0].uid : ask<number[]>(g, ctx, key + 'd', { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'hand', text: 'Learn — discard a card' })[0]);
      const c = cs.find(x => x.uid === u); if (!c) break;
      discardCard(g, c); draw(g, me, 1); log(g, `${P.name} learns: discards ${nm(c)} and draws a card.`);
      break;
    }
    case 'preventColor': {
      const col = e.text; if (!col) break;
      (P.preventColor ??= []).push({ color: col, turn: g.turn });
      log(g, `${P.name} will prevent the next damage from a {${col}} source this turn.`);
      break;
    }
    case 'exileIfDies': {
      const dmgWay = ctx.ans['damagedWay'] as number[] | undefined;
      if (dmgWay?.length && !(ctx.item.targets ?? []).some(Boolean)) { // Phase 4a fix: "If a creature dealt damage this way would die this turn, exile it instead" after damage to each creature (Gallifrey Falls)
        for (const u of dmgWay) { const c = onBf(g, [findCard(g, u)].filter((x): x is Card => !!x))[0]; if (c) { c.exileIfDiesT = g.turn; log(g, `If ${nm(c)} would die this turn, exile it instead.`); } }
        break;
      }
      const t = onBf(g, refCards(g, ctx, (e.who as string) ?? 't0'))[0];
      if (t) { t.exileIfDiesT = g.turn; log(g, `If ${nm(t)} would die this turn, exile it instead.`); }
      break;
    }
    case 'awaken': {
      const slots = ctx.item.tslots ?? [];
      const ts = ctx.item.targets ?? [];
      const land = (ts[slots.length - 1]?.card !== undefined ? findCard(g, ts[slots.length - 1]!.card!) : undefined)
        ?? onBf(g, refCards(g, ctx, 't0')).find(x => isType(x, 'Land'));
      const n = typeof e.n === 'number' ? e.n : 0;
      if (!land || n <= 0) break;
      addCounters(g, land, '+1/+1', n);
      (g.ces ??= []).push({ ts: nextTs(g), uid: land.uid, until: 'perm', by: me, addTypes: ['Creature'], addSub: ['Elemental'], p: 0, t: 0, addKw: ['haste'] });
      layer(g);
      log(g, `${nm(land)} is awakened (${n} +1/+1, 0/0 Elemental with haste).`);
      break;
    }
    case 'cipher': {
      const cands = creatures(P);
      const src = ctx.item.card; if (!src || !cands.length) break;
      const yes = !P.human ? true : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Cipher — exile ${nm(src)} encoded on a creature you control?` });
      if (!yes) break;
      const u = cands.length === 1 ? cands[0].uid : (!P.human ? cands.slice().sort((a, b) => valueOf(g, b) - valueOf(g, a))[0].uid : ask<number[]>(g, ctx, key + 'e', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: 'Cipher — encode on a creature' })[0]);
      const host = cands.find(x => x.uid === u); if (!host) break;
      ctx.item.awayTo = 'exile';
      (host.encoded ??= []).push({ id: src.id, owner: me, uid: src.uid });
      log(g, `${nm(src)} is encoded on ${nm(host)}.`);
      break;
    }
    case 'cipherCast': {
      const id = e.text; const d0 = id ? CARDS[id] : undefined; if (!d0) break;
      const yes = !P.human ? true : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Cipher — cast a copy of ${d0.name} without paying its mana cost?` });
      if (!yes) break;
      const card: Card = { ...inst(g, id!, me), isCopy: true };
      const slots = spellSlots(d0);
      let targets: (Target | undefined)[] = [];
      if (slots.length) {
        const picked = P.human
          ? undefined
          : AI.targets(g, me, slots, d0.spell?.effects ?? [], true);
        if (picked) targets = picked;
        else if (P.human) {
          const legal = slots.map(s => slotTargets(g, me, s));
          if (legal.some(l => !l.length && !slots[legal.indexOf(l)]?.opt)) break;
          const u = ask<number[]>(g, ctx, key + 't', { pid: me, kind: 'pick', cards: (legal[0] ?? []).map(tg => findCard(g, tg.card!)).filter((x): x is Card => !!x), min: 1, max: 1, zone: 'battlefield', text: `Choose a target for ${d0.name}` })[0];
          targets = [{ card: u }];
        } else break;
      }
      g.stack.push({ id: g.nextUid++, kind: 'spell', controller: me, sourceId: card.id, sourceUid: card.uid, card, effects: d0.spell?.effects ?? [], targets, target: targets.find(Boolean), tslots: slots, label: `copy of ${d0.name}` });
      log(g, `${P.name} casts a copy of ${d0.name} (cipher).`);
      break;
    }
  }
}
/** Path of Ancestry: mana spent on a creature spell sharing a creature type with your commander → scry 1 (one trigger per such mana). */
function pathScry(g: Game, pid: number, plan: Payment, d: CardDef) {
  const n = (plan.tags ?? []).filter(t => t.startsWith('path')).length; if (!n || !d.types.includes('Creature')) return;
  const P = g.players[pid]; const cmd = P.commanderIds.map(id => CARDS[id]).filter(Boolean); const mine = new Set(subtypes(d));
  if (!cmd.some(cd => cd.types.includes('Creature') && subtypes(cd).some(t => mine.has(t)))) return;
  const src = plan.srcs.find((c, k) => def(c).mana?.[plan.abs?.[k] ?? 0]?.only === 'path') ?? plan.srcs[0];
  for (let k = 0; k < n; k++) g.pending.push({ controller: pid, sourceId: src?.id ?? 'path', sourceUid: src?.uid ?? -1, trig: { on: 'x', label: 'Path of Ancestry — scry 1.', effects: [{ op: 'scry', n: 1 }] }, event: { player: pid } });
}
/** Record a permanent's chosen creature type ('~ is the chosen type in addition to its other types' too). */
function setChosen(g: Game, c: Card, ty: string) { c.chosenType = ty; if (def(c).addChosen || CARDS[c.id]?.addChosen) { g.ces = (g.ces ?? []).filter(x => !(x.uid === c.uid && x.chosen)); (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: ctl(c), addSub: [ty], chosen: true } as CE); layer(g); } }
/** The monarch designation (rule 724). */
export function becomeMonarch(g: Game, pid: number) { if (g.monarch === pid || g.players[pid].lost) return; g.monarch = pid; log(g, `${g.players[pid].name} ${pid === 0 ? 'become' : 'becomes'} the monarch.`); emit(g, 'becameMonarch', { player: pid });
  for (const j of [...(g.jail ?? [])]) if (j.by !== pid) { g.jail = g.jail!.filter(x => x !== j); const l = locate(g, j.uid); if (l?.zone === 'exile') { log(g, `${nm(l.c)} returns from exile (an opponent became the monarch).`); moveCard(g, l.c, 'battlefield', { ctl: l.c.owner }); } } }
function monarchTrig(g: Game, pid: number, label: string, effects: Effect[]) { g.pending.push({ controller: pid, sourceId: MONARCH_SRC, sourceUid: -1, trig: { on: 'x', label, effects }, event: { player: pid } }); }
/** Every creature type that could matter in this game, most common among pid's cards first. */
export function typeOptions(g: Game, pid: number): string[] {
  const cnt = new Map<string, number>(); const bump = (t: string, w: number) => cnt.set(t, (cnt.get(t) ?? 0) + w);
  for (const q of g.players) for (const z of [q.library, q.hand, q.battlefield, q.graveyard, q.exile, q.command]) for (const c of z) { const d = def(c); if (!d.types.includes('Creature') && !d.types.includes('Kindred')) continue; for (const t of subtypes(d)) bump(t, q.id === pid ? 1000 : 1); }
  return [...cnt.keys()].sort((a, b) => cnt.get(b)! - cnt.get(a)! || a.localeCompare(b));
}
/** AI's creature-type choice: 'mine' = most common among its cards; 'keep' = most (own - opponents') creatures on the battlefield. */
export function aiType(g: Game, pid: number, opts: string[], mode: 'mine' | 'keep' = 'mine'): string {
  if (mode === 'keep') { const sc = (t: string) => g.players.reduce((s, q) => s + creatures(q).filter(c => isTypeOrSub(def(c), t)).reduce((a, c) => a + (q.id === pid ? 1 : -1) * (1 + cmc(def(c)) / 4), 0), 0); return [...opts].sort((a, b) => sc(b) - sc(a))[0] ?? 'Human'; }
  return opts[0] ?? 'Human';
}
function chooseTypeAsk(g: Game, ctx: ResCtx, key: string, pid: number, mode: 'mine' | 'keep'): string { const opts = typeOptions(g, pid); if (!opts.length) opts.push('Human'); return ask<string>(g, ctx, key, { pid, kind: 'ctype', options: opts, mode, text: 'Choose a creature type.' }); }
export function runSub(g: Game, ctx: ResCtx, subs: Effect[] | undefined, key: string) {
  (subs ?? []).forEach((s, i) => { const k = `${key}.${i}`; if (ctx.ans[`done:${k}`]) return; exec(g, ctx, s, k); ctx.ans[`done:${k}`] = true; });
}
export function addDelayed(g: Game, ctx: ResCtx, d: { at: 'endStep' | 'upkeep' | 'beginCombat' | 'endCombat' | 'main'; pid?: number; label: string; effects: Effect[]; evCard?: Card }) {
  (g.delayed ??= []).push({ ...d, evCard: d.evCard ?? ctx.item.evCard, turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: ctx.item.controller, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid });
}
/** Delayed triggered abilities ("at the beginning of the next end step"). */

/** CR 732 / 702.145: set the game's day or night designation. No-op if already that designation. Going from neither is not "day becomes night". */
export function setDayNight(g: Game, to: 'day' | 'night') {
  if (g.dayNight === to) return;
  const from = g.dayNight;
  g.dayNight = to;
  log(g, `It becomes ${to}.`);
  syncDaybound(g);
  if (from) emit(g, 'dayNight', { player: g.active });
}
/** Immediately transform daybound/nightbound permanents to match the current designation (702.145c/f, not a state-based action). */
function syncDaybound(g: Game) {
  for (const p of g.players) for (const c of [...p.battlefield]) {
    if (g.dayNight === 'night' && hasKw(c, 'daybound') && def(c).back) {
      const was = nm(c); flipFace(c); layer(g); log(g, `${was} transforms into ${nm(c)} (night).`); emit(g, 'transformed', { player: ctl(c) }, c);
    } else if (g.dayNight === 'day' && hasKw(c, 'nightbound')) {
      const was = nm(c); flipFace(c); layer(g); log(g, `${was} transforms into ${nm(c)} (day).`); emit(g, 'transformed', { player: ctl(c) }, c);
    }
  }
}

/** Phasing: the permanent (and what's attached to it) is treated as though it doesn't exist until its controller's next turn. */
export function phaseOut(g: Game, c: Card) {
  const pid = ctl(c); const grp = [c, ...g.players.flatMap(q => q.battlefield.filter(x => x.attachedTo === c.uid))];
  for (const x of grp) { const q = g.players[ctl(x)]; const i = q.battlefield.indexOf(x); if (i < 0) continue; q.battlefield.splice(i, 1); delete x.attacking; delete x.blocking; (g.players[pid].phased ??= []).push(x); }
  log(g, `${nm(c)} phases out.`); layer(g); emit(g, 'phasesOut', { player: pid }, c);
}
/** Suspend: at the beginning of your upkeep remove a time counter from each suspended card you own; when the last is removed you may cast it free. */
function suspendTick(g: Game) {
  const p = g.players[g.active];
  for (const c of p.exile) if (c.suspended) { const n = Math.max(0, (c.counters?.time ?? 0) - 1); (c.counters ??= {}).time = n; log(g, `A time counter is removed from ${nm(c)} (${n} left).`);
    if (n === 0) (g.delayed ??= []).push({ at: 'upkeep', pid: g.active, turnAfter: g.turn - 1, controller: g.active, sourceId: c.id, sourceUid: c.uid, label: `Suspend — you may cast ${nm(c)} without paying its mana cost.`, effects: [{ op: 'script', kind: 'suspendCast' } as Effect] }); }
}
export function suspendCard(g: Game, c: Card, n: number) { c.suspended = true; c.counters = { time: n }; log(g, `${nm(c)} is suspended with ${n} time counters.`); }
/** 'becomes the target of a spell or ability': fired once per targeted permanent when a spell/ability is put on the stack. */
function emitTargeted(g: Game, item: StackItem) {
  const seen = new Set<number>(); for (const t of item.targets ?? (item.target ? [item.target] : [])) { if (t?.card === undefined || seen.has(t.card)) continue; seen.add(t.card); const c = findCard(g, t.card); if (c) emit(g, 'targeted', { player: item.controller, by: item.controller, kind: item.kind }, c); }
  if (isCrimeItem(g, item)) emit(g, 'crime', { player: item.controller });
}
function isCrimeItem(g: Game, item: StackItem): boolean {
  const me = item.controller;
  for (const t of item.targets ?? (item.target ? [item.target] : [])) {
    if (!t) continue;
    if (t.player !== undefined && t.player !== me) return true;
    if (t.stack !== undefined) { const it = g.stack.find(s => s.id === t.stack); if (it && it.controller !== me) return true; }
    if (t.card !== undefined) {
      const loc = locate(g, t.card);
      if (!loc) continue;
      if (loc.zone === 'exile') continue;
      const pid = loc.zone === 'battlefield' ? ctl(loc.c) : loc.c.owner;
      if (pid !== me) return true;
    }
  }
  return false;
}
/** Captain America, Living Legend: during your turn, the first time each creature you control becomes tapped, untap it. */
function capUntap(g: Game) {
  const p = g.players[g.active]; if (!p.battlefield.some(c => def(c).name === 'Captain America, Living Legend')) return;
  for (const c of p.battlefield) if (c.tapped && isType(c, 'Creature') && c.capT !== g.turn && c.preTapT !== g.turn) { c.capT = g.turn; c.tapped = false; log(g, `Captain America: ${nm(c)} untaps.`); }
}
/** Entering tapped is not 'becomes tapped'. One event per permanent; batch triggers collapse repeats in the same step. */
function scanBecameTapped(g: Game) {
  for (const p of g.players) for (const c of p.battlefield) {
    if (c.tapped && !c.tapSeen) { c.tapSeen = true; emit(g, 'becomesTapped', { player: ctl(c) }, c); }
    else if (!c.tapped) c.tapSeen = false;
  }
  scanBecameUntapped(g);
}
/** "Becomes untapped" (Mesmeric Orb): noticed by comparing with the last scan, for untaps that no effect announced. */
function scanBecameUntapped(g: Game) {
  for (const p of g.players) for (const c of p.battlefield) {
    if (c.tapped) c.untapSeen = true;
    else if (c.untapSeen) { c.untapSeen = false; emit(g, 'untaps', { player: ctl(c) }, c); }
  }
}
/** a token copy of t (optionally non-legendary, with extra subtypes) that enters tapped and attacking like atk */
function tokenCopyAtk(g: Game, ctx: ResCtx, pid: number, t: Card, atk: Card | undefined, o: { addSub?: string; end: 'exile' | 'sac' }): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t); const d: CardDef = { ...base, id: `${base.id}#tk${g.nextUid}`, legendary: false, sub: o.addSub ? [...(base.sub ?? []), o.addSub] : base.sub };
  CARDS[d.id] = d; const c = createToken(g, pid, d.id, { tapped: true, attackingLike: atk });
  addDelayed(g, ctx, { at: 'endStep', label: `${o.end === 'exile' ? 'exile' : 'sacrifice'} ${nm(c)}`, effects: [{ op: o.end === 'exile' ? 'exile' : 'sacUid', who: `uid:${c.uid}` } as Effect] }); return c;
}
function fireDelayed(g: Game, at: 'endStep' | 'upkeep' | 'beginCombat' | 'endCombat' | 'main') {
  const due = (g.delayed ?? []).filter(d => d.at === at && g.turn > d.turnAfter && (d.pid === undefined || d.pid === g.active));
  if (!due.length) return; g.delayed = g.delayed!.filter(d => !due.includes(d));
  for (const d of due) g.pending.push({ controller: d.controller, sourceId: d.sourceId, sourceUid: d.sourceUid, trig: { on: 'x', label: d.label, effects: d.effects }, event: { player: g.active }, evCard: d.evCard });
}
/** 'You may cast that card' mid-resolution. Humans get a 'cast' decision (the UI runs the normal cast flow); AI casts directly. */
export function castNowStep(g: Game, ctx: ResCtx, key: string, pid: number, c: Card, free: boolean): boolean {
  if (key in ctx.ans) return !!ctx.ans[key];
  g.castNow = { pid, uid: c.uid, free };
  if (!canCast(g, pid, c) && !(def(c).cost.x && canCast(g, pid, c, { x: 0 }))) { delete g.castNow; ctx.ans[key] = false; return false; }
  if (!g.players[pid].human) { const r = !!AI.castNow?.(g, pid, c); delete g.castNow; ctx.ans[key] = r; return r; }
  g.decision = { key, pid, kind: 'cast', uid: c.uid, free, text: `You may cast ${nm(c)}${free ? ' without paying its mana cost' : ''} now.`, src: ctx.item.sourceId }; throw WAIT;
}
/** Banner of Kinship: enters with a fellowship counter for each creature you control of the chosen type. */
function bannerCounters(g: Game, c: Card) { const ty = c.chosenType; if (!ty) return; const n = g.players[ctl(c)].battlefield.filter(x => isType(x, 'Creature') && isTypeOrSub(def(x), ty)).length; if (n > 0) (c.counters ??= {}).fellowship = ((c.counters ?? {}).fellowship ?? 0) + n; log(g, `${nm(c)} enters with ${n} fellowship counter${n === 1 ? '' : 's'}.`); }
function searchBasicAuto(g: Game, pid: number, toHand = false) {
  emit(g, 'searchLib', { player: pid });
  const p = g.players[pid]; const l = p4bSearchPool(g, pid, pid, p.library).find(c => def(c).basic && def(c).mana?.[0]?.add.some(s => p.identity.includes(s as Color)));
  if (!l) return; p.library = p.library.filter(x => x !== l);
  if (toHand) p.hand.push(l); else enter(g, l, pid, { tapped: true });
  shuffle(g, p.library); log(g, `${p.name} puts ${nm(l)} ${toHand ? 'into their hand' : 'onto the battlefield tapped'}.`);
}
export {
  WAIT, ask, bannerCounters, capUntap, continueRes, emitTargeted, fireDelayed, gyCardTypes, hooksReady, monarchTrig, onBf, pathScry, resolveTop, scanBecameTapped, setChosen, suspendTick, syncDaybound, withFused,
};

// Internal helpers used by the effect family modules (rules/resolve/effects/*.ts).
export {
  CARDS, COLORS, addCounters, addPlayerCounters, addTempRepl, alive, applyControlAura, applyToGyRepl, assimilateCard, attackers, becomeCopy, bloodletterMul, changeControl, chooseTypeAsk, cmc, condOk, copyModId, createToken, creatures, crownInstead, ctl, dealDamage, def, describeTarget, destroy, devotionTo, discardCard, draw, emit, enter, exec, exileCard, expandManaSym, fX, findAny, findCard, flipFace, frontDef, frontFace, gainLife, hasKw, hasPStatic, incubatorId, inst, isCommander, isPermanentCard, isType, isTypeOrSub, layer, legalTargets, lifeLocked, locate, log, lose, loseLife, manaMult, manaTag, manifestCard, matches, millCount, moveCard, nextTs, nm, oppIds, opponents, pay, planPayment, power, proliferateChoose, putInGy, sacrifice, scriptOp, searchBasicAuto, shuffle, slotOf, slotTargets, spellAway, toughness, valgavothExile, winGame,
};
export type {
  CE, Card, CardDef, Player, Color, Cost, Effect, Game, ManaSym, ResCtx, Target, TokenSpec, Watch,
};
