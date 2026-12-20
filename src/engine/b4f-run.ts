/** Runtime bodies for Popular Batch 4f scripts (kinds prefixed 'b4f:'). Replay-safe via api.once / api.ask. */
import type { FrcApi } from './frc';
import {
  CARDS, addCounters, addDelayed, canBeAttackedPw, castNowStep, changeControl, checkState, cmc, createToken, ctr, ctl, dealDamage, def, destroy, discardCard,
  draw, exileCard, findCard, gainLife, hasKw, isCommander, isType, isTypeOrSub, layer, locate, log, loseLife, moveCard, nextTs, opponents, pay, planPayment,
  power, rand, sacrifice, shuffle, subtypes, toughness, emit,
} from './engine';
import type { CE } from './engine';
import type { Card, Game, Target } from './engine';
import type { CardDef, TokenSpec } from './types';

const nm = (c: { id: string }) => def(c).name;
const CW: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
const all = (g: Game) => g.players.flatMap(p => p.battlefield);
const tgt = (api: FrcApi, i = 0): Target | undefined => api.ctx.item.targets?.[i] ?? (i === 0 ? api.ctx.item.target : undefined);
const tgtCard = (api: FrcApi, i = 0): Card | undefined => { const t = tgt(api, i); return t?.card !== undefined ? findCard(g0(api), t.card) : undefined; };
const g0 = (api: FrcApi) => api.g;
const yes = (api: FrcApi, k: string, pid: number, text: string) => api.ask<boolean>(api.key + k, { pid, kind: 'may', text });
const pick = (api: FrcApi, k: string, pid: number, cards: Card[], min: number, max: number, zone: string, text: string): Card[] => {
  if (!cards.length || max <= 0) return [];
  const a = api.ask<number[]>(api.key + k, { pid, kind: 'pick', cards, min, max, zone, text });
  return a.map(u => cards.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, max);
};
const choose = (api: FrcApi, k: string, pid: number, options: string[], text: string) => options.length === 1 ? options[0] : api.ask<string>(api.key + k, { pid, kind: 'color', options, text });
const ownerOf = (c: Card) => c.realOwner ?? c.owner;
const isPerm = (c: Card) => ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle'].some(t => isType(c, t));
const bf = (g: Game, pid: number) => g.players[pid].battlefield;
const creaturesOf = (g: Game, pid: number) => bf(g, pid).filter(c => isType(c, 'Creature'));
const src = (api: FrcApi) => findCard(api.g, api.ctx.item.sourceUid) ?? locate(api.g, api.ctx.item.sourceUid)?.c;
const ev = (api: FrcApi) => api.ctx.item.evCard;
const evs = (api: FrcApi): Card[] => (api.ctx.item as { evCards?: Card[] }).evCards ?? (api.ctx.item.evCard ? [api.ctx.item.evCard] : []);
const pname = (g: Game, pid: number) => g.players[pid].name;
const you = (g: Game, pid: number) => pid === 0 && g.players[0].human ? 'You' : pname(g, pid);

/** mill N cards of pid (library top is the end of the array) */
function mill(g: Game, pid: number, n: number) {
  const p = g.players[pid]; const cs = p.library.splice(Math.max(0, p.library.length - n), n).reverse();
  for (const c of cs) p.graveyard.push(c);
  if (cs.length) log(g, `${p.name} mills ${cs.length}: ${cs.map(nm).join(', ')}.`);
  return cs;
}
const G = (globalThis as unknown as { __b4fGame?: Game });
function b4fCurrentGame(): Game { return G.__b4fGame!; }
void b4fCurrentGame;

/** Double a creature's power (CR 701.10a): +X/+0 where X is its power. */
function doublePower(g: Game, c: Card, tough = false) { const p = power(g, c); const t = tough ? toughness(g, c) : 0; c.pp += p; c.pt += t; }
const ferocious = (g: Game, pid: number) => creaturesOf(g, pid).some(c => power(g, c) >= 4);

