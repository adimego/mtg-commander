import { p3aDefilerMax, p3aLifePipChoices, p3aPitchCands } from './rules/cast-choices';
export { p3aDefilerMax, p3aLifePipChoices, p3aPitchCands };
import cardDataRaw from '../data/cards.json';
import { expandCardImages } from '../import/imageRefs';
import deckData from '../data/decks.json';
import { COLORS } from './types';
import type { CEFx, Color, ManaSym, Cost, TargetSpec, Filter, TSlot, Amt, Ref, PRef, Cond, TokenSpec, Effect, ActAbility, TriggerDef, CardDef, DeckDef, Modes, ManaAbility, Static, Replacement } from './types';
import { applyReplacements, addTempRepl, planTokenEvent, planTokenEventFull, clearEotRepls } from './replacements';
import { scriptRunners, engineHooks } from './core/registry';
export * from './types';
import { STEPS } from './state-types';
export { putStackCopy, copyStackEvent, applyCopyPlus, isCopyPlusSource } from './rules/copies';
import type { Card, Player, Target, GameEvent, StackItem, Pending, Decision, ResCtx, Watch, Game, CE, Delayed, Step } from './state-types';
export * from './state-types';
import { G_ } from './core/globals';
import { checkState, cmdAnswer, cmdHLToCommand, cmdHandLibResolve, cmdHandLibScan, cmdZoneOf, lose, winGame } from './rules/sba';
export { checkState, winGame } from './rules/sba';
import { dealCombat, maybeFinishBlocks, proliferateChoose } from './rules/combat';
export { proliferateChoose } from './rules/combat';
import { anyFlash, condOk, ctlCommander, emit, flashSpellOk, flushTriggers, leftKey, partyCount } from './rules/triggers';
export { p2dAvailModes, chooseTriggerTarget, chooseTriggerTargets, condOk, ctlCommander, emit, flushTriggers, trigSlots } from './rules/triggers';
import { COLOR_WORD, addCounters, addPlayerCounters, applyControlAura, applyToGyRepl, becomeCopy, bloodletterMul, changeControl, createToken, dealDamage, destroy, discardCard, enter, exileCard, gainLife, leave, lifeLocked, loseLife, manifestCard, millCount, moveCard, noteDeath, protTypeHit, putInGy, sacrifice, toGraveyardOrCommand, tokEnter, tokLeave, toxicN, typalProtFrom, valgavothExile } from './rules/zones';
export { addCounters, addPlayerCounters, applyToGyRepl, becomeCopy, changeControl, createToken, dealDamage, destroy, discardCard, dmgSrcCtlOf, dmgSrcIdCtl, enter, exileCard, flushTokens, gainLife, leave, loseLife, millCount, moveCard, noteDeath, putInGy, sacrifice, tokenDef } from './rules/zones';
import { canTapNow, colorPips, costOf, expandManaSym, manaAvailable, manaMult, manaTag, pay, payPlan, planPayment, symColors0 } from './rules/mana';
import { provArr } from './rules/mana-prov';
import type { Payment } from './rules/mana';
export { colorPips, costOf, findPayment, manaAvailable, manaSources, pay, planPayment, restrOk, symColors, tapForMana } from './rules/mana';
import { FACE_DOWN_RULES, describeTarget, hideMorphSpell, legalTargets, protFromSrc, slotOf, slotTargets, slotsFillable, validSlot } from './rules/targeting';
import type { TCtx } from './rules/targeting';
export { describeTarget, itemTargets, legalTargets, needsTarget, protFromSrc, slotOf, slotTargets, slotsFillable, validSlot, validTarget, visibleSpell } from './rules/targeting';
import { canCast, castSpell, checkTargets, lvOf, markOnceTrig, unmarkOnceTrig, modesOk, onceTrigUsed, oppCreatureActBlocked, payWardExtra, spellSlots, valueOf, wardCost, wardExtras, wardLifeCost } from './rules/cast';
export { abilitiesOf, abilitySlots, activate, backCastable, broodshipCastOk, broodshipLandCands, canActivate, canCast, canForetell, canNinjutsu, canPlayLand, canPlot, canUnlockDoor, castSpell, castZone, checkTargets, crewCands, crewPick, escapeOf, evendoPlayOk, evokeCost, exileConvoke, foretell, foretoldSrc, hasPriority, instantSpeed, isMain, lvOf, markOnceTrig, unmarkOnceTrig, maxX, modeRange, modeWeight, modesMax, modesOk, muldrothaTypesOf, ninjutsu, omniOn, onceTrigUsed, oppCreatureActBlocked, payBlight, payWardExtra, playLand, plot, pwInstant, sneakRets, sorceryTiming, spellSlots, spellSlotsCast, spellSlotsGift, teamworkPick, topCastable, topLook, unlockDoor, valgavothPlayOk, wardBlightAmounts, wardCost, wardExtras, wardLifeCost, webRets } from './rules/cast';
import { LAND_BASIC, LAND_COLOR, amtStatic, ctl, devotionTo, findAny, layer, matches, offBfEff, power, staticApplies, toughness } from './rules/characteristics';
export { LAND_BASIC, LAND_COLOR, amtStatic, applyCEs, ctl, exileHiddenFrom, fdExileViewers, layer, matches, offBfEff, power, prepCopyOf, syncPrep, toughness } from './rules/characteristics';
import { WAIT, ask, bannerCounters, capUntap, continueRes, emitTargeted, fireDelayed, gyCardTypes, hooksReady, monarchTrig, onBf, pathScry, phaseOut, resolveTop, scanBecameTapped, setChosen, setDayNight, suspendTick, syncDaybound, withFused } from './rules/resolve';
export { addCost, addDelayed, aiType, amt, answerDecision, ask, bannerCounters, becomeMonarch, capUntap, castNowStep, chooseTargetsForCopy, continueRes, costText, emitTargeted, fusedDef, gyCardTypes, hooksReady, monarchTrig, onBf, pathScry, phaseOut, refCards, refPlayers, runSub, scanBecameTapped, setChosen, setDayNight, suspendCard, syncDaybound, typeOptions, withFused } from './rules/resolve';
import { answerDmgChoice, askAtkTax, atkTaxPend, canAttack, chosenProt, declareAttackers0 } from './rules/combat';
export { answerDmgChoice, askAtkTax, atkBlocked, atkTaxPend, attackTax, blockReason, cantBlockAny, canAttack, canBeAttackedPw, canBlock, chosenProt, declareAttackers, declareAttackers0, declareBlockers, defenders, menaceShort } from './rules/combat';
export type { ActOpts, CastOpts } from './rules/cast';
export type { TCtx } from './rules/targeting';
export type { PayOpts, Payment, Spend } from './rules/mana';

