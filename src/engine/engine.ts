import cardData from '../data/cards.json';
import deckData from '../data/decks.json';
import { COLORS } from './types';
import type { CEFx, Color, ManaSym, Cost, TargetSpec, Filter, TSlot, Amt, Ref, PRef, Cond, TokenSpec, Effect, ActAbility, TriggerDef, CardDef, DeckDef, Modes, ManaAbility, Static, Replacement } from './types';
import { applyReplacements, addTempRepl, planTokenEvent, planTokenEventFull, clearEotRepls } from './replacements';
import { scriptRunners, engineHooks } from './core/registry';
export * from './types';
import { STEPS } from './state-types';
import type { Card, Player, Target, GameEvent, StackItem, Pending, Decision, ResCtx, Watch, Game, CE, Delayed, Step } from './state-types';
export * from './state-types';
import { G_ } from './core/globals';
import { checkState, cmdAnswer, cmdHLToCommand, cmdHandLibResolve, cmdHandLibScan, cmdZoneOf, lose, winGame } from './rules/sba';
export { checkState, winGame } from './rules/sba';
import { dealCombat, maybeFinishBlocks, proliferateChoose } from './rules/combat';
export { proliferateChoose } from './rules/combat';
import { anyFlash, condOk, ctlCommander, emit, flashSpellOk, flushTriggers, leftKey, partyCount } from './rules/triggers';
export { chooseTriggerTarget, chooseTriggerTargets, condOk, ctlCommander, emit, flushTriggers, trigSlots } from './rules/triggers';
import { COLOR_WORD, addCounters, addPlayerCounters, applyControlAura, applyToGyRepl, becomeCopy, bloodletterMul, changeControl, createToken, dealDamage, destroy, discardCard, enter, exileCard, gainLife, leave, lifeLocked, loseLife, manifestCard, millCount, moveCard, noteDeath, protTypeHit, putInGy, sacrifice, toGraveyardOrCommand, tokEnter, tokLeave, toxicN, typalProtFrom, valgavothExile } from './rules/zones';
export { addCounters, addPlayerCounters, applyToGyRepl, becomeCopy, changeControl, createToken, dealDamage, destroy, discardCard, dmgSrcCtlOf, dmgSrcIdCtl, enter, exileCard, flushTokens, gainLife, leave, loseLife, millCount, moveCard, noteDeath, putInGy, sacrifice, tokenDef } from './rules/zones';
import { canTapNow, colorPips, costOf, expandManaSym, manaAvailable, manaMult, manaTag, pay, payPlan, planPayment, symColors0 } from './rules/mana';
import type { Payment } from './rules/mana';
export { colorPips, costOf, findPayment, manaAvailable, manaSources, pay, planPayment, restrOk, symColors, tapForMana } from './rules/mana';
import { FACE_DOWN_RULES, describeTarget, hideMorphSpell, legalTargets, protFromSrc, slotOf, slotTargets, slotsFillable, validSlot } from './rules/targeting';
import type { TCtx } from './rules/targeting';
export { describeTarget, itemTargets, legalTargets, needsTarget, protFromSrc, slotOf, slotTargets, slotsFillable, validSlot, validTarget, visibleSpell } from './rules/targeting';
import { canCast, castSpell, checkTargets, lvOf, markOnceTrig, modesOk, onceTrigUsed, oppCreatureActBlocked, payWardExtra, spellSlots, valueOf, wardCost, wardExtras, wardLifeCost } from './rules/cast';
export { abilitiesOf, abilitySlots, activate, backCastable, broodshipCastOk, broodshipLandCands, canActivate, canCast, canForetell, canNinjutsu, canPlayLand, canPlot, canUnlockDoor, castSpell, castZone, checkTargets, crewCands, crewPick, escapeOf, evendoPlayOk, evokeCost, exileConvoke, foretell, foretoldSrc, hasPriority, instantSpeed, isMain, lvOf, markOnceTrig, maxX, modeRange, modeWeight, modesMax, modesOk, muldrothaTypesOf, ninjutsu, omniOn, onceTrigUsed, oppCreatureActBlocked, payBlight, payWardExtra, playLand, plot, pwInstant, sneakRets, sorceryTiming, spellSlots, spellSlotsCast, spellSlotsGift, teamworkPick, topCastable, topLook, unlockDoor, valgavothPlayOk, wardBlightAmounts, wardCost, wardExtras, wardLifeCost, webRets } from './rules/cast';
import { LAND_BASIC, LAND_COLOR, amtStatic, ctl, devotionTo, findAny, layer, matches, offBfEff, power, staticApplies, toughness } from './rules/characteristics';
export { LAND_BASIC, LAND_COLOR, amtStatic, applyCEs, ctl, exileHiddenFrom, fdExileViewers, layer, matches, offBfEff, power, prepCopyOf, syncPrep, toughness } from './rules/characteristics';
import { WAIT, ask, bannerCounters, capUntap, continueRes, emitTargeted, fireDelayed, gyCardTypes, hooksReady, monarchTrig, onBf, pathScry, phaseOut, resolveTop, scanBecameTapped, setChosen, setDayNight, suspendTick, syncDaybound, withFused } from './rules/resolve';
export { addCost, addDelayed, aiType, amt, answerDecision, ask, bannerCounters, becomeMonarch, capUntap, castNowStep, chooseTargetsForCopy, continueRes, costText, emitTargeted, fusedDef, gyCardTypes, hooksReady, monarchTrig, onBf, pathScry, phaseOut, refCards, refPlayers, runSub, scanBecameTapped, setChosen, setDayNight, suspendCard, syncDaybound, typeOptions, withFused } from './rules/resolve';
export type { ActOpts, CastOpts } from './rules/cast';
export type { TCtx } from './rules/targeting';
export type { PayOpts, Payment, Spend } from './rules/mana';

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
    const persistR = p.b4gPersistRT === g.turn || p.battlefield.some(c => (def(c).statics ?? []).some(st => st.k === 'manaPersistColor' && st.color === 'R'));
    const persistReds = persistR ? p.pool.filter(u => { const b = u.split('@')[0]; return b === 'R' || b.split('|').includes('R'); }) : [];
    const keep = ['blockers', 'firstStrike', 'damage'].includes(s) ? Math.min(p.fireMana ?? 0, p.pool.filter(u => u === 'R').length) : 0;
    const kept = p.keepT === g.turn ? p.pool.filter(u => u.endsWith('@keep')) : [];
    const eotKept = p.ventEot === g.turn && s !== 'cleanup' && s !== 'untap' ? p.pool.filter(u => u.endsWith('@eot')) : [];
    p.pool = Array(keep).fill('R'); if (keep) p.fireMana = keep; else delete p.fireMana; p.pool.push(...kept); p.pool.push(...eotKept);
    if (persistReds.length) { p.pool.push(...persistReds); log(g, `${p.name} doesn't lose unspent red mana.`); }
    const lost = before - p.pool.length;
    if (lost > 0 && p.battlefield.some(c => CARDS[c.id]?.statics?.some(st => st.k === 'manaPersist'))) { for (let i = 0; i < lost; i++) p.pool.push('C'); log(g, `${p.name}'s unspent mana becomes colorless.`); }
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
    case 'end': fireDelayed(g, 'endStep'); emit(g, 'endStep', { player: g.active }); if (g.monarch === g.active) monarchTrig(g, g.active, 'the monarch draws a card', [{ op: 'draw', n: 1, pl: 'you' }]); break;
    case 'cleanup': cleanupBoard(g); leaveCleanup(g); return;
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

