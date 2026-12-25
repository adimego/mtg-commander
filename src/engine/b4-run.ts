/** Runtime bodies for Popular Batch 4 scripts (kinds prefixed 'b4:'). Replay-safe via api.once / api.ask. */
import type { Card, Game } from './engine';
import { proliferateChoose, opponents, power, subtypes, layer,
  changeControl, planPayment, pay,
  addCounters, addPlayerCounters, COLORS, cmc, createToken, ctl, dealDamage, def, destroy, discardCard, draw, emit, findCard, gainLife, isType, locate, log, loseLife, moveCard, refPlayers, sacrifice, shuffle,
} from './engine';
import type { FrcApi } from './frc';
import type { TokenSpec } from './types';
import { milled, pickCards, tgt, yes } from './b3-run';
import { addTempRepl } from './replacements';
import { nm, allBf } from './scripts/kit';
import { poolAdd } from './rules/mana-prov';

const frontFaceSafe = (c: Card) => { if (c.face) { c.id = c.face; delete c.face; } };
const MARIT_LAGE: TokenSpec = { name: 'Marit Lage', legendary: true, p: 20, t: 20, colors: ['B'], types: ['Creature'], sub: ['Avatar'], kws: ['flying', 'indestructible'] };
const SOLDIER: TokenSpec = { name: 'Human Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Human', 'Soldier'] };
const OGRE: TokenSpec = { name: 'Ogre', p: 3, t: 3, colors: ['R'], types: ['Creature'], sub: ['Ogre'] };
const SPIDER: TokenSpec = { name: 'Spider', p: 2, t: 2, colors: ['G'], types: ['Creature'], sub: ['Spider'], kws: ['reach'] };
const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
const COMBAT_STEPS = ['beginCombat', 'attackers', 'blockers', 'firstStrike', 'damage', 'endCombat'];
const playerTarget = (api: FrcApi): number | undefined => (api.ctx.item.targets ?? []).find(t => t?.player !== undefined)?.player;

