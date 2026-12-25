import { CARDS, COLORS, LAND_BASIC, LAND_COLOR, aiType, amtStatic, applyReplacements, bannerCounters, chosenProt, cmc, cmdKey, condOk, ctl, ctr, def, draw, emit, findCard, flipFace, frontFace, hasKw, hasPStatic, isCommander, isType, isTypeOrSub, layer, leftKey, liveSources, locate, log, matches, nextTs, nm, offBfEff, onBf, oppIds, opponents, planTokenEventFull, power, setChosen, setDayNight, shuffle, subtypes, syncDaybound, toughness, typeOptions } from '../engine';
import type { CardDef, Color, Cost, Effect, TokenSpec } from '../engine';
import type { Card, Decision, Game, Player, ResCtx } from '../engine';
import { recordMove, recordDiscard } from './zone-events';
import { provIs } from './mana-prov';

// ---------------- zones ----------------
function leave(g: Game, c: Card) {
  const o = g.players[c.owner];
  c.lkiDef = def(c);
  if (isType(c, 'Creature')) c.lki = { p: power(g, c), t: toughness(g, c) };
  c.leftAtk = c.attacking; c.leftCtl = c.owner; delete c.escaped;
  o.battlefield = o.battlefield.filter(x => x !== c);
  c.lastCtrs = c.counters ? { ...c.counters } : undefined;
  Object.assign(c, { tapped: false, damage: 0, pp: 0, pt: 0, deathtouched: false, sick: false, kw: undefined, pkw: undefined, monstrous: undefined, counters: undefined, regen: 0, sp: 0, st: 0, skw: undefined });
  delete c.attacking; delete c.blocking; delete c.blockedBy; delete c.alsoBlocking; delete c.attachedTo; delete c.encP; delete c.p3dBoastT; if (c.p3dBestowed) { delete c.p3dBestowed; delete c.asEnch; } delete c.p3dBestowCast; delete c.p3dNecroFlash; delete c.p3dNecro; delete c.solved; delete c.goad; delete c.sneakPaid; delete c.webSlung; delete c.evoked; delete c.earthbent; delete c.teamwork; delete c.classLvl; delete c.saddled; delete c.usedLoyalty; delete c.atkPw; delete c.anim; delete c.nx; delete c.floodIsle; delete c.freeze; delete c.loseSrc; delete c.encoded; delete c.protoCast; delete c.skipUntap; delete c.exileIfDiesT; delete c.tributePaid; delete c.tributePending;
  if (c.pair !== undefined) { const o = findCard(g, c.pair); if (o && o.pair === c.uid) delete o.pair; delete c.pair; }
  for (const q of g.players) for (const x of q.battlefield) if (x.loseSrc === c.uid) delete x.loseSrc;
  if (g.ces) g.ces = g.ces.filter(x => x.uid !== c.uid); if (g.watch) g.watch = g.watch.filter(w => w.uid !== c.uid || w.ev === 'dies'); delete c.wasCast; offBfEff(c);
  if (c.realOwner !== undefined) { c.owner = c.realOwner; delete c.realOwner; }
}
/** Move a permanent to another player's battlefield (control change; no zone change triggers). */
function applyControlAura(g: Game, aura: Card) {
  if (!(def(aura).statics ?? []).some(s => s.k === 'controlAttached')) return;
  const host = aura.attachedTo !== undefined ? findCard(g, aura.attachedTo) : undefined;
  if (!host || ctl(host) === ctl(aura)) return;
  const back = host.owner;
  changeControl(g, host, ctl(aura));
  (g.steals ??= []).push({ uid: host.uid, back, src: aura.uid });
}
export function changeControl(g: Game, c: Card, to: number) {
  const from = g.players[c.owner]; if (c.owner === to || !from.battlefield.includes(c)) return;
  from.battlefield = from.battlefield.filter(x => x !== c); delete c.attacking; delete c.blocking; delete c.blockedBy; delete c.atkPw;
  if (c.realOwner === undefined) c.realOwner = c.owner; c.owner = to; if (c.realOwner === to) delete c.realOwner; c.sick = true;
  g.players[to].battlefield.push(c); log(g, `${g.players[to].name} gains control of ${nm(c)}.`);
  if (c.pair !== undefined) { const o = findCard(g, c.pair); if (o && o.pair === c.uid) { delete o.pair; log(g, `${nm(c)} and ${nm(o)} are no longer paired.`); } delete c.pair; }
  layer(g);
}
/** Move a card from wherever it is to another zone. Tokens cease to exist off the battlefield. Commanders go to graveyards/exile like other cards (CR 903.9a, see commanderSBA). */
let _cpN = 0;
/** c becomes a copy of t (copiable values = t's printed/copied card). Reverts when it leaves the battlefield (or at cleanup with eot). */
export function becomeCopy(g: Game, c: Card, t: Card, o: { name?: string; nonlegendary?: boolean; eot?: boolean; addTypes?: string[]; addSub?: string[]; kw?: string[]; abil?: CardDef['abilities']; pt?: { p: number; t: number } } = {}) {
  const base = CARDS[t.id]; if (!base) return;
  const types = [...new Set([...(base.types ?? []), ...(o.addTypes ?? [])])];
  const sub = [...new Set([...(base.sub ?? []), ...(o.addSub ?? [])])];
  const d: CardDef = { ...base, id: `${t.id}#cp${++_cpN}`, name: o.name ?? base.name, legendary: o.nonlegendary ? false : base.legendary, types, sub, typeLine: `${(o.nonlegendary ? '' : (base.legendary ? 'Legendary ' : ''))}${types.join(' ')}${sub.length ? ' — ' + sub.join(' ') : ''}` };
  if (o.kw?.length) d.keywords = [...new Set([...(base.keywords ?? []), ...o.kw])];
  if (o.abil?.length) d.abilities = [...(d.abilities ?? []), ...o.abil];
  if (o.pt) { d.power = o.pt.p; d.toughness = o.pt.t; }
  CARDS[d.id] = d; c.origId ??= c.id; c.id = d.id; if (o.eot) c.copyEot = g.turn; layer(g); log(g, `${o.name ?? nm({ id: c.id })} becomes a copy of ${base.name}${o.eot ? ' until end of turn' : ''}.`);
}
function queueRecover(g: Game, pid: number, died: Card) {
  const p = g.players[pid];
  for (const c of [...p.graveyard]) {
    if (!def(c).recover) continue;
    g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `Recover — you may pay ${prettyCost(def(c).recover!)} to return ${nm(c)} to your hand.`, effects: [{ op: 'script', kind: 'recover' }] }, event: { player: pid }, evCard: died });
  }
}
function prettyCost(c: Cost) { const parts = []; if (c.generic) parts.push(`{${c.generic}}`); for (const k of ['W','U','B','R','G','C'] as const) for (let i = 0; i < (c[k] ?? 0); i++) parts.push(`{${k}}`); return parts.join('') || '{0}'; }
export function moveCard(g: Game, c: Card, dest: 'hand' | 'graveyard' | 'exile' | 'top' | 'bottom' | 'battlefield', o: { tapped?: boolean; ctl?: number; quiet?: boolean; why?: string; transformed?: boolean; skipRepl?: boolean } = {}) {
  delete c.fbT;
  const zbCtl = ctl(c);
  const l = locate(g, c.uid); if (l) (c as Card & { fromZone?: string }).fromZone = l.zone; const wasBf = l?.zone === 'battlefield'; const leftGy = l?.zone === 'graveyard' ? l.p.id : undefined;
  if (dest === 'graveyard' && !o.skipRepl) {
    const asDie = wasBf && wouldDie(c);
    const rd = applyToGyRepl(g, c, l?.zone, asDie);
    if (rd === 'exile') dest = 'exile';
    else if (rd === 'library') {
      const own = g.players[c.owner];
      if (wasBf) leave(g, c); else if (l) (l.p[l.zone] as Card[]).splice(l.p[l.zone].indexOf(c), 1);
      frontFace(c);
      own.library.push(c); shuffle(g, own.library);
      if (wasBf) emit(g, 'ltb', { player: c.owner, from: 'battlefield' }, c);
      recordMove(g, { card: c, from: l?.zone ?? 'none', to: 'library', ctlBefore: zbCtl });
      return;
    }
  }
  if (wasBf && c.whipExile) { delete c.whipExile; if (dest !== 'exile') { dest = 'exile'; log(g, `${nm(c)} is exiled instead (Whip of Erebos).`); } }
  if (wasBf) delete c.powerUpUsed;
  if (wasBf) { delete c.p2dModes; delete c.p2dModesTurn; } // Phase 2d: a permanent that leaves the battlefield forgets its chosen modes
  if (wasBf && c.unearthed) { delete c.unearthed; if (dest !== 'exile') { dest = 'exile'; log(g, `${nm(c)} is exiled instead (unearth).`); } }
  if (wasBf && !isType(c, 'Land')) g.leftNL = g.turn; if (wasBf) g.players[ctl(c)].leftTurn = g.turn;
  const eb = wasBf && !!c.earthbent;
  if (wasBf) leave(g, c); else if (l) (l.p[l.zone] as Card[]).splice(l.p[l.zone].indexOf(c), 1);
  if (l?.zone === 'exile' && dest !== 'exile') delete c.p4bAirbend;
  frontFace(c); delete c.onAdv; delete c.foretold; delete c.plotted; delete c.discarded; if (c.origId) { c.id = c.origId; delete c.origId; delete c.copyEot; }
  if (eb && (dest === 'graveyard' || dest === 'exile') && !c.token) g.pending.push({ controller: c.owner, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `return ${nm(c)} to the battlefield tapped (earthbend)`, effects: [{ op: 'earthReturn', n: c.uid }] }, event: { player: c.owner } });
  const owner = g.players[c.owner];
  if (wasBf && c.linkRet !== undefined) { g.pending.push({ controller: c.owner, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'put the exiled card into your hand', effects: [{ op: 'linkHand', n: c.linkRet }] }, event: { player: c.owner } }); delete c.linkRet; }
  if (dest === 'battlefield') { if (o.transformed) flipFace(c); enter(g, c, o.ctl ?? c.owner, { tapped: o.tapped }); recordMove(g, { card: c, from: l?.zone ?? 'none', to: 'battlefield', ctlBefore: zbCtl, ctlAfter: o.ctl ?? c.owner }); return; }
  if (c.token) { if (wasBf) { (c as Card & { leftTo?: string }).leftTo = dest; emit(g, 'ltb', { player: c.owner, from: 'battlefield' }, c); recordMove(g, { card: c, from: l?.zone ?? 'none', to: dest, ctlBefore: zbCtl }); } return; }
  // CR 903.9a: a commander that goes to a graveyard or exile is put there; its owner may move it to the command zone
  // when state-based actions are next checked (see commanderSBA).
  if (wasBf) (c as Card & { leftTo?: string }).leftTo = dest;
  if (dest === 'top') owner.library.push(c); else if (dest === 'bottom') owner.library.unshift(c);
  else { if (wasBf) { c.fromBfT = g.turn; c.leftK = leftKey(g); } if (dest === 'exile') valgavothExile(g, c, owner); else owner[dest].push(c); }
  if (wasBf) emit(g, 'ltb', { player: c.owner, from: 'battlefield' }, c);
  if (dest === 'graveyard') emit(g, 'enterGy', { player: c.owner, from: wasBf ? 'battlefield' : (l?.zone ?? 'other') }, c);
  if (dest === 'graveyard' && wasBf && isType(c, 'Creature')) queueRecover(g, c.owner, c);
  if (leftGy !== undefined) emit(g, 'leaveGy', { player: leftGy, from: 'graveyard' }, c);
  recordMove(g, { card: c, from: l?.zone ?? 'none', to: c.token && wasBf ? 'gone' : dest === 'top' || dest === 'bottom' ? 'library' : dest, ctlBefore: zbCtl });
  if (wasBf && g.oRing?.some(r => r.src === c.uid)) {
    const back = g.oRing.filter(r => r.src === c.uid); g.oRing = g.oRing.filter(r => r.src !== c.uid);
    for (const r of back) { const l = locate(g, r.uid); if (l?.zone === 'exile' && !l.c.token) { log(g, `${nm(l.c)} returns from exile.`); moveCard(g, l.c, 'battlefield', { ctl: l.c.owner }); } }
  }
  if (wasBf && (g.steals ?? []).some(st => (st as { src?: number }).src === c.uid)) {
    const back = (g.steals ?? []).filter(st => (st as { src?: number }).src === c.uid);
    g.steals = (g.steals ?? []).filter(st => (st as { src?: number }).src !== c.uid);
    for (const st of back) { const t = findCard(g, st.uid); if (t && ctl(t) !== st.back) { changeControl(g, t, st.back); log(g, `${nm(t)} is no longer stolen.`); } }
  }
}
function manifestCard(g: Game, c: Card, pid: number) {
  const id = c.id;
  const d: CardDef = { id: `${id}#manifest`, name: 'Manifested creature', types: ['Creature'], cost: { generic: 0 }, colors: [], power: 2, toughness: 2, text: '', typeLine: 'Creature', token: false };
  CARDS[d.id] = d;
  c.origId ??= c.id;
  c.id = d.id;
  c.manifest = true;
  enter(g, c, pid, {});
  c.faceDown = true;
  c.manifest = true;
  layer(g);
  log(g, `${g.players[pid].name} manifests ${nm(c)}.`);
}

