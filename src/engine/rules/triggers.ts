import { AI, CARDS, G_, attackers, autoTarget, capUntap, checkTargets, creatures, ctl, ctr, def, describeTarget, emitTargeted, findCard, flushTokens, gyCardTypes, hasKw, isCommander, isEmblem, isGoaded, isPermanentCard, isType, isTypeOrSub, liveSources, locate, log, lvOf, markOnceTrig, matches, modeRange, modesOk, nm, onBf, onceTrigUsed, opponents, payWardExtra, power, refCards, scanBecameTapped, slotOf, slotsFillable, subtypes, toughness, wardCost, wardExtras, wardLifeCost } from '../engine';
import type { CardDef, Cond, Filter, TSlot, TriggerDef } from '../engine';
import type { Card, Game, GameEvent, Pending, ResCtx, StackItem, TCtx, Target } from '../engine';
import { flushZoneBatches } from './zone-events';
import { poolAdd, provIs } from './mana-prov';

// ---------------- triggers ----------------
function trigMatches(g: Game, src: Card, t: TriggerDef, type: string, ev: GameEvent, subj?: Card, evCard?: Card): boolean {
  const me = ctl(src); G_.CT_SRC = src;
  if (t.on === 'x') {
    const evOk = t.ev === type || (t.ev === 'damagePlayer' && type === 'combatDamagePlayer') || (t.ev === 'combatDamagePlayerOrPw' && (type === 'combatDamagePlayer' || type === 'combatDamagePw')) || (t.ev === 'ltb' && type === 'dies');
    if (!evOk) return false;
    if (t.ev === 'ltb' && type === 'dies') return false; // ltb is emitted separately for every departure
    if (t.ev === 'attackPlayer' && t.p3dEnc !== 'attacked') return ev.player === me && attackers(g).some(a => a.attacking === ev.vs && matches(g, a, t.f, me, src.uid));
    switch (t.subj) {
      case 'self': if (!subj || subj.uid !== src.uid) return false; break;
      case 'attached': if (!subj || src.attachedTo !== subj.uid) return false; break;
      case 'other': if (!subj || subj.uid === src.uid || !matches(g, subj, t.f, me, src.uid)) return false; break;
      case 'any': if (!subj || !matches(g, subj, t.f, me, -1)) return false; break;
    }
    if (t.pl === 'you' && ev.player !== me) return false;
    if (t.pl === 'opp' && (ev.player === undefined || ev.player === me)) return false;
    if (t.evF) { const that = evCard ?? subj; if (!that || !matches(g, that, t.evF, me, src.uid)) return false; }
    if (t.kindF && ev.kind !== t.kindF) return false;
    if (t.zoneFrom && ev.from !== t.zoneFrom) return false;
    if ((t as TriggerDef & { b4eFromExile?: boolean }).b4eFromExile && (!subj || subj.castFrom !== 'exile')) return false;
    if (t.filter === 'noncreature' && (!subj || isType(subj, 'Creature'))) return false;
    if (t.filter === 'instantSorcery' && (!subj || isPermanentCard(def(subj)))) return false;
    if (t.filter === 'nonland' && (!subj || isType(subj, 'Land'))) return false;
    if (t.filter === 'commander' && (!subj || !g.players.some(p => p.commanderIds.includes(subj.id)))) return false;
    if (t.nth && (t.nth.k === 'draw' ? ev.amount !== t.nth.n : ev.nth?.[t.nth.k] !== t.nth.n)) return false;
    if (t.exceptFirstDraw && ev.firstDrawStep) return false;
    if (t.mvGE !== undefined && (ev.mv ?? 0) < t.mvGE) return false;
    if (t.once && onceTrigUsed(src, t, g.turn)) return false;
    if (t.ifc && !condOk(g, me, t.ifc, src, ev, subj)) return false;
    if (t.p3cUntapped && (!subj || subj.etbWasTapped)) return false; // Phase 3c: "enters untapped"
    if (t.p3dEnc) { // Phase 3d: Curses — events involving the enchanted player
      const ep = src.encP; if (ep === undefined) return false;
      switch (t.p3dEnc) {
        case 'attacked': if (ev.vs !== ep) return false; break;
        case 'attacksIt': if (!subj || subj.attacking !== ep) return false; break;
        case 'upkeep': if (ev.player !== ep) return false; break;
        case 'etbCtl': case 'etbLandCtl': if (!subj || ctl(subj) !== ep) return false; break;
        case 'combatDmgTo': if (ev.player !== ep) return false; break;
        case 'draw': if (ev.player !== ep) return false; break;
      }
    }
    return true;
  }
  switch (t.on) {
    case 'etb': case 'dies': case 'attacks': case 'combatDamagePlayer': return t.on === type && subj === src;
    case 'damageOpponent': return type === 'combatDamagePlayer' && subj === src && ev.player !== me;
    case 'yourCreatureDies': return type === 'dies' && !!subj && subj.owner === me && isType(subj, 'Creature');
    case 'creatureAttacksYou': return type === 'attacks' && ev.player === me;
    case 'upkeep': case 'endStep': return t.on === type && ev.player === me && legacyCond(g, me, t.cond);
    case 'youCast': return type === 'cast' && ev.player === me && (t.filter !== 'instantSorcery' || !isPermanentCard(def(subj!)));
    case 'anyCastNoncreature': return type === 'cast' && !isType(subj!, 'Creature');
    default: return false;
  }
}
function legacyCond(g: Game, pid: number, cond?: string) {
  const cs = creatures(g.players[pid]);
  if (cond === 'totalPower8') return cs.reduce((s, c) => s + power(g, c), 0) >= 8;
  if (cond === 'power5') return cs.some(c => power(g, c) >= 5);
  return true;
}
export const ctlCommander = (g: Game, pid: number) => g.players.some(q => q.battlefield.some(c => isCommander(g, c) && ctl(c) === pid));
const PARTY = new Set(['Cleric', 'Rogue', 'Warrior', 'Wizard']);
function partyCount(g: Game, pid: number): number {
  const kinds = new Set<string>();
  for (const c of g.players[pid].battlefield) {
    if (!isType(c, 'Creature')) continue;
    for (const s of def(c).sub ?? []) if (PARTY.has(s)) kinds.add(s);
  }
  return kinds.size;
}