const CAT: TokenSpec = { name: 'Cat', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Cat'] };
const SOLDIER: TokenSpec = { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] };
const ELEPHANT: TokenSpec = { name: 'Elephant', p: 3, t: 3, colors: ['G'], types: ['Creature'], sub: ['Elephant'] };
const GNOME: TokenSpec = { name: 'Gnome', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Gnome'] };
const WURM_DT: TokenSpec = { name: 'Phyrexian Wurm', p: 3, t: 3, colors: [], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Wurm'], kws: ['deathtouch'] };
const WURM_LL: TokenSpec = { name: 'Phyrexian Wurm', p: 3, t: 3, colors: [], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Wurm'], kws: ['lifelink'] };
const VAMPIRE: TokenSpec = { name: 'Vampire', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Vampire'], kws: ['lifelink'] };

function delayed(g: Game, api: FrcApi, label: string, effects: import('./types').Effect[], evCard?: Card) {
  addDelayed(g, api.ctx, { at: 'endStep', label, effects, evCard });
}
const S = (kind: string, extra: Record<string, unknown> = {}) => ({ op: 'script', kind: 'b4f:' + kind, ...extra }) as import('./types').Effect;

/** token copy of t (Ocelot Pride) */
function copyToken(g: Game, pid: number, t: Card): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t);
  const d: CardDef = { ...base, id: `${base.id}#b4f${g.nextUid++}` };
  CARDS[d.id] = d;
  const c = createToken(g, pid, d.id);
  c.copyOfUid = t.uid;
  return c;
}

/** defender choice for a token that enters tapped and attacking (CR 508.4) */
function chooseDefender(api: FrcApi, k: string, tok: Card) {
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
  switch (kind) {
    // ---------------- ETB / dies ----------------
    case 'gearhulk': { // you may destroy another target creature. If a creature is destroyed this way, you gain life equal to its toughness.
      const c = tgtCard(api); if (!c) return true;
      once('x', () => { const l = locate(g, c.uid); const t = c.lki?.t ?? toughness(g, c); let ok = destroy(g, c); const after = locate(g, c.uid); ok = ok && !!l && l.zone === 'battlefield' && !!after && after.zone === 'graveyard'; if (ok && t > 0) gainLife(g, me, t); if (ok) log(g, `Noxious Gearhulk: ${pname(g, me)} gains ${Math.max(0, t)} life.`); });
      return true;
    }
    case 'portal': {
      const u = tgt(api)?.card; const c = u !== undefined ? locate(g, u)?.c : undefined;
      once('x', () => { if (!c || locate(g, c.uid)?.zone !== 'graveyard') return; moveCard(g, c, 'battlefield', { ctl: me }); const b = findCard(g, c.uid); if (b) { (g.ces ??= []).push({ ts: nextTs(g), uid: b.uid, until: 'perm', by: me, addSub: ['Phyrexian'] } as CE); layer(g); log(g, `${nm(b)} returns under ${pname(g, me)}'s control and is a Phyrexian in addition to its other types.`); } });
      return true;
    }
    case 'wurmcoil': once('x', () => { createToken(g, me, WURM_DT); createToken(g, me, WURM_LL); log(g, 'Wurmcoil Engine: two 3/3 Phyrexian Wurm tokens.'); }); return true;
    case 'amulets': { // Whenever a permanent you control enters tapped, untap it.
      const c = ev(api); if (!c) return true; const b = findCard(g, c.uid);
      once('x', () => { if (b && b.etbWasTapped && b.tapped && ctl(b) === me) { b.tapped = false; log(g, `Amulet of Vigor untaps ${nm(b)}.`); } });
      return true;
    }
    case 'slasherDies': { // if it had no counters on it, return it tapped with two stun counters
      const c = locate(g, item.sourceUid)?.c; if (!c) return true;
      if (Object.values(c.lastCtrs ?? {}).some(n => n > 0)) return true;
      once('x', () => { const l = locate(g, c.uid); if (!l || l.zone !== 'graveyard') return; moveCard(g, c, 'battlefield', { tapped: true, ctl: ownerOf(c) }); if (findCard(g, c.uid)) addCounters(g, c, 'stun', 2); log(g, `${nm(c)} returns tapped with two stun counters.`); });
      return true;
    }
    case 'wanEtb': once('x', () => { const x = item.x ?? src(api)?.x ?? 0; const c = findCard(g, item.sourceUid); if (c && x > 0) addCounters(g, c, '+1/+1', x); const d = Math.floor(x / 2); if (d > 0) draw(g, me, d); log(g, `Wan Shi Tong enters with ${x} +1/+1 counters and draws ${d}.`); }); return true;
    case 'wanSearch': once('x', () => { const c = findCard(g, item.sourceUid); if (c) addCounters(g, c, '+1/+1', 1); draw(g, me, 1); }); return true;
    case 'kozilekCast': once('x', () => { const n = 7 - P.hand.length; if (n > 0) draw(g, me, n); }); return true;
    case 'archway': { // return a land you control; if another Desert was returned, surveil 1
      const lands = bf(g, me).filter(c => isType(c, 'Land'));
      if (!lands.length) return true;
      const c = pick(api, ':l', me, lands, 1, 1, 'battlefield', "Arid Archway: return a land you control to its owner's hand.")[0];
      if (!c) return true;
      const desert = isTypeOrSub(def(c), 'Desert') && c.uid !== item.sourceUid;
      once('x', () => { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to its owner's hand.`); });
      if (desert) surveil1(api);
      return true;
    }
    case 'mantle': { // return any number of target Aura and/or Equipment cards from your graveyard attached to enchanted creature
      const s = findCard(g, item.sourceUid); const host = s?.attachedTo !== undefined ? findCard(g, s.attachedTo) : undefined;
      const ts = (item.targets ?? []).map(t => t?.card).filter((u): u is number => u !== undefined);
      once('x', () => {
        if (!host) return;
        for (const u of ts) { const c = P.graveyard.find(x => x.uid === u); if (!c) continue; moveCard(g, c, 'battlefield', { ctl: me }); const nb = findCard(g, c.uid); if (nb) nb.attachedTo = host.uid; log(g, `${nm(c)} returns attached to ${nm(host)}.`); }
      });
      return true;
    }
    case 'terastodon': {
      const ts = (item.targets ?? []).map(t => t?.card !== undefined ? findCard(g, t.card) : undefined).filter((c): c is Card => !!c);
      once('x', () => {
        const done: { ctl: number }[] = [];
        for (const c of ts) { const who = ctl(c); const ok = destroy(g, c); const l = locate(g, c.uid); if (ok && (!l || l.zone === 'graveyard') && !c.token) done.push({ ctl: who }); else if (ok && c.token && l?.zone !== 'exile') done.push({ ctl: who }); }
        for (const d of done) createToken(g, d.ctl, ELEPHANT);
      });
      return true;
    }
    case 'kodama': { // you may put a permanent card with equal or lesser mana value from your hand onto the battlefield
      const e = ev(api); if (!e || e.kodamaBy === item.sourceUid) return true;
      const mv = cmc(def(e));
      const opts = P.hand.filter(c => isPerm(c) && cmc(def(c)) <= mv);
      if (!opts.length) return true;
      if (!yes(api, ':m', me, `Kodama of the East Tree: put a permanent card with mana value ${mv} or less from your hand onto the battlefield?`)) return true;
      const c = pick(api, ':p', me, opts, 1, 1, 'hand', `Kodama of the East Tree: choose a permanent card with mana value ${mv} or less.`)[0];
      if (!c) return true;
      once('x', () => { P.hand = P.hand.filter(x => x !== c); c.kodamaBy = item.sourceUid; moveCard(g, c, 'battlefield', { ctl: me }); log(g, `Kodama of the East Tree puts ${nm(c)} onto the battlefield.`); });
      return true;
    }
    case 'cityLand': once('x', () => { const c = findCard(g, item.sourceUid); if (c && ev(api)?.uid !== c.uid) { log(g, `${pname(g, me)} sacrifices City of Traitors.`); sacrifice(g, c); } }); return true;
    case 'valakut': { // may deal 3 to any target; target chosen on the stack (optional)
      const m = ev(api); if (!m || !isTypeOrSub(def(m), 'Mountain')) return true;
      if (bf(g, me).filter(c => c.uid !== m.uid && isTypeOrSub(def(c), 'Mountain')).length < 5) return true;
      const t = tgt(api); if (!t) return true;
      if (!yes(api, ':m', me, 'Valakut, the Molten Pinnacle: deal 3 damage to the target?')) return true;
      once('x', () => { const s = findCard(g, item.sourceUid); if (t.card !== undefined) { const c = findCard(g, t.card); if (c) dealDamage(g, item.sourceId, s, { card: c }, 3); } else if (t.player !== undefined) dealDamage(g, item.sourceId, s, { player: t.player }, 3); });
      return true;
    }
    case 'rumor': {
      const s = src(api) as (Card & { rumorT?: number; rumorN?: number }) | undefined;
      once('x', () => {
        if (!s) return;
        const n = s.rumorT === g.turn ? (s.rumorN ?? 0) + 1 : 1; s.rumorT = g.turn; s.rumorN = n;
        if (n === 2) { draw(g, me, 1); log(g, 'Rumor Gatherer: draw a card.'); } else scry1(api);
      });
      return true;
    }
    case 'tannuk': {
      const s = src(api) as (Card & { tanT?: number; tanN?: number }) | undefined;
      once('x', () => {
        for (const o of opponents(g, me)) dealDamage(g, item.sourceId, s, { player: o.id }, 1);
        if (!s) return;
        const n = s.tanT === g.turn ? (s.tanN ?? 0) + 1 : 1; s.tanT = g.turn; s.tanN = n;
        if (n === 2) draw(g, me, 1);
      });
      return true;
    }
    case 'dour': {
      once('x', () => {
        const list = evs(api);
        if (list.some(c => { const to = (c as Card & { leftTo?: string }).leftTo; if (to) return to !== 'graveyard'; const l = locate(g, c.uid); return !!l && l.zone !== 'graveyard'; })) draw(g, me, 1);
      });
      return true;
    }
    case 'ocelot': {
      once('x', () => {
        createToken(g, me, CAT);
        if (!P.blessing) return;
        const toks = bf(g, me).filter(c => c.token && c.enteredTurn === g.turn);
        for (const t of toks) copyToken(g, me, t);
        log(g, `Ocelot Pride: ${toks.length} token cop${toks.length === 1 ? 'y' : 'ies'}.`);
      });
      return true;
    }
    case 'bahamut4': once('x', () => { const s = findCard(g, item.sourceUid); const n = bf(g, me).filter(c => c.uid !== item.sourceUid).reduce((a, c) => a + cmc(def(c)), 0); for (const o of opponents(g, me)) dealDamage(g, item.sourceId, s, { player: o.id }, n); }); return true;
    case 'keeperSoldier': { const v = item.event?.player; if (v === undefined) return true; once('x', () => { if (creaturesOf(g, v).length > creaturesOf(g, me).length) createToken(g, me, SOLDIER); }); return true; }
    case 'keeperPlains': {
      const v = item.event?.player; if (v === undefined) return true;
      if (!(bf(g, v).filter(c => isType(c, 'Land')).length > bf(g, me).filter(c => isType(c, 'Land')).length)) return true;
      if (!yes(api, ':m', me, 'Keeper of the Accord: search for a basic Plains card and put it onto the battlefield tapped?')) return true;
      emit(g, 'searchLib', { player: me });
      const opts = P.library.filter(c => def(c).name === 'Plains' || (isType(c, 'Land') && !!CARDS[c.id]?.basic && subtypes(def(c)).includes('Plains')));
      const c = pick(api, ':p', me, opts, 0, 1, 'library', 'Search for a basic Plains card.')[0];
      once('x', () => { if (c) { P.library = P.library.filter(x => x !== c); moveCard(g, c, 'battlefield', { tapped: true, ctl: me }); } shuffle(g, P.library); });
      return true;
    }
    case 'defense': {
      const s = findCard(g, item.sourceUid);
      if (!opponents(g, me).some(o => creaturesOf(g, o.id).length >= 3)) return true;
      if (!s) return true;
      once('s', () => { if (findCard(g, s.uid)) sacrifice(g, s); });
      emit(g, 'searchLib', { player: me });
      const opts = P.library.filter(c => isType(c, 'Creature'));
      const cs = pick(api, ':p', me, opts, 0, 2, 'library', 'Defense of the Heart: choose up to two creature cards.');
      once('x', () => { for (const c of cs) { P.library = P.library.filter(x => x !== c); moveCard(g, c, 'battlefield', { ctl: me }); } shuffle(g, P.library); });
      return true;
    }
    case 'triska': once('x', () => { if (P.hand.length === 13) { g.winner = me; log(g, `${pname(g, me)} wins the game (Triskaidekaphile).`); } }); return true;
    case 'monument': {
      const cs = creaturesOf(g, me);
      once('x', () => {
        if (cs.length) { const c = cs.length === 1 ? cs[0] : pick(api, ':s', me, cs, 1, 1, 'battlefield', 'Eldrazi Monument: sacrifice a creature.')[0]; if (c) sacrifice(g, c); }
        else { const s = findCard(g, item.sourceUid); if (s) sacrifice(g, s); }
      });
      return true;
    }
    case 'bloodsucker': once('x', () => { const s = findCard(g, item.sourceUid); let n = 0; for (const o of opponents(g, me)) n += dealDamage(g, item.sourceId, s, { player: o.id }, 1) || 0; if (n > 0) gainLife(g, me, n); }); return true;
    case 'zopandrel': once('x', () => { for (const c of creaturesOf(g, me)) doublePower(g, c, true); log(g, 'Zopandrel doubles power and toughness of each creature you control until end of turn.'); }); return true;
    case 'haliya': once('x', () => { if (P.gained >= 3) draw(g, me, 1); }); return true;
    case 'mesmeric': { const c = ev(api); if (!c) return true; once('x', () => mill(g, ctl(c), 1)); return true; }

    // ---------------- combat ----------------
    case 'anim': {
      const atk = bf(g, me).filter(c => c.attacking !== undefined);
      if (!atk.some(c => !isTypeOrSub(def(c), 'Gnome'))) return true;
      const s = findCard(g, item.sourceUid);
      once('c', () => { if (s) addCounters(g, s, '+1/+1', 1); });
      const x = s ? ctr(s, '+1/+1') : 0;
      for (let i = 0; i < x; i++) {
        const dk = `once:${api.key}:g${i}`;
        if (ctx.ans[dk]) continue;
        const tok = createToken(g, me, GNOME, { tapped: true });
        ctx.ans[`tok:${i}`] = tok.uid;
        ctx.ans[dk] = true;
      }
      for (let i = 0; i < x; i++) { const tok = findCard(g, ctx.ans[`tok:${i}`] as number); if (tok && tok.attacking === undefined) chooseDefender(api, `:d${i}`, tok); }
      return true;
    }
    case 'kediss': {
      const c = ev(api); const v = item.event?.player; const n = item.event?.amount ?? 0;
      if (!c || v === undefined || !n) return true;
      once('x', () => { for (const o of opponents(g, me)) if (o.id !== v) dealDamage(g, c.id, c, { player: o.id }, n); });
      return true;
    }
    case 'balefire': {
      const v = item.event?.player; const n = item.event?.amount ?? 0; const s = ev(api) ?? findCard(g, item.sourceUid);
      if (v === undefined || !n) return true;
      once('x', () => { for (const c of creaturesOf(g, v)) dealDamage(g, item.sourceId, s, { card: c }, n); });
      return true;
    }
    case 'hunters': { // watch the chosen creature
      const c = tgtCard(api); if (!c) return true;
      once('x', () => { for (const e of ['combatDamagePlayer', 'combatDamagePw']) (g.watch ??= []).push({ uid: c.uid, ev: e, controller: me, sourceId: item.sourceId, sourceUid: item.sourceUid, label: "Hunter's Insight: draw that many cards", effects: [{ op: 'drawEventAmount' }], until: 'eot', by: me }); });
      return true;
    }
    case 'phelia': {
      const c = tgtCard(api);
      once('x', () => { if (c) { exileCard(g, c); const l = locate(g, c.uid); if (l?.zone === 'exile') { ctx.ans.pheliaUid = c.uid; } } });
      const u = (ctx.ans.pheliaUid as number | undefined) ?? c?.uid;
      if (u !== undefined && !ctx.ans.pheliaDelayed) { ctx.ans.pheliaDelayed = true; delayed(g, api, 'Phelia: return the exiled card', [S('pheliaRet', { n: u, m: item.sourceUid })]); }
      return true;
    }
    case 'pheliaRet': {
      const u = (api.e as { n?: number }).n; const su = (api.e as { m?: number }).m;
      once('x', () => {
        const l = u !== undefined ? locate(g, u) : undefined; if (!l || l.zone !== 'exile') return;
        const c = l.c; moveCard(g, c, 'battlefield', { ctl: ownerOf(c) });
        if (ctl(c) === me && su !== undefined) { const s = findCard(g, su); if (s) addCounters(g, s, '+1/+1', 1); }
      });
      return true;
    }
    case 'guide': { // you may pay {E}{E}{E}. When you do, ...
      if ((P.energy ?? 0) < 3) return true;
      if (!yes(api, ':m', me, 'Guide of Souls: pay {E}{E}{E}?')) return true;
      once('p', () => { P.energy = (P.energy ?? 0) - 3; log(g, `${pname(g, me)} pays {E}{E}{E}.`); });
      const atk = bf(g, me).filter(c => c.attacking !== undefined && isType(c, 'Creature'));
      if (!atk.length) return true;
      const c = pick(api, ':t', me, atk, 1, 1, 'battlefield', 'Guide of Souls: target attacking creature.')[0];
      once('x', () => { if (!c || !findCard(g, c.uid)) return; addCounters(g, c, '+1/+1', 2); addCounters(g, c, 'flying', 1); (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, addSub: ['Angel'] } as CE); layer(g); log(g, `${nm(c)} gets two +1/+1 counters and a flying counter and becomes an Angel.`); });
      return true;
    }
    case 'silverDragon': {
      const rk = 'roll'; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(rand(g) * 20);
      once('x', () => { const n = ctx.ans[rk] as number; log(g, `Ancient Silver Dragon rolls ${n}.`); draw(g, me, n); P.noMaxHandP = true; });
      return true;
    }
    case 'frostEnter': {
      const s = item.card ?? src(api); if (!s) return true;
      const m = choose(api, ':m', me, ['Jeskai', 'Temur'], 'Frostcliff Siege: choose Jeskai or Temur.');
      once('x', () => { s.siegeMode = m === 'Temur' ? 'temur' : 'jeskai'; log(g, `Frostcliff Siege: ${m} chosen.`); layer(g); });
      return true;
    }
    case 'frostDraw': once('x', () => { const s = findCard(g, item.sourceUid); if (s?.siegeMode === 'jeskai') draw(g, me, 1); }); return true;
    case 'valakutLandfall': {
      once('x', () => { const c = P.library.pop(); const s = findCard(g, item.sourceUid); if (!c) return; P.exile.push(c); c.exBy = s?.uid ?? item.sourceUid; c.mayPlay = 1e9; c.playBy = me; log(g, `Valakut Exploration exiles ${nm(c)}. You may play it for as long as it remains exiled.`); });
      return true;
    }
    case 'valakutEnd': {
      const cards = g.players.flatMap(p => p.exile.filter(c => c.exBy === item.sourceUid));
      if (!cards.length) return true;
      once('x', () => { for (const c of cards) { delete c.exBy; delete c.mayPlay; delete c.playBy; moveCard(g, c, 'graveyard'); } const s = findCard(g, item.sourceUid); for (const o of opponents(g, me)) dealDamage(g, item.sourceId, s, { player: o.id }, cards.length); });
      return true;
    }
    case 'fullThrottle': {
      once('x', () => {
        g.extraCombats = (g.extraCombats ?? 0) + 2; g.ftTurn = g.turn;
        log(g, 'After this main phase, there are two additional combat phases.');
      });
      return true;
    }
    case 'fullUntap': once('x', () => { for (const c of creaturesOf(g, me)) if ((c.atkTimes ?? 0) > 0 && c.tapped) { c.tapped = false; } }); return true;
    case 'liberator': {
      const sp = ev(api); const spent = item.event?.spent ?? 0; const s = findCard(g, item.sourceUid);
      once('x', () => { if (s && spent > power(g, s)) addCounters(g, s, '+1/+1', 1); });
      void sp; return true;
    }
    case 'vexing': {
      const spent = item.event?.spent; const sp = ev(api);
      if (spent !== 0 || !sp) return true;
      once('x', () => { const it = g.stack.find(x => x.sourceUid === sp.uid && x.kind === 'spell'); if (!it) return; if (it.uncounterable) return; g.stack = g.stack.filter(x => x !== it); log(g, `${it.label} is countered (Vexing Bauble).`); spellToGy(g, it); });
      return true;
    }

    // ---------------- spells ----------------
    case 'crackle': { const x = item.x ?? 0; once('x', () => { for (const t of item.targets ?? []) { if (!t) continue; if (t.card !== undefined) { const c = findCard(g, t.card); if (c) dealDamage(g, item.sourceId, item.card, { card: c }, 5 * x); } else if (t.player !== undefined) dealDamage(g, item.sourceId, item.card, { player: t.player }, 5 * x); } }); return true; }
    case 'peer': {
      const v = tgt(api)?.player; if (v === undefined) return true;
      once('x', () => { const q = g.players[v]; const d = Math.ceil(q.library.length / 2); draw(g, v, d); const l = Math.ceil(q.life / 2); if (l > 0) loseLife(g, v, l); });
      return true;
    }
    case 'adNauseam': {
      for (let i = 0; i < 200; i++) {
        const dk = `an${i}`;
        if (!(dk in ctx.ans)) {
          if (!P.library.length) { ctx.ans[dk] = false; break; }
          if (i > 0 && !yes(api, `:r${i}`, me, 'Ad Nauseam: repeat this process?')) { ctx.ans[dk] = false; break; }
          const c = P.library.pop()!; P.hand.push(c); log(g, `${pname(g, me)} reveals ${nm(c)} and puts it into their hand.`);
          const mv = cmc(def(c)); if (mv > 0) loseLife(g, me, mv);
          ctx.ans[dk] = true;
          if (P.lost || g.winner !== null) break;
        }
        if (ctx.ans[dk] === false) break;
      }
      return true;
    }
    case 'finale': {
      const x = item.x ?? 0;
      if (x < 10) { once('x', () => draw(g, me, x)); return true; }
      once('x', () => { P.library.push(...P.graveyard); P.graveyard = []; shuffle(g, P.library); draw(g, me, x); P.noMaxHandP = true; log(g, `${pname(g, me)} shuffles their graveyard into their library and has no maximum hand size for the rest of the game.`); });
      const lands = bf(g, me).filter(c => isType(c, 'Land') && c.tapped);
      const cs = pick(api, ':u', me, lands, 0, Math.min(5, lands.length), 'battlefield', 'Finale of Revelation: untap up to five lands.');
      once('u', () => { for (const c of cs) c.tapped = false; });
      return true;
    }
    case 'doublePow': { const c = tgtCard(api); once('x', () => { if (c) doublePower(g, c); }); return true; }
    case 'legionLead': { const c = tgtCard(api); once('x', () => { if (c) { doublePower(g, c); c.kw = [...(c.kw ?? []), 'first strike']; } }); return true; }
    case 'temurRage': { const c = tgtCard(api); once('x', () => { if (c && ferocious(g, me)) c.kw = [...(c.kw ?? []), 'trample']; }); return true; }
    case 'stubbornPick': {
      const t = tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      if (ferocious(g, me)) { once('x', () => counterItem(g, it, me)); return true; }
      const payer = it.controller; const q = g.players[payer];
      const can = !q.lost && !!planPayment(q, { generic: 1 });
      const pays = can && yes(api, ':pay', payer, `Stubborn Denial: pay {1}? If you don't, ${it.label} is countered.`);
      once('x', () => { if (pays && pay(g, q, { generic: 1 })) { log(g, `${q.name} pays {1}.`); return; } counterItem(g, it, me); });
      return true;
    }
    case 'stubborn': {
      const t = tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      once('x', () => { counterItem(g, it, me); });
      return true;
    }
    case 'longRiver': {
      const t = tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      once('x', () => counterItem(g, it, me));
      return true;
    }
    case 'rebuff': case 'siren': {
      const t = tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      once('x', () => counterItem(g, it, me));
      return true;
    }
    case 'darkDeal': {
      once('x', () => {
        const counts = g.players.map(p => p.hand.length);
        for (const p of g.players) for (const c of [...p.hand]) discardCard(g, c);
        g.players.forEach((p, i) => { if (counts[i] > 1) draw(g, p.id, counts[i] - 1); });
      });
      return true;
    }
    case 'inGarruk': once('x', () => { for (const p of g.players) if (p.id !== me) for (const c of [...p.battlefield]) if (isType(c, 'Creature') || isType(c, 'Planeswalker')) destroy(g, c); }); return true;
    case 'fell': { const c = tgtCard(api); once('x', () => { if (!c) return; const pw = power(g, c); for (const x of all(g)) if (isType(x, 'Creature') && power(g, x) > pw) destroy(g, x); }); return true; }
    case 'eerie': {
      const opts = P.graveyard.filter(c => isPerm(c));
      const cs = pick(api, ':p', me, opts, 0, opts.length, 'graveyard', 'Eerie Ultimatum: return any number of permanent cards with different names.');
      const names = new Set<string>(); const ok = cs.filter(c => { const n = nm(c); if (names.has(n)) return false; names.add(n); return true; });
      once('x', () => { for (const c of ok) moveCard(g, c, 'battlefield', { ctl: me }); });
      return true;
    }
    case 'blast': {
      const five = item.card?.castFrom === 'exile'; const n = five ? 5 : 2;
      once('x', () => { for (const o of opponents(g, me)) { dealDamage(g, item.sourceId, item.card, { player: o.id }, n); for (const c of creaturesOf(g, o.id)) dealDamage(g, item.sourceId, item.card, { card: c }, n); } });
      return true;
    }
    case 'shatterskull': {
      const x = item.x ?? 0; const n = x >= 6 ? 2 * x : x;
      const cs = (item.targets ?? []).map(t => t?.card !== undefined ? findCard(g, t.card) : undefined).filter((c): c is Card => !!c);
      if (!cs.length || n <= 0) return true;
      let first = n;
      if (cs.length > 1) { const opts = Array.from({ length: n - 1 }, (_, i) => String(i + 1)); first = +choose(api, ':d', me, opts, `Shatterskull Smashing: damage to assign to ${nm(cs[0])} (total ${n}; the rest goes to ${nm(cs[1])}).`); }
      once('x', () => { dealDamage(g, item.sourceId, item.card, { card: cs[0] }, first); if (cs[1]) dealDamage(g, item.sourceId, item.card, { card: cs[1] }, n - first); });
      return true;
    }
    case 'electro': {
      const x = item.x ?? 0; const t = tgt(api);
      once('d', () => { if (!t) return; if (t.card !== undefined) { const c = findCard(g, t.card); if (c) dealDamage(g, item.sourceId, item.card, { card: c }, x); } else if (t.player !== undefined) dealDamage(g, item.sourceId, item.card, { player: t.player }, x); });
      const opts = P.hand.filter(c => !isType(c, 'Land') && cmc(def(c)) <= x);
      if (!opts.length) return true;
      if (!yes(api, ':m', me, `Electrodominance: cast a spell with mana value ${x} or less from your hand without paying its mana cost?`)) return true;
      const c = pick(api, ':c', me, opts, 1, 1, 'hand', 'Choose a spell to cast.')[0];
      if (c) castNowStep(g, ctx, api.key + ':cast', me, c, true);
      return true;
    }
    case 'misdirect': return retargetTo(api, false);
    case 'spellskite': return retargetTo(api, true);

    // ---------------- abilities ----------------
    case 'skrelv': {
      const c = tgtCard(api);
      const col = choose(api, ':c', me, ['W', 'U', 'B', 'R', 'G'], 'Skrelv: choose a color.');
      once('x', () => { if (!c) return; c.kw = [...(c.kw ?? []), 'toxic 1', `hexproof from ${CW[col]}`]; c.noBlockColorT = { color: col, t: g.turn }; log(g, `${nm(c)} gains toxic 1 and hexproof from ${CW[col]} until end of turn and can't be blocked by ${CW[col]} creatures this turn.`); });
      return true;
    }
    case 'giver': {
      const c = tgtCard(api);
      const col = choose(api, ':c', me, ['colorless', 'W', 'U', 'B', 'R', 'G'], 'Giver of Runes: protection from colorless, or choose a color.');
      once('x', () => { if (!c) return; if (col === 'colorless') c.kw = [...(c.kw ?? []), 'protection from colorless']; else { c.chosenColor = col as never; c.chosenProtT = g.turn; c.kw = [...(c.kw ?? []), 'protection from chosen']; } log(g, `${nm(c)} gains protection from ${col === 'colorless' ? 'colorless' : CW[col]} until end of turn.`); });
      return true;
    }
    case 'well': {
      const amt = item.event?.amount ?? 0;
      for (let x = amt; x >= 1; x--) {
        if (!planPayment(P, { generic: x })) continue;
        if (!yes(api, `:x${x}`, me, `Well of Lost Dreams: pay {${x}} and draw ${x} card${x === 1 ? '' : 's'}?`)) continue;
        once('x', () => { if (pay(g, P, { generic: x })) draw(g, me, x); });
        return true;
      }
      return true;
    }
    case 'nezahal': {
      const c = findCard(g, item.sourceUid); if (!c) return true;
      once('x', () => { exileCard(g, c); });
      if (!ctx.ans.nezDelayed) { ctx.ans.nezDelayed = true; delayed(g, api, 'Nezahal returns tapped', [S('nezRet', { n: c.uid })]); }
      return true;
    }
    case 'nezRet': {
      const u = (api.e as { n?: number }).n; once('x', () => { const l = u !== undefined ? locate(g, u) : undefined; if (!l || l.zone !== 'exile') return; moveCard(g, l.c, 'battlefield', { tapped: true, ctl: ownerOf(l.c) }); });
      return true;
    }
    case 'spymaster': {
      const c = tgtCard(api); if (!c) return true;
      const x = g.died ?? 0;
      for (let i = 0; i < x; i++) {
        const dk = `cv${i}`;
        if (!(dk in ctx.ans)) { draw(g, ctl(c), 1); ctx.ans[dk] = 1; }
        const q = g.players[ctl(c)]; const h = q.hand; let dc: Card | undefined;
        if (h.length === 1) dc = h[0]; else if (h.length) dc = pick(api, `:d${i}`, q.id, [...h], 1, 1, 'hand', `${nm(c)} connives: discard a card.`)[0];
        once(`x${i}`, () => { if (dc && q.hand.includes(dc)) { discardCard(g, dc); if (!isType(dc, 'Land') && findCard(g, c.uid)) addCounters(g, c, '+1/+1', 1); } });
      }
      return true;
    }
    case 'homeward': once('x', () => { for (const c of all(g)) if (isType(c, 'Creature')) { const o = ownerOf(c); if (ctl(c) !== o) changeControl(g, c, o); } }); return true;
    case 'mountDoom': {
      const cs = all(g).filter(c => isType(c, 'Creature'));
      const keep = pick(api, ':k', me, cs, 0, Math.min(2, cs.length), 'battlefield', 'Mount Doom: choose up to two creatures. Destroy the rest.');
      once('x', () => { for (const c of cs) if (!keep.includes(c) && findCard(g, c.uid)) destroy(g, c); });
      return true;
    }
    case 'staff': { const c = tgtCard(api); once('x', () => { if (c) destroy(g, c); }); return true; }
    case 'elixir': {
      once('x', () => {
        gainLife(g, me, 5);
        const self = locate(g, item.sourceUid)?.c;
        if (self) { for (const p of g.players) p.battlefield = p.battlefield.filter(x => x !== self); g.players[self.owner].library.push(self); }
        P.library.push(...P.graveyard); P.graveyard = []; shuffle(g, P.library);
        if (self && self.owner !== me) shuffle(g, g.players[self.owner].library);
        log(g, 'Elixir of Immortality is shuffled into its owner\'s library with the graveyard.');
      });
      return true;
    }
    case 'sneak': {
      const opts = P.hand.filter(c => isType(c, 'Creature'));
      if (!opts.length) return true;
      if (!yes(api, ':m', me, 'Sneak Attack: put a creature card from your hand onto the battlefield?')) return true;
      const c = pick(api, ':c', me, opts, 1, 1, 'hand', 'Sneak Attack: choose a creature card.')[0];
      if (!c) return true;
      once('x', () => { P.hand = P.hand.filter(x => x !== c); moveCard(g, c, 'battlefield', { ctl: me }); c.kw = [...(c.kw ?? []), 'haste']; delayed(g, api, `sacrifice ${nm(c)} (Sneak Attack)`, [S('sneakSac', { n: c.uid })]); });
      return true;
    }
    case 'sneakSac': { const u = (api.e as { n?: number }).n; once('x', () => { const c = u !== undefined ? findCard(g, u) : undefined; if (c) sacrifice(g, c); }); return true; }
    case 'tortured': { const c = tgtCard(api) ?? (tgt(api)?.card !== undefined ? locate(g, tgt(api)!.card!)?.c : undefined); once('x', () => { if (c && P.graveyard.includes(c)) { moveCard(g, c, 'hand'); } }); return true; }
    case 'decreeCycle': once('x', () => { for (const c of all(g)) if (isType(c, 'Creature')) { c.pp -= 2; c.pt -= 2; } log(g, 'All creatures get -2/-2 until end of turn.'); checkState(g); }); return true;
    case 'kozilekCounter': {
      const t = tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      // the discarded card's mana value must equal the spell's mana value
      const dc = (item as { costDiscards?: Card[] }).costDiscards?.[0];
      once('x', () => { if (dc && it.card && cmc(def(dc)) !== cmc(def(it.card))) { log(g, 'Kozilek: mana values differ, the spell is not countered.'); return; } counterItem(g, it, me); });
      return true;
    }

    // ---------------- damage-to-you ----------------
    case 'noMercy': { const c = ev(api); once('x', () => { const b = c ? findCard(g, c.uid) : undefined; if (b && isType(b, 'Creature')) destroy(g, b); }); return true; }
    case 'suture': { const v = ev(api) ? ctl(ev(api)!) : undefined; if (v === undefined) return true; if (!yes(api, ':m', me, `Suture Priest: ${pname(g, v)} loses 1 life?`)) return true; once('x', () => loseLife(g, v, 1)); return true; }

    // ---------------- Sephiroth ----------------
    case 'sephDie': {
      const s = findCard(g, item.sourceUid);
      const opps = opponents(g, me);
      if (!opps.length) return true;
      const v = opps.length === 1 ? opps[0].id : api.ask<number>(api.key + ':p', { pid: me, kind: 'player', players: opps.map(o => o.id), text: 'Sephiroth: target opponent loses 1 life.' });
      const st = s as (Card & { sephT?: number; sephN?: number }) | undefined;
      once('x', () => { loseLife(g, v, 1); gainLife(g, me, 1); if (st) { const n = st.sephT === g.turn ? (st.sephN ?? 0) + 1 : 1; st.sephT = g.turn; st.sephN = n; if (n === 4 && !st.face) { const was = nm(st); flip(st); layer(g); log(g, `${was} transforms into ${nm(st)}.`); emblem(g, me); } } });
      return true;
    }
    case 'sephBackAtk': {
      const cs = creaturesOf(g, me).filter(c => c.uid !== item.sourceUid);
      if (!cs.length) return true;
      if (!yes(api, ':m', me, 'Sephiroth: sacrifice any number of other creatures?')) return true;
      const sac = pick(api, ':s', me, cs, 1, cs.length, 'battlefield', 'Sacrifice any number of other creatures.');
      once('x', () => { for (const c of sac) if (findCard(g, c.uid)) sacrifice(g, c); if (sac.length) draw(g, me, sac.length); });
      return true;
    }
    case 'emblemDie': {
      const opps = opponents(g, me); if (!opps.length) return true;
      const v = opps.length === 1 ? opps[0].id : api.ask<number>(api.key + ':p', { pid: me, kind: 'player', players: opps.map(o => o.id), text: 'Emblem: target opponent loses 1 life.' });
      once('x', () => { loseLife(g, v, 1); gainLife(g, me, 1); });
      return true;
    }
    case 'ghostly': { const sp = ev(api); if (!sp || sp.castFrom === 'hand' || sp.castFrom === undefined) return true; once('x', () => draw(g, me, 1)); return true; }
  }
  return false;
}

function scry1(api: FrcApi) {
  const { g, me, P } = api;
  if (!P.library.length) return;
  const top = P.library[P.library.length - 1];
  const bottom = yes(api, ':scry', me, `Scry 1: put ${nm(top)} on the bottom of your library?`);
  if (bottom) { P.library.pop(); P.library.unshift(top); }
}
function surveil1(api: FrcApi) {
  const { g, me, P } = api;
  if (!P.library.length) return;
  const top = P.library[P.library.length - 1];
  const gy = yes(api, ':surveil', me, `Surveil 1: put ${nm(top)} into your graveyard?`);
  if (gy) { P.library.pop(); P.graveyard.push(top); }
}
function spellToGy(g: Game, it: { card?: Card; controller: number }) { const c = it.card; if (!c) return; for (const p of g.players) p.exile = p.exile.filter(x => x !== c); g.players[c.owner].graveyard.push(c); }
function counterItem(g: Game, it: Game['stack'][number], me: number) {
  if (it.uncounterable) { log(g, `${it.label} can't be countered.`); return; }
  g.stack = g.stack.filter(x => x !== it);
  log(g, `${it.label} is countered.`);
  if (it.kind === 'spell' && it.card) { const c = it.card; if (it.flashback) { g.players[c.owner].exile.push(c); log(g, `${nm(c)} is exiled (flashback).`); } else g.players[c.owner].graveyard.push(c); }
  void me;
}
function flip(c: Card) { const b = CARDS[c.id]?.back; if (!b) return; CARDS[b.id] ??= b; c.face = c.id; c.id = b.id; }
const EMBLEM: CardDef = { id: 'emb-sephiroth', name: 'Sephiroth Emblem', types: [], cost: { generic: 0 }, colors: [], text: 'Whenever a creature dies, target opponent loses 1 life and you gain 1 life.', typeLine: 'Emblem',
  triggers: [{ on: 'x', ev: 'dies', subj: 'any', f: { types: ['Creature'] }, label: 'target opponent loses 1 life and you gain 1 life', effects: [{ op: 'script', kind: 'b4f:emblemDie' }] }] } as CardDef;
function emblem(g: Game, pid: number) { CARDS[EMBLEM.id] ??= EMBLEM; const em: Card = { uid: g.nextUid++, id: EMBLEM.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 }; em.ts = nextTs(g); (g.players[pid].emblems ??= []).push(em); log(g, `${pname(g, pid)} gets an emblem with "Whenever a creature dies, target opponent loses 1 life and you gain 1 life."`); }

/** Misdirection / Spellskite: change a target. */
function retargetTo(api: FrcApi, skite: boolean): boolean {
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
import { slotTargets, validSlot } from './engine';
function slotTargetsOf(g: Game, it: Game['stack'][number], slot: import('./types').TSlot, i0: number) {
  const ts = it.targets ?? [];
  return slotTargets(g, it.controller, slot, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((t, i) => i === i0 ? undefined : t), takenSlots: it.tslots });
}
function slotOk(g: Game, it: Game['stack'][number], slot: import('./types').TSlot, t: Target, i0: number) {
  const ts = it.targets ?? [];
  return validSlot(g, it.controller, slot, t, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((z, i) => i === i0 ? undefined : z), takenSlots: it.tslots });
}
void shuffle; void isCommander; void VAMPIRE; void you; void subtypes;