const cardData = expandCardImages(cardDataRaw as unknown as Record<string, unknown>[]);
export const CARDS: Record<string, CardDef> = Object.fromEntries((cardData as unknown as CardDef[]).map(c => [c.id, c]));
/** What an opponent is allowed to see. */
const FACE_DOWN_VIEW: CardDef = { id: 'face-down', name: 'Face-down creature', types: ['Creature'], cost: { generic: 0 }, colors: [], power: 2, toughness: 2, text: 'A 2/2 colorless creature with no name, no abilities, and no mana cost.', typeLine: 'Creature' };
CARDS['face-down'] = FACE_DOWN_VIEW;
CARDS['fd-back'] = { id: 'fd-back', name: 'Face-down card', types: [], cost: { generic: 0 }, colors: [], text: "A card exiled face down. You aren't allowed to look at it.", typeLine: 'Face-down card' };
const MONARCH_SRC = 'monarch';
CARDS[MONARCH_SRC] ??= { id: MONARCH_SRC, name: 'The Monarch', types: [], cost: { generic: 0 }, colors: [], text: 'At the beginning of the monarch\'s end step, that player draws a card. Whenever a creature deals combat damage to the monarch, its controller becomes the monarch.' };
export const DECKS = deckData as DeckDef[];
export const BUILTIN_DECKS = DECKS.length;
/** Register imported card definitions (built-in ids are never overwritten). */
export function registerCards(defs: CardDef[]) { for (const d of defs) { if (!CARDS[d.id] || CARDS[d.id].id.startsWith('x-')) CARDS[d.id] = d; if (d.back && (!CARDS[d.back.id] || CARDS[d.back.id].id.startsWith('x-'))) CARDS[d.back.id] = d.back; } }
/** The overloaded version of a card (its overload cost, "target" read as "each"). */
export function overloadId(id: string): string | null { const d = CARDS[id]; if (!d?.overload?.spell) return null; const nid = `${id}#ov`; if (!CARDS[nid]) CARDS[nid] = { ...d, id: nid, cost: d.overload.cost, spell: d.overload.spell, overload: undefined }; return nid; }
/** A copy of a card's def that isn't legendary ("except it isn't legendary"). */
export function nonLegendId(id: string): string { return copyModId(id, { nl: true }); }
/** Token copy with modifications (not legendary, extra keywords). */
export function copyModId(id: string, o: { nl?: boolean; kw?: string[]; addTypes?: string[]; addSub?: string[]; name?: string } = {}): string {
  const d = CARDS[id]; if (!d) return id; if (o.nl && !d.legendary && !o.kw?.length && !o.addTypes?.length && !o.addSub?.length && !o.name) return id;
  const nid = `${id}#c${o.nl ? 'n' : ''}${(o.kw ?? []).join('.')}${(o.addTypes ?? []).join('.')}${(o.addSub ?? []).join('.')}${o.name ? '@' + o.name : ''}`;
  if (!CARDS[nid]) {
    const types = [...new Set([...(d.types ?? []), ...(o.addTypes ?? [])])];
    const sub = [...new Set([...(d.sub ?? []), ...(o.addSub ?? [])])];
    let typeLine = `${o.nl ? '' : d.legendary ? 'Legendary ' : ''}${d.typeLine?.replace(/^Legendary /, '') ?? d.types.join(' ')}`;
    if (o.addTypes?.length || o.addSub?.length) typeLine = `${o.nl ? '' : d.legendary ? 'Legendary ' : ''}${types.join(' ')}${sub.length ? ' — ' + sub.join(' ') : ''}`;
    CARDS[nid] = { ...d, id: nid, name: o.name ?? d.name, types, sub: sub.length ? sub : d.sub, legendary: o.nl ? false : d.legendary, keywords: [...new Set([...(d.keywords ?? []), ...(o.kw ?? [])])], typeLine };
  }
  return nid;
}
/** Turn a double-faced card over (back face up, or front face up again). */
export function flipFace(c: Card): boolean { if (c.face) { c.id = c.face; delete c.face; offBfEff(c); return true; } const b = CARDS[c.id]?.back; if (!b) return false; CARDS[b.id] ??= b; c.face = c.id; c.id = b.id; offBfEff(c); return true; }
export function frontFace(c: Card) { if (c.face) flipFace(c); }
const frontDef = (c: Card) => CARDS[c.face ?? c.id];
/** Add or replace an imported deck in the deck registry. */
export function registerDeck(d: DeckDef) { const i = DECKS.findIndex(x => x.id === d.id); if (i >= BUILTIN_DECKS) DECKS[i] = d; else if (i < 0) DECKS.push(d); }
export function unregisterDeck(id: string) { const i = DECKS.findIndex(x => x.id === id); if (i >= BUILTIN_DECKS) DECKS.splice(i, 1); }


// ---------------- helpers ----------------
export const def = (c: { id: string; eff?: CardDef } & Partial<Card>) => {
  let base = c.eff ?? CARDS[c.id];
  if (!base) return base;
  if (base.reconfigure && c.attachedTo !== undefined) base = { ...base, types: base.types.filter(ty => ty !== 'Creature'), power: undefined, toughness: undefined };
  if (c.p3dNecro) base = { ...base, sub: [...new Set([...subtypes(base), 'Aura'])] }; // Phase 3d: Necromancy becomes an Aura
  if (c.asEnch) base = { ...base, types: [...new Set([...base.types.filter(ty => ty !== 'Creature'), 'Enchantment'])], power: undefined, toughness: undefined };
  if (G_.G && base.types.includes('Creature') && !base.keywords?.includes('changeling') && maskwoodApplies(G_.G, c as Card))
    base = { ...base, keywords: [...(base.keywords ?? []), 'changeling'] };
  return base;
};
function maskwoodApplies(g: Game, c: Card): boolean {
  const d0 = c.eff ?? CARDS[c.id];
  if (!d0?.types.includes('Creature')) return false;
  const loc = c.uid !== undefined ? locate(g, c.uid) : undefined;
  const onStack = g.stack.find(x => x.card === c || (c.uid !== undefined && x.card?.uid === c.uid));
  for (const p of g.players) {
    if (!p.battlefield.some(s => (s.eff ?? CARDS[s.id])?.statics?.some(st => st.k === 'allCreatureTypes'))) continue;
    if (onStack) { if (onStack.controller === p.id) return true; continue; }
    if (loc?.zone === 'battlefield') { if (ctl(c) === p.id) return true; }
    else if (c.owner === p.id) return true;
  }
  return false;
}