export function condOk(g: Game, pid: number, c: Cond, src?: Card, ev?: GameEvent, subj?: Card, ctx?: ResCtx): boolean {
  const p = g.players[pid];
  switch (c.k) {
    case 'selfAttached': { if (!src || src.attachedTo === undefined) return false; const h = findCard(g, src.attachedTo); return !!h && isType(h, 'Creature'); }
    case 'solved': return !!src?.solved;
    case 'harnessed': return !!src?.harnessed;
    case 'earlyTurns': return g.active === pid && (p.turnsTaken ?? 0) <= 3;
    // Phase 2c: "if [N or more] mana from a Treasure / from creatures was spent to cast it", "using mana produced by ~".
    case 'p2cTgtSpent0': { const t = ctx?.item.targets?.[0] ?? ctx?.item.target; const si = g.stack.find(x => x.id === t?.stack); return !!si && si.kind === 'spell' && (si.event?.spent ?? si.card?.spentCast ?? 0) === 0; }
    case 'spentFrom': {
      const spell = ctx?.item.kind === 'spell' ? ctx.item.card : undefined;
      if (ctx?.item.kind === 'ability' && ctx.item.spentProv) { const n0 = ctx.item.spentProv.filter(pv => c.from === 'self' ? !!pv && !!src && pv.uid === src.uid : provIs(pv, c.from ?? 'treasure')).length; return n0 >= (c.n ?? 1); }
      const cand = [subj, spell, src, ctx?.item.evCard].find(x => !!x?.spentProv);
      const list = cand?.spentProv ?? [];
      const n = list.filter(pv => c.from === 'self' ? !!pv && !!src && pv.uid === src.uid : provIs(pv, c.from ?? 'treasure')).length;
      return n >= (c.n ?? 1);
    }
    case 'spent0': return ((ctx?.item.event ?? ev)?.spent ?? 0) === 0;
    case 'srcAtkFirst': return !!src && (src.atkTimes ?? 0) === 0;
    case 'oppCast3': return opponents(g, pid).some(o => o.spells?.turn === g.turn && o.spells.n >= 3);
    case 'oppCastUB': return opponents(g, pid).some(o => o.spellCols?.turn === g.turn && (o.spellCols.cols.includes('U') || o.spellCols.cols.includes('B')));
    case 'cmdrAttacking': return p.battlefield.some(x => x.attacking !== undefined && isCommander(g, x) && x.owner === pid);
    case 'evByYou': return ev?.by === pid;
    case 'attackedLastTurn': return opponents(g, pid).some(q => !!q.atkDefs?.defs.includes(pid));
    case 'atkMonarch': { const a = subj ?? src; return a?.attacking !== undefined && a.attacking === g.monarch; }
    case 'atkMoreLife': return src?.attacking !== undefined && g.players[src.attacking].life > p.life;
    case 'subjAtkMonarchOpp': return subj?.attacking !== undefined && subj.attacking === g.monarch && g.monarch !== pid;
    case 'evAtkMonarch': return subj?.attacking !== undefined && subj.attacking === g.monarch;
    case 'yourTurnPreAtk': return g.active === pid && ['upkeep', 'draw', 'main1', 'beginCombat'].includes(g.step) && !g.players[pid].battlefield.some(x => x.attacking !== undefined);
    case 'srcDamagedEv': return !!src && subj?.dmgBy?.[src.uid] === g.turn;
    case 'ctrCross': { const s = subj ?? src; if (!s || ev?.kind !== c.kind) return false; const v = ctr(s, c.kind!); return v >= c.n! && v - (ev?.amount ?? 0) < c.n!; }
    case 'discardedThisTurn': return p.discT === g.turn;
    case 'attackedThisTurn': return (p.atkN ?? 0) > 0;
    case 'uniqLandsGE': return new Set(p.battlefield.filter(c => isType(c, 'Land')).map(c => def(c).name)).size >= (c.n ?? 7);
    case 'creaturesGE': return g.players.reduce((s, q) => s + q.battlefield.filter(x => isType(x, 'Creature')).length, 0) >= (c.n ?? 13);
    case 'createdTokenThisTurn': return p.tokT === g.turn && (p.tokN ?? 0) > 0;
    case 'evPowGE': { const ev = subj ?? ctx?.item.evCard; const pw = ev?.lki?.p ?? (ev && findCard(g, ev.uid) ? power(g, ev) : (ev ? (def(ev).power ?? 0) : 0)); return pw >= (c.n ?? 0); }
    case 'doorOpen': return !!src && (src.unlocked ?? []).includes(c.n ?? 0);
    case 'coven': { const ps = [...new Set(p.battlefield.filter(x => isType(x, 'Creature')).map(x => power(g, x)))]; return ps.length >= 3; }
    case 'goadedAttack': return attackers(g).some(x => isGoaded(g, x));
    case 'attackersStep': return g.step === 'attackers';
    case 'attachedCreature': { const h = src?.attachedTo !== undefined ? findCard(g, src.attachedTo) : undefined; return !!h && isType(h, 'Creature'); }
    case 'refIs': { const r = ctx ? refCards(g, ctx, c.ref)[0] : undefined; return !!r && !!findCard(g, r.uid) && matches(g, r, c.f, pid); }
    case 'enteredThisTurn': return !!src && src.enteredTurn === g.turn;
    case 'libEmpty': return p.library.length === 0;
    case 'not': return !condOk(g, pid, c.c!, src, ev, subj, ctx);
    case 'yourTurn': return g.active === pid;
    case 'ctlCommander': return ctlCommander(g, pid);
    case 'notYourTurn': return g.active !== pid;
    case 'control': return p.battlefield.filter(x => matches(g, x, c.f, pid, c.f?.other ? src?.uid : -1)).length >= (c.n ?? 1);
    case 'controlNo': return !p.battlefield.some(x => matches(g, x, c.f, pid, src?.uid));
    case 'lifeGE': return p.life >= (c.n ?? 0);
    case 'redNcGE': return !!p.redNc && p.redNc.turn === g.turn && p.redNc.n >= (c.n ?? 0);
    case 'selfCtrsGE': return !!src && Object.values(src.counters ?? {}).reduce((x, y) => x + Math.max(0, y), 0) >= (c.n ?? 0);
    case 'lifeLE': return p.life <= (c.n ?? 0);
    case 'anyLifeLE': return g.players.some(q => !q.lost && q.life <= (c.n ?? 0));
    case 'tgtTappedCreature': return !!(ctx?.item.targets ?? []).some(tg => { const x = tg?.card !== undefined ? findCard(g, tg.card) : undefined; return !!x && isType(x, 'Creature') && !!x.tapped; });
    case 'attacksAlone': return attackers(g).length === 1;
    case 'or': return (c.or ?? []).some(x => condOk(g, pid, x, src, ev, subj, ctx));
    case 'and': return (c.or ?? []).every(x => condOk(g, pid, x, src, ev, subj, ctx));
    case 'srcType': return !!src && matches(g, src, c.f ?? {}, pid, src.uid);
    case 'srcZone': { const loc = src ? locate(g, src.uid) : undefined; return !!loc && loc.zone === (c.zone ?? 'graveyard') && (c.zone !== 'graveyard' || loc.c.owner === pid || ctl(src!) === pid); }
    case 'diedYou': return g.players[pid].diedT === g.turn && (g.players[pid].diedN ?? 0) > 0;
    case 'oppLostLife': return opponents(g, pid).some(o => (o.lostLife ?? 0) >= (c.n ?? 1));
    case 'castFromHand': return !!src?.wasCast && src.castFrom === 'hand';
    case 'opp3creatures': return g.players.some(q => q.id !== pid && q.battlefield.filter(x => isType(x, 'Creature')).length >= 3);
    case 'noCreatures': return g.players.every(q => !q.battlefield.some(x => isType(x, 'Creature')));
    case 'evHandLE': { const pl = ev?.player ?? subj?.owner ?? ctx?.item.event?.player; return pl !== undefined && g.players[pl].hand.length <= (c.n ?? 0); }
    case 'fullParty': return partyCount(g, pid) >= 4;
    case 'escaped': return !!(src?.escaped);
    case 'spentColor': return !!(src?.spentColors ?? []).includes(c.color ?? '');
    case 'kicked': return !!ctx?.item.kicked || !!src?.kicked || !!ctx?.item.blightPaid;
    case 'handLE': return p.hand.length <= (c.n ?? 0);
    case 'handGE': return p.hand.length >= (c.n ?? 0);
    case 'noCardsHand': return p.hand.length === 0;
    case 'gyGE': case 'cardsInGyGE': return p.graveyard.filter(x => matches(g, x, c.f, pid)).length >= (c.n ?? 0);
    case 'oppControlsMore': return opponents(g, pid).some(o => o.battlefield.filter(x => matches(g, x, c.f, o.id)).length > p.battlefield.filter(x => matches(g, x, c.f, pid)).length);
    case 'attacking': { if (src && findCard(g, src.uid) && isType(src, 'Creature')) return src.attacking !== undefined; const c0 = ctx ? (refCards(g, ctx, 't0')[0] ?? ctx.item.evCard) : undefined; return !!(c0 ?? src)?.attacking; }
    case 'atkOrBlkCombat': return !!(src && (src.attacking !== undefined || src.blocking !== undefined || (src.alsoBlocking ?? []).length));
    case 'isDay': return g.dayNight === 'day';
    case 'isNight': return g.dayNight === 'night';
    case 'neitherDayNight': return !g.dayNight;
    case 'noSpellsLastTurn': return (g.prevTurnCastTotal ?? 0) === 0;
    case 'twoSpellsLastTurn': return (g.prevTurnCastMax ?? 0) >= 2;
    case 'tapped': return !!src && src.tapped;
    case 'monstrous': return !!src?.monstrous;
    case 'prepared': return !!src?.prepared;
    case 'saddled': return src?.saddled === g.turn;
    case 'oppLandsGE': return g.players.filter((q, i) => i !== pid && !q.lost).reduce((s, q) => s + q.battlefield.filter(x => isType(x, 'Land')).length, 0) >= (c.n ?? 0);
    case 'void': return g.leftNL === g.turn || g.warpTurn === g.turn;
    case 'ctrGE': return !!src && lvOf(src, c.kind ?? 'charge') >= (c.n ?? 0);
    case 'ctrEq': return !!src && lvOf(src, c.kind ?? 'charge') === (c.n ?? 0);
    case 'ctrIn': return !!src && lvOf(src, c.kind ?? 'level') >= (c.n ?? 0) && lvOf(src, c.kind ?? 'level') <= (c.max ?? 999);
    case 'incr': { const s = ev?.spent ?? 0; return !!src && (s > power(g, src) || s > toughness(g, src)); }
    case 'spentGE': return ((ctx?.item.event ?? ev)?.spent ?? 0) >= (c.n ?? 0);
    case 'leftYours': return (p.leftTurn ?? -1) === g.turn;
    case 'enduring': return !!p.enduring;
    case 'sneakPaid': return !!src?.sneakPaid;
    case 'webSlung': return !!src?.webSlung;
    case 'teamwork': return !!ctx?.item.teamwork || !!src?.teamwork;
    case 'chosenNonland': return ctx?.chosen.length ? ctx.chosen.some(x => !isType(x, 'Land')) : !!(ctx?.item.evCard && !isType(ctx.item.evCard, 'Land'));
    case 'evAmt': return ev?.amount === c.n;
    case 'evAmtGE': return (ev?.amount ?? 0) >= (c.n ?? 0);
    case 'enteredUntapped': return !!src && !src.tapped;
    case 'maxSpeed': return (g.players[pid].speed ?? 0) >= 4;
    case 'untapped': return !!src && !src.tapped;
    case 'evCtlYou': return !!subj && ctl(subj) === pid;
    case 'evCtlOpp': return !!subj && ctl(subj) !== pid;
    case 'evIs': return !!subj && matches(g, subj, c.f, pid);
    case 'xGE': return (ctx?.item.x ?? 0) >= (c.n ?? 0);
    case 'lifeGainedThisTurn': return p.gained >= (c.n ?? 1);
    case 'oppLifeLE': return opponents(g, pid).some(o => o.life <= (c.n ?? 0));
    case 'oppPoisonGE': return opponents(g, pid).some(o => (o.poison ?? 0) >= (c.n ?? 0));
    case 'creatureDiedThisTurn': return g.died > 0;
    case 'creatureDiedAny': return g.players.some(q => q.diedT === g.turn && (q.diedN ?? 0) > 0);
    case 'b4gPermTypes4': { const T = new Set<string>(); for (const x of p.graveyard) for (const ty of def(x).types) if (['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'].includes(ty)) T.add(ty); return T.size >= 4; }
    case 'firstLoseLife': return (ev?.amount ?? 0) > 0 && p.lostLife === ev!.amount;
    case 'anyHandLE': return g.players.some(q => !q.lost && q.hand.length <= (c.n ?? 0));
    case 'modDiedYou': return p.modDied === g.turn;
    case 'blessing': return !!p.blessing;
    case 'leftGyYou': return p.leftGyT === g.turn;
    case 'evVsYou': return ev?.vs === pid && (ev.amount ?? 0) >= 2;
    case 'evVsOpp': return ev?.vs !== undefined && ev.vs !== pid && ev.player !== pid;
    case 'lostLifeGE': return g.players.some(q => !q.lost && (q.lostLife ?? 0) >= (c.n ?? 1));
    case 'evolve': { if (!src || !subj) return false; const pp = power(g, subj), tt = toughness(g, subj); return pp > power(g, src) || tt > toughness(g, src); }
    case 'noP1P1': return ((src?.lastCtrs ?? src?.counters ?? {})['+1/+1'] ?? 0) <= 0;
    case 'firstCombat': return (g.combatsThisTurn ?? 0) <= 1;
    case 'gotCtrSelf': return !!src && src.gotCtrT === g.turn;
    case 'putCtrYou': return p.ctrPutT === g.turn;
    case 'oppGyGE': return opponents(g, pid).some(o => o.graveyard.length >= (c.n ?? 0));
    case 'atkMostLife': { const defn = src?.attacking; if (defn === undefined || g.players[defn]?.lost) return false; const mx = Math.max(...g.players.filter(q => !q.lost).map(q => q.life)); return g.players[defn].life >= mx; }
    case 'giftPromised': return !!src?.giftPromised;
    case 'celebration': return (p.nlEtbT === g.turn ? (p.nlEtbN ?? 0) : 0) >= 2;
    case 'oppsGE': return opponents(g, pid).length >= (c.n ?? 2);
    case 'selfPowGE': return !!src && power(g, src) >= (c.n ?? 0);
    case 'castSpellsGE': return p.spells?.turn === g.turn && p.spells.n >= (c.n ?? 0);
    case 'castNoncThisTurn': return p.spells?.turn === g.turn && p.spells.nonc > 0;
    case 'oppCastThisTurn': return opponents(g, pid).some(o => o.spells?.turn === g.turn && o.spells.n > 0);
    case 'monarch': return g.monarch === pid;
    case 'noMonarch': return g.monarch === undefined || !!g.players[g.monarch]?.lost;
    case 'handHas': return p.hand.some(x => x !== src && matches(g, x, c.f, pid));
    case 'wasCast': return !!src?.wasCast;
    case 'yourMain': return g.active === pid && (g.step === 'main1' || g.step === 'main2');
    case 'atkGE': return (p.atkN ?? 0) >= (c.n ?? 1) && g.active === pid;
    case 'yourUpkeep': return g.active === pid && g.step === 'upkeep';
    case 'atkMeGE': return attackers(g).filter(a => a.attacking === pid).length >= (c.n ?? 2);
    case 'toughSumGE': return p.battlefield.filter(x => matches(g, x, c.f ?? { types: ['Creature'] }, pid)).reduce((s, x) => s + toughness(g, x), 0) >= (c.n ?? 0);
    case 'otherLandsLE': return p.battlefield.filter(x => x !== src && isType(x, 'Land')).length <= (c.n ?? 0);
    case 'descended': return p.graveyard.some(x => isPermanentCard(def(x)));
    case 'delirium': return gyCardTypes(g, pid) >= (c.n ?? 4);
    case 'formidable': return creatures(p).reduce((s, x) => s + power(g, x), 0) >= 8;
    case 'powSumGE': return creatures(p).reduce((s, x) => s + power(g, x), 0) >= (c.n ?? 0);
    case 'packTactics': return (p.atkPowT === g.turn ? (p.atkPow ?? 0) : 0) >= (c.n ?? 6);
    case 'evSpellYou': return ev?.kind === 'spell' && (ev.player === pid || ev.by === pid);
    case 'battalion': return !!src && src.attacking !== undefined && attackers(g).length >= 3;
    case 'spellMastery': return p.graveyard.filter(x => isType(x, 'Instant') || isType(x, 'Sorcery')).length >= 2;
    case 'notRenowned': return !src?.renowned;
    case 'offspringPaid': return !!src?.offspringPaid || !!ctx?.item.card?.offspringPaid;
    case 'training': return !!src && attackers(g).some(a => a !== src && power(g, a) > power(g, src));
    case 'bargained': return !!(src?.bargained || ctx?.item.card?.bargained);
    case 'tributeUnpaid': return !src?.tributePaid;
    case 'token': return !!src?.token;
    default: return true;
  }
}
const MELEE: TriggerDef = { on: '_melee', label: 'melee', effects: [{ op: 'melee' }] };
const PROWESS: TriggerDef = { on: '_prowess', label: 'prowess +1/+1', effects: [{ op: 'pumpSelf', n: 1, m: 1 }] };
/** Collect triggered abilities for an event. `subj` is the card the event is about (it may already have left the battlefield). */
const _rid = new WeakMap<object, number>(); let _ridN = 0; const resId = (o: object) => { let v = _rid.get(o); if (v === undefined) _rid.set(o, v = ++_ridN); return v; };
/** You may cast spells as though they had flash (Quicksilver while tapped; Captain Mar-Vell once an opponent has cast a spell this turn). */
function anyFlash(g: Game, pid: number): boolean {
  return g.players[pid].flashAll === g.turn || g.players[pid].battlefield.some(c => def(c).statics?.some(s => (s.k === 'flashIfTapped' && c.tapped) || (s.k === 'flashIfOppCast' && opponents(g, pid).some(o => o.spells?.turn === g.turn && o.spells.n > 0))));
}
function defMatches(d: CardDef, f?: Filter): boolean {
  if (!f) return true;
  if (f.types && !f.types.some(ty => d.types.includes(ty) || (d.sub ?? []).includes(ty))) return false;
  if (f.colors && !f.colors.every(c => d.colors.includes(c))) return false;
  if (f.powGE !== undefined && (d.power ?? 0) < f.powGE) return false;
  if (f.notTypes && f.notTypes.some(ty => d.types.includes(ty))) return false;
  return true;
}
function flashSpellOk(g: Game, pid: number, d: CardDef): boolean {
  return g.players[pid].battlefield.some(c => (def(c).statics ?? []).some(s => s.k === 'flashSpell' && defMatches(d, s.spellF)));
}

