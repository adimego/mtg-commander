import { CARDS, COLOR_WORD, G_, addCounters, addPlayerCounters, amt, ask, attackers, checkState, cmc, condOk, createToken, creatures, ctl, ctr, dealDamage, def, emit, findCard, givePriority, goadBy, hasKw, hasPStatic, isGoaded, isType, isTypeOrSub, liveSources, log, matches, monarchTrig, nm, opponents, pay, planPayment, power, protTypeHit, staticApplies, strikesFirst, subtypes, toughness, typalProtFrom } from '../engine';
import type { Card, Color, Cost, Effect, Game, GameEvent, Player, ResCtx } from '../engine';

// ---------------- combat ----------------
export const canAttack = (g: Game, c: Card, ignoreStep = false) => !g.players.some(q => q.b4gNoAtkT === g.turn) && (ignoreStep || (g.step === 'attackers' && g.awaiting === 'attack')) && c.owner === g.active && isType(c, 'Creature') && !hasKw(c, 'defender') && !hasKw(c, '_cantattack') && !c.tapped && (!c.sick || hasKw(c, 'haste')) && c.attacking === undefined;
const mustAttack = (c: Card) => c.kardurBy !== undefined || !!def(c).mustAttack || hasKw(c, '_mustattack') || isGoaded(G_.G!, c) || !!(c.mustAtk && c.mustAtk.t >= G_.G!.turn) || (!!def(c).statics?.some(s => s.k === 'atkMostLife') && !G_.G!.players[ctl(c)].battlefield.some(x => def(x).name === 'Silver Surfer, Galactus\'s Herald'));
/** The player this creature is required to attack, if any (Silver Surfer, Galactus). */
function mustVs(g: Game, c: Card): number | undefined {
  if (c.mustAtk && c.mustAtk.t >= g.turn && !g.players[c.mustAtk.pid].lost) return c.mustAtk.pid;
  if (def(c).statics?.some(s => s.k === 'atkMostLife') && !g.players[ctl(c)].battlefield.some(x => def(x).name === "Silver Surfer, Galactus's Herald")) { const os = opponents(g, ctl(c)); const m = Math.max(...os.map(o => o.life)); return os.find(o => o.life === m && !atkBlocked(g, c, o.id))?.id; }
  return undefined;
}
/** Attack restrictions against a player (vow counters, Queen Mother Ramonda, Willie Lumpkin). */
export function atkBlocked(g: Game, c: Card, def0: number): string | null {
  if (ctr(c, 'vow') > 0 && c.vowVs === def0) return 'vow counter';
  if (def(c).noAtkOwner && (c.realOwner ?? c.owner) === def0) return `can't attack its owner`;
  if (g.monarch === def0 && power(g, c) <= 2 && g.players[def0].battlefield.some(x => def(x).statics?.some(s => s.k === 'ramonda'))) return 'Queen Mother Ramonda';
  if (g.players[ctl(c)].noAtkVs?.some(r => r.pid === def0 && g.turn <= r.t)) return 'Willie Lumpkin';
  if (def(c).noReattack && c.atkHist?.turn === g.turn && c.atkHist.pids.includes(def0)) return 'already attacked that player this turn';
  if (def(c).atkUnlessDef && !g.players[def0].battlefield.some(x => matches(g, x, def(c).atkUnlessDef, ctl(c)))) return 'defending player does not control the required permanent';
  for (const s of g.players[def0].battlefield) for (const st of def(s).statics ?? []) {
    if (st.k === 'cantAtkYou' && matches(g, c, st.f, def0, s.uid)) {
      if (st.eriette && !g.players.some(q => q.battlefield.some(a => a.attachedTo === c.uid && subtypes(def(a)).includes('Aura') && ctl(a) === def0))) continue;
      return def(s).name;
    }
  }
  return null;
}
/** Planeswalker attack restrictions: "can't be attacked" (The Aetherspark) and "no more than one creature can attack ~ each combat" (The Eternal Wanderer). */
export function canBeAttackedPw(g: Game, w: Card): boolean {
  if ((def(w).sub ?? subtypes(def(w))).includes('Jace') && g.players[g.active]?.noAtkJace?.some(r => r.by === ctl(w) && r.turn === g.turn)) return false;
  for (const st of def(w).statics ?? []) {
    if (st.k === 'cantBeAttacked' && (!st.cond || condOk(g, ctl(w), st.cond, w))) return false;
    if (st.k === 'atkLimit1' && attackers(g).some(a => a.atkPw === w.uid)) return false;
  }
  return true;
}
type AtkDecl = { uid: number; defender: number; pw?: number };
/** Attack tax (Propaganda / Ghostly Prison {2}, Sphere of Safety {1} per enchantment) the defender charges for `c` attacking them. */
export function attackTax(g: Game, c: Card, d: Player): number {
  let n = 0;
  n += 2 * d.battlefield.filter(x => def(x).statics?.some(s => s.k === 'propaganda')).length;
  const sph = d.battlefield.filter(x => (def(x).statics ?? []).some(s => s.k === 'sphereSafety')).length;
  if (sph) n += sph * d.battlefield.filter(x => isType(x, 'Enchantment')).length;
  return n;
}
/** Phase 3a: attack taxes as costs. Propaganda-style statics may carry their own amount (`n`) and a Phyrexian symbol (`p3aPhy`). */
export function attackTaxCost(g: Game, c: Card, d: Player): Cost {
  const cost: Cost = { generic: 0 };
  for (const x of d.battlefield) for (const st of def(x).statics ?? []) if (st.k === 'propaganda' && (!st.cond || condOk(g, ctl(x), st.cond, x))) {
    if (st.p3aPhy) cost.phy = [...(cost.phy ?? []), st.p3aPhy as Color];
    else cost.generic += st.n ?? 2;
  }
  const sph = d.battlefield.filter(x => (def(x).statics ?? []).some(s => s.k === 'sphereSafety')).length;
  if (sph) cost.generic += sph * d.battlefield.filter(x => isType(x, 'Enchantment')).length;
  void c;
  return cost;
}
/** Phase 3a: a Phyrexian tax the attacker chose to pay with mana (not life). */
const manaOnly = (tc: Cost): Cost => { const c: Cost = { ...tc }; for (const k of tc.phy ?? []) (c as unknown as Record<string, number>)[k] = (((c as unknown as Record<string, number>)[k]) ?? 0) + 1; delete c.phy; return c; };
export const taxText = (cost: Cost) => `${cost.generic ? `{${cost.generic}}` : ''}${(cost.phy ?? []).map(k => `{${k}/P}`).join('')}` || '{0}';
const taxEmpty = (cost: Cost) => !cost.generic && !(cost.phy ?? []).length;
/** Human attack declaration waiting on per-creature attack-tax choices. */
interface AtkTaxPending { pid: number; list: AtkDecl[]; queue: { uid: number; n: number; vs: string; cost?: Cost }[]; pay: Record<number, boolean | 'life'> }
const atkTaxPend = new WeakMap<Game, AtkTaxPending>();
function askAtkTax(g: Game) {
  const P = atkTaxPend.get(g)!; const q = P.queue[0]; const c = findCard(g, q.uid);
  const phy = q.cost?.phy ?? [];
  if (phy.length === 1 && !q.cost!.generic) {
    // Phase 3a (Norn's Annex): {W/P} may be paid with {W} or 2 life.
    const opts = [`Pay {${phy[0]}}`, 'Pay 2 life', "Don't pay (doesn't attack)"];
    g.decision = { key: `atkTax:${q.uid}`, pid: P.pid, kind: 'color', src: c?.id, options: opts, text: `${c ? nm(c) : 'This creature'} attacks ${q.vs}: pay {${phy[0]}/P}? If you don't pay, it doesn't attack.` };
    return;
  }
  g.decision = { key: `atkTax:${q.uid}`, pid: P.pid, kind: 'may', src: c?.id, text: `${c ? nm(c) : 'This creature'} attacks ${q.vs}: pay {${q.n}}? If you don't pay, it doesn't attack.` };
}
export function declareAttackers(g: Game, pid: number, list: AtkDecl[]) {
  if (g.active !== pid || g.awaiting !== 'attack') return false;
  // A human attacker chooses, for each creature, whether to pay the attack tax; unpaid creatures can't attack.
  G_.G = g;
  if (g.players[pid].human && !atkTaxPend.has(g)) {
    const queue: AtkTaxPending['queue'] = []; const opp = opponents(g, pid);
    for (const { uid, defender } of list) {
      const c = g.players[pid].battlefield.find(x => x.uid === uid); let d = g.players[defender];
      if (!c || !canAttack(g, c) || !d || d.lost || defender === pid) continue;
      if (goadBy(g, c) !== undefined && defender === goadBy(g, c)) { const alt = opp.find(o => o.id !== goadBy(g, c)); if (alt) d = alt; }
      { const mv = mustVs(g, c); if (mv !== undefined && mv !== d.id) d = g.players[mv]; }
      if (atkBlocked(g, c, d.id)) continue;
      const tc = attackTaxCost(g, c, d); const n = tc.generic; if (taxEmpty(tc) || !planPayment(g.players[pid], tc)) continue;
      // "attacks if able" requirements must pay if able
      if (mustAttack(c)) continue;
      queue.push({ uid, n, vs: d.name, cost: tc });
    }
    if (queue.length) { atkTaxPend.set(g, { pid, list, queue, pay: {} }); askAtkTax(g); return true; }
  }
  return declareAttackers0(g, pid, list);
}
function declareAttackers0(g: Game, pid: number, list: AtkDecl[]) {
  if (list.some(l => { const x = g.players[pid].battlefield.find(c => c.uid === l.uid); return !!x && def(x).noAtkAlone; }) && list.length < 2) return false;
  const p = g.players[pid]; const opp = opponents(g, pid);
  G_.G = g; for (const c of p.battlefield) if (mustAttack(c) && canAttack(g, c) && !list.some(l => l.uid === c.uid) && opp.length) {
    const ok = opp.filter(o => (goadBy(g, c) === undefined || o.id !== goadBy(g, c)) && !atkBlocked(g, c, o.id)); const mv = mustVs(g, c); if (!ok.length && opp.every(o => atkBlocked(g, c, o.id))) continue; list = [...list, { uid: c.uid, defender: mv ?? (ok.length ? ok : opp).sort((a, b) => a.life - b.life)[0].id }];
  }
  let atkMaxAll = Infinity; for (const src of liveSources(g)) for (const st of def(src).statics ?? []) if (st.k === 'atkMaxAll') atkMaxAll = Math.min(atkMaxAll, st.n ?? 1);
  const atkMeMax = (pid2: number) => { let m = Infinity; for (const src of g.players[pid2].battlefield) for (const st of def(src).statics ?? []) if (st.k === 'atkMeMax') m = Math.min(m, st.n ?? 2); return m; };
  const attackedBefore = new Set(attackers(g).map(a => a.uid)); let declaredN = attackers(g).length; const toMe: Record<number, number> = {};
  for (const a of attackers(g)) if (a.attacking !== undefined && a.atkPw === undefined) toMe[a.attacking] = (toMe[a.attacking] ?? 0) + 1;
  for (const { uid, defender, pw } of list) {
    const c = p.battlefield.find(x => x.uid === uid); let d = g.players[defender];
    if (!c || !canAttack(g, c) || !d || d.lost || defender === pid) continue;
    if (goadBy(g, c) !== undefined && defender === goadBy(g, c)) { const alt = opp.find(o => o.id !== goadBy(g, c)); if (alt) d = alt; }
    { const mv = mustVs(g, c); if (mv !== undefined && mv !== d.id) d = g.players[mv]; }
    { const why = atkBlocked(g, c, d.id); if (why) { log(g, `${nm(c)} can't attack ${d.name} (${why}).`); continue; } }
    { const tc = attackTaxCost(g, c, d); const n = tc.generic; if (!taxEmpty(tc)) { const tp = atkTaxPend.get(g); const choice = tp && tp.pid === pid ? tp.pay[c.uid] : undefined; const declined = choice === false;
      // Phase 3a: a Phyrexian tax paid with life.
      if (!declined && choice === 'life' && (tc.phy ?? []).length) { const lifeCost: Cost = { generic: tc.generic, life: 2 * tc.phy!.length }; if (p.life < lifeCost.life! || !planPayment(p, lifeCost) || !pay(g, p, lifeCost)) { log(g, `${nm(c)} can't attack ${d.name}: can't pay 2 life (attack tax).`); continue; } log(g, `${p.name} pays 2 life to attack ${d.name} with ${nm(c)}.`); }
      else if (declined || (choice === true && (tc.phy ?? []).length && !planPayment(p, manaOnly(tc))) || !planPayment(p, choice === true && (tc.phy ?? []).length ? manaOnly(tc) : tc) || !pay(g, p, choice === true && (tc.phy ?? []).length ? manaOnly(tc) : tc)) { log(g, `${nm(c)} can't attack ${d.name}: ${declined ? 'declined to pay' : "can't pay"} {${n}} (attack tax).`); continue; } log(g, `${p.name} pays {${n}} to attack ${d.name} with ${nm(c)}.`); } }
    // Kardur: attack a player other than Kardur's controller if able
    if (c.kardurBy !== undefined && d.id === c.kardurBy) { const alt = opp.find(o => o.id !== c.kardurBy && !atkBlocked(g, c, o.id)); if (alt) d = alt; }
    { const taxes = d.battlefield.flatMap(x => (def(x).statics ?? []).filter(s => s.k === 'taxAtkCtr')); if (taxes.length) { const ctrs = Object.values(c.counters ?? {}).reduce((a, b) => a + b, 0); if (ctrs > 0) { const cost = { generic: ctrs * taxes.length }; if (!planPayment(p, cost) || !pay(g, p, cost)) { log(g, `${nm(c)} can't attack ${d.name}: can't pay {${cost.generic}} (Nils).`); continue; } log(g, `${p.name} pays {${cost.generic}} to attack ${d.name} with ${nm(c)}.`); } } }
    let w = pw !== undefined ? d.battlefield.find(x => x.uid === pw && isType(x, 'Planeswalker')) : undefined;
    if (w && !canBeAttackedPw(g, w)) { log(g, `${nm(w)} can't be attacked (by more creatures) right now.`); w = undefined; }
    if (!attackedBefore.has(c.uid)) {
      if (declaredN >= atkMaxAll) { log(g, `${nm(c)} can't attack: no more than ${atkMaxAll === 1 ? 'one creature' : atkMaxAll + ' creatures'} can attack each combat.`); continue; }
      if (!w && (toMe[d.id] ?? 0) >= atkMeMax(d.id)) { log(g, `${nm(c)} can't attack ${d.name}: no more than ${atkMeMax(d.id)} creatures can attack them each combat.`); continue; }
      declaredN++; if (!w) toMe[d.id] = (toMe[d.id] ?? 0) + 1;
    }
    if (c.atkHist?.turn !== g.turn) c.atkHist = { turn: g.turn, pids: [] }; if (!w && !c.atkHist!.pids.includes(d.id)) c.atkHist!.pids.push(d.id);
    c.attacking = d.id; c.atkT = g.turn; c.blockedBy = []; if (w) c.atkPw = w.uid; else delete c.atkPw; if (!hasKw(c, 'vigilance')) c.tapped = true;
    log(g, `${nm(c)} attacks ${w ? nm(w) + ` (${d.name})` : d.name}.`);
  }
  g.awaiting = null;
  const atk = attackers(g);
  { const A = ((p as Player & { b4gAtk?: { turn: number; uids: number[] } }).b4gAtk); (p as Player & { b4gAtk?: { turn: number; uids: number[] } }).b4gAtk = { turn: g.turn, uids: [...(A && A.turn === g.turn ? A.uids : []), ...atk.map(c => c.uid)] }; }
  if (atk.length) { p.atkPow = (p.atkPowT === g.turn ? (p.atkPow ?? 0) : 0) + atk.reduce((s, c) => s + power(g, c), 0); p.atkPowT = g.turn; }
  for (const c of atk) emit(g, 'attacks', { player: c.attacking }, c);
  { const A = (p.atkDefs ??= { turn: g.turn, defs: [] }); for (const a of atk) if (a.attacking !== undefined && !A.defs.includes(a.attacking)) A.defs.push(a.attacking); }
  if (atk.length) { for (const c of atk) c.atkTimes = (c.atkTimes ?? 0) + 1; p.atkN = (p.atkN ?? 0) + atk.length; p.atkOpps = [...new Set([...(p.atkOpps ?? []), ...atk.map(c => c.attacking!).filter(d => d !== pid)])]; emit(g, 'youAttack', { player: pid, amount: atk.length }); const bc = atk.filter(c => hasKw(c, 'battle cry')).length; if (bc) { for (const c of atk) { c.pp += bc; if (hasKw(c, 'battle cry')) c.pp -= 1; } if (atk.length > 1) log(g, `Battle cry: other attacking creatures get +${bc}/+0.`); } if (p.untapAtk === g.turn) { delete p.untapAtk; for (const c of creatures(p)) c.tapped = false; log(g, `${p.name} untaps each creature they control.`); } }
  for (const defId of [...new Set(atk.map(a => a.attacking).filter((x): x is number => x !== undefined))]) emit(g, 'attackPlayer', { player: pid, vs: defId, amount: atk.filter(a => a.attacking === defId).length });
  if (atk.length === 1) { const n = p.battlefield.filter(c => hasKw(c, 'exalted')).length; if (n) { atk[0].pp += n; atk[0].pt += n; log(g, `Exalted: ${nm(atk[0])} gets +${n}/+${n}.`); } }
  for (const c of atk) if (def(c).celebrant && c.exertedTurn !== g.turn) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'You may exert it. When you do, untap all other creatures you control and after this phase there is an additional combat phase.', effects: [{ op: 'script', kind: 'celebrant' } as Effect] }, event: { player: pid }, evCard: c });
  for (const c of atk) if (c.grilkaT === g.turn) { /* granted trigger is handled on combat damage */ }
  givePriority(g); return true;
}
const protBlocks = (b: Card, a: Card) => def(b).colors.some(k => hasKw(a, `protection from ${COLOR_WORD[k]}`)) || !!typalProtFrom(a, def(b));
const chosenProt = (g: Game, c: Card): import('../types').Color | undefined => {
  if (!hasKw(c, 'protection from chosen')) return undefined;
  if (c.chosenColor) return c.chosenColor as import('../types').Color;
  for (const q of g.players) for (const a of q.battlefield) if (a.attachedTo === c.uid && a.chosenColor) return a.chosenColor as import('../types').Color;
  return undefined;
};
export const canBlock = (g: Game, b: Card, a: Card) => blockReason(g, b, a) === null;
/** Why b can't block a (null if it can). Used by the UI to explain invalid drops. */
export function blockReason(g: Game, b: Card, a: Card): string | null {
  if (!isType(b, 'Creature')) return 'Only creatures can block';
  if (b.tapped) return 'Tapped creatures can\'t block';
  { const n = (b.blocking !== undefined ? 1 : 0) + (b.alsoBlocking?.length ?? 0); const cap = 1 + (def(b).extraBlock ?? 0) + g.players[ctl(b)].battlefield.reduce((t, x) => t + (def(x).statics ?? []).filter(st => st.k === 'extraBlockS').reduce((u, st) => u + (st.n ?? 1), 0), 0); if (n >= cap) return 'Already blocking'; }
  if (a.attacking !== b.owner) return 'Not attacking you';
  if (hasKw(b, '_cantblock')) return 'This creature can\'t block';
  if (cmc(def(b)) % 2 === 0 && opponents(g, ctl(b)).some(o => o.battlefield.some(x => (def(x).statics ?? []).some(st => st.k === 'oppNoEvenBlock')))) return 'Creatures with even mana values can\'t block';
  if (def(b).unleash && ctr(b, '+1/+1') > 0) return 'Unleash: can\'t block';
  if (isTypeOrSub(def(b), 'Coward') && isTypeOrSub(def(a), 'Warrior') && liveSources(g).some(s => def(s).statics?.some(st => st.k === 'cowardBlock'))) return 'Cowards can\'t block Warriors';
  if (hasKw(a, '_hasteonly') && !hasKw(b, 'haste')) return 'Can only be blocked by creatures with haste';
  if ((hasKw(a, '_noblockgtpow') || hasKw(a, 'skulk')) && power(g, b) > power(g, a)) return 'Can\'t be blocked by creatures with greater power';
  if (hasKw(a, '_noblockltpow') && power(g, b) < power(g, a)) return 'Can\'t be blocked by creatures with lesser power';
  if (hasKw(b, '_onlyblockflying') && !hasKw(a, 'flying')) return 'Can only block creatures with flying';
  if (hasKw(a, '_unblockable')) return 'Can\'t be blocked';
  if (a.noBlockByP?.t === g.turn && ctl(b) === a.noBlockByP.pid) return `Can't be blocked by creatures ${g.players[a.noBlockByP.pid].name} controls`;
  if (protBlocks(b, a)) return 'Protection: can\'t be blocked by that color';
  if (!def(b).colors.length && hasKw(a, 'protection from colorless')) return 'Protection from colorless';
  if (a.noBlockColorT?.t === g.turn && def(b).colors.includes(a.noBlockColorT.color as never)) return "Can't be blocked by creatures of that color";
  { const col = chosenProt(g, b); if (col && def(a).colors.includes(col as never)) return 'Protection from the chosen color'; }
  if (hasKw(a, 'protection from creatures') && isType(b, 'Creature')) return 'Protection from creatures';
  if (hasKw(b, 'protection from creatures') && isType(a, 'Creature')) return 'Protection from creatures';
  if (hasKw(a, 'protection from multicolored') && def(b).colors.length >= 2) return 'Protection from multicolored';
  if (hasKw(b, 'protection from multicolored') && def(a).colors.length >= 2) return 'Protection from multicolored';
  if (typalProtFrom(b, def(a))) return typalProtFrom(b, def(a))!;
  if (protTypeHit(g, ctl(a), def(b), true)) return 'Protection from that card type';
  if (hasKw(a, 'flying') && !hasKw(b, 'flying') && !hasKw(b, 'reach')) return 'Flying: needs a blocker with flying or reach';
  if (hasKw(a, 'shadow') !== hasKw(b, 'shadow')) return hasKw(a, 'shadow') ? 'Shadow: only creatures with shadow can block it' : 'Creatures with shadow can only block shadow';
  if (hasKw(a, 'horsemanship') && !hasKw(b, 'horsemanship')) return 'Horsemanship: needs a blocker with horsemanship';
  if (hasKw(a, 'fear') && !isType(b, 'Artifact') && !def(b).colors.includes('B')) return 'Fear: only artifact or black creatures can block it';
  if (hasKw(a, 'intimidate') && !isType(b, 'Artifact') && !def(b).colors.some(k => def(a).colors.includes(k))) return 'Intimidate: only artifact creatures or creatures sharing a color can block it';
  for (const [w, t] of [['plainswalk', 'Plains'], ['islandwalk', 'Island'], ['swampwalk', 'Swamp'], ['mountainwalk', 'Mountain'], ['forestwalk', 'Forest']] as const) if (hasKw(a, w) && g.players[b.owner].battlefield.some(x => isTypeOrSub(def(x), t))) return `${t[0] + t.slice(1).toLowerCase()}walk: you control a ${t}`;
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'cantBeBlockedBy' && staticApplies(g, st, src, a) && matches(g, b, st.spellF, ctl(src))) return "Can't be blocked by creatures like this";
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'blockMax1' && staticApplies(g, st, src, a) && (a.blockedBy?.length ?? 0) >= 1) return "Can't be blocked by more than one creature";
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'blockOnlyBy' && staticApplies(g, st, src, a) && !matches(g, b, st.spellF, ctl(src))) return "Can only be blocked by certain creatures";
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'blockMin2' && staticApplies(g, st, src, a) && (a.blockedBy?.length ?? 0) < 1) return "Can't be blocked except by two or more creatures";
  if (hasPStatic(g, g.players.map(q => q.id), 'goadedCantBlock') && goadBy(g, b) !== undefined) return "Goaded creatures can't block";
  for (const src of g.players[ctl(a)].battlefield) if ((def(src).statics ?? []).some(st => st.k === 'lambholt') && power(g, b) < power(g, src)) return `Can't be blocked by creatures with power less than ${nm(src)}'s power`;
  if (power(g, a) <= 2 && power(g, b) >= 3 && g.players[ctl(a)].battlefield.some(src => (def(src).statics ?? []).some(st => st.k === 'delneyBlock'))) return "Can't be blocked by creatures with power 3 or greater";
  return null;
}
/** Why b can't block anything at all right now (null if it could block some attacker). Mirrors the attacker-independent checks in blockReason, plus decayed ("This creature can't block"). */
export function cantBlockAny(g: Game, b: Card): string | null {
  if (!isType(b, 'Creature')) return 'Only creatures can block';
  if (b.tapped) return 'Tapped';
  if (hasKw(b, '_cantblock')) return "Can't block";
  if (hasKw(b, 'decayed')) return "Decayed: can't block";
  if (cmc(def(b)) % 2 === 0 && opponents(g, ctl(b)).some(o => o.battlefield.some(x => (def(x).statics ?? []).some(st => st.k === 'oppNoEvenBlock')))) return "Even mana value: can't block";
  if (def(b).unleash && ctr(b, '+1/+1') > 0) return "Unleash: can't block";
  if (hasPStatic(g, g.players.map(q => q.id), 'goadedCantBlock') && goadBy(g, b) !== undefined) return "Goaded: can't block";
  return null;
}
/** Attackers in a planned block (blocker uid -> attacker uid) that have menace but exactly one blocker; those blocks would be dropped. */
export function menaceShort(g: Game, plan: Record<number, number>): number[] {
  const n: Record<number, number> = {}; for (const a of Object.values(plan)) n[a] = (n[a] ?? 0) + 1;
  return Object.entries(n).filter(([a, k]) => k === 1 && hasKw(findCard(g, +a)!, 'menace')).map(([a]) => +a);
}
export const defenders = (g: Game) => [...new Set(attackers(g).map(a => a.attacking!))].filter(p => !g.players[p].lost);
export function declareBlockers(g: Game, defender: number, list: { blocker: number; attacker: number }[]) {
  if (g.awaiting !== 'block' || g.blockersDone.includes(defender)) return false;
  if (list.some(l => { const x = g.players[defender].battlefield.find(c => c.uid === l.blocker); return !!x && def(x).noBlockAlone; }) && new Set(list.map(l => l.blocker)).size < 2) return false;
  const p = g.players[defender];
  let blkMaxAll = Infinity; for (const src of liveSources(g)) for (const st of def(src).statics ?? []) if (st.k === 'blkMaxAll') blkMaxAll = Math.min(blkMaxAll, st.n ?? 1);
  const blockingUids = () => new Set(g.players.flatMap(q => q.battlefield).filter(x => x.blocking !== undefined).map(x => x.uid));
  for (const { blocker, attacker } of list) {
    const b = p.battlefield.find(x => x.uid === blocker); const a = attackers(g).find(x => x.uid === attacker);
    if (!b || !a || !canBlock(g, b, a)) continue;
    if (b.blocking === undefined && blockingUids().size >= blkMaxAll) { log(g, `${nm(b)} can't block: no more than ${blkMaxAll === 1 ? 'one creature' : blkMaxAll + ' creatures'} can block each combat.`); continue; }
    if (b.blocking !== undefined) (b.alsoBlocking ??= []).push(a.uid); else b.blocking = a.uid;
    a.blockedBy!.push(b.uid);
  }
  for (const a of attackers(g)) if (a.attacking === defender && (def(a).mustBlock || hasKw(a, '_mustblock')) && !a.blockedBy?.length) {
    const spare = p.battlefield.find(x => canBlock(g, x, a));
    if (spare) { if (spare.blocking !== undefined) (spare.alsoBlocking ??= []).push(a.uid); else spare.blocking = a.uid; a.blockedBy!.push(spare.uid); }
  }
  for (const a of attackers(g)) if (a.attacking === defender && hasKw(a, 'menace') && a.blockedBy!.length === 1) { // menace: needs 2+ blockers
    const b = findCard(g, a.blockedBy![0]); if (b) delete b.blocking; a.blockedBy = [];
  }
  for (const a of attackers(g)) if (a.attacking === defender) {
    for (const u of a.blockedBy!) { const b = findCard(g, u)!; log(g, `${nm(b)} blocks ${nm(a)}.`); emit(g, 'blocks', { player: defender }, b, a); }
    if (a.blockedBy!.length) {
      emit(g, 'blocked', { player: g.active }, a);
      for (const u of a.blockedBy!) { const b = findCard(g, u)!; emit(g, 'blockedBy', { player: g.active }, a, b); }
    } else emit(g, 'unblocked', { player: defender }, a);
  }
  g.blockersDone.push(defender); maybeFinishBlocks(g); return true;
}
function maybeFinishBlocks(g: Game) { if (g.awaiting === 'block' && defenders(g).every(d => g.blockersDone.includes(d))) { g.awaiting = null; jewelCheck(g); givePriority(g); } }
/** Coveted Jewel: unblocked attackers at its controller → the attacker draws three and gains control of it. */
function jewelCheck(g: Game) { for (const q of g.players) if (q.id !== g.active) for (const j of q.battlefield) if (def(j).jewel && attackers(g).some(a => a.attacking === q.id && !a.blockedBy?.length)) g.pending.push({ controller: q.id, sourceId: j.id, sourceUid: j.uid, trig: { on: 'x', label: 'the attacking player draws three cards and gains control of it', effects: [{ op: 'script', kind: 'jewel' } as Effect] }, event: { player: g.active } }); }
interface Dmg { src: Card; toCard?: Card; toPlayer?: number; amt: number; pw?: boolean }
/** Unblocked/trample damage goes to the attacked planeswalker (if it's still there) or the defending player. */
function hitDef(g: Game, a: Card, amt: number): Dmg {
  if (a.atkPw !== undefined) { const w = findCard(g, a.atkPw); return w && w.owner === a.attacking && isType(w, 'Planeswalker') ? { src: a, toCard: w, amt, pw: true } : { src: a, amt: 0 }; }
  return { src: a, toPlayer: a.attacking, amt };
}
/** Phase 3a: may this blocked attacker assign its combat damage as though it weren't blocked (a "you may" choice)? */
export function p3aMayUnblocked(g: Game, a: Card): boolean {
  if (def(a).asThoughUnblocked) return true;
  for (const src of liveSources(g)) for (const st of def(src).statics ?? []) {
    if (st.k !== 'p3aUnblocked') continue;
    if (st.cond && !condOk(g, ctl(src), st.cond, src)) continue;
    const scope = st.p3aScope;
    if (scope === 'attached') { if (src.attachedTo === a.uid) return true; continue; }
    if (ctl(src) !== ctl(a) || !isType(a, 'Creature')) continue;
    if (scope === 'nonHuman' && subtypes(def(a)).includes('Human') && !hasKw(a, 'changeling')) continue;
    if (scope === 'noAbilities' && p3aHasAbilities(a)) continue;
    return true;
  }
  return false;
}
function p3aHasAbilities(a: Card): boolean {
  const d = def(a);
  return !!((d.abilities ?? []).length || (d.triggers ?? []).length || (d.statics ?? []).length || (d.keywords ?? []).filter(k => !k.startsWith('_')).length || (d.mana ?? []).length);
}
type DmgChoicePend = { first: boolean; hadFirst: boolean; queue: number[]; yes: number[] };
const dmgChoicePend = new WeakMap<Game, DmgChoicePend>();
function askDmgChoice(g: Game) {
  const P = dmgChoicePend.get(g)!; const c = findCard(g, P.queue[0]);
  g.decision = { key: `p3aDmg:${P.queue[0]}`, pid: c ? ctl(c) : g.active, kind: 'may', src: c?.id, text: `${c ? nm(c) : 'This creature'} is blocked: assign its combat damage as though it weren't blocked?` };
}
/** Answer a Phase 3a combat-damage assignment choice. */
export function answerDmgChoice(g: Game, yes: boolean) {
  const P = dmgChoicePend.get(g); if (!P) return;
  const uid = P.queue.shift()!; if (yes) P.yes.push(uid);
  if (P.queue.length) { askDmgChoice(g); return; }
  dmgChoicePend.delete(g);
  dealCombat(g, P.first, P.hadFirst, new Set(P.yes));
  checkState(g); if (!g.res && !g.decision && !g.choice && g.priority !== null) void 0;
}
function dealCombat(g: Game, first: boolean, hadFirst = false, chosen?: Set<number>) {
  if (!chosen) {
    // Phase 3a: human controllers choose, for each blocked creature that may, whether to assign damage as though it weren't blocked.
    const strikes0 = (c: Card) => first ? strikesFirst(c) : (!hadFirst || !hasKw(c, 'first strike') || hasKw(c, 'double strike'));
    const queue = attackers(g).filter(a => a.blockedBy?.length && strikes0(a) && power(g, a) > 0 && p3aMayUnblocked(g, a) && g.players[ctl(a)]?.human).map(a => a.uid);
    if (queue.length) { dmgChoicePend.set(g, { first, hadFirst, queue, yes: [] }); askDmgChoice(g); return; }
    chosen = new Set();
  }
  for (const p of g.players) for (const c of p.battlefield) delete c.hitVs;
  const strikes = (c: Card) => first ? strikesFirst(c) : (!hadFirst || !hasKw(c, 'first strike') || hasKw(c, 'double strike'));
  const ev: Dmg[] = [];
  for (const a of attackers(g)) {
    if (!strikes(a)) continue; const pw = power(g, a); if (pw <= 0) continue;
    if (!a.blockedBy?.length || def(a).asThoughUnblocked || (chosen.has(a.uid)) || (!g.players[ctl(a)]?.human && p3aMayUnblocked(g, a))) { ev.push(hitDef(g, a, pw)); continue; }
    const bl = a.blockedBy.map(u => findCard(g, u)).filter((x): x is Card => !!x && (x.blocking === a.uid || (x.alsoBlocking ?? []).includes(a.uid))); let rem = pw;
    bl.forEach((b, i) => {
      const lethal = hasKw(a, 'deathtouch') ? 1 : Math.max(0, toughness(g, b) - b.damage);
      const amt = i === bl.length - 1 && !hasKw(a, 'trample') ? rem : Math.min(rem, lethal);
      if (amt > 0) ev.push({ src: a, toCard: b, amt }); rem -= amt;
    });
    if (rem > 0 && hasKw(a, 'trample')) ev.push(hitDef(g, a, rem));
  }
  for (const p of g.players) for (const b of p.battlefield) {
    if (b.blocking === undefined || !strikes(b)) continue;
    const ats = [b.blocking, ...(b.alsoBlocking ?? [])].map(u => findCard(g, u)).filter((x): x is Card => !!x);
    let remB = power(g, b);
    ats.forEach((a, i) => {
      const lethal = hasKw(b, 'deathtouch') ? 1 : Math.max(0, toughness(g, a) - a.damage);
      const amt = i === ats.length - 1 ? remB : Math.min(remB, lethal);
      if (amt > 0) ev.push({ src: b, toCard: a, amt }); remB -= amt;
    });
  }
  const hits: { src: Card; player: number; amt: number }[] = []; const dealt = new Map<Card, number>();
  (g as Game & { b4gHits?: unknown[] }).b4gHits = [];
  for (const e of ev) {
    if (e.toCard) { const n = dealDamage(g, e.src.id, e.src, { card: e.toCard }, e.amt, true); dealt.set(e.src, (dealt.get(e.src) ?? 0) + (n || 0)); if (n && e.pw) log(g, `${nm(e.src)} deals ${n} combat damage to ${nm(e.toCard)}.`); if (n) emit(g, 'combatDamageCreature', { player: ctl(e.src), amount: n }, e.src, e.toCard);
      if (n && e.pw && e.toCard) emit(g, 'combatDamagePw', { player: ctl(e.src), amount: n }, e.src, e.toCard); }
    else if (e.toPlayer !== undefined) {
      const n = dealDamage(g, e.src.id, e.src, { player: e.toPlayer }, e.amt, true); dealt.set(e.src, (dealt.get(e.src) ?? 0) + (n || 0));
      if (n) { log(g, `${nm(e.src)} deals ${e.amt} combat damage to ${g.players[e.toPlayer].name}.`); hits.push({ src: e.src, player: e.toPlayer, amt: e.amt }); }
      if (n) ((g as Game & { b4gHits?: unknown[] }).b4gHits ??= []).push({ src: e.src.uid, ctl: ctl(e.src), player: e.toPlayer, amt: n, trample: hasKw(e.src, 'trample') });
    }
  }
  for (const h of hits) {
    emit(g, 'combatDamagePlayer', { player: h.player, amount: h.amt }, h.src);
    for (const enc of h.src.encoded ?? []) {
      const still = g.players.some(q => q.exile.some(x => x.uid === enc.uid));
      if (!still) continue;
      g.pending.push({ controller: enc.owner, sourceId: enc.id, sourceUid: enc.uid, trig: { on: 'x', label: `Cipher — you may cast a copy of ${CARDS[enc.id]?.name ?? 'the encoded card'} without paying its mana cost.`, effects: [{ op: 'script', kind: 'cipherCast', text: enc.id, n: enc.uid }] }, event: { player: h.player } });
    }
    if (h.src.grilkaT === g.turn && h.amt > 0) {
      const pid = ctl(h.src);
      for (let i = 0; i < h.amt; i++) { const t = createToken(g, pid, { name: 'Treasure', colors: [], types: ['Artifact'], sub: ['Treasure'], preset: 'Treasure' }, { tapped: true }); }
      log(g, `${nm(h.src)} creates ${h.amt} tapped Treasure token${h.amt === 1 ? '' : 's'}.`);
    }
  }
  for (const h of hits) if (g.monarch === h.player && ctl(h.src) !== h.player) monarchTrig(g, ctl(h.src), 'becomes the monarch (combat damage to the monarch)', [{ op: 'monarch', pl: 'you' }]);
  // 'Whenever one or more creatures you control deal combat damage to a player': once per damaged player
  for (const k of new Set(hits.map(h => `${ctl(h.src)}:${h.player}`))) emit(g, 'combatBatch', { player: +k.split(':')[0], b4gTo: +k.split(':')[1] } as GameEvent);
  for (const [src, n] of dealt) if (n > 0) emit(g, 'combatDamage', { player: ctl(src), amount: n }, src);
  checkState(g);
}

