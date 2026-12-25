import { ask, ctl, dealDamage, destroy, findCard, isType, log, nm, onBf, opponents, power, refCards, refPlayers } from '../resolve';
import type { Card, Effect, ExecEnv, Game, ResCtx, Player } from '../resolve';
// Effect executor cases: damage (moved out of execBody in rules/resolve.ts, unchanged).

export function exec_damage(g: Game, ctx: ResCtx, e: Effect, key: string, env: ExecEnv): boolean {
  const { me, P, n, who, once, src, srcName, legacyT, tc } = env;
  void me; void P; void n; void who; void once; void src; void srcName; void legacyT; void tc;
  switch (e.op) {

    case 'damageEachOpp': for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, src, { player: o.id }, n()); return true;

    case 'damageEventPlayer': if (ctx.item.event?.player !== undefined) dealDamage(g, ctx.item.sourceId, src, { player: ctx.item.event.player }, n()); return true;

    case 'damage': {
      const k = n();
      if (e.who === undefined && e.pl === undefined && legacyT) { if (tc) { if (dealDamage(g, ctx.item.sourceId, src, { card: tc }, k) > 0) ((ctx.ans['damagedWay'] ??= []) as number[]).push(tc.uid); } else if (legacyT.player !== undefined) dealDamage(g, ctx.item.sourceId, src, { player: legacyT.player }, k); return true; }
      for (const c of onBf(g, who())) if (dealDamage(g, ctx.item.sourceId, src, { card: c }, k) > 0) ((ctx.ans['damagedWay'] ??= []) as number[]).push(c.uid); // Phase 4a fix: remember what this effect damaged
      if (e.who && typeof e.who === 'string' && /^t\d+$/.test(e.who)) { const t = ctx.item.targets?.[+e.who.slice(1)]; if (t?.player !== undefined) dealDamage(g, ctx.item.sourceId, src, { player: t.player }, k); }
      if (e.pl) for (const pid of refPlayers(g, ctx, e.pl)) dealDamage(g, ctx.item.sourceId, src, { player: pid }, k);
      return true;
    }

    case 'destroy': { let nDes = (ctx.ans['destroyed'] as number) ?? 0; for (const c of onBf(g, e.who ? who() : tc ? [tc] : [])) { const dCtl = ctl(c); if (destroy(g, c, 'dies', { noRegen: e.kind === 'noRegen' })) { nDes++; ((ctx.ans['destroyedCtl'] ??= []) as number[]).push(dCtl); } } ctx.ans['destroyed'] = nDes; return true; } // Phase 4a: remember each destroyed permanent's controller

    case 'dmgPlayerAndCreatures': { const k = n(); const t = ctx.item.targets?.[0]; let pid = t?.player; let wc: Card | undefined; if (t?.card !== undefined) { wc = findCard(g, t.card); pid = wc?.owner; } if (pid === undefined) return true;
      if (wc) dealDamage(g, ctx.item.sourceId, src, { card: wc }, k); else dealDamage(g, ctx.item.sourceId, src, { player: pid }, k);
      for (const c of [...g.players[pid].battlefield]) if (isType(c, 'Creature') || (e.f?.types?.includes('Planeswalker') && isType(c, 'Planeswalker') && c !== wc)) dealDamage(g, ctx.item.sourceId, src, { card: c }, k); return true; }

    case 'fight': case 'bite': {
      const a = onBf(g, who())[0]; const b = onBf(g, refCards(g, ctx, e.other))[0]; if (!a || !b) return true;
      const pa = power(g, a), pb = power(g, b);
      dealDamage(g, a.id, a, { card: b }, pa); if (e.op === 'fight') dealDamage(g, b.id, b, { card: a }, pb);
      return true;
    }

    case 'damageAtk': {
      const cr = who()[0] ?? ctx.item.evCard; if (!cr) return true;
      const vs = cr.attacking; if (vs === undefined) return true;
      const n0 = n();
      if (typeof vs === 'number') dealDamage(g, ctx.item.sourceId, src, { player: vs }, n0);
      else { const pw = findCard(g, vs); if (pw) dealDamage(g, ctx.item.sourceId, src, { card: pw }, n0); }
      return true;
    }

    case 'unlessDmg': {
      const cs = onBf(g, who()); if (!cs.length) return true;
      const amtN = typeof e.n === 'object' && e.n && 'pow' in (e.n as object) ? power(g, src ?? cs[0]) : n();
      for (const c of cs) {
        const ctrl = ctl(c);
        const yes = ask<boolean>(g, ctx, `${key}:${c.uid}`, { pid: ctrl, kind: 'may', text: `${srcName}: have it deal ${amtN} damage to you instead of destroying ${nm(c)}?` });
        if (yes) dealDamage(g, ctx.item.sourceId, src, { player: ctrl }, amtN);
        else destroy(g, c);
      }
      return true;
    }

    case 'redirectNext': {
      const from = e.who === 'you' ? undefined : onBf(g, who())[0];
      const dest = onBf(g, refCards(g, ctx, e.other ?? 't0'))[0];
      if (!dest) return true;
      (g.preventions ??= []).push({ turn: g.turn, kind: 'redirectNext', n: n(), uid: from?.uid, pid: e.who === 'you' ? me : undefined, toUid: dest.uid });
      log(g, `The next ${n()} damage that would be dealt to ${from ? nm(from) : P.name} this turn is dealt to ${nm(dest)} instead.`);
      return true;
    }

    case 'prevent': {
      const kind = e.kind ?? 'combat';
      const rec: NonNullable<Game['preventions']>[number] = { turn: g.turn, kind, pid: me, n: typeof e.n === 'number' ? e.n : undefined };
      if (kind === 'nextN' || kind === 'toPerm' || kind === 'toPermCombat') {
        const cs = who();
        if (cs[0]) rec.uid = cs[0].uid;
        else if (e.who === 'you' || (e as { pl?: string }).pl === 'you') rec.pid = me;
        else rec.any = true;
      }
      (g.preventions ??= []).push(rec);
      log(g, `${srcName} prevents damage this turn.`);
      return true;
    }
  }
  return false;
}
