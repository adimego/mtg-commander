import { ctl, aiType, cmdKey, backCastable, flipFace, frontFace, fusedDef, canForetell, foretell, canPlot, plot, canNinjutsu, ninjutsu, sneakRets, teamworkPick, modesMax, crewPick,
  Game, Card, Player, Target, TargetSpec, Effect, def, isType, hasKw, cmc, power, toughness, opponents, canCast, castSpell, playLand, canPlayLand,
  declareAttackers, declareBlockers, canAttack, canBlock, attackers, isCommander, isTypeOrSub, legalTargets, findCard, creatures, canActivate, activate, isMain,
  setAutoTarget, setAI, pass, instantSpeed, isPermanentCard, CardDef, nextAlive, Decision, slotTargets, TCtx, spellSlots, abilitySlots, modeRange,
  maxX, locate, ctr, manaAvailable, castZone, costOf, planPayment,
  webRets, omniOn, abilitiesOf, canUnlockDoor, unlockDoor, spellReplicate,
  isGoaded, goadBy , evokeCost} from './engine';
import type { Amt, ActAbility, Modes, TSlot } from './types';

const num = (a: Amt | undefined, x = 0): number => (typeof a === 'number' ? a : a === 'X' ? x : 0);
const boardPower = (g: Game, p: Player) => creatures(p).reduce((s, c) => s + power(g, c), 0);
export const value = (g: Game, c: Card) => isType(c, 'Creature') || isType(c, 'Planeswalker')
  ? power(g, c) + toughness(g, c) + (def(c).keywords?.length ?? 0) * 2 + (def(c).abilities || def(c).triggers || def(c).mana ? 2 : 0) + (isCommander(g, c) ? 6 : 0) + ctr(c, 'loyalty')
  : cmc(def(c)) + (isType(c, 'Land') ? 2 : 0) + (c.token ? -1 : 0) + (isCommander(g, c) ? 6 : 0);
const HARMFUL = ['damage', 'destroy', 'exile', 'exileGainPower', 'exilePath', 'bounce', 'counter', 'tuck', 'tap', 'fight', 'bite', 'goad', 'sac', 'discard', 'lose', 'mill'];
const dmgOf = (effects: Effect[], x = 0) => num(effects.find(e => e.op === 'damage')?.n, x);
const stackCtl = (g: Game, id?: number) => g.stack.find(s => s.id === id)?.controller;
const ownerOfT = (g: Game, t: Target) => t.player ?? (t.card !== undefined ? (locate(g, t.card)?.c.owner) : stackCtl(g, t.stack));

/** Choose targets for a list of slots. Harmful slots hit opponents' best stuff; helpful ones help our own. */
export function chooseTargets(g: Game, pid: number, slots: TSlot[], effects: Effect[], mandatory: boolean, srcUid?: number, x = 0): (Target | undefined)[] | null {
  const out: (Target | undefined)[] = []; const tc: TCtx = { srcUid, taken: out };
  const n = dmgOf(effects, x);
  for (const s of slots) {
    // prefer different objects for different 'target' words (rules allow the same one; fall back to it if needed)
    const all = slotTargets(g, pid, s, { ...tc, taken: [...out], takenSlots: slots.slice(0, out.length) }); const fresh = all.filter(t => !out.some(o => o && o.card === t.card && o.player === t.player && o.stack === t.stack)); const legal = fresh.length || s.opt ? fresh : all;
    const harm = s.harm ?? effects.some(e => HARMFUL.includes(e.op));
    let pick: Target | undefined;
    if (s.who === 'spell' || s.who === 'ability') pick = legal.filter(t => (stackCtl(g, t.stack) !== pid) === harm).pop();
    else {
      const cards = legal.filter(t => t.card !== undefined).map(t => ({ t, c: locate(g, t.card!)?.c })).filter(o => o.c) as { t: Target; c: Card }[];
      const players = legal.filter(t => t.player !== undefined);
      if (harm) {
        const enemy = cards.filter(o => o.c.owner !== pid).sort((a, b) => value(g, b.c) - value(g, a.c));
        const killable = n ? enemy.filter(o => !isType(o.c, 'Creature') || toughness(g, o.c) - o.c.damage <= n || o.c.deathtouched) : enemy;
        const opps = players.filter(t => t.player !== pid).sort((a, b) => g.players[a.player!].life - g.players[b.player!].life);
        if (killable[0] && (value(g, killable[0].c) >= (n ? 3 : 4) || !opps.length)) pick = killable[0].t;
        else if (opps[0]) pick = opps[0];
        else if (enemy[0] && !n) pick = enemy[0].t;
      } else {
        const mine = cards.filter(o => o.c.owner === pid).sort((a, b) => value(g, b.c) - value(g, a.c));
        pick = mine[0]?.t ?? players.find(t => t.player === pid);
      }
      if (!pick && (mandatory || !s.opt) && !s.opt) {
        const worst = cards.sort((a, b) => (harm ? (a.c.owner === pid ? 1 : 0) - (b.c.owner === pid ? 1 : 0) : 0) || value(g, a.c) - value(g, b.c));
        pick = worst[0]?.t ?? (harm ? players.find(t => t.player !== pid) : players.find(t => t.player === pid)) ?? players[0];
      }
    }
    if (!pick && !s.opt) return null;
    out.push(pick);
  }
  return out;
}
/** Legacy single-target hook. */
export function chooseTarget(g: Game, pid: number, spec: TargetSpec, effects: Effect[], mandatory: boolean): Target | undefined {
  const legal = legalTargets(g, pid, spec); if (!legal.length) return undefined;
  return chooseTargets(g, pid, [{ who: spec.toLowerCase().endsWith('spell') ? 'spell' : spec === 'any' ? 'any' : 'perm', harm: effects.some(e => HARMFUL.includes(e.op)) } as TSlot], effects, mandatory)?.[0]
    ?? (mandatory ? legal[0] : undefined);
}
setAutoTarget(chooseTarget);

