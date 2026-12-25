import { CARDS, COLORS, G_, LAND_TYPES, amt, cmc, colorPips, condOk, creatures, ctr, def, findCard, hasKw, hooksReady, isCommander, isGoaded, isType, isTypeOrSub, liveSources, locate, log, onBf, sharesCreatureType, subtypes, symColors0, toxicN } from '../engine';
import { registerLayerEffect, runLayerEffects } from './layer-registry';
import type { ActAbility, Amt, CEFx, Card, CardDef, Color, Cond, Filter, Game, ManaSym } from '../engine';

// ---------------- characteristics & static abilities ----------------
/** Controller of a permanent (control-changing effects are not modelled: always the owner). */
export const ctl = (c: Card) => c.owner;
/** Source whose chosen creature type 'of the chosen type' filters use when no source uid is passed. */
const findAny = (g: Game, uid: number) => findCard(g, uid) ?? g.stack.find(x => x.card?.uid === uid)?.card ?? (g.res?.item.card?.uid === uid ? g.res.item.card : undefined);
export function matches(g: Game, c: Card, f: Filter | undefined, pid: number, srcUid?: number): boolean {
  if (!f) return true; const d = def(c); if (!d) return false;
  if (f.orBasicLand) { const { orBasicLand: _o, anyType, types, ...rest } = f; void _o; if (d.basic && d.types.includes('Land')) return matches(g, c, rest, pid, srcUid); return matches(g, c, { ...rest, anyType, types }, pid, srcUid); }
  const ist = (t: string) => isTypeOrSub(d, t); const dcol = d.colors;
  if (f.artOrColorless && !(d.types.includes('Artifact') || dcol.length === 0)) return false;
  if (f.types && !f.types.every(ist)) return false;
  if (f.anyType && !f.anyType.some(ist)) return false;
  if (f.notTypes && f.notTypes.some(ist)) return false;
  if (f.colored && !dcol.length) return false;
  if (f.monocolor && dcol.length !== 1) return false;
  if (f.ctr && !((c.counters ?? c.lastCtrs)?.[f.ctr] ?? 0)) return false;
  if (f.anyCtr && !Object.values(c.counters ?? c.lastCtrs ?? {}).some(n => n > 0)) return false;
  if (f.fromBfT && c.fromBfT !== g.turn) return false;
  if (f.chosenType || f.notChosenType) { const s = (srcUid !== undefined && srcUid >= 0 ? findAny(g, srcUid) : undefined) ?? G_.CT_SRC; const ty = s?.chosenType; if (f.chosenType && (!ty || !ist(ty))) return false; if (f.notChosenType && ty && ist(ty)) return false; }
  if (f.ctrl === 'you' && ctl(c) !== pid) return false;
  if (f.ctrl === 'opp' && ctl(c) === pid) return false;
  if (f.colors && !f.colors.some(k => dcol.includes(k))) return false;
  if (f.notColors && f.notColors.some(k => dcol.includes(k))) return false;
  if (f.colorless && dcol.length) return false;
  if (f.multicolor && dcol.length < 2) return false;
  if (f.attachedToYours && !(c.attachedTo !== undefined && (() => { const h = findCard(g, c.attachedTo!); return !!h && isType(h, 'Creature') && ctl(h) === pid && ctl(c) === pid; })())) return false;
  if (f.tapped && !c.tapped) return false;
  if (f.untapped && c.tapped) return false;
  if (f.other && c.uid === srcUid) return false;
  if (f.defP) { const s0 = srcUid !== undefined ? findCard(g, srcUid) : undefined; const s = s0 && s0.attacking === undefined && s0.attachedTo !== undefined ? findCard(g, s0.attachedTo) : s0; if (!s || s.attacking === undefined || ctl(c) !== s.attacking) return false; }
  if (f.token && !c.token) return false;
  if (f.nontoken && c.token) return false;
  if (f.ownerYou && (c.realOwner ?? c.owner) !== pid) return false;
  if (f.historic && !(d.types.includes('Artifact') || d.legendary || subtypes(d).includes('Saga'))) return false;
  if (f.nontoken && c.token) return false;
  const onBf = !!findCard(g, c.uid);
  const pw = onBf ? power(g, c) : d.power ?? 0;
  if (f.powLE !== undefined && pw > f.powLE) return false;
  if (f.powGE !== undefined && pw < f.powGE) return false;
  if (f.cmdr && (!isCommander(g, c) || (f.cmdr === 'own' && c.owner !== pid))) return false;
  if (f.touGE !== undefined || f.touLE !== undefined) { const tu = onBf ? toughness(g, c) : d.toughness ?? 0; if (f.touGE !== undefined && tu < f.touGE) return false; if (f.touLE !== undefined && tu > f.touLE) return false; }
  if (f.mvLE !== undefined && cmc(d) > f.mvLE) return false;
  if (f.mvEven !== undefined || f.mvOdd !== undefined) { const mv = cmc(d); if (f.mvEven && mv % 2 !== 0) return false; if (f.mvOdd && mv % 2 === 0) return false; }
  if (f.ptOrLE !== undefined) { const tu = onBf ? toughness(g, c) : d.toughness ?? 0; if (pw > f.ptOrLE && tu > f.ptOrLE) return false; }
  if (f.mvLEGy) { const si = g.stack.find(x => x.kind === 'spell' && (x.card === c || (x.card && x.card.uid === c.uid))); const who = si ? si.controller : ctl(c); if (cmc(d) + (si?.x ?? 0) * (d.cost.x ?? 0) > (g.players[who]?.graveyard.length ?? 0)) return false; }
  if (f.mvGE !== undefined && cmc(d) < f.mvGE) return false;
  if (f.fromHand && c.castFrom !== 'hand') return false;
  if (f.hasX && !d.cost.x) return false;
  if (f.attacking && c.attacking === undefined) return false;
  if (f.attackedT && c.atkT !== g.turn) return false;
  if (f.blocking && c.blocking === undefined) return false;
  if (f.atkOrBlk && c.attacking === undefined && c.blocking === undefined) return false;
  if (f.legendary && !d.legendary) return false;
  if (f.nonlegendary && d.legendary) return false;
  if (f.basic && !d.basic) return false;
  if (f.nonbasic && d.basic) return false;
  if (f.pip && colorPips(d, f.pip) < 1) return false;
  if (f.kw && !hasKw(c, f.kw)) return false;
  if (f.noKw && hasKw(c, f.noKw)) return false;
  if (f.name && d.name !== f.name) return false;
  if (f.notName && d.name === f.notName) return false;
  if (f.goaded && !isGoaded(g, c)) return false;
  if (f.mvLEPow) { const s = srcUid !== undefined ? findAny(g, srcUid) : undefined; if (!s || cmc(d) > power(g, s)) return false; }
  if (f.modified && !(Object.values(c.counters ?? {}).some(v => v > 0) || g.players.some(q => q.battlefield.some(x => x.attachedTo === c.uid && (subtypes(def(x)).includes('Equipment') || (subtypes(def(x)).includes('Aura') && ctl(x) === ctl(c))))))) return false;
  if (f.blockingSrc) { const s = srcUid !== undefined ? findCard(g, srcUid) : undefined; if (!s || !s.blockedBy?.includes(c.uid)) return false; }
  if (f.blockRelSrc) {
    const s = srcUid !== undefined ? findCard(g, srcUid) : undefined;
    if (!s) return false;
    const blocking = !!s.blockedBy?.includes(c.uid);
    const blockedBy = !!c.blockedBy?.includes(s.uid);
    if (!blocking && !blockedBy) return false;
  }
  if (f.chosenColor) { const s = srcUid !== undefined ? findAny(g, srcUid) : undefined; if (!s?.chosenColor || !dcol.includes(s.chosenColor)) return false; }
  if (f.powLTSrc) { const s = srcUid !== undefined ? findCard(g, srcUid) : undefined; if (!s || power(g, c) >= power(g, s)) return false; }
  if (f.cost01) { const k = d.cost; const pip = (k.W ?? 0) + (k.U ?? 0) + (k.B ?? 0) + (k.R ?? 0) + (k.G ?? 0) + (k.C ?? 0) + (k.phy?.length ?? 0) + (k.hyb?.length ?? 0); if (k.x || pip || ((k.generic ?? 0) !== 0 && (k.generic ?? 0) !== 1)) return false; }
  if (f.basicType && !subtypes(d).some(s => LAND_TYPES.includes(s))) return false;
  return true;
}
function staticApplies(g: Game, s: { who: string; f?: Filter; cond?: Cond; door?: number }, src: Card, c: Card): boolean {
  if (s.door !== undefined && !(src.unlocked ?? []).includes(s.door)) return false;
  if (s.cond && !condOk(g, ctl(src), s.cond, src)) return false;
  switch (s.who) {
    case 'self': return c === src;
    case 'attached': return src.attachedTo === c.uid;
    case 'p3dEnc': return src.encP !== undefined && ctl(c) === src.encP && matches(g, c, s.f, ctl(src), src.uid); // Phase 3d: 'creatures enchanted player controls'
    case 'others': return c !== src && matches(g, c, s.f, ctl(src), src.uid);
    default: return matches(g, c, s.f, ctl(src), src.uid);
  }
}
/** Recompute continuous effects from static abilities (anthems, equipment, keyword grants, variable mana). */
const ART_SUBS = ['Equipment', 'Vehicle', 'Treasure', 'Food', 'Clue', 'Blood', 'Gold', 'Powerstone', 'Map', 'Contraption', 'Fortification', 'Attraction', 'Incubator', 'Bobblehead', 'Spacecraft', 'Junk', 'Lander', 'Terminus', 'Infinity', 'Stone', 'Communicator'];
const ENCH_SUBS = ['Aura', 'Saga', 'Class', 'Shrine', 'Cartouche', 'Curse', 'Background', 'Rune', 'Room', 'Case', 'Role', 'Shard', 'Plan'];
/** Which card type a subtype belongs to (subtypes go away with their card type, rule 205.1a). */
function subFamily(s: string, orig: CardDef): string {
  if (LAND_TYPES.includes(s)) return 'Land'; if (ART_SUBS.includes(s)) return 'Artifact'; if (ENCH_SUBS.includes(s)) return 'Enchantment'; if (s === 'Siege') return 'Battle';
  if (orig.types.includes('Planeswalker') && !orig.types.includes('Creature') && subtypes(orig).includes(s)) return 'Planeswalker';
  if ((orig.types.includes('Instant') || orig.types.includes('Sorcery')) && subtypes(orig).includes(s)) return orig.types.includes('Instant') ? 'Instant' : 'Sorcery';
  return 'Creature';
}
/** Apply continuous effects in layer order (4 type, 5 color, 6 abilities, 7b base P/T), timestamp order within each layer. */
export function applyCEs(base: CardDef, list: (CEFx & { ts: number })[]): CardDef {
  const L = [...list].sort((a, b) => a.ts - b.ts);
  let types = [...base.types]; let subs = [...subtypes(base)];
  for (const e of L) {
    if (e.setTypes) types = [...e.setTypes];
    for (const t of e.addTypes ?? []) if (!types.includes(t)) types.push(t);
    if (e.setLand) subs = [...subs.filter(x => !LAND_TYPES.includes(x)), ...e.setLand];
    if (e.setCSub) subs = [...subs.filter(x => subFamily(x, base) !== 'Creature'), ...e.setCSub];
    for (const t of e.addSub ?? []) if (!subs.includes(t)) subs.push(t);
    subs = subs.filter(x => types.includes(subFamily(x, base)) || !!e.addSub?.includes(x) || !!e.setCSub?.includes(x));
  }
  let colors = [...base.colors];
  for (const e of L) { if (e.setColors) colors = [...e.setColors]; for (const k of e.addColors ?? []) if (!colors.includes(k)) colors.push(k); }
  const d: CardDef = { ...base, types, sub: subs, colors };
  for (const e of L) if (e.setName) d.name = e.setName;
  let text = base.text;
  for (const e of L) {
    if (e.loseAll) { d.keywords = undefined; d.abilities = undefined; d.triggers = undefined; d.statics = undefined; d.static = undefined; d.mana = undefined; d.ward = undefined; d.wardDiscard = undefined; d.wardLife = undefined; d.mustAttack = undefined; d.loseTs = e.ts; text = ''; }
    if (e.addKw?.length) d.keywords = [...new Set([...(d.keywords ?? []), ...e.addKw])];
    if (e.allCTypes && !d.keywords?.includes('changeling')) d.keywords = [...(d.keywords ?? []), 'changeling'];
    if (e.grant) { const gr = e.grant; if (gr.mana) d.mana = [...(d.mana ?? []), ...gr.mana]; if (gr.abilities) d.abilities = [...(d.abilities ?? []), ...gr.abilities]; if (gr.triggers) d.triggers = [...(d.triggers ?? []), ...gr.triggers]; if (gr.statics) d.statics = [...(d.statics ?? []), ...gr.statics]; if (gr.text) text = [text, gr.text].filter(Boolean).join('\n'); }
  }
  for (const e of L) { if (e.p !== undefined) { d.power = e.p; d.toughness = e.t ?? e.p; } if (e.setTough !== undefined) d.toughness = e.setTough; }
  if (types.includes('Creature') && d.power === undefined) { d.power = 0; d.toughness = 0; }
  d.text = text; d.typeLine = `${base.legendary ? 'Legendary ' : ''}${base.basic ? 'Basic ' : ''}${types.join(' ')}${subs.length ? ' — ' + subs.join(' ') : ''}`;
  return d;
}
/** Prepare: keep one castable copy of each prepared permanent's prepare spell in its controller's command zone. */
export function syncPrep(g: Game) {
  for (const p of g.players) {
    p.command = p.command.filter(x => { if (x.prepFor === undefined) return true; const s = p.battlefield.find(y => y.uid === x.prepFor); return !!s?.prepared; });
    for (const c of p.battlefield) { const pd = CARDS[c.id]?.prepDef; if (!c.prepared || !pd || p.command.some(x => x.prepFor === c.uid)) continue; CARDS[pd.id] ??= pd; p.command.push({ uid: g.nextUid++, id: pd.id, owner: p.id, tapped: false, sick: false, damage: 0, pp: 0, pt: 0, prepFor: c.uid }); }
  }
}
export const prepCopyOf = (g: Game, c: Card) => g.players[c.owner].command.find(x => x.prepFor === c.uid);
/** Grist-style "as long as this isn't on the battlefield" characteristics. */
export function offBfEff(c: Card) { const b = CARDS[c.id]; if (b?.offBf) c.eff = applyCEs(b, [{ ...b.offBf, ts: 0 }]); else delete c.eff; }
const BASIC_MANA: Record<string, ManaSym> = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };
/** A land with a basic land type has that type's mana ability (CR 305.6). */
function withBasicMana(d: CardDef): CardDef {
  if (!d.types.includes('Land')) return d;
  const need = subtypes(d).filter(s => BASIC_MANA[s]); if (!need.length) return d;
  const have = new Set((d.mana ?? []).flatMap(m => m.add.flatMap(a => a.split('|'))));
  const add = need.filter(s => !have.has(BASIC_MANA[s])); if (!add.length) return d;
  return { ...d, mana: [...(d.mana ?? []), ...add.map(s => ({ add: [BASIC_MANA[s]] }))] };
}
function devotionTo(g: Game, pid: number, colors: Color[]): number { return g.players[pid].battlefield.reduce((s, c) => s + colors.reduce((x, k) => x + colorPips(CARDS[c.origId ?? c.id] ?? def(c), k), 0), 0); }
const WUBRG: Color[] = ['W', 'U', 'B', 'R', 'G'];
const LAND_BASIC = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const LAND_COLOR: Record<string, Color> = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };
/** Is this paired with another creature, both still creatures under the same controller? */
function pairedOk(g: Game, c: Card): Card | undefined {
  if (c.pair === undefined) return undefined; const o = findCard(g, c.pair);
  if (!o || o.pair !== c.uid || ctl(o) !== ctl(c) || !isType(c, 'Creature') || !isType(o, 'Creature')) return undefined;
  return o;
}
const DEADEYE_ABIL: ActAbility = { label: 'Exile this creature, then return it to the battlefield under your control', mana: { generic: 1, U: 1 }, effects: [{ op: 'script', kind: 'b4e:blink' }] };
let b4eBusy = false;
/** Popular Batch 4e continuous effects: Blood Moon, Song of the Dryads, Witness Protection, Leyline of the Guildpact, Maha, Multiversal Passage, Deadeye Navigator. */
function b4eLayerFx(g: Game, c: Card, list: (CEFx & { ts: number })[]) {
  if (b4eBusy) return;
  b4eBusy = true;
  try {
    const all = g.players.flatMap(p => p.battlefield);
    if (!all.includes(c)) return;
    const base = CARDS[c.id];
    const sts = (x: Card) => ((x.eff ?? CARDS[x.id])?.statics ?? []);
    const has = (k: string) => all.some(s => sts(s).some(st => (st.k as string) === k));
    const isLand = () => applyCEs(base!, list).types.includes('Land');
    const isCrt = () => applyCEs(base!, list).types.includes('Creature');
    if (!base) return;
    if (!base.basic && has('areMountain') && isLand()) for (const s of all) if (sts(s).some(st => (st.k as string) === 'areMountain')) list.push({ ts: s.ts ?? 0, setLand: ['Mountain'], loseAll: true });
    for (const s of all) if (s.attachedTo === c.uid) for (const st of sts(s)) {
      if ((st.k as string) === 'songDryads') list.push({ ts: (s.ts ?? 0) + 1, setTypes: ['Land'], setLand: ['Forest'], setColors: [] });
      if ((st.k as string) === 'witnessProt') list.push({ ts: (s.ts ?? 0) + 1, loseAll: true, setTypes: ['Creature'], setCSub: ['Citizen'], setColors: ['G', 'W'], p: 1, t: 1, setName: 'Legitimate Businessperson' });
    }
    if (has('allColors')) for (const s of all) if (ctl(s) === ctl(c) && sts(s).some(st => (st.k as string) === 'allColors') && !isLand()) list.push({ ts: s.ts ?? 0, setColors: [...WUBRG] });
    if (has('baseTough1')) for (const s of all) if (ctl(s) !== ctl(c) && sts(s).some(st => (st.k as string) === 'baseTough1') && isCrt()) list.push({ ts: s.ts ?? 0, setTough: 1 });
    if (has('deadeyePair')) for (const s of all) if (sts(s).some(st => (st.k as string) === 'deadeyePair')) { const mate = pairedOk(g, s); if (mate && (c === s || c === mate)) list.push({ ts: s.ts ?? 0, grant: { abilities: [DEADEYE_ABIL] } }); }
    if (c.chosenType && LAND_BASIC.includes(c.chosenType) && (base.statics ?? []).some(st => (st.k as string) === 'chosenLandSelf')) list.push({ ts: c.ts ?? 0, setLand: [c.chosenType] });
  } finally { b4eBusy = false; }
}
function computeEff(g: Game, c: Card): CardDef | undefined {
  const list: (CEFx & { ts: number })[] = (g.ces ?? []).filter(x => x.uid === c.uid);
  { const b = CARDS[c.id]; if (b?.stationAt && ctr(c, 'charge') >= b.stationAt) list.push({ ts: c.ts ?? 0, addTypes: ['Creature'] }); }
  if (c.anim) list.push({ ts: c.anim.ts ?? 0, addTypes: ['Creature'], p: c.anim.p, t: c.anim.t, addKw: c.anim.kw });
  if (!c.token && !c.faceDown && g.players[ctl(c)]?.battlefield.some(s => (CARDS[s.id]?.statics ?? []).some(st => st.k === 'ashaya')) && (CARDS[c.id]?.types ?? []).includes('Creature')) list.push({ ts: 0, addTypes: ['Land'], addSub: ['Forest'] });
  { const moon = g.players.flatMap(q => q.battlefield).find(s => s.attachedTo === c.uid && (def(s).statics ?? []).some(st => st.k === 'moonLand')); if (moon) list.push({ ts: (moon.ts ?? 0) + 1, setTypes: ['Land'], setLand: [], setColors: [], loseAll: true, grant: { mana: [{ add: ['C'] }] } }); }
  for (const st of CARDS[c.id]?.statics ?? []) if (st.k === 'devotionNotCreature' && devotionTo(g, ctl(c), st.colors ?? []) < (st.n ?? 7)) list.push({ ts: (c.ts ?? 0) + 1, setTypes: (CARDS[c.id].types ?? []).filter(t => t !== 'Creature') });
  if (CARDS[c.id]?.colorMana && c.chosenColor) list.push({ ts: (c.ts ?? 0) + 1, grant: { mana: [{ add: [`${CARDS[c.id].colorMana}|${c.chosenColor}` as ManaSym] }] } });
  if (c.floodIsle && (c.counters?.flood ?? 0) > 0 && CARDS[c.id]?.types.includes('Land')) list.push({ ts: c.ts ?? 1, addSub: ['Island'] });
  if (c.impend && (c.counters?.time ?? 0) > 0) list.push({ ts: (c.ts ?? 0) + 1, setTypes: (CARDS[c.id]?.types ?? []).filter(t => t !== 'Creature') });
  if (c.faceDown) {
    const base = CARDS[c.id];
    return { id: base?.id ?? c.id, name: 'Face-down creature', types: ['Creature'], cost: { generic: 0 }, colors: [], power: 2, toughness: 2, text: 'Face down (2/2).', typeLine: 'Creature', abilities: base?.abilities?.filter(a => a.morphTurn), keywords: undefined, triggers: undefined, statics: undefined, mana: undefined, ward: base?.disguise ? 2 : undefined };
  }
  if (c.protoCast && CARDS[c.id]?.prototype) {
    const pr = CARDS[c.id]!.prototype!;
    const colors: Color[] = [];
    for (const k of COLORS) if ((pr.cost[k] ?? 0) > 0 && !colors.includes(k)) colors.push(k);
    for (const h of pr.cost.hyb ?? []) for (const k of h.split('|')) if ((COLORS as readonly string[]).includes(k) && !colors.includes(k as Color)) colors.push(k as Color);
    list.push({ ts: (c.ts ?? 0) + 1, setColors: colors, p: pr.power, t: pr.toughness });
  }
  if (c.loseSrc !== undefined) { const s = findCard(g, c.loseSrc); if (s) list.push({ ts: (s.ts ?? 0) + 1, loseAll: true }); }
  b4eLayerFx(g, c, list);
  const eff = list.length ? applyCEs(CARDS[c.id], list) : undefined;
  if (eff && c.protoCast && CARDS[c.id]?.prototype) return withBasicMana({ ...eff, cost: CARDS[c.id]!.prototype!.cost });
  return eff ? withBasicMana(eff) : undefined;
}
/** CR 406.3: who may look at a card that is exiled face down (face-down exile, or a foretold card, which its owner may look at). */
export function fdExileViewers(g: Game, c: Card): Set<number> | null {
  const loc = locate(g, c.uid);
  if (!loc || loc.zone !== 'exile') return null;
  if (!c.faceDown && c.foretold === undefined) return null;
  const s = new Set<number>(c.fdSeen ?? []);
  if (c.foretold !== undefined) s.add(c.owner);
  if (c.playBy !== undefined) s.add(c.playBy);
  return s;
}
/** True when `viewer` isn't allowed to see this exiled card's face. */
export function exileHiddenFrom(g: Game, c: Card, viewer: number): boolean {
  const v = fdExileViewers(g, c);
  return !!v && !v.has(viewer);
}
let fdTrack = new WeakMap<Game, Map<number, Set<number>>>();
/** Remember who saw each face-down exiled card; forget cards that left exile or were turned face up (CR 406.3 "until it leaves the exile zone"). */
function trackFdExile(g: Game) {
  const t = fdTrack.get(g) ?? new Map<number, Set<number>>(); fdTrack.set(g, t);
  const live = new Set<number>();
  for (const p of g.players) for (const c of p.exile) {
    const v = fdExileViewers(g, c); if (!v) { delete c.fdSeen; continue; }
    live.add(c.uid);
    const old = t.get(c.uid); if (old) for (const x of old) v.add(x);
    t.set(c.uid, v); c.fdSeen = [...v];
  }
  for (const k of [...t.keys()]) if (!live.has(k)) t.delete(k);
}
export function layer(g: Game) {
  G_.g0 = g;
  trackFdExile(g);
  G_.G = g;
  syncPrep(g);
  for (const p of g.players) if (!p.enduring && p.battlefield.some(c => def(c).storied) && p.battlefield.filter(c => isType(c, 'Artifact') || def(c).legendary || subtypes(def(c)).includes('Saga')).length >= 3) { p.enduring = true; log(g, `${p.name} has an enduring story.`); }
  for (const p of g.players) if (!p.speed && p.battlefield.some(c => CARDS[c.id]?.engines)) { p.speed = 1; log(g, `${p.name} starts their engines (speed 1).`); }
  const all = g.players.flatMap(p => p.battlefield);
  for (const c of all) { c.sp = 0; c.st = 0; c.skw = undefined; c.lkw = undefined; delete c.manaX; const e = computeEff(g, c); if (e) c.eff = e; else delete c.eff; if (c.asEnch) { const d0 = def(c); const types = Array.from(new Set([...d0.types.filter(ty => ty !== 'Creature'), 'Enchantment'])); c.eff = { ...d0, types, power: undefined, toughness: undefined }; } }
  for (const src of liveSources(g)) {
    const d = def(src);
    if (d.static) for (const c of g.players[src.owner].battlefield) if (isType(c, 'Creature') && !(d.static.others && c === src)) { c.sp! += d.static.p; c.st! += d.static.t; }
    for (const s of d.statics ?? []) {
      if (s.door !== undefined && !(src.unlocked ?? []).includes(s.door)) continue;
      if (s.k === 'basePT') {
        for (const c of all) if (staticApplies(g, s, src, c)) {
          const fx: CEFx & { ts: number } = { ts: src.ts ?? 0, p: s.p as number, t: s.t as number };
          if (s.colors?.length) fx.setColors = s.colors;
          if (s.kws?.length) fx.setCSub = s.kws;
          if (s.add?.includes('Creature') || s.add?.includes('Artifact') || s.add?.includes('Enchantment') || s.add?.includes('Land')) fx.addTypes = s.add.filter(x => x !== 'loseAll');
          if (s.loseAll) fx.loseAll = true;
          c.eff = applyCEs(CARDS[c.id] ?? def(c), [fx]);
        }
        continue;
      }
      if (s.k === 'grantMana') { for (const c of all) if (staticApplies(g, s, src, c)) c.eff = { ...def(c), mana: [...(def(c).mana ?? []), ...(s.mana ?? [])] }; continue; }
      if (s.k === 'grantAbil' && s.grant) { for (const c of all) if (staticApplies(g, s, src, c)) { const d0 = def(c); const gr = s.grant; c.eff = { ...d0, mana: gr.mana ? [...(d0.mana ?? []), ...gr.mana] : d0.mana, abilities: gr.abilities ? [...(d0.abilities ?? []), ...gr.abilities] : d0.abilities, triggers: gr.triggers ? [...(d0.triggers ?? []), ...gr.triggers] : d0.triggers, statics: gr.statics ? [...(d0.statics ?? []), ...gr.statics] : d0.statics }; } continue; }
      if (s.k === 'manaExtra') {
        if (s.who === 'attached') { const host = src.attachedTo !== undefined ? findCard(g, src.attachedTo) : undefined; if (host && def(host).mana?.[0]) { const add = ((s.add ?? []) as ManaSym[]).map(sy => sy === 'CHOSEN' ? ((src.chosenColor ?? 'C') as ManaSym) : sy); (host.manaX ??= []).push(...add); } }
        else { for (const c of g.players[ctl(src)].battlefield) if (matches(g, c, s.f, ctl(src)) && def(c).mana?.[0]) (c.manaX ??= []).push(...((s.add ?? []) as ManaSym[])); }
        continue;
      }
      if (s.k === 'addLandType') { const lands = s.add ?? s.kws ?? []; if (lands.length) for (const c of all) if (isType(c, 'Land') && staticApplies(g, s, src, c)) c.eff = withBasicMana(applyCEs(def(c), [{ ts: src.ts ?? 0, addSub: lands }])); continue; }
      if (s.k === 'wardN') { for (const c of all) if (staticApplies(g, s, src, c)) c.eff = { ...def(c), ward: (def(c).ward ?? 0) + (s.n ?? 0) }; continue; }
      if (s.k === 'wardLifeN') { for (const c of all) if (staticApplies(g, s, src, c)) c.eff = { ...def(c), wardLife: (def(c).wardLife ?? 0) + (s.n ?? 0) }; continue; }
      if (s.k === 'areIsland') { for (const c of all) if (isType(c, 'Land') && !CARDS[c.id]?.basic) c.eff = withBasicMana(applyCEs(CARDS[c.id], [{ ts: src.ts ?? 0, setLand: ['Island'], loseAll: true, grant: { mana: [{ add: ['U'] }] } }])); continue; }
      if (s.k === 'toxicLink') { if (s.cond && !condOk(g, ctl(src), s.cond, src)) continue; for (const c of creatures(g.players[ctl(src)])) if (toxicN(c)) (c.skw ??= []).push('lifelink'); continue; }
      if (s.k === 'protNotIdent') {
        const ident = new Set(g.players[ctl(src)].command.flatMap(cm => def(cm).colors));
        const kws = (['W','U','B','R','G'] as const).filter(k => !ident.has(k)).map(k => `protection from ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as const)[k]}`);
        for (const c of all) if (staticApplies(g, s, src, c)) (c.skw ??= []).push(...kws);
        continue;
      }
      if (s.k !== 'pt' && s.k !== 'kw' && s.k !== 'cantBlock' && s.k !== 'unblockable' && s.k !== 'mustAttack' && s.k !== 'cantAttack' && s.k !== 'cantActivate' && s.k !== 'doesntUntap') continue;
      for (const c of all) {
        if (s.who !== 'self' && s.who !== 'attached' && !isType(c, 'Creature') && !s.f?.types && !s.f?.anyType) continue;
        if (!staticApplies(g, s, src, c)) continue;
        if (s.k === 'pt') { c.sp! += amtStatic(g, s.p, src); c.st! += amtStatic(g, s.t, src); }
        else if (s.k === 'kw' && c.eff?.loseTs && (src.ts ?? 0) < c.eff.loseTs) continue; // older ability grants are wiped by a later 'loses all abilities'
        else (c.skw ??= []).push(...(s.k === 'kw' ? s.kws ?? [] : [`_${s.k.toLowerCase()}`]));
      }
    }
  }
  for (const src of liveSources(g)) for (const s of def(src).statics ?? []) if (s.k === 'loseKw' && s.kws?.length && (!s.cond || condOk(g, ctl(src), s.cond, src))) {
    for (const c of all) if (staticApplies(g, s, src, c)) { c.lkw = [...new Set([...(c.lkw ?? []), ...s.kws])]; c.skw = (c.skw ?? []).filter(k => !s.kws!.includes(k)); }
  }
  for (const src of liveSources(g)) for (const s of def(src).statics ?? []) if (s.k === 'cantGainKw' && s.kws?.length && (!s.cond || condOk(g, ctl(src), s.cond, src))) {
    for (const c of all) if (staticApplies(g, s, src, c)) { c.lkw = [...new Set([...(c.lkw ?? []), ...s.kws])]; c.skw = (c.skw ?? []).filter(k => !s.kws!.includes(k)); c.kw = (c.kw ?? []).filter(k => !s.kws!.includes(k)); c.pkw = (c.pkw ?? []).filter(k => !s.kws!.includes(k)); if (c.nx) c.nx.kw = c.nx.kw.filter(k => !s.kws!.includes(k)); }
  }
  for (const src of liveSources(g)) for (const s of def(src).statics ?? []) if (s.k === 'stingFS' && src.attachedTo !== undefined) {
    const h = findCard(g, src.attachedTo); if (!h) continue;
    const foes = [...(h.blocking !== undefined ? [h.blocking] : []), ...(h.alsoBlocking ?? []), ...(h.blockedBy ?? [])].map(u => findCard(g, u)).filter((x): x is Card => !!x);
    if (foes.some(x => isTypeOrSub(def(x), 'Goblin') || isTypeOrSub(def(x), 'Orc')) && !h.lkw?.includes('first strike')) h.skw = [...(h.skw ?? []), 'first strike'];
  }
  for (const c of all) if (c.loseKwT && c.loseKwT.t === g.turn) { c.lkw = [...new Set([...(c.lkw ?? []), ...c.loseKwT.kws])]; c.skw = (c.skw ?? []).filter(k => !c.loseKwT!.kws.includes(k)); }
  for (const src of liveSources(g)) for (const s of def(src).statics ?? []) if (s.k === 'addSub' && s.kws?.length && (!s.cond || condOk(g, ctl(src), s.cond, src))) {
    for (const c of all) if (staticApplies(g, s, src, c)) { const d0 = def(c); c.eff = { ...d0, sub: [...new Set([...(d0.sub ?? []), ...s.kws])] }; }
  }
  for (const src of liveSources(g)) for (const s of def(src).statics ?? []) if (s.k === 'darksteel') {
    for (const c of all) if (staticApplies(g, s, src, c)) {
      c.eff = { ...def(c), types: ['Artifact', 'Creature'], sub: ['Insect'], power: 0, toughness: 1, keywords: ['indestructible'], abilities: [], triggers: [], statics: [], mana: undefined, text: '' };
      c.skw = [...new Set([...(c.skw ?? []), 'indestructible'])];
    }
  }
  for (const p of g.players) {
    if (p.graveyard.some(c => def(c).gyHaste) && p.battlefield.some(c => isTypeOrSub(def(c), 'Mountain'))) for (const c of creatures(p)) (c.skw ??= []).push('haste');
    if (!p.lost && !p.blessing && p.battlefield.length >= 10 && p.battlefield.some(x => def(x).ascend)) { p.blessing = true; log(g, `${p.name} gets the city's blessing.`); }
  }
  runLayerEffects(g, 'a'); // Phase 2d registry: Wonder, Coat of Arms
  for (const c of all) { const m = def(c).mana?.[0]; if (m?.n !== undefined) c.manaN = Math.max(0, amtStatic(g, m.n, c)); }
  if (g.highTide === g.turn) for (const c of all) if (isType(c, 'Land') && subtypes(def(c)).includes('Island')) (c.manaX ??= []).push('U');
  for (const c of all) if (c.loseSrc !== undefined && !findCard(g, c.loseSrc)) delete c.loseSrc;
  // Exotic Orchard / Fellwar Stone ('any color a land an opponent controls could produce'), Plaza of Heroes ('any color among legendary permanents you control')
  for (const p of g.players) {
    const oc = new Set<string>(); for (const q of g.players) if (q.id !== p.id && !q.lost) for (const l of q.battlefield) if (isType(l, 'Land')) for (const m of def(l).mana ?? []) for (const sy of m.add) { const b = sy.split('@')[0]; if (b !== 'OPP' && b !== 'LEGEND') for (const k of symColors0(q, b)) if (k !== 'C') oc.add(k); }
    p.oppCols = COLORS.filter(k => oc.has(k));
    const mc = new Set<string>(); for (const l of p.battlefield) if (isType(l, 'Land')) for (const m of def(l).mana ?? []) for (const sy of m.add) { const b = sy.split('@')[0]; if (b === 'MINE' || b === 'OPP') continue; for (const k of symColors0(p, b)) mc.add(k); }
    p.mineCols = [...mc];
    const lc = new Set<string>(); for (const c of p.battlefield) if (def(c).legendary) for (const k of def(c).colors) lc.add(k); p.legCols = COLORS.filter(k => lc.has(k));
  }
  runLayerEffects(g, 'b'); // Phase 2d registry: Mirror Box, Frostcliff Siege, applyEocLayers, applyFdcLayers, Batch 4g hook
}
function totalCtrsOf(c: Card): number { return Object.values(c.counters ?? {}).reduce((s, n) => s + (n > 0 ? n : 0), 0); }
function applyEocLayers(g: Game) {
  const all = g.players.flatMap(p => p.battlefield);
  for (const src of all) {
    const n = def(src).name;
    if (n === 'Moraug, Fury of Akoum') {
      for (const c of all) if (ctl(c) === ctl(src) && isType(c, 'Creature')) c.sp = (c.sp ?? 0) + (c.atkTimes ?? 0);
    }
    if (n === 'Gavel of the Righteous' && src.attachedTo !== undefined) {
      const t = findCard(g, src.attachedTo); const k = totalCtrsOf(src);
      if (t) { t.sp = (t.sp ?? 0) + k; t.st = (t.st ?? 0) + k; if (k >= 4) t.skw = [...new Set([...(t.skw ?? []), 'double strike'])]; }
    }
    if (n === "Multani, Yavimaya's Avatar") {
      const pid = ctl(src);
      const k = g.players[pid].battlefield.filter(c => isType(c, 'Land')).length + g.players[pid].graveyard.filter(c => isType(c, 'Land')).length;
      src.sp = (src.sp ?? 0) + k; src.st = (src.st ?? 0) + k;
    }
  }
}