export function enter(g: Game, c: Card, pid: number, o: { tapped?: boolean; attachTo?: number } = {}) {
  { const d0 = CARDS[c.id] ?? def(c); const p0 = g.players[pid];
    if (d0.enterDiscardLand && !c.token && !c.enterPaid) {
      const lands = p0.hand.filter(x => x !== c && isType(x, 'Land'));
      if (p0.human && g.started) {
        g.holdEnter = { c, pid, kind: 'diamond' };
        g.decision = { key: `diamond:${c.uid}`, pid, kind: 'may', text: `Discard a land card so ${d0.name} enters the battlefield? If you don't, it goes to the graveyard.`, src: c.id } as Decision;
        return;
      }
      if (!lands.length) { log(g, `${d0.name} is put into ${p0.name}'s graveyard (no land discarded).`); toGraveyardOrCommand(g, c); return; }
      const land = [...lands].sort((a, b) => cmc(def(a)) - cmc(def(b)))[0];
      discardCard(g, land);
      log(g, `${p0.name} discards ${nm(land)} so ${d0.name} can enter.`);
      c.enterPaid = true;
    }
  }
  // Mockingbird put onto the battlefield without being cast: mana spent to cast it is 0, so it may copy a creature with mana value 0 or less.
  { const d0 = CARDS[c.origId ?? c.id] ?? def(c); const p0 = g.players[pid];
    if (!c.wasCast && !c.mockDone && d0.name === 'Mockingbird' && !o.attachTo) {
      const cands = g.players.flatMap(q => q.battlefield).filter(x => isType(x, 'Creature') && !x.faceDown && cmc(def(x)) <= 0);
      if (cands.length) {
        if (p0.human && g.started && !g.res) {
          g.holdEnter = { c, pid, kind: 'mock' };
          g.decision = { key: `mocknc:${c.uid}`, pid, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: 'Mockingbird: you may have it enter as a copy of a creature with mana value 0 or less (it wasn\'t cast, so no mana was spent).' };
          return;
        }
        if (!p0.human) { const t = [...cands].sort((a, b) => (def(b).power ?? 0) + (def(b).toughness ?? 0) - (def(a).power ?? 0) - (def(a).toughness ?? 0))[0]; if ((def(t).power ?? 0) + (def(t).toughness ?? 0) > 2) becomeCopy(g, c, t, { addSub: ['Bird'], kw: ['flying'] }); }
      }
      c.mockDone = true;
    }
    delete c.mockDone;
  }
  // Frostcliff Siege put onto the battlefield without being cast: choose Jeskai or Temur as it enters.
  { const d0 = CARDS[c.id] ?? def(c); const p0 = g.players[pid];
    if (d0.name === 'Frostcliff Siege' && !c.siegeMode) {
      if (p0.human && g.started) {
        g.holdEnter = { c, pid, kind: 'frost' as never };
        g.decision = { key: `frostnc:${c.uid}`, pid, kind: 'color', options: ['Jeskai', 'Temur'], text: 'Frostcliff Siege: choose Jeskai or Temur.' } as Decision;
        return;
      }
      c.siegeMode = p0.battlefield.some(x => isType(x, 'Creature')) ? 'temur' : 'jeskai';
    }
  }
  const morph = !!c.morphCast; delete c.morphCast; const impendN = c.impendCast ? (CARDS[c.id]?.impending?.n ?? 0) : 0; delete c.impendCast;
  delete c.eff; delete c.faceDown; delete c.impend; c.ts = nextTs(g);
  // CR 702.145b: if it's night, a daybound DFC enters transformed.
  if (g.dayNight === 'night' && (CARDS[c.id]?.keywords?.includes('daybound') || def(c).keywords?.includes('daybound')) && CARDS[c.id]?.back && !c.face) flipFace(c);
  const d = CARDS[c.id] ?? def(c); const p = g.players[pid];
  const enterTapped = !!c.enterTapped; delete c.enterTapped;
  Object.assign(c, { tapped: !!o.tapped || !!d.etbTapped || enterTapped, damage: 0, pp: 0, pt: 0, sick: true, counters: undefined, kw: undefined }); if (c.susHaste) { c.kw = ['haste']; delete c.susHaste; } if (morph) c.faceDown = true; if (impendN) { c.impend = true; c.counters = { time: impendN }; } if (c.tapped) c.preTapT = g.turn; delete c.suspended; delete c.exBy; if (pid !== c.owner && c.realOwner === undefined && !c.token) c.realOwner = c.owner; c.owner = pid; if (c.realOwner === pid) delete c.realOwner; c.enteredTurn = g.turn; if (c.b4gFenrirC) { delete c.b4gFenrirC; if (d.types.includes('Creature')) { (c.counters ??= {})['+1/+1'] = ((c.counters ?? {})['+1/+1'] ?? 0) + 1; log(g, `${nm(c)} enters with an additional +1/+1 counter (Summon: Fenrir).`); } } if (d.types.includes('Creature') && !impendN) { p.etbN = (p.etbT === g.turn ? (p.etbN ?? 0) : 0) + 1; p.etbT = g.turn; }
  if (o.attachTo !== undefined) { c.attachedTo = o.attachTo; applyControlAura(g, c); }
  c.prepared = !!(d.etbPrepared && CARDS[c.id]?.prepDef) || undefined;
  if (d.loyalty) { c.counters = { loyalty: Math.max(1, d.loyalty - (c.compleat ?? 0)) }; delete c.compleat; }
  if (d.etbCounters && (!d.etbCountersIf || condOk(g, pid, d.etbCountersIf, c))) { const n = typeof d.etbCounters.n === 'string' && d.etbCounters.n === 'X' ? c.x ?? 0 : amtStatic(g, d.etbCounters.n, c); if (n > 0) putEnterCounters(g, c, d.etbCounters.kind, n, pid); }
  if (d.bloodthirst && opponents(g, pid).some(o => (o.dmgThisTurn ?? 0) > 0 || o.lostLife > 0)) { putEnterCounters(g, c, '+1/+1', d.bloodthirst, pid); log(g, `${nm(c)} enters with ${d.bloodthirst} +1/+1 counter${d.bloodthirst > 1 ? 's' : ''} (bloodthirst).`); }
  if (c.dashed) { c.kw = [...(c.kw ?? []), 'haste']; c.sick = false; (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn, controller: pid, sourceId: c.id, sourceUid: c.uid, label: `return ${nm(c)} to its owner's hand (dash)`, effects: [{ op: 'ret', who: `uid:${c.uid}`, dest: 'hand' }] }); }
  if (c.blitzed) {
    c.kw = [...(c.kw ?? []), 'haste']; c.sick = false;
    (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn, controller: pid, sourceId: c.id, sourceUid: c.uid, label: `sacrifice ${nm(c)} (blitz)`, effects: [{ op: 'script', kind: 'blitzSac', n: c.uid }] });
  }
  if (d.tribute) {
    const opp = opponents(g, pid)[0];
    if (opp) {
      const unpaidHarmful = (CARDS[c.id]?.triggers ?? []).some(tr => tr.ifc?.k === 'tributeUnpaid' && (tr.effects ?? []).some(e => ['damage', 'lose', 'destroy', 'sac', 'sacThis', 'mill', 'discard', 'wipe'].includes(e.op)));
      if (opp.human && g.started) c.tributePending = true;
      else if (unpaidHarmful) { addCounters(g, c, '+1/+1', d.tribute, opp.id); c.tributePaid = true; log(g, `${opp.name} pays tribute: ${nm(c)} gets ${d.tribute} +1/+1 counters.`); }
      else log(g, `${opp.name} doesn't pay tribute on ${nm(c)}.`);
    }
  }
  if (!isType(c, 'Land')) { p.nlEtbN = (p.nlEtbT === g.turn ? (p.nlEtbN ?? 0) : 0) + 1; p.nlEtbT = g.turn; }
  { let extra = 0;
    for (const s of p.battlefield) if (s !== c) for (const st of def(s).statics ?? []) {
      if (st.k !== 'etbTypalCtr') continue;
      if (st.f && !matches(g, c, st.f, pid, s.uid)) continue;
      extra += st.n ?? 0;
      if (st.kws?.[0]) extra += p.battlefield.filter(x => x !== c && isTypeOrSub(def(x), st.kws![0])).length;
    }
    for (const s2 of p.battlefield) if (s2 !== c && def(s2).arwenTough && isType(c, 'Creature')) extra += Math.max(0, toughness(g, s2));
    if (extra > 0) putEnterCounters(g, c, '+1/+1', extra, pid);
  }
  if ((d.sunburst || c.gainedSunburst) && (c.spentCols ?? 0) > 0) {
    const kind = d.types.includes('Creature') ? '+1/+1' : 'charge';
    (c.counters ??= {})[kind] = (c.counters[kind] ?? 0) + (c.spentCols ?? 0);
  }
  if (c.escaped && d.escapeCtr) { const n = amtStatic(g, d.escapeCtr.n, c); if (n > 0) (c.counters ??= {})[d.escapeCtr.kind] = (c.counters[d.escapeCtr.kind] ?? 0) + n; }
  if (d.etbTappedUnless && !condOk(g, pid, d.etbTappedUnless, c)) c.tapped = true;
  for (const q of g.players) if (q.id !== pid) for (const s of q.battlefield) if ((def(s).statics ?? []).some(st => st.k === 'etbTappedOpp' && (st.spellF ? matches(g, c, st.spellF, q.id, s.uid) : isType(c, 'Creature')) && (!st.cond || condOk(g, q.id, st.cond, s)))) { c.tapped = true; break; }
  if (isType(c, 'Land') && p.battlefield.some(s => s !== c && (def(s).statics ?? []).some(st => st.k === 'landsUntapped'))) c.tapped = false;
  for (const q of p.battlefield) for (const st of def(q).statics ?? []) if (st.k === 'etbExtra' && matches(g, c, st.f, pid, q.uid)) { const k = st.kws?.[0] ?? '+1/+1'; const n = st.p2cFrom ? (c.spentProv ?? []).filter(pv => provIs(pv, st.p2cFrom!)).length : st.p !== undefined ? amtStatic(g, st.p, q) : (st.n ?? 1); if (n > 0) (c.counters ??= {})[k] = (c.counters[k] ?? 0) + n; }
  if (d.livingWeapon && !c.token) { const germ = createToken(g, pid, { name: 'Germ', p: 0, t: 0, colors: ['B'], types: ['Creature'], sub: ['Germ'] }); c.attachedTo = germ.uid; log(g, `${nm(c)} living weapon: a 0/0 Germ enters and is equipped.`); }
  for (const q of g.players) if (!q.lost && !q.blessing && q.battlefield.length >= 10 && q.battlefield.some(x => def(x).ascend)) { q.blessing = true; log(g, `${q.name} gets the city's blessing.`); }
  if ((d as CardDef & { b4gChooseNum?: boolean }).b4gChooseNum) { const opts = Array.from({ length: 10 }, (_, i) => String(i + 1)); c.chosenType = '3'; if (p.human && g.started && !g.decision) g.decision = { key: `ctype:${c.uid}`, pid, kind: 'ctype', options: opts, text: `${d.name}: choose a number between 1 and 10.`, src: c.id } as Decision; }
  if (d.chooseType) { const opts = typeOptions(g, pid); setChosen(g, c, aiType(g, pid, opts.length ? opts : ['Human'])); if (p.human && g.started && !g.decision) g.decision = { key: `ctype:${c.uid}`, pid, kind: 'ctype', options: opts.length ? opts : ['Human'], text: `${d.name}: choose a creature type.`, src: c.id } as Decision; }
  if (d.chooseType && (d.statics ?? []).some(st => st.k === 'bannerKinship') && !(p.human && g.started && g.decision?.key === `ctype:${c.uid}`)) bannerCounters(g, c);
  const clt = d as CardDef & { chooseLandType?: boolean };
  if (clt.chooseLandType && !c.chosenType) {
    const opts = [...LAND_BASIC];
    const ai = opts.slice().sort((a, b) => p.identity.indexOf(LAND_COLOR[b]) - p.identity.indexOf(LAND_COLOR[a]))[0];
    c.chosenType = p.identity.length ? ai : 'Forest';
    if (p.human && g.started && !g.decision) g.decision = { key: `ltype:${c.uid}`, pid, kind: 'ctype', options: opts, text: `${d.name}: choose a basic land type.`, src: c.id } as Decision;
  }
  if (clt.chooseLandType && g.decision?.key === `ltype:${c.uid}`) { (c as Card & { shockAfter?: boolean }).shockAfter = true; }
  if (d.chooseColor && !c.chosenColor) { if (!p.human || !g.started) c.chosenColor = 'R'; else if (!g.decision) g.decision = { key: `ccol:${c.uid}`, pid, kind: 'color', options: [...COLORS], text: `${d.name}: choose a color.`, src: c.id } as Decision; }
  if (d.colorMana && !c.chosenColor) { const opts = COLORS.filter(k => k !== d.colorMana); if (!p.human || !g.started) c.chosenColor = opts[0]; else if (!g.decision) g.decision = { key: `ccol:${c.uid}`, pid, kind: 'color', options: opts, text: `${d.name}: choose a color other than ${d.colorMana}.`, src: c.id } as Decision; }
  if (d.shock && !c.tapped) {
    if (clt.chooseLandType && !p.human && !(p.life > 12 && g.active === pid)) c.tapped = true;
    else if (p.human && g.started) { c.tapped = true; g.decision = { key: `shock:${c.uid}`, pid, kind: 'may', text: `Pay ${d.shock} life so ${d.name} enters untapped?`, src: c.id } as Decision; }
    else if (!p.human && p.life > 12 && g.active === pid) loseLife(g, pid, d.shock); else c.tapped = true;
  }
  p.battlefield.push(c); c.tapSeen = !!c.tapped; c.untapSeen = !!c.tapped; c.etbWasTapped = !!c.tapped;
  // CR 702.145d/g and "if it's neither day nor night, it becomes day as ~ enters"
  if (!g.dayNight) {
    if (hasKw(c, 'daybound') || d.dayAsEnters) setDayNight(g, 'day');
    else if (hasKw(c, 'nightbound') && !g.players.some(q => q.battlefield.some(x => hasKw(x, 'daybound')))) setDayNight(g, 'night');
  } else syncDaybound(g); if (!c.token) log(g, `${morph ? 'A face-down creature' : nm(c)} enters the battlefield under ${p.name}'s control${c.tapped ? ' tapped' : ''}${impendN ? ` with ${impendN} time counters` : ''}${c.chosenType && d.chooseType && !(p.human && g.decision?.key === `ctype:${c.uid}`) ? ` (chosen type: ${c.chosenType})` : ''}.`);
  if (c.sneakAtk) { const sa = c.sneakAtk; delete c.sneakAtk; c.sneakPaid = true; if (isType(c, 'Creature') && g.step !== 'end' && g.step !== 'cleanup' && g.step !== 'main2' && (sa.atkPw === undefined || findCard(g, sa.atkPw)) && !g.players[sa.attacking]?.lost) { c.tapped = true; c.attacking = sa.attacking; if (sa.atkPw !== undefined) c.atkPw = sa.atkPw; c.blockedBy = []; log(g, `${nm(c)} enters tapped and attacking.`); } else c.tapped = true; }
  layer(g);
  if (d.unleash && isType(c, 'Creature') && !morph) {
    const auto = !p.human || !g.started;
    if (auto) addCounters(g, c, '+1/+1', 1);
    else if (!g.decision) g.decision = { key: `unleash:${c.uid}`, pid, kind: 'may', text: `${d.name}: unleash — enter with a +1/+1 counter?`, src: c.id } as Decision;
  }
  if ((d.riot || hasKw(c, 'riot')) && isType(c, 'Creature') && !morph) {
    const auto = !p.human || !g.started;
    if (auto) { if (g.active === pid) c.kw = [...(c.kw ?? []), 'haste']; else addCounters(g, c, '+1/+1', 1); }
    else if (!g.decision) g.decision = { key: `riot:${c.uid}`, pid, kind: 'may', text: `${d.name}: riot — enter with haste? (No: a +1/+1 counter)`, src: c.id } as Decision;
  }
  if (d.room && c.doorCast !== undefined) { c.unlocked = [...new Set([...(c.unlocked ?? []), c.doorCast])]; emit(g, 'unlock', { player: pid, amount: c.doorCast }, c); }
  const yuna = (p as Player & { yunaSummon?: number }).yunaSummon; if (yuna === g.turn && isType(c, 'Creature') && c.castFrom) { addCounters(g, c, '+1/+1', 2); delete (p as Player & { yunaSummon?: number }).yunaSummon; }
  if (c.tributePending) {
    const opp = opponents(g, pid)[0];
    if (opp && !g.decision) g.decision = { key: `tribute:${c.uid}`, pid: opp.id, kind: 'may', text: `Pay tribute — ${d.name} enters with ${d.tribute} +1/+1 counters? If you don't, its unpaid trigger happens.`, src: c.id } as Decision;
  } else emit(g, 'etb', { player: pid }, c);
  const nornStop = opponents(g, pid).some(o => o.battlefield.some(x => def(x).noOppEtbTrig));
  if (d.hideaway && !nornStop) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `Hideaway ${d.hideaway}`, effects: [{ op: 'script', kind: 'hideaway' } as Effect] }, event: { player: pid } });
  if (c.squadN && !nornStop) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'Squad', effects: [{ op: 'script', kind: 'squad' } as Effect] }, event: { player: pid }, evCard: c });
  if (d.saga) addCounters(g, c, 'lore', 1);
  if (c.evoked) { delete c.evoked; if (!nornStop) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'evoke: sacrifice it', effects: [{ op: 'sacThis' }] }, event: { player: pid } }); }
  if (c.token) { p.tokN = (p.tokT === g.turn ? (p.tokN ?? 0) : 0) + 1; p.tokT = g.turn; emit(g, 'tokenCreated', { player: pid }, c); }
}

