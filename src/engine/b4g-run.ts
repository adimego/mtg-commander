/** Runtime bodies for Popular Batch 4g scripts (kinds prefixed 'b4g:'). Replay-safe via api.once / api.ask. */
import type { FrcApi } from './frc';
import {
  CARDS, addCounters, addDelayed, changeControl, checkState, cmc, createToken, ctr, ctl, dealDamage, def, destroy, discardCard,
  draw, exileCard, findCard, gainLife, hasKw, isCommander, isType, isTypeOrSub, layer, locate, log, loseLife, moveCard, nextTs, opponents, pay, planPayment,
  power, rand, sacrifice, shuffle, subtypes, toughness, emit, phaseOut, winGame, proliferateChoose, castNowStep, isPermanentCard, maxHandSize,
} from './engine';
import { addTempRepl } from './replacements';
import type { Card, Game, Target, Pending } from './engine';
import type { CardDef, TokenSpec, Effect } from './types';

const nm = (c: { id: string }) => def(c).name;
const all = (g: Game) => g.players.flatMap(p => p.battlefield);
const tgt = (api: FrcApi, i = 0): Target | undefined => api.ctx.item.targets?.[i] ?? (i === 0 ? api.ctx.item.target : undefined);
const tgtCard = (api: FrcApi, i = 0): Card | undefined => { const t = tgt(api, i); return t?.card !== undefined ? (findCard(api.g, t.card) ?? locate(api.g, t.card)?.c) : undefined; };
const tgtPlayer = (api: FrcApi, i = 0): number | undefined => { const t = tgt(api, i); if (!t) return undefined; if (t.player !== undefined) return t.player; const c = t.card !== undefined ? findCard(api.g, t.card) : undefined; return c ? ctl(c) : undefined; };
const yes = (api: FrcApi, k: string, pid: number, text: string) => api.ask<boolean>(api.key + k, { pid, kind: 'may', text });
const pick = (api: FrcApi, k: string, pid: number, cards: Card[], min: number, max: number, zone: string, text: string): Card[] => {
  if (!cards.length || max <= 0) return [];
  const a = api.ask<number[]>(api.key + k, { pid, kind: 'pick', cards, min, max, zone, text });
  return a.map(u => cards.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, max);
};
const choose = (api: FrcApi, k: string, pid: number, options: string[], text: string) => options.length === 1 ? options[0] : api.ask<string>(api.key + k, { pid, kind: 'color', options, text });
const ownerOf = (c: Card) => c.realOwner ?? c.owner;
const bf = (g: Game, pid: number) => g.players[pid].battlefield;
const creaturesOf = (g: Game, pid: number) => bf(g, pid).filter(c => isType(c, 'Creature'));
const allCreatures = (g: Game) => all(g).filter(c => isType(c, 'Creature'));
const src = (api: FrcApi) => findCard(api.g, api.ctx.item.sourceUid) ?? locate(api.g, api.ctx.item.sourceUid)?.c;
const ev = (api: FrcApi) => api.ctx.item.evCard;
const pname = (g: Game, pid: number) => g.players[pid].name;
const drawnThis = (g: Game, pid: number) => { const d = g.players[pid].drawn; return d && d.turn === g.turn ? d.n : 0; };
const landsOf = (g: Game, pid: number) => bf(g, pid).filter(c => isType(c, 'Land'));
const isHistoric = (c: Card) => { const d = def(c); return d.types.includes('Artifact') || !!d.legendary || subtypes(d).includes('Saga'); };
const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
const S = (kind: string, extra: Record<string, unknown> = {}) => ({ op: 'script', kind: 'b4g:' + kind, ...extra }) as Effect;

function mill(g: Game, pid: number, n: number) {
  const p = g.players[pid]; const cs = p.library.splice(Math.max(0, p.library.length - n), n).reverse();
  for (const c of cs) p.graveyard.push(c);
  if (cs.length) log(g, `${p.name} mills ${cs.length}: ${cs.map(nm).join(', ')}.`);
  return cs;
}
/** delayed "at the beginning of the next end step" */
function nextEnd(g: Game, api: FrcApi, label: string, effects: Effect[], evCard?: Card) { addDelayed(g, api.ctx, { at: 'endStep', label, effects, evCard }); }
/** return an exiled card to the battlefield (under ctl if given) */
function retFromExile(g: Game, uid: number, o: { ctl?: number; counter?: boolean } = {}) {
  const l = locate(g, uid); if (!l || l.zone !== 'exile') return undefined;
  moveCard(g, l.c, 'battlefield', { ctl: o.ctl ?? l.c.owner });
  const c = findCard(g, uid); if (c && o.counter) addCounters(g, c, '+1/+1', 1);
  return c;
}
/** put a card from hand onto the battlefield (optionally tapped) */
function putFromHand(g: Game, pid: number, c: Card, tapped = false) { const p = g.players[pid]; if (!p.hand.includes(c)) return; p.hand = p.hand.filter(x => x !== c); moveCard(g, c, 'battlefield', { ctl: pid, tapped }); log(g, `${p.name} puts ${nm(c)} onto the battlefield${tapped ? ' tapped' : ''}.`); }

/** token copy of t under pid's control */
function copyToken(g: Game, pid: number, t: Card, o: { tapped?: boolean } = {}): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t);
  const d: CardDef = { ...base, id: `${base.id}#b4g${g.nextUid++}` };
  CARDS[d.id] = d;
  return createToken(g, pid, d.id, { tapped: o.tapped });
}