// ---------------- combat ----------------
export const canAttack = (g: Game, c: Card, ignoreStep = false) => !g.players.some(q => q.b4gNoAtkT === g.turn) && (ignoreStep || (g.step === 'attackers' && g.awaiting === 'attack')) && c.owner === g.active && isType(c, 'Creature') && !hasKw(c, 'defender') && !hasKw(c, '_cantattack') && !c.tapped && (!c.sick || hasKw(c, 'haste')) && c.attacking === undefined;
const mustAttack = (c: Card) => c.kardurBy !== undefined || !!def(c).mustAttack || hasKw(c, '_mustattack') || isGoaded(G_.G!, c) || !!(c.mustAtk && c.mustAtk.t >= G_.G!.turn) || (!!def(c).statics?.some(s => s.k === 'atkMostLife') && !G_.G!.players[ctl(c)].battlefield.some(x => def(x).name === 'Silver Surfer, Galactus\'s Herald'));
/** The player this creature is required to attack, if any (Silver Surfer, Galactus). */
function mustVs(g: Game, c: Card): number | undefined {
  if (c.mustAtk && c.mustAtk.t >= g.turn && !g.players[c.mustAtk.pid].lost) return c.mustAtk.pid;
  if (def(c).statics?.some(s => s.k === 'atkMostLife') && !g.players[ctl(c)].battlefield.some(x => def(x).name === "Silver Surfer, Galactus's Herald")) { const os = opponents(g, ctl(c)); const m = Math.max(...os.map(o => o.life)); return os.find(o => o.life === m && !atkBlocked(g, c, o.id))?.id; }
  return undefined;
}
/** Attack restrictions against a player (vow counters, Queen Mother Ramonda, Willie Lumpkin). */
export function atkBlocked(g: Game, c: Card, def0: number): string | null {
  if (ctr(c, 'vow') > 0 && c.vowVs === def0) return 'vow counter';
  if (def(c).noAtkOwner && (c.realOwner ?? c.owner) === def0) return `can't attack its owner`;
  if (g.monarch === def0 && power(g, c) <= 2 && g.players[def0].battlefield.some(x => def(x).statics?.some(s => s.k === 'ramonda'))) return 'Queen Mother Ramonda';
  if (g.players[ctl(c)].noAtkVs?.some(r => r.pid === def0 && g.turn <= r.t)) return 'Willie Lumpkin';
  if (def(c).noReattack && c.atkHist?.turn === g.turn && c.atkHist.pids.includes(def0)) return 'already attacked that player this turn';
  if (def(c).atkUnlessDef && !g.players[def0].battlefield.some(x => matches(g, x, def(c).atkUnlessDef, ctl(c)))) return 'defending player does not control the required permanent';
  for (const s of g.players[def0].battlefield) for (const st of def(s).statics ?? []) {
    if (st.k === 'cantAtkYou' && matches(g, c, st.f, def0, s.uid)) {
      if (st.eriette && !g.players.some(q => q.battlefield.some(a => a.attachedTo === c.uid && subtypes(def(a)).includes('Aura') && ctl(a) === def0))) continue;
      return def(s).name;
    }
  }
  return null;
}
/** Planeswalker attack restrictions: "can't be attacked" (The Aetherspark) and "no more than one creature can attack ~ each combat" (The Eternal Wanderer). */
export function canBeAttackedPw(g: Game, w: Card): boolean {
  if ((def(w).sub ?? subtypes(def(w))).includes('Jace') && g.players[g.active]?.noAtkJace?.some(r => r.by === ctl(w) && r.turn === g.turn)) return false;
  for (const st of def(w).statics ?? []) {
    if (st.k === 'cantBeAttacked' && (!st.cond || condOk(g, ctl(w), st.cond, w))) return false;
    if (st.k === 'atkLimit1' && attackers(g).some(a => a.atkPw === w.uid)) return false;
  }
  return true;
}
type AtkDecl = { uid: number; defender: number; pw?: number };
/** Attack tax (Propaganda / Ghostly Prison {2}, Sphere of Safety {1} per enchantment) the defender charges for `c` attacking them. */
export function attackTax(g: Game, c: Card, d: Player): number {
  let n = 0;
  n += 2 * d.battlefield.filter(x => def(x).statics?.some(s => s.k === 'propaganda')).length;
  const sph = d.battlefield.filter(x => (def(x).statics ?? []).some(s => s.k === 'sphereSafety')).length;
  if (sph) n += sph * d.battlefield.filter(x => isType(x, 'Enchantment')).length;
  return n;
}
/** Human attack declaration waiting on per-creature attack-tax choices. */
interface AtkTaxPending { pid: number; list: AtkDecl[]; queue: { uid: number; n: number; vs: string }[]; pay: Record<number, boolean> }
const atkTaxPend = new WeakMap<Game, AtkTaxPending>();
function askAtkTax(g: Game) {
  const P = atkTaxPend.get(g)!; const q = P.queue[0]; const c = findCard(g, q.uid);
  g.decision = { key: `atkTax:${q.uid}`, pid: P.pid, kind: 'may', src: c?.id, text: `${c ? nm(c) : 'This creature'} attacks ${q.vs}: pay {${q.n}}? If you don't pay, it doesn't attack.` };
}
export function declareAttackers(g: Game, pid: number, list: AtkDecl[]) {
  if (g.active !== pid || g.awaiting !== 'attack') return false;
  // A human attacker chooses, for each creature, whether to pay the attack tax; unpaid creatures can't attack.
  G_.G = g;
  if (g.players[pid].human && !atkTaxPend.has(g)) {
    const queue: AtkTaxPending['queue'] = []; const opp = opponents(g, pid);
    for (const { uid, defender } of list) {
      const c = g.players[pid].battlefield.find(x => x.uid === uid); let d = g.players[defender];
      if (!c || !canAttack(g, c) || !d || d.lost || defender === pid) continue;
      if (goadBy(g, c) !== undefined && defender === goadBy(g, c)) { const alt = opp.find(o => o.id !== goadBy(g, c)); if (alt) d = alt; }
      { const mv = mustVs(g, c); if (mv !== undefined && mv !== d.id) d = g.players[mv]; }
      if (atkBlocked(g, c, d.id)) continue;
      const n = attackTax(g, c, d); if (!n || !planPayment(g.players[pid], { generic: n })) continue;
      // "attacks if able" requirements must pay if able
      if (mustAttack(c)) continue;
      queue.push({ uid, n, vs: d.name });
    }
    if (queue.length) { atkTaxPend.set(g, { pid, list, queue, pay: {} }); askAtkTax(g); return true; }
  }
  return declareAttackers0(g, pid, list);
}
function declareAttackers0(g: Game, pid: number, list: AtkDecl[]) {
  if (list.some(l => { const x = g.players[pid].battlefield.find(c => c.uid === l.uid); return !!x && def(x).noAtkAlone; }) && list.length < 2) return false;
  const p = g.players[pid]; const opp = opponents(g, pid);
  G_.G = g; for (const c of p.battlefield) if (mustAttack(c) && canAttack(g, c) && !list.some(l => l.uid === c.uid) && opp.length) {
    const ok = opp.filter(o => (goadBy(g, c) === undefined || o.id !== goadBy(g, c)) && !atkBlocked(g, c, o.id)); const mv = mustVs(g, c); if (!ok.length && opp.every(o => atkBlocked(g, c, o.id))) continue; list = [...list, { uid: c.uid, defender: mv ?? (ok.length ? ok : opp).sort((a, b) => a.life - b.life)[0].id }];
  }
  let atkMaxAll = Infinity; for (const src of liveSources(g)) for (const st of def(src).statics ?? []) if (st.k === 'atkMaxAll') atkMaxAll = Math.min(atkMaxAll, st.n ?? 1);
  const atkMeMax = (pid2: number) => { let m = Infinity; for (const src of g.players[pid2].battlefield) for (const st of def(src).statics ?? []) if (st.k === 'atkMeMax') m = Math.min(m, st.n ?? 2); return m; };
  const attackedBefore = new Set(attackers(g).map(a => a.uid)); let declaredN = attackers(g).length; const toMe: Record<number, number> = {};
  for (const a of attackers(g)) if (a.attacking !== undefined && a.atkPw === undefined) toMe[a.attacking] = (toMe[a.attacking] ?? 0) + 1;
  for (const { uid, defender, pw } of list) {
    const c = p.battlefield.find(x => x.uid === uid); let d = g.players[defender];
    if (!c || !canAttack(g, c) || !d || d.lost || defender === pid) continue;
    if (goadBy(g, c) !== undefined && defender === goadBy(g, c)) { const alt = opp.find(o => o.id !== goadBy(g, c)); if (alt) d = alt; }
    { const mv = mustVs(g, c); if (mv !== undefined && mv !== d.id) d = g.players[mv]; }
    { const why = atkBlocked(g, c, d.id); if (why) { log(g, `${nm(c)} can't attack ${d.name} (${why}).`); continue; } }
    { const n = attackTax(g, c, d); if (n) { const tp = atkTaxPend.get(g); const declined = !!tp && tp.pid === pid && tp.pay[c.uid] === false; if (declined || !planPayment(p, { generic: n }) || !pay(g, p, { generic: n })) { log(g, `${nm(c)} can't attack ${d.name}: ${declined ? 'declined to pay' : "can't pay"} {${n}} (attack tax).`); continue; } log(g, `${p.name} pays {${n}} to attack ${d.name} with ${nm(c)}.`); } }
    // Kardur: attack a player other than Kardur's controller if able
    if (c.kardurBy !== undefined && d.id === c.kardurBy) { const alt = opp.find(o => o.id !== c.kardurBy && !atkBlocked(g, c, o.id)); if (alt) d = alt; }
    { const taxes = d.battlefield.flatMap(x => (def(x).statics ?? []).filter(s => s.k === 'taxAtkCtr')); if (taxes.length) { const ctrs = Object.values(c.counters ?? {}).reduce((a, b) => a + b, 0); if (ctrs > 0) { const cost = { generic: ctrs * taxes.length }; if (!planPayment(p, cost) || !pay(g, p, cost)) { log(g, `${nm(c)} can't attack ${d.name}: can't pay {${cost.generic}} (Nils).`); continue; } log(g, `${p.name} pays {${cost.generic}} to attack ${d.name} with ${nm(c)}.`); } } }
    let w = pw !== undefined ? d.battlefield.find(x => x.uid === pw && isType(x, 'Planeswalker')) : undefined;
    if (w && !canBeAttackedPw(g, w)) { log(g, `${nm(w)} can't be attacked (by more creatures) right now.`); w = undefined; }
    if (!attackedBefore.has(c.uid)) {
      if (declaredN >= atkMaxAll) { log(g, `${nm(c)} can't attack: no more than ${atkMaxAll === 1 ? 'one creature' : atkMaxAll + ' creatures'} can attack each combat.`); continue; }
      if (!w && (toMe[d.id] ?? 0) >= atkMeMax(d.id)) { log(g, `${nm(c)} can't attack ${d.name}: no more than ${atkMeMax(d.id)} creatures can attack them each combat.`); continue; }
      declaredN++; if (!w) toMe[d.id] = (toMe[d.id] ?? 0) + 1;
    }
    if (c.atkHist?.turn !== g.turn) c.atkHist = { turn: g.turn, pids: [] }; if (!w && !c.atkHist!.pids.includes(d.id)) c.atkHist!.pids.push(d.id);
    c.attacking = d.id; c.atkT = g.turn; c.blockedBy = []; if (w) c.atkPw = w.uid; else delete c.atkPw; if (!hasKw(c, 'vigilance')) c.tapped = true;
    log(g, `${nm(c)} attacks ${w ? nm(w) + ` (${d.name})` : d.name}.`);
  }
  g.awaiting = null;
  const atk = attackers(g);
  { const A = ((p as Player & { b4gAtk?: { turn: number; uids: number[] } }).b4gAtk); (p as Player & { b4gAtk?: { turn: number; uids: number[] } }).b4gAtk = { turn: g.turn, uids: [...(A && A.turn === g.turn ? A.uids : []), ...atk.map(c => c.uid)] }; }
  if (atk.length) { p.atkPow = (p.atkPowT === g.turn ? (p.atkPow ?? 0) : 0) + atk.reduce((s, c) => s + power(g, c), 0); p.atkPowT = g.turn; }
  for (const c of atk) emit(g, 'attacks', { player: c.attacking }, c);
  { const A = (p.atkDefs ??= { turn: g.turn, defs: [] }); for (const a of atk) if (a.attacking !== undefined && !A.defs.includes(a.attacking)) A.defs.push(a.attacking); }
  if (atk.length) { for (const c of atk) c.atkTimes = (c.atkTimes ?? 0) + 1; p.atkN = (p.atkN ?? 0) + atk.length; p.atkOpps = [...new Set([...(p.atkOpps ?? []), ...atk.map(c => c.attacking!).filter(d => d !== pid)])]; emit(g, 'youAttack', { player: pid, amount: atk.length }); const bc = atk.filter(c => hasKw(c, 'battle cry')).length; if (bc) { for (const c of atk) { c.pp += bc; if (hasKw(c, 'battle cry')) c.pp -= 1; } if (atk.length > 1) log(g, `Battle cry: other attacking creatures get +${bc}/+0.`); } if (p.untapAtk === g.turn) { delete p.untapAtk; for (const c of creatures(p)) c.tapped = false; log(g, `${p.name} untaps each creature they control.`); } }
  for (const defId of [...new Set(atk.map(a => a.attacking).filter((x): x is number => x !== undefined))]) emit(g, 'attackPlayer', { player: pid, vs: defId, amount: atk.filter(a => a.attacking === defId).length });
  if (atk.length === 1) { const n = p.battlefield.filter(c => hasKw(c, 'exalted')).length; if (n) { atk[0].pp += n; atk[0].pt += n; log(g, `Exalted: ${nm(atk[0])} gets +${n}/+${n}.`); } }
  for (const c of atk) if (def(c).celebrant && c.exertedTurn !== g.turn) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'You may exert it. When you do, untap all other creatures you control and after this phase there is an additional combat phase.', effects: [{ op: 'script', kind: 'celebrant' } as Effect] }, event: { player: pid }, evCard: c });
  for (const c of atk) if (c.grilkaT === g.turn) { /* granted trigger is handled on combat damage */ }
  givePriority(g); return true;
}
const protBlocks = (b: Card, a: Card) => def(b).colors.some(k => hasKw(a, `protection from ${COLOR_WORD[k]}`)) || !!typalProtFrom(a, def(b));
const chosenProt = (g: Game, c: Card): import('./types').Color | undefined => {
  if (!hasKw(c, 'protection from chosen')) return undefined;
  if (c.chosenColor) return c.chosenColor as import('./types').Color;
  for (const q of g.players) for (const a of q.battlefield) if (a.attachedTo === c.uid && a.chosenColor) return a.chosenColor as import('./types').Color;
  return undefined;
};
export const canBlock = (g: Game, b: Card, a: Card) => blockReason(g, b, a) === null;
/** Why b can't block a (null if it can). Used by the UI to explain invalid drops. */
export function blockReason(g: Game, b: Card, a: Card): string | null {
  if (!isType(b, 'Creature')) return 'Only creatures can block';
  if (b.tapped) return 'Tapped creatures can\'t block';
  { const n = (b.blocking !== undefined ? 1 : 0) + (b.alsoBlocking?.length ?? 0); const cap = 1 + (def(b).extraBlock ?? 0) + g.players[ctl(b)].battlefield.reduce((t, x) => t + (def(x).statics ?? []).filter(st => st.k === 'extraBlockS').reduce((u, st) => u + (st.n ?? 1), 0), 0); if (n >= cap) return 'Already blocking'; }
  if (a.attacking !== b.owner) return 'Not attacking you';
  if (hasKw(b, '_cantblock')) return 'This creature can\'t block';
  if (cmc(def(b)) % 2 === 0 && opponents(g, ctl(b)).some(o => o.battlefield.some(x => (def(x).statics ?? []).some(st => st.k === 'oppNoEvenBlock')))) return 'Creatures with even mana values can\'t block';
  if (def(b).unleash && ctr(b, '+1/+1') > 0) return 'Unleash: can\'t block';
  if (isTypeOrSub(def(b), 'Coward') && isTypeOrSub(def(a), 'Warrior') && liveSources(g).some(s => def(s).statics?.some(st => st.k === 'cowardBlock'))) return 'Cowards can\'t block Warriors';
  if (hasKw(a, '_hasteonly') && !hasKw(b, 'haste')) return 'Can only be blocked by creatures with haste';
  if ((hasKw(a, '_noblockgtpow') || hasKw(a, 'skulk')) && power(g, b) > power(g, a)) return 'Can\'t be blocked by creatures with greater power';
  if (hasKw(a, '_noblockltpow') && power(g, b) < power(g, a)) return 'Can\'t be blocked by creatures with lesser power';
  if (hasKw(b, '_onlyblockflying') && !hasKw(a, 'flying')) return 'Can only block creatures with flying';
  if (hasKw(a, '_unblockable')) return 'Can\'t be blocked';
  if (a.noBlockByP?.t === g.turn && ctl(b) === a.noBlockByP.pid) return `Can't be blocked by creatures ${g.players[a.noBlockByP.pid].name} controls`;
  if (protBlocks(b, a)) return 'Protection: can\'t be blocked by that color';
  if (!def(b).colors.length && hasKw(a, 'protection from colorless')) return 'Protection from colorless';
  if (a.noBlockColorT?.t === g.turn && def(b).colors.includes(a.noBlockColorT.color as never)) return "Can't be blocked by creatures of that color";
  { const col = chosenProt(g, b); if (col && def(a).colors.includes(col as never)) return 'Protection from the chosen color'; }
  if (hasKw(a, 'protection from creatures') && isType(b, 'Creature')) return 'Protection from creatures';
  if (hasKw(b, 'protection from creatures') && isType(a, 'Creature')) return 'Protection from creatures';
  if (hasKw(a, 'protection from multicolored') && def(b).colors.length >= 2) return 'Protection from multicolored';
  if (hasKw(b, 'protection from multicolored') && def(a).colors.length >= 2) return 'Protection from multicolored';
  if (typalProtFrom(b, def(a))) return typalProtFrom(b, def(a))!;
  if (protTypeHit(g, ctl(a), def(b), true)) return 'Protection from that card type';
  if (hasKw(a, 'flying') && !hasKw(b, 'flying') && !hasKw(b, 'reach')) return 'Flying: needs a blocker with flying or reach';
  if (hasKw(a, 'shadow') !== hasKw(b, 'shadow')) return hasKw(a, 'shadow') ? 'Shadow: only creatures with shadow can block it' : 'Creatures with shadow can only block shadow';
  if (hasKw(a, 'horsemanship') && !hasKw(b, 'horsemanship')) return 'Horsemanship: needs a blocker with horsemanship';
  if (hasKw(a, 'fear') && !isType(b, 'Artifact') && !def(b).colors.includes('B')) return 'Fear: only artifact or black creatures can block it';
  if (hasKw(a, 'intimidate') && !isType(b, 'Artifact') && !def(b).colors.some(k => def(a).colors.includes(k))) return 'Intimidate: only artifact creatures or creatures sharing a color can block it';
  for (const [w, t] of [['plainswalk', 'Plains'], ['islandwalk', 'Island'], ['swampwalk', 'Swamp'], ['mountainwalk', 'Mountain'], ['forestwalk', 'Forest']] as const) if (hasKw(a, w) && g.players[b.owner].battlefield.some(x => isTypeOrSub(def(x), t))) return `${t[0] + t.slice(1).toLowerCase()}walk: you control a ${t}`;
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'cantBeBlockedBy' && staticApplies(g, st, src, a) && matches(g, b, st.spellF, ctl(src))) return "Can't be blocked by creatures like this";
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'blockMax1' && staticApplies(g, st, src, a) && (a.blockedBy?.length ?? 0) >= 1) return "Can't be blocked by more than one creature";
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'blockOnlyBy' && staticApplies(g, st, src, a) && !matches(g, b, st.spellF, ctl(src))) return "Can only be blocked by certain creatures";
  for (const p of g.players) for (const src of p.battlefield) for (const st of def(src).statics ?? []) if (st.k === 'blockMin2' && staticApplies(g, st, src, a) && (a.blockedBy?.length ?? 0) < 1) return "Can't be blocked except by two or more creatures";
  if (hasPStatic(g, g.players.map(q => q.id), 'goadedCantBlock') && goadBy(g, b) !== undefined) return "Goaded creatures can't block";
  for (const src of g.players[ctl(a)].battlefield) if ((def(src).statics ?? []).some(st => st.k === 'lambholt') && power(g, b) < power(g, src)) return `Can't be blocked by creatures with power less than ${nm(src)}'s power`;
  if (power(g, a) <= 2 && power(g, b) >= 3 && g.players[ctl(a)].battlefield.some(src => (def(src).statics ?? []).some(st => st.k === 'delneyBlock'))) return "Can't be blocked by creatures with power 3 or greater";
  return null;
}
/** Attackers in a planned block (blocker uid -> attacker uid) that have menace but exactly one blocker; those blocks would be dropped. */
export function menaceShort(g: Game, plan: Record<number, number>): number[] {
  const n: Record<number, number> = {}; for (const a of Object.values(plan)) n[a] = (n[a] ?? 0) + 1;
  return Object.entries(n).filter(([a, k]) => k === 1 && hasKw(findCard(g, +a)!, 'menace')).map(([a]) => +a);
}
export const defenders = (g: Game) => [...new Set(attackers(g).map(a => a.attacking!))].filter(p => !g.players[p].lost);
export function declareBlockers(g: Game, defender: number, list: { blocker: number; attacker: number }[]) {
  if (g.awaiting !== 'block' || g.blockersDone.includes(defender)) return false;
  if (list.some(l => { const x = g.players[defender].battlefield.find(c => c.uid === l.blocker); return !!x && def(x).noBlockAlone; }) && new Set(list.map(l => l.blocker)).size < 2) return false;
  const p = g.players[defender];
  let blkMaxAll = Infinity; for (const src of liveSources(g)) for (const st of def(src).statics ?? []) if (st.k === 'blkMaxAll') blkMaxAll = Math.min(blkMaxAll, st.n ?? 1);
  const blockingUids = () => new Set(g.players.flatMap(q => q.battlefield).filter(x => x.blocking !== undefined).map(x => x.uid));
  for (const { blocker, attacker } of list) {
    const b = p.battlefield.find(x => x.uid === blocker); const a = attackers(g).find(x => x.uid === attacker);
    if (!b || !a || !canBlock(g, b, a)) continue;
    if (b.blocking === undefined && blockingUids().size >= blkMaxAll) { log(g, `${nm(b)} can't block: no more than ${blkMaxAll === 1 ? 'one creature' : blkMaxAll + ' creatures'} can block each combat.`); continue; }
    if (b.blocking !== undefined) (b.alsoBlocking ??= []).push(a.uid); else b.blocking = a.uid;
    a.blockedBy!.push(b.uid);
  }
  for (const a of attackers(g)) if (a.attacking === defender && (def(a).mustBlock || hasKw(a, '_mustblock')) && !a.blockedBy?.length) {
    const spare = p.battlefield.find(x => canBlock(g, x, a));
    if (spare) { if (spare.blocking !== undefined) (spare.alsoBlocking ??= []).push(a.uid); else spare.blocking = a.uid; a.blockedBy!.push(spare.uid); }
  }
  for (const a of attackers(g)) if (a.attacking === defender && hasKw(a, 'menace') && a.blockedBy!.length === 1) { // menace: needs 2+ blockers
    const b = findCard(g, a.blockedBy![0]); if (b) delete b.blocking; a.blockedBy = [];
  }
  for (const a of attackers(g)) if (a.attacking === defender) {
    for (const u of a.blockedBy!) { const b = findCard(g, u)!; log(g, `${nm(b)} blocks ${nm(a)}.`); emit(g, 'blocks', { player: defender }, b, a); }
    if (a.blockedBy!.length) {
      emit(g, 'blocked', { player: g.active }, a);
      for (const u of a.blockedBy!) { const b = findCard(g, u)!; emit(g, 'blockedBy', { player: g.active }, a, b); }
    } else emit(g, 'unblocked', { player: defender }, a);
  }
  g.blockersDone.push(defender); maybeFinishBlocks(g); return true;
}

