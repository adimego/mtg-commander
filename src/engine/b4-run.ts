/** Runtime bodies for Popular Batch 4 scripts (kinds prefixed 'b4:'). Replay-safe via api.once / api.ask. */
import type { Card, Game } from './engine';
import {
  addCounters, cmc, createToken, ctl, def, destroy, draw, emit, findCard, gainLife, isType, log, moveCard, refPlayers,
} from './engine';
import type { FrcApi } from './frc';
import type { TokenSpec } from './types';
import { milled, pickCards, tgt } from './b3-run';

const nm = (c: { id: string }) => def(c).name;
const allBf = (g: Game): Card[] => g.players.flatMap(p => p.battlefield);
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
    default: return false;
  }
  void ctl;
  return true;
}