const fireN = (c: Card) => [...(def(c).keywords ?? []), ...(c.kw ?? []), ...(c.skw ?? []), ...(c.pkw ?? []), ...(c.nx?.kw ?? [])].reduce((s, k) => { const m = /^firebending (\d+)$/.exec(k); return s + (m ? +m[1] : 0); }, 0);
const leftKey = (g: Game) => g.res ? `r${resId(g.res.item)}` : `s${g.turn}:${g.step}`;
const nTrigTwice = (g: Game, a: Card, src: Card, type: string, onBf: boolean, evc: Card | undefined, ctlr: number): boolean => {
  const da = def(a);
  if (da.colorlessTrigTwice && a.uid !== src.uid && onBf && !def(src).colors.length) return true;
  if (da.dieTrigTwice && type === 'dies' && onBf && evc && (evc.lkiDef ?? def(evc)).types.includes('Creature')) return true;
  if (da.etbTrigTwiceF && type === 'etb' && findCard(g, src.uid) && evc && matches(g, evc, da.etbTrigTwiceF, ctlr)) return true;
  if (da.equippedTrigTwice && onBf && g.players.some(q => q.battlefield.some(x => x.attachedTo === a.uid && subtypes(def(x)).includes('Equipment'))) && (src.uid === a.uid || (src.attachedTo === a.uid && subtypes(def(src)).includes('Equipment')))) return true;
  return false;
};
/** Teysa / Drivnod / Echoes of Eternity / Traveling Chocobo / Cloud: 'that ability triggers an additional time'. A doubler that left the battlefield in the same event still applies (look-back). */
function moreTrigTwice(g: Game, src: Card, type: string, pend: Pending) {
  const ctlr = pend.controller; const onBf = !!findCard(g, src.uid) || (src.fromBfT === g.turn && src.leftK === leftKey(g) && !g.players.some(q => q.hand.includes(src) || q.library.includes(src))); const evc = pend.evCard;
  const gone = type === 'dies' ? g.players[ctlr].graveyard.filter(x => x.leftK === leftKey(g) && x.fromBfT === g.turn && (x.leftCtl ?? x.owner) === ctlr && def(x).dieTrigTwice) : [];
  for (const a of [...g.players[ctlr].battlefield, ...gone]) if (nTrigTwice(g, a, src, type, onBf, evc, ctlr)) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
}
/** Isshin doubles attack-caused triggers of permanents you control. Roaming Throne doubles triggers of another creature of the chosen type. Each doubler adds one copy of the original. */
function mirrorTrig(g: Game, src: Card, type: string, t: TriggerDef, pend: Pending) {
  const owner = ctl(src); const onBf = !!findCard(g, src.uid);
  const attackEv = type === 'attacks' || type === 'youAttack' || type === 'attackPlayer' || t.on === '_melee';
  if (attackEv && onBf) for (const a of g.players[owner].battlefield) if (def(a).attackTrigTwice || a.atkTwice) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
  if (onBf) for (const a of g.players[owner].battlefield) {
    const tw = def(a).trigTwice;
    if (tw === 'shamanWizard' && (isTypeOrSub(def(src), 'Shaman') || isTypeOrSub(def(src), 'Wizard'))) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
    if (tw === 'veyran' && pend.event?.player === owner && (type === 'cast' || type === 'copy') && pend.evCard && (isType(pend.evCard, 'Instant') || isType(pend.evCard, 'Sorcery'))) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
  }
  const leftOk = onBf || type === 'dies' || type === 'ltb' || type === 'sacrificed';
  if (leftOk && isType(src, 'Creature') && t.on !== '_prowess' && power(g, src) <= 2) for (const a of g.players[owner].battlefield) if ((def(a).statics ?? []).some(st => st.k === 'delneyTwice')) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
        if (leftOk && isType(src, 'Creature') && t.on !== '_prowess') for (const a of g.players[owner].battlefield) if (a.uid !== src.uid && def(a).typeTrigTwice && a.chosenType && isTypeOrSub(def(src), a.chosenType)) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
}
export function emit(g: Game, type: string, ev: GameEvent, subj?: Card, evCard?: Card) {
  if (type === 'leaveGy' && ev.player !== undefined) g.players[ev.player].leftGyT = g.turn;
  if (type === 'attacks' && subj) { const n = fireN(subj); if (n > 0) { const P = g.players[ctl(subj)]; for (let i = 0; i < n; i++) poolAdd(P, 'R', subj); P.fireMana = (P.fireMana ?? 0) + n; log(g, `${nm(subj)} firebending: ${P.name} adds ${'{R}'.repeat(n)} until end of combat.`); } }
  if (type === 'dies' && subj?.willPersist) { delete subj.willPersist; const pend: Pending = { controller: subj.leftCtl ?? subj.owner, sourceId: subj.id, sourceUid: subj.uid, trig: { on: 'x', label: 'Persist — return it with a -1/-1 counter', effects: [{ op: 'script', kind: 'persistRet', n: subj.uid }] }, event: { player: subj.owner }, evCard: subj }; g.pending.push(pend); mirrorTrig(g, subj, 'dies', pend.trig, pend); }
  if (type === 'dies' && subj?.blitzed) { g.pending.push({ controller: subj.leftCtl ?? subj.owner, sourceId: subj.id, sourceUid: subj.uid, trig: { on: 'x', label: 'Blitz — draw a card', effects: [{ op: 'draw', n: 1, pl: 'you' }] }, event: { player: subj.owner }, evCard: subj }); }
  const pend0 = g.pending.length;
  if (g.turnWatch && subj) for (const w of g.turnWatch) if (w.turn === g.turn && w.ev === type && ev.player === w.toPlayer && ctl(subj) === w.subjCtl && isType(subj, 'Creature')) g.pending.push({ controller: w.controller, sourceId: w.sourceId, sourceUid: w.sourceUid, trig: { on: 'x', label: w.label, effects: w.effects }, event: { ...ev }, evCard: subj });
  if (type === 'cast' && g.nextIS && subj && (isType(subj, 'Instant') || isType(subj, 'Sorcery'))) for (const n of [...g.nextIS]) if (n.pid === ev.player && n.turn === g.turn) { g.nextIS = g.nextIS.filter(x => x !== n); g.pending.push({ controller: n.pid, sourceId: n.sourceId, sourceUid: n.sourceUid, trig: { on: 'x', label: 'copy that spell', effects: [{ op: 'script', kind: 'copySpell' }] }, event: { ...ev }, evCard: subj }); }
  const sources = liveSources(g);
  if (subj && !sources.includes(subj) && (type === 'dies' || type === 'ltb' || type === 'sacrificed' || type === 'cycled')) sources.push(subj); // leaves-the-battlefield look-back
  const gyS = new Set<Card>(); for (const p of g.players) for (const c of p.graveyard) if (def(c).triggers?.some(t => t.gy)) { gyS.add(c); sources.push(c); }
  for (const src of sources) {
    const dsrc = (!findCard(g, src.uid) && src.lkiDef) ? src.lkiDef : def(src);
    const trigs = (dsrc.triggers ?? []).filter(t => gyS.has(src) ? t.gy : !t.gy);
    if (hasKw(src, 'prowess') && type === 'cast' && ev.player === src.owner && !isType(subj!, 'Creature') && sources.includes(src) && findCard(g, src.uid)) trigs.push(PROWESS);
    if (type === 'attacks' && subj === src && hasKw(src, 'melee')) trigs.push(MELEE);
    if (type === 'attacks' && subj === src && hasKw(src, 'myriad')) trigs.push({ on: 'x', label: 'Myriad', ev: 'attacks', subj: 'self', effects: [{ op: 'script', kind: 'myriad' }] } as TriggerDef);
    for (const t of trigs) {
      if (t.door !== undefined) { if (type === 'unlock') { if (t.ev === 'unlock' ? t.door !== ev.amount : !(src.unlocked ?? []).includes(t.door)) continue; } else if (!(src.unlocked ?? []).includes(t.door)) continue; }
      if (t.on === '_prowess' || t.on === '_melee' || trigMatches(g, src, t, type, ev, subj, evCard ?? subj)) {
        if (!t.gy && !findCard(g, src.uid) && !isEmblem(src) && !(t.on === 'dies' || (t.on === 'x' && (t.ev === 'dies' || t.ev === 'ltb' || t.ev === 'sacrificed' || t.ev === 'cycled') && t.subj === 'self'))) continue;
        if (type === 'etb' && findCard(g, src.uid) && opponents(g, ctl(src)).some(o => o.battlefield.some(x => def(x).noOppEtbTrig))) continue; // Elesh Norn, Mother of Machines
        if (t.once) markOnceTrig(src, t, g.turn);
        const bk = t.batch ? (g.res ? `r${resId(g.res.item)}` : `s${g.turn}:${g.step}`) : undefined; if (bk && g.pending.some(q => q.sourceUid === src.uid && q.trig === t && q.bk === bk)) { const q = g.pending.find(q => q.sourceUid === src.uid && q.trig === t && q.bk === bk)!; ((q as Pending & { evCards?: Card[] }).evCards ??= q.evCard ? [q.evCard] : []).push(subj!); continue; }
        const pend = { bk, controller: ctl(src), sourceId: src.id, sourceUid: src.uid, trig: t, event: { ...ev }, evCard: evCard ?? subj, srcLki: src.lki ?? (isType(src, 'Creature') ? { p: power(g, src), t: toughness(g, src) } : undefined) }; g.pending.push(pend);
        if (isType(src, 'Creature') && def(src).legendary && t.on !== '_prowess' && t.on !== '_melee') for (const a of g.players[ctl(src)].battlefield) if (def(a).legendTrigTwice) { g.pending.push({ ...pend, event: { ...ev } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
        if (type === 'etb' && subj && findCard(g, src.uid)) {
          const landEtb = isType(subj, 'Land');
          for (const a of g.players[ctl(src)].battlefield) {
            if (def(a).permTrigTwice || (landEtb && def(a).landTrigTwice) || (def(a).etbACTrigTwice && subj && (isType(subj, 'Artifact') || isType(subj, 'Creature')))) {
              g.pending.push({ ...pend, event: { ...ev } });
              log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`);
            }
          }
        }
        mirrorTrig(g, src, type, t, pend);
        moreTrigTwice(g, src, type, pend);
      }
    }
  }
  if (type === 'etb' && subj && isType(subj, 'Creature')) for (const pend of g.pending.slice(pend0)) if (pend.sourceUid === subj.uid && pend.evCard === subj) {
    pend.inst = (g.instN = (g.instN ?? 0) + 1);
    for (const src of liveSources(g)) if (def(src).copyOppEtb && ctl(src) !== ctl(subj)) g.pending.push({ controller: ctl(src), sourceId: src.id, sourceUid: src.uid, trig: { on: 'x', label: 'you may copy that ability. you may choose new targets for the copy', effects: [{ op: 'script', kind: 'copyTrigMay', n: pend.inst }] }, event: { player: ctl(src) }, evCard: subj });
  }
  if (g.watch) for (const w of g.watch) {
    if (w.ev !== type || g.players[w.controller].lost) continue;
    if (w.uid !== undefined && w.uid !== subj?.uid) continue;
    if (w.vsYou && ev.player !== w.controller) continue;
    if (w.fightT !== undefined && subj?.fightT !== w.fightT) continue;
    if (w.uid === undefined && !w.vsYou && w.fightT === undefined && !subj) continue;
    g.pending.push({ controller: w.controller, sourceId: w.sourceId, sourceUid: w.sourceUid, trig: { on: 'x', label: w.label, effects: w.effects }, event: { ...ev }, evCard: subj });
  }
}
export const trigSlots = (t: TriggerDef): TSlot[] => (t.modes ? t.modes.list.flatMap(m => m.tslots ?? []) : t.tslots ?? (t.target ? [slotOf(t.target)] : []));
/** Put pending triggers on the stack in APNAP order. Human-controlled triggers needing targets/modes wait for a choice. */
/** State triggers: Dark Depths "when ~ has no ice counters on it" triggers once until it leaves the stack. */
const ddOnStack = new WeakMap<Game, Set<number>>();
function scanStateTriggers(g: Game) {
  const seen = ddOnStack.get(g) ?? new Set<number>(); ddOnStack.set(g, seen);
  for (const u of [...seen]) if (!g.stack.some(it => it.kind === 'trigger' && it.sourceUid === u && it.trig && (it.trig as TriggerDef & { dd?: boolean }).dd) && !g.pending.some(p => p.sourceUid === u && (p.trig as TriggerDef & { dd?: boolean }).dd)) seen.delete(u);
  for (const p of g.players) for (const c of p.battlefield) {
    if (!def(c).darkDepths || (c.counters?.ice ?? 0) > 0 || seen.has(c.uid)) continue;
    seen.add(c.uid);
    g.pending.push({ controller: p.id, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'Dark Depths has no ice counters: sacrifice it; if you do, create Marit Lage', effects: [{ op: 'script', kind: 'b4:darkDepthsTrig' }], dd: true } as TriggerDef, event: { player: p.id } });
  }
}
export function flushTriggers(g: Game) {
  flushTokens(g);
  if (!g.res && !g.choice && !g.decision) flushZoneBatches(g);
  if (g.choice || g.decision || g.res || g.winner !== null) return;
  scanStateTriggers(g);
  scanBecameTapped(g);
  capUntap(g);
  const N = g.players.length;
  g.pending.sort((a, b) => ((a.controller - g.active + N) % N) - ((b.controller - g.active + N) % N));
  if (!g.ordered) {
    const byP = new Map<number, Pending[]>(); for (const p of g.pending) if (g.players[p.controller].human) byP.set(p.controller, [...(byP.get(p.controller) ?? []), p]);
    for (const [pid, items] of byP) if (items.length >= 2 && new Set(items.map(i => i.sourceUid + i.trig.label)).size > 1) {
      g.decision = { key: 'order', pid, kind: 'order', items, text: 'Several of your abilities triggered at once. Choose the order they resolve in.' }; return;
    }
  }
  g.ordered = false;
  while (g.pending.length) {
    const p = g.pending.shift()!; if (g.players[p.controller].lost) continue;
    const t = p.trig; const src = findCard(g, p.sourceUid) ?? p.evCard ?? locate(g, p.sourceUid)?.c;
    if (t.ifc && !condOk(g, p.controller, t.ifc, src, p.event, p.evCard)) continue;
    const slots = trigSlots(t); const x: TCtx = { srcId: p.sourceId, srcUid: p.sourceUid };
    if (t.modes) {
      if (!modesOk(g, p.controller, t.modes, x)) { log(g, `${CARDS[p.sourceId].name}'s trigger has no legal mode.`); continue; }
      const p2dAv = p2dAvailModes(g, p);
      if (p2dAv && !p2dAv.some(Boolean)) { log(g, `${CARDS[p.sourceId].name}'s trigger: every mode has already been chosen.`); continue; }
      if (g.players[p.controller].human) { g.choice = { ...p, needModes: true }; return; }
      let modes = AI.modes(g, p.controller, t.modes, p.sourceUid);
      if (p2dAv) {
        modes = modes.filter(i => p2dAv[i]);
        if (modes.length < t.modes.min) { const alt = p2dAv.map((ok, i) => ok && (t.modes!.list[i].tslots ?? []).every(sl => sl.opt || slotsFillable(g, p.controller, [sl], x)) ? i : -1).filter(i => i >= 0); if (!alt.length) continue; modes = alt.slice(0, t.modes.min); }
      } const active = modes.flatMap(i => modeRange(t.modes!, i));
      const ts = active.length ? AI.targets(g, p.controller, active.map(i => slots[i]), modes.flatMap(i => t.modes!.list[i].effects), true, p.sourceUid) : [];
      if (ts === null) continue;
      const full: (Target | undefined)[] = slots.map(() => undefined); active.forEach((i, k) => (full[i] = ts[k]));
      pushTrigger(g, p, full, modes); continue;
    }
    if (slots.length) {
      if (!slotsFillable(g, p.controller, slots, x)) { log(g, `${CARDS[p.sourceId].name}'s trigger has no legal target.`); continue; }
      if (g.players[p.controller].human) { g.choice = p; return; }
      let ts: (Target | undefined)[] | null = AI.targets(g, p.controller, slots, t.effects, true, p.sourceUid);
      if ((!ts || !ts.some(Boolean)) && t.target && slots.length === 1) { const one = autoTarget(g, p.controller, t.target, t.effects, true); ts = one ? [one] : ts; }
      if (!ts) continue;
      pushTrigger(g, p, ts);
    } else pushTrigger(g, p);
  }
}
// ---- Phase 2d: "choose one that hasn't been chosen [this turn]" ----
/** Modes of a pending trigger's modal choice that are still available (modes already chosen by this object are excluded). */
export function p2dAvailModes(g: Game, p: { sourceUid: number; trig: TriggerDef }): boolean[] | undefined {
  const m = p.trig.modes; if (!m?.unchosen) return undefined;
  const src = findCard(g, p.sourceUid) ?? locate(g, p.sourceUid)?.c;
  const used = !src || (m.unchosen === 'turn' && src.p2dModesTurn !== g.turn) ? [] : (src.p2dModes ?? []);
  return m.list.map((_, i) => !used.includes(i));
}
function p2dRecordMode(g: Game, p: Pending, modes?: number[]) {
  const m = p.trig.modes; if (!m?.unchosen || !modes) return;
  const src = findCard(g, p.sourceUid) ?? locate(g, p.sourceUid)?.c; if (!src) return;
  if (m.unchosen === 'turn' && src.p2dModesTurn !== g.turn) { src.p2dModes = []; src.p2dModesTurn = g.turn; }
  src.p2dModes = [...(src.p2dModes ?? []), ...modes];
}
function pushTrigger(g: Game, p: Pending, ts?: (Target | undefined)[], modes?: number[]) {
  const t = p.trig; const label = `${CARDS[p.sourceId].name}: ${t.label}`;
  const effects = modes && t.modes ? modes.flatMap(i => t.modes!.list[i].effects) : t.effects;
  const item: StackItem = { id: g.nextUid++, kind: 'trigger', controller: p.controller, sourceId: p.sourceId, sourceUid: p.sourceUid, effects, targetSpec: t.target, targets: ts, tslots: trigSlots(t), target: ts?.find(Boolean), label, event: p.event, evCard: p.evCard, ifc: t.ifc, modes, chapter: t.ev === 'chapter' || undefined, srcLki: p.srcLki, b4gCards: (p as Pending & { b4gCards?: Card[] }).b4gCards, inst: p.inst, trig: t };
  // ward: a targeted opponent permanent with ward counters the trigger unless its controller pays
  const w = wardCost(g, p.controller, ts ?? []); const wL = wardLifeCost(g, p.controller, ts ?? []);
  const we = wardExtras(g, p.controller, ts ?? []);
  if ((w || wL || we.discard || we.exileGy || we.sac.length) && !payWardExtra(g, p.controller, w, wL, we)) { log(g, `⚡ ${label} is countered by ward.`); return; }
  p2dRecordMode(g, p, modes);
  g.stack.push(item); emitTargeted(g, item);
  log(g, `⚡ Trigger: ${label.replace(/\.$/, "")}${item.targets?.some(Boolean) ? ` → ${item.targets.filter(Boolean).map(x => describeTarget(g, x)).join(', ')}` : ''}.`);
}
/** Human picks targets (and modes) for a pending triggered ability. */
export function chooseTriggerTargets(g: Game, ts: (Target | undefined)[], modes?: number[]) {
  const p = g.choice; if (!p) return false; const t = p.trig; const slots = trigSlots(t);
  let active = slots.map((_, i) => i);
  if (t.modes) { if (!modes || modes.length < t.modes.min || modes.length > t.modes.max) return false; active = modes.flatMap(i => modeRange(t.modes!, i)); }
  { const av = p2dAvailModes(g, p); if (av && modes!.some(i => !av[i])) return false; }
  if (!checkTargets(g, p.controller, slots, ts, active, { srcId: p.sourceId, srcUid: p.sourceUid, xVal: findCard(g, p.sourceUid)?.x })) return false;
  g.choice = null; pushTrigger(g, p, slots.map((_, i) => (active.includes(i) ? ts[i] : undefined)), modes); flushTriggers(g); return true;
}
export function chooseTriggerTarget(g: Game, t: Target) { return chooseTriggerTargets(g, [t]); }
export {
  anyFlash, flashSpellOk, leftKey, partyCount,
};

