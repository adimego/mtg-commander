/** Engine cleanup Phase 4b runtime (kinds prefixed 'p4b:'). */
import type { Card, Game } from './engine';
import { CARDS, addPlayerCounters, createToken, def, exileCard, findCard, frontFace, isType, locate, log, moveCard } from './engine';
import type { FrcApi } from './core/registry';

const creaturesOnBf = (g: Game) => g.players.flatMap(p => p.battlefield).filter(c => isType(c, 'Creature'));

/** Exile a permanent; if it ends up in exile (tokens cease to exist), it is airbent. */
export function p4bAirbend(g: Game, c: Card): void {
  exileCard(g, c);
  if (!c.token && g.players.some(q => q.exile.includes(c))) { c.p4bAirbend = true; log(g, `${def(c).name} is airbent (its owner may cast it from exile for {2}).`); }
}

export function runP4bImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, once } = api;
  switch (kind) {
    case 'avatarsWrath': {
      once('x', () => {
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(x => x?.card !== undefined);
        const keep = t?.card;
        for (const c of creaturesOnBf(g)) { if (c.uid === keep) continue; p4bAirbend(g, c); }
        ctx.item.awayTo = 'exile';
        (g.p4bHandsOnly ??= []).push(me);
        log(g, `Until ${P.name}'s next turn, their opponents can't cast spells from anywhere other than their hands.`);
      });
      return true;
    }
    case 'airbendTargets': {
      once('x', () => {
        const ts = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).filter(x => x?.card !== undefined);
        for (const t of ts) {
          if (t!.stack !== undefined) {
            const it = g.stack.find(s => s.id === t!.stack);
            if (!it || it.kind !== 'spell' || !it.card) continue;
            g.stack = g.stack.filter(s => s !== it);
            if (!it.card.isCopy) { g.players[it.card.owner].exile.push(it.card); it.card.p4bAirbend = true; log(g, `${def(it.card).name} is airbent (its owner may cast it from exile for {2}).`); }
            continue;
          }
          const c = findCard(g, t!.card!); if (c && g.players.some(q => q.battlefield.includes(c))) p4bAirbend(g, c);
        }
      });
      return true;
    }

    case 'expIfLeft': {
      once('x', () => {
        const list = (ctx.item as { evCards?: Card[] }).evCards ?? (ctx.item.evCard ? [ctx.item.evCard] : []);
        const left = list.some(c => { const to = (c as Card & { leftTo?: string }).leftTo; if (to) return to !== 'graveyard'; const l = locate(g, c.uid); return !!l && l.zone !== 'graveyard'; });
        if (left) { addPlayerCounters(g, me, 'experience', 1, me); log(g, `${P.name} gets an experience counter.`); }
      });
      return true;
    }
    case 'allyPerExp': {
      once('x', () => {
        const n = P.experience ?? 0;
        for (let i = 0; i < n; i++) createToken(g, me, { name: 'Ally', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Ally'] });
        if (n) log(g, `${P.name} creates ${n} 1/1 white Ally creature token${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
    case 'gyatso': {
      const c = ctx.item.evCard ? (locate(g, ctx.item.evCard.uid)?.c ?? ctx.item.evCard) : undefined;
      if (!c || !g.players.some(q => q.battlefield.includes(c))) return true;
      const yes = api.ask<boolean>(api.key + ':may', { pid: me, kind: 'may', text: `Airbend ${def(c).name}?` });
      once('x', () => { if (yes && g.players.some(q => q.battlefield.includes(c))) p4bAirbend(g, c); });
      return true;
    }
    case 'urabraskTransform': {
      once('x', () => {
        const c = findCard(g, ctx.item.sourceUid);
        if (!c || !g.players.some(q => q.battlefield.includes(c))) return;
        const owner = c.owner;
        exileCard(g, c);
        const x = g.players[owner].exile.find(y => y.uid === c.uid);
        if (x) moveCard(g, x, 'battlefield', { ctl: owner, transformed: !!CARDS[x.id]?.back });
      });
      return true;
    }
    case 'greatWork3': {
      once('x', () => {
        P.p4bAnyGyT = g.turn;
        log(g, `${P.name} may cast instant and sorcery spells from any graveyard this turn; if a spell cast this way would be put into a graveyard, exile it instead.`);
        const c = findCard(g, ctx.item.sourceUid);
        if (!c || !g.players.some(q => q.battlefield.includes(c))) return;
        const owner = c.owner;
        exileCard(g, c);
        const x = g.players[owner].exile.find(y => y.uid === c.uid);
        if (x) { frontFace(x); moveCard(g, x, 'battlefield', { ctl: owner }); }
      });
      return true;
    }
  }
  return false;
}