export const nextTs = (g: Game) => (g.tsN = (g.tsN ?? 0) + 1);
const SUBS = new Map<string, string[]>();
const TYPE_WORDS = ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Instant', 'Sorcery', 'Battle', 'Permanent', 'Legendary', 'Basic', 'Historic', 'Outlaw', 'Equipment', 'Aura', 'Vehicle', 'Treasure', 'Food', 'Clue', 'Saga'];
const LAND_TYPES = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Desert', 'Gate', 'Cave', 'Town', 'Sphere', 'Locus', 'Lair', 'Mine', 'Tower', 'Urza\'s', 'Power-Plant'];
export function subtypes(d: CardDef): string[] {
  if (d.sub) return d.sub; let s = SUBS.get(d.id); if (s) return s;
  s = (d.typeLine ?? '').split('//')[0].split('—')[1]?.trim().split(/\s+/).filter(Boolean) ?? []; SUBS.set(d.id, s); return s;
}
export const isType = (c: { id: string } & Partial<Card>, t: string) => def(c).types.includes(t);
export const isTypeOrSub = (d: CardDef, t: string) => d.types.includes(t) || subtypes(d).includes(t) || (!!d.keywords?.includes('changeling') && d.types.includes('Creature') && !TYPE_WORDS.includes(t) && /^[A-Z]/.test(t) && !LAND_TYPES.includes(t)) || (t === 'Legendary' && !!d.legendary) || (t === 'Basic' && !!d.basic) || (t === 'Permanent' && isPermanentCard(d)) || (t === 'Historic' && (!!d.legendary || d.types.includes('Artifact') || subtypes(d).includes('Saga'))) || (t === 'Outlaw' && ['Assassin', 'Mercenary', 'Pirate', 'Rogue', 'Warlock'].some(x => subtypes(d).includes(x)));
export const hasKw = (c: { id: string } & Partial<Card>, k: string) => !c.lkw?.includes(k) && (!!def(c).keywords?.includes(k) || !!c.kw?.includes(k) || !!c.skw?.includes(k) || !!c.pkw?.includes(k) || !!c.nx?.kw.includes(k) || (c.counters?.[k] ?? 0) > 0);
const sharesCreatureType = (a: CardDef, b: CardDef) => { if (!a.types.includes('Creature') || !b.types.includes('Creature')) return false; const as = subtypes(a), bs = subtypes(b); if (as.some(t => bs.includes(t))) return true; const ac = !!a.keywords?.includes('changeling'), bc = !!b.keywords?.includes('changeling'); return (ac && bc) || (ac && bs.length > 0) || (bc && as.length > 0); };
export const emblemsOf = (p: Player) => p.emblems ?? [];
/** permanents plus emblems: everything whose static/triggered abilities are live */
export const liveSources = (g: Game) => g.players.flatMap(p => [...p.battlefield, ...emblemsOf(p)]);
/** Does a live source controlled by one of `pids` have the player-level static `k`? */
export const hasPStatic = (g: Game, pids: number[], k: Static['k'], test?: (st: Static, src: Card) => boolean) => liveSources(g).some(c => pids.includes(ctl(c)) && !!def(c).statics?.some(st => st.k === k && (st.door === undefined || (c.unlocked ?? []).includes(st.door)) && (!test || test(st, c)) && (!st.cond || condOk(g, ctl(c), st.cond, c))));
const oppIds = (g: Game, pid: number) => g.players.filter(q => q.id !== pid && !q.lost).map(q => q.id);
export const canBeCommander = (d: CardDef | undefined) => !!d && ((!!d.legendary && (d.types.includes('Creature') || !!d.offBf?.addTypes?.includes('Creature'))) || !!d.canBeCommander);
export const cmc = (d: CardDef) => d.cost.generic + COLORS.reduce((s, k) => s + (d.cost[k] || 0), 0) + (d.cost.C || 0) + (d.cost.hyb?.reduce((s, h) => s + (h.startsWith('2|') ? 2 : 1), 0) ?? 0) + (d.cost.phy?.length ?? 0);
/** commander-damage key: each commander is tracked separately (903.10a) */
export const cmdKey = (g: Game, c: Card) => { const i = g.players[c.owner].commanderIds.indexOf(c.id); return i <= 0 ? `${c.owner}` : i === 1 ? `${c.owner}p` : `${c.owner}p${i}`; };
export const isCommander = (g: Game, c: Card) => !c.token && g.players[c.owner].commanderIds.includes(c.id);
const isKolothGoaded = (g: Game, c: Card) => isTypeOrSub(def(c), 'Tribble') && liveSources(g).some(s => def(s).koloth);
export const isAuraGoaded = (g: Game, c: Card) => g.players.some(p => p.battlefield.some(a => a.attachedTo === c.uid && (def(a).statics ?? []).some(s => s.k === 'goad' && s.who === 'attached')));
export const isGoaded = (g: Game, c: Card) => !!c.goad || isKolothGoaded(g, c) || isAuraGoaded(g, c);
export const goadBy = (g: Game, c: Card): number | undefined => { if (c.goad) return c.goad.by; for (const p of g.players) for (const a of p.battlefield) if (a.attachedTo === c.uid && (def(a).statics ?? []).some(s => s.k === 'goad' && s.who === 'attached')) return ctl(a); };
export function spellReplicate(g: Game, pid: number, d: CardDef): Cost | undefined {
  if (d.replicate) return d.replicate;
  if (d.types.includes('Artifact') && g.players[pid].battlefield.some(x => def(x).hughReplicate)) return { generic: 2, U: 1 };
}
export const isPermanentCard = (d: CardDef) => !d.types.includes('Instant') && !d.types.includes('Sorcery');
export const log = (g: Game, m: string) => { g.log.push(`T${g.turn} ${m}`); if (g.log.length > 400) g.log.shift(); };
export const nm = (c: { id: string }) => def(c).name;
export function rand(g: Game) { g.seed = (g.seed + 0x6d2b79f5) | 0; let t = g.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export function shuffle<T>(g: Game, a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
export const alive = (g: Game) => g.players.filter(p => !p.lost);
export const opponents = (g: Game, pid: number) => g.players.filter(p => !p.lost && p.id !== pid);
export function nextAlive(g: Game, pid: number) { for (let i = 1; i <= g.players.length; i++) { const q = (pid + i) % g.players.length; if (!g.players[q].lost) return q; } return pid; }
const firstAliveFrom = (g: Game, pid: number) => (g.players[pid].lost ? nextAlive(g, pid) : pid);
export const isEmblem = (c: { id: string }) => c.id.startsWith('emblem:');
export function findCard(g: Game, uid: number): Card | undefined { for (const p of g.players) { const c = p.battlefield.find(x => x.uid === uid); if (c) return c; } }
type Zone = 'battlefield' | 'hand' | 'library' | 'graveyard' | 'exile' | 'command';
const ZONES: Zone[] = ['battlefield', 'hand', 'graveyard', 'exile', 'library', 'command'];
/** Find a card in any zone. */
export function locate(g: Game, uid: number): { c: Card; zone: Zone; p: Player } | undefined {
  for (const p of g.players) for (const z of ZONES) { const c = p[z].find(x => x.uid === uid); if (c) return { c, zone: z, p }; }
}
export const creatures = (p: Player) => p.battlefield.filter(c => isType(c, 'Creature'));
export const ctr = (c: Card, k: string) => c.counters?.[k] ?? 0;

export function colorIdentity(d: CardDef): Color[] { if (d.identity) return d.identity; return COLORS.filter(k => d.colors.includes(k) || (d.cost[k] || 0) > 0 || new RegExp(`\\{${k}\\}`).test(d.text)); }
export function validateDeck(d: DeckDef): string[] {
  const errs: string[] = []; const cmd = CARDS[d.commander];
  if (!canBeCommander(cmd)) errs.push('commander must be a legendary creature (or say it can be your commander)');
  const total = d.cards.length + 1 + (d.partner ? 1 : 0) + (d.extra?.length ?? 0);
  if (total !== 100) errs.push(`deck has ${total} cards, needs 100`);
  const ident = [...new Set([...(cmd ? colorIdentity(cmd) : []), ...[d.partner, ...(d.extra ?? [])].filter(Boolean).flatMap(x => colorIdentity(CARDS[x!]))])]; const seen = new Set<string>();
  for (const id of d.cards) {
    const c = CARDS[id]; if (!c) { errs.push(`unknown card ${id}`); continue; }
    if (!c.basic) { if (seen.has(id) || id === d.commander) errs.push(`duplicate ${c.name}`); seen.add(id); }
    if (colorIdentity(c).some(k => !ident.includes(k))) errs.push(`${c.name} outside color identity`);
  }
  return errs;
}

// ---------------- AI hooks (set by ai.ts) ----------------
export interface AIHooks {
  targets: (g: Game, pid: number, slots: TSlot[], effects: Effect[], mandatory: boolean, srcUid?: number) => (Target | undefined)[] | null;
  decide: (g: Game, d: Decision) => unknown;
  modes: (g: Game, pid: number, m: Modes, srcUid?: number) => number[];
  /** cast this card right now (mid-resolution); return whether it was cast */ castNow?: (g: Game, pid: number, c: Card) => boolean;
}
export let AI: AIHooks = { targets: () => null, decide: (_g, d) => { const dd = d as Decision; return dd.kind === 'may' ? true : dd.kind === 'pick' && /^Proliferate:/.test(dd.text) ? [...dd.cards.map(c => c.uid), ...(dd.players ?? []).map(q => -(q + 1))] : []; }, modes: (_g, _p, m) => Array.from({ length: m.min }, (_, i) => i) };
export function setAI(h: Partial<AIHooks>) { AI = { ...AI, ...h }; }
/** Legacy single-target hook (kept for older callers). */
export let autoTarget: (g: Game, pid: number, spec: TargetSpec, effects: Effect[], mandatory: boolean) => Target | undefined = () => undefined;
export function setAutoTarget(f: typeof autoTarget) { autoTarget = f; }

// ---------------- setup ----------------
function inst(g: Game, id: string, owner: number): Card { const c: Card = { uid: g.nextUid++, id, owner, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 }; offBfEff(c); return c; }
export interface NewGameOpts { seed?: number; decks?: string[]; names?: string[]; humans?: number[]; skipAiMulligan?: boolean; /** commander id chosen for each seat. Blank seats use the deck's primary face commander. */ commanders?: (string | undefined)[] }
/** Face commanders a deck offers. `extra` lists alternatives to `commander` (pick one). A legal partner is separate and is not an alternative. */
export function faceCommanders(d: DeckDef): string[] {
  const ids = [d.commander, ...(d.extra ?? [])];
  return ids.filter((id, i) => !!id && ids.indexOf(id) === i);
}
/** One commander for the command zone, plus a partner when the deck has one. Every other face commander is a normal library card. */
export function resolveCommanders(d: DeckDef, pick?: string): { commanders: string[]; library: string[] } {
  const faces = faceCommanders(d);
  const chosen = pick && faces.includes(pick) ? pick : faces[0];
  const commanders = [chosen];
  if (d.partner && !commanders.includes(d.partner)) commanders.push(d.partner);
  return { commanders, library: faces.filter(id => !commanders.includes(id)) };
}
export function newGame(o: NewGameOpts = {}): Game {
  const g: Game = { players: [], active: 0, step: 'untap', turn: 0, log: [], seed: o.seed ?? (Date.now() | 0), nextUid: 1, winner: null, started: false, stack: [], priority: null, passes: 0, awaiting: null, blockersDone: [], pending: [], choice: null, res: null, decision: null, died: 0 };
  const deckIds = o.decks ?? DECKS.map(d => d.id); const humans = o.humans ?? [0];
  deckIds.forEach((did, i) => {
    const d = DECKS.find(x => x.id === did)!;
    const { commanders: cids, library: extraLib } = resolveCommanders(d, o.commanders?.[i]);
    const ident = [...new Set(cids.flatMap(x => colorIdentity(CARDS[x])))];
    const p: Player = { id: i, name: o.names?.[i] ?? (humans.includes(i) ? 'You' : `AI ${i}`), human: humans.includes(i), life: 40, deckName: d.name, commanderId: cids[0], commanderCasts: 0, commanderIds: cids, casts: {}, identity: COLORS.filter(k => ident.includes(k)), library: [...d.cards, ...extraLib].map(id => inst(g, id, i)), hand: [], battlefield: [], graveyard: [], exile: [], command: cids.map(x => inst(g, x, i)), cmdDamage: {}, lost: false, landPlayed: false, mulligans: 0, pool: [], gained: 0, lostLife: 0 };
    g.players.push(p); shuffle(g, p.library); draw(g, i, 7);
    if (extraLib.length) { const names = extraLib.map(id => CARDS[id].name); log(g, `${p.name} ${p.name === 'You' ? 'choose' : 'chooses'} ${CARDS[cids[0]].name} as commander. ${names.join(', ')} ${names.length === 1 ? 'is' : 'are'} shuffled into the library.`); }
  });
  if (!o.skipAiMulligan) for (const p of g.players) if (!p.human) { const l = p.hand.filter(c => isType(c, 'Land')).length; if (l < 2 || l > 5) mulligan(g, p.id); }
  log(g, 'Game created. Each player starts at 40 life.');
  return g;
}
export function mulligan(g: Game, pid: number) {
  const p = g.players[pid]; p.library.push(...p.hand); p.hand = []; shuffle(g, p.library); draw(g, pid, 7); p.mulligans++;
  const bottom = Math.max(0, p.mulligans - 1);
  for (let i = 0; i < bottom; i++) { const c = [...p.hand].sort((a, b) => (isType(b, 'Land') ? -1 : cmc(def(b))) - (isType(a, 'Land') ? -1 : cmc(def(a))))[0]; p.hand = p.hand.filter(x => x !== c); p.library.unshift(c); }
  log(g, `${p.name} mulligans${p.mulligans === 1 ? ' (free)' : `, bottoms ${bottom}`}.`);
}
export function startGame(g: Game) { g.started = true; g.leyQ = g.players.flatMap(p => p.hand.filter(c => def(c).leyline && (!def(c).leylineLuck || p.id !== 0)).map(c => ({ pid: p.id, uid: c.uid }))); nextLeyline(g); }
function applyLeylineLuck(g: Game, c: Card, pid: number): boolean {
  addCounters(g, c, 'luck', 1);
  const p = g.players[pid];
  if (!p.hand.length) return false;
  if (!p.human) {
    const pick = [...p.hand].sort((a, b) => (isType(a, 'Land') ? 1 : 0) - (isType(b, 'Land') ? 1 : 0) || cmc(def(a)) - cmc(def(b)))[0];
    p.hand = p.hand.filter(x => x !== pick); p.exile.push(pick);
    log(g, `${p.name} exiles ${nm(pick)} (Gemstone Caverns).`);
    return false;
  }
  g.decision = { key: `luckexile:${c.uid}`, pid, kind: 'pick', cards: [...p.hand], min: 1, max: 1, zone: 'hand', text: `Exile a card from your opening hand (Gemstone Caverns).`, src: c.id } as Decision;
  return true;
}
function nextLeyline(g: Game) {
  while (g.leyQ?.length) {
    const next = g.leyQ.shift()!;
    const loc = locate(g, next.uid);
    const c = loc?.c;
    if (!c || loc?.zone !== 'hand' || loc.p.id !== next.pid) continue;
    if (!g.players[next.pid].human) {
      moveCard(g, c, 'battlefield', { ctl: next.pid });
      log(g, `${g.players[next.pid].name} begins the game with ${nm(c)} on the battlefield.`);
      if (def(c).leylineLuck) applyLeylineLuck(g, c, next.pid);
      continue;
    }
    g.decision = { key: `leyline:${c.uid}`, pid: next.pid, kind: 'may', text: `Begin the game with ${nm(c)} on the battlefield?`, src: c.id };
    return;
  }
  beginTurn(g, 0);
}

/** Pavel Chekov: replace a draw by revealing until a land or nonland. */
function chekovKind(g: Game, pid: number, i: number): 'land' | 'nonland' | 'normal' | 'wait' {
  const p = g.players[pid];
  if (!p.human || !g.started) return p.battlefield.filter(c => isType(c, 'Land')).length < 5 ? 'land' : 'nonland';
  const key = `chekov:${pid}:${g.chekovSeq ?? 0}:${i}`;
  const ans = (g.res?.ans ?? (g.chekovAns ??= {}))[key];
  if (ans !== undefined) {
    const s = String(ans);
    return s === 'Land' || s === 'land' ? 'land' : s === 'Nonland' || s === 'nonland' ? 'nonland' : 'normal';
  }
  const src = p.battlefield.find(q => def(q).chekov);
  if (!g.decision) g.decision = { key, pid, kind: 'color', options: ['Land', 'Nonland', 'Draw normally'], text: `${src ? def(src).name : 'Pavel Chekov, First Posting'}: replace this draw? You may reveal cards from the top of your library until you reveal a land or a nonland card, put that card into your hand, and put the rest on the bottom in a random order.`, src: src?.id };
  if (g.res) throw WAIT;
  return 'wait';
}
function applyChekov(g: Game, pid: number, wantLand: boolean): boolean {
  const p = g.players[pid];
  const rest: Card[] = [];
  let hit: Card | undefined;
  while (p.library.length) { const c = p.library.pop()!; if (wantLand ? isType(c, 'Land') : !isType(c, 'Land')) { hit = c; break; } rest.push(c); }
  if (hit) p.hand.push(hit);
  shuffle(g, rest); p.library.unshift(...rest);
  log(g, `${p.name} applies ${def(p.battlefield.find(q => def(q).chekov) ?? { id: '' })?.name ?? 'Pavel Chekov, First Posting'} (${wantLand ? 'land' : 'nonland'}${hit ? `: ${def(hit).name}` : ': none found'}).`);
  return !!hit || rest.length > 0;
}
/** Dredge: you may replace a draw by milling N and returning the card from your graveyard. */
function applyDredge(g: Game, pid: number, i: number): 'wait' | 'dredged' | 'draw' {
  const p = g.players[pid];
  const opts = p.graveyard.filter(c => (def(c).dredge ?? 0) > 0);
  if (!opts.length) return 'draw';
  const key = `dredge:${g.chekovSeq ?? 0}:${i}`;
  const ans = g.res?.ans;
  const doDredge = (c: Card) => {
    const n = def(c).dredge!;
    const dn = millCount(g, p.id, n);
    const milled = p.library.splice(Math.max(0, p.library.length - dn), dn).reverse();
    for (const m of milled) putInGy(g, m, 'library');
    p.graveyard = p.graveyard.filter(x => x !== c);
    p.hand.push(c);
    log(g, `${p.name} dredges ${nm(c)} (mills ${milled.map(nm).join(', ') || 'nothing'}).`);
    return 'dredged' as const;
  };
  if (ans && key in ans) {
    const v = ans[key] as number | number[] | false | undefined;
    const uid = Array.isArray(v) ? v[0] : v;
    if (!uid) return 'draw';
    const c = opts.find(x => x.uid === uid);
    return c ? doDredge(c) : 'draw';
  }
  if (p.human) {
    g.decision = { key, pid, kind: 'pick', cards: opts, min: 0, max: 1, zone: 'graveyard', text: 'You may dredge instead of drawing.' } as Decision;
    return 'wait';
  }
  const c = [...opts].sort((a, b) => def(a).dredge! - def(b).dredge!)[0];
  if (p.library.length >= def(c).dredge!) return doDredge(c);
  return 'draw';
}

export function draw(g: Game, pid: number, n: number) {
  const p = g.players[pid];
  const ans = g.res?.ans;
  const open = (ans?._drawOpen as { pid: number; n: number; done: number } | undefined) ?? (!ans ? g.drawOpen : undefined);
  const resuming = !!(open && open.pid === pid && open.n === n && open.done < n);
  let done = resuming ? open!.done : 0;
  if (!resuming) g.chekovSeq = (g.chekovSeq ?? 0) + 1;
  const cur = { pid, n, done };
  if (ans) ans._drawOpen = cur; else g.drawOpen = cur;
  for (let i = done; i < n; i++) {
    if (p.drawn?.turn !== g.turn) p.drawn = { turn: g.turn, n: 0 };
    if (p.drawn.n >= 1 && g.started && hasPStatic(g, oppIds(g, pid), 'drawLimit')) { log(g, `${p.name} can't draw more than one card this turn.`); break; }
    if (g.started && p.library.length && p.battlefield.some(q => def(q).chekov)) {
      const kind = chekovKind(g, pid, i);
      if (kind === 'wait') return;
      if (kind !== 'normal' && applyChekov(g, pid, kind === 'land')) { p.drawn.n++; emit(g, 'drawCard', { player: pid, amount: p.drawn.n }); cur.done = i + 1; continue; }
    }
    if (g.started) {
      const dr = applyDredge(g, pid, i);
      if (dr === 'wait') return;
      if (dr === 'dredged') { p.drawn.n++; emit(g, 'drawCard', { player: pid, amount: p.drawn.n }); cur.done = i + 1; continue; }
    }
    let copies = 1;
    if (g.started) {
      const firstDrawStep = g.step === 'draw' && pid === g.active && (p.drawn?.n ?? 0) === 0;
      const ev = applyReplacements(g, { ev: 'draw', player: pid, n: 1, firstDrawStep });
      if (ev.cancelled) { if (ev.stealDraw !== undefined) draw(g, ev.stealDraw, 1); cur.done = i + 1; continue; }
      copies = Math.max(1, ev.n);
    }
    let empty = false;
    for (let d = 0; d < copies; d++) {
    const c = p.library.pop(); if (!c) { if (g.started && hasPStatic(g, [pid], 'winOnEmptyDraw')) { winGame(g, pid); empty = true; break; } p.drewEmpty = true; empty = true; break; } p.drawn.n++; c.drawnT = g.turn; p.hand.push(c); if (g.started) emit(g, 'drawCard', { player: pid, amount: p.drawn.n, firstDrawStep: g.step === 'draw' && pid === g.active && p.drawn.n === 1 });
    if (g.started && p.drawn.n === 1 && def(c).miracle) { g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `Miracle — you may cast ${nm(c)} for its miracle cost.`, effects: [{ op: 'script', kind: 'miracleCast' }] }, event: { player: pid }, evCard: c }); }
    if (g.started && p.drawn.n === 1 && !isType(c, 'Land') && p.battlefield.some(q => def(q).miracle0)) { const mm = p.battlefield.find(q => def(q).miracle0)!; g.pending.push({ controller: pid, sourceId: mm.id, sourceUid: mm.uid, trig: { on: 'x', label: `Miracle — you may cast ${nm(c)} for {0}`, effects: [{ op: 'script', kind: 'miracle', n: c.uid } as Effect] }, event: { player: pid } }); }
    }
    cur.done = i + 1;
    if (empty) break;
  }
  if (!ans && g.drawOpen === cur && cur.done >= n) delete g.drawOpen;
}