// ---------------- scans ----------------
export interface B4gState {
  zones: Record<number, string>; bf: Record<number, number>; copies: number[]; gyLeave: Record<number, Card[]>; gyEnter: Record<number, { c: Card; from: string }[]>;
  landsIn: Record<number, { turn: number; n: number }>; desc: Record<number, number>; exBf: Card[]; init?: boolean;
}
const ZONES = ['hand', 'library', 'graveyard', 'exile', 'command'] as const;
function snapshot(g: Game) {
  const zones: Record<number, string> = {}; const bfz: Record<number, number> = {};
  for (const p of g.players) {
    for (const c of p.battlefield) { zones[c.uid] = 'battlefield'; bfz[c.uid] = p.id; }
    for (const z of ZONES) for (const c of p[z]) zones[c.uid] = z;
  }
  for (const it of g.stack) if (it.card) zones[it.card.uid] = 'stack';
  return { zones, bfz };
}
/** Tokens and copies that left the battlefield cease to exist; they never reach exile. */
export function b4gScan(g: Game) {
  if (!g.started) return;
  const st: B4gState = (g.b4g ??= { zones: {}, bf: {}, copies: [], gyLeave: {}, gyEnter: {}, landsIn: {}, desc: {}, exBf: [] });
  const now = snapshot(g);
 
  if (st.init) {
    const useGy = g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gGyLeave')));
    const useLib = g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gLibGy')));
    const useEx = g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gExBf')));
    for (const p of g.players) {
      // graveyard departures / arrivals
      for (const [uidS, z] of Object.entries(st.zones)) {
        const uid = +uidS; if (z !== 'graveyard') continue;
        const nz = now.zones[uid]; if (nz === 'graveyard') continue;
        const c = locate(g, uid)?.c; if (!c) continue;
        // whose graveyard: owner
        (st.gyLeave[ownerOf(c)] ??= []).push(c);
      }
      for (const c of p.graveyard) {
        const pz = st.zones[c.uid];
        (st.gyEnter[p.id] ??= []).push({ c, from: pz });
        if (isPermanentCard(def(c))) st.desc[p.id] = g.turn;
      }
      void useGy; void useLib;
    }
    if (useEx) for (const [uidS, ctlId] of Object.entries(st.bf)) {
      const uid = +uidS; if (now.zones[uid] !== 'exile') continue;
      const c = locate(g, uid)?.c; if (c && isType(c, 'Creature')) st.exBf.push(c);
    }
    // lands that entered under a player's control
    for (const [uidS, pid] of Object.entries(now.bfz)) {
      const uid = +uidS; if (st.bf[uid] !== undefined) continue;
      const c = findCard(g, uid); if (!c || !isType(c, 'Land')) continue;
      const L = st.landsIn[pid]; st.landsIn[pid] = { turn: g.turn, n: (L && L.turn === g.turn ? L.n : 0) + 1 };
    }
    // spell copies (magecraft)
    if (g.players.some(p => p.battlefield.some(c => def(c).triggers?.some(t => t.ev === 'b4gCopy')))) {
      for (const it of g.stack) if (it.kind === 'spell' && it.card?.isCopy && !st.copies.includes(it.id)) {
        st.copies.push(it.id);
        if (isType(it.card, 'Instant') || isType(it.card, 'Sorcery')) emit(g, 'b4gCopy', { player: it.controller }, it.card);
      }
    }
  }
  // batch graveyard triggers
  for (const [pidS, cs] of Object.entries(st.gyLeave)) {
    const pid = +pidS; st.gyLeave[pid] = [];
    if (cs.length) emitBatch(g, 'b4gGyLeave', pid);
  }
  for (const [pidS, cs] of Object.entries(st.gyEnter)) {
    const pid = +pidS; st.gyEnter[pid] = [];
    const crea = cs.filter(x => x.from === 'library' && isType(x.c, 'Creature'));
    if (crea.length) emitBatch(g, 'b4gLibGy', pid, crea.map(x => x.c));
  }
  for (const c of st.exBf.splice(0)) emit(g, 'b4gExBf', { player: ctl(c) }, c);
  st.zones = now.zones; st.bf = now.bfz; st.init = true;
  st.copies = st.copies.filter(id => g.stack.some(it => it.id === id));
}
function emitBatch(g: Game, type: string, pid: number, cards?: Card[]) {
  const n0 = g.pending.length;
  emit(g, type, { player: pid }, undefined, undefined);
  if (cards) for (const q of g.pending.slice(n0)) (q as Pending & { b4gCards?: Card[] }).b4gCards = cards;
}

export function applyB4gLayers(g: Game) {
  const all0 = all(g);
  // Thran Power Suit: equipped creature gets +1/+1 for each Aura and Equipment attached to it and has ward {2}.
  for (const eq of all0) if (def(eq).name === 'Thran Power Suit' && eq.attachedTo !== undefined) {
    const h = findCard(g, eq.attachedTo); if (!h) continue;
    const n = all0.filter(x => x.attachedTo === h.uid && (subtypes(def(x)).includes('Aura') || subtypes(def(x)).includes('Equipment'))).length;
    h.sp = (h.sp ?? 0) + n; h.st = (h.st ?? 0) + n; h.eff = { ...def(h), ward: (def(h).ward ?? 0) + 2 };
  }
  // Nighthawk Scavenger: power = 1 + card types among opponents' graveyards
  for (const c of all0) if (def(c).name === 'Nighthawk Scavenger') {
    const T = new Set<string>(); for (const o of opponents(g, ctl(c))) for (const x of o.graveyard) for (const ty of def(x).types) if (ty !== 'Tribal') T.add(ty); else T.add('Kindred');
    c.sp = (c.sp ?? 0) + (1 + T.size) - (def(c).power ?? 0);
  }
  // Brawn: graveyard + Forest
  for (const p of g.players) if (p.graveyard.some(c => def(c).name === 'Brawn') && p.battlefield.some(c => isType(c, 'Land') && subtypes(def(c)).includes('Forest'))) for (const c of creaturesOf(g, p.id)) (c.skw ??= []).push('trample');
  // Jin-Gitaxias: each opponent's maximum hand size reduced by seven
  for (const p of g.players) p.b4gHandMinus = all0.filter(c => def(c).name === 'Jin-Gitaxias, Core Augur' && ctl(c) !== p.id).length * 7;
}
void maxHandSize;

