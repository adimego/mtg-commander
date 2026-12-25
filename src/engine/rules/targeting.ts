import { CARDS, COLOR_WORD, FACE_DOWN_VIEW, G_, amt, cmc, ctl, def, findCard, hasKw, isType, liveSources, locate, matches, nm, opponents, protTypeHit, sharesCreatureType, typalProtFrom } from '../engine';
import type { Card, CardDef, Color, Game, StackItem, TSlot, Target, TargetSpec } from '../engine';

// ---------------- targeting ----------------
export function slotOf(spec: TargetSpec): TSlot {
  switch (spec) {
    case 'any': return { who: 'any', harm: true };
    case 'creature': return { who: 'perm', f: { types: ['Creature'] } };
    case 'oppCreature': return { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true };
    case 'tappedCreature': return { who: 'perm', f: { types: ['Creature'], tapped: true }, harm: true };
    case 'nonblackCreature': return { who: 'perm', f: { types: ['Creature'], notColors: ['B'] }, harm: true };
    case 'nonartifactCreature': return { who: 'perm', f: { types: ['Creature'], notTypes: ['Artifact'] }, harm: true };
    case 'spell': return { who: 'spell', harm: true };
    case 'noncreatureSpell': return { who: 'spell', f: { notTypes: ['Creature'] }, harm: true };
    case 'creatureSpell': return { who: 'spell', f: { types: ['Creature'] }, harm: true };
  }
}
export const needsTarget = (d: CardDef) => !!d.spell?.target || !!d.spell?.tslots?.length;
const protFrom = (c: Card, colors: Color[]) => colors.some(k => hasKw(c, `protection from ${COLOR_WORD[k]}`)) || (!colors.length && hasKw(c, 'protection from colorless'));
const CW4F: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
/** Chosen-color protection of c (granted until end of turn, or by an attached Aura that grants it). */
function chosenProtOf(c: Card): string | undefined {
  if (hasKw(c, 'protection from chosen') && c.chosenColor) return c.chosenColor;
  for (const q of G_.g0?.players ?? []) for (const a of q.battlefield) if (a.attachedTo === c.uid && a.chosenColor && (def(a).statics ?? []).some(st => st.k === 'kw' && st.who === 'attached' && st.kws?.includes('protection from chosen'))) return a.chosenColor;
  return undefined;
}
/** Protection from a source: colors, colorless, chosen color. */
function protFromSrc(g: Game, c: Card, srcId?: string): boolean {
  if (!srcId) return false; const sd = CARDS[srcId]; if (!sd) return false;
  if (protFrom(c, sd.colors ?? [])) return true;
  const ch = chosenProtOf(c); return !!ch && (sd.colors ?? []).includes(ch as Color);
}
/** "Hexproof from [color]": can't be the target of spells or abilities opponents control of that color. */
function hexFromSrc(c: Card, pid: number, srcId?: string): boolean {
  if (!srcId || ctl(c) === pid) return false; const sd = CARDS[srcId]; if (!sd) return false;
  return (sd.colors ?? []).some(k => hasKw(c, `hexproof from ${CW4F[k]}`));
}
export interface TCtx { /** X chosen for the spell being cast (before it is stored on the card) */ xVal?: number; selfStackId?: number; srcUid?: number; srcId?: string; taken?: (Target | undefined)[]; /** the slots the 'taken' targets were chosen for (same order) */ takenSlots?: (TSlot | undefined)[] }
export function validSlot(g: Game, pid: number, slot: TSlot, t: Target | undefined, x: TCtx = {}): boolean {
  if (!t) return !!slot.opt;
  if (slot.xIdx !== undefined) { const s = x.srcUid !== undefined ? findCard(g, x.srcUid) : undefined; const xv = (slot.xAmt === undefined || slot.xAmt === 'X') && x.xVal !== undefined ? x.xVal : slot.xAmt !== undefined && x.srcUid !== undefined ? amt(g, { item: { id: 0, kind: 'ability', controller: pid, sourceId: s?.id ?? '', sourceUid: x.srcUid, effects: [], label: '' }, i: 0, ans: {}, chosen: [], created: [] }, slot.xAmt) : (s?.x ?? 0); if (xv <= slot.xIdx) return false; }
  if (t.player !== undefined && t.player !== pid && g.players[t.player].hexUB === g.turn && x.srcId && (CARDS[x.srcId]?.colors ?? []).some(k => k === 'U' || k === 'B')) return false;
  if (t.player !== undefined && t.player !== pid && (g.players[t.player].teferi || g.players[t.player].protAll || g.players[t.player].hexproofT === g.turn || liveSources(g).some(c => ctl(c) === t.player && def(c).statics?.some(st => st.k === 'playerHexproof')))) return false;
  if (t.player !== undefined && x.srcId && protTypeHit(g, t.player, CARDS[x.srcId], false)) return false;
  if (t.player !== undefined && liveSources(g).some(c => ctl(c) === t.player && def(c).statics?.some(st => st.k === 'playerHexproof' && st.kws?.[0] === 'shroud'))) return false;
  // 115.3: one object can't be chosen twice for the same word 'target', but different 'target' words may pick the same object
  if (t.card !== undefined && (slot.mvLEX || slot.distinctMv)) {
    const tc = findCard(g, t.card) ?? locate(g, t.card)?.c;
    if (slot.mvLEX) { const sc = x.srcUid !== undefined ? findCard(g, x.srcUid) : undefined; const xv = (slot as TSlot & { p2dLifeGained?: boolean }).p2dLifeGained ? (g.players[pid]?.gained ?? 0) : x.xVal ?? (x.srcUid !== undefined ? g.stack.find(si => si.sourceUid === x.srcUid && si.kind === 'spell')?.x : undefined) ?? sc?.x ?? 0; if (!tc || cmc(def(tc)) > xv) return false; }
    if (slot.distinctMv && tc && x.taken?.some((o, j) => o?.card !== undefined && x.takenSlots?.[j]?.grp === slot.grp && cmc(def(findCard(g, o.card!) ?? locate(g, o.card!)?.c ?? tc)) === cmc(def(tc)))) return false;
  }
  if (slot.diffCtl && t.card !== undefined && x.taken?.some(o => { if (o?.card === undefined) return false; const a = findCard(g, o.card), b = findCard(g, t.card!); return !!a && !!b && ctl(a) === ctl(b); })) return false;
  if (slot.sameGyCtl && t.card !== undefined && x.taken?.some(o => { if (o?.card === undefined) return false; const a = findCard(g, o.card); const l = locate(g, t.card!); return !!a && !!l && ctl(a) !== l.p.id; })) return false;
  if (x.taken?.some((o, j) => o && ((o.card !== undefined && o.card === t.card) || (o.player !== undefined && o.player === t.player) || (o.stack !== undefined && o.stack === t.stack)) && (slot.distinct || (slot.grp !== undefined && x.takenSlots?.[j]?.grp === slot.grp)))) return false;
    if (slot.who === 'spellOrC') {
      if (t.stack !== undefined) { const it = g.stack.find(s => s.id === t.stack); return !!it && it.kind === 'spell' && it.id !== x.selfStackId; }
      if (t.card !== undefined) { const c = findCard(g, t.card); return !!c && isType(c, 'Creature') && (ctl(c) === pid || (!hasKw(c, 'hexproof') && !hasKw(c, 'shroud'))); }
      return false;
    }
    if (slot.who === 'spell' || slot.who === 'ability' || slot.who === 'stack' || (slot.who === 'spellOrPerm' && t.stack !== undefined)) {
    const it = g.stack.find(s => s.id === t.stack); if (!it || it.id === x.selfStackId) return false;
    if (slot.single && (it.targets ?? (it.target ? [it.target] : [])).filter(Boolean).length !== 1) return false;
    { const tg = (it.targets ?? (it.target ? [it.target] : [])).filter((z): z is Target => !!z);
      if (slot.tgtYours && !tg.some(z => z.card !== undefined && (() => { const c = findCard(g, z.card!); return !!c && ctl(c) === pid; })())) return false;
      if (slot.tgtYouOrC && !tg.some(z => z.player === pid || (z.card !== undefined && (() => { const c = findCard(g, z.card!); return !!c && ctl(c) === pid && isType(c, 'Creature'); })()))) return false; }
    if (slot.who === 'ability') return it.kind !== 'spell';
    if (slot.who === 'spellOrPerm') return it.kind === 'spell' && !!it.card && matches(g, it.card, slot.f, pid, x.srcUid);
    if (slot.who === 'stack') return it.kind === 'spell' ? !!it.card && matches(g, it.card, slot.f, pid, x.srcUid) : true;
    return it.kind === 'spell' && matches(g, it.card!, slot.f, pid, x.srcUid);
  }
  if (t.card !== undefined) {
    if (slot.who === 'spellOrPerm') {
      const c = findCard(g, t.card); if (!c) return false;
      if (ctl(c) !== pid && (hasKw(c, 'hexproof') || hasKw(c, 'shroud'))) return false;
      if (ctl(c) === pid && hasKw(c, 'shroud')) return false;
      if (protFromSrc(g, c, x.srcId)) return false;
      if (hexFromSrc(c, pid, x.srcId)) return false;
      return matches(g, c, slot.f, pid, x.srcUid);
    }
    if (slot.who === 'card') {
      const l = locate(g, t.card); if (!l || l.zone !== 'graveyard') return false;
      if (slot.zoneOwner === 'you' && l.p.id !== pid) return false; if (slot.zoneOwner === 'opp' && l.p.id === pid) return false;
      return matches(g, l.c, slot.f, pid, x.srcUid);
    }
    if (slot.who !== 'perm' && slot.who !== 'any' && slot.who !== 'p3dPermPlayer') return false;
    const c = findCard(g, t.card); if (!c) return false;
    if (ctl(c) !== pid && (hasKw(c, 'hexproof') || hasKw(c, 'shroud'))) return false;
    if (ctl(c) !== pid && hasKw(c, 'hexproof from monocolored') && (CARDS[x.srcId ?? '']?.colors.length ?? 0) === 1) return false;
    if (ctl(c) !== pid && g.players[ctl(c)].hexUB === g.turn && x.srcId && (CARDS[x.srcId]?.colors ?? []).some(k => k === 'U' || k === 'B')) return false;
    if (slot.shareType !== undefined) { const o = x.taken?.[slot.shareType]; const oc = o?.card !== undefined ? (findCard(g, o.card) ?? locate(g, o.card)?.c) : undefined; if (!oc || !sharesCreatureType(def(oc), def(c))) return false; }
    if (ctl(c) === pid && hasKw(c, 'shroud')) return false;
    if (protFromSrc(g, c, x.srcId)) return false;
      if (hexFromSrc(c, pid, x.srcId)) return false;
    if (x.srcId && typalProtFrom(c, CARDS[x.srcId])) return false;
    if (x.srcId && isType(c, 'Creature') && protTypeHit(g, ctl(c), CARDS[x.srcId], true)) return false;
    if (slot.who === 'any' && !isType(c, 'Creature') && !isType(c, 'Planeswalker') && !isType(c, 'Battle')) return false;
    if (slot.p3aPwOnly && !isType(c, 'Planeswalker')) return false;
    if (slot.oppIdx !== undefined && ctl(c) !== opponents(g, pid)[slot.oppIdx]?.id) return false;
    return matches(g, c, slot.f, pid, x.srcUid);
  }
  if (t.player !== undefined) {
    const p = g.players[t.player]; if (!p || p.lost) return false;
    if (slot.who === 'any' || slot.who === 'player' || slot.who === 'p3dPermPlayer') return true;
    return slot.who === 'opp' && t.player !== pid;
  }
  return false;
}
export function validTarget(g: Game, pid: number, spec: TargetSpec | TSlot | undefined, t: Target | undefined, selfStackId?: number): boolean {
  if (!spec) return true; return validSlot(g, pid, typeof spec === 'string' ? slotOf(spec) : spec, t, { selfStackId });
}
export function slotTargets(g: Game, pid: number, slot: TSlot, x: TCtx = {}): Target[] {
  const all: Target[] = slot.who === 'spell' || slot.who === 'ability' || slot.who === 'stack' || slot.who === 'spellOrC' || slot.who === 'spellOrPerm' ? [...g.stack.map(s => ({ stack: s.id })), ...(slot.who === 'spellOrC' || slot.who === 'spellOrPerm' ? g.players.flatMap(p => p.battlefield.map(c => ({ card: c.uid }))) : [])]
    : slot.who === 'card' ? g.players.flatMap(p => p.graveyard.map(c => ({ card: c.uid })))
    : slot.who === 'player' || slot.who === 'opp' ? g.players.map(p => ({ player: p.id }))
    : [...g.players.flatMap(p => p.battlefield.map(c => ({ card: c.uid }))), ...(slot.who === 'any' || slot.who === 'p3dPermPlayer' ? g.players.map(p => ({ player: p.id })) : [])];
  return all.filter(t => validSlot(g, pid, slot, t, x));
}
export function legalTargets(g: Game, pid: number, spec?: TargetSpec | TSlot): Target[] { if (!spec) return []; return slotTargets(g, pid, typeof spec === 'string' ? slotOf(spec) : spec); }
/** Can every required slot get a (distinct) legal target? */
export function slotsFillable(g: Game, pid: number, slots: TSlot[] | undefined, x: TCtx = {}): boolean {
  if (!slots) return true; const taken: Target[] = []; const takenSlots: TSlot[] = [];
  for (const s of slots) { if (s.opt || s.xIdx !== undefined) continue; // 'X target' slots depend on X, chosen later; checkTargets enforces the count
    const t = slotTargets(g, pid, s, { ...x, taken, takenSlots }); if (!t.length) return false; taken.push(t[0]); takenSlots.push(s); }
  return true;
}
/** Rules characteristics of a morph spell: no name, no mana cost, no abilities, colorless 2/2. */
const FACE_DOWN_RULES: CardDef = { id: 'face-down-rules', name: '', types: ['Creature'], cost: { generic: 0 }, colors: [], power: 2, toughness: 2, text: '', typeLine: 'Creature' };
function hideMorphSpell(c: Card) { c.faceDown = true; c.eff = FACE_DOWN_RULES; }
/** The spell as `viewer` is allowed to see it. The controller of a morph spell sees the printed card; everyone else sees a nameless 2/2. */
export function visibleSpell(it: StackItem, viewer: number): CardDef {
  if (it.kind === 'spell' && it.faceDown && it.controller !== viewer) return FACE_DOWN_VIEW;
  return CARDS[it.sourceId] ?? FACE_DOWN_VIEW;
}
export function describeTarget(g: Game, t?: Target): string {
  if (!t) return '';
  if (t.player !== undefined) return g.players[t.player].name;
  if (t.card !== undefined) { const l = locate(g, t.card); return l ? `${nm(l.c)} (${l.p.name}${l.zone !== 'battlefield' ? `'s ${l.zone}` : ''})` : '(gone)'; }
  const s = g.stack.find(x => x.id === t.stack); return s ? `${s.label}` : '(gone)';
}
export const itemTargets = (it: StackItem): Target[] => (it.targets ?? (it.target ? [it.target] : [])).filter((t): t is Target => !!t);
export {
  FACE_DOWN_RULES, hideMorphSpell, protFromSrc,
};