/** Heuristic choices for prompts raised while an effect resolves. */
export function decide(g: Game, d: Decision): unknown {
  const p = g.players[d.pid];
  switch (d.kind) {
    case 'may': {
      if (/^.*: pay \{/.test(d.text) || /^.*: pay /.test(d.text)) { // "unless pays" / optional payment
        const top = g.stack[g.stack.length - 1];
        const mine = g.res?.item.controller === d.pid;
        if (mine) return manaAvailable(p) >= 2; // optional payments for our own effects
        if (/counter/.test(d.text)) return true; // protect our spell
        return manaAvailable(p) >= 3 || g.active !== d.pid || !top;
      }
      if (/Pay \d+ life/.test(d.text)) return p.life > 12;
      if (/Begin the game with/.test(d.text)) return true;
      if (/create a Treasure token/.test(d.text)) return p.life > 5;
      if (/exile a nonartifact/.test(d.text)) return p.hand.some(c => def(c).colors.length > 0 && !def(c).types.includes('Artifact') && !def(c).types.includes('Land') && !isCommander(g, c));
      if (/Discard a land card so/.test(d.text)) return p.hand.some(c => isType(c, 'Land'));
      if (/change the target/.test(d.text)) {
        // Retarget an opponent's harmful spell away from us, or our beneficial spell onto a better target
        const it = g.res?.item;
        const top = g.stack[g.stack.length - 1];
        const spell = g.stack.find(s => s.id === (it?.targets?.[0]?.stack));
        if (spell && spell.controller !== d.pid) return true;
        return !!spell;
      }
      if (/extort/i.test(d.text)) return manaAvailable(p) >= 1;
      if (/tribute/i.test(d.text) || d.key.startsWith('tribute:')) {
        const c = findCard(g, +d.key.slice(8));
        if (!c) return false;
        const unpaid = (def(c).triggers ?? []).some(tr => tr.ifc?.k === 'tributeUnpaid' && (tr.effects ?? []).some(e => ['damage', 'lose', 'destroy', 'sac', 'sacThis', 'mill', 'discard'].includes(e.op)));
        return unpaid;
      }
      if (/cumulative upkeep|echo cost/.test(d.text)) return manaAvailable(p) >= 2;
      if (/Learn/.test(d.text)) return p.hand.some(c => cmc(def(c)) <= 2 && !isCommander(g, c));
      if (/Cipher/.test(d.text)) return true;
      return !/sacrifice|discard|lose \d+ life/.test(d.text) || p.life > 10;
    }
    case 'pick': {
      if (/^Proliferate:/.test(d.text)) {
        const out: number[] = [];
        for (const c of d.cards) {
          const mine = ctl(c) === d.pid;
          const ks = Object.entries(c.counters ?? {}).filter(([, v]) => v > 0).map(([k]) => k);
          const bad = ks.some(k => k === '-1/-1' || k === 'stun' || k.startsWith('-'));
          if (mine ? !bad : bad) out.push(c.uid);
        }
        for (const pid of d.players ?? []) {
          const q = g.players[pid];
          if (pid === d.pid) { if ((q.experience ?? 0) > 0 || (q.energy ?? 0) > 0) out.push(-(pid + 1)); }
          else if ((q.poison ?? 0) > 0 || (q.experience ?? 0) > 0) out.push(-(pid + 1));
        }
        return out.slice(0, d.max);
      }
      if (/choose a source/.test(d.text)) {
        const opp = d.cards.filter(c => ctl(c) !== d.pid);
        const live = (c: Card) => g.players.some(q => q.battlefield.includes(c)) || g.stack.some(s => s.card === c);
        const livePool = (pool0: Card[]) => pool0.filter(live).length ? pool0.filter(live) : pool0;
        const pool = livePool(opp.length ? opp : d.cards);
        const score = (c: Card) => (isType(c, 'Creature') ? power(g, c) : 0) + (isType(c, 'Planeswalker') ? 2 : 0) + (g.stack.some(s => s.card === c) ? 3 : 0);
        return [[...pool].sort((a, b) => score(b) - score(a))[0].uid];
      }
      if (/copy of/.test(d.text)) {
        const sorted = [...d.cards].sort((a, b) => value(g, b) - value(g, a));
        if (!sorted.length || d.max < 1) return [];
        return sorted.slice(0, Math.max(d.min, 1)).map(c => c.uid);
      }
      if (/choose a card/.test(d.text) && d.min === 1 && d.max === 1) {
        const ranked = [...d.cards].sort((a, b) => {
          const cm = (isCommander(g, b) ? 100 : 0) - (isCommander(g, a) ? 100 : 0);
          if (cm) return cm;
          return cmc(def(b)) - cmc(def(a)) || value(g, b) - value(g, a);
        });
        return [ranked[0].uid];
      }
      const worstFirst = (d.zone === 'hand' || d.zone === 'battlefield') && d.min > 0;
      const sorted = [...d.cards].sort((a, b) => worstFirst ? value(g, a) - value(g, b) : landNeed(g, p, b) - landNeed(g, p, a) || value(g, b) - value(g, a));
      return sorted.slice(0, worstFirst ? d.min : d.max).map(c => c.uid);
    }
    case 'scry': {
      const lands = p.battlefield.filter(c => isType(c, 'Land')).length + p.hand.filter(c => isType(c, 'Land')).length;
      const keep = d.cards.filter(c => (isType(c, 'Land') ? lands < 5 : cmc(def(c)) <= lands + 2));
      return { top: keep.map(c => c.uid), away: d.cards.filter(c => !keep.includes(c)).map(c => c.uid) };
    }
    case 'order': return d.items.map((_, i) => i);
    case 'orderTop': return { order: [...d.cards].sort((a, b) => (isType(b, 'Land') ? 1 : 0) - (isType(a, 'Land') ? 1 : 0) || cmc(def(a)) - cmc(def(b))).map(c => c.uid) };
    case 'ctype': return aiType(g, d.pid, d.options, d.mode);
    case 'color': { const cnt: Record<string, number> = {}; for (const c of [...p.hand, ...p.battlefield]) for (const k of def(c).colors) cnt[k] = (cnt[k] ?? 0) + 1; return [...d.options].sort((a, b) => (cnt[b] ?? 0) - (cnt[a] ?? 0))[0]; }
    case 'player': { const opps = d.players.filter(x => x !== d.pid); return (opps.length ? opps : d.players).sort((a, b) => boardPower(g, g.players[b]) - boardPower(g, g.players[a]))[0]; }
  }
}
const landNeed = (g: Game, p: Player, c: Card) => isType(c, 'Land') && p.battlefield.filter(x => isType(x, 'Land')).length < 6 ? 5 : 0;

/** Pick modes: the first fillable ones that do something useful. */
export function chooseModes(g: Game, pid: number, m: Modes, srcUid?: number): number[] {
  const ok = m.list.map((md, i) => ({ i, s: (md.tslots ?? []).every(s => s.opt || slotTargets(g, pid, s, { srcUid }).length > 0) ? scoreFx(g, pid, md.effects) : -99 }))
    .filter(o => o.s > -99).sort((a, b) => b.s - a.s);
  if (m.repeat) {
    const picks: number[] = []; const used = new Set<number>();
    const wt = (i: number) => m.paw?.[i] ?? 1; let spent = 0;
    while (spent < m.max) {
      let best = -1, bestS = -99;
      for (const o of ok) {
        if (spent + wt(o.i) > m.max) continue;
        const slots = m.list[o.i].tslots ?? [];
        const blocked = slots.some(s => !s.opt && slotTargets(g, pid, s, { srcUid }).filter(t => !used.has(t.stack ?? t.card ?? -1)).length === 0);
        if (blocked) continue; if (o.s > bestS) { bestS = o.s; best = o.i; }
      }
      if (best < 0 || (bestS <= 0 && picks.length >= m.min)) break;
      picks.push(best); spent += wt(best);
      const sl = m.list[best].tslots?.[0]; if (sl) { const t = slotTargets(g, pid, sl, { srcUid }).find(x => !used.has(x.stack ?? x.card ?? -1)); if (t) used.add(t.stack ?? t.card ?? -1); }
    }
    while (picks.length < m.min && ok.length) picks.push(ok[0].i);
    return picks;
  }
  return ok.slice(0, Math.max(m.min, Math.min(m.max, ok.filter(o => o.s > 0).length))).map(o => o.i).sort((a, b) => a - b);
}
setAI({ targets: (g, pid, slots, effects, mandatory, srcUid) => chooseTargets(g, pid, slots, effects, mandatory, srcUid), decide, modes: chooseModes, castNow: (g, pid, c) => tryCast(g, pid, c) });

/** Rough usefulness of a list of effects for the controller. */
/** Prefer night when we control daybound fronts (want the back) or nightbound backs (want to stay). Don't stall spells just to force night. */
function preferNight(g: Game, pid: number): boolean {
  return g.players[pid].battlefield.some(c => hasKw(c, 'daybound') || hasKw(c, 'nightbound'));
}
function scoreFx(g: Game, pid: number, fx: Effect[], x = 0): number {
  let s = 0;
  for (const e of fx) {
    const n = Math.max(1, num(e.n, x));
    switch (e.op) {
      case 'draw': s += (e.pl === 'opps' || e.pl === 'all' ? (e.pl === 'all' ? 1 : -1) : 3) * n; break;
      case 'token': case 'copyTok': case 'incubate': case 'manifestDread': s += 3 * n; break;
      case 'addC': case 'bolster': s += e.who === 'self' || e.who === 'chosen' ? 2 * n : 2; break;
      case 'gain': s += g.players[pid].life < 20 ? 1 : 0.3; break;
      case 'damage': case 'destroy': case 'exile': case 'bounce': case 'counter': case 'fight': case 'bite': case 'tuck': s += 4; break;
      case 'becomeNight': s += preferNight(g, pid) ? 4 : 0.5; break;
      case 'becomeDay': s += preferNight(g, pid) ? 0.4 : 2; break;
      case 'becomeDayIfNeither': s += g.dayNight ? 0 : 2; break;
      case 'toggleDayNight': s += preferNight(g, pid) === (g.dayNight !== 'night') ? 4 : 0.4; break;
      case 'phaseOut': s += e.who === 'self' ? -1 : 3; break;
      case 'extraTurn': s += 8 * (typeof e.n === 'number' ? e.n : 1); break;
      case 'lose': s += e.pl === 'you' ? -n * (g.players[pid].life < 10 ? 2 : 0.5) : n; break;
      case 'search': case 'ret': case 'retPick': case 'look': case 'exileTop': case 'maySearch': s += 3; break;
      case 'retarget': s += 4; break;
      case 'windfall': { const mine = g.players[pid].hand.length; const opp = Math.max(0, ...g.players.filter(q => q.id !== pid && !q.lost).map(q => q.hand.length)); s += Math.max(1, (opp - mine) * 2 + 2); break; }
      case 'protAll': s += 3; break;
      case 'delayMain': s += scoreFx(g, pid, e.sub ?? [], x) + 1; break;
      case 'tokenOr': s += 3 * n; break;
      case 'gainAbil': s += 2; break;
      case 'ifDid': s += scoreFx(g, pid, e.sub ?? [], x) + scoreFx(g, pid, e.else ?? [], x); break;
      case 'pump': case 'grant': s += isMain(g) || g.step === 'blockers' ? 1 : 0.2; break;
      case 'scry': case 'surveil': case 'mill': case 'proliferate': case 'explore': s += 1; break;
      case 'may': case 'if': case 'repeat': case 'unless': s += scoreFx(g, pid, e.sub ?? [], x); break;
      case 'sac': s += e.pl === 'you' ? -3 : 3; break;
      case 'discard': s += e.pl === 'you' ? -1 : 2; break;
      case 'discardChosen': s += 4; break;
      case 'steal': s += 5; break;
      case 'prevent': {
        const inc = incomingCombat(g, pid);
        if (e.kind === 'combat' || e.kind === 'all' || e.kind === 'fromCreatures' || e.kind === 'combatYou' || e.kind === 'toYou') {
          const combat = ['attackers', 'blockers', 'firstStrike', 'damage', 'endCombat'].includes(g.step);
          if (combat && (inc >= 6 || inc >= g.players[pid].life)) s += 8;
          else if (combat && inc > 0) s += 2;
          else s -= 4;
        } else s += 1;
        break;
      }
      case 'addMana': case 'untap': case 'tap': if (e.who === 'self' || e.op === 'addMana') break; s += e.op === 'tap' ? 1 : 0.5; break;
      default: s += 0.5;
    }
  }
  return s;
}

/** Try to cast a spell with sensible X / kicker / modes / targets. */
function tryCast(g: Game, pid: number, c: Card, mandatory = false): boolean {
  const d = def(c); const p = g.players[pid];
  if (d.overload?.spell && canCast(g, pid, c, { overload: true }) && scoreFx(g, pid, d.overload.spell.effects, 0) >= 2 && castSpell(g, pid, c.uid, { overload: true })) return true;
  if (d.fuse && canCast(g, pid, c, { fuse: true })) { const fd = fusedDef(d); const fx = fd?.spell?.effects ?? []; const sc = scoreFx(g, pid, fx, 0); const one = scoreFx(g, pid, d.spell?.effects ?? [], 0) + scoreFx(g, pid, d.back?.spell?.effects ?? [], 0); if (sc >= 2 && sc + 1 >= one && castSpell(g, pid, c.uid, { fuse: true, x: d.cost.x || d.back?.cost.x ? 1 : 0 })) return true; }
  const kicked = !!d.kicker && canCast(g, pid, c, { kicked: true }) && !!planPayment(p, costOf(g, c, { kicked: true }));
  const dash = !!d.dash && canCast(g, pid, c, { dash: true }) && (g.active === pid && (g.step === 'main1' || g.step === 'beginCombat' || g.step === 'attackers')) && creatures(p).length >= 0;
  const offspring = !!d.offspring && canCast(g, pid, c, { offspring: true }) && !!planPayment(p, costOf(g, c, { offspring: true })) && manaAvailable(p) >= 2 + (d.offspring.generic ?? 0);
  const buyback = !!d.buyback && canCast(g, pid, c, { buyback: true }) && !!planPayment(p, costOf(g, c, { buyback: true })) && manaAvailable(p) >= 4;
  const miracle = !!d.miracle && canCast(g, pid, c, { miracle: true });
  const madness = !!d.madness && canCast(g, pid, c, { madness: true });
  const entwine = !!d.entwine && !!d.spell?.modes && canCast(g, pid, c, { entwine: true }) && !!planPayment(p, costOf(g, c, { entwine: true }));
  const spectacle = !!d.spectacle && canCast(g, pid, c, { spectacle: true });
  const blitz = !!d.blitz && canCast(g, pid, c, { blitz: true }) && (g.active === pid && (g.step === 'main1' || g.step === 'beginCombat' || g.step === 'attackers'));
  const freerunning = !!d.freerunning && p.freerunT === g.turn && canCast(g, pid, c, { freerunning: true });
  const emergeSac = d.emerge ? creatures(p).slice().sort((a, b) => cmc(def(b)) - cmc(def(a)))[0] : undefined;
  const emerge = !!d.emerge && !!emergeSac && canCast(g, pid, c, { emerge: true, sacs: [emergeSac.uid] });
  const bargain = !!d.bargain && p.battlefield.some(x => x.token || def(x).types.includes('Artifact') || def(x).types.includes('Enchantment')) && canCast(g, pid, c, { bargain: true });
  const cas = d.casualty !== undefined ? creatures(p).filter(x => power(g, x) >= d.casualty! && !isCommander(g, x)).sort((a,b)=>power(g,a)-power(g,b))[0] : undefined;
  const casualty = cas && canCast(g, pid, c, { casualty: d.casualty, sacs: [cas.uid] }) ? cas.uid : undefined;
  const conC = d.conspire ? creatures(p).filter(x => !x.tapped && def(x).colors.some(k => d.colors.includes(k))) : [];
  const conspire = d.conspire && conC.length >= 2 ? conC.slice(0, 2).map(x => x.uid) : undefined;
  const splice = p.hand.filter(x => x !== c && def(x).splice && isTypeOrSub(d, def(x).splice!.onto) && canCast(g, pid, c)).slice(0, 1).map(x => x.uid);

  // warp: only when we can't cast it normally and it does something on entering (or can attack right away)
  const warp = !!d.warp && p.hand.includes(c) && !canCast(g, pid, c) && canCast(g, pid, c, { warp: true }) && (hasKw(c, 'haste') || (d.triggers ?? []).some(t => t.ev === 'etb'));
  if (d.warp && p.hand.includes(c) && !canCast(g, pid, c) && !warp) return false;
  // evoke: only for the enters/leaves value when the full cost isn't affordable
  const normal = canCast(g, pid, c, { x: d.cost.x ? 1 : 0 }) || warp;
  const omni = p.hand.includes(c) && omniOn(g, pid) && canCast(g, pid, c, { omni: true });
  const surge = !!d.surge && p.spells?.turn === g.turn && p.spells.n >= 1 && canCast(g, pid, c, { surge: true });
  const free = !!d.freeCmdr && canCast(g, pid, c, { free: true, x: d.cost.x ? 1 : 0 });
  const evoke = !free && !normal && !!evokeCost(g, pid, c) && canCast(g, pid, c, { evoke: true }) && (d.triggers ?? []).some(t => t.ev === 'etb' || t.ev === 'ltb' || t.ev === 'dies');
  // web-slinging: return a tapped creature worth less than this one
  const webRet = !normal && !evoke && d.webSling && canCast(g, pid, c, { webSling: true }) ? webRets(g, pid).filter(q => !q.token && cmc(def(q)) < cmc(d)).sort((a, b) => cmc(def(a)) - cmc(def(b)))[0] : undefined;
  const exileAlt = !normal && !omni && !free && !!d.exileAlt && canCast(g, pid, c, { exileAlt: true });
  let door: number | undefined;
  if (d.room) { door = d.room.doors.findIndex((_, i) => canCast(g, pid, c, { door: i })); if (door < 0) return false; }
  const proto = !!d.prototype && !normal && canCast(g, pid, c, { prototype: true });
  const awaken = !!d.awaken && canCast(g, pid, c, { awaken: true }) && p.battlefield.some(x => isType(x, 'Land'));
  if (!free && !normal && !evoke && !webRet && !omni && !surge && !exileAlt && !dash && !miracle && !madness && !spectacle && !blitz && !freerunning && !emerge && !proto && !awaken && door === undefined) return false;
  // teamwork: tap creatures that won't attack this turn anyway
  const tw = d.teamwork !== undefined ? teamworkPick(g, pid, c) : null;
  const teamwork = !!tw && (g.active !== pid || g.step === 'main2' || tw.every(x => !canAttack(g, x, true)));
  const lx = d.extraCost?.lifeX ? Math.min(g.players[pid].life - 5, Math.max(0, ...g.players.filter(q => q.id !== pid).flatMap(q => q.battlefield.filter(b => isType(b, 'Creature')).map(b => toughness(g, b))))) : 0;
  const x = d.cost.x ? maxX(g, pid, c, { kicked }) : lx;
  if ((d.cost.x || d.extraCost?.lifeX) && x < 1) return false;
  let modes: number[] | undefined; let fx = d.spell?.effects ?? [];
  let slots = kicked && d.kickerTslots ? d.kickerTslots : spellSlots(d); let active = slots.map((_, i) => i);
  let dense = false;
  if (d.spell?.modes) { modes = chooseModes(g, pid, { ...d.spell.modes, max: modesMax(g, pid, d.spell.modes, { teamwork }) }, c.uid); if (modes.length < d.spell.modes.min) return false; if (d.spree) { while (modes.length > 1 && !planPayment(p, costOf(g, c, { modes, x }))) modes = modes.slice(0, -1); } if (d.spell.modes.repeat) { const all = d.spell.modes.list.flatMap(md => md.tslots ?? []); slots = []; for (const i of modes) slots.push(...modeRange(d.spell.modes, i).map(j => all[j])); active = slots.map((_, i) => i); dense = true; } else active = modes.flatMap(i => modeRange(d.spell!.modes!, i)); fx = modes.flatMap(i => d.spell!.modes!.list[i].effects); }
  if (!isPermanentCard(d) && scoreFx(g, pid, fx, x) <= 0 && !mandatory) return false;
  let targets: (Target | undefined)[] = [];
  if (active.length) {
    const aura = d.aura && isPermanentCard(d);
    const ts = chooseTargets(g, pid, active.map(i => aura ? { ...slots[i], harm: !!d.aura!.harm } : slots[i]), fx, mandatory, c.uid, x); if (!ts) return false;
    if (!aura && fx.some(e => HARMFUL.includes(e.op)) && ts.every(t => !t || ownerOfT(g, t) === pid) && !mandatory) return false;
    targets = dense ? ts : slots.map(() => undefined); if (!dense) active.forEach((i, k) => (targets[i] = ts[k]));
  }
  const orPay = !!d.costOr && !p.battlefield.some(q => q !== c && isType(q, 'Creature') && def(q).legendary && !isCommander(g, q));
  let replicate = 0;
  if (spellReplicate(g, pid, d) && door === undefined) { while (replicate < 8 && canCast(g, pid, c, { kicked, warp, x, evoke, webSling: !!webRet, omni, surge: surge && !omni && !normal, exileAlt, replicate: replicate + 1 })) replicate++; if (replicate > 2) replicate = 2; }
  let squad = 0;
  if (d.squad) { while (squad < 8 && canCast(g, pid, c, { kicked, warp, x, evoke, webSling: !!webRet, omni, surge: surge && !omni && !normal, exileAlt, door, replicate, squad: squad + 1 })) squad++; if (squad > 2) squad = 2; }
  if (awaken && d.awaken) {
    const land = p.battlefield.filter(x => isType(x, 'Land')).sort((a, b) => (a.tapped ? 0 : 1) - (b.tapped ? 0 : 1))[0];
    if (land) targets = [...targets, { card: land.uid }];
  }
  return castSpell(g, pid, c.uid, { targets, modes, x: omni ? 0 : x, kicked, dash: dash && !normal, offspring, buyback, miracle, madness, entwine, spectacle, blitz: blitz && !normal, freerunning: freerunning && !normal, emerge: emerge && !normal, sacs: emerge && !normal && emergeSac ? [emergeSac.uid] : (casualty !== undefined ? [casualty] : undefined), bargain, casualty: casualty !== undefined ? d.casualty : undefined, conspire, splice: splice.length ? splice : undefined, warp, free: free && !omni, omni, surge: surge && !omni && !normal, orPay, evoke, webSling: !!webRet, webRet: webRet?.uid, teamwork: teamwork ? tw!.map(q => q.uid) : undefined, exileAlt, door, replicate: replicate || undefined, squad: squad || undefined, gift: def(c).gift ? (g.players.find(q => q.id !== pid && !q.lost)?.id ?? false) : undefined, prototype: proto && !normal, awaken: !!(awaken && (!normal || (d.awaken && cmc(d) > (d.awaken.cost.generic ?? 0) + 2))) });
}
const isCounter = (d: CardDef) => !!(d.spell?.effects.some(e => e.op === 'counter' || (e.op === 'unless' && e.sub?.some(s => s.op === 'counter'))));
const isPump = (d: CardDef) => !!d.spell?.effects.some(e => e.op === 'pump') && !d.spell.effects.some(e => HARMFUL.includes(e.op));

/** Should we counter the top stack item? */
function isThreat(g: Game, pid: number, top: Game['stack'][number]) {
  if (top.kind !== 'spell' || top.controller === pid) return false;
  const d = def(top.card!);
  if (isCommander(g, top.card!) || (isPermanentCard(d) && cmc(d) >= 4)) return true;
  if ((top.targets ?? [top.target]).some(t => t && ownerOfT(g, t) === pid)) return true;
  if (d.static || d.statics?.length || d.triggers?.some(t => t.on === 'upkeep' || t.ev === 'upkeep')) return true;
  return cmc(d) >= 5;
}

/** Decide whether (and how) to activate ability i of c now. */
/** How much damage opponents could swing at this walker next turn. */
function walkerThreat(g: Game, w: Card) { return Math.max(0, ...opponents(g, w.owner).map(o => creatures(o).filter(c => !hasKw(c, 'defender')).reduce((s, c) => s + Math.max(0, power(g, c)), 0))); }
function tryActivate(g: Game, pid: number, c: Card, i: number, a: ActAbility, phase: 'main' | 'eot' | 'combat'): boolean {
  if (a.manaAb || !canActivate(g, pid, c, i)) return false;
  const uk = `${g.turn}:${c.uid}:${i}`; if ((USED.get(uk) ?? 0) >= 2) return false;
  if (USED.size > 500) USED.clear();
  const p = g.players[pid];
  const lands = p.battlefield.filter(x => isType(x, 'Land')).length;
  // costs we don't like paying casually
  if (a.sac && !a.zone && isType(c, 'Creature') && !c.token && !a.effects.some(e => e.op === 'search')) return false;
  if (a.life && p.life - a.life < 12) return false;
  if (a.sacF && !a.sacF.f.types?.includes('Land')) { const fodder = p.battlefield.filter(x => x !== c && x.token); if (fodder.length < a.sacF.n) return false; }
  if (a.discard && p.hand.length < 4 && !a.zone) return false;
  if (a.zone === 'hand') { // cycling & co.: only when the card is dead weight
    const dead = isType(c, 'Land') ? lands >= 6 : cmc(def(c)) > lands + 3; if (!dead || phase !== 'eot') return false;
  }
  if (a.tap && isType(c, 'Creature') && phase === 'main' && g.step === 'main1' && canAttack(g, c, true) && power(g, c) >= 2 && !a.effects.some(e => e.op === 'token' || e.op === 'copyTok' || e.op === 'encore')) return false;
  if (a.equip) { if (c.attachedTo !== undefined && locate(g, c.attachedTo)?.c.owner === pid) return false; const host = (a.tslots ?? []).length ? chooseTargets(g, pid, a.tslots!, [], false, c.uid)?.[0] : undefined; if (!host) return false; USED.set(uk, 9); return activate(g, pid, c.uid, i, { targets: [host] }); }
  if (a.crew !== undefined) {
    // crew / saddle: only before attacking, with creatures that wouldn't attack anyway (or are much weaker than the vehicle)
    if (phase !== 'main' || g.step !== 'main1' || c.sick || hasKw(c, 'defender') || (a.effects.some(e => e.op === 'crewed') && isType(c, 'Creature')) || (a.effects.some(e => e.op === 'saddled') && c.saddled === g.turn)) return false;
    const picks = crewPick(g, pid, c, a.crew); if (!picks) return false;
    const idle = picks.every(x => !canAttack(g, x, true) || power(g, x) < 1); const weak = picks.reduce((t, x) => t + power(g, x), 0) < (def(c).power ?? 0);
    if (!idle && !weak) return false;
    const done = activate(g, pid, c.uid, i, { crew: picks.map(x => x.uid) }); if (done) USED.set(uk, 9); return done;
  }
  if (a.station) {
    if (g.step !== 'main2' || (def(c).stationAt !== undefined && ctr(c, 'charge') >= def(c).stationAt!)) return false;
    const done = activate(g, pid, c.uid, i, {}); if (done) USED.set(uk, 9); return done;
  }
  let modes: number[] | undefined; let fx = a.effects; const slots = abilitySlots(a); let active = slots.map((_, k) => k);
  if (a.modes) { modes = chooseModes(g, pid, a.modes, c.uid); active = modes.flatMap(k => modeRange(a.modes!, k)); fx = modes.flatMap(k => a.modes!.list[k].effects); }
  const loy = ctr(c, 'loyalty'); const x = a.loyX ? Math.max(1, loy - 1) : a.mana?.x ? maxX(g, pid, c, { abil: a.mana, exclude: a.tap ? c.uid : undefined }) : a.sacX ? g.players[pid].battlefield.filter(x => x.uid !== c.uid && isType(x, 'Artifact') && isTypeOrSub(def(x), 'Treasure')).length : 0;
  if (a.mana?.x && !a.loyX && x < 1) return false;
  let sc = scoreFx(g, pid, fx, x);
  if (a.loyalty !== undefined) {
    // planeswalkers: tick up when threatened, use minus for removal/value, fire the ultimate when it's safe
    const threat = walkerThreat(g, c); const cost = a.loyX ? -x : a.loyalty; const after = loy + cost;
    const best = abilitiesOf(g, c).map((b, j) => ({ b, j })).filter(({ b, j }) => b.loyalty !== undefined && j !== i && canActivate(g, pid, c, j));
    if (cost >= 0) sc += threat >= loy ? 5 : 2;
    else {
      if (after < 1 && sc < 8) return false; // don't throw the walker away for little
      if (threat >= after && after > 0 && sc < 5 && best.some(({ b }) => (b.loyalty ?? 0) >= 0)) return false; // threatened: prefer ticking up
      if (cost <= -6) sc += threat < after ? 8 : 2; // ultimate
    }
  }
  if ((a.mana?.E ?? 0) > 0 && sc > 0) sc += 2; // spend energy on cheap, high-value activations
  if (sc <= 0) return false;
  if (fx.every(e => e.op === 'pump' || e.op === 'grant') && phase !== 'combat' && a.loyalty === undefined) return false;
  let targets: (Target | undefined)[] = [];
  if (active.length) {
    const ts = chooseTargets(g, pid, active.map(k => slots[k]), fx, false, c.uid, x); if (!ts) return false;
    if (fx.some(e => HARMFUL.includes(e.op)) && ts.every(t => !t || ownerOfT(g, t) === pid)) return false;
    targets = slots.map(() => undefined); active.forEach((k, j) => (targets[k] = ts[j]));
  }
  const done = activate(g, pid, c.uid, i, { targets, modes, x }); if (done) USED.set(uk, (USED.get(uk) ?? 0) + 1); return done;
}
const USED = new Map<string, number>();
function useAbilities(g: Game, pid: number, phase: 'main' | 'eot' | 'combat'): boolean {
  const p = g.players[pid];
  for (const c of [...p.battlefield, ...p.hand, ...p.graveyard]) {
    const abs = abilitiesOf(g, c);
    const order = abs.map((_, i) => i);
    if ((p.energy ?? 0) > 0) order.sort((i, j) => ((abs[j].mana?.E ?? 0) > 0 ? 1 : 0) - ((abs[i].mana?.E ?? 0) > 0 ? 1 : 0) || (abs[i].mana?.generic ?? 0) - (abs[j].mana?.generic ?? 0));
    for (const i of order) if (tryActivate(g, pid, c, i, abs[i], phase)) return true;
  }
  return false;
}

/** Main-phase plan: land, then best spells, then useful abilities. Returns true if it did something. */
function mainPhase(g: Game, pid: number): boolean {
  const p = g.players[pid];
  const lands = p.hand.filter(c => canPlayLand(g, pid, c));
  if (lands.length) {
    const need = (col: string) => p.hand.filter(c => (def(c).cost as unknown as Record<string, number>)[col]).length;
    const snw = p.battlefield.some(c => /strange new worlds|differently named lands/i.test(def(c).text ?? ''));
    const named = new Set(p.battlefield.filter(c => isType(c, 'Land')).map(c => def(c).name));
    const score = (c: Card) => (def(c).mana?.[0].add ?? []).reduce((s, m) => s + (m === 'IDENTITY' || m === 'ANY' ? 10 : m.split('|').reduce((x, k) => Math.max(x, need(k)), 0)), 0) - (def(c).etbTapped ? 1 : 0) + (snw && !named.has(def(c).name) ? 20 : 0);
    return playLand(g, pid, lands.sort((a, b) => score(b) - score(a))[0].uid);
  }
  { const mdfcLand = p.hand.find(c => canPlayLand(g, pid, c, true) && (!canCast(g, pid, c) || p.battlefield.filter(x => isType(x, 'Land')).length < 6)); if (mdfcLand && playLand(g, pid, mdfcLand.uid, true)) return true; }
  // adventures first (the creature stays available from exile); modal DFC / split back faces when the front can't be cast
  for (const c of p.hand) {
    if (!backCastable(g, pid, c) || !canCast(g, pid, c, { back: true })) continue;
    if (!def(c).back?.adventure && !def(c).split && canCast(g, pid, c)) continue;
    flipFace(c); if (tryCast(g, pid, c)) return true; frontFace(c);
  }
  // aftermath: the back half is only castable from the graveyard
  for (const c of p.graveyard) {
    if (!backCastable(g, pid, c) || !canCast(g, pid, c, { back: true })) continue;
    flipFace(c); if (tryCast(g, pid, c)) return true; frontFace(c);
  }
  const opts = [...p.hand, ...p.command, ...p.graveyard, ...p.exile].filter(c => castZone(g, pid, c) && (canCast(g, pid, c, { x: def(c).cost.x ? 1 : 0 }) || canCast(g, pid, c, { evoke: true }) || canCast(g, pid, c, { free: true }) || canCast(g, pid, c, { webSling: true })) && !isCounter(def(c)) && !isPump(def(c)))
    .sort((a, b) => (def(b).mana ? 100 : 0) + cmc(def(b)) - ((def(a).mana ? 100 : 0) + cmc(def(a))));
  for (const c of opts) if (tryCast(g, pid, c)) return true;
  if (useAbilities(g, pid, 'main')) return true;
  for (const c of p.battlefield) { const rm = def(c).room; if (!rm) continue; for (let i = 0; i < rm.doors.length; i++) if (canUnlockDoor(g, pid, c, i) && unlockDoor(g, pid, c.uid, i)) return true; }
  if (g.step === 'main2') { const f = p.hand.find(c => canForetell(g, pid, c)); if (f && foretell(g, pid, f.uid)) return true; const pl = p.hand.find(c => canPlot(g, pid, c) && !canCast(g, pid, c)); if (pl && plot(g, pid, pl.uid)) return true; }
  else for (const c of p.battlefield) { const abs = abilitiesOf(g, c); for (let i = 0; i < abs.length; i++) if ((abs[i].loyalty !== undefined || abs[i].equip || abs[i].crew !== undefined) && tryActivate(g, pid, c, i, abs[i], 'main')) return true; }
  return false;
}
/** Combat tricks after blocks: pump a creature so it survives or wins its fight. */
function combatTrick(g: Game, pid: number): boolean {
  const p = g.players[pid]; const pumps = p.hand.filter(c => isPump(def(c)) && canCast(g, pid, c)); if (!pumps.length) return false;
  const mine = p.battlefield.filter(c => c.attacking !== undefined || c.blocking !== undefined);
  for (const c of mine) {
    const foes = c.attacking !== undefined ? (c.blockedBy ?? []).map(u => findCard(g, u)).filter(Boolean) as Card[] : [findCard(g, c.blocking!)].filter(Boolean) as Card[];
    if (!foes.length) continue;
    const incoming = foes.reduce((s, f) => s + power(g, f), 0); const dies = incoming >= toughness(g, c) - c.damage && !foes.some(f => hasKw(f, 'deathtouch'));
    if (!dies) continue;
    const pump = pumps.find(x => incoming < toughness(g, c) - c.damage + num(def(x).spell!.effects.find(e => e.op === 'pump')?.m));
    if (pump && value(g, c) >= 4 && castSpell(g, pid, pump.uid, { targets: [{ card: c.uid }] })) return true;
  }
  return false;
}
/** Respond to burn aimed at our creature with a pump if that saves it. */
function savePump(g: Game, pid: number): boolean {
  const top = g.stack[g.stack.length - 1]; if (!top || top.controller === pid || top.target?.card === undefined) return false;
  const c = findCard(g, top.target.card); if (!c || c.owner !== pid) return false;
  const n = num(top.effects.find(e => e.op === 'damage')?.n, top.x); if (!n) return false;
  const pump = g.players[pid].hand.find(x => isPump(def(x)) && canCast(g, pid, x) && toughness(g, c) - c.damage + num(def(x).spell!.effects.find(e => e.op === 'pump')?.m) > n);
  return !!pump && value(g, c) >= 4 && castSpell(g, pid, pump.uid, { targets: [{ card: c.uid }] });
}

/** Sneak: swap a weak unblocked attacker for a better creature that enters tapped and attacking. */
function sneak(g: Game, pid: number): boolean {
  const rets = sneakRets(g, pid); if (!rets.length) return false;
  const ret = [...rets].sort((a, b) => value(g, a) - value(g, b))[0];
  for (const c of g.players[pid].hand) { const d = def(c); if (!d.sneak || !canCast(g, pid, c, { sneak: true }) || (d.power ?? 0) <= power(g, ret)) continue;
    const slots = spellSlots(d); if (slots.length) continue;
    if (castSpell(g, pid, c.uid, { sneak: true, sneakRet: ret.uid })) return true; }
  return false;
}
function ninjutsuAI(g: Game, pid: number): boolean {
  const rets = sneakRets(g, pid); if (!rets.length) return false;
  const ret = [...rets].sort((a, b) => power(g, a) - power(g, b))[0];
  for (const c of g.players[pid].hand) {
    if (!canNinjutsu(g, pid, c)) continue;
    if ((def(c).power ?? 0) <= power(g, ret)) continue;
    if (ninjutsu(g, pid, c.uid, ret.uid)) return true;
  }
  return false;
}
function incomingCombat(g: Game, pid: number): number {
  return attackers(g).filter(a => a.attacking === pid && !(a.blockedBy ?? []).length).reduce((s, a) => s + power(g, a), 0)
    + attackers(g).filter(a => a.attacking === pid).reduce((s, a) => {
      const blk = (a.blockedBy ?? []).map(u => findCard(g, u)).filter(Boolean) as Card[];
      if (!blk.length) return s;
      return s + Math.max(0, power(g, a) - blk.reduce((t, b) => t + toughness(g, b), 0));
    }, 0);
}
function tryFog(g: Game, pid: number): boolean {
  const inc = incomingCombat(g, pid);
  if (inc < 4 && inc < g.players[pid].life) return false;
  const fog = g.players[pid].hand.find(c => (def(c).spell?.effects ?? []).some(e => e.op === 'prevent' && (e.kind === 'combat' || e.kind === 'all' || e.kind === 'fromCreatures' || e.kind === 'combatYou' || e.kind === 'toYou')) && canCast(g, pid, c));
  return !!fog && tryCast(g, pid, fog, true);
}
/** The AI has priority: do at most one thing, or pass. */
export function aiPriority(g: Game, pid: number) {
  const p = g.players[pid]; const top = g.stack[g.stack.length - 1];
  if (top) {
    if (isThreat(g, pid, top)) {
      const ctr = p.hand.find(c => isCounter(def(c)) && (canCast(g, pid, c) || canCast(g, pid, c, { free: true })));
      if (ctr && tryCast(g, pid, ctr, true)) return;
    }
    if (savePump(g, pid)) return;
    pass(g, pid); return;
  }
  if (g.active === pid && isMain(g) && mainPhase(g, pid)) return;
  if (g.step === 'blockers' && g.active === pid && sneak(g, pid)) return;
  if (g.step === 'blockers' && g.active === pid && ninjutsuAI(g, pid)) return;
  if ((g.step === 'attackers' || g.step === 'blockers' || g.step === 'damage' || g.step === 'firstStrike' || g.step === 'endCombat') && tryFog(g, pid)) return;
  if (g.step === 'blockers' && (combatTrick(g, pid) || (p.battlefield.some(c => c.attacking !== undefined || c.blocking !== undefined) && useAbilities(g, pid, 'combat')))) return;
  // End of an opponent's turn (right before ours): use instants and abilities.
  if (g.step === 'end' && g.active !== pid && nextAlive(g, g.active) === pid) {
    if (useAbilities(g, pid, 'eot')) return;
    for (const c of p.hand) { const d = def(c); if (instantSpeed(d) && !isCounter(d) && !isPump(d) && canCast(g, pid, c) && tryCast(g, pid, c)) return; }
  }
  pass(g, pid);
}

/** Attack the most vulnerable opponent where the attacker won't simply die; hold back defenders when threatened. */
export function aiAttack(g: Game, pid: number) {
  const p = g.players[pid]; const opp = opponents(g, pid);
  const threat = Math.max(0, ...opp.map(o => boardPower(g, o)));
  let elig = creatures(p).filter(c => canAttack(g, c)).sort((a, b) => power(g, b) - power(g, a));
  const forced = (c: Card) => !!def(c).mustAttack || isGoaded(g, c) || hasKw(c, '_mustattack');
  if (p.life <= threat * 1.5) { const keep = Math.ceil(elig.filter(c => !hasKw(c, 'vigilance')).length / 2); elig = elig.filter((c, i) => hasKw(c, 'vigilance') || forced(c) || i < elig.length - keep); }
  const plan: { uid: number; defender: number; pw?: number }[] = []; const onW: Record<number, number> = {};
  for (const c of elig) {
    const pw = power(g, c), tg = toughness(g, c);
    const gb = goadBy(g, c); const cands = gb !== undefined ? opp.filter(o => o.id !== gb) : opp; const pool = cands.length ? cands : opp;
    const battlefront = p.battlefield.some(s => /battlefront|opponents you attacked/i.test(def(s).text ?? ''));
    if (!forced(c) && (pw <= 0 || (def(c).mana && pw <= 1))) continue; // keep mana dorks home
    const safe = pool.filter(o => {
      const bl = creatures(o).filter(b => !b.tapped && canBlock(g, b, c));
      if (hasKw(c, 'menace') && bl.length < 2) return true;
      return !bl.some(b => (power(g, b) >= tg || hasKw(b, 'deathtouch')) && !(pw >= toughness(g, b) && value(g, b) >= value(g, c)));
    });
    const choice = safe.length ? safe : forced(c) ? pool : [];
    if (!choice.length) continue;
    choice.sort((a, b) => (battlefront ? ((plan.some(x => x.defender === a.id) ? 1 : 0) - (plan.some(x => x.defender === b.id) ? 1 : 0)) : 0) || (a.life - b.life) - (boardPower(g, a) - boardPower(g, b)) * 0.3);
    // go after opposing planeswalkers when it kills one (or the walker is close to its ultimate)
    const ws = choice.flatMap(o => o.battlefield.filter(w => isType(w, 'Planeswalker') && !isType(w, 'Creature')).map(w => ({ o, w, left: ctr(w, 'loyalty') - (onW[w.uid] ?? 0) })))
      .filter(x => x.left > 0 && (x.left <= pw || ctr(x.w, 'loyalty') >= 5 || x.o.life > 20)).sort((a, b) => (a.left <= pw ? 0 : 1) - (b.left <= pw ? 0 : 1) || b.left - a.left);
    if (ws.length && !(choice[0].life <= pw)) { onW[ws[0].w.uid] = (onW[ws[0].w.uid] ?? 0) + pw; plan.push({ uid: c.uid, defender: ws[0].o.id, pw: ws[0].w.uid }); continue; }
    plan.push({ uid: c.uid, defender: choice[0].id });
  }
  if (!declareAttackers(g, pid, plan)) declareAttackers(g, pid, plan.filter(x => forced(findCard(g, x.uid)!)));
}

/** Block to survive; otherwise take favorable blocks. */
export function aiBlock(g: Game, pid: number) {
  const p = g.players[pid]; const inc = attackers(g).filter(a => a.attacking === pid).sort((a, b) => power(g, b) - power(g, a));
  let incoming = inc.filter(a => a.atkPw === undefined).reduce((s, a) => s + power(g, a), 0); const used = new Set<number>(); const plan: { blocker: number; attacker: number }[] = [];
  const cmdLethal = (a: Card) => isCommander(g, a) && (p.cmdDamage[cmdKey(g, a)] || 0) + power(g, a) >= 21;
  for (const a of inc) {
    const ap = power(g, a), at = toughness(g, a);
    const bl = creatures(p).filter(b => !used.has(b.uid) && canBlock(g, b, a)).sort((x, y) => value(g, x) - value(g, y));
    const wk = a.atkPw !== undefined ? findCard(g, a.atkPw) : undefined;
    const desperate = (!wk && incoming >= p.life) || cmdLethal(a) || (!!wk && ap >= ctr(wk, 'loyalty'));
    if (hasKw(a, 'menace')) {
      if (desperate && bl.length >= 2) { for (const b of bl.slice(0, 2)) { used.add(b.uid); plan.push({ blocker: b.uid, attacker: a.uid }); } incoming -= ap; }
      continue;
    }
    const good = bl.find(b => (toughness(g, b) > ap && !hasKw(a, 'deathtouch')) || ((power(g, b) >= at || hasKw(b, 'deathtouch')) && value(g, b) <= value(g, a)));
    const pick = good ?? (desperate ? bl[0] : undefined);
    if (pick) { used.add(pick.uid); plan.push({ blocker: pick.uid, attacker: a.uid }); if (!hasKw(a, 'trample') && !wk) incoming -= ap; }
  }
  declareBlockers(g, pid, plan);
}
