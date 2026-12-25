import { lookupHandler } from './handlers';
/** Exact resolution for Star Trek Commander cards the generic compiler can't express. Replay-safe: library moves happen once. */
import { p4bSearchPool } from '../../rules/p4b';
import type { Card, CardDef, Color, Effect, Game, Player, ResCtx, TokenSpec } from '../../engine';
import { emit,
  addCounters, becomeCopy, copyStackEvent, applyCopyPlus, canCast, CARDS, castNowStep, cmc, createToken, def, draw, enter,
  exileCard, findCard, isPermanentCard, isType, isTypeOrSub, locate, log, loseLife, moveCard,
  opponents, phaseOut, power, shuffle, dealDamage,
} from '../../engine';
import type { FrcApi } from './frc';
import { nm, srcOf as srcCard } from '../kit';
import { poolAdd } from '../../rules/mana-prov';

export const COLORS: Color[] = ['W', 'U', 'B', 'R', 'G'];
export const asColor = (v: unknown): Color => COLORS.includes(v as Color) ? v as Color : 'U';
export const BORG: TokenSpec = { name: 'Borg', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Borg'] };
export const KLINGON: TokenSpec = { name: 'Klingon Warrior', p: 2, t: 1, colors: ['R'], types: ['Creature'], sub: ['Klingon', 'Warrior'], kws: ['haste'] };
export const TRIBBLE: TokenSpec = { name: 'Tribble', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Tribble'] };
export const uniqLands = (g: Game, pid: number) => new Set(g.players[pid].battlefield.filter(c => isType(c, 'Land')).map(c => def(c).name)).size;
export const tCard = (g: Game, ctx: ResCtx, i = 0) => {
  const t = ctx.item.targets?.[i] ?? (i === 0 ? ctx.item.target : undefined);
  return t?.card !== undefined ? findCard(g, t.card) ?? locate(g, t.card)?.c : undefined;
};
export const tPlayer = (g: Game, ctx: ResCtx, i = 0) => {
  const t = ctx.item.targets?.[i] ?? (i === 0 ? ctx.item.target : undefined);
  return t?.player !== undefined ? t.player : undefined;
};
export const bottomRandom = (g: Game, p: Player, cs: Card[]) => { shuffle(g, cs); p.library.unshift(...cs); };
export const revealUntil = (p: Player, ok: (c: Card) => boolean): { hit?: Card; rest: Card[] } => {
  const rest: Card[] = [];
  while (p.library.length) { const c = p.library.pop()!; if (ok(c)) return { hit: c, rest }; rest.push(c); }
  return { rest };
};
export const copyStackSpell = (g: Game, ctx: ResCtx, api: FrcApi, uid: number) => {
  const { me, P, once } = api;
  const orig = g.stack.find(s => s.kind === 'spell' && s.card?.uid === uid);
  if (!orig?.card) return;
  once('copy', () => {
    copyStackEvent(g, orig, { controller: me, copies: [undefined], ctx, key: 'copy' });
    log(g, `${P.name} copies ${nm(orig.card!)}.`);
  });
  applyCopyPlus(g, orig, { controller: me, ctx, key: 'copy' });
};

export function runTrek(kind: string | undefined, api: FrcApi): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = srcCard(g, ctx);

  const h = lookupHandler('trek', kind);
    return h ? h(api, kind) : false;
}

export function manifestTop(g: Game, p: Player) {
  const c = p.library.pop();
  if (!c) return;
  c.faceDown = true;
  c.manifest = true;
  // Face-down 2/2 creature. become a temporary def overlay.
  const id = c.id;
  const d: CardDef = { id: `${id}#manifest`, name: 'Manifested creature', types: ['Creature'], cost: { generic: 0 }, colors: [], power: 2, toughness: 2, text: '', typeLine: 'Creature', token: false };
  CARDS[d.id] = d;
  c.origId ??= c.id;
  c.id = d.id;
  enter(g, c, p.id, {});
  log(g, `${p.name} manifests the top card of their library.`);
}

export const TREK_TRIBBLE = TRIBBLE;

/** Phase 5a: runtime bodies moved to mechanic modules; keyed by the kind as this runner sees it (prefix already stripped). */

export { log, isType, srcCard, nm, createToken, exileCard, power, findCard, def, dealDamage, opponents, draw, cmc, addCounters, shuffle, p4bSearchPool, emit, castNowStep, enter, moveCard, isTypeOrSub, CARDS, becomeCopy, loseLife, canCast, poolAdd, locate, phaseOut };
export type { Card, FrcApi };