/** Apply CR 614 replacements to a would-go-to-graveyard event. */
/** A card that was just removed from another zone (not via moveCard) is put into its owner's graveyard, or wherever a replacement sends it. */
/** Mill N cards, after mill-count replacements (The Water Crystal: opponents mill that many plus four). */
export function millCount(g: Game, pid: number, k: number): number {
  if (k <= 0 || !g.started) return k;
  const ev = applyReplacements(g, { ev: 'mill', n: k, player: pid });
  return Math.max(0, ev.n);
}
/** Exile a card instead of putting it into a graveyard. Cards exiled with Valgavoth go to Valgavoth's controller's exile so they can be played from there. */
function valgavothExile(g: Game, c: Card, o: Player) {
  const v = c.exBy !== undefined ? findCard(g, c.exBy) : undefined;
  if (v && def(v).valgavothPlay && !c.token) g.players[ctl(v)].exile.push(c); else o.exile.push(c);
}
export function putInGy(g: Game, c: Card, from: string, stackCtl?: number): void {
  const dest = applyToGyRepl(g, c, from, false, stackCtl);
  const o = g.players[c.owner];
  if (dest === 'exile') { valgavothExile(g, c, o); log(g, `${nm(c)} is exiled instead of being put into the graveyard.`); }
  else if (dest === 'library') { o.library.push(c); shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library instead of being put into the graveyard.`); }
  else { o.graveyard.push(c); emit(g, 'enterGy', { player: c.owner, from }, c); }
  recordMove(g, { card: c, from, to: dest });
}
/** Who controlled a card just before it would go to a graveyard (Valgavoth). On the battlefield the controller is the
 * player whose battlefield holds it (owner, which control changes rewrite); on the stack it is the spell's controller. */
function gyController(g: Game, c: Card, from: string | undefined, stackCtl?: number): number {
  if (from === 'battlefield') { const p = g.players.find(q => q.battlefield.includes(c)); return p ? p.id : c.owner; }
  if (from === 'stack') { if (stackCtl !== undefined) return stackCtl; const it = g.stack.find(x => x.card === c); if (it) return it.controller; if (g.res?.item.card === c) return g.res.item.controller; }
  return c.realOwner ?? c.owner;
}
function applyToGyRepl(g: Game, c: Card, from: string | undefined, asDie: boolean, stackCtl?: number): 'graveyard' | 'exile' | 'library' {
  const ev = applyReplacements(g, { ev: asDie ? 'die' : 'toGy', n: 1, card: c, player: c.realOwner ?? c.owner, from, ctlBefore: gyController(g, c, from, stackCtl) });
  if (ev.dest === 'exile' && ev.ctrKind === 'void') { (c.counters ??= {}).void = (c.counters.void ?? 0) + 1; }
  return ev.dest ?? 'graveyard';
}
function wouldDie(c: Card): boolean {
  return isType(c, 'Creature') || isType(c, 'Planeswalker') || isType(c, 'Battle');
}
/** An already-unzoned card is put into the graveyard, or wherever a replacement sends it. */
function putUnzonedInGy(g: Game, c: Card, from: string | undefined): void {
  const dest = applyToGyRepl(g, c, from, false);
  const o = g.players[c.owner];
  if (dest === 'exile') { valgavothExile(g, c, o); log(g, `${nm(c)} is exiled instead of being put into the graveyard.`); }
  else if (dest === 'library') { o.library.push(c); shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library.`); }
  else { o.graveyard.push(c); emit(g, 'enterGy', { player: c.owner, from: from ?? 'other' }, c); }
  recordMove(g, { card: c, from: from ?? 'other', to: dest });
}
function toGraveyardOrCommand(g: Game, c: Card, stackCtl?: number) { frontFace(c); const dest = applyToGyRepl(g, c, 'stack', false, stackCtl); const o = g.players[c.owner]; // CR 903.9a: commanders go to the graveyard/exile here; the owner may move them to the command zone at the next SBA check.
  if (dest === 'exile') { valgavothExile(g, c, o); log(g, `${nm(c)} is exiled instead.`); }
  else if (dest === 'library') { o.library.push(c); shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library.`); }
  else o.graveyard.push(c); }
export function exileCard(g: Game, c: Card) { moveCard(g, c, 'exile', { quiet: true }); log(g, `${nm(c)} is exiled.`); }
function isModified(g: Game, c: Card) { return Object.values(c.counters ?? {}).some(v => v > 0) || g.players.some(q => q.battlefield.some(x => x.attachedTo === c.uid && (subtypes(def(x)).includes('Equipment') || (subtypes(def(x)).includes('Aura') && ctl(x) === ctl(c))))); }
function noteDeath(g: Game, c: Card) {
  g.died++; const p = g.players[ctl(c)]; p.diedN = (p.diedT === g.turn ? (p.diedN ?? 0) : 0) + 1; p.diedT = g.turn;
  if (isModified(g, c)) p.modDied = g.turn;
  g.gyPerm = (g.gyPermT === g.turn ? (g.gyPerm ?? 0) : 0) + 1; g.gyPermT = g.turn;
}
export function destroy(g: Game, c: Card, why: string = 'dies', o2: { noRegen?: boolean } = {}): boolean {
  const o = g.players[c.owner]; if (!o.battlefield.includes(c)) return false;
  if (why !== 'sacrifice') {
    if (hasKw(c, 'indestructible')) { log(g, `${nm(c)} is indestructible.`); return false; }
    if (c.regen && !o2.noRegen) { c.regen--; c.tapped = true; c.damage = 0; c.deathtouched = false; delete c.attacking; delete c.blocking; log(g, `${nm(c)} regenerates.`); return false; }
  }
  if (isType(c, 'Creature')) {
    const umbra = g.players.flatMap(q => q.battlefield).find(a => a.attachedTo === c.uid && hasKw(a, 'umbra armor'));
    if (umbra) { c.damage = 0; c.deathtouched = false; log(g, `${nm(umbra)} umbra armor: damage is removed from ${nm(c)} and ${nm(umbra)} is destroyed.`); destroy(g, umbra); return false; }
  }
  if (c.exileIfDiesT === g.turn) { log(g, `${nm(c)} is exiled instead of dying this turn.`); exileCard(g, c); return false; }
  if (ctr(c, 'finality') > 0) { log(g, `${nm(c)} has a finality counter: exiled instead.`); exileCard(g, c); return false; }
  if (isType(c, 'Creature') && !c.token) {
    const kal = opponents(g, ctl(c)).flatMap(q => q.battlefield.filter(s => def(s).kalitas))[0];
    if (kal) {
      const pid = ctl(kal);
      log(g, `${nm(kal)} exiles ${nm(c)} instead, and creates a Zombie token.`);
      exileCard(g, c);
      createToken(g, pid, { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'] });
      return false;
    }
  }
  {
    const rd = applyToGyRepl(g, c, 'battlefield', wouldDie(c));
    if (rd === 'exile') { exileCard(g, c); return false; }
    if (rd === 'library') {
      const own = g.players[c.owner];
      leave(g, c); frontFace(c); own.library.push(c); shuffle(g, own.library);
      log(g, `${nm(c)} is shuffled into ${own.name}'s library instead of dying.`);
      return false;
    }
  }
  const wasCreature = isType(c, 'Creature');
  if (wasCreature) noteDeath(g, c);
  if (wasCreature && !c.token && hasKw(c, 'persist') && ctr(c, '-1/-1') === 0) c.willPersist = true;
  if (c.unearthed) { moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true }); if (why === 'sacrifice') emit(g, 'sacrificed', { player: c.owner }, c); return true; }
  moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true });
  if (why !== 'sacrifice') log(g, `${nm(c)} ${wasCreature ? 'dies' : 'is put into the graveyard'}.`);
  emit(g, 'dies', { player: c.owner }, c);
  if (why === 'sacrifice') emit(g, 'sacrificed', { player: c.owner }, c);
  return true;
}
export function sacrifice(g: Game, c: Card) {
  const locked = (c.noSacT !== undefined && c.noSacT >= g.turn) || (g.step === 'end' && g.active === c.owner && !!c.token && isTypeOrSub(def(c), 'Warrior') && g.players[c.owner].battlefield.some(s => def(s).statics?.some(st => st.k === 'noSacWarriors')));
  if (locked || (def(c).statics ?? []).some(st => st.k === 'noSacSelf')) { log(g, `${nm(c)} can't be sacrificed.`); return; }
  if (!c.token) g.players[ctl(c)].sacNontokenT = g.turn;
  destroy(g, c, 'sacrifice');
}
export function discardCard(g: Game, c: Card) { const p = g.players[c.owner]; p.hand = p.hand.filter(x => x !== c); c.discarded = g.turn; p.discN = p.discT === g.turn ? (p.discN ?? 0) + 1 : 1; p.discT = g.turn; log(g, `${p.name} discards ${nm(c)}.`); emit(g, 'discard', { player: c.owner }, c);
  recordDiscard(g, c, c.owner);
  if (def(c).madness && g.started) {
    p.exile.push(c);
    g.pending.push({ controller: c.owner, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `Madness — you may cast ${nm(c)} for its madness cost.`, effects: [{ op: 'script', kind: 'madnessCast' }] }, event: { player: c.owner }, evCard: c });
    return;
  }
  putInGy(g, c, 'hand'); }