// ---------------- runtime ----------------
export function runB4gImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
  switch (kind) {
    case 'noop': return true;
    // Malcolm, Alluring Scoundrel
    case 'malcolm': {
      const s = src(api);
      once('c', () => { if (s) addCounters(g, s, 'chorus', 1); });
      draw(g, me, 1);
      const hand = [...P.hand];
      const d = hand.length ? pick(api, ':d', me, hand, 1, 1, 'hand', `${srcName}: discard a card.`)[0] : undefined;
      if (!d) return true;
      const dk = 'disc'; if (!(dk in ctx.ans)) { ctx.ans[dk] = d.uid; once('dd', () => discardCard(g, d)); }
      const disc = P.graveyard.find(c => c.uid === ctx.ans[dk]);
      const s2 = src(api);
      if (disc && s2 && ctr(s2, 'chorus') >= 4 && !isType(disc, 'Land')) {
        const ck = 'cast'; if (!(ck in ctx.ans)) { const ok = canCastNowOk(g, me, disc); ctx.ans[ck] = ok ? null : false; }
        if (ctx.ans[ck] !== false && P.graveyard.includes(disc)) {
          ctx.ans[ck] = true;
          // cast from graveyard for free: allow it temporarily
          const old = disc.mayPlay; const oldFree = disc.playFree; disc.mayPlay = g.turn; disc.playFree = true; disc.playBy = me;
          const gy = P.graveyard; P.graveyard = gy.filter(x => x !== disc); P.exile.push(disc);
          const cast = castNowStep(g, ctx, api.key + ':cast', me, disc, true);
          if (!cast && P.exile.includes(disc)) { P.exile = P.exile.filter(x => x !== disc); P.graveyard.push(disc); }
          disc.mayPlay = old; disc.playFree = oldFree; if (disc.playBy === me) delete disc.playBy;
        }
      }
      return true;
    }
    // Ashling, Flame Dancer
    case 'ashling': {
      const s = src(api); if (!s) return true;
      if (P.hand.length) { const d = pick(api, ':d', me, [...P.hand], 1, 1, 'hand', `${srcName}: discard a card.`)[0]; if (d) once('dd', () => discardCard(g, d)); }
      once('dr', () => draw(g, me, 1));
      once('n', () => { const n = ((s as Card & { ashT?: number }).ashT === g.turn ? ((s as Card & { ashN?: number }).ashN ?? 0) : 0) + 1; (s as Card & { ashT?: number }).ashT = g.turn; (s as Card & { ashN?: number }).ashN = n; ctx.ans.ashN = n; });
      const n = ctx.ans.ashN as number;
      if (n === 2) once('d2', () => { for (const o of opponents(g, me)) { dealDamage(g, s.id, s, { player: o.id }, 2); for (const c of creaturesOf(g, o.id)) dealDamage(g, s.id, s, { card: c }, 2); } });
      if (n === 3) once('m3', () => { P.pool.push('R', 'R', 'R', 'R'); log(g, `${pname(g, me)} adds {R}{R}{R}{R}.`); });
      return true;
    }
    // Renewed Solidarity
    case 'renewed': {
      const s = src(api); const ty = s?.chosenType; if (!ty) return true;
      once('x', () => { const toks = bf(g, me).filter(c => c.token && isType(c, 'Creature') && isTypeOrSub(def(c), ty) && c.enteredTurn === g.turn); for (const t of toks) copyToken(g, me, t); if (toks.length) log(g, `${srcName} creates ${toks.length} token cop${toks.length === 1 ? 'y' : 'ies'}.`); });
      return true;
    }
    // Uro
    case 'uroSac': { const s = src(api); if (!s) return true; if (s.escaped) { log(g, `${nm(s)} escaped.`); return true; } once('x', () => { if (findCard(g, s.uid)) { log(g, `${pname(g, me)} sacrifices ${nm(s)}.`); sacrifice(g, s); } }); return true; }
    case 'uroEtb': {
      once('x', () => { gainLife(g, me, 3); draw(g, me, 1); });
      const lands = P.hand.filter(c => isType(c, 'Land'));
      if (!lands.length) return true;
      if (!yes(api, ':may', me, `${srcName}: put a land card from your hand onto the battlefield?`)) return true;
      const l = pick(api, ':l', me, lands, 1, 1, 'hand', `${srcName}: choose a land card.`)[0];
      if (l) once('l', () => putFromHand(g, me, l));
      return true;
    }
    // Goblin Welder
    case 'welder': {
      const a = tgtCard(api, 0), b = tgtCard(api, 1);
      if (!a || !b || !findCard(g, a.uid) || locate(g, b.uid)?.zone !== 'graveyard') { log(g, `${srcName}: a target is no longer legal.`); return true; }
      const who = ctl(a);
      once('x', () => { log(g, `${pname(g, who)} sacrifices ${nm(a)}.`); sacrifice(g, a); const l = locate(g, b.uid); if (l?.zone === 'graveyard') { moveCard(g, b, 'battlefield', { ctl: who }); log(g, `${nm(b)} returns to the battlefield under ${pname(g, who)}'s control.`); } });
      return true;
    }
    // Galadriel's Dismissal
    case 'galadriel': {
      once('x', () => {
        if (item.kicked) { const pid = tgtPlayer(api); if (pid === undefined) return; for (const c of creaturesOf(g, pid)) phaseOut(g, c); }
        else { const c = tgtCard(api); if (c && findCard(g, c.uid)) phaseOut(g, c); }
      });
      return true;
    }
    // Cultivator Colossus
    case 'cultivator': {
      for (let i = 0; i < 30; i++) {
        const lands = P.hand.filter(c => isType(c, 'Land')); if (!lands.length) break;
        if (!yes(api, `:m${i}`, me, `${srcName}: put a land card from your hand onto the battlefield tapped?`)) break;
        const l = pick(api, `:l${i}`, me, lands, 1, 1, 'hand', `${srcName}: choose a land card.`)[0]; if (!l) break;
        once(`p${i}`, () => { putFromHand(g, me, l, true); draw(g, me, 1); });
      }
      return true;
    }
    // Parting Gust
    case 'parting': {
      const t = tgtCard(api); if (!t || !findCard(g, t.uid) || t.token) return true;
      const promised = !!item.card?.giftPromised;
      once('x', () => { exileCard(g, t); });
      if (!promised) { const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; nextEnd(g, api, `${nm(t)} returns with a +1/+1 counter`, [S('partingRet', { n: t.uid })]); } }
      return true;
    }
    case 'partingRet': { const u = (api.e as { n?: number }).n; once('x', () => { if (u !== undefined) retFromExile(g, u, { counter: true }); }); return true; }
    // Orim's Chant
    case 'orim': {
      once('x', () => { const pid = tgtPlayer(api); if (pid !== undefined) { g.players[pid].b4gCantCastT = g.turn; log(g, `${pname(g, pid)} can't cast spells this turn.`); } if (item.kicked) { for (const q of g.players) q.b4gNoAtkT = g.turn; log(g, `Creatures can't attack this turn.`); } });
      return true;
    }
    // Desynchronization
    case 'desync': { once('x', () => { for (const c of all(g)) if (!isType(c, 'Land') && !isHistoric(c)) { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to its owner's hand.`); } }); return true; }
    // Brass's Tunnel-Grinder
    case 'brassEtb': {
      const hand = [...P.hand];
      const ds = hand.length ? pick(api, ':d', me, hand, 0, hand.length, 'hand', `${srcName}: discard any number of cards.`) : [];
      once('x', () => { for (const d of ds) if (P.hand.includes(d)) discardCard(g, d); draw(g, me, ds.length + 1); });
      return true;
    }
    case 'brassEnd': {
      const s = src(api); if (!s) return true;
      once('x', () => {
        if (g.b4g?.desc[me] === g.turn) { addCounters(g, s, 'bore', 1); log(g, `A bore counter is put on ${nm(s)}.`); }
        if (ctr(s, 'bore') >= 3 && !s.face) { delete s.counters!.bore; flip(s); layer(g); log(g, `${srcName} transforms into ${nm(s)}.`); }
      });
      return true;
    }
    // Urza's Ruinous Blast
    case 'urza': { once('x', () => { for (const c of all(g)) if (!isType(c, 'Land') && !def(c).legendary) exileCard(g, c); }); return true; }
    // Alesha
    case 'alesha': {
      const s = src(api) ?? locate(g, item.sourceUid)?.c; const pw = s ? power(g, s) : (item.srcLki?.p ?? 0);
      const t = tgtCard(api, 0); if (!t) return true;
      const l = locate(g, t.uid); if (!l || l.zone !== 'graveyard') return true;
      if (cmc(def(t)) > pw) return true;
      once('x', () => { moveCard(g, t, 'battlefield', { ctl: me }); });
      return true;
    }
    // Maddening Cacophony
    case 'cacophony': { once('x', () => { for (const o of opponents(g, me)) mill(g, o.id, item.kicked ? Math.ceil(o.library.length / 2) : 8); }); return true; }
    // Smuggler's Share
    case 'smuggler': {
      once('x', () => {
        const opps = opponents(g, me);
        const dn = opps.filter(o => drawnThis(g, o.id) >= 2).length; if (dn) draw(g, me, dn);
        const ln = opps.filter(o => { const L = g.b4g?.landsIn[o.id]; return !!L && L.turn === g.turn && L.n >= 2; }).length;
        for (let i = 0; i < ln; i++) createToken(g, me, TREASURE);
        if (ln) log(g, `${pname(g, me)} creates ${ln} Treasure token${ln === 1 ? '' : 's'}.`);
      });
      return true;
    }
    // Wild-Magic Sorcerer
    case 'wildmagic': {
      const c = ev(api); if (!c || c.castFrom !== 'exile') return true;
      const k = 'first'; if (!(k in ctx.ans)) { const key = `wm:${me}`; const W = (g as Game & { b4gWm?: Record<number, number> }); W.b4gWm ??= {}; ctx.ans[k] = W.b4gWm[me] !== g.turn; W.b4gWm[me] = g.turn; }
      if (!ctx.ans[k]) return true;
      const n = cmc(def(c));
      const ck = 'dv'; if (!(ck in ctx.ans)) { const seen: Card[] = []; let hit: Card | undefined;
        while (P.library.length) { const x = P.library.pop()!; if (!isType(x, 'Land') && cmc(def(x)) < n) { hit = x; P.exile.push(x); break; } seen.push(x); }
        shuffle(g, seen); P.library.unshift(...seen); log(g, `${pname(g, me)} cascades: hits ${hit ? nm(hit) : 'nothing'}.`); ctx.ans[ck] = hit ? hit.uid : -1; }
      const hit = P.exile.find(x => x.uid === ctx.ans[ck]);
      const cast = !!hit && castNowStep(g, ctx, api.key + ':cast', me, hit, true);
      if (hit && !cast && P.exile.includes(hit)) { P.exile = P.exile.filter(x => x !== hit); P.library.unshift(hit); }
      return true;
    }
    // Teval's Judgment
    case 'teval': {
      const s = src(api); if (!s) return true;
      const ss = s as Card & { tvT?: number; tvU?: string[] };
      if (ss.tvT !== g.turn) { ss.tvT = g.turn; ss.tvU = []; }
      const L = ['Draw a card', 'Create a Treasure token', 'Create a 2/2 black Zombie Druid creature token'];
      const opts = L.filter(o => !ss.tvU!.includes(o)); if (!opts.length) return true;
      const ch = opts.length === 1 && !P.human ? opts[0] : choose(api, ':m', me, opts, `${srcName}: choose one that hasn't been chosen this turn.`);
      once('x', () => { ss.tvU!.push(ch); if (ch === L[0]) draw(g, me, 1); else if (ch === L[1]) createToken(g, me, TREASURE); else createToken(g, me, { name: 'Zombie Druid', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie', 'Druid'] }); });
      return true;
    }
    // Run Away Together
    case 'runaway': { once('x', () => { for (const i of [0, 1]) { const c = tgtCard(api, i); if (c && findCard(g, c.uid)) { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to its owner's hand.`); } } }); return true; }
    // Blast Zone
    case 'blastzone': {
      const s = locate(g, item.sourceUid)?.c; const n = s ? ctr(s, 'charge') : 0;
      once('x', () => { for (const c of all(g)) if (!isType(c, 'Land') && cmc(def(c)) === n) destroy(g, c); });
      return true;
    }
    // The Skullspore Nexus
    case 'skullspore': {
      const dead = ((item as { evCards?: Card[] }).evCards ?? (item.evCard ? [item.evCard] : []));
      once('x', () => {
        const tot = dead.reduce((a, c) => a + (c.lki?.p ?? def(c).power ?? 0), 0); const n = Math.max(0, tot);
        createToken(g, me, { name: 'Fungus Dinosaur', p: n, t: n, colors: ['G'], types: ['Creature'], sub: ['Fungus', 'Dinosaur'] });
        log(g, `${srcName} creates a ${n}/${n} Fungus Dinosaur token.`);
      });
      return true;
    }
    case 'dblPower': { once('x', () => { const c = tgtCard(api); if (c && findCard(g, c.uid)) { const p = power(g, c); c.pp += p; log(g, `${nm(c)}'s power is doubled.`); } }); return true; }
    // Replicating Ring
    case 'reprRing': {
      const s = src(api); if (!s) return true;
      once('x', () => {
        addCounters(g, s, 'night', 1);
        if (ctr(s, 'night') >= 8) { delete s.counters!.night; for (let i = 0; i < 8; i++) createToken(g, me, REPL_RING); log(g, `${srcName} creates eight Replicated Ring tokens.`); }
      });
      return true;
    }
    // Runaway Steam-Kin
    case 'steamkin': { const s = src(api); if (!s) return true; once('x', () => { if (ctr(s, '+1/+1') < 3) addCounters(g, s, '+1/+1', 1); }); return true; }
    case 'steamkinMana': { once('x', () => { P.pool.push('R', 'R', 'R'); log(g, `${pname(g, me)} adds {R}{R}{R}.`); }); return true; }
    // Knuckles
    case 'knuckles': { once('x', () => { if (bf(g, me).filter(c => isType(c, 'Artifact')).length >= 30) winGame(g, me); }); return true; }
    // Sword of Truth and Justice
    case 'truthJustice': {
      const cs = creaturesOf(g, me); if (!cs.length) return true;
      const c = cs.length === 1 ? cs[0] : pick(api, ':c', me, cs, 1, 1, 'battlefield', `${srcName}: put a +1/+1 counter on a creature you control.`)[0];
      once('x', () => { if (c && findCard(g, c.uid)) addCounters(g, c, '+1/+1', 1); });
      proliferateChoose(g, ctx, me, api.key + ':prolif');
      return true;
    }
    // Blood Money
    case 'bloodMoney': {
      once('x', () => {
        const cs = allCreatures(g); let n = 0;
        for (const c of cs) { if (!findCard(g, c.uid)) continue; const tok = !!c.token; if (destroy(g, c) !== false && !findCard(g, c.uid) && !tok) n++; }
        checkState(g);
        // destroyed creatures are those no longer on the battlefield
        n = cs.filter(c => !c.token && !findCard(g, c.uid) && ((c as Card & { leftTo?: string }).leftTo === 'graveyard' || c.token)).length;
        for (let i = 0; i < n; i++) createToken(g, me, TREASURE, { tapped: true });
        if (n) log(g, `${pname(g, me)} creates ${n} tapped Treasure token${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
    // Soulherder
    case 'soulherder': { const s = src(api); once('x', () => { if (s && findCard(g, s.uid)) addCounters(g, s, '+1/+1', 1); }); return true; }
    case 'soulBlink': {
      const t = tgtCard(api); if (!t || !findCard(g, t.uid)) return true;
      if (!yes(api, ':may', me, `${srcName}: exile ${nm(t)}, then return it to the battlefield?`)) return true;
      once('x', () => { exileCard(g, t); retFromExile(g, t.uid, { ctl: me }); });
      return true;
    }
    // Proft's Eidetic Memory
    case 'proft': {
      const n = drawnThis(g, me) - 1; if (n <= 0) return true;
      once('x', () => { const c = tgtCard(api); if (c && findCard(g, c.uid)) addCounters(g, c, '+1/+1', n); });
      return true;
    }
    // Daxos
    case 'daxos': { once('x', () => gainLife(g, me, 1)); return true; }
    // Fable II
    case 'fable2': {
      const hand = [...P.hand]; if (!hand.length) return true;
      const ds = pick(api, ':d', me, hand, 0, Math.min(2, hand.length), 'hand', `${srcName}: you may discard up to two cards.`);
      once('x', () => { let n = 0; for (const d of ds) if (P.hand.includes(d)) { discardCard(g, d); n++; } if (n) draw(g, me, n); });
      return true;
    }
    // Charming Prince
    case 'charming': {
      const L = ['Scry 2', 'You gain 3 life', 'Exile another target creature you own'];
      const t = tgtCard(api);
      const opts = t ? L : L.slice(0, 2);
      const ch = choose(api, ':m', me, opts, `${srcName}: choose one.`);
      if (ch === L[0]) { runScry(api, 2); }
      else if (ch === L[1]) once('x', () => gainLife(g, me, 3));
      else if (t && findCard(g, t.uid)) { once('x', () => exileCard(g, t)); const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; nextEnd(g, api, `${nm(t)} returns`, [S('retExile', { n: t.uid })]); } }
      return true;
    }
    case 'retExile': { const u = (api.e as { n?: number }).n; once('x', () => { if (u !== undefined) retFromExile(g, u, { ctl: me }); }); return true; }
    // Barad-dûr
    case 'barad': {
      const x = item.x ?? 0; if (x <= 0) return true;
      once('x', () => {
        let army = bf(g, me).find(c => isTypeOrSub(def(c), 'Army') && isType(c, 'Creature'));
        if (!army) army = createToken(g, me, { name: 'Orc Army', p: 0, t: 0, colors: ['B'], types: ['Creature'], sub: ['Orc', 'Army'] });
        else if (!subtypes(def(army)).includes('Orc')) (g.ces ??= []).push({ ts: nextTs(g), uid: army.uid, until: 'perm', by: me, addSub: ['Orc'] });
        addCounters(g, army, '+1/+1', x); log(g, `${pname(g, me)} amasses Orcs ${x}.`);
      });
      return true;
    }
    // Overlord of the Hauntwoods
    case 'everywhere': { once('x', () => { createToken(g, me, EVERYWHERE, { tapped: true }); log(g, `${srcName} creates a tapped Everywhere token.`); }); return true; }
    // Call Forth the Tempest
    case 'callforth': {
      once('x', () => {
        const sp = (P as typeof P & { b4gMv?: { turn: number; list: { uid: number; mv: number }[] } }).b4gMv;
        const list = sp && sp.turn === g.turn ? sp.list : [];
        const self = item.card?.uid;
        const tot = list.filter(x => x.uid !== self).reduce((a, x) => a + x.mv, 0);
        if (tot <= 0) return;
        for (const o of opponents(g, me)) for (const c of creaturesOf(g, o.id)) dealDamage(g, item.sourceId, item.card, { card: c }, tot);
        log(g, `${srcName} deals ${tot} damage to each creature opponents control.`);
      });
      return true;
    }
    // The Locust God
    case 'locust': { const u = item.sourceUid; nextEnd(g, api, `${srcName} returns to its owner's hand`, [S('locustRet', { n: u })]); return true; }
    case 'locustRet': { const u = (api.e as { n?: number }).n; once('x', () => { const l = u !== undefined ? locate(g, u) : undefined; if (l?.zone === 'graveyard') { moveCard(g, l.c, 'hand'); log(g, `${nm(l.c)} returns to its owner's hand.`); } }); return true; }
    // Gala Greeters
    case 'gala': {
      const s = src(api); if (!s) return true;
      const ss = s as Card & { ggT?: number; ggU?: string[] };
      if (ss.ggT !== g.turn) { ss.ggT = g.turn; ss.ggU = []; }
      const L = ['Put a +1/+1 counter on Gala Greeters', 'Create a tapped Treasure token', 'You gain 2 life'];
      const opts = L.filter(o => !ss.ggU!.includes(o)); if (!opts.length) return true;
      const ch = opts.length === 1 && !P.human ? opts[0] : choose(api, ':m', me, opts, `${srcName}: choose one that hasn't been chosen this turn.`);
      once('x', () => { ss.ggU!.push(ch); if (ch === L[0]) { if (findCard(g, s.uid)) addCounters(g, s, '+1/+1', 1); } else if (ch === L[1]) createToken(g, me, TREASURE, { tapped: true }); else gainLife(g, me, 2); });
      return true;
    }
    // Blue Sun's Zenith
    case 'bluesun': { const x = item.x ?? 0; once('x', () => { const pid = tgtPlayer(api); if (pid !== undefined && x > 0) draw(g, pid, x); item.awayTo = 'shuffleIn'; }); return true; }
    // Humble Defector
    case 'humble': {
      once('d', () => draw(g, me, 2));
      const opps = opponents(g, me); if (!opps.length) return true;
      const t = tgtPlayer(api); const to = t !== undefined && t !== me ? t : opps[0].id;
      once('x', () => { const s = src(api); if (s && findCard(g, s.uid)) { changeControl(g, s, to); log(g, `${pname(g, to)} gains control of ${nm(s)}.`); } });
      return true;
    }
    // Jarad
    case 'jarad': { once('x', () => { const l = locate(g, item.sourceUid); if (l?.zone === 'graveyard') { moveCard(g, l.c, 'hand'); log(g, `${nm(l.c)} returns to its owner's hand.`); } }); return true; }
    // Ghalta and Mavren
    case 'ghalta': {
      const L = ['Create a tapped and attacking Dinosaur', 'Create Vampire tokens'];
      const ch = choose(api, ':m', me, L, `${srcName}: choose one.`);
      const others = creaturesOf(g, me).filter(c => c.attacking !== undefined && c.uid !== item.sourceUid);
      once('x', () => {
        if (ch === L[0]) {
          const x = Math.max(0, ...others.map(c => power(g, c)));
          const tok = createToken(g, me, { name: 'Dinosaur', p: x, t: x, colors: ['G'], types: ['Creature'], sub: ['Dinosaur'], kws: ['trample'] }, { tapped: true });
          const like = others[0] ?? findCard(g, item.sourceUid);
          if (like?.attacking !== undefined) { tok.attacking = like.attacking; if (like.atkPw !== undefined) tok.atkPw = like.atkPw; }
          log(g, `${srcName} creates a tapped and attacking ${x}/${x} Dinosaur.`);
        } else { for (let i = 0; i < others.length; i++) createToken(g, me, { name: 'Vampire', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Vampire'], kws: ['lifelink'] }); }
      });
      return true;
    }
    // Colossal Grave-Reaver
    case 'colossal': {
      const cards = ((item as { b4gCards?: Card[] }).b4gCards ?? []).filter(c => P.graveyard.includes(c));
      if (!cards.length) return true;
      const c = cards.length === 1 ? cards[0] : pick(api, ':c', me, cards, 1, 1, 'graveyard', `${srcName}: put one of them onto the battlefield.`)[0];
      once('x', () => { if (c && P.graveyard.includes(c)) moveCard(g, c, 'battlefield', { ctl: me }); });
      return true;
    }
    // Wedding Ring
    case 'wedEtb': {
      const s = src(api); if (!s || !s.wasCast) return true;
      const opps = opponents(g, me); if (!opps.length) return true;
      const t = tgtPlayer(api); const to = t !== undefined && t !== me ? t : opps[0].id;
      once('x', () => { copyToken(g, to, s); log(g, `${pname(g, to)} creates a token that's a copy of ${nm(s)}.`); });
      return true;
    }
    case 'wedDraw': {
      const who = item.event?.player; if (who === undefined || who === me || g.active !== who) return true;
      if (!bf(g, who).some(c => def(c).name === 'Wedding Ring')) return true;
      once('x', () => draw(g, me, 1));
      return true;
    }
    case 'wedLife': {
      const who = item.event?.player; if (who === undefined || who === me || g.active !== who) return true;
      if (!bf(g, who).some(c => def(c).name === 'Wedding Ring')) return true;
      once('x', () => gainLife(g, me, item.event?.amount ?? 0));
      return true;
    }
    // Anticausal Vestige
    case 'vestige': {
      once('d', () => draw(g, me, 1));
      const n = landsOf(g, me).length;
      const opts = P.hand.filter(c => isPermanentCard(def(c)) && cmc(def(c)) <= n);
      if (!opts.length) return true;
      if (!yes(api, ':may', me, `${srcName}: put a permanent card with mana value ${n} or less from your hand onto the battlefield tapped?`)) return true;
      const c = pick(api, ':c', me, opts, 1, 1, 'hand', `${srcName}: choose a permanent card.`)[0];
      if (c) once('p', () => putFromHand(g, me, c, true));
      return true;
    }
    // Ancient Brass Dragon
    case 'brassDragon': {
      const k = 'roll'; if (!(k in ctx.ans)) { ctx.ans[k] = 1 + Math.floor(rand(g) * 20); log(g, `${srcName}: ${pname(g, me)} rolls a d20: ${ctx.ans[k]}.`); }
      const x = ctx.ans[k] as number;
      const pool = g.players.flatMap(p => p.graveyard).filter(c => isType(c, 'Creature'));
      if (!pool.length) return true;
      // reflexive trigger: targets chosen now; "any number"
      const chosen = pick(api, ':c', me, pool, 0, pool.length, 'graveyard', `${srcName}: put any number of target creature cards with total mana value ${x} or less onto the battlefield.`);
      if (chosen.reduce((a, c) => a + cmc(def(c)), 0) > x) { log(g, `${srcName}: total mana value too high; nothing happens.`); return true; }
      once('x', () => { for (const c of chosen) if (g.players.some(p => p.graveyard.includes(c))) moveCard(g, c, 'battlefield', { ctl: me }); });
      return true;
    }
    // Battle Angels of Tyr
    case 'battleAngels': {
      const v = item.event?.player; if (v === undefined) return true;
      once('x', () => {
        const others = g.players.filter(q => q.id !== v && !q.lost);
        if (others.every(q => g.players[v].hand.length > q.hand.length)) draw(g, me, 1);
        if (others.every(q => landsOf(g, v).length > landsOf(g, q.id).length)) createToken(g, me, TREASURE);
        if (others.every(q => g.players[v].life > q.life)) gainLife(g, me, 3);
      });
      return true;
    }
    // Aurelia
    case 'aurelia3': { once('x', () => draw(g, me, 1)); return true; }
    case 'aurelia5': { once('x', () => { const s = src(api); for (const o of opponents(g, me)) dealDamage(g, item.sourceId, s, { player: o.id }, 3); gainLife(g, me, 3); }); return true; }
    // Angel's Grace
    case 'angelGrace': {
      once('x', () => { P.b4gGraceT = g.turn; addTempRepl(g, { ev: 'damage', pl: 'you', instead: { k: 'floorLife', n: 1 }, until: 'eot', text: "Angel's Grace" } as never, me, item.sourceUid); log(g, `${pname(g, me)} can't lose the game this turn and opponents can't win.`); });
      return true;
    }
    // Winds of Abandon
    case 'winds': {
      const t = tgtCard(api); const ex: { ctl: number }[] = [];
      once('x', () => { if (t && findCard(g, t.uid)) { ex.push({ ctl: ctl(t) }); exileCard(g, t); } ctx.ans.winds = ex.map(e => e.ctl); });
      for (const c of (ctx.ans.winds as number[] | undefined) ?? []) searchBasic(api, ':s' + c, c);
      return true;
    }
    case 'windsAll': {
      once('x', () => { const cs = allCreatures(g).filter(c => ctl(c) !== me); ctx.ans.winds = cs.map(c => ctl(c)); for (const c of cs) exileCard(g, c); });
      const list = (ctx.ans.winds as number[] | undefined) ?? [];
      list.forEach((c, i) => searchBasic(api, `:s${i}`, c));
      return true;
    }
    // Hellkite Courser
    case 'hellkite': {
      const cmds = P.command.filter(c => isCommander(g, c));
      if (!cmds.length) return true;
      if (!yes(api, ':may', me, `${srcName}: put a commander you own from the command zone onto the battlefield?`)) return true;
      const c = cmds.length === 1 ? cmds[0] : pick(api, ':c', me, cmds, 1, 1, 'command', `${srcName}: choose a commander.`)[0];
      if (!c) return true;
      once('x', () => { P.command = P.command.filter(x => x !== c); moveCard(g, c, 'battlefield', { ctl: me }); const b = findCard(g, c.uid); if (b) b.kw = [...new Set([...(b.kw ?? []), 'haste'])]; });
      const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; nextEnd(g, api, `${nm(c)} returns to the command zone`, [S('cmdBack', { n: c.uid })]); }
      return true;
    }
    case 'cmdBack': { const u = (api.e as { n?: number }).n; once('x', () => { const c = u !== undefined ? findCard(g, u) : undefined; if (c) { const o = ownerOf(c); moveCard(g, c, 'exile'); const q = g.players[o]; q.exile = q.exile.filter(x => x !== c); q.command.push(c); log(g, `${nm(c)} returns to the command zone.`); } }); return true; }
    // Ob Nixilis
    case 'obnix': {
      if (!yes(api, ':may', me, `${srcName}: target player loses 3 life?`)) return true;
      once('x', () => { const pid = tgtPlayer(api); if (pid !== undefined) loseLife(g, pid, 3); const s = src(api); if (s && findCard(g, s.uid)) addCounters(g, s, '+1/+1', 3); });
      return true;
    }
    // Venser
    case 'venser': {
      once('x', () => {
        const t = tgt(api); if (!t) return;
        if (t.stack !== undefined) { const it = g.stack.find(x => x.id === t.stack); if (!it) return; g.stack = g.stack.filter(x => x !== it); if (it.kind === 'spell' && it.card && !it.card.isCopy) { g.players[it.card.owner].hand.push(it.card); log(g, `${it.label} returns to its owner's hand.`); } else log(g, `${it.label} is removed from the stack.`); }
        else if (t.card !== undefined) { const c = findCard(g, t.card); if (c) { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to its owner's hand.`); } }
      });
      return true;
    }
    // Hostage Taker
    case 'hostage': {
      const t = tgtCard(api); if (!t || !findCard(g, t.uid)) return true;
      once('x', () => { exileCard(g, t); const l = locate(g, t.uid); if (l?.zone === 'exile') { (g.oRing ??= []).push({ uid: t.uid, src: item.sourceUid }); l.c.mayPlay = 1e9; l.c.playBy = me; l.c.anyMana = true; log(g, `${nm(t)} is exiled until ${srcName} leaves the battlefield.`); } });
      return true;
    }
    // Sunbird's Invocation
    case 'sunbird': {
      const c = ev(api); if (!c || c.castFrom !== 'hand') return true;
      const x = cmc(def(c));
      const k = 'top'; if (!(k in ctx.ans)) { const top = P.library.splice(Math.max(0, P.library.length - x), x).reverse(); ctx.ans[k] = top.map(t => t.uid); (ctx.ans as Record<string, unknown>).topCards = top; log(g, `${srcName} reveals ${top.map(nm).join(', ') || 'nothing'}.`); P.exile.push(...top); }
      const top = P.exile.filter(t => (ctx.ans[k] as number[]).includes(t.uid));
      const opts = top.filter(t => !isType(t, 'Land') && cmc(def(t)) <= x);
      let chosen: Card | undefined;
      if (opts.length) { const cs = pick(api, ':c', me, opts, 0, 1, 'exile', `${srcName}: you may cast a spell with mana value ${x} or less without paying its mana cost.`); chosen = cs[0]; }
      let cast = false;
      if (chosen) cast = castNowStep(g, ctx, api.key + ':cast', me, chosen, true);
      once('rest', () => { const rest = top.filter(t => P.exile.includes(t) && !(cast && t === chosen)); for (const r of rest) P.exile = P.exile.filter(y => y !== r); shuffle(g, rest); P.library.unshift(...rest); });
      return true;
    }
    // Wound Reflection
    case 'wound': { once('x', () => { for (const o of opponents(g, me)) { const n = o.lostLife ?? 0; if (n > 0) loseLife(g, o.id, n); } }); return true; }
    // Temur Sabertooth
    case 'sabertooth': {
      const cs = creaturesOf(g, me).filter(c => c.uid !== item.sourceUid); if (!cs.length) return true;
      if (!yes(api, ':may', me, `${srcName}: return another creature you control to its owner's hand?`)) return true;
      const c = cs.length === 1 ? cs[0] : pick(api, ':c', me, cs, 1, 1, 'battlefield', `${srcName}: choose a creature to return.`)[0];
      once('x', () => { if (c && findCard(g, c.uid)) { moveCard(g, c, 'hand'); const s = src(api); if (s) { s.kw = [...new Set([...(s.kw ?? []), 'indestructible'])]; layer(g); } } });
      return true;
    }
    // Chart a Course
    case 'chart': { once('d', () => draw(g, me, 2)); if ((P.atkN ?? 0) > 0 && P.atkDefs?.turn === g.turn + 0 ? false : false) return true; if (attackedThisTurn(g, me)) return true; if (P.hand.length) { const d = pick(api, ':d', me, [...P.hand], 1, 1, 'hand', `${srcName}: discard a card.`)[0]; if (d) once('dd', () => discardCard(g, d)); } return true; }
    // Nasty End
    case 'nasty': { const sac = item.costSacs?.[0]; const n = sac && def(sac).legendary ? 3 : 2; once('x', () => draw(g, me, n)); return true; }
    // Ainok Strike Leader
    case 'ainok': {
      const A = (P as typeof P & { b4gAtk?: { turn: number; uids: number[] } }).b4gAtk;
      const atk = A && A.turn === g.turn ? A.uids : [];
      const ok = atk.some(u => { const c = locate(g, u)?.c; return u === item.sourceUid || (!!c && (isCommander(g, c) || (c.origId !== undefined && g.players[ownerOf(c)].commanderIds.includes(c.origId)))); });
      if (!ok) return true;
      once('x', () => { for (const o of opponents(g, me)) { const tok = createToken(g, me, { name: 'Goblin', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Goblin'] }, { tapped: true }); tok.attacking = o.id; } });
      return true;
    }
    // The Council of Four
    case 'councilDraw': { const who = item.event?.player; if (who === undefined || g.active !== who) return true; once('x', () => draw(g, me, 1)); return true; }
    case 'councilCast': { const who = item.event?.player; if (who === undefined || g.active !== who) return true; once('x', () => { createToken(g, me, { name: 'Knight', p: 2, t: 2, colors: ['W'], types: ['Creature'], sub: ['Knight'] }); }); return true; }
    // Generous Plunderer
    case 'plunderer': {
      once('x', () => { const s = src(api); const v = s?.attacking; if (!s || v === undefined) return; const n = bf(g, v).filter(c => isType(c, 'Artifact')).length; if (n > 0) dealDamage(g, s.id, s, { player: v }, n); });
      return true;
    }
    // Quartzwood Crasher
    case 'quartz': {
      once('x', () => {
        const hits = (g as Game & { b4gHits?: { src: number; ctl: number; player: number; amt: number; trample: boolean }[] }).b4gHits ?? [];
        const to = (item.event as { b4gTo?: number } | undefined)?.b4gTo;
        const players = to !== undefined ? [to] : [...new Set(hits.filter(h => h.ctl === me && h.trample).map(h => h.player))];
        for (const pl of players) { const x = hits.filter(h => h.ctl === me && h.trample && h.player === pl).reduce((a, h) => a + h.amt, 0); if (x > 0) createToken(g, me, { name: 'Dinosaur Beast', p: x, t: x, colors: ['G'], types: ['Creature'], sub: ['Dinosaur', 'Beast'], kws: ['trample'] }); }
      });
      return true;
    }
    // Electro
    case 'electro': {
      let paid = 0;
      for (let x = 20; x >= 1; x--) { if (!planPayment(P, { generic: x })) continue; if (!yes(api, `:x${x}`, me, `${srcName}: pay {${x}}?`)) continue; paid = x; break; }
      if (!paid) return true;
      const pk = 'paid'; if (!(pk in ctx.ans)) { ctx.ans[pk] = pay(g, P, { generic: paid }); }
      if (!ctx.ans[pk]) return true;
      const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; g.pending.push({ controller: me, sourceId: item.sourceId, sourceUid: item.sourceUid, trig: { on: 'x', label: `${srcName} deals ${paid} damage to target player`, effects: [S('electroDmg', { n: paid })], tslots: [{ who: 'player', harm: true }] }, event: { player: me } }); }
      return true;
    }
    case 'electroDmg': { once('x', () => { const pid = tgtPlayer(api); const n = (api.e as { n?: number }).n ?? 0; if (pid !== undefined && n > 0) dealDamage(g, item.sourceId, locate(g, item.sourceUid)?.c, { player: pid }, n); }); return true; }
    // Tyrite Sanctum
    case 'tyrite': { once('x', () => { const c = tgtCard(api); if (!c || !findCard(g, c.uid)) return; (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, addSub: ['God'] }); addCounters(g, c, '+1/+1', 1); layer(g); }); return true; }
    // Ulamog
    case 'ulamog': {
      once('x', () => { const s = src(api); const v = s?.attacking; if (v === undefined) return; const p = g.players[v]; const cs = p.library.splice(Math.max(0, p.library.length - 20), 20); p.exile.push(...cs); log(g, `${p.name} exiles the top ${cs.length} cards of their library.`); });
      return true;
    }
    // Pollywog Prodigy
    case 'pollywog': { const s = src(api); const c = ev(api); if (!s || !c) return true; if (isType(c, 'Creature')) return true; if (cmc(def(c)) >= power(g, s)) return true; once('x', () => draw(g, me, 1)); return true; }
    // Gleaming Splendor: second card each turn / two players draw
    case 'gleamDraw': { once('x', () => createToken(g, me, TREASURE)); return true; }
    case 'gleamTwo': { once('x', () => { const ps = new Set<number>(); for (const i of [0, 1]) { const t = tgt(api, i); if (t?.player !== undefined) ps.add(t.player); } for (const pid of ps) draw(g, pid, 1); }); return true; }
    // Intruder Alarm
    case 'intruder': { once('x', () => { for (const c of allCreatures(g)) if (c.tapped) { c.tapped = false; } }); return true; }
    // Wave Goodbye
    case 'wave': { once('x', () => { for (const c of allCreatures(g)) if (!ctr(c, '+1/+1')) moveCard(g, c, 'hand'); }); return true; }
    // The Last Agni Kai
    case 'agni': {
      once('x', () => {
        const a = tgtCard(api, 0), b = tgtCard(api, 1);
        if (a && b && findCard(g, a.uid) && findCard(g, b.uid)) {
          const pa = power(g, a), pb = power(g, b);
          const before = b.damage; dealDamage(g, a.id, a, { card: b }, pa); dealDamage(g, b.id, b, { card: a }, pb);
          const lethal = Math.max(0, toughness(g, b) - before); const excess = Math.max(0, pa - lethal);
          if (excess > 0) { for (let i = 0; i < excess; i++) P.pool.push('R'); log(g, `${pname(g, me)} adds ${excess} {R}.`); }
        }
        P.b4gPersistRT = g.turn;
      });
      return true;
    }
    // Matzalantli
    case 'matz': { once('x', () => { const s = src(api); if (s && !s.face) { flip(s); layer(g); log(g, `${srcName} transforms into ${nm(s)}.`); } }); return true; }
    // Summon: Fenrir
    case 'fenrir2': { once('x', () => { P.b4gFenrirT = g.turn; }); return true; }
    case 'fenrir3': {
      once('x', () => { const mine = creaturesOf(g, me); if (!mine.length) return; const best = Math.max(...allCreatures(g).map(c => power(g, c))); if (mine.some(c => power(g, c) === best)) draw(g, me, 1); });
      return true;
    }
    // Summon: Titan III
    case 'titan3': {
      once('x', () => { const c = tgtCard(api); if (!c || !findCard(g, c.uid)) return; const x = landsOf(g, me).length; c.pp += x; c.pt += x; c.kw = [...new Set([...(c.kw ?? []), 'trample'])]; layer(g); });
      return true;
    }
    // Fists of Flame
    case 'fists': {
      once('d', () => draw(g, me, 1));
      once('x', () => { const c = tgtCard(api); if (!c || !findCard(g, c.uid)) return; const n = drawnThis(g, me); c.pp += n; c.kw = [...new Set([...(c.kw ?? []), 'trample'])]; layer(g); });
      return true;
    }
    // Halo Fountain
    case 'halo1': { once('x', () => createToken(g, me, { name: 'Citizen', p: 1, t: 1, colors: ['G', 'W'], types: ['Creature'], sub: ['Citizen'] })); return true; }
    case 'halo2': { once('x', () => draw(g, me, 1)); return true; }
    case 'halo3': { once('x', () => winGame(g, me)); return true; }
    // Talion
    case 'talion': {
      const s = src(api); const c = ev(api); if (!s || !c || !s.chosenType) return true;
      const n = +s.chosenType; const d = def(c);
      const hit = cmc(d) === n || (d.types.includes('Creature') && ((d.power ?? -1) === n || (d.toughness ?? -1) === n));
      if (!hit) return true;
      once('x', () => { const who = item.event?.player; if (who !== undefined) loseLife(g, who, 2); draw(g, me, 1); });
      return true;
    }
    // Massacre Girl
    case 'massacre': {
      once('x', () => { massacreHit(g, me, item.sourceUid); });
      const dk = 'w'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; (g.watch ??= []).push({ uid: undefined, ev: 'dies', controller: me, sourceId: item.sourceId, sourceUid: item.sourceUid, label: 'each creature other than Massacre Girl gets -1/-1 until end of turn', effects: [S('massacreAgain')], until: 'eot', b4gAny: true } as never); }
      return true;
    }
    case 'massacreAgain': { once('x', () => massacreHit(g, me, item.sourceUid)); return true; }
    default: return false;
  }
}

function massacreHit(g: Game, me: number, srcUid: number) {
  for (const c of allCreatures(g)) if (c.uid !== srcUid) { c.pp -= 1; c.pt -= 1; }
  layer(g); log(g, `Each creature other than Massacre Girl gets -1/-1 until end of turn.`);
  void me;
}
function attackedThisTurn(g: Game, pid: number) { return (g.players[pid].atkN ?? 0) > 0; }
function canCastNowOk(g: Game, pid: number, c: Card) { void g; void pid; return !isType(c, 'Land'); }
function flip(c: Card) { const b = CARDS[c.id]?.back; if (!b) return; CARDS[b.id] ??= b; c.face = c.id; c.id = b.id; }
function runScry(api: FrcApi, n: number) {
  const { g, me, P } = api; const k = Math.min(n, P.library.length); if (!k) return;
  const top = P.library.slice(-k).reverse();
  const a = api.ask<{ top: number[]; away: number[] }>(api.key + ':scry', { pid: me, kind: 'scry', cards: top, mode: 'scry', text: `Scry ${k}.` });
  api.once('scry', () => { for (const c of top) P.library = P.library.filter(x => x !== c); for (const u of [...a.top].reverse()) { const c = top.find(x => x.uid === u); if (c) P.library.push(c); } for (const u of a.away) { const c = top.find(x => x.uid === u); if (c) P.library.unshift(c); } });
}
function searchBasic(api: FrcApi, k: string, pid: number) {
  const { g } = api; const p = g.players[pid];
  const pool = p.library.filter(c => def(c).basic && isType(c, 'Land'));
  if (!pool.length) { shuffle(g, p.library); return; }
  emit(g, 'searchLib', { player: pid });
  const c = pick(api, k, pid, pool, 0, 1, 'library', `Search your library for a basic land card.`)[0];
  api.once('sb' + k, () => { if (c && p.library.includes(c)) { p.library = p.library.filter(x => x !== c); moveCard(g, c, 'battlefield', { ctl: pid, tapped: true }); } shuffle(g, p.library); });
}
const REPL_RING: TokenSpec = { name: 'Replicated Ring', colors: [], types: ['Artifact'], sub: [], ext: { text: '{T}: Add one mana of any color.', mana: [{ add: ['ANY'] }] } };
const EVERYWHERE: TokenSpec = { name: 'Everywhere', colors: [], types: ['Land'], sub: ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'] };