function applyFdcLayers(g: Game) {
  const all = g.players.flatMap(p => p.battlefield);
  for (const src of all) {
    const n = def(src).name;
    if (n === 'Duplicant') {
      const ex = g.players.flatMap(p => p.exile).filter(c => c.exBy === src.uid && isType(c, 'Creature'));
      const last = ex[ex.length - 1];
      if (last) {
        const d = def(last);
        src.sp = (src.sp ?? 0) + ((d.power ?? 0) - (def(src).power ?? 0));
        src.st = (src.st ?? 0) + ((d.toughness ?? 0) - (def(src).toughness ?? 0));
        src.addSub = [...new Set([...(d.sub ?? [])])];
      }
    }
  }
}
function amtStatic(g: Game, a: Amt | undefined, src: Card): number { if (a === undefined) return 0; return amt(g, { item: { id: 0, kind: 'ability', controller: ctl(src), sourceId: src.id, sourceUid: src.uid, effects: [], label: '' }, i: 0, ans: {}, chosen: [], created: [] }, a); }
function ptFromCounters(c: Card): { p: number; t: number } {
  let p = 0, t = 0;
  for (const [k, n] of Object.entries(c.counters ?? {})) {
    const m = /^([+-]\d+)\/([+-]\d+)$/.exec(k);
    if (m && n) { p += Number(m[1]) * n; t += Number(m[2]) * n; }
  }
  return { p, t };
}
export const power = (g: Game, c: Card) => (c.snwPt ? new Set(g.players[ctl(c)].battlefield.filter(x => isType(x, 'Land')).map(x => def(x).name)).size : (def(c).power ?? 0)) + (c.nx?.p ?? 0) + c.pp + (c.sp ?? 0) + ptFromCounters(c).p;
export const toughness = (g: Game, c: Card) => (c.snwPt ? new Set(g.players[ctl(c)].battlefield.filter(x => isType(x, 'Land')).map(x => def(x).name)).size : (def(c).toughness ?? 0)) + (c.nx?.t ?? 0) + c.pt + (c.st ?? 0) + ptFromCounters(c).t;
export {
  LAND_BASIC, LAND_COLOR, amtStatic, devotionTo, findAny, staticApplies,
};

