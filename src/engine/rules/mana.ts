import { CARDS, COLORS, G_, amtStatic, castZone, condOk, creatures, ctl, dealDamage, def, emblemsOf, emit, escapeOf, evokeCost, findCard, frontDef, hasKw, hasPStatic, isCommander, isType, isTypeOrSub, locate, log, loseLife, matches, nm, oppCreatureActBlocked, sacrifice, spellReplicate, spellSlots, subtypes, withFused } from '../engine';
import type { Card, CardDef, Color, Cost, Game, ManaAbility, ManaSym, Player, Target } from '../engine';
import { poolAdd, provArr, provIs, provOf } from './mana-prov';
import type { ManaProv } from './mana-prov';

// ---------------- mana ----------------
export const symColors = (p: Player, s0: string): string[] => { const s = s0.split('@')[0]; return symColors0(p, s); };
const symColors0 = (p: Player, s: string): string[] => s.includes('|') ? s.split('|') : s === 'ANY' ? COLORS : s === 'IDENTITY' ? (p.identity.length ? p.identity : ['C']) : s === 'OPP' ? p.oppCols ?? [] : s === 'MINE' ? p.mineCols ?? [] : s === 'LEGEND' ? p.legCols ?? [] : [s];
const canTapNow = (c: Card) => !c.tapped && (!isType(c, 'Creature') || !c.sick || hasKw(c, 'haste') || (G_.G !== null && isType(c, 'Creature') && g_hasAbilityHaste(c)));
const g_hasAbilityHaste = (c: Card) => !!G_.G && G_.G.players[ctl(c)].battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'creatureAbilityHaste'));
// A mana ability with an activation cost is activated by hand (abilitiesOf lists it), so its cost is actually paid.
const autoMana = (m: ManaAbility | undefined) => !!m && m.tap !== false && !m.cost;
export const manaSources = (p: Player) => p.battlefield.filter(c => autoMana(def(c).mana?.[0]) && canTapNow(c));
/** indexes of a card's automatic mana abilities */
const manaIdx = (c: Card) => (def(c).mana ?? []).map((m, i) => autoMana(m) ? i : -1).filter(i => i >= 0);
function legendCpCols(g: Game, pid: number): string[] { const lc = new Set<string>(); for (const x of g.players[pid].battlefield) { const d = def(x); if (d.legendary && (d.types.includes('Creature') || d.types.includes('Planeswalker'))) for (const k of d.colors) lc.add(k); } return COLORS.filter(k => lc.has(k)); }
function imprintCols(g: Game, c: Card): string[] { const cols = new Set(g.players.flatMap(p => p.exile).filter(x => x.exBy === c.uid).flatMap(x => def(x).colors)); return COLORS.filter(k => cols.has(k)); }
function eachColorCols(g: Game, pid: number): string[] { const have = new Set(g.players[pid].battlefield.flatMap(x => def(x).colors)); return COLORS.filter(k => have.has(k)); }
function expandManaSym(g: Game | null, c: Card, s: ManaSym): string[] {
  if (s === 'CHOSEN') return [c.chosenColor ?? 'C'];
  if (s === 'TRON' && g) { const subs = g.players[ctl(c)].battlefield.filter(x => isType(x, 'Land')).map(x => subtypes(def(x))); const has = (t: string) => subs.some(ss => ss.includes(t)); const mine = subtypes(def(c)); const others = ['Mine', 'Power-Plant', 'Tower'].filter(t => !mine.includes(t)); const full = others.every(has); const n = !full ? 1 : mine.includes('Tower') ? 3 : 2; return Array(n).fill('C'); }
  if (!g) return s === 'EACH_COLOR' || s === 'IMPRINT' || s === 'LEGEND_CP' ? [] : [s];
  if (s === 'EACH_COLOR') return eachColorCols(g, ctl(c));
  if (s === 'IMPRINT') { const cols = imprintCols(g, c); return cols.length ? [cols.join('|')] : []; }
  if (s === 'LEGEND_CP') { const cols = legendCpCols(g, ctl(c)); return cols.length ? [cols.join('|')] : []; }
  return [s];
}
/** Nyxbloom Ancient / Mana Reflection: "if you tap a permanent for mana, it produces N times as much of that mana instead" (replacement effects, so they multiply each other). */
const manaMult = (c: Card) => { if (!G_.G) return 1; let m = 1; for (const s of G_.G.players[ctl(c)].battlefield) for (const st of def(s).statics ?? []) if (st.k === 'manaTimes') m *= st.n ?? 2; return m; };
const unitsOf = (c: Card, i = 0) => { const m = def(c).mana![i]; if (m.luckAny && (c.counters?.luck ?? 0) > 0) return ['ANY']; const n = m.n !== undefined ? (c.manaN ?? 0) : 1; const raw = [...Array.from({ length: n }, () => m.add).flat(), ...(c.manaX ?? [])]; const u = raw.flatMap(s => expandManaSym(G_.G, c, s)); if (m.tap === false) return u; const k = manaMult(c); return k === 1 ? u : Array.from({ length: k }, () => u).flat(); };
/** Mana symbols of `col` in a card's printed mana cost. Hybrid and Phyrexian symbols that include the color each count as one. */
export function colorPips(d: CardDef, col: Color): number { return (d.cost[col] ?? 0) + (d.cost.phy?.filter(x => x === col).length ?? 0) + (d.cost.hyb?.filter(h => h.split('|').includes(col)).length ?? 0); }
export const manaAvailable = (p: Player) => p.pool.length + manaSources(p).filter(c => !def(c).mana![0].sac).reduce((s, c) => s + unitsOf(c).length, 0);
export function costOf(g: Game, c: Card, o: { kicked?: boolean; flashback?: boolean; x?: number; warp?: boolean; sneak?: boolean; evoke?: boolean; mayhem?: boolean; webSling?: boolean; free?: boolean; omni?: boolean; surge?: boolean; morph?: boolean; impending?: boolean; door?: number; replicate?: number; squad?: number; bestow?: boolean; modes?: number[]; dash?: boolean; offspring?: boolean; buyback?: boolean; madness?: boolean; miracle?: boolean; entwine?: boolean; spectacle?: boolean; blitz?: boolean; freerunning?: boolean; emerge?: boolean; emergeMv?: number; plot?: boolean; awaken?: boolean; prototype?: boolean; fuse?: boolean; targets?: (Target | undefined)[] } = {}): Cost {
  if (o.fuse && frontDef(c)?.fuse) return withFused(c, () => costOf(g, c, { ...o, fuse: false }));
  const k0 = costOf0(g, c, o); if (!c.anyMana || !g.players.some(q => q.exile.includes(c))) return k0;
  const cs = ['W', 'U', 'B', 'R', 'G', 'C'] as const; const k = { ...k0 }; for (const s of cs) { k.generic += k[s] ?? 0; delete k[s]; } k.generic += k.hyb?.length ?? 0; delete k.hyb; return k;
}
function costOf0(g: Game, c: Card, o: { kicked?: boolean; flashback?: boolean; x?: number; warp?: boolean; sneak?: boolean; evoke?: boolean; mayhem?: boolean; webSling?: boolean; free?: boolean; omni?: boolean; surge?: boolean; morph?: boolean; impending?: boolean; door?: number; replicate?: number; squad?: number; bestow?: boolean; modes?: number[]; dash?: boolean; offspring?: boolean; buyback?: boolean; madness?: boolean; miracle?: boolean; entwine?: boolean; spectacle?: boolean; blitz?: boolean; freerunning?: boolean; emerge?: boolean; emergeMv?: number; plot?: boolean; awaken?: boolean; prototype?: boolean; fuse?: boolean; targets?: (Target | undefined)[] } = {}): Cost {
  const d = def(c); const p = g.players[c.owner];
  if (o.free && d.freeCmdr) return o.kicked && d.kicker ? { ...d.kicker } : { generic: 0 };
  if ((g.castNow?.uid === c.uid && g.castNow.free) || (c.mayFree === g.turn && p.exile.includes(c)) || (c.playFree && g.players.some(q => q.exile.includes(c)))) return o.kicked && d.kicker ? { ...d.kicker } : { generic: 0 }; // without paying its mana cost
  const doorCost = o.door !== undefined ? d.room?.doors[o.door]?.cost : undefined;
  const p4bAir = !!c.p4bAirbend && !c.playFree && g.players.some(q => q.exile.includes(c)); // Phase 4b: airbend — {2} rather than its mana cost
  const plottedFree = c.plotted !== undefined && c.plotted < g.turn && p.exile.includes(c);
  const base: Cost = { ...(p4bAir ? { generic: 2 } : o.omni || plottedFree ? { generic: 0 } : o.awaken && d.awaken ? { ...d.awaken.cost } : o.prototype && d.prototype ? { ...d.prototype.cost } : o.morph ? { generic: 3 } : o.impending && d.impending ? { ...d.impending.cost } : o.madness && d.madness ? d.madness : o.miracle && d.miracle ? d.miracle : o.spectacle && d.spectacle ? d.spectacle : o.blitz && d.blitz ? d.blitz : o.freerunning && d.freerunning ? d.freerunning : o.emerge && d.emerge ? { ...d.emerge } : o.dash && d.dash ? d.dash : o.surge && d.surge ? d.surge : o.sneak && d.sneak ? d.sneak : o.warp && d.warp ? d.warp : o.evoke && evokeCost(g, ctl(c), c) ? evokeCost(g, ctl(c), c)! : o.webSling && d.webSling ? d.webSling : o.mayhem && d.mayhem ? d.mayhem : o.flashback && (d.flashback || d.harmonize) ? (d.flashback ?? d.harmonize)! : o.flashback && c.fbT === g.turn ? { ...d.cost } : escapeOf(g, c) && p.graveyard.includes(c) ? { ...escapeOf(g, c)!.cost } : d.bestow && (o as { bestow?: boolean }).bestow ? { ...d.bestow } : c.foretold !== undefined && d.foretell && p.exile.includes(c) ? d.foretell : doorCost ? { ...doorCost } : d.cost) };
  if (isCommander(g, c) && p.command.includes(c)) base.generic += 2 * (p.casts[c.id] ?? 0); // commander tax
  if (d.multikicker && !o.flashback) base.x = (base.x ?? 0) + d.multikicker;
  if (o.kicked && d.kicker) for (const k of ['generic', ...COLORS, 'C'] as const) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + ((d.kicker as unknown as Record<string, number>)[k] ?? 0);
  if (o.offspring && d.offspring) for (const k of ['generic', ...COLORS, 'C'] as const) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + ((d.offspring as unknown as Record<string, number>)[k] ?? 0);
  if (o.buyback && d.buyback) for (const k of ['generic', ...COLORS, 'C'] as const) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + ((d.buyback as unknown as Record<string, number>)[k] ?? 0);
  if (o.entwine && d.entwine) for (const k of ['generic', ...COLORS, 'C'] as const) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + ((d.entwine as unknown as Record<string, number>)[k] ?? 0);
  if (o.emerge && d.emerge && (o.emergeMv ?? 0) > 0) {
    let red = o.emergeMv!;
    const rec = base as unknown as Record<string, number>;
    const cut = Math.min(red, rec.generic ?? 0); rec.generic = (rec.generic ?? 0) - cut; red -= cut;
    for (const k of [...COLORS, 'C'] as const) { if (red <= 0) break; const have = rec[k] ?? 0; const n = Math.min(red, have); rec[k] = have - n; red -= n; }
  }
  const repC = spellReplicate(g, g.priority ?? g.active, d) ?? d.replicate; if ((o.replicate ?? 0) > 0 && repC) for (let i = 0; i < o.replicate!; i++) for (const k of ['generic', ...COLORS, 'C'] as const) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + ((repC as unknown as Record<string, number>)[k] ?? 0);
  if ((o.squad ?? 0) > 0 && d.squad) for (let i = 0; i < o.squad!; i++) for (const k of ['generic', ...COLORS, 'C'] as const) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + ((d.squad as unknown as Record<string, number>)[k] ?? 0);
  const escC = d.spell?.modes?.escalateCost ?? d.escalateCost;
  if (escC && (o.modes?.length ?? 0) > 1) {
    const n = o.modes!.length - 1;
    for (const k of ['generic', ...COLORS, 'C'] as const) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + ((escC as unknown as Record<string, number>)[k] ?? 0) * n;
  }
  if (d.tierCosts) {
    // Spree / tiered: each chosen mode adds its cost. With no modes chosen yet (affordability checks), a spree spell needs at least its cheapest mode.
    const picks = o.modes?.length ? (d.spree ? o.modes : o.modes.length === 1 ? o.modes : []) : d.spree ? [d.tierCosts.map((tc, i) => ({ i, n: tc.generic + COLORS.reduce((s2, k) => s2 + (tc[k] ?? 0), 0) })).sort((x, y) => x.n - y.n)[0]?.i ?? 0] : [];
    for (const mi of picks) { const tc = d.tierCosts[mi]; if (!tc) continue; base.generic += tc.generic; for (const k of [...COLORS, 'C'] as const) if (tc[k]) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + tc[k]!; }
  }
  if (o.omni) delete base.x; else if (base.x) base.generic += (o.x ?? 0) * base.x;
  if (o.flashback && d.flashback && d.flashbackLife) base.life = d.flashbackLife;
  if (d.costLessIf && condOk(g, c.owner, d.costLessIf.cond, c)) base.generic = Math.max(0, base.generic - d.costLessIf.n);
  if (d.costLessTgtTapped) {
    const ts = o.targets ?? [];
    const known = ts.some(tg => { const x = tg?.card !== undefined ? findCard(g, tg.card) : undefined; return !!x && isType(x, 'Creature') && !!x.tapped; });
    if (known) base.generic = Math.max(0, base.generic - d.costLessTgtTapped);
  }
  if (d.striveCost) { const n = Math.max(0, (o.targets ?? []).filter(t => t !== undefined && t !== null).length - 1); const sc = d.striveCost; for (const k of ['generic', ...COLORS, 'C'] as const) if (sc[k]) (base as unknown as Record<string, number>)[k] = ((base as unknown as Record<string, number>)[k] ?? 0) + sc[k]! * n; }
  if (d.selfCostLess) base.generic = Math.max(0, base.generic - d.selfCostLess.n * amtStatic(g, d.selfCostLess.per, c));
  for (const src of [...p.command, ...p.battlefield]) { const em = CARDS[src.id]?.eminence; if (em && src.uid !== c.uid && matches(g, c, em.f, p.id, src.uid)) base.generic = Math.max(0, base.generic - em.n); }
  // cost reduction / increase statics
  for (const q of g.players) for (const s of [...q.battlefield, ...emblemsOf(q)]) for (const st of def(s).statics ?? []) {
    if (st.k !== 'costLess' && st.k !== 'costMore') continue;
    if (st.cond && !condOk(g, q.id, st.cond, s)) continue;
    const red = st.p !== undefined ? amtStatic(g, st.p, s) : (st.n ?? 0); if (!red) continue;
    if (st.k === 'costLess' && q.id !== c.owner) continue;
    if (st.spellF && !matches(g, c, st.spellF, q.id)) continue;
    if (st.fromNotHand && locate(g, c.uid)?.zone === 'hand') continue;
    if (st.firstX) { if (!d.cost.x) continue; if (p.spells?.turn === g.turn && (p.spells.x ?? 0) > 0) continue; }
    if (st.tgtCreature) {
      const slots = spellSlots(d);
      const can = d.aura ? (!d.aura.f?.types || d.aura.f.types.includes('Creature') || (d.aura.f.anyType?.includes('Creature'))) : slots.some(s => s.who === 'perm' || s.who === 'any' || !!s.f?.types?.includes('Creature') || !!s.f?.anyType?.includes('Creature'));
      if (!can) continue;
    }
    if (st.k === 'costLess') base.generic = Math.max(0, base.generic - red);
    else if ((st.allSpells || q.id !== c.owner) && (!st.notOwnTurn || g.active !== c.owner) && (!st.oppGyExile || ['graveyard', 'flashback', 'exile'].includes(castZone(g, c.owner, c) ?? c.castFrom ?? 'hand'))) base.generic += red;
  }
  for (const q of g.players) if (q.id === c.owner) for (const src of [...q.battlefield, ...emblemsOf(q)]) for (const st of def(src).statics ?? []) {
    if (st.k === 'secondSpellLess' && (p.spells?.turn === g.turn ? p.spells.n : 0) === 1) base.generic = Math.max(0, base.generic - (st.n ?? 2));
  }

  for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'wubrgChosenLess' && src.chosenType && isTypeOrSub(d, src.chosenType)) {
    for (const k of COLORS) if (base[k]) base[k] = Math.max(0, (base[k] ?? 0) - 1);
    // hybrid / Phyrexian colored symbols are colored mana too; reduce one symbol of each color across them if a pure pip wasn't present
    for (const k of COLORS) {
      if (d.cost[k]) continue;
      const hi = (base.hyb ?? []).findIndex(h => h.includes(k)); if (hi >= 0) { base.hyb = base.hyb!.filter((_, j) => j !== hi); continue; }
      const pi = (base.phy ?? []).findIndex(h => h === k); if (pi >= 0) base.phy = base.phy!.filter((_, j) => j !== pi);
    }
  }
  // Eluge: the first instant or sorcery this turn costs {U} less per flood land; excess colored reduction becomes generic (CR 118.7c).
  const firstIS = (d.types.includes('Instant') || d.types.includes('Sorcery')) && !(p.spells?.turn === g.turn && p.spells.ins);
  if (firstIS) for (const s of p.battlefield) for (const st of def(s).statics ?? []) if (st.k === 'pipLess' && st.color && ctl(s) === c.owner) {
    const n = amtStatic(g, st.p, s); const have = (base[st.color] ?? 0); const cut = Math.min(have, n);
    if (cut) base[st.color] = have - cut; base.generic = Math.max(0, base.generic - (n - cut));
  }
  return base;
}
export interface Payment { /** which mana ability of each src */ abs?: number[]; /** restriction tags of mana used */ tags?: string[]; /** unique colors of mana actually spent (converge) */ cols?: string[]; srcs: Card[]; pool: number[]; life: number; left: string[]; conv: Card[]; delve?: Card[]; imp?: Card[]; energy?: number; /** Phase 2c: provenance of each mana unit actually spent (not convoke/delve/improvise/life) */ spentProv?: (ManaProv | undefined)[]; /** Phase 2c: provenance of each leftover unit returned to the pool */ leftProv?: (ManaProv | undefined)[] }
/** Mana abilities don't use the stack: choose floating mana and sources (lands, rocks, dorks) that pay the cost. */
export function planPayment(p: Player, cost: Cost, o: PayOpts = {}): Payment | null {
  // Phase 3a (K'rrik): "For each {B} in a cost, you may pay 2 life rather than pay that mana."
  const lp = G_.G ? p.battlefield.find(s => ctl(s) === p.id && !!def(s).p3aLifePip) : undefined;
  const lpCol = lp ? def(lp).p3aLifePip : undefined;
  const pips = lpCol ? ((cost as unknown as Record<string, number>)[lpCol] ?? 0) : 0;
  if (lpCol && pips > 0 && !p.teferi && !o.p3aNoLifePip) {
    const attempt = (k: number) => {
      if (k > 0 && p.life < 2 * k + (cost.life ?? 0)) return null; // paying life equal to your life total is legal
      const c2 = { ...cost, life: (cost.life ?? 0) + 2 * k } as Cost; (c2 as unknown as Record<string, number>)[lpCol] = pips - k;
      return planPayment(p, c2, { ...o, p3aNoLifePip: true });
    };
    if (o.p3aLifePips !== undefined) return attempt(Math.max(0, Math.min(pips, o.p3aLifePips)));
    const base = planPayment(p, cost, { ...o, p3aNoLifePip: true });
    if (base) return base;
    for (let k = 1; k <= pips; k++) { const r = attempt(k); if (r) return r; }
    return null;
  }
  if ((cost.E ?? 0) > (p.energy ?? 0)) return null;
  type Src = { c?: Card; i?: number; pi?: number; units: string[][]; rank: number; /** Phase 2c */ pv?: ManaProv };
  type PUnit = string[] & { tag?: string; pv?: ManaProv; mana?: boolean };
  const ppv = provArr(p);
  // Phase 2c: "Spend only mana produced by …" restricts which mana may pay for the spell.
  const only2c = o.spend?.spell?.p2cSpendOnly;
  const ok2c = (pv: ManaProv | undefined) => !only2c || provIs(pv, only2c);
  // Copy first: symColors can return the shared COLORS / identity arrays, and tagging or provenance must never stick to those.
  const tagU = (u: string[], tg?: string) => { const c = u.slice(); if (tg) (c as Tagged).tag = tg; return c; };
  const srcs: Src[] = [
    ...p.pool.map((s, pi) => ({ pi, pv: ppv[pi], units: [tagU(symColors(p, s), s.split('@')[1])], rank: 0 })).filter(x => { const tg = (x.units[0] as Tagged).tag; return !tg || restrOk(tg, o.spend); }).map(x => o.spend?.onlyColor ? { ...x, units: x.units.map(u => u.includes(o.spend!.onlyColor!) ? [o.spend!.onlyColor!] : []) } : x).filter(x => x.units.some(u => u.length)),
    ...manaSources(p).filter(c => c.uid !== o.exclude && !hasKw(c, '_cantactivate') && !oppCreatureActBlocked(G_.G ?? ({ players: [] } as unknown as Game), p.id, c) && !(G_.G && G_.G.active !== p.id && hasPStatic(G_.G, [G_.G.active], 'oppsCantAct') && (isType(c, 'Artifact') || isType(c, 'Creature') || isType(c, 'Enchantment')))).flatMap(c => manaIdx(c).filter(i => !manaTag(c, i) || restrOk(manaTag(c, i)!, o.spend)).map(i => ({ c, i, pv: provOf(c), units: unitsOf(c, i).map(s => tagU(symColors(p, s), manaTag(c, i))).filter(u => u.length).map(u => o.spend?.onlyColor ? (u.includes(o.spend.onlyColor) ? [o.spend.onlyColor] : []) : u).filter(u => u.length), rank: def(c).mana![i].sac ? 3 : isType(c, 'Creature') ? 2 : 1 })).filter(x => x.units.length)),
  ].filter(x => ok2c(x.pv));
  if (o.convoke) for (const c of creatures(p)) if (!c.tapped && c.uid !== o.exclude && !srcs.some(s => s.c === c)) srcs.push({ c, units: [[...def(c).colors, 'C']], rank: 4 });
  if (o.improvise) for (const c of p.battlefield) if (isType(c, 'Artifact') && !c.tapped && c.uid !== o.exclude && !srcs.some(s => s.c === c)) srcs.push({ c, units: [['C']], rank: 7 });
  if (o.delve || o.spend?.spell?.delve) for (const c of p.graveyard) if (c.uid !== o.exclude && !srcs.some(s => s.c === c)) srcs.push({ c, units: [['C']], rank: 5 });
  if (!p.teferi && ((o.channel || p.channel !== undefined) && G_.G && p.channel === G_.G.turn)) for (let i = 0; i < Math.max(0, p.life - 1); i++) srcs.push({ units: [['C']], rank: 6 });
  if (o.wb) { let k = 0; for (const c of p.battlefield) if (k < o.wb && !c.tapped && c.uid !== o.exclude && (isType(c, 'Creature') || isType(c, 'Artifact')) && !srcs.some(s => s.c === c)) { srcs.push({ c, units: [['WB']], rank: 4 }); k++; } }
  const preferOf = (s: Src) => s.pi !== undefined ? -1 : (s.c && o.prefer?.includes(s.c.uid) ? 0 : 1);
  const flex = (s: Src) => new Set(s.units.flat()).size;
  const chosen = new Set<Src>(); const pool: string[][] = []; let life = 0;
  const spentProv: (ManaProv | undefined)[] = [];
  const spentCols = new Set<string>();
  const record = (u: string[], want?: string[]) => {
    const cols = u.filter(x => (COLORS as readonly string[]).includes(x));
    if (!cols.length) return;
    const pick = (want && want.length ? cols.find(c => want.includes(c)) : undefined) ?? cols.find(c => !spentCols.has(c)) ?? cols[0];
    if (pick) spentCols.add(pick);
  };
  const take = (ok: (u: string[]) => boolean, generic: boolean, remaining: number, want?: string[]) => {
    const i = pool.findIndex(ok); if (i >= 0) { record(pool[i], want); if ((pool[i] as PUnit).mana) spentProv.push((pool[i] as PUnit).pv); pool.splice(i, 1); return true; }
    const cand = srcs.filter(s => !chosen.has(s) && !(s.c && [...chosen].some(x => x.c === s.c)) && s.units.some(ok))
      .sort((a, b) => preferOf(a) - preferOf(b) || a.rank - b.rank || flex(a) - flex(b) || (generic ? (remaining >= 2 ? b.units.length - a.units.length : a.units.length - b.units.length) : 0))[0];
    if (!cand) return false;
    chosen.add(cand); const u = [...cand.units]; const j = u.findIndex(ok); record(u[j], want);
    // Phase 2c: real mana comes from pool units and mana sources (rank < 4); convoke, delve, improvise and channel pay without mana.
    const isMana = cand.pi !== undefined || (!!cand.c && cand.rank < 4);
    if (isMana) spentProv.push(cand.pv);
    u.splice(j, 1); for (const x of u) { (x as PUnit).pv = cand.pv; (x as PUnit).mana = isMana; } pool.push(...u); return true;
  };
  const avail = (k: string) => srcs.some(s => s.units.some(u => u.includes(k)));
  const anyCol = (o.spend?.b4eAny && !!o.spend.act && !!(def(o.spend.act) as CardDef & { copyOppActs?: boolean }).copyOppActs) || p.battlefield.some(c => { const a = def(c).anyColorSpend; return a === true || (a === 'creatureAbil' && !!o.spend?.act && isType(o.spend.act, 'Creature') && ctl(o.spend.act) === p.id); });
  const pays = (u: string[], r: string[]) => anyCol && !(r.length === 1 && r[0] === 'C') ? u.length > 0 : u.some(x => r.includes(x));
  let generic = cost.generic;
  const req: string[][] = [];
  for (const k of [...COLORS, 'C'] as const) for (let i = 0; i < ((cost as unknown as Record<string, number>)[k] || 0); i++) req.push([k]);
  const availC = (k: string) => avail(k) || (anyCol && srcs.some(s => s.units.some(u => u.length > 0)));
  for (const h of cost.hyb ?? []) { const [a, b] = h.split('|'); if (a === '2') { if (availC(b)) req.push([b]); else generic += 2; } else req.push([a, b]); }
  for (const k of cost.phy ?? []) { if (availC(k)) req.push([k]); else if (p.teferi) return null; else life += 2; }
  req.sort((a, b) => a.length - b.length);
  for (const r of req) if (!take(u => pays(u, r), false, 0, r)) return null;
  for (let i = 0; i < generic; i++) if (!take(u => (u as Tagged).tag?.split(':')[0] !== 'nongeneric', true, generic - i)) return null;
  if ((life || cost.life) && p.teferi) return null;
  if (life && p.life <= life) return null;
  if (cost.life) { if (p.life < life + cost.life) return null; life += cost.life; }
  const energy = cost.E ?? 0;
  const all = [...chosen];
  const used = all.filter(s => s.c && s.rank < 4);
  const chN = all.filter(s => s.rank === 6).length; if (chN) life += chN;
  return { abs: used.map(s => s.i ?? 0), tags: all.flatMap(s => s.units.map(u => (u as Tagged).tag).filter((t): t is string => !!t)), cols: [...spentCols], srcs: used.map(s => s.c!), pool: all.filter(s => s.pi !== undefined).map(s => s.pi!), life, left: pool.map(u => (u.length >= 5 ? 'ANY' : u.join('|')) + ((u as Tagged).tag ? '@' + (u as Tagged).tag : '')), conv: all.filter(s => s.rank === 4).map(s => s.c!), delve: all.filter(s => s.rank === 5).map(s => s.c!), imp: all.filter(s => s.rank === 7).map(s => s.c!), energy, spentProv, leftProv: pool.map(u => (u as PUnit).mana ? (u as PUnit).pv : undefined) };
}
type Tagged = string[] & { tag?: string };
/** What mana is being spent on (for "spend this mana only to …" restrictions). */
export interface Spend { b4eAny?: boolean; spell?: CardDef; act?: Card; commander?: boolean; /** Throne of Eldraine draw ability: spend only mana of this color */ onlyColor?: string }
export interface PayOpts { /** Phase 3a: colored pips paid with life (K'rrik) */ p3aLifePips?: number; p3aNoLifePip?: boolean; exclude?: number; convoke?: boolean; improvise?: boolean; wb?: number; spend?: Spend; delve?: boolean; channel?: boolean; /** Prefer these sources when several can pay (lands, convoke, delve, improvise). Pool is still spent first. */ prefer?: number[] }
/** Restriction tag of a mana source's mana: '<code>:<chosen type>'. */
const manaTag = (c: Card, i = 0) => { const m = def(c).mana?.[i]; if (!m?.only && !m?.uncounter) return undefined; const base = m.only === 'monoChosen' ? `monoChosen:${c.chosenColor ?? ''}` : `${m.only ?? 'any'}:${c.chosenType ?? ''}`; return m.uncounter ? base + '*Unc' : base; };
/** May mana with this restriction tag be spent this way? */
export function restrOk(tag: string, sp?: Spend): boolean {
  const clean = tag.replace(/\*Unc$/, '');
  const [code, ty] = clean.split(':'); const sd = sp?.spell; const ad = sp?.act ? def(sp.act) : undefined;
  if (code === 'any') return true;
  if (code.startsWith('monoChosen:')) { const col = code.split(':')[1]; return !!sd && sd.colors.length === 1 && sd.colors[0] === col; }
  if (code === 'creatureOrCreatureAb') return (!!sd && sd.types.includes('Creature')) || (!!ad && ad.types.includes('Creature'));
  switch (code) {
    case 'artifact': return !sd || sd.types.includes('Artifact');
    case 'hero': case 'villain': { const T = code === 'hero' ? 'Hero' : 'Villain'; return (!!sd && isTypeOrSub(sd, T)) || (!!ad && isTypeOrSub(ad, T)); }
    case 'ctypeSpell': return !!sd && !!ty && sd.types.includes('Creature') && isTypeOrSub(sd, ty);
    case 'ctypeAny': return !!ty && ((!!sd && sd.types.includes('Creature') && isTypeOrSub(sd, ty)) || (!!ad && ad.types.includes('Creature') && isTypeOrSub(ad, ty)));
    case 'legendary': return !!sd?.legendary;
    case 'artifactOrArtifactAb': return (!!sd && sd.types.includes('Artifact')) || (!!ad && ad.types.includes('Artifact'));
    case 'dragonOrOmen': return !!sd && (isTypeOrSub(sd, 'Dragon') || (sd.sub ?? []).includes('Omen'));
    case 'colorlessEldrazi': { const cl = (x?: CardDef) => !!x && x.colors.length === 0; return (!!sd && cl(sd) && isTypeOrSub(sd, 'Eldrazi')) || (!!ad && cl(ad) && isTypeOrSub(ad, 'Eldrazi')); }
    case 'colorlessSpell': return !!sd && sd.colors.length === 0;
    case 'auraEquipSpell': return !!sd && ((sd.sub ?? []).includes('Aura') || (sd.sub ?? []).includes('Equipment'));
    case 'path': case 'keep': case 'opal': case 'eot': return true;
    case 'commander': return !!sp?.commander;
    case 'is': return !!sd && (sd.types.includes('Instant') || sd.types.includes('Sorcery'));
    case 'creature': return !!sd && sd.types.includes('Creature');
    case 'elemental': { const T = 'Elemental'; return (!!sd && isTypeOrSub(sd, T)) || (!!ad && isTypeOrSub(ad, T)); }
    case 'nongeneric': return true;
    case 'angel': return !!sd && isTypeOrSub(sd, 'Angel');
    case 'dragonCreature': return !!sd && sd.types.includes('Creature') && isTypeOrSub(sd, 'Dragon');
    case 'dragon': return (!!sd && isTypeOrSub(sd, 'Dragon')) || (!!ad && isTypeOrSub(ad, 'Dragon'));
    case 'dragonHaste': return true;
    case 'creatureHaste': return true;
    case 'xCost': return !!(sd && sd.cost.x) || !!(ad && /\{x\}/i.test(ad.text ?? ''));
    case 'mv5orX': return !!sd && (!!sd.cost.x || ((sd.cost.generic ?? 0) + (sd.cost.W ?? 0) + (sd.cost.U ?? 0) + (sd.cost.B ?? 0) + (sd.cost.R ?? 0) + (sd.cost.G ?? 0) + (sd.cost.C ?? 0) + (sd.cost.phy?.length ?? 0) + (sd.cost.hyb?.length ?? 0)) >= 5);
  }
  // Phase 1c: generic "spend this mana only to …" tags.
  if (code === 'artifactSpellOrAb') return (!!sd && sd.types.includes('Artifact')) || !!ad;
  if (code === 'artifactSpell') return !!sd && sd.types.includes('Artifact');
  if (code === 'actOnly') return !!ad;
  if (code === 'spellOnly') return !!sd;
  if (code === 'pwSpell') return !!sd && sd.types.includes('Planeswalker');
  if (code === 'noncreatureSpell') return !!sd && !sd.types.includes('Creature');
  if (code === 'multicolorSpell') return !!sd && sd.colors.length >= 2;
  if (code === 'artifactOrCreatureSpell') return !!sd && (sd.types.includes('Artifact') || sd.types.includes('Creature'));
  if (code === 'typeSpell') return !!sd && !!ty && ty.split('+').some(t => isTypeOrSub(sd, t));
  if (code === 'subAb') return !!ad && !!ty && isTypeOrSub(ad, ty);
  return false;
}
/** Sources to tap for a cost (null if unaffordable). */
export function findPayment(p: Player, cost: Cost, exclude?: number): Card[] | null { const pl = planPayment(p, cost, { exclude }); return pl ? pl.srcs : null; }
function payPlan(g: Game, p: Player, pl: Payment) {
  for (const c of [...pl.srcs, ...pl.conv, ...(pl.imp ?? [])]) c.tapped = true;
  for (const c of pl.delve ?? []) { if (p.graveyard.includes(c)) { p.graveyard = p.graveyard.filter(x => x !== c); p.exile.push(c); log(g, `${p.name} delves ${nm(c)}.`); emit(g, 'leaveGy', { player: p.id, from: 'graveyard' }, c); } }
  { const a = provArr(p); const idx = p.pool.map((_, i) => i).filter(i => !pl.pool.includes(i)); p.pool = idx.map(i => p.pool[i]); p.poolProv = [...idx.map(i => a[i]), ...(pl.leftProv ?? pl.left.map(() => undefined))]; }
  p.pool.push(...pl.left);
  p.lastSpentProv = pl.spentProv ?? [];
  if (pl.life) loseLife(g, p.id, pl.life);
  if (pl.energy) { p.energy = Math.max(0, (p.energy ?? 0) - pl.energy); log(g, `${p.name} pays ${'{E}'.repeat(pl.energy)} (${p.energy} energy left).`); }
  for (const [k, c] of pl.srcs.entries()) if (def(c).mana?.[pl.abs?.[k] ?? 0]?.sac) { log(g, `${p.name} sacrifices ${nm(c)} for mana.`); sacrifice(g, c); }
  for (const [k, c] of pl.srcs.entries()) { const pn = def(c).mana?.[pl.abs?.[k] ?? 0]?.pain; if (pn) dealDamage(g, c.id, c, { player: p.id }, pn); }
  for (const [k, c] of pl.srcs.entries()) {
    const i = pl.abs?.[k] ?? 0; const mb = def(c).mana?.[i]; if (!mb || mb.tap === false) continue;
    if (mb.skipNextUntap) c.skipUntap = p.id;
    const u = unitsOf(c, i).filter(s => symColors(p, s).length);
    manaTapBonuses(g, p, c, u);
    emit(g, 'tappedForMana', { player: p.id, mana: u }, c);
  }
}
/** Mirari's Wake and Caged Sun bonuses when a land is tapped for mana. */
function manaTapBonuses(g: Game, p: Player, c: Card, u: string[]) {
  if (!(u.length && isType(c, 'Land'))) return;
  const wakes = p.battlefield.filter(s => (CARDS[s.id]?.statics ?? []).some(st => st.k === 'mirariWake')).length;
  const prod = [...new Set(u.flatMap(s => symColors(p, s)))];
  for (let w = 0; w < wakes; w++) { const add = prod.length >= 5 ? 'ANY' : prod.length === 1 ? prod[0] : prod.join('|'); if (prod.length) { const mw = p.battlefield.find(s => (CARDS[s.id]?.statics ?? []).some(st => st.k === 'mirariWake')); poolAdd(p, add, mw ?? c); log(g, `Mirari's Wake: ${p.name} adds {${add}}.`); } }
  for (const s of p.battlefield) for (const st of CARDS[s.id]?.statics ?? []) if (st.k === 'cagedSun' && s.chosenColor && prod.includes(s.chosenColor)) { poolAdd(p, s.chosenColor, s); log(g, `Caged Sun: ${p.name} adds an additional {${s.chosenColor}}.`); }
}
export function pay(g: Game, p: Player, cost: Cost, o: PayOpts = {}) { const s = planPayment(p, cost, o); if (!s) return false; payPlan(g, p, s); return true; }
/** Manually tap a mana source to add its mana to the floating pool. */
export function tapForMana(g: Game, pid: number, uid: number, ai = 0) {
  const p = g.players[pid]; const c = p.battlefield.find(x => x.uid === uid);
  if (!c || !autoMana(def(c).mana?.[0]) || !canTapNow(c) || g.winner !== null || hasKw(c, '_cantactivate')) return false;
  if (oppCreatureActBlocked(g, pid, c)) return false;
  if (g.active !== pid && hasPStatic(g, [g.active], 'oppsCantAct')) { const d0 = def(c); if (d0.types.includes('Artifact') || d0.types.includes('Creature') || d0.types.includes('Enchantment')) return false; }
  if (!def(c).mana?.[ai] || !autoMana(def(c).mana![ai])) return false;
  const mb = def(c).mana![ai]; if (mb.cost && !planPayment(p, mb.cost, { exclude: c.uid })) return false; if (mb.cost && !pay(g, p, mb.cost, { exclude: c.uid })) return false;
  c.tapped = true; const u = unitsOf(c, ai).filter(s => symColors(p, s).length); const tg = manaTag(c, ai); poolAdd(p, u.map(s => (s === 'IDENTITY' ? (p.identity.length > 1 ? p.identity.join('|') : p.identity[0] ?? 'C') : s) + (tg ? '@' + tg : '')), c);
  if (def(c).mana![ai].sac) sacrifice(g, c);
  if (def(c).mana![ai].pain) dealDamage(g, c.id, c, { player: pid }, def(c).mana![ai].pain!);
  if (def(c).mana![ai].skipNextUntap) c.skipUntap = pid;
  log(g, `${p.name} taps ${nm(c)} for ${u.map(s => `{${s}}`).join('')}.`); g.lastMana = u;
  manaTapBonuses(g, p, c, u);
  emit(g, 'tappedForMana', { player: pid, mana: u }, c); return true;
}
export {
  canTapNow, expandManaSym, manaMult, manaTag, payPlan, symColors0,
};