// ---------------- turn structure & priority ----------------
function beginTurn(g: Game, pid: number) {
  { const p0 = g.players[pid]; delete p0.teferi; delete p0.protAll; delete p0.dmgShield; delete p0.untapAtk;
    // CR 502.1: phase out permanents with phasing first, then phase in last turn's phased-out permanents.
    const comingIn = p0.phased ?? []; p0.phased = [];
    for (const c of [...p0.battlefield]) if (hasKw(c, 'phasing')) phaseOut(g, c);
    for (const c of comingIn) { p0.battlefield.push(c); log(g, `${nm(c)} phases in.`); emit(g, 'phasesIn', { player: pid }, c); }
  }
  // CR 502.2 / 732.2: second part of the untap step, before permanents untap. Triggers wait until upkeep.
  if (g.turn > 0) {
    const prevCasts = (p: Player) => p.spells?.turn === g.turn ? p.spells.n : 0;
    g.prevActiveCasts = prevCasts(g.players[g.active]);
    g.prevTurnCastMax = Math.max(0, ...g.players.map(prevCasts));
    g.prevTurnCastTotal = g.players.reduce((s, p) => s + prevCasts(p), 0);
    if (g.dayNight === 'day' && (g.prevActiveCasts ?? 0) === 0) setDayNight(g, 'night');
    else if (g.dayNight === 'night' && (g.prevActiveCasts ?? 0) >= 2) setDayNight(g, 'day');
  } else { g.prevActiveCasts = 0; g.prevTurnCastMax = 0; g.prevTurnCastTotal = 0; }
  g.players[pid].turnsTaken = (g.players[pid].turnsTaken ?? 0) + 1;
  g.players[pid].atkDefs = { turn: g.turn + 1, defs: [] }; g.active = pid; g.turn++; clearEotRepls(g); delete g.players[pid].flashSorc; g.blockersDone = []; g.died = 0; delete g.extraAfterCombat; g.combatsThisTurn = 0;
  for (const q of g.players) { q.etbN = 0; q.etbT = g.turn; q.atkN = 0; q.atkOpps = []; q.tokN = 0; q.tokT = g.turn; for (const c of q.battlefield) delete c.atkTimes; }
  for (const q of g.players) for (const c of q.battlefield) { if (c.nx?.by === pid) delete c.nx; if (c.kardurBy === pid) delete c.kardurBy; }
  if (g.ces) g.ces = g.ces.filter(x => !(x.until === 'yourNext' && x.by === pid));
  if (g.watch) g.watch = g.watch.filter(w => !(w.until === 'yourNext' && w.by === pid));
  if (g.p4bHandsOnly) g.p4bHandsOnly = g.p4bHandsOnly.filter(by => by !== pid); // Phase 4b: Avatar's Wrath ends as its controller's next turn begins
  for (const c of g.players[pid].battlefield) if (c.tapped) c.preTapT = g.turn + 1;
  const p = g.players[pid]; p.landPlayed = false; p.landsPlayed = 0; if (p.muldrothaTypes?.turn !== g.turn) p.muldrothaTypes = { turn: g.turn, types: [] };
  for (const q of g.players) { q.gained = 0; q.lostLife = 0; delete q.dmgThisTurn; delete q.isMaxMv; delete q.freerunT; }
  for (const c of p.battlefield) { const frozen = c.freeze === pid; if (frozen) delete c.freeze; const skipped = c.skipUntap === pid; if (skipped) delete c.skipUntap; if (!frozen && !skipped && !hasKw(c, '_doesntuntap')) { if ((c.counters?.stun ?? 0) > 0) { c.counters!.stun!--; if (!c.counters!.stun) delete c.counters!.stun; log(g, `${nm(c)} doesn't untap. A stun counter is removed.`); } else if (c.tapped) { c.tapped = false; c.untapSeen = false; emit(g, 'untaps', { player: pid }, c); } } c.sick = false; if (c.goad && c.goad.turn < g.turn && c.goad.by === pid && !(c.goad.untilSrc && findCard(g, c.goad.untilSrc) && ctl(findCard(g, c.goad.untilSrc)!) === pid)) delete c.goad; }
  for (const q of g.players) if (q.id !== pid) {
    const sts = q.battlefield.flatMap(s => (def(s).statics ?? []).map(st => st.k));
    const all = sts.includes('oppUntapAll');
    const arts = sts.includes('oppUntapArts');
    const creat = q.battlefield.some(s => def(s).oppUntapC) || sts.includes('oppUntapCreatures');
    const selves = q.battlefield.filter(s => (def(s).statics ?? []).some(st => st.k === 'oppUntapSelf'));
    const did: Card[] = [];
    for (const c of q.battlefield) {
      if (!c.tapped || hasKw(c, '_doesntuntap')) continue;
      if (all || (creat && isType(c, 'Creature')) || (arts && isType(c, 'Artifact')) || selves.includes(c)) { c.tapped = false; did.push(c); }
    }
    if (did.length) log(g, `${q.name} untaps ${did.map(nm).join(', ')} during ${g.players[pid].name}'s untap step.`);
  }
  for (const q of g.players) if (q.id !== pid) for (const c of q.battlefield) if (c.freeze === pid) delete c.freeze;
  for (const q of g.players) for (const c of q.battlefield) if (c.goad && c.goad.by === pid && !(c.goad.untilSrc && findCard(g, c.goad.untilSrc) && ctl(findCard(g, c.goad.untilSrc)!) === pid)) delete c.goad;
  log(g, `--- ${p.name}'s turn ---`);
  enterStep(g, 'untap');
}
function givePriority(g: Game) { g.passes = 0; g.priority = firstAliveFrom(g, g.active); flushTriggers(g); }
export const attackers = (g: Game) => g.players[g.active].battlefield.filter(c => c.attacking !== undefined);
export const isDefending = (g: Game, pid: number) => attackers(g).some(c => c.attacking === pid);
const strikesFirst = (c: Card) => hasKw(c, 'first strike') || hasKw(c, 'double strike');
const combatants = (g: Game) => [...attackers(g), ...g.players.flatMap(p => p.battlefield.filter(c => c.blocking !== undefined))];
function enterStep(g: Game, s: Step) {
  if (g.winner !== null) return;
  g.step = s; g.priority = null; g.awaiting = null; const act = g.players[g.active];
  for (const p of g.players) {
    // firebending mana lasts until end of combat
    const before = p.pool.length;
    // Phase 2c: keep provenance aligned with the pool while emptying it.
    const pv0 = provArr(p); const idxAll = p.pool.map((_, k) => k);
    const isRed = (u: string) => { const b = u.split('@')[0]; return b === 'R' || b.split('|').includes('R'); };
    const persistR = p.b4gPersistRT === g.turn || p.battlefield.some(c => (def(c).statics ?? []).some(st => st.k === 'manaPersistColor' && st.color === 'R'));
    const persistIdx = persistR ? idxAll.filter(k => isRed(p.pool[k])) : [];
    const persistReds = persistIdx.map(k => p.pool[k]);
    const keep = ['blockers', 'firstStrike', 'damage'].includes(s) ? Math.min(p.fireMana ?? 0, p.pool.filter(u => u === 'R').length) : 0;
    const fireIdx = idxAll.filter(k => p.pool[k] === 'R').slice(0, keep);
    const keptIdx = p.keepT === g.turn ? idxAll.filter(k => p.pool[k].endsWith('@keep')) : [];
    const eotIdx = p.ventEot === g.turn && s !== 'cleanup' && s !== 'untap' ? idxAll.filter(k => p.pool[k].endsWith('@eot')) : [];
    const kept = keptIdx.map(k => p.pool[k]);
    const eotKept = eotIdx.map(k => p.pool[k]);
    const keptSet = new Set([...fireIdx, ...keptIdx, ...eotIdx, ...persistIdx]);
    const lostIdx = idxAll.filter(k => !keptSet.has(k));
    p.pool = Array(keep).fill('R'); if (keep) p.fireMana = keep; else delete p.fireMana; p.pool.push(...kept); p.pool.push(...eotKept);
    p.poolProv = [...fireIdx.map(k => pv0[k]), ...keptIdx.map(k => pv0[k]), ...eotIdx.map(k => pv0[k])];
    if (persistReds.length) { p.pool.push(...persistReds); p.poolProv.push(...persistIdx.map(k => pv0[k])); log(g, `${p.name} doesn't lose unspent red mana.`); }
    const lost = before - p.pool.length;
    if (lost > 0 && p.battlefield.some(c => CARDS[c.id]?.statics?.some(st => st.k === 'manaPersist'))) { for (let i = 0; i < lost; i++) p.pool.push('C'); p.poolProv.push(...lostIdx.slice(0, lost).map(k => pv0[k]), ...Array(Math.max(0, lost - lostIdx.length)).fill(undefined)); log(g, `${p.name}'s unspent mana becomes colorless.`); }
  }
  switch (s) {
    case 'untap': return enterStep(g, 'upkeep');
    case 'upkeep': suspendTick(g); fireDelayed(g, 'upkeep'); emit(g, 'upkeep', { player: g.active }); break;
    case 'draw': if (g.players[g.active].battlefield.some(c => (def(c).statics ?? []).some(st => st.k === 'skipDraw'))) { log(g, `${g.players[g.active].name} skips their draw step.`); emit(g, 'drawStep', { player: g.active }); checkState(g); break; }
    if (g.turn > 1 || g.players.length > 2) { draw(g, g.active, 1); if (g.decision) { g.chekovAfter = 'drawStep'; return; } } emit(g, 'drawStep', { player: g.active }); checkState(g); break;
    case 'main1': fireDelayed(g, 'main'); for (const c of [...act.battlefield]) if (def(c).saga) addCounters(g, c, 'lore', 1); emit(g, 'firstMain', { player: g.active }); break;
    case 'beginCombat': if (!creatures(act).some(c => canAttack(g, c, true))) return enterStep(g, 'main2'); g.combatsThisTurn = (g.combatsThisTurn ?? 0) + 1; fireDelayed(g, 'beginCombat'); emit(g, 'beginCombat', { player: g.active }); if (g.ftTurn === g.turn) { const ap = g.players[g.active]; for (const c of ap.battlefield) if (isType(c, 'Creature') && (c.atkTimes ?? 0) > 0 && c.tapped) { c.tapped = false; log(g, `Full Throttle: ${nm(c)} untaps.`); } } if (!g.pending.length) return enterStep(g, 'attackers'); break;
    case 'attackers':
      if (!creatures(act).some(c => canAttack(g, c, true))) return enterStep(g, 'main2');
      g.awaiting = 'attack'; return;
    case 'blockers': if (!attackers(g).length) return enterStep(g, 'main2'); g.blockersDone = []; g.awaiting = 'block'; maybeFinishBlocks(g); return;
    case 'firstStrike': if (!combatants(g).some(strikesFirst)) return enterStep(g, 'damage'); dealCombat(g, true); break;
    case 'damage': dealCombat(g, false, combatants(g).some(strikesFirst)); break;
    case 'endCombat': fireDelayed(g, 'endCombat'); emit(g, 'endCombat', { player: g.active }); break;
    case 'main2': clearCombat(g); fireDelayed(g, 'main'); emit(g, 'secondMain', { player: g.active }); break;
    case 'end': for (const p of g.players) for (const c of p.exile) if (c.playEnd && c.playEnd.pid === g.active && g.turn > c.playEnd.after) { delete c.playEnd; delete c.mayPlay; }
      fireDelayed(g, 'endStep'); emit(g, 'endStep', { player: g.active }); if (g.monarch === g.active) monarchTrig(g, g.active, 'the monarch draws a card', [{ op: 'draw', n: 1, pl: 'you' }]); break;
    case 'cleanup': for (const p of g.players) for (const c of [...p.battlefield]) if (c.p3dNecroFlash) { delete c.p3dNecroFlash; log(g, `${p.name} sacrifices ${nm(c)} (cast when a sorcery couldn't have been cast).`); sacrifice(g, c); } cleanupBoard(g); leaveCleanup(g); return; // Phase 3d: Necromancy
  }
  if (g.winner === null) givePriority(g);
}
function nextTurn(g: Game) { const p = g.players[g.active]; if (!p.lost && p.extraTurns) { const ev = applyReplacements(g, { ev: 'extraTurn', player: p.id, n: 1 }); if (ev.cancelled) { p.extraTurns--; log(g, `${p.name} skips that extra turn.`); return nextAlive(g, g.active); } p.extraTurns--; log(g, `${p.name} takes an extra turn.`); return g.active; } return nextAlive(g, g.active); }
function advanceStep(g: Game) {
  if (g.players[g.active].lost) { cleanupBoard(g); leaveCleanup(g); return; }
  if (g.step === 'cleanup') { leaveCleanup(g); return; }
  if ((g.step === 'main1' || g.step === 'main2') && g.extraCombats) { g.extraCombats--; if (g.step === 'main1') g.combatAfter = true; log(g, 'Additional combat phase.'); return enterStep(g, 'beginCombat'); }
  if (g.step === 'main2' && g.combatAfter) { delete g.combatAfter; return enterStep(g, 'beginCombat'); }
  if (g.step === 'endCombat' && g.extraAfterCombat) { g.extraAfterCombat--; log(g, 'Additional combat phase.'); clearCombat(g); return enterStep(g, 'beginCombat'); }
  enterStep(g, STEPS[STEPS.indexOf(g.step) + 1]);
}
/** Player passes priority. When all living players pass in a row: resolve top of stack, or move to the next step. */
export function pass(g: Game, pid: number) {
  if (g.priority !== pid || g.winner !== null || g.choice || g.decision || g.res) return false;
  g.passes++;
  if (g.passes >= alive(g).length) {
    g.passes = 0;
    if (g.stack.length) { if (resolveTop(g) && g.winner === null) givePriority(g); }
    else if (g.endCombatNow && ['beginCombat', 'attackers', 'blockers', 'firstStrike', 'damage'].includes(g.step)) { delete g.endCombatNow; log(g, 'The combat phase ends.'); enterStep(g, 'endCombat'); }
    else advanceStep(g);
  } else g.priority = nextAlive(g, pid);
  return true;
}
function acted(g: Game) { g.passes = 0; checkState(g); flushTriggers(g); }
function clearCombat(g: Game) { if (g.watch) g.watch = g.watch.filter(w => w.until !== 'combat'); for (const p of g.players) for (const c of p.battlefield) { delete c.attacking; delete c.blockedBy; delete c.blocking; delete c.atkPw; } }
/** Maximum hand size. A noMaxHand static (Reliquary Tower, Thought Vessel, Spellbook, or that emblem) removes the limit. n === -1 is the "extra land" static, not hand size. */
export function maxHandSize(p: Player): number {
  if (p.noMaxHandP) return 99;
  const srcs = [...p.battlefield, ...(p.emblems ?? [])];
  if (srcs.some(c => (def(c).statics ?? []).some(s => s.k === 'noMaxHand' && s.n !== -1))) return 99;
  const base = srcs.some(c => def(c).maxHand20) ? 20 : 7;
  return Math.max(0, base - (p.b4gHandMinus ?? 0));
}
function cleanupBoard(g: Game) {
  clearCombat(g);
  for (const p of g.players) for (const c of p.battlefield) if (c.copyEot !== undefined && c.origId) { log(g, `${nm(c)} is no longer a copy.`); c.id = c.origId; delete c.origId; delete c.copyEot; }
  for (const p of g.players) for (const c of p.battlefield) { c.damage = 0; c.pp = 0; c.pt = 0; c.deathtouched = false; c.kw = undefined; c.regen = 0; if (!c.anim?.perm) delete c.anim; }
  if (g.ces) g.ces = g.ces.filter(x => x.until !== 'eot');
  if (g.watch) g.watch = g.watch.filter(w => w.until !== 'eot');
  // 'gain control ... until end of turn' ends
  for (const st of g.steals ?? []) { if (st.t !== undefined && st.t > g.turn) continue; const c = findCard(g, st.uid); if (c && c.owner !== st.back) changeControl(g, c, st.back); }
  g.steals = (g.steals ?? []).filter(st => st.t !== undefined && st.t > g.turn);
  for (const p of g.players) for (const z of ['exile', 'graveyard', 'hand', 'library'] as const) for (const c of p[z]) if (c.mayPlay && c.mayPlay <= g.turn) delete c.mayPlay;
  // delayed "return at end of turn" flickers
  for (const p of g.players) for (const c of [...p.exile]) if (c.flicker === g.turn) { delete c.flicker; p.exile = p.exile.filter(x => x !== c); enter(g, c, c.owner, {}); }
}
/** Discard down to max hand size. The active human chooses; everyone else discards the highest mana value. Returns false while that choice, or a discard trigger, is still pending. */
function leaveCleanup(g: Game) {
  if (g.winner !== null) return;
  if (g.decision?.key === 'cleanupDiscard') return;
  const p = g.players[g.active];
  const max = maxHandSize(p);
  const extra = p.hand.length - max;
  if (extra > 0 && p.human && !p.lost && g.started) {
    g.decision = { key: 'cleanupDiscard', pid: p.id, kind: 'pick', cards: [...p.hand], min: extra, max: extra, zone: 'hand', text: `Discard ${extra} card${extra === 1 ? '' : 's'} (hand size ${max}).` };
    return;
  }
  while (p.hand.length > max) { const c = [...p.hand].sort((a, b) => cmc(def(b)) - cmc(def(a)))[0]; discardCard(g, c); }
  layer(g); checkState(g);
  if (g.winner !== null) return;
  if (g.decision?.key.startsWith('cmdzone:') || g.decision?.key.startsWith('cmdhl:')) return; // the commander owner's choice comes first (CR 903.9a/b)
  if (g.pending.length) {
    flushTriggers(g);
    if (g.stack.length || g.choice || g.decision || g.pending.length) { if (!g.choice && g.decision?.key !== 'cleanupDiscard') givePriority(g); return; }
  }
  delete g.extraCombats; delete g.combatAfter;
  beginTurn(g, nextTurn(g));
}