// ---- Phase 2d: continuous effects registered in the single layer registry (moved verbatim from layer()) ----
registerLayerEffect({ name: 'Wonder (graveyard)', layer: 6, phase: 'a', apply: (g) => {
  const all = g.players.flatMap(p => p.battlefield); void all;
  // Wonder: in your graveyard while you control an Island, creatures you control have flying.
  // Phase 2d: Wonder's script marks it with a graveyard noop trigger, not a 'gyWonder' static, so match it by name too.
  for (const p of g.players) if (p.graveyard.some(c => def(c).name === 'Wonder' || (CARDS[c.id]?.statics ?? []).some(st => st.k === 'gyWonder')) && p.battlefield.some(c => isType(c, 'Land') && subtypes(def(c)).includes('Island'))) for (const c of creatures(p)) (c.skw ??= []).push('flying');
} });
registerLayerEffect({ name: 'Coat of Arms', layer: '7c', phase: 'a', apply: (g) => {
  const all = g.players.flatMap(p => p.battlefield);
  // Coat of Arms: each creature gets +1/+1 for each other creature that shares a creature type with it.
  { const coats = all.filter(s => (def(s).statics ?? []).some(st => st.k === 'coatOfArms')).length; if (coats) { const crs = all.filter(c => isType(c, 'Creature')); for (const c of crs) { const k = crs.filter(o => o !== c && sharesCreatureType(def(c), def(o))).length; c.sp = (c.sp ?? 0) + k * coats; c.st = (c.st ?? 0) + k * coats; } } }
} });
registerLayerEffect({ name: 'Mirror Box', layer: '7c', phase: 'b', apply: (g) => {
  const all = g.players.flatMap(p => p.battlefield); void all;
  // Mirror Box: each nontoken creature you control gets +1/+1 for each other creature you control with the same name.
  for (const src of liveSources(g)) if ((def(src).statics ?? []).some(st => (st.k as string) === 'mirrorNames')) {
    const mine = g.players[ctl(src)].battlefield;
    for (const c of mine) if (!c.token && isType(c, 'Creature')) { const k = mine.filter(o => o !== c && isType(o, 'Creature') && def(o).name === def(c).name).length; c.sp = (c.sp ?? 0) + k; c.st = (c.st ?? 0) + k; }
  }
} });
registerLayerEffect({ name: 'Frostcliff Siege (Temur)', layer: '7c', phase: 'b', apply: (g) => {
  const all = g.players.flatMap(p => p.battlefield);
  // Frostcliff Siege, Temur: creatures you control get +1/+0 and have trample and haste.
  for (const src of all) if (def(src).name === 'Frostcliff Siege' && src.siegeMode === 'temur') for (const c of g.players[ctl(src)].battlefield) if (isType(c, 'Creature')) { c.sp = (c.sp ?? 0) + 1; c.skw = [...(c.skw ?? []), 'trample', 'haste']; }
} });
registerLayerEffect({ name: 'Moraug / Gavel of the Righteous / Multani', layer: '7c', phase: 'b', apply: applyEocLayers });
registerLayerEffect({ name: 'Duplicant', layer: '7b', phase: 'b', apply: applyFdcLayers });
registerLayerEffect({ name: 'Batch 4g layer hook', layer: '7c', phase: 'b', apply: (g) => hooksReady().onLayer(g) });
