/** Engine cleanup Phase 3c: opponent-choice cards. Runtime bodies (kinds prefixed 'p3c:'). Replay-safe via api.once / api.ask. */
import type { Card, Game } from './engine';
import {
  addCounters, changeControl, cmc, createToken, ctl, def, discardCard, draw, emit, enter, exileCard, findCard, hasPStatic,
  isType, locate, log, loseLife, moveCard, opponents, putInGy, sacrifice, shuffle, subtypes, typeOptions,
} from './engine';
import type { FrcApi } from './core/registry';
import type { TokenSpec } from './types';
import { askPlayer } from './rules/ask-player';
import { nm } from './scripts/kit';
import { p4bSearchPool } from './rules/p4b';

const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
const VAMPIRE: TokenSpec = { name: 'Vampire', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Vampire'], kws: ['lifelink'] };

const val = (c: Card) => { const d = def(c); return (isType(c, 'Creature') ? (d.power ?? 0) + (d.toughness ?? 0) : 0) + cmc(d) + (isType(c, 'Planeswalker') ? 3 : 0) + (isType(c, 'Land') ? -1 : 0); };
const best = (cs: Card[], n: number) => [...cs].sort((a, b) => val(b) - val(a)).slice(0, n);
const worst = (cs: Card[], n: number) => [...cs].sort((a, b) => val(a) - val(b)).slice(0, n);
const canSearch = (g: Game, pid: number) => !hasPStatic(g, opponents(g, pid).map(o => o.id), 'noSearch');
const targetsOf = (api: FrcApi) => (api.ctx.item.targets ?? []).filter((t): t is NonNullable<typeof t> => !!t);
const playerTargets = (api: FrcApi) => targetsOf(api).map(t => t.player).filter((p): p is number => p !== undefined);
/** APNAP order starting with the active player. */
const apnap = (g: Game, pids: number[]) => { const n = g.players.length; return [...pids].sort((a, b) => ((a - g.active + n) % n) - ((b - g.active + n) % n)); };
const distinctNames = (cs: Card[]) => new Set(cs.map(c => def(c).name)).size === cs.length;

/** Library search by `pid` for up to `max` cards (optionally with different names). Announces the search. */
function searchLib(api: FrcApi, k: string, pid: number, pred: (c: Card) => boolean, max: number, text: string, distinct: boolean): Card[] {
  const { g } = api; const p = g.players[pid];
  if (!canSearch(g, pid)) { log(g, `${p.name} can't search their library.`); return []; }
  const sk = `searched:${api.key}:${k}:${pid}`; if (!(sk in api.ctx.ans)) { api.ctx.ans[sk] = true; emit(g, 'searchLib', { player: pid }); }
  const pool = p4bSearchPool(g, pid, pid, p.library.filter(pred), api.ctx.ans, api.key + k);
  const m = Math.min(max, pool.length);
  let chosen: Card[] = [];
  if (m > 0) {
    if (!distinct) {
      const a = askPlayer<number[]>(api, k, { pid, kind: 'pick', cards: [...pool], min: 0, max: m, zone: 'library', text }, () => best(pool, m).map(c => c.uid), true);
      chosen = a.map(u => pool.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m);
    } else {
      for (let i = 0; i < m; i++) {
        const left = pool.filter(c => !chosen.includes(c) && !chosen.some(x => def(x).name === def(c).name));
        if (!left.length) break;
        const a = askPlayer<number[]>(api, `${k}:${i}`, { pid, kind: 'pick', cards: [...left], min: 0, max: 1, zone: 'library', text: `${text} (${chosen.length}/${m} chosen${chosen.length ? ': ' + chosen.map(nm).join(', ') : ''})` }, () => chosen.length === 0 || i < m ? best(left, 1).map(c => c.uid) : [], true);
        const c = left.find(x => x.uid === a[0]); if (!c) break; chosen.push(c);
      }
    }
  }
  // The found cards stay in the library until the caller moves them (revealed cards are still in the library).
  return chosen;
}


/** "An opponent" (not targeted): the controller picks which opponent chooses when there is more than one. */
function anyOpponent(api: FrcApi, k: string): number | undefined {
  const { g, me, srcName } = api;
  const os = opponents(g, me).filter(o => !o.lost);
  if (!os.length) return undefined;
  if (os.length === 1) return os[0].id;
  const a = askPlayer<number>(api, k, { pid: me, kind: 'player', players: os.map(o => o.id), text: `${srcName}: choose an opponent to make the choice.` }, () => os[0].id);
  return os.some(o => o.id === a) ? a : os[0].id;
}

/** Opponent picks `n` of `found`; returns the chosen cards (all of them if there are not more than `n`). */
function oppChoose(api: FrcApi, opp: number | undefined, found: Card[], n: number, text: string, aiPick: (cs: Card[], n: number) => Card[]): Card[] {
  const { g } = api;
  const k = Math.min(n, found.length);
  if (k <= 0 || opp === undefined || g.players[opp].lost) return [];
  let chosen: Card[];
  if (k === found.length) chosen = [...found];
  else {
    const a = askPlayer<number[]>(api, ':opp', { pid: opp, kind: 'pick', cards: [...found], min: k, max: k, zone: 'revealed', text }, () => aiPick(found, k).map(c => c.uid));
    chosen = a.map(u => found.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
    for (const c of found) if (chosen.length < k && !chosen.includes(c)) chosen.push(c);
  }
  log(g, `${g.players[opp].name} chooses ${chosen.map(nm).join(', ') || 'nothing'}.`);
  return chosen;
}

export function runP3cImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
  switch (kind) {
    // Gifts Ungiven / Intuition: search, reveal, target opponent chooses, chosen to one zone, rest to the other.
    case 'gifts': case 'intuition': {
      const gifts = kind === 'gifts';
      const max = gifts ? 4 : 3; const nChoose = gifts ? 2 : 1;
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const found = searchLib(api, ':s', me, () => true, max, `${srcName}: search your library for ${gifts ? 'up to four' : 'three'} cards${gifts ? ' with different names' : ''}.`, gifts);
        ctx.ans[fk] = found.map(c => c.uid);
        if (found.length) log(g, `${P.name} searches their library and reveals ${found.map(nm).join(', ')}.`); else log(g, `${P.name} searches their library and finds nothing.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      once('x', () => {
        const opp = playerTargets(api)[0];
        const n = Math.min(nChoose, found.length);
        let chosen: Card[] = [];
        if (n > 0 && opp !== undefined && !g.players[opp].lost) {
          if (n === found.length) chosen = [...found];
          else {
            const a = askPlayer<number[]>(api, ':opp', { pid: opp, kind: 'pick', cards: [...found], min: n, max: n, zone: 'revealed', text: `${srcName}: choose ${n === 1 ? 'one' : 'two'} of the revealed cards. ${gifts ? 'The chosen cards go to ' + P.name + "'s graveyard and the rest to their hand." : 'The chosen card goes to ' + P.name + "'s hand and the rest to their graveyard."}` },
              // The opponent gives the caster the least valuable card(s) (Intuition) or sends the most valuable to the graveyard (Gifts).
              () => (gifts ? best(found, n) : worst(found, n)).map(c => c.uid));
            chosen = a.map(u => found.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, n);
            for (const c of found) if (chosen.length < n && !chosen.includes(c)) chosen.push(c);
          }
          if (opp !== undefined) log(g, `${g.players[opp].name} chooses ${chosen.map(nm).join(', ') || 'nothing'}.`);
        }
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          const toGy = gifts ? chosen.includes(c) : !chosen.includes(c);
          if (toGy) putInGy(g, c, 'library'); else P.hand.push(c);
        }
        shuffle(g, P.library);
      });
      return true;
    }
    // Realms Uncharted / Elemental Teachings: Gifts-style search for up to four land cards with different names; an opponent chooses two for the graveyard.
    case 'realms': case 'teachings': {
      const restBf = kind === 'teachings';
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const found = searchLib(api, ':s', me, c => isType(c, 'Land'), 4, `${srcName}: search your library for up to four land cards with different names.`, true);
        ctx.ans[fk] = found.map(c => c.uid);
        if (found.length) log(g, `${P.name} searches their library and reveals ${found.map(nm).join(', ')}.`); else log(g, `${P.name} searches their library and finds nothing.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const opp = found.length > 2 ? anyOpponent(api, ':who') : undefined;
      once('x', () => {
        const chosen = oppChoose(api, opp, found, 2, `${srcName}: choose two of the revealed land cards. The chosen cards go to ${P.name}'s graveyard and the rest ${restBf ? 'onto the battlefield tapped' : "to their hand"}.`, best);
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          if (chosen.includes(c)) putInGy(g, c, 'library');
          else if (restBf) { moveCard(g, c, 'battlefield', { ctl: me, tapped: true }); }
          else P.hand.push(c);
        }
        shuffle(g, P.library);
      });
      return true;
    }
    // Murmurs from Beyond: reveal the top three cards; an opponent chooses one for the graveyard, the rest go to hand.
    case 'murmurs': {
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const top = P.library.slice(-3).reverse();
        ctx.ans[fk] = top.map(c => c.uid);
        log(g, top.length ? `${P.name} reveals ${top.map(nm).join(', ')}.` : `${P.name} has no cards in their library.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const opp = found.length > 1 ? anyOpponent(api, ':who') : undefined;
      once('x', () => {
        const chosen = oppChoose(api, opp, found, 1, `${srcName}: choose one of the revealed cards. It goes to ${P.name}'s graveyard and the rest to their hand.`, best);
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          if (chosen.includes(c)) putInGy(g, c, 'library'); else P.hand.push(c);
        }
        // With one revealed card and no opponent to choose, the only card is the chosen one.
        if (!chosen.length && found.length === 1) { P.hand = P.hand.filter(x => x !== found[0]); putInGy(g, found[0], 'library'); }
      });
      return true;
    }
    // Burning-Rune Demon: you may search for exactly two differently named cards not named Burning-Rune Demon; an opponent chooses one for your hand, the other goes to the graveyard.
    case 'burningRune': {
      const mk = `may:${key}`;
      if (!(mk in ctx.ans)) {
        ctx.ans[mk] = askPlayer<boolean>(api, ':may', { pid: me, kind: 'may', text: `${srcName}: search your library for exactly two cards not named ${srcName} that have different names?` }, () => canSearch(g, me) && P.library.filter(c => def(c).name !== srcName).length > 0);
      }
      if (!ctx.ans[mk]) return true;
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const found = searchLib(api, ':s', me, c => def(c).name !== srcName, 2, `${srcName}: search your library for exactly two cards not named ${srcName} that have different names.`, true);
        ctx.ans[fk] = found.map(c => c.uid);
        if (found.length) log(g, `${P.name} searches their library and reveals ${found.map(nm).join(', ')}.`); else log(g, `${P.name} searches their library and finds nothing.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const opp = found.length > 1 ? anyOpponent(api, ':who') : undefined;
      once('x', () => {
        let chosen = oppChoose(api, opp, found, 1, `${srcName}: choose one of the revealed cards. It goes to ${P.name}'s hand and the other to their graveyard.`, worst);
        if (!chosen.length && found.length === 1) chosen = [found[0]];
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          if (chosen.includes(c)) P.hand.push(c); else putInGy(g, c, 'library');
        }
        shuffle(g, P.library);
      });
      return true;
    }
    // Scheming Symmetry: two target players each search for a card, shuffle, put it on top.
    case 'scheming': {
      once('x', () => {
        for (const pid of apnap(g, [...new Set(playerTargets(api))])) {
          const p = g.players[pid]; if (p.lost) continue;
          const [c] = searchLib(api, `:s${pid}`, pid, () => true, 1, `${srcName}: search your library for a card to put on top.`, false);
          shuffle(g, p.library);
          if (c) { p.library = p.library.filter(x => x !== c); p.library.push(c); }
          log(g, `${p.name} searches their library, shuffles, and puts a card on top.`);
        }
      });
      return true;
    }
    // Charismatic Conqueror: the opponent may tap the permanent that entered; otherwise you create a Vampire.
    case 'charismatic': {
      once('x', () => {
        const ev = ctx.item.evCard; const c = ev ? findCard(g, ev.uid) : undefined;
        let tapped = false;
        if (c && !c.tapped) {
          const them = ctl(c);
          tapped = askPlayer<boolean>(api, ':tap', { pid: them, kind: 'may', text: `${srcName}: tap ${nm(c)}? If you don't, ${P.name} creates a 1/1 white Vampire creature token with lifelink.` },
            () => !(isType(c, 'Creature') && !def(c).mana?.length));
          if (tapped && findCard(g, c.uid) && !c.tapped) { c.tapped = true; log(g, `${g.players[them].name} taps ${nm(c)}.`); } else tapped = false;
        }
        if (!tapped) { createToken(g, me, VAMPIRE); log(g, `${P.name} creates a 1/1 white Vampire creature token with lifelink.`); }
      });
      return true;
    }
    // Soul Shatter / Flare of Malice: each opponent sacrifices a creature or planeswalker with the greatest mana value among them.
    case 'soulShatter': {
      once('x', () => {
        for (const q of apnap(g, opponents(g, me).map(o => o.id))) {
          const p = g.players[q]; const dk = `p3cDone:${q}`; if (ctx.ans[dk]) continue;
          const cs = p.battlefield.filter(c => isType(c, 'Creature') || isType(c, 'Planeswalker'));
          if (!cs.length) continue;
          const mv = Math.max(...cs.map(c => cmc(def(c))));
          const top = cs.filter(c => cmc(def(c)) === mv);
          let pick = top[0];
          if (top.length > 1) {
            const a = askPlayer<number[]>(api, `:s${q}`, { pid: q, kind: 'pick', cards: [...top], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a creature or planeswalker with the greatest mana value (${mv}) you control.` }, () => worst(top, 1).map(c => c.uid));
            pick = top.find(c => c.uid === a[0]) ?? top[0];
          }
          log(g, `${p.name} sacrifices ${nm(pick)}.`); sacrifice(g, pick); ctx.ans[dk] = true;
        }
      });
      return true;
    }
    // Painful Quandary: that player loses 5 life unless they discard a card.
    case 'painful': {
      once('x', () => {
        const them = ctx.item.event?.player; if (them === undefined) return;
        const p = g.players[them];
        let discarded = false;
        if (p.hand.length) {
          const yes = askPlayer<boolean>(api, ':d', { pid: them, kind: 'may', text: `${srcName}: discard a card? If you don't, you lose 5 life.` }, () => p.life <= 10 || val(worst(p.hand, 1)[0]) <= 2, true);
          if (yes && p.hand.length) {
            let c = worst(p.hand, 1)[0];
            if (p.hand.length > 1) {
              const a = askPlayer<number[]>(api, ':c', { pid: them, kind: 'pick', cards: [...p.hand], min: 1, max: 1, zone: 'hand', text: `${srcName}: discard a card.` }, () => worst(p.hand, 1).map(x => x.uid), true);
              c = p.hand.find(x => x.uid === a[0]) ?? c;
            }
            discardCard(g, c); discarded = true;
          }
        }
        if (!discarded) { loseLife(g, them, 5); log(g, `${p.name} loses 5 life (${srcName}).`); }
      });
      return true;
    }
    // Patriarch's Bidding: each player chooses a creature type; each player returns all creature cards of a chosen type.
    case 'bidding': {
      const tk = `types:${key}`;
      if (!(tk in ctx.ans)) {
        const chosen: string[] = [];
        for (const pid of apnap(g, g.players.filter(p => !p.lost).map(p => p.id))) {
          const opts = typeOptions(g, pid); if (!opts.length) opts.push('Human');
          const t = askPlayer<string>(api, `:t${pid}`, { pid, kind: 'ctype', options: opts, text: `${srcName}: choose a creature type.` }, () => {
            const score = (ty: string) => g.players[pid].graveyard.filter(c => isType(c, 'Creature') && subtypes(def(c)).includes(ty)).length;
            return [...opts].sort((a, b) => score(b) - score(a))[0];
          });
          chosen.push(t); if (!ctx.ans[`p3cLog:${pid}`]) { ctx.ans[`p3cLog:${pid}`] = true; log(g, `${g.players[pid].name} chooses ${t}.`); }
        }
        ctx.ans[tk] = chosen;
      }
      once('x', () => {
        const types = ctx.ans[tk] as string[];
        for (const p of g.players) for (const c of [...p.graveyard]) if (isType(c, 'Creature') && subtypes(def(c)).some(s => types.includes(s))) { moveCard(g, c, 'battlefield', { ctl: p.id }); log(g, `${nm(c)} returns to the battlefield under ${p.name}'s control.`); }
      });
      return true;
    }
    // Rise of the Witch-king: each player sacrifices a creature of their choice; if you did, you may return another permanent card.
    case 'witchKing': {
      const sk = `sacd:${key}`;
      if (!(sk in ctx.ans)) {
        let youDid = false;
        for (const pid of apnap(g, g.players.filter(p => !p.lost).map(p => p.id))) {
          const p = g.players[pid]; const dk = `p3cDone:${pid}`;
          if (dk in ctx.ans) { if (pid === me && ctx.ans[dk]) youDid = true; continue; }
          const cs = p.battlefield.filter(c => isType(c, 'Creature'));
          if (!cs.length) { ctx.ans[dk] = false; continue; }
          let c = cs[0];
          if (cs.length > 1) {
            const a = askPlayer<number[]>(api, `:s${pid}`, { pid, kind: 'pick', cards: [...cs], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a creature of your choice.` }, () => worst(cs, 1).map(x => x.uid));
            c = cs.find(x => x.uid === a[0]) ?? c;
          }
          log(g, `${p.name} sacrifices ${nm(c)}.`); sacrifice(g, c);
          ctx.ans[dk] = true;
          if (pid === me) { youDid = true; ctx.ans[`p3cSacUid`] = c.uid; }
        }
        ctx.ans[sk] = youDid;
      }
      once('x', () => {
        if (!ctx.ans[sk]) return;
        const sacUid = ctx.ans[`p3cSacUid`] as number | undefined;
        const pool = P.graveyard.filter(c => c.uid !== sacUid && ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle'].some(t => def(c).types.includes(t)));
        if (!pool.length) return;
        const yes = askPlayer<boolean>(api, ':m', { pid: me, kind: 'may', text: `${srcName}: return another permanent card from your graveyard to the battlefield?` }, () => true);
        if (!yes) return;
        let c = best(pool, 1)[0];
        if (pool.length > 1) {
          const a = askPlayer<number[]>(api, ':r', { pid: me, kind: 'pick', cards: [...pool], min: 1, max: 1, zone: 'graveyard', text: `${srcName}: return another permanent card from your graveyard to the battlefield.` }, () => [c.uid]);
          c = pool.find(x => x.uid === a[0]) ?? c;
        }
        moveCard(g, c, 'battlefield', { ctl: me }); log(g, `${nm(c)} returns to the battlefield under ${P.name}'s control.`);
      });
      return true;
    }
    // Palantír of Orthanc: influence counter, scry 2, target opponent may have you draw; otherwise mill X and they lose life.
    case 'palantir': {
      const src = findCard(g, ctx.item.sourceUid);
      once('ctr', () => { if (src) { addCounters(g, src, 'influence', 1); log(g, `${srcName} gets an influence counter.`); } });
      const sck = `scry:${key}`;
      if (!(sck in ctx.ans)) {
        const top = P.library.slice(-2).reverse();
        if (top.length) {
          const a = askPlayer<{ top: number[]; away: number[] }>(api, ':scry', { pid: me, kind: 'scry', cards: top, mode: 'scry', text: `${srcName}: scry 2.` }, () => ({ top: top.map(c => c.uid), away: [] }), true);
          const keep = a.top.map(u => top.find(c => c.uid === u)).filter((c): c is Card => !!c);
          const away = top.filter(c => !keep.includes(c));
          for (const c of top) P.library = P.library.filter(x => x !== c);
          P.library.unshift(...away.reverse());
          for (const c of [...keep].reverse()) P.library.push(c);
          log(g, `${P.name} scries ${top.length}.`);
        }
        ctx.ans[sck] = true;
      }
      once('x', () => {
        const opp = playerTargets(api)[0];
        let give = false;
        if (opp !== undefined && !g.players[opp].lost) {
          give = askPlayer<boolean>(api, ':opp', { pid: opp, kind: 'may', text: `${srcName}: have ${P.name} draw a card? If you don't, ${P.name} mills cards equal to the influence counters on ${srcName} and you lose life equal to their total mana value.` },
            () => { const x = src ? (src.counters?.influence ?? 0) : 0; return x <= 1; });
        }
        if (give) { draw(g, me, 1); return; }
        const x = src ? (src.counters?.influence ?? 0) : 0;
        const milled = P.library.splice(Math.max(0, P.library.length - x), x).reverse();
        for (const c of milled) putInGy(g, c, 'library');
        const mv = milled.reduce((s, c) => s + cmc(def(c)), 0);
        log(g, `${P.name} mills ${milled.length} card${milled.length === 1 ? '' : 's'}${milled.length ? ` (${milled.map(nm).join(', ')})` : ''}.`);
        if (opp !== undefined && mv > 0) loseLife(g, opp, mv);
      });
      return true;
    }
    // Seize the Spotlight: each opponent chooses fame or fortune.
    case 'seize': {
      once('x', () => {
        const fame: number[] = []; let fortune = 0;
        for (const q of apnap(g, opponents(g, me).map(o => o.id))) {
          const lk = `p3cLog:${q}`;
          const pick = askPlayer<string>(api, `:c${q}`, { pid: q, kind: 'color', options: ['Fame', 'Fortune'], text: `${srcName}: choose fame or fortune. Fame: ${P.name} gains control of a creature you control until end of turn (untapped, with haste). Fortune: ${P.name} draws a card and creates a Treasure token.` },
            () => { const cs = g.players[q].battlefield.filter(c => isType(c, 'Creature')); return cs.length && Math.max(...cs.map(val)) >= 6 ? 'Fortune' : 'Fame'; });
          if (!ctx.ans[lk]) { ctx.ans[lk] = true; log(g, `${g.players[q].name} chooses ${pick.toLowerCase()}.`); }
          if (pick === 'Fame') fame.push(q); else fortune++;
        }
        for (const q of fame) {
          const fk = `p3cFame:${q}`; if (ctx.ans[fk]) continue;
          const cs = g.players[q].battlefield.filter(c => isType(c, 'Creature'));
          if (!cs.length) continue;
          let c = best(cs, 1)[0];
          if (cs.length > 1) {
            const a = askPlayer<number[]>(api, `:g${q}`, { pid: me, kind: 'pick', cards: [...cs], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: gain control of a creature ${g.players[q].name} controls until end of turn.` }, () => [c.uid]);
            c = cs.find(x => x.uid === a[0]) ?? c;
          }
          const back = ctl(c);
          if (back !== me) { changeControl(g, c, me); (g.steals ??= []).push({ uid: c.uid, back }); }
          c.tapped = false; c.kw = [...(c.kw ?? []), 'haste'];
          log(g, `${nm(c)} is untapped and gains haste until end of turn.`); ctx.ans[fk] = true;
        }
        for (let i = 0; i < fortune; i++) { const ok = `p3cFort:${i}`; if (ctx.ans[ok]) continue; draw(g, me, 1); createToken(g, me, TREASURE); ctx.ans[ok] = true; }
      });
      return true;
    }
    // Gix, Yawgmoth Praetor: its controller may pay 1 life; if they do, they draw a card.
    case 'gix': {
      once('x', () => {
        const cr = ctx.item.evCard; if (!cr) return;
        const them = ctl(cr); const p = g.players[them]; if (!p || p.lost || p.life < 1) return;
        const yes = askPlayer<boolean>(api, ':p', { pid: them, kind: 'may', text: `${srcName}: pay 1 life? If you do, you draw a card.` }, () => p.life > 5);
        if (yes) { loseLife(g, them, 1); draw(g, them, 1); }
      });
      return true;
    }
    // Gix activated: exile top X of target opponent's library; you may play them without paying their mana costs.
    case 'gixAct': {
      once('x', () => {
        const opp = playerTargets(api)[0]; if (opp === undefined) return;
        const x = ctx.item.x ?? 0; const lib = g.players[opp].library;
        const top = lib.splice(Math.max(0, lib.length - x), x);
        for (const c of top) { P.exile.push(c); c.mayPlay = 1e9; c.playBy = me; c.playFree = true; }
        log(g, `${P.name} exiles the top ${top.length} card${top.length === 1 ? '' : 's'} of ${g.players[opp].name}'s library.`);
      });
      return true;
    }
    // Phyrexian Obliterator: that source's controller sacrifices that many permanents of their choice.
    case 'obliterator': {
      once('x', () => {
        const them = ctx.item.event?.p3cSrcCtl; const n = ctx.item.event?.amount ?? 0;
        if (them === undefined || n <= 0) return;
        const p = g.players[them];
        const isPerm = (c: Card) => ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle'].some(t => isType(c, t));
        for (let i = 0; i < n; i++) {
          const ok = `p3cSac:${i}`; if (ctx.ans[ok]) continue;
          const cs = p.battlefield.filter(isPerm); if (!cs.length) break;
          let c = worst(cs, 1)[0];
          if (cs.length > 1) {
            const a = askPlayer<number[]>(api, `:s${i}`, { pid: them, kind: 'pick', cards: [...cs], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a permanent of your choice (${i + 1} of ${n}).` }, () => [c.uid]);
            c = cs.find(x => x.uid === a[0]) ?? c;
          }
          log(g, `${p.name} sacrifices ${nm(c)}.`); sacrifice(g, c); ctx.ans[ok] = true;
        }
      });
      return true;
    }
  }
  void distinctNames; void locate; void enter; void exileCard; void moveCard;
  return false;
}