// Internal helpers used by the rule modules (rules/*.ts).
export {
  COLORS, COLOR_WORD, FACE_DOWN_RULES, FACE_DOWN_VIEW, G_, LAND_TYPES, MONARCH_SRC, acted, addTempRepl, anyFlash, applyControlAura, applyLeylineLuck, applyReplacements, bloodletterMul, canTapNow, cmdAnswer, cmdHLToCommand, cmdHandLibResolve, cmdHandLibScan, cmdZoneOf, devotionTo, engineHooks, expandManaSym, findAny, flashSpellOk, frontDef, givePriority, hideMorphSpell, inst, leaveCleanup, leftKey, lifeLocked, lose, manaMult, manaTag, manifestCard, maybeFinishBlocks, nextLeyline, oppIds, partyCount, payPlan, planTokenEventFull, protTypeHit, scriptRunners, sharesCreatureType, staticApplies, strikesFirst, symColors0, toGraveyardOrCommand, tokEnter, tokLeave, toxicN, typalProtFrom, valgavothExile, valueOf,
};
export type {
  ActAbility, Amt, CE, CEFx, Card, CardDef, Color, Cond, Cost, Decision, Effect, Filter, Game, GameEvent, ManaAbility, ManaSym, Modes, PRef, Pending, Player, Ref, ResCtx, StackItem, TSlot, Target, TargetSpec, TokenSpec, TriggerDef, Watch, Zone,
};
