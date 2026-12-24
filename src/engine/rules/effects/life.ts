import { addPlayerCounters, ask, bloodletterMul, changeControl, ctl, discardCard, draw, gainLife, isType, lifeLocked, log, lose, loseLife, onBf, opponents, refCards, refPlayers, winGame } from '../resolve';
import type { Effect, ExecEnv, Game, ResCtx, Player } from '../resolve';
// Effect executor cases: life (moved out of execBody in rules/resolve.ts, unchanged).

export function exec_life(g: Game, ctx: ResCtx, e: Effect, key: string, env: ExecEnv): boolean {
  const { me, P, n, who, once, src, srcName, legacyT, tc } = env;
  void me; void P; void n; void who; void once; void src; void srcName; void legacyT; void tc;
  switch (e.op) {

    // ---- legacy hand-written ops ----
    case 'loseLife': loseLife(g, me, n()); return true;

    case 'gainLife': gainLife(g, me, n()); return true;

    case 'energy': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl ?? 'you')) { const q = g.players[pid]; q.energy = (q.energy ?? 0) + k; log(g, `${q.name} gets ${'{E}'.repeat(k)} (${q.energy} energy).`); } return true; }

    case 'drain': { const os = opponents(g, me); for (const o of os) loseLife(g, o.id, n()); gainLife(g, me, n() * os.length); return true; }

    case 'drawEventAmount': draw(g, me, ctx.item.event?.amount ?? 0); return true;

    case 'eventPlayerDrawsEventAmount': if (ctx.item.event?.player !== undefined && !g.players[ctx.item.event.player].lost) draw(g, ctx.item.event.player, ctx.item.event.amount ?? 0); return true;

    // ---- generic ops ----
    case 'draw': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { draw(g, pid, k); if (k) log(g, `${g.players[pid].name} draws ${k} card${k > 1 ? 's' : ''}.`); } return true; }

    case 'gain': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { gainLife(g, pid, k); log(g, `${g.players[pid].name} gains ${k} life.`); } return true; }

    case 'lose': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const b = g.players[pid].life; loseLife(g, pid, k); ctx.ans['lostWay'] = ((ctx.ans['lostWay'] as number) ?? 0) + Math.max(0, b - g.players[pid].life); log(g, `${g.players[pid].name} loses ${k} life.`); } return true; }

    case 'winGame': if (!P.lost) winGame(g, me); return true;

    case 'loseGame': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if (!q.lost) lose(g, q, `${srcName}`); } return true;

    case 'lifeBecomes': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if (lifeLocked(g, pid)) { log(g, `${q.name}'s life total can't change.`); continue; } if (k < q.life) { const lost = (q.life - k) * bloodletterMul(g, pid); q.lostLife += lost; q.life = q.life - lost; log(g, `${q.name}'s life total becomes ${q.life}.`); continue; } if (k < q.life) { q.lostLife += q.life - k; } q.life = k; log(g, `${q.name}'s life total becomes ${k}.`); } return true; }

    case 'loseEachLost': for (const o of opponents(g, me)) { const k = o.lostLife; if (k > 0) { loseLife(g, o.id, k); log(g, `${o.name} loses ${k} life.`); } } return true;

    case 'arcaneDraws': { const cp = (ctx as unknown as { counteredCtl?: number }).counteredCtl;
      if (e.kind === 'you') (g.delayed ??= []).push({ at: 'upkeep', label: 'Arcane Denial: you draw a card', effects: [{ op: 'draw', n: 1 }], turnAfter: g.turn, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid });
      if (e.kind === 'ctl' && cp !== undefined) (g.delayed ??= []).push({ at: 'upkeep', label: 'Arcane Denial: may draw up to two cards', effects: [{ op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }, { op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], turnAfter: g.turn, controller: cp, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid });
      return true; }

    case 'poisonTo': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if ((q.poison ?? 0) < k) { q.poison = k; log(g, `${q.name} now has ${k} poison counters.`); } } return true; }

    case 'poison': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; addPlayerCounters(g, q.id, 'poison', k, ctx?.item.controller ?? q.id); log(g, `${q.name} gets ${k} poison counter${k > 1 ? 's' : ''} (${q.poison}).`); } return true; }

    case 'exchange': { const a = onBf(g, who())[0]; const b = onBf(g, refCards(g, ctx, e.other))[0]; if (!a || !b) { log(g, `${srcName}: the exchange doesn't happen (a target is gone).`); return true; }
      const ca = ctl(a), cb = ctl(b); if (ca === cb) return true; changeControl(g, a, cb); changeControl(g, b, ca); return true; }

    case 'thirst': {
      const arts = P.hand.filter(c => isType(c, 'Artifact'));
      if (arts.length) {
        const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: P.hand, min: 1, max: 1, zone: 'hand', text: `${srcName}: discard an artifact card, or two cards.` });
        const c = P.hand.find(x => x.uid === a[0]);
        if (c && isType(c, 'Artifact')) { discardCard(g, c); return true; }
      }
      const pick = P.hand.length <= 2 ? [...P.hand] : (() => { const a = ask<number[]>(g, ctx, key + '2', { pid: me, kind: 'pick', cards: P.hand, min: 2, max: 2, zone: 'hand', text: `${srcName}: discard two cards.` }); return a.map(u => P.hand.find(x => x.uid === u)!).filter(Boolean); })();
      for (const c of pick) discardCard(g, c);
      return true;
    }

    case 'windfall': {
      let mx = 0;
      for (const q of g.players) { if (q.lost) continue; mx = Math.max(mx, q.hand.length); const cs = [...q.hand]; for (const c of cs) discardCard(g, c); }
      for (const q of g.players) if (!q.lost) draw(g, q.id, mx);
      log(g, `Each player discards their hand and draws ${mx}.`);
      return true;
    }
  }
  return false;
}
