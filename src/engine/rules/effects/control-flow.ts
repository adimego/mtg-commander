import { amt, ask, condOk, costText, findCard, locate, log, matches, nm, pay, planPayment, refPlayers, runSub, scriptOp } from '../resolve';
import type { Effect, ExecEnv, Game, ResCtx, Player } from '../resolve';
// Effect executor cases: control-flow (moved out of execBody in rules/resolve.ts, unchanged).

export function exec_control_flow(g: Game, ctx: ResCtx, e: Effect, key: string, env: ExecEnv): boolean {
  const { me, P, n, who, once, src, srcName, legacyT, tc } = env;
  void me; void P; void n; void who; void once; void src; void srcName; void legacyT; void tc;
  switch (e.op) {

    case 'extraTurn': { const k = n(); const pids = e.pl ? refPlayers(g, ctx, e.pl) : [me]; for (const pid of pids) { const Q = g.players[pid]; Q.extraTurns = (Q.extraTurns ?? 0) + k; log(g, `${Q.name} will take ${k > 1 ? k + ' extra turns' : 'an extra turn'}.`); } return true; }

    case 'loseAtExtraEnd': (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn, pid: me, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'you lose the game', effects: [{ op: 'loseGame', pl: 'you' }] }); log(g, `${P.name} will lose the game at the beginning of that turn's end step.`); return true;

    case 'may': {
      const mp = refPlayers(g, ctx, e.pl)[0] ?? me;
      if (e.ifPaid && !planPayment(g.players[mp], e.ifPaid)) return true;
      const yes = ask<boolean>(g, ctx, key, { pid: mp, kind: 'may', text: `${srcName}: ${e.text ?? 'do it'}?` });
      if (yes && e.ifPaid) { const pk = `paid:${key}`; if (!(pk in ctx.ans)) ctx.ans[pk] = pay(g, g.players[mp], e.ifPaid); if (!ctx.ans[pk]) return true; }
      if (yes) runSub(g, ctx, e.sub, key);
      return true;
    }

    case 'if': { const ck = `cond:${key}`; if (!(ck in ctx.ans)) ctx.ans[ck] = condOk(g, me, e.cond!, src, ctx.item.event, ctx.item.evCard, ctx); if (ctx.ans[ck]) runSub(g, ctx, e.sub, key); else if (e.else) runSub(g, ctx, e.else, `${key}e`); return true; }

    case 'repeat': { const rk = `n:${key}`; if (!(rk in ctx.ans)) ctx.ans[rk] = n(); for (let j = 0; j < (ctx.ans[rk] as number); j++) runSub(g, ctx, e.sub, `${key}.${j}`); return true; }

    case 'noop': return true;

    case 'unless': { // "... unless <payer> pays {N}"
      const payer = refPlayers(g, ctx, e.pl)[0]; const cost = e.ifPaid ?? { generic: e.n !== undefined ? amt(g, ctx, e.n) : 0 }; const q = payer !== undefined ? g.players[payer] : undefined;
      const can = !!q && !q.lost && !!planPayment(q, cost);
      const yes = can && ask<boolean>(g, ctx, key, { pid: payer!, kind: 'may', text: `${srcName}: pay ${costText(cost)}? If you don't: ${e.text ?? 'its effect happens'}.` });
      if (yes && pay(g, q!, cost)) { log(g, `${q!.name} pays ${costText(cost)}.`); return true; }
      runSub(g, ctx, e.sub, key); return true;
    }

    case 'unlessAct': { // "[do X] unless you [do Y]"
      const payer = (e.pl ? refPlayers(g, ctx, e.pl)[0] : undefined) ?? me;
      const yes = ask<boolean>(g, ctx, key, { pid: payer, kind: 'may', text: `${srcName}: do the alternative? If you don't: ${e.text ?? 'its effect happens'}.` });
      if (yes) {
        const snapC = ctx.chosen.length, snapD = (ctx.ans['destroyed'] as number) ?? 0, snapH = g.players[payer].hand.length, snapG = g.players[payer].graveyard.length, snapL = (ctx.ans['lostWay'] as number) ?? 0;
        runSub(g, ctx, e.else, `${key}a`);
        const did = ctx.chosen.length > snapC || ((ctx.ans['destroyed'] as number) ?? 0) > snapD || g.players[payer].hand.length !== snapH || g.players[payer].graveyard.length !== snapG || ((ctx.ans['lostWay'] as number) ?? 0) > snapL;
        if (did) return true;
      }
      runSub(g, ctx, e.sub, key); return true;
    }

    case 'reflex': { // "[do X]. When you do, [Y]": a reflexive triggered ability goes on the stack after this resolves
      const bk = `b:${key}`; if (!(bk in ctx.ans)) ctx.ans[bk] = ctx.chosen.length;
      runSub(g, ctx, e.sub, key);
      const did = ctx.chosen.length > (ctx.ans[bk] as number) || !!ctx.ans[`paid:${key}.0`] || (e.kind === 'always' && !!findCard(g, ctx.item.sourceUid));
      if (did && e.rt) g.pending.push({ controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, trig: { on: 'x', label: e.rt.label, effects: e.rt.effects, tslots: e.rt.tslots }, evCard: ctx.chosen.length > (ctx.ans[bk] as number) ? ctx.chosen[ctx.chosen.length - 1] : (ctx.item.evCard ?? ctx.chosen[ctx.chosen.length - 1]), event: ctx.item.event ?? { player: me } }); /* Phase 2d: keep the triggering event's card ("that creature") unless the action chose one */
      return true; }

    case 'ifDid': { // "[do X]. If you do, [Y]"
      const bk = `b:${key}`;
      if (!(bk in ctx.ans)) ctx.ans[bk] = { chosen: ctx.chosen.length, created: ctx.created.length, destroyed: (ctx.ans['destroyed'] as number) ?? 0, lost: (ctx.ans['lostWay'] as number) ?? 0, hand: P.hand.length, gy: P.graveyard.length, exiled: (ctx.ans['exiledN'] as number) ?? 0 };
      runSub(g, ctx, e.sub, key);
      const dk = `d:${key}`;
      if (!(dk in ctx.ans)) {
        const snap = ctx.ans[bk] as { chosen: number; created: number; destroyed: number; lost: number; hand: number; gy: number; exiled?: number };
        ctx.ans[dk] = ctx.chosen.length > snap.chosen || ctx.created.length > snap.created
          || ((ctx.ans['destroyed'] as number) ?? 0) > snap.destroyed || ((ctx.ans['lostWay'] as number) ?? 0) > snap.lost
          || P.hand.length > snap.hand || P.graveyard.length > snap.gy
          || ((ctx.ans['exiledN'] as number) ?? 0) > (snap.exiled ?? 0)
          || !!ctx.ans[`paid:${key}`] || !!ctx.ans[`paid:${key}.0`];
      }
      if (ctx.ans[dk]) runSub(g, ctx, e.else, `${key}t`); return true; }

    case 'extraCombat': {
      if (g.active !== me) return true;
      if (['beginCombat', 'attackers', 'blockers', 'firstStrike', 'damage'].includes(g.step)) { g.extraAfterCombat = (g.extraAfterCombat ?? 0) + 1; log(g, `${P.name} will get an additional combat phase after this combat.`); }
      else if (g.step === 'main1' || g.step === 'main2') { g.extraCombats = (g.extraCombats ?? 0) + 1; log(g, `${P.name} will get an additional combat phase after this main phase.`); }
      return true;
    }

    case 'mayCastFree': for (const c of who()) { const l = locate(g, c.uid); if (l?.zone === 'exile') { c.mayPlay = g.turn; c.mayFree = g.turn; } } if (who().length) log(g, `${P.name} may cast ${who().map(nm).join(', ')} without paying their mana costs this turn.`); return true;

    case 'repeatWhile': { // Grist: do sub; if a matching card was milled, do rt and repeat
      for (let j = 0; j < 60; j++) { const before = ctx.chosen.length; const jk = `${key}.${j}`; runSub(g, ctx, e.sub, jk); const milled = ctx.chosen.slice(before);
        if (!milled.some(c => matches(g, c, e.f, me))) break; runSub(g, ctx, e.rt?.effects, `${jk}r`); }
      return true; }

    case 'script': scriptOp(g, ctx, e, key); return true;
  }
  return false;
}