const lifeLocked = (g: Game, pid: number) => !!g.players[pid].teferi || g.players[pid].lifeLockT === g.turn;
/** Bloodletter of Aclazotz: opponent life loss during your turn is doubled. */
function bloodletterMul(g: Game, pid: number): number { let m = 1; if (pid === g.active) return m; for (const s of g.players[g.active]?.battlefield ?? []) if ((def(s).statics ?? []).some(st => st.k === 'bloodletter')) m *= 2; return m; }
export function gainLife(g: Game, pid: number, n: number) { if (n <= 0) return; if (lifeLocked(g, pid)) { log(g, `${g.players[pid].name}'s life total can't change.`); return; } if (hasPStatic(g, g.players.map(q => q.id), 'noLifeGainAll') || hasPStatic(g, oppIds(g, pid), 'noLifeGain')) { log(g, `${g.players[pid].name} can't gain life.`); return; } if (hasPStatic(g, [pid], 'lifePlus1')) n += liveSources(g).filter(s => ctl(s) === pid && (def(s).statics ?? []).some(st => st.k === 'lifePlus1')).length;
  { const ev = applyReplacements(g, { ev: 'gainLife', player: pid, n }); if (ev.cancelled || ev.n <= 0) return; if (ev.became === 'draw') { draw(g, pid, ev.n); return; } n = ev.n; }
  const p = g.players[pid]; p.life += n; p.gained += n; emit(g, 'gainLife', { player: pid, amount: n }); }
