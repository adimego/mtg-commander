import { recordMove } from '../rules/zone-events';
/** Shared toolkit for hand-written script runtime bodies (engine cleanup Phase 0c).
 * One copy of the small helpers that the batch run files used to each define for themselves.
 * Every helper here is the same code as the local copy it replaces; helpers whose local copies differed
 * (for example `tgt` with or without the `item.target` fallback, or `bottomRandom` with different randomness)
 * are deliberately not shared. */
import type { Card, Game } from '../state-types';
import type { Effect } from '../types';
import { addDelayed, def, findCard, isType, locate, log, subtypes } from '../engine';
import type { FrcApi } from '../core/registry';

/** printed name of a card */
export const nm = (c: { id: string }) => def(c).name;
/** every permanent on the battlefield */
export const allBf = (g: Game): Card[] => g.players.flatMap(p => p.battlefield);
/** the permanents player pid controls (battlefield zone) */
export const bfOf = (g: Game, pid: number) => g.players[pid].battlefield;
/** creatures player pid controls */
export const creaturesOf = (g: Game, pid: number) => bfOf(g, pid).filter(c => isType(c, 'Creature'));
/** take the top n cards of a library (top = end of the array), returned top first */
export function popTop(p: { library: Card[] }, n: number): Card[] {
  const k = Math.min(n, p.library.length);
  return p.library.splice(p.library.length - k, k).reverse();
}
/** the i-th target as a card (no fallback to the single `target` field) */
export function tgtCard(g: Game, ctx: FrcApi['ctx'], i = 0): Card | undefined {
  const t = ctx.item.targets?.[i];
  if (t?.card !== undefined) return findCard(g, t.card) ?? locate(g, t.card)?.c;
  return undefined;
}
/** the i-th target, as a Target (falls back to the single `target` field for the first target) */
export const tgtSlot = (api: FrcApi, i = 0) => api.ctx.item.targets?.[i] ?? (i === 0 ? api.ctx.item.target : undefined);
/** the player in the i-th target slot */
export function tgtPl(ctx: FrcApi['ctx'], i = 0): number | undefined { return ctx.item.targets?.[i]?.player; }
/** the source permanent, if it is still on the battlefield */
export function srcOf(g: Game, ctx: FrcApi['ctx']) { return findCard(g, ctx.item.sourceUid); }
/** the card that caused the trigger */
export const evC = (ctx: FrcApi['ctx']): Card | undefined => ctx.item.evCard;
/** ask player pid a yes/no question */
export const yes = (api: FrcApi, k: string, pid: number, text: string) => api.ask<boolean>(api.key + k, { pid, kind: 'may', text });
/** ask player pid to pick cards */
export const pick = (api: FrcApi, k: string, pid: number, cards: Card[], min: number, max: number, zone: string, text: string): Card[] => {
  if (!cards.length || max <= 0) return [];
  const a = api.ask<number[]>(api.key + k, { pid, kind: 'pick', cards, min, max, zone, text });
  return a.map(u => cards.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, max);
};
/** ask player pid to choose one of the options */
export const choose = (api: FrcApi, k: string, pid: number, options: string[], text: string) => options.length === 1 ? options[0] : api.ask<string>(api.key + k, { pid, kind: 'color', options, text });
/** the real owner of a card (control changes don't change ownership) */
export const ownerOf = (c: Card) => c.realOwner ?? c.owner;
/** a player's name */
export const pname = (g: Game, pid: number) => g.players[pid].name;
/** artifact, legendary, or Saga */
export const isHistoric = (c: Card) => { const d = def(c); return d.types.includes('Artifact') || !!d.legendary || subtypes(d).includes('Saga'); };

/** mill n cards: the top n cards of pid's library go to their graveyard (the Batch 4f/4g local mill) */
export function mill(g: Game, pid: number, n: number) {
  const p = g.players[pid]; const cs = p.library.splice(Math.max(0, p.library.length - n), n).reverse();
  for (const c of cs) { p.graveyard.push(c); recordMove(g, { card: c, from: 'library', to: 'graveyard' }); }
  if (cs.length) log(g, `${p.name} mills ${cs.length}: ${cs.map(nm).join(', ')}.`);
  return cs;
}
/** delayed "at the beginning of the next end step" */
export function nextEnd(g: Game, api: FrcApi, label: string, effects: Effect[], evCard?: Card) { addDelayed(g, api.ctx, { at: 'endStep', label, effects, evCard }); }
