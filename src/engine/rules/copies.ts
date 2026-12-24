import type { Card, Game, ResCtx, StackItem, Target } from '../engine';
import { chooseTargetsForCopy, def, isPermanentCard, log, nm } from '../engine';
// Phase 2a: the single spell/ability copy pipeline. Every place that puts a copy of a spell (or ability) on the
// stack goes through putStackCopy / copyStackEvent, so copy-count replacement effects (Twinning Staff) apply uniformly.

export interface PutCopyOpts {
  /** controller of the copy (default: the original's controller) */
  controller?: number;
  /** new targets for the copy; omit to keep the original's targets */
  targets?: (Target | undefined)[];
  /** how a permanent-spell copy becomes a token: 'any' = any non-instant/sorcery card (default), 'permTypes' = permanent card types on spells only, 'none' = leave as is */
  token?: 'any' | 'permTypes' | 'none';
}

const PERM_TYPES = ['Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle'];

/** Put one copy of stack item `orig` on the stack (no replacement effects; use copyStackEvent for copying events). */
export function putStackCopy(g: Game, orig: StackItem, o: PutCopyOpts = {}): StackItem {
  const mode = o.token ?? 'any';
  let card: Card | undefined;
  if (orig.card) {
    const d = def(orig.card);
    const tok = mode === 'none' ? orig.card.token
      : mode === 'permTypes' ? (orig.kind === 'spell' && d.types.some(t => PERM_TYPES.includes(t)) ? true : orig.card.token)
      : (isPermanentCard(d) ? true : orig.card.token);
    card = mode === 'none' ? { ...orig.card, uid: g.nextUid++, isCopy: true } : { ...orig.card, uid: g.nextUid++, isCopy: true, token: tok };
  }
  const controller = o.controller ?? orig.controller;
  // A copy of a triggered ability is not the original trigger instance (Aboleth Spawn links instances by `inst`).
  const inst = orig.kind === 'spell' ? {} : { inst: undefined };
  const item: StackItem = o.targets
    ? { ...orig, ...inst, id: g.nextUid++, controller, card, targets: o.targets, target: o.targets.find(Boolean), label: `copy of ${orig.label}` }
    : { ...orig, ...inst, id: g.nextUid++, controller, card, label: `copy of ${orig.label}` };
  g.stack.push(item);
  return item;
}

/** Twinning Staff: "If you would copy a spell one or more times, instead copy it that many times plus an additional time." */
export const isCopyPlusSource = (c: Card) => (def(c).replacements ?? []).some(r => (r as { ev: string }).ev === 'copySpell' && (r.instead as { k: string }).k === 'copyPlus');

export interface CopyEventOpts {
  controller: number;
  /** one entry per copy the effect would create: its targets, or undefined to keep the original's */
  copies: ((Target | undefined)[] | undefined)[];
  token?: PutCopyOpts['token'];
  /** resolution context, for the extra copies' "you may choose new targets" */
  ctx?: ResCtx;
  key?: string;
}

/**
 * One copying event: put the given copies of `orig` on the stack (no replacement effects). Callers usually put
 * copies inside `once(...)`; the replacement copies must be added by applyCopyPlus *after* that `once`, because
 * applyCopyPlus may suspend for "you may choose new targets" and a suspended `once` body would run again.
 */
export function copyStackEvent(g: Game, orig: StackItem, o: CopyEventOpts): StackItem[] {
  const out: StackItem[] = [];
  for (const t of o.copies) out.push(putStackCopy(g, orig, { controller: o.controller, targets: t, token: o.token }));
  return out;
}

/**
 * Add the extra copies from Twinning Staff for one copying event: call once per event, after its copies exist,
 * and outside any `once(...)`. For spells, each Twinning Staff the copying player controls adds one extra copy,
 * whose controller may choose new targets for it. Replay-safe: choices are asked first, and the extras are only
 * pushed if this event has not already added them.
 */
export function applyCopyPlus(g: Game, orig: StackItem, o: Omit<CopyEventOpts, 'copies'>): StackItem[] {
  const out: StackItem[] = [];
  if (orig.kind !== 'spell') return out;
  const staffs = g.players[o.controller]?.battlefield.filter(isCopyPlusSource) ?? [];
  if (!staffs.length) return out;
  const dk = o.ctx && o.key !== undefined ? `twinDone:${o.key}:${orig.id}` : undefined;
  if (dk && o.ctx!.ans[dk]) return out;
  const chosen: ((Target | undefined)[] | undefined)[] = [];
  for (let i = 0; i < staffs.length; i++) chosen.push(o.ctx && o.key !== undefined ? chooseTargetsForCopy(g, o.ctx, `${o.key}:twin${i}`, o.controller, orig) : undefined);
  if (dk && o.ctx!.ans[dk]) return out;
  if (dk) o.ctx!.ans[dk] = true;
  for (let i = 0; i < staffs.length; i++) {
    log(g, `${nm(staffs[i])}: ${g.players[o.controller].name} copies ${orig.card ? nm(orig.card) : orig.label} an additional time.`);
    out.push(putStackCopy(g, orig, { controller: o.controller, targets: chosen[i], token: o.token }));
  }
  return out;
}