export function loseLife(g: Game, pid: number, n: number) { if (n <= 0) return; if (lifeLocked(g, pid)) { log(g, `${g.players[pid].name}'s life total can't change.`); return; } n *= bloodletterMul(g, pid); const p = g.players[pid]; p.life -= n; p.lostLife += n;
  { const A = g.players[g.active]; if (pid !== g.active && A.speed && A.speed < 4 && A.speedTurn !== g.turn) { A.speed++; A.speedTurn = g.turn; log(g, `${A.name}'s speed increases to ${A.speed}${A.speed === 4 ? ' (max speed)' : ''}.`); } } emit(g, 'loseLife', { player: pid, amount: n }); }
const toxicN = (c: Card): number => { const ks = [...(CARDS[c.face ?? c.id]?.keywords ?? []), ...(c.kw ?? []), ...(c.skw ?? []), ...(c.pkw ?? [])]; const m = ks.map(k => /^toxic (\d+)$/.exec(k)).find(Boolean); return m ? +m[1] : 0; };
/** A Serra's Emissary controlled by pid gives that player and their creatures protection from `src`'s card types. */
function protTypeHit(g: Game, pid: number, src: CardDef | undefined, creature: boolean): boolean {
  if (!src) return false;
  return g.players[pid].battlefield.some(s => !!s.protType && (src.types.includes(s.protType) || isTypeOrSub(src, s.protType)) && (creature || true));
}
/** Typal / quality protection from a source's types or subtypes (not colors / creatures / multicolored). */
function typalProtFrom(c: Card, src: CardDef | undefined): string | null {
  if (!src) return null;
  const ks = [...(def(c).keywords ?? []), ...(c.kw ?? []), ...(c.skw ?? []), ...(c.pkw ?? [])];
  for (const k of ks) {
    const m = /^protection from (.+)$/.exec(k); if (!m) continue;
    const w = m[1];
    if (['white', 'blue', 'black', 'red', 'green', 'creatures', 'multicolored', 'everything', 'chosen'].includes(w)) continue;
    const names = [w, w.replace(/s$/, '')].map(x => x.charAt(0).toUpperCase() + x.slice(1));
    if (names.some(n => isTypeOrSub(src, n) || src.types.some(ty => ty.toLowerCase() === w || (ty.toLowerCase() + 's') === w) || subtypes(src).some(ty => ty.toLowerCase() === w || (ty.toLowerCase() + 's') === w))) return k;
  }
  return null;
}
/** Counters a permanent enters with: put by its controller, subject to counter replacements. */
function putEnterCounters(g: Game, c: Card, kind: string, n: number, pid: number) {
  const ev = applyReplacements(g, { ev: 'counters', card: c, n, ctrKind: kind, player: pid, by: pid, entering: true });
  if (ev.cancelled || ev.n <= 0) return;
  (c.counters ??= {})[kind] = ((c.counters ?? {})[kind] ?? 0) + ev.n;
}
/** Put counters on a player (experience, poison): subject to counter replacements; emits counterPutPl. */
export function addPlayerCounters(g: Game, pid: number, kind: 'experience' | 'poison' | 'energy', n: number, by?: number) {
  if (n <= 0) return;
  const b = by ?? (g.res ? g.res.item.controller : pid);
  const ev = applyReplacements(g, { ev: 'counters', n, ctrKind: kind, player: pid, by: b, playerCtr: true });
  if (ev.cancelled || ev.n <= 0) return;
  const p = g.players[pid]; p[kind] = (p[kind] ?? 0) + ev.n;
  log(g, `${p.name} gets ${ev.n} ${kind} counter${ev.n === 1 ? '' : 's'} (${p[kind]}).`);
  emit(g, 'counterPutPl', { player: pid, kind, amount: ev.n, by: b });
}
export function addCounters(g: Game, c: Card, kind: string, n: number, by?: number) {
  if (!n) return;
  if (n > 0 && kind === '-1/-1' && isType(c, 'Creature') && hasPStatic(g, [ctl(c)], 'noMinus')) { log(g, `${nm(c)} can't have -1/-1 counters put on it.`); return; }
  if (n > 0) {
    const ev = applyReplacements(g, { ev: 'counters', card: c, n, ctrKind: kind, player: ctl(c), by: by ?? (g.res ? g.res.item.controller : ctl(c)) });
    // An 'enters with' counter is put by the permanent's controller (CR 122.6a).
    if (ev.cancelled || ev.n <= 0) return;
    n = ev.n;
  }
  const cs = (c.counters ??= {}); const old = cs[kind] ?? 0; cs[kind] = Math.max(0, old + n);
  if (n > 0) { c.gotCtrT = g.turn; const who = g.res ? g.res.item.controller : ctl(c); g.players[who].ctrPutT = g.turn; }
  if (n > 0 && findCard(g, c.uid)) emit(g, 'counterPut', { player: ctl(c), kind, amount: n, by: by ?? (g.res ? g.res.item.controller : ctl(c)) }, c);
  if (n > 0 && kind === 'lore' && def(c).saga && findCard(g, c.uid)) for (let k = old + 1; k <= old + n; k++) emit(g, 'chapter', { player: ctl(c), amount: k }, c);
  const winN = def(c).winAtCharge;
  if (winN && kind === 'charge' && (cs[kind] ?? 0) >= winN) {
    if (!c.winAtSeen) { c.winAtSeen = true; if (findCard(g, c.uid)) g.pending.push({ controller: ctl(c), sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'You win the game', effects: [{ op: 'winGame' }] }, event: { player: ctl(c) } }); }
  } else if (winN && kind === 'charge' && (cs[kind] ?? 0) < winN) c.winAtSeen = false;
}
const COLOR_WORD: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
function sourceHasWither(g: Game, srcCard: Card | undefined): boolean {
  if (srcCard && hasKw(srcCard, 'wither')) return true;
  return liveSources(g).some(s => (def(s).statics ?? []).some(st => st.k === 'asThoughWither'));
}
/** Deal damage from a source to a creature/planeswalker or a player (handles protection, deathtouch, lifelink, planeswalker loyalty, commander damage). */
/** Last controller a source had when it dealt damage (Deflecting Palm: "that source's controller" uses last known information). */
const dmgSrc = new WeakMap<Card, { ctl: number; turn: number }>();
/** Controller of a damage source: the spell's controller on the stack, its controller on the battlefield, otherwise its owner
 * (or last controller, for a source that left the battlefield). */