// Internal helpers used by the rule modules (rules/*.ts).
export {
  COLORS, COLOR_WORD, FACE_DOWN_RULES, FACE_DOWN_VIEW, G_, LAND_TYPES, MONARCH_SRC, acted, addTempRepl, anyFlash, applyControlAura, applyLeylineLuck, applyReplacements, askAtkTax, atkTaxPend, bloodletterMul, canTapNow, chosenProt, cmdAnswer, cmdHLToCommand, cmdHandLibResolve, cmdHandLibScan, cmdZoneOf, declareAttackers0, devotionTo, engineHooks, expandManaSym, findAny, flashSpellOk, frontDef, givePriority, hideMorphSpell, inst, leaveCleanup, leftKey, lifeLocked, lose, manaMult, manaTag, manifestCard, nextLeyline, oppIds, partyCount, payPlan, planTokenEventFull, protTypeHit, scriptRunners, sharesCreatureType, strikesFirst, symColors0, toGraveyardOrCommand, tokEnter, tokLeave, toxicN, typalProtFrom, valgavothExile, valueOf,
};
export type {
  ActAbility, Amt, CE, CEFx, Card, CardDef, Color, Cond, Cost, Decision, Effect, Filter, Game, GameEvent, ManaAbility, ManaSym, Modes, PRef, Pending, Player, Ref, ResCtx, StackItem, TSlot, Target, TargetSpec, TokenSpec, TriggerDef, Watch, Zone,
};