/** Proliferate (CR 701.27): choose any number of permanents and/or players that have a counter, then give each another
 * counter of each kind already there. The choice is stored in the resolution's answers so it survives WAIT. */
export function proliferateChoose(g: Game, ctx: ResCtx, me: number, key: string): void {
  const perms = g.players.flatMap(p => p.battlefield).filter(c => Object.values(c.counters ?? {}).some(v => v > 0));
  const pls = g.players.filter(p => !p.lost && ((p.poison ?? 0) > 0 || (p.experience ?? 0) > 0 || (p.energy ?? 0) > 0)).map(p => p.id);
  if (!perms.length && !pls.length) { log(g, `${g.players[me].name} proliferates (nothing has a counter).`); return; }
  const chosen = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: perms, players: pls, min: 0, max: perms.length + pls.length, zone: 'battlefield', text: `Proliferate: choose any number of permanents and/or players with counters.` });
  for (const u of chosen ?? []) {
    if (u < 0) {
      const pid = -u - 1; const p = g.players[pid]; if (!p) continue;
      for (const k of ['poison', 'experience', 'energy'] as const) if ((p[k] ?? 0) > 0) {
        addPlayerCounters(g, pid, k, 1, me);
      }
      continue;
    }
    const c = perms.find(x => x.uid === u); if (!c || !findCard(g, c.uid)) continue;
    for (const [k, v] of Object.entries({ ...(c.counters ?? {}) })) if (v > 0) addCounters(g, c, k, 1, me);
  }
  log(g, `${g.players[me].name} proliferates.`);
}

export {
  askAtkTax, atkTaxPend, chosenProt, dealCombat, declareAttackers0, maybeFinishBlocks,
};