function dmgSrcCtl(g: Game, c: Card): number {
  const it = g.stack.find(x => x.card === c); if (it) return it.controller;
  if (g.res?.item.card === c) return g.res.item.controller;
  const bf = g.players.find(q => q.battlefield.includes(c)); if (bf) return bf.id;
  return c.leftCtl ?? c.realOwner ?? c.owner;
}
/** Controller of a damage source card, falling back to what it was when it last dealt damage this turn. */
export function dmgSrcCtlOf(g: Game, c: Card): number | undefined {
  const onStack = g.stack.some(x => x.card === c) || g.res?.item.card === c;
  const onBf = g.players.some(q => q.battlefield.includes(c));
  if (onStack || onBf) return dmgSrcCtl(g, c);
  const m = dmgSrc.get(c); if (m && m.turn === g.turn) return m.ctl;
  return dmgSrcCtl(g, c);
}
/** Controller of a damage source known only by card id (a source that ceased to exist, e.g. a token). */
export function dmgSrcIdCtl(g: Game, srcId: string): number | undefined {
  for (const p of g.players) for (const z of ['battlefield', 'graveyard', 'exile', 'hand', 'command'] as const) for (const c of p[z]) if (c.id === srcId) { const k = dmgSrcCtlOf(g, c); if (k !== undefined) return k; }
  for (const it of g.stack) if (it.card?.id === srcId) return it.controller;
  const m = dmgId.get(g)?.get(srcId); return m && m.turn === g.turn ? m.ctl : undefined;
}
const dmgId = new WeakMap<Game, Map<string, { ctl: number; turn: number }>>();
export function dealDamage(g: Game, srcId: string, srcCard: Card | undefined, to: { card?: Card; player?: number }, n: number, combat = false) {
  { const sc = srcCard && srcCard.uid !== undefined ? srcCard : undefined; const k = sc ? dmgSrcCtl(g, sc) : g.res?.item.controller;
    if (sc) dmgSrc.set(sc, { ctl: k!, turn: g.turn });
    if (k !== undefined) { const m = dmgId.get(g) ?? new Map(); m.set(srcId, { ctl: k, turn: g.turn }); dmgId.set(g, m); } }
  if (combat && srcCard && srcCard.mazeT === g.turn) { log(g, `Combat damage that would be dealt by ${nm(srcCard)} is prevented (Maze of Ith).`); return 0; }
  if (combat && to.card && to.card.mazeT === g.turn) { log(g, `Combat damage that would be dealt to ${nm(to.card)} is prevented (Maze of Ith).`); return 0; }
  if (n <= 0) return 0; const sd = CARDS[srcId] ?? { name: srcId, colors: [] as Color[], types: [] as string[] }; const srcCtl = srcCard ? ctl(srcCard) : undefined;
  const noPrev = hasPStatic(g, g.players.map(q => q.id), 'noPrevent');
  if (g.redirect?.turn === g.turn) { const r = findCard(g, g.redirect.uid); const tc = to.card ? ctl(to.card) : to.player; if (r && tc === g.redirect.pid && to.card !== r) { log(g, `The damage is dealt to ${nm(r)} instead.`); to = { card: r }; } }
  {
    const n0 = n;
    const ev = applyReplacements(g, { ev: 'damage', n, combat, src: srcCard, srcId, to, card: to.card, player: to.player });
    if (ev.reflect && ev.reflect.length) { const dealt = ev.cancelled ? 0 : Math.max(0, ev.n); for (const rf of ev.reflect) if (rf.n > 0) dealDamage(g, rf.srcId, rf.src && locate(g, rf.src.uid) ? rf.src : undefined, { player: rf.toPlayer }, rf.n); void dealt; }
    if (ev.preventedTo && ev.n0 !== undefined && n0 - (ev.cancelled ? 0 : ev.n) > 0 && ev.preventedTo.card) { const pc = findCard(g, ev.preventedTo.card.uid); if (pc) addCounters(g, pc, '+1/+1', n0 - (ev.cancelled ? 0 : ev.n)); }
    if (ev.cancelled || ev.n <= 0) return 0;
    n = ev.n; if (ev.to) to = ev.to;
    if (noPrev && ev.n < n) { /* preventions already in 616 are prevention effects; noPrevent should have blocked them via instApplies. */ }
  }
  { // damage replacement / prevention statics (Thor, Panther Habit, Heart-Shaped Herb)
    const tgtCtl = to.card ? ctl(to.card) : to.player;
    for (const s0 of liveSources(g)) for (const st of def(s0).statics ?? []) {
      if (st.k === 'dmgPlus1' && srcCard && srcCard !== s0 && srcCtl === ctl(s0) && tgtCtl !== undefined && tgtCtl !== ctl(s0) && findCard(g, s0.uid)) n += 1;
    }
    for (const s0 of liveSources(g)) for (const st of def(s0).statics ?? []) {
      if (!noPrev && st.k === 'preventOppToYou' && to.player !== undefined && to.player === ctl(s0) && srcCtl !== undefined && srcCtl !== ctl(s0) && findCard(g, s0.uid)) { n = Math.max(0, n - (st.n ?? 1)); if (!n) { log(g, `${nm(s0)} prevents the damage.`); return 0; } }
      if (!noPrev && st.k === 'preventToAttachedCtr' && to.card && s0.attachedTo === to.card.uid && findCard(g, s0.uid)) { log(g, `${nm(s0)} prevents ${n} damage to ${nm(to.card)} and puts ${n} +1/+1 counter${n > 1 ? 's' : ''} on it.`); addCounters(g, to.card, '+1/+1', n); return 0; }
      if (st.k === 'dmgPlusCtr' && srcCard && srcCtl === ctl(s0) && tgtCtl !== undefined && tgtCtl !== ctl(s0) && findCard(g, s0.uid)) n += ctr(s0, st.ctrKind ?? 'fire');
    }
    if (!noPrev && to.card && to.card.attacking !== undefined && hasPStatic(g, [ctl(to.card)], 'preventAttackers')) { log(g, `Damage to attacking ${nm(to.card)} is prevented.`); return 0; }
    if (!noPrev && g.preventions) {
      for (const pr of g.preventions) {
        if (pr.turn !== g.turn) continue;
        const fromCr = !!srcCard && isType(srcCard, 'Creature');
        const toYou = to.player !== undefined && to.player === pr.pid;
        const toPerm = !!(to.card && pr.uid !== undefined && to.card.uid === pr.uid);
        const toAny = pr.any && (to.card !== undefined || to.player !== undefined);
        if (pr.kind === 'nextN') {
          const hit = toPerm || toYou || toAny || (pr.uid === undefined && pr.pid !== undefined && (to.player === pr.pid || (to.card && ctl(to.card) === pr.pid && !to.player)));
          if (!hit || !(pr.n)) continue;
          const use = Math.min(n, pr.n);
          n -= use; pr.n -= use;
          log(g, `The next ${use} damage is prevented.`);
          if (!n) return 0;
          continue;
        }
        if (pr.kind === 'redirectNext') {
          const hit = (pr.uid !== undefined && to.card?.uid === pr.uid) || (pr.uid === undefined && to.player !== undefined && to.player === pr.pid);
          if (!hit || !pr.n) continue;
          const dest = pr.toUid !== undefined ? findCard(g, pr.toUid) : undefined;
          const use = Math.min(n, pr.n);
          n -= use; pr.n -= use;
          if (dest && use) {
            log(g, `The next ${use} damage is dealt to ${nm(dest)} instead.`);
            dealDamage(g, srcId, srcCard, { card: dest }, use, combat);
          }
          if (!n) return 0;
          continue;
        }
        const hit = (pr.kind === 'combat' && combat) || pr.kind === 'all' || (pr.kind === 'fromCreatures' && fromCr)
          || (pr.kind === 'toYou' && toYou) || (pr.kind === 'combatYou' && combat && toYou)
          || (pr.kind === 'toPerm' && toPerm) || (pr.kind === 'toPermCombat' && combat && toPerm);
        if (hit) { log(g, `Damage is prevented.`); return 0; }
      }
    }
    if (!noPrev && to.player !== undefined && srcCard) {
      const list = g.players[to.player].preventColor ?? [];
      const ix = list.findIndex(x => x.turn === g.turn && def(srcCard).colors.includes(x.color as Color));
      if (ix >= 0) { list.splice(ix, 1); log(g, `Circle of Protection prevents the damage to ${g.players[to.player].name}.`); return 0; }
    }
    if (!noPrev && to.player !== undefined && (g.players[to.player].teferi || g.players[to.player].protAll || g.players[to.player].dmgShield)) { log(g, `Damage to ${g.players[to.player].name} is prevented.`); return 0; }
    if (!noPrev && combat && to.player !== undefined && g.players[to.player].inkPrev === g.turn) { g.players[to.player].inkN = (g.players[to.player].inkN ?? 0) + n; log(g, `Inkshield prevents ${n} combat damage to ${g.players[to.player].name}.`); for (let i = 0; i < n; i++) createToken(g, to.player, { name: 'Inkling', p: 2, t: 1, colors: ['W', 'B'], types: ['Creature'], sub: ['Inkling'], kws: ['flying'] }); return 0; }
  }
  if (to.card) {
    const c = to.card; if (!findCard(g, c.uid)) return 0;
    if (!noPrev && c.anim?.prevent) { log(g, `Damage to ${nm(c)} is prevented.`); return 0; }
    if (!noPrev && sd.colors.some(k => hasKw(c, `protection from ${COLOR_WORD[k]}`))) { log(g, `${nm(c)} has protection: damage prevented.`); return 0; }
    if (!noPrev && !sd.colors.length && hasKw(c, 'protection from colorless')) { log(g, `${nm(c)} has protection from colorless: damage prevented.`); return 0; }
    if (!noPrev && chosenProt(g, c) && sd.colors.includes(chosenProt(g, c)!)) { log(g, `${nm(c)} has protection from the chosen color: damage prevented.`); return 0; }
    if (!noPrev && hasKw(c, 'protection from creatures') && sd.types.includes('Creature')) { log(g, `${nm(c)} has protection from creatures: damage prevented.`); return 0; }
    if (!noPrev && hasKw(c, 'protection from multicolored') && sd.colors.length >= 2) { log(g, `${nm(c)} has protection from multicolored: damage prevented.`); return 0; }
    if (!noPrev && typalProtFrom(c, sd)) { log(g, `${nm(c)} has ${typalProtFrom(c, sd)}: damage prevented.`); return 0; }
    if (!noPrev && isType(c, 'Creature') && protTypeHit(g, ctl(c), sd, true)) { log(g, `${nm(c)} has protection from that card type: damage prevented.`); return 0; }
    if (isType(c, 'Planeswalker') && !isType(c, 'Creature')) addCounters(g, c, 'loyalty', -n);
    else if (isType(c, 'Creature') && (sourceHasWither(g, srcCard) || (srcCard && hasKw(srcCard, 'infect')))) { addCounters(g, c, '-1/-1', n, srcCtl); if (srcCard && hasKw(srcCard, 'deathtouch')) c.deathtouched = true; log(g, `${sd.name} deals ${n} damage to ${nm(c)} as -1/-1 counter${n > 1 ? 's' : ''} (${srcCard && hasKw(srcCard, 'infect') ? 'infect' : 'wither'}).`); }
    else { if (g.res && isType(c, 'Creature')) { const lethal = Math.max(0, toughness(g, c) - c.damage); g.res.excess = (g.res.excess ?? 0) + Math.max(0, n - lethal); } c.damage += n; if (srcCard && hasKw(srcCard, 'deathtouch')) c.deathtouched = true; }
    if (!combat && srcCard && def(srcCard).colors.includes('R')) { const q = g.players[ctl(srcCard)]; q.redNc = { turn: g.turn, n: (q.redNc?.turn === g.turn ? q.redNc.n : 0) + n }; }
  if (srcCard) (c.dmgBy ??= {})[srcCard.uid] = g.turn; { const first = c.dmgT !== g.turn; c.dmgT = g.turn; emit(g, 'dealtDamage', { player: ctl(c), amount: n, kind: first ? 'first' : undefined, ...(srcCard ? { p3cSrcCtl: ctl(srcCard), p3cSrc: srcCard.uid } : {}) }, c); }
    if (!combat) log(g, `${sd.name} deals ${n} damage to ${nm(c)}.`);
  } else if (to.player !== undefined) {
    const v = g.players[to.player]; if (v.lost) return 0;
    if (!noPrev && protTypeHit(g, to.player, sd, false)) { log(g, `Damage to ${v.name} is prevented (protection from that card type).`); return 0; }
    if (srcCard && hasKw(srcCard, 'infect')) {
      addPlayerCounters(g, v.id, 'poison', n, srcCtl); v.dmgThisTurn = (v.dmgThisTurn ?? 0) + n;
      log(g, `${sd.name} deals ${n} damage to ${v.name} as ${n} poison counter${n > 1 ? 's' : ''} (${v.poison}).`);
    } else {
    if (lifeLocked(g, v.id)) log(g, `${v.name}'s life total can't change.`); else { const ln = n * bloodletterMul(g, v.id); v.life -= ln; v.lostLife += ln; } v.dmgThisTurn = (v.dmgThisTurn ?? 0) + n;
    if (combat && srcCard) { srcCard.hitVs = to.player; const tx = toxicN(srcCard); const pois = (srcCard.kw ?? []).map(k => /^poisonous (\d+)$/.exec(k)).find(Boolean) ?? (def(srcCard).keywords ?? []).map(k => /^poisonous (\d+)$/.exec(k)).find(Boolean); const pn = pois ? +pois[1] : 0; if (tx) { addPlayerCounters(g, v.id, 'poison', tx, srcCtl); log(g, `${nm(srcCard)} gives ${v.name} ${tx} poison counter${tx > 1 ? 's' : ''} (${v.poison}).`); } if (pn) { addPlayerCounters(g, v.id, 'poison', pn, srcCtl); log(g, `${nm(srcCard)} poisonous ${pn}: ${v.name} gets ${pn} poison (${v.poison}).`); } }
    if (combat && srcCard && isCommander(g, srcCard)) { const k = cmdKey(g, srcCard); v.cmdDamage[k] = (v.cmdDamage[k] || 0) + n; }
    if (combat && srcCard && srcCtl !== undefined && (isCommander(g, srcCard) || isTypeOrSub(def(srcCard), 'Assassin'))) g.players[srcCtl].freerunT = g.turn;
    }
    if (!combat) { log(g, `${sd.name} deals ${n} damage to ${v.name}.`); if (srcCard) emit(g, 'damagePlayer', { player: to.player, amount: n }, srcCard); }
    if (!combat && srcCard && def(srcCard).colors.includes('R')) { const q = g.players[ctl(srcCard)]; q.redNc = { turn: g.turn, n: (q.redNc?.turn === g.turn ? q.redNc.n : 0) + n }; }
    if (srcCard && srcCtl !== undefined && to.player !== srcCtl) { const mate = srcCard.pair !== undefined ? findCard(g, srcCard.pair) : undefined; const look = [srcCard, mate].find(x => x && def(x).statics?.some(st => st.k === 'soulDraw') && x.pair !== undefined); if (look && (look === srcCard || look.pair === srcCard.uid)) { draw(g, srcCtl, 1); log(g, `${nm(srcCard)} deals damage to an opponent: ${g.players[srcCtl].name} draws a card.`); } }
  }
  if (srcCard && srcCtl !== undefined && hasKw(srcCard, 'lifelink')) gainLife(g, srcCtl, n);
  if (srcCard && n > 0) emit(g, 'dealtDmgBy', { player: srcCtl, amount: n }, srcCard);
  return n;
}
const TOKEN_PRESETS: Record<string, Partial<CardDef>> = {
  Treasure: { types: ['Artifact'], sub: ['Treasure'], text: 'T, Sacrifice this artifact: Add one mana of any color.', mana: [{ add: ['ANY'], sac: true }] },
  Lander: { types: ['Artifact'], sub: ['Lander'], text: '{2}, {T}, Sacrifice this token: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.', abilities: [{ label: 'Search for a basic land', mana: { generic: 2 }, tap: true, sac: true, effects: [{ op: 'search', f: { types: ['Land'], basic: true }, dest: 'battlefield', tapped: true, n: 1 }] }] },
  Heartwood: { types: ['Artifact'], sub: ['Heartwood'], colors: ['R', 'G'], text: '{T}: Add {R} or {G}.', mana: [{ add: ['R|G'] }] },
  Gold: { types: ['Artifact'], sub: ['Gold'], text: 'Sacrifice this artifact: Add one mana of any color.', mana: [{ add: ['ANY'], sac: true }] },
  Food: { types: ['Artifact'], sub: ['Food'], text: '{2}, {T}, Sacrifice this artifact: You gain 3 life.', abilities: [{ label: 'Gain 3 life', mana: { generic: 2 }, tap: true, sac: true, effects: [{ op: 'gain', n: 3, pl: 'you' }] }] },
  Clue: { types: ['Artifact'], sub: ['Clue'], text: '{2}, Sacrifice this artifact: Draw a card.', abilities: [{ label: 'Draw a card', mana: { generic: 2 }, sac: true, effects: [{ op: 'draw', n: 1, pl: 'you' }] }] },
  Blood: { types: ['Artifact'], sub: ['Blood'], text: '{1}, {T}, Discard a card, Sacrifice this artifact: Draw a card.', abilities: [{ label: 'Rummage', mana: { generic: 1 }, tap: true, sac: true, discard: 1, effects: [{ op: 'draw', n: 1, pl: 'you' }] }] },
  Powerstone: { types: ['Artifact'], sub: ['Powerstone'], text: "{T}: Add {C}. This mana can't be spent to cast a nonartifact spell.", mana: [{ add: ['C'], only: 'artifact' }] },
  Vibranium: { types: ['Artifact'], sub: ['Vibranium'], keywords: ['indestructible'], text: "Indestructible\n{T}: Add {C}. This mana can't be spent to cast a nonartifact spell.", mana: [{ add: ['C'], only: 'artifact' }] },
  Map: { types: ['Artifact'], sub: ['Map'], text: '{1}, {T}, Sacrifice this artifact: Target creature you control explores.', abilities: [{ label: 'Explore', mana: { generic: 1 }, tap: true, sac: true, sorcery: true, tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }], effects: [{ op: 'explore', who: 't0' }] }] },
};
export function tokenDef(t: TokenSpec): CardDef {
  const id = (`tok-${t.preset ?? ''}${t.name}-${t.p ?? ''}-${t.t ?? ''}-${t.colors.join('')}-${(t.kws ?? []).join('.')}-${(t.sub ?? []).join('.')}-${t.types.join('.')}` + (t.ext ? '-' + t.ext.text.replace(/[^a-z0-9]+/gi, '').slice(0, 40) : '')).replace(/\s+/g, '_');
  if (!CARDS[id]) {
    const pre = t.preset ? TOKEN_PRESETS[t.preset] : {};
    const sub = t.sub ?? pre.sub ?? [];
    CARDS[id] = { id, name: t.name, types: t.types, sub, cost: { generic: t.mv ?? 0 }, colors: t.colors, power: t.p, toughness: t.t, keywords: t.kws?.length ? t.kws : undefined, legendary: t.legendary, text: pre.text ?? (t.kws ?? []).join(', '), typeLine: `Token ${t.legendary ? 'Legendary ' : ''}${t.types.join(' ')}${sub.length ? ' — ' + sub.join(' ') : ''}`, token: true, ...pre, identity: [] } as CardDef;
    CARDS[id].types = t.types; CARDS[id].sub = sub;
    if (t.ext) { const x = t.ext; const D = CARDS[id]; D.text = [(t.kws ?? []).join(', '), x.text].filter(Boolean).join('\n'); if (x.mana) D.mana = x.mana; if (x.abilities) D.abilities = x.abilities; if (x.triggers) D.triggers = x.triggers; if (x.statics) D.statics = x.statics; if (x.keywords?.length) D.keywords = [...(D.keywords ?? []), ...x.keywords]; }
  }
  return CARDS[id];
}
/** Popular Batch 4b: every token creation goes through one replacement point (CR 614). Tokens an instruction creates are
 * finished first, then token replacements (Mondrak, Chatterfang, Peregrin Took, …) add the extra tokens for that event. */