export function runB4Impl(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key; void createToken;
  switch (kind) {
    // ---- 4a: spree / modal ----
    case 'gthCombat': once('x', () => { if (g.active === me && COMBAT_STEPS.includes(g.step)) { g.extraAfterCombat = (g.extraAfterCombat ?? 0) + 1; log(g, `${P.name} will get an additional combat phase after this combat.`); } }); break;
    case 'gthWatch': once('x', () => {
      const opp = playerTarget(api); if (opp === undefined) return;
      g.turnWatch = [...(g.turnWatch ?? []).filter(w => w.turn === g.turn), { turn: g.turn, ev: 'combatDamagePlayer', toPlayer: opp, subjCtl: me, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'create a tapped Treasure', effects: [{ op: 'token', n: 1, pl: 'you', tok: TREASURE, tapped: true }] }];
      log(g, `${srcName}: whenever a creature ${P.name} controls deals combat damage to ${g.players[opp].name} this turn, ${P.name} creates a tapped Treasure.`);
    }); break;
    case 'raidCtrs': once('x', () => { const pid = playerTarget(api); if (pid === undefined) return; for (const c of g.players[pid].battlefield.filter(x => isType(x, 'Creature'))) addCounters(g, c, '+1/+1', 1); }); break;
    case 'smugMill': {
      if (!('m' in ctx.ans)) ctx.ans.m = milled(g, me, 4).map(c => c.uid);
      const cs = (ctx.ans.m as number[]).map(u => P.graveyard.find(c => c.uid === u)).filter((c): c is Card => !!c && (isType(c, 'Creature') || isType(c, 'Land')));
      const pick = pickCards(api, ':pick', me, cs, 0, 2, 'graveyard', `${srcName}: put up to two creature and/or land cards milled this way into your hand.`);
      once('h', () => { for (const c of pick) if (P.graveyard.includes(c)) { moveCard(g, c, 'hand'); log(g, `${P.name} puts ${nm(c)} into their hand.`); } });
      break;
    }
    case 'dirgeReturn': {
      const first = pickCards(api, ':a', me, P.graveyard.filter(c => isType(c, 'Creature') && cmc(def(c)) <= 4), 0, 1, 'graveyard', `${srcName}: return up to two creature cards with total mana value 4 or less (first card).`);
      const left = 4 - (first[0] ? cmc(def(first[0])) : 4);
      const second = first[0] ? pickCards(api, ':b', me, P.graveyard.filter(c => c !== first[0] && isType(c, 'Creature') && cmc(def(c)) <= left), 0, 1, 'graveyard', `${srcName}: choose a second creature card (mana value ${left} or less).`) : [];
      once('r', () => { for (const c of [...first, ...second]) if (P.graveyard.includes(c)) moveCard(g, c, 'battlefield', { ctl: me }); });
      break;
    }
    case 'seasonCounter': {
      const cs = P.battlefield.filter(c => isType(c, 'Creature')); if (!cs.length) break;
      const [c] = pickCards(api, ':c', me, cs, 1, 1, 'battlefield', `${srcName}: put a +1/+1 counter on a creature you control; it gains vigilance and trample until end of turn.`);
      once('x', () => { if (!c || !findCard(g, c.uid)) return; addCounters(g, c, '+1/+1', 1); c.kw = [...(c.kw ?? []), 'vigilance', 'trample']; log(g, `${nm(c)} gains vigilance and trample until end of turn.`); });
      break;
    }
    case 'seasonDestroy': {
      const ty = api.ask<string>(key + ':ty', { pid: me, kind: 'color', options: ['Artifact', 'Enchantment'], text: `${srcName}: choose artifact or enchantment. Destroy all permanents of the chosen type.` });
      once('x', () => { log(g, `${P.name} chooses ${ty.toLowerCase()}.`); for (const c of allBf(g).filter(x => isType(x, ty))) destroy(g, c); });
      break;
    }
    case 'gainTwiceX': once('x', () => { const n = 2 * (ctx.item.x ?? 0); for (const pid of refPlayers(g, ctx, e.pl)) { gainLife(g, pid, n); log(g, `${g.players[pid].name} gains ${n} life.`); } }); break;
    // ---- 4a: graveyard casting ----
    case 'grantFb': once('x', () => { const c = tgt(g, ctx); if (!c || !P.graveyard.includes(c)) return; c.fbT = g.turn; log(g, `${nm(c)} gains flashback until end of turn (its mana cost).`); }); break;
    case 'pastInFlames': once('x', () => { const cs = P.graveyard.filter(c => isType(c, 'Instant') || isType(c, 'Sorcery')); for (const c of cs) c.fbT = g.turn; log(g, `${cs.length} instant and sorcery card${cs.length === 1 ? '' : 's'} in ${P.name}'s graveyard gain flashback until end of turn.`); }); break;
    case 'chainer': once('x', () => { P.chainer = { turn: g.turn, n: (P.chainer?.turn === g.turn ? P.chainer.n : 0) + 1 }; log(g, `${P.name} may cast a creature spell from their graveyard this turn.`); }); break;
    case 'chainerHaste': once('x', () => { const c = ctx.item.evCard && findCard(g, ctx.item.evCard.uid); if (!c || (c.wasCast && c.castFrom === 'hand')) return; (c.nx ??= { by: me, p: 0, t: 0, kw: [] }).kw.push('haste'); log(g, `${nm(c)} gains haste until ${P.name}'s next turn.`); }); break;
    // ---- 4a: top of library ----
    case 'caseSolve': once('x', () => { const src = findCard(g, ctx.item.sourceUid); if (!src || src.solved || P.battlefield.filter(c => isType(c, 'Land')).length < 7) return; src.solved = true; log(g, `${nm(src)} is solved.`); emit(g, 'caseSolved', { player: me }, src); }); break;
    case 'scrollRack': {
      const ex = pickCards(api, ':ex', me, [...P.hand], 0, P.hand.length, 'hand', `${srcName}: exile any number of cards from your hand face down; you'll put that many cards from the top of your library into your hand, then put the exiled cards back on top in any order.`);
      once('m', () => {
        P.hand = P.hand.filter(c => !ex.includes(c)); P.exile.push(...ex);
        const k = Math.min(ex.length, P.library.length); const top = P.library.splice(P.library.length - k, k).reverse(); P.hand.push(...top);
        log(g, `${P.name} exiles ${ex.length} card${ex.length === 1 ? '' : 's'} face down and puts ${k} card${k === 1 ? '' : 's'} from the top of their library into their hand.`);
      });
      const order = ex.length > 1 ? api.ask<{ order: number[] }>(key + ':o', { pid: me, kind: 'orderTop', cards: ex, text: `${srcName}: put the exiled cards on top of your library in any order (1 = top).` }).order : ex.map(c => c.uid);
      once('t', () => {
        const seq = [...order.map(u => ex.find(c => c.uid === u)).filter((c): c is Card => !!c), ...ex.filter(c => !order.includes(c.uid))].filter(c => P.exile.includes(c));
        P.exile = P.exile.filter(c => !seq.includes(c)); P.library.push(...[...seq].reverse());
        if (seq.length) log(g, `${P.name} puts ${seq.length} card${seq.length === 1 ? '' : 's'} on top of their library.`);
      });
      break;
    }
    case 'puzzleBox': {
      const pid = ctx.item.event?.player ?? g.active; const q = g.players[pid]; if (!q || q.lost) break;
      if (!('h' in ctx.ans)) ctx.ans.h = q.hand.map(c => c.uid);
      const hand = (ctx.ans.h as number[]).map(u => q.hand.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const order = hand.length > 1 ? api.ask<{ order: number[] }>(key + ':o', { pid, kind: 'orderTop', cards: hand, text: `${srcName}: put your hand on the bottom of your library in any order (1 = closest to the top).` }).order : hand.map(c => c.uid);
      once('b', () => {
        const seq = [...order.map(u => hand.find(c => c.uid === u)).filter((c): c is Card => !!c), ...hand.filter(c => !order.includes(c.uid))];
        q.hand = q.hand.filter(c => !seq.includes(c)); q.library.unshift(...[...seq].reverse());
        log(g, `${q.name} puts ${seq.length} card${seq.length === 1 ? '' : 's'} from their hand on the bottom of their library.`);
      });
      draw(g, pid, hand.length);
      break;
    }
    // ---- 4b: replacement effects and rules ----
    case 'chatterfangPump': once('x', () => { const c = tgt(g, ctx); const x = ctx.item.x ?? 0; if (!c || !findCard(g, c.uid) || !x) return; c.pp += x; c.pt -= x; log(g, `${nm(c)} gets +${x}/-${x} until end of turn.`); }); break;
    case 'kalonianDouble': once('x', () => { for (const c of P.battlefield) if (isType(c, 'Creature') && (c.counters?.['+1/+1'] ?? 0) > 0) addCounters(g, c, '+1/+1', c.counters!['+1/+1']); log(g, `${srcName}: the number of +1/+1 counters on each creature ${P.name} controls is doubled.`); }); break;
    case 'awbo': once('x', () => {
      const n = ctx.item.event?.amount ?? 0; if (n <= 0) return;
      const t = ctx.item.targets?.[0]; const src = findCard(g, ctx.item.sourceUid);
      if (!t) return;
      dealDamage(g, ctx.item.sourceId, src, t.player !== undefined ? { player: t.player } : { card: findCard(g, t.card!) }, n);
    }); break;
    case 'twitchingDoll': once('x', () => {
      const src = g.players.flatMap(p => [...p.graveyard, ...p.exile]).find(c => c.uid === ctx.item.sourceUid) ?? findCard(g, ctx.item.sourceUid);
      const n = Object.values(src?.lastCtrs ?? {}).reduce((x, y) => x + Math.max(0, y), 0);
      for (let i = 0; i < n; i++) createToken(g, me, SPIDER);
      log(g, `${srcName}: ${n} Spider token${n === 1 ? '' : 's'} (${n} counter${n === 1 ? '' : 's'} on it).`);
    }); break;
    case 'giftViper': once('x', () => { const c = tgt(g, ctx); if (!c || !findCard(g, c.uid)) return; addCounters(g, c, '+1/+1', 1, me); addCounters(g, c, 'reach', 1, me); addCounters(g, c, 'deathtouch', 1, me); c.tapped = false; log(g, `${nm(c)} gets a +1/+1, a reach and a deathtouch counter and is untapped.`); }); break;
    case 'contagionEtb': once('x', () => { const pid = playerTarget(api); if (pid === undefined) return; for (const c of [...g.players[pid].battlefield]) if (isType(c, 'Creature')) addCounters(g, c, '-1/-1', 1, me); }); break;
    case 'deflectingPalm': {
      const src = findCard(g, ctx.item.sourceUid) ?? ctx.item.card;
      // Any source may be chosen: permanents, spells and abilities on the stack, and cards in other zones (e.g. a dies trigger's source).
      // Choosing isn't targeting, and a card in a hidden zone may be chosen (CR 101.4a): hands and libraries are included too.
      const zoneCards = g.players.flatMap(p => [...p.battlefield, ...p.graveyard, ...p.exile, ...p.command, ...p.hand, ...p.library]);
      const opts = [...new Set([...allBf(g), ...g.stack.map(s => s.card).filter((c): c is Card => !!c), ...zoneCards])].filter(c => c.uid !== ctx.item.sourceUid && c.uid !== src?.uid);
      if (!opts.length) { once('x', () => log(g, `${srcName}: there is no source to choose.`)); break; }
      const pick = pickCards(api, ':src', me, opts, 1, 1, 'battlefield', `${srcName}: choose a source.`);
      once('x', () => { const c = pick[0]; if (!c) return; addTempRepl(g, { ev: 'damage', pl: 'you', toPlayersOnly: true, srcUid: c.uid, once: true, until: 'eot', instead: { k: 'reflect' }, text: srcName }, me, src?.uid ?? ctx.item.sourceUid); log(g, `${srcName}: the next time ${nm(c)} would deal damage to ${P.name} this turn, prevent it and deal that much to ${nm(c)}'s controller.`); });
      break;
    }
    case 'shuffleSelf': once('x', () => { const c = P.graveyard.find(x => x.uid === ctx.item.sourceUid) ?? g.players.flatMap(p => p.graveyard).find(x => x.uid === ctx.item.sourceUid); if (!c) return; const o = g.players[c.owner]; o.graveyard = o.graveyard.filter(x => x !== c); o.library.push(c); shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library.`); }); break;
    case 'obscuringHaze': once('x', () => { addTempRepl(g, { ev: 'damage', byOppCreatures: true, until: 'eot', instead: { k: 'prevent' }, text: srcName }, me, ctx.item.sourceUid); log(g, `${srcName}: damage that would be dealt this turn by creatures ${P.name}'s opponents control is prevented.`); }); break;
    case 'mutational': once('x', () => {
      const cs = P.battlefield.filter(c => Object.values(c.counters ?? {}).some(v => v > 0));
      for (const c of cs) c.kw = [...(c.kw ?? []), 'hexproof', 'indestructible'];
      if (cs.length) addTempRepl(g, { ev: 'damage', toUids: cs.map(c => c.uid), until: 'eot', instead: { k: 'prevent' }, text: srcName }, me, ctx.item.sourceUid);
      log(g, `${srcName}: ${cs.map(nm).join(', ') || 'no permanents'} gain hexproof and indestructible; damage to them is prevented this turn.`);
    });
    { const times = P.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'prolifTwice')) ? 2 : 1;
      for (let i = 0; i < times; i++) proliferateChoose(g, ctx, me, `${key}:prolif${i}`); }
    break;
    case 'darknessReturn': once('x', () => {
      const pool = g.players.flatMap(p => p.exile).filter(c => c.exBy === ctx.item.sourceUid && isType(c, 'Creature'));
      if (!pool.length) { log(g, `${srcName}: no creature card exiled with it.`); return; }
      ctx.ans._pool = pool.map(c => c.uid);
    });
    if (kind === 'darknessReturn') {
      const pool = ((ctx.ans._pool as number[] | undefined) ?? []).map(u => g.players.flatMap(p => p.exile).find(c => c.uid === u)).filter((c): c is Card => !!c);
      if (pool.length) { const pick = pickCards(api, ':c', me, pool, 1, 1, 'exile', `${srcName}: put a creature card exiled with it onto the battlefield tapped.`); once('r', () => { const c = pick[0]; if (!c) return; moveCard(g, c, 'battlefield', { ctl: me, tapped: true }); if (findCard(g, c.uid)) addCounters(g, c, '+1/+1', 2, me); }); }
      break;
    }
    break;
    case 'eldraziShuffle': once('x', () => { const o = g.players.flatMap(p => p.graveyard).find(x => x.uid === ctx.item.sourceUid); const owner = o ? g.players[o.owner] : g.players[ctx.item.card?.owner ?? me]; const cs = [...owner.graveyard]; owner.graveyard = []; owner.library.push(...cs); shuffle(g, owner.library); log(g, `${owner.name} shuffles their graveyard into their library (${srcName}).`); }); break;
    case 'waterCrystalMill': once('x', () => { for (const q of g.players) if (q.id !== me && !q.lost) milled(g, q.id, P.hand.length); }); break;
    case 'merenExp': once('x', () => addPlayerCounters(g, me, 'experience', 1, me)); break;
    case 'merenEnd': once('x', () => { const c = (ctx.item.targets ?? []).map(t => t?.card !== undefined ? g.players.flatMap(p => p.graveyard).find(x => x.uid === t!.card) : undefined).find(Boolean); if (!c) return; if (cmc(def(c)) <= (P.experience ?? 0)) { moveCard(g, c, 'battlefield', { ctl: me }); log(g, `${srcName} returns ${nm(c)} to the battlefield.`); } else { moveCard(g, c, 'hand'); log(g, `${nm(c)} is put into ${g.players[c.owner].name}'s hand.`); } }); break;
    case 'betraysTake': case 'tergridTake': once('x', () => { const c = ctx.item.evCard; if (!c || c.token) return; const l = locate(g, c.uid); if (l?.zone !== 'graveyard') return; moveCard(g, c, 'battlefield', { ctl: me }); log(g, `${srcName} puts ${nm(c)} onto the battlefield under ${P.name}'s control.`); }); break;
    case 'lantern': {
      const pid = playerTarget(api); if (pid === undefined) break; const q = g.players[pid];
      const nl = q.battlefield.filter(c => !isType(c, 'Land'));
      let mode = 'life';
      if (nl.length && yes(api, ':s', pid, `${srcName}: sacrifice a nonland permanent instead of losing 3 life?`)) mode = 'sac';
      else if (q.hand.length && yes(api, ':d', pid, `${srcName}: discard a card instead of losing 3 life?`)) mode = 'discard';
      if (mode === 'sac') { const pick = pickCards(api, ':sp', pid, nl, 1, 1, 'battlefield', `${srcName}: sacrifice a nonland permanent.`); once('x', () => { const c = pick[0]; if (c && findCard(g, c.uid)) sacrifice(g, c); else loseLife(g, pid, 3); }); }
      else if (mode === 'discard') { const pick = pickCards(api, ':dp', pid, q.hand, 1, 1, 'hand', `${srcName}: discard a card.`); once('x', () => { const c = pick[0]; if (c && q.hand.includes(c)) discardCard(g, c); else loseLife(g, pid, 3); }); }
      else once('x', () => loseLife(g, pid, 3));
      break;
    }
    case 'forgottenCellar': once('x', () => { P.gyCastT = g.turn; addTempRepl(g, { ev: 'toGy', pl: 'you', until: 'eot', instead: { k: 'exile' }, text: srcName }, me, ctx.item.sourceUid); log(g, `${P.name} may cast spells from their graveyard this turn; cards that would be put into their graveyard this turn are exiled instead.`); }); break;
    case 'darkDepthsTrig': once('x', () => {
      const c = findCard(g, ctx.item.sourceUid); if (!c) return;
      sacrifice(g, c);
      if (findCard(g, c.uid)) { log(g, `${nm(c)} couldn't be sacrificed.`); return; }
      createToken(g, me, MARIT_LAGE);
    }); break;

    // ---- 4c: mana ----
    case 'addProduced': case 'lensAdd': once('x', () => {
      const ev = ctx.item.evCard; if (!ev) return;
      const lens = kind === 'lensAdd' ? findCard(g, ctx.item.sourceUid) : undefined;
      if (kind === 'lensAdd') {
        if (!lens) return;
        const ex = g.players.flatMap(q => q.exile).find(x => x.exBy === lens.uid);
        if (!ex || def(ex).name !== def(ev).name) return;
      }
      const who = ctl(ev);
      const types = new Set<string>();
      for (const m of (ctx.item.event?.mana ?? []) as string[]) { const s = m.split('@')[0]; if (s === 'ANY') for (const k of COLORS) types.add(k); else if (s.includes('|')) for (const k of s.split('|')) types.add(k); else types.add(s); }
      if (!types.size) return;
      const list = [...types];
      const add = list.length === 1 ? list[0] : list.length >= 6 ? 'ANY' : list.join('|');
      poolAdd(g.players[who], add, ev);
      log(g, `${srcName}: ${g.players[who].name} adds one mana of any type ${nm(ev)} produced.`);
    }); break;
    case 'vorinclexLock': once('x', () => { const ev = ctx.item.evCard; if (!ev || !findCard(g, ev.uid)) return; ev.skipUntap = ctl(ev); log(g, `${nm(ev)} doesn't untap during its controller's next untap step (${srcName}).`); }); break;

    case 'viviMana': once('x', () => {
      const src = findCard(g, ctx.item.sourceUid); const x = Math.max(0, src ? power(g, src) : 0);
      for (let i = 0; i < x; i++) poolAdd(P, 'U|R', src);
      log(g, `${P.name} adds ${x} mana in any combination of {U} and/or {R} (${srcName}).`);
    }); break;
    case 'comboMana': once('x', () => {
      const k = typeof e.n === 'number' ? e.n : 0; const sym = e.text === 'UBR' ? 'U|B|R' : 'ANY';
      const mi = P.battlefield.find(c => c.uid === ctx.item.sourceUid);
      const tag = mi && e.text !== 'UBR' && e.n === 2 ? '@legendary:' : '';
      void tag;
      for (let i = 0; i < k; i++) poolAdd(P, sym, mi);
      log(g, `${P.name} adds ${k} mana in any combination of ${sym === 'ANY' ? 'colors' : '{U}, {B}, and/or {R}'}.`);
    }); break;
    case 'havensMana': once('x', () => {
      const cols = COLORS.filter(k => P.graveyard.some(c => def(c).legendary && isType(c, 'Creature') && def(c).colors.includes(k)));
      if (!cols.length) { log(g, `${srcName}: no legendary creature cards in the graveyard, so no mana is added.`); return; }
      poolAdd(P, cols.length >= 5 ? 'ANY' : cols.join('|'), findCard(g, ctx.item.sourceUid));
      log(g, `${P.name} adds one mana of any color among legendary creature cards in their graveyard (${cols.join('')}).`);
    }); break;
    case 'codsworthAttach': once('x', () => {
      const ts = (ctx.item.targets ?? []).filter(Boolean); const a = ts[0]?.card !== undefined ? findCard(g, ts[0]!.card!) : undefined; const h = ts[1]?.card !== undefined ? findCard(g, ts[1]!.card!) : undefined;
      if (!a || !h) return; a.attachedTo = h.uid; log(g, `${P.name} attaches ${nm(a)} to ${nm(h)} (${srcName}).`); layer(g);
    }); break;
    case 'carpet': {
      const src = findCard(g, ctx.item.sourceUid); if (!src || src.carpetT === g.turn) break;
      const opp = playerTarget(api); if (opp === undefined) break;
      const x = g.players[opp].battlefield.filter(c => isType(c, 'Land') && subtypes(def(c)).includes('Island')).length;
      if (x <= 0) break;
      if (!yes(api, ':may', me, `${srcName}: add ${x} mana of any one color?`)) break;
      const col = api.ask<string>(key + ':col', { pid: me, kind: 'color', options: [...COLORS], text: `${srcName}: choose a color.` });
      once('x', () => { src.carpetT = g.turn; for (let i = 0; i < x; i++) poolAdd(P, col, src); log(g, `${P.name} adds ${x} {${col}} (${srcName}).`); });
      break;
    }
    case 'orreryDraw': once('x', () => { const cols = COLORS.filter(k => P.battlefield.some(c => def(c).colors.includes(k))).length; for (let i = 0; i < cols; i++) draw(g, me, 1); log(g, `${srcName}: ${P.name} draws ${cols} card${cols === 1 ? '' : 's'}.`); }); break;
    case 'ventmaw': once('x', () => { for (const s of ['R', 'R', 'R', 'G', 'G', 'G']) poolAdd(P, s, findCard(g, ctx.item.sourceUid)); for (let vi = P.pool.length - 6; vi < P.pool.length; vi++) P.pool[vi] = P.pool[vi] + '@eot'; P.ventEot = g.turn; log(g, `${P.name} adds {R}{R}{R}{G}{G}{G}; this mana isn't lost as steps and phases end (${srcName}).`); }); break;
    case 'neheb': once('x', () => { const n = opponents(g, me).reduce((t, o) => t + ((o.lostLife ?? 0)), 0); for (let i = 0; i < n; i++) poolAdd(P, 'R', findCard(g, ctx.item.sourceUid)); log(g, `${P.name} adds ${n} {R} (${srcName}).`); }); break;

    // ---- 4c: costs ----
    case 'balefulAlt': once('x', () => {
      const c = ctx.item.card ?? locate(g, ctx.item.sourceUid)?.c; if (!c?.altPaid) return;
      const opps = opponents(g, me); if (!opps.length) return;
      const pid = opps.length > 1 ? api.ask<number>(key + ':opp', { pid: me, kind: 'player', players: opps.map(o => o.id), text: `${srcName}: choose an opponent to draw a card.` }) : opps[0].id;
      draw(g, pid, 1); log(g, `${g.players[pid].name} draws a card (${srcName}).`);
    }); break;
    case 'cavernHoard': once('x', () => { const pid = ctx.item.event?.player; if (pid === undefined) return; const n = g.players[pid].battlefield.filter(c => isType(c, 'Artifact')).length; for (let i = 0; i < n; i++) createToken(g, me, TREASURE); log(g, `${srcName}: ${P.name} creates ${n} Treasure token${n === 1 ? '' : 's'}.`); }); break;

    // ---- 4c: costs and combat ----
    case 'coppercoats': once('x', () => {
      const tg = (ctx.item.targets ?? []).filter((t): t is { player: number } => !!t && t.player !== undefined).map(t => t.player);
      const n = [...new Set(tg)].reduce((s, pid) => s + g.players[pid].battlefield.filter(c => isType(c, 'Creature')).length, 0);
      for (let i = 0; i < n; i++) createToken(g, me, SOLDIER);
      log(g, `${srcName}: ${P.name} creates ${n} 1/1 white Human Soldier token${n === 1 ? '' : 's'}.`);
    }); break;
    case 'blackGate': once('x', () => {
      const c = tgt(g, ctx); if (!c) return;
      const alive = g.players.filter(q => !q.lost); const m = Math.max(...alive.map(q => q.life));
      const cands = alive.filter(q => q.life === m).map(q => q.id);
      const pid = cands.length === 1 ? cands[0] : api.ask<number>(key + ':p', { pid: me, kind: 'player', players: cands, text: `${srcName}: choose a player with the most life or tied for most life.` });
      c.noBlockByP = { pid, t: g.turn }; log(g, `${nm(c)} can't be blocked by creatures ${g.players[pid].name} controls this turn.`);
    }); break;
    case 'alexiosUpkeep': once('x', () => {
      const src = findCard(g, ctx.item.sourceUid); if (!src || !allBf(g).includes(src)) return;
      const who = ctx.item.event?.player ?? g.active;
      if (ctl(src) !== who) changeControl(g, src, who);
      if (src.tapped) { src.tapped = false; src.untapSeen = false; emit(g, 'untaps', { player: who }, src); }
      addCounters(g, src, '+1/+1', 1); src.kw = [...(src.kw ?? []), 'haste'];
      log(g, `${g.players[who].name} gains control of ${nm(src)}, untaps it, puts a +1/+1 counter on it; it gains haste until end of turn.`);
    }); break;
    case 'avenPlot': once('x', () => {
      const t = (ctx.item.targets ?? [])[0]; const it = t?.stack !== undefined ? g.stack.find(x => x.id === t.stack) : undefined;
      const c = it?.card; if (!it || !c) return;
      g.stack = g.stack.filter(x => x !== it);
      if (c.isCopy) { log(g, `${srcName} exiles ${nm(c)} (a copy; it ceases to exist).`); return; }
      frontFaceSafe(c); g.players[c.owner].exile.push(c); c.plotted = g.turn;
      log(g, `${srcName} exiles ${nm(c)}; it becomes plotted.`);
    }); break;
    case 'kazuul': once('x', () => {
      const defPid = ctx.item.event?.player; if (defPid !== me) return;
      const atk = ctx.item.evCard; const by = atk ? ctl(atk) : undefined; if (by === undefined || by === me) return;
      const cost = { generic: 3 }; const can = !!planPayment(g.players[by], cost);
      const pays = can && yes(api, ':pay', by, `${srcName}: pay {3}? If you don't, ${P.name} creates a 3/3 red Ogre creature token.`);
      if (pays && pay(g, g.players[by], cost)) { log(g, `${g.players[by].name} pays {3} (${srcName}).`); return; }
      createToken(g, me, OGRE); log(g, `${srcName}: ${P.name} creates a 3/3 red Ogre creature token.`);
    }); break;
    default: return false;
  }
  void ctl;
  return true;
}
