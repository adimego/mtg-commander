import { CARDS, ask, assimilateCard, becomeCopy, copyModId, createToken, crownInstead, exileCard, findCard, isType, locate, log, matches, moveCard, nm, onBf, refCards } from '../resolve';
import type { Effect, ExecEnv, Game, ResCtx, TokenSpec, Player } from '../resolve';
// Effect executor cases: copies (moved out of execBody in rules/resolve.ts, unchanged).

export function exec_copies(g: Game, ctx: ResCtx, e: Effect, key: string, env: ExecEnv): boolean {
  const { me, P, n, who, once, src, srcName, legacyT, tc } = env;
  void me; void P; void n; void who; void once; void src; void srcName; void legacyT; void tc;
  switch (e.op) {

    case 'copyTok': { const baseN = n(); for (const c of who()) { const id0 = (e.kind === 'nl' || e.kw?.length || e.ce?.addTypes?.length || e.ce?.addSub?.length) ? copyModId(c.id, { nl: e.kind === 'nl', kw: e.kw, addTypes: e.ce?.addTypes, addSub: e.ce?.addSub }) : c.id; const faux: TokenSpec = { name: CARDS[id0]?.name ?? nm(c), colors: CARDS[id0]?.colors ?? [], types: CARDS[id0]?.types ?? ['Creature'] }; const spec = baseN > 0 ? crownInstead(g, ctx, `${key}:crown:${c.uid}`, me, faux) : id0; const id = typeof spec === 'string' ? spec : id0; const cr = !!CARDS[id]?.types.includes('Creature'); const k = baseN; for (let i = 0; i < k; i++) ctx.created.push(createToken(g, me, id, { tapped: e.tapped, attackingLike: e.attacking ? src : undefined })); log(g, `${P.name} creates ${k} token cop${k === 1 ? 'y' : 'ies'} of ${CARDS[id]?.name ?? nm(c)}.`); } return true; }

    case 'assimilate': once('x', () => {
      const cs = (e.who ? who() : ctx.chosen).filter(c => !!c);
      const pick = e.kind === 'one' && cs.length > 1 ? (() => { const u = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'exile', text: `${srcName}: assimilate a creature card.` })[0]; return cs.filter(c => c.uid === u); })() : cs;
      for (const c of pick) assimilateCard(g, c, me, ctx.item.sourceUid);
    }); return true;

    case 'assimilateExBy': {
      const cs = g.players.flatMap(q => q.exile).filter(c => c.exBy === ctx.item.sourceUid && isType(c, 'Creature'));
      if (!cs.length) return true;
      const u = cs.length === 1 ? cs[0].uid : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'exile', text: `${srcName}: assimilate a creature card exiled with it.` })[0];
      const c = cs.find(x => x.uid === u); if (c) { delete c.exBy; once('x', () => assimilateCard(g, c, me, ctx.item.sourceUid)); }
      return true;
    }

    case 'assimilateBlink': once('x', () => {
      const src = findCard(g, ctx.item.sourceUid);
      const c = g.players.flatMap(q => q.battlefield).find(x => x.assimBy === ctx.item.sourceUid) ?? g.players.flatMap(q => [...q.battlefield, ...q.exile, ...q.graveyard]).find(x => x.assimBy === ctx.item.sourceUid);
      if (!c) return;
      const owner = c.realOwner ?? c.owner;
      delete c.assimBy;
      if (g.ces) g.ces = g.ces.filter(x => !(x.uid === c.uid && x.setCSub?.includes('Borg')));
      exileCard(g, c);
      if (locate(g, c.uid)?.zone === 'exile' || locate(g, c.uid)) moveCard(g, c, 'battlefield', { ctl: owner });
      log(g, `${nm(c)} is exiled and returned to the battlefield under ${g.players[owner].name}'s control.`);
    }); return true;

    case 'enterCopy': {
      const s = ctx.item.card; if (!s || s.origId) return true;
      const pool = e.zone === 'graveyard' ? g.players.flatMap(q => q.graveyard) : g.players.flatMap(q => q.battlefield);
      const cands = pool.filter(c => c !== s && matches(g, c, e.f ?? { types: ['Creature'] }, me, s.uid));
      if (!cands.length) return true;
      const min = e.may === false ? 1 : 0;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min, max: 1, zone: e.zone === 'graveyard' ? 'graveyard' : 'battlefield', text: `${srcName}: ${min === 0 ? 'you may have it be a copy of' : 'choose'} one of these cards.` });
      const t = cands.find(c => c.uid === a[0]); if (!t) return true;
      once('x', () => {
        becomeCopy(g, s, t, e.except ?? {});
        if (e.tapped) s.enterTapped = true;
      }); return true; }

    case 'becomesCopy': {
      const who = onBf(g, refCards(g, ctx, e.who ?? 'self'));
      const t = (e.other ? [...onBf(g, refCards(g, ctx, e.other)), ...refCards(g, ctx, e.other)] : onBf(g, refCards(g, ctx, 't0')))[0];
      if (!t || !who.length) return true;
      once('x', () => { for (const c of who) becomeCopy(g, c, t, { ...(e.except ?? {}), eot: e.eot }); });
      return true; }
  }
  return false;
}