interface TokRec { pid: number; c: Card; spec: TokenSpec | string; after: Record<string, string> }
interface TokBatch { depth: number; recs: TokRec[]; instr: object | null; sched: boolean }
const tokB = new WeakMap<Game, TokBatch>();
const tokRaw = new WeakMap<Card, TokenSpec | string>();
let TOK_INSTR: object | null = null;
const tokState = (c: Card) => { const o: Record<string, string> = {}; for (const [k, v] of Object.entries(c)) if (k !== 'uid' && k !== 'id') o[k] = JSON.stringify(v) ?? 'undefined'; return o; };
export function createToken(g: Game, pid: number, spec: TokenSpec | string, o: { tapped?: boolean; attackingLike?: Card } = {}): Card {
  let b = tokB.get(g);
  if (!b) { b = { depth: 0, recs: [], instr: null, sched: false }; tokB.set(g, b); }
  const c = createTokenRaw(g, pid, spec, o);
  tokRaw.set(c, spec);
  if (b.depth > 0) return c;
  if (!b.recs.length && b.instr !== (g.res ?? TOK_INSTR)) b.instr = g.res ?? TOK_INSTR;
  b.recs.push({ pid, c, spec, after: tokState(c) });
  return c;
}
const TOK_CONTAINER = new Set(['may', 'if', 'repeat', 'forEach', 'unless', 'choose', 'seq']);
const tokStack = new WeakMap<Game, ResCtx[]>();
function tokEnter(g: Game, ctx: ResCtx, e: Effect) {
  const b = tokB.get(g); const st = tokStack.get(g) ?? []; tokStack.set(g, st);
  if (b && b.recs.length && st[st.length - 1] !== ctx) flushTokens(g);
  st.push(ctx);
  void e;
}
function tokLeave(g: Game, ctx: ResCtx) {
  const st = tokStack.get(g) ?? []; st.pop();
  const b = tokB.get(g); if (!b || !b.recs.length) return;
  if (st[st.length - 1] === ctx) return; // still inside the enclosing instruction
  if (g.decision && g.res === ctx) return; // paused mid-instruction
  flushTokens(g);
}
void TOK_CONTAINER;
/** Close any open token-creation event now (before state-based actions, triggers, or the next action). */
export function flushTokens(g: Game) {
  const b = tokB.get(g); if (!b || !b.recs.length || b.depth > 0) return;
  const recs = b.recs; b.recs = []; b.instr = null;
  const byPid = new Map<number, TokRec[]>();
  for (const r of recs) { if (!findCard(g, r.c.uid)) continue; (byPid.get(r.pid) ?? byPid.set(r.pid, []).get(r.pid)!).push(r); }
  for (const [pid, rs] of byPid) {
    const anyCreature = rs.some(r => isType(r.c, 'Creature'));
    const ev = planTokenEventFull(g, pid, rs.map(r => ({ spec: r.spec, creature: isType(r.c, 'Creature'), artifact: isType(r.c, 'Artifact') })));
    void anyCreature;
    b.depth++;
    try {
      for (const ex of ev.extra) {
        const src = ex.from !== undefined ? rs[ex.from] : undefined;
        const c = createTokenRaw(g, pid, src ? (tokRaw.get(src.c) ?? src.spec) : ex.spec!, src ? { tapped: src.c.tapped } : {});
        if (src) { // a doubled token is a copy of the original as the instruction left it
          const now = tokState(src.c);
          for (const [k, v] of Object.entries(now)) if (k !== 'uid' && k !== 'id' && src.after[k] !== v) (c as unknown as Record<string, unknown>)[k] = JSON.parse(v);
          if (src.c.attacking !== undefined && isType(c, 'Creature')) { c.attacking = src.c.attacking; c.atkT = src.c.atkT; c.blockedBy = []; }
        }
        log(g, `${g.players[pid].name} creates ${src ? 'a copy of ' : ''}${nm(c)} (token replacement).`);
      }
    } finally { b.depth--; }
  }
}
function createTokenRaw(g: Game, pid: number, spec: TokenSpec | string, o: { tapped?: boolean; attackingLike?: Card } = {}): Card {

  let id = typeof spec === 'string' ? spec : tokenDef(spec).id;
  if (CARDS[id]?.types.includes('Creature') && liveSources(g).some(s => ctl(s) === pid && def(s).statics?.some(st => st.k === 'angelTokens'))) id = tokenDef({ name: 'Angel', p: 4, t: 4, colors: ['W'], types: ['Creature'], sub: ['Angel'], kws: ['flying', 'vigilance'] }).id;
  const c: Card = { uid: g.nextUid++, id, owner: pid, tapped: false, sick: true, damage: 0, pp: 0, pt: 0, token: true };
  enter(g, c, pid, { tapped: o.tapped });
  if (o.attackingLike?.attacking !== undefined && isType(c, 'Creature')) { c.attacking = o.attackingLike.attacking; c.atkT = g.turn; c.blockedBy = []; c.tapped = true; c.preTapT = g.turn; }
  return c;
}
export {
  COLOR_WORD, applyControlAura, applyToGyRepl, bloodletterMul, leave, lifeLocked, manifestCard, noteDeath, protTypeHit, toGraveyardOrCommand, tokEnter, tokLeave, toxicN, typalProtFrom, valgavothExile,
};

