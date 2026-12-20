/** Runtime bodies for Popular Batch 4e scripts (kinds prefixed 'b4e:'). Replay-safe via api.once / api.ask. */
import type { FrcApi } from './frc';
import { becomeCopy as _bc, nextTs, layer, power, ctl, def, findCard, locate, log, moveCard, exileCard, destroy, isType, hasKw, addCounters, enter } from './engine';
import type { CE } from './engine';
import { CARDS } from './engine';
void _bc; void enter; void CARDS;

const nm = (c: { id: string }) => def(c).name;

export function runB4eImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, once } = api;
  switch (kind) {
    case 'mirrorEntity': once('x', () => {
      const x = ctx.item.x ?? 0;
      for (const c of P.battlefield) if (isType(c, 'Creature')) (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'eot', by: me, p: x, t: x, allCTypes: true });
      layer(g); log(g, `Until end of turn, creatures ${P.name} control${P.name === 'You' ? '' : 's'} have base power and toughness ${x}/${x} and gain all creature types.`);
    }); return true;
    case 'destinySpinner': once('x', () => {
      const t = ctx.item.targets?.[0] ?? ctx.item.target; const c = t?.card !== undefined ? findCard(g, t.card) : undefined; if (!c) return;
      const x = P.battlefield.filter(y => isType(y, 'Enchantment')).length;
      (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'eot', by: me, addTypes: ['Creature'], addSub: ['Elemental'], p: x, t: x, addKw: ['trample', 'haste'] } as CE);
      c.sick = c.sick; layer(g); log(g, `${nm(c)} becomes a ${x}/${x} Elemental creature with trample and haste until end of turn. It's still a land.`);
    }); return true;
    case 'retTap': case 'retTapP1': once('x', () => {
      const c = ctx.item.evCard; if (!c) return; const l = locate(g, c.uid);
      if (!l || l.zone !== 'graveyard') return;
      moveCard(g, c, 'battlefield', { tapped: true, ctl: c.owner });
      if (kind === 'retTapP1' && g.players.some(p => p.battlefield.includes(c))) addCounters(g, c, '+1/+1', 1);
      log(g, `${nm(c)} returns to the battlefield tapped under its owner's control${kind === 'retTapP1' ? ' with a +1/+1 counter' : ''}.`);
    }); return true;
    case 'mikaeusDestroy': once('x', () => {
      const h = ctx.item.evCard; const c = h ? findCard(g, h.uid) : undefined;
      if (c && isType(c, 'Creature')) destroy(g, c);
    }); return true;
    case 'odric': once('x', () => {
      const kws = ['first strike', 'flying', 'deathtouch', 'double strike', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'skulk', 'trample', 'vigilance'];
      const mine = P.battlefield.filter(c => isType(c, 'Creature'));
      const gained = kws.filter(k => mine.some(c => hasKw(c, k)));
      for (const c of mine) c.kw = [...(c.kw ?? []), ...gained.filter(k => !(c.kw ?? []).includes(k))];
      if (gained.length) log(g, `Creatures ${P.name} control${P.name === 'You' ? '' : 's'} gain ${gained.join(', ')} until end of turn.`);
    }); return true;
    case 'blink': once('x', () => {
      const c = findCard(g, ctx.item.sourceUid); if (!c) return;
      exileCard(g, c);
      if (c.token) return;
      const l = locate(g, c.uid); if (!l || l.zone !== 'exile') return;
      moveCard(g, c, 'battlefield', { ctl: me });
      log(g, `${nm(c)} returns to the battlefield under ${P.name === 'You' ? 'your' : `${P.name}'s`} control.`);
    }); return true;
  }
  return false;
}
void power; void ctl;
