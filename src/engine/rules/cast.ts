import { p3aApplyCastChoices, p3aDefilerMax } from './cast-choices';
import { p4bAnyGyOk, p4bAirbendOk, p4bHandsOnly } from './p4b';
import type { P3aPlan } from './cast-choices';
import { AI, CARDS, COLORS, FACE_DOWN_RULES, acted, addCounters, amt, answerDecision, anyFlash, attackers, canTapNow, cmc, condOk, continueRes, costOf, creatures, ctl, ctlCommander, ctr, def, describeTarget, discardCard, emit, emitTargeted, enter, exileCard, findCard, flashSpellOk, flipFace, frontDef, frontFace, hasKw, hasPStatic, hideMorphSpell, hooksReady, isCommander, isPermanentCard, isType, isTypeOrSub, layer, liveSources, locate, log, loseLife, matches, moveCard, nm, oppIds, opponents, overloadId, pathScry, pay, payPlan, planPayment, power, putInGy, sacrifice, slotOf, slotTargets, slotsFillable, subtypes, toughness, validSlot, withFused } from '../engine';
import { recordMove } from './zone-events';
import { poolPop, provIs } from './mana-prov';
import type { ActAbility, Card, CardDef, Cost, Effect, Filter, Game, Modes, PRef, Payment, Pending, Player, Ref, StackItem, TCtx, TSlot, Target, TriggerDef } from '../engine';

// ---------------- casting & abilities ----------------
export const isMain = (g: Game) => g.step === 'main1' || g.step === 'main2';
/** Loyalty abilities of this walker may be activated at instant speed (Wandering Emperor, Teferi emblems). */
export const pwInstant = (g: Game, c: Card) => hasPStatic(g, [ctl(c)], 'pwInstant', (st, s) => st.who === 'all' || s === c);
export const sorceryTiming = (g: Game, pid: number) => g.active === pid && isMain(g) && g.stack.length === 0 && !g.awaiting;
export const hasPriority = (g: Game, pid: number) => g.started && g.winner === null && g.priority === pid && !g.choice && !g.awaiting && !g.decision && !g.res;
const maxLands = (g: Game, p: Player) => 1 + (p.extraLands ?? 0) + g.players.reduce((s, q) => s + q.battlefield.filter(c => (def(c).statics ?? []).some(st => st.k === 'extraLandAll')).length, 0) + p.battlefield.reduce((s, c) => s + (def(c).statics ?? []).reduce((t, x) => t + (x.k === 'noMaxHand' && (x.n ?? 0) < 0 ? -(x.n as number) : 0), 0), 0);
/** Retrace, including Six: during your turn, nonland permanent cards in your graveyard have retrace. */
function hasRetrace(g: Game, pid: number, c: Card, d: CardDef): boolean { if (d.retrace) return true; if (g.active !== pid || !isPermanentCard(d) || d.types.includes('Land')) return false; return g.players[pid].battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'sixRetrace')); }
export function canPlayLand(g: Game, pid: number, c: Card, back = false): boolean {
  const p = g.players[pid];
  if (back) { const f = frontDef(c); if (!f?.mdfc || !f.back?.types.includes('Land') || c.face) return false; return withBack(c, () => canPlayLand(g, pid, c)); }
  const topLand = p.library.length > 0 && p.library[p.library.length - 1] === c && p.battlefield.some(s => def(s).statics?.some(st => st.k === 'topPlayLand' && (!st.spellF || matches(g, c, st.spellF, pid)) && (!st.cond || condOk(g, pid, st.cond, s))));
  return hasPriority(g, pid) && sorceryTiming(g, pid) && (p.landsPlayed ?? 0) < maxLands(g, p) && isType(c, 'Land') && (p.hand.includes(c) || topLand || ((!!c.mayPlay && (c.owner === pid || c.playBy === pid) && p.exile.includes(c)) || evendoPlayOk(g, pid, c) || valgavothPlayOk(g, pid, c)) || (p.graveyard.includes(c) && (p.battlefield.some(x => def(x).landsFromGy) || (muldrothaOn(g, pid) && muldrothaFreeTypes(g, pid).includes('Land')))));
}
export function playLand(g: Game, pid: number, uid: number, back = false) {
  const p = g.players[pid]; const top = p.library.length ? p.library[p.library.length - 1] : undefined;
  const c = [...p.hand, ...p.exile, ...p.graveyard, ...(top ? [top] : [])].find(x => x.uid === uid); if (!c || !canPlayLand(g, pid, c, back)) return false;
  if (back) flipFace(c); const fromEx = p.exile.includes(c); const fromLib = p.library[p.library.length - 1] === c;
  p.hand = p.hand.filter(x => x !== c); p.exile = p.exile.filter(x => x !== c); p.graveyard = p.graveyard.filter(x => x !== c); if (fromLib) p.library.pop(); delete c.mayPlay; delete c.playBy; delete c.playFree; delete c.anyMana; if (fromEx) emit(g, 'playExile', { player: pid }, c);
  recordMove(g, { card: c, from: fromEx ? 'exile' : fromLib ? 'library' : p.graveyard.includes(c) ? 'graveyard' : 'hand', to: 'battlefield', ctlAfter: pid, played: true });
  p.landPlayed = true; p.landsPlayed = (p.landsPlayed ?? 0) + 1; if (p.graveyard.includes(c) && muldrothaOn(g, pid)) markMuldrotha(g, pid, c); log(g, `${p.name} plays ${nm(c)}.`); enter(g, c, pid, {}); emit(g, 'landPlayed', { player: pid }, c); acted(g); return true;
}
/** Foretell (special action, your turn): pay {2}, exile it face down; cast it on a later turn for its foretell cost. */
export function canForetell(g: Game, pid: number, c: Card): boolean { const p = g.players[pid]; return !!frontDef(c)?.foretell && !c.face && g.active === pid && hasPriority(g, pid) && p.hand.includes(c) && !!planPayment(p, { generic: 2 }); }
export function foretell(g: Game, pid: number, uid: number): boolean {
  const p = g.players[pid]; const c = p.hand.find(x => x.uid === uid); if (!c || !canForetell(g, pid, c)) return false;
  const plan = planPayment(p, { generic: 2 }); if (!plan) return false; payPlan(g, p, plan);
  p.hand = p.hand.filter(x => x !== c); p.exile.push(c); c.foretold = g.turn; log(g, `${p.name} foretells a card.`); acted(g); return true;
}
/** Plot (special action, as a sorcery): pay the plot cost, exile it; you may cast it as a sorcery on a later turn without paying its mana cost. */
export function canPlot(g: Game, pid: number, c: Card): boolean {
  const p = g.players[pid]; const d = frontDef(c);
  return !!d?.plot && !c.face && g.active === pid && hasPriority(g, pid) && p.hand.includes(c) && sorceryTiming(g, pid) && !!planPayment(p, d.plot);
}
export function plot(g: Game, pid: number, uid: number): boolean {
  const p = g.players[pid]; const c = p.hand.find(x => x.uid === uid); if (!c || !canPlot(g, pid, c)) return false;
  const cost = frontDef(c)!.plot!; const plan = planPayment(p, cost); if (!plan) return false; payPlan(g, p, plan);
  p.hand = p.hand.filter(x => x !== c); p.exile.push(c); c.plotted = g.turn; log(g, `${p.name} plots ${nm(c)}.`); acted(g); return true;
}
export const instantSpeed = (d: CardDef) => d.types.includes('Instant') || !!d.keywords?.includes('flash');
/** All target slots of a spell (modal spells: every mode's slots, globally indexed). */
/** Into the Flood Maw: if the gift was promised, target a nonland permanent an opponent controls instead of a creature. */
export function spellSlotsGift(d: CardDef, gift: boolean): TSlot[] { const s = spellSlots(d); return gift && d.giftTslots ? d.giftTslots : s; }
/** Batch 4g: slots for a cast, honoring gift and kicker-dependent targets. */
export function spellSlotsCast(d: CardDef, gift: boolean, kicked: boolean): TSlot[] { return kicked && d.kickerTslots ? d.kickerTslots : spellSlotsGift(d, gift); }
/** Phase 3d: a bestowed spell is an Aura spell with enchant creature. */
export const P3D_BESTOW_SLOT: TSlot = { who: 'perm', f: { types: ['Creature'] } };
export function spellSlots(d: CardDef): TSlot[] { if (d.spell?.modes) return d.spell.modes.list.flatMap(m => m.tslots ?? []); if (d.aura && isPermanentCard(d)) return [d.aura]; return d.spell?.tslots ?? (d.spell?.target ? [slotOf(d.spell.target)] : []); }
export function modeRange(m: Modes, i: number): number[] { let o = 0; for (let j = 0; j < i; j++) o += m.list[j].tslots?.length ?? 0; return Array.from({ length: m.list[i].tslots?.length ?? 0 }, (_, k) => o + k); }
/** Where a card can be cast from right now. */
/** A permanent you control lets you cast this spell from the top of your library. */
export function topCastable(g: Game, pid: number, c: Card): boolean {
  const p = g.players[pid]; if (p.library[p.library.length - 1] !== c) return false;
  if (p.battlefield.some(s => def(s).covenTopCast) && isType(c, 'Creature') && condOk(g, pid, { k: 'coven' })) return true;
  return p.battlefield.some(s => def(s).statics?.some(st => st.k === 'topCast' && matches(g, c, st.spellF, pid) && (!st.cond || condOk(g, pid, st.cond, s))));
}
/** You may look at the top card of your library (Emperor Mihail II). */
export const topLook = (g: Game, pid: number) => g.players[pid].battlefield.some(s => def(s).statics?.some(st => st.k === 'topLook' && (!st.cond || condOk(g, pid, st.cond, s))));
export const omniOn = (g: Game, pid: number) => g.players[pid].battlefield.some(s => def(s).statics?.some(st => st.k === 'omni'));
export function escapeOf(g: Game, c: Card): { cost: Cost; n: number } | undefined {
  const d = def(c);
  if (d.escape) return d.escape;
  if (isType(c, 'Land')) return undefined;
  const owner = c.owner;
  const loc = locate(g, c.uid);
  if (loc && loc.zone !== 'graveyard') return undefined;
  if (!g.players[owner]?.graveyard.includes(c) && !(loc && loc.zone === 'graveyard')) return undefined;
  if (g.players[owner].battlefield.some(s => def(s).gyEscape)) return { cost: { ...d.cost }, n: 3 };
  return undefined;
}
export function castZone(g: Game, pid: number, c: Card, p4bGy = false): 'hand' | 'command' | 'flashback' | 'exile' | 'graveyard' | 'mayhem' | 'library' | null {
  const p = g.players[pid];
  if (p.hand.includes(c)) return 'hand'; if (p.command.includes(c)) return 'command';
  if (topCastable(g, pid, c)) return 'library';
  if (c.owner === pid && p.exile.includes(c) && (c.onAdv || (c.foretold !== undefined && c.foretold < g.turn && !!frontDef(c)?.foretell) || (c.plotted !== undefined && c.plotted < g.turn))) return 'exile';
  if (c.mayPlay && c.mayPlay >= g.turn && p.exile.includes(c) && !(c.warpAfter !== undefined && c.warpAfter >= g.turn)) return 'exile';
  if (evendoPlayOk(g, pid, c)) return 'exile';
  if (valgavothPlayOk(g, pid, c)) return 'exile';
  if (p4bAirbendOk(g, pid, c)) return 'exile'; // Phase 4b: airbend
  if (p.graveyard.includes(c) && def(c).gyDiscard && !c.mayPlay && p.hand.length) return 'graveyard';
  if (!p.graveyard.includes(c) && p4bAnyGyOk(g, pid, c)) return 'graveyard'; // Phase 4b: The Great Work — any graveyard
  if (p4bGy && p.graveyard.includes(c) && p4bAnyGyOk(g, pid, c)) return 'graveyard'; // Phase 4b: choose The Great Work's permission over flashback etc.
  if (p.graveyard.includes(c)) return def(c).flashback || def(c).harmonize || def(c).jumpStart || (c.fbT === g.turn && !def(c).noMana) ? 'flashback' : def(c).mayhem && c.discarded === g.turn ? 'mayhem' : (def(c).aftermath || hasRetrace(g, pid, c, def(c)) || def(c).escape || escapeOf(g, c) || c.mayPlay || muldrothaCastOk(g, pid, c) || broodshipCastOk(g, pid, c) || chainerCastOk(g, pid, c) || p.gyCastT === g.turn || (def(c).gyCast === 'zombie' && p.battlefield.some(x => isTypeOrSub(def(x), 'Zombie'))) || p4bAnyGyOk(g, pid, c)) ? 'graveyard' : null;
  return null;
}
export interface CastOpts { /** Phase 4b: cast from your graveyard with The Great Work's permission (mana cost) instead of flashback or another graveyard permission */ p4bGy?: boolean; /** Phase 3d: pay the extra cost to cast with conditional flash */ p3dFlashPay?: boolean; /** Phase 3a: hand cards exiled to the pitch additional cost (March cycle); omitted = auto */ p3aPitch?: number[]; /** Phase 3a: Defiler life payments; omitted = auto */ p3aDefiler?: number; /** Phase 3a: colored pips paid with 2 life each (K'rrik); omitted = auto */ p3aLifePips?: number; dash?: boolean; offspring?: boolean; buyback?: boolean; madness?: boolean; miracle?: boolean; entwine?: boolean; spectacle?: boolean; blitz?: boolean; freerunning?: boolean; emerge?: boolean; bargain?: boolean; casualty?: number; conspire?: number[]; splice?: number[]; /** Gift a card: false = don't promise; number = opponent who receives it */ gift?: number | false;  /** cast face down for {3} */ morph?: boolean; plot?: boolean; awaken?: boolean; prototype?: boolean; /** cast for its impending cost */ impending?: boolean; /** cast for its overload cost */ overload?: boolean; /** cast without paying its mana cost (if you control a commander) */ free?: boolean; /** Omniscience: cast from hand without paying its mana cost */ omni?: boolean; /** cast for its surge cost */ surge?: boolean; /** Louisoix's Sacrifice: pay {2} instead of sacrificing */ orPay?: boolean; evoke?: boolean; webSling?: boolean; webRet?: number; harmTap?: number; /** cast the back face (modal DFC, Adventure, split half, or aftermath) */ back?: boolean; /** Fuse: cast both halves of a split card from hand */ fuse?: boolean; sneak?: boolean; sneakRet?: number; teamwork?: boolean | number[]; warp?: boolean; sacs?: number[]; discards?: number[]; targets?: (Target | undefined)[]; modes?: number[]; x?: number; kicked?: boolean; blightPaid?: boolean; blightUids?: number[]; flashback?: boolean; /** exile cards from hand rather than pay mana (Commandeer) */ exileAlt?: boolean; /** pay the card's alternative cost rather than its mana cost */ useAlt?: boolean; door?: number; replicate?: number; squad?: number; bestow?: boolean; /** Prefer these mana sources when paying this spell. */ prefer?: number[] }
const isTarget = (o: unknown): o is Target => !!o && typeof o === 'object' && ('player' in o || 'card' in o || 'stack' in o);
function modesOk(g: Game, pid: number, m: Modes, x: TCtx) { const n = m.list.filter(md => slotsFillable(g, pid, md.tslots, x)).length; return m.repeat ? n >= 1 : n >= m.min; }
const wardCost = (g: Game, pid: number, ts: (Target | undefined)[]) => ts.reduce((s, t) => { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; return s + (c && ctl(c) !== pid ? def(c).ward ?? 0 : 0); }, 0);
const wardLifeCost = (g: Game, pid: number, ts: (Target | undefined)[]) => ts.reduce((s, t) => { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; return s + (c && ctl(c) !== pid ? def(c).wardLife ?? 0 : 0); }, 0);
/** Ward—Blight amounts on opponent-controlled targets, in target order. */
export function wardBlightAmounts(g: Game, pid: number, ts: (Target | undefined)[]): number[] {
  return ts.flatMap(t => { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; const n = c && ctl(c) !== pid ? def(c).wardBlight ?? 0 : 0; return n > 0 ? [n] : []; });
}
function wardTargets(g: Game, pid: number, ts: (Target | undefined)[]): Card[] {
  return ts.map(t => t?.card !== undefined ? findCard(g, t.card) : undefined).filter((c): c is Card => !!c && ctl(c) !== pid);
}
function wardExtras(g: Game, pid: number, ts: (Target | undefined)[]) {
  let discard = 0, exileGy = 0; const sac: Filter[] = [];
  for (const c of wardTargets(g, pid, ts)) { const d = def(c); if (d.wardDiscard) discard += d.wardDiscard; if (d.wardExileGy) exileGy += d.wardExileGy; if (d.wardSac) sac.push(d.wardSac); }
  return { discard, exileGy, sac };
}
function bargainCands(g: Game, pid: number, avoid?: Card) {
  return g.players[pid].battlefield.filter(c => c !== avoid && (c.token || isType(c, 'Artifact') || isType(c, 'Enchantment')));
}
function assistMana(g: Game, pid: number) {
  return g.players.filter(q => q.id !== pid && !q.lost).reduce((s, q) => s + q.pool.length, 0);
}
function payWardExtra(g: Game, pid: number, w: number, wL: number, we: { discard: number; exileGy: number; sac: Filter[] }) {
  const p = g.players[pid];
  if (w || wL) { if (!pay(g, p, { generic: w, life: wL })) return false; }
  if (we.discard && p.hand.length < we.discard) return false;
  if (we.exileGy && p.graveyard.length < we.exileGy) return false;
  for (const f of we.sac) if (!p.battlefield.some(c => matches(g, c, f, pid))) return false;
  if (we.discard) { for (const q of [...p.hand].slice(0, we.discard)) discardCard(g, q); }
  if (we.exileGy) { for (const x of [...p.graveyard].slice(0, we.exileGy)) { p.graveyard = p.graveyard.filter(y => y !== x); p.exile.push(x); emit(g, 'leaveGy', { player: pid, from: 'graveyard' }, x); } }
  for (const f of we.sac) { const cand = p.battlefield.filter(c => matches(g, c, f, pid)).sort((a,b)=>valueOf(g,a)-valueOf(g,b))[0]; if (cand) sacrifice(g, cand); }
  return true;
}
function takeAssist(g: Game, pid: number, n: number) {
  let left = n;
  for (const q of g.players) {
    if (q.id === pid || q.lost || left <= 0) continue;
    while (left > 0 && q.pool.length) { poolPop(q); left--; }
  }
  if (n - left > 0) log(g, `Assist: other players pay {${n - left}}.`);
  return left === 0;
}

const PERM_TYPES = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Kindred', 'Land', 'Planeswalker'];
/** Chainer, Nightmare Adept: one creature spell from your graveyard this turn per activation. */
function chainerCastOk(g: Game, pid: number, c: Card): boolean { const ch = g.players[pid].chainer; return !!ch && ch.turn === g.turn && ch.n > 0 && g.players[pid].graveyard.includes(c) && isType(c, 'Creature'); }
function muldrothaOn(g: Game, pid: number): boolean {
  return g.active === pid && g.players[pid].battlefield.some(x => def(x).muldrotha);
}
function muldrothaFreeTypes(g: Game, pid: number): string[] {
  const used = g.players[pid].muldrothaTypes?.turn === g.turn ? g.players[pid].muldrothaTypes!.types : [];
  return PERM_TYPES.filter(t => !used.includes(t));
}
function broodOn(g: Game, pid: number): Card[] {
  return g.players[pid].battlefield.filter(x => def(x).broodship);
}
function broodshipUsed(g: Game, pid: number, uid: number): boolean {
  const u = g.players[pid].broodUsed;
  return !!u && u.turn === g.turn && u.uids.includes(uid);
}
/** Valgavoth, Terror Eater: during your turn you may play cards exiled with it. */
export function valgavothPlayOk(g: Game, pid: number, c: Card): boolean {
  if (g.active !== pid || c.exBy === undefined) return false;
  if (!g.players.some(q => q.exile.includes(c))) return false;
  return g.players[pid].battlefield.some(x => x.uid === c.exBy && def(x).valgavothPlay && ctl(x) === pid);
}
export function evendoPlayOk(g: Game, pid: number, c: Card): boolean {
  const p = g.players[pid];
  return g.active === pid && p.exile.includes(c) && !!c.exBy && p.sacNontokenT === g.turn && p.battlefield.some(x => x.uid === c.exBy);
}
export function broodshipCastOk(g: Game, pid: number, c: Card): boolean {
  if (g.active !== pid || !g.players[pid].graveyard.includes(c)) return false;
  const d = def(c);
  if (isType(c, 'Land') || !d.types.some(ty => ['Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Battle'].includes(ty))) return false;
  if (!g.players[pid].battlefield.some(l => isType(l, 'Land'))) return false;
  return broodOn(g, pid).some(s => !broodshipUsed(g, pid, s.uid));
}
export function broodshipLandCands(g: Game, pid: number): Card[] {
  return g.players[pid].battlefield.filter(l => isType(l, 'Land'));
}
function markBroodship(g: Game, pid: number) {
  const src = broodOn(g, pid).find(s => !broodshipUsed(g, pid, s.uid));
  if (!src) return;
  const p = g.players[pid];
  if (p.broodUsed?.turn !== g.turn) p.broodUsed = { turn: g.turn, uids: [] };
  p.broodUsed!.uids.push(src.uid);
}

export function muldrothaTypesOf(c: { id: string }): string[] {
  return PERM_TYPES.filter(t => def(c).types.includes(t));
}
function muldrothaCastOk(g: Game, pid: number, c: Card): boolean {
  if (!muldrothaOn(g, pid) || !g.players[pid].graveyard.includes(c) || isType(c, 'Land')) return false;
  const free = muldrothaFreeTypes(g, pid);
  return muldrothaTypesOf(c).some(t => free.includes(t));
}
function markMuldrotha(g: Game, pid: number, c: Card) {
  const p = g.players[pid];
  if (p.muldrothaTypes?.turn !== g.turn) p.muldrothaTypes = { turn: g.turn, types: [] };
  const typ = muldrothaTypesOf(c).find(t => !p.muldrothaTypes!.types.includes(t));
  if (typ) p.muldrothaTypes!.types.push(typ);
}
/** Evoke cost printed on the card, granted by Ashling, or {0} plus an exile from hand. */
export function evokeCost(g: Game, pid: number, c: Card): Cost | undefined {
  const d = def(c);
  if (d.evoke) return d.evoke;
  if (d.evokeExile) return { generic: 0 };
  const z = g.players[pid].hand.includes(c) ? 'hand' : undefined;
  if (z === 'hand' && isPermanentCard(d) && isTypeOrSub(d, 'Elemental')) {
    const src = g.players[pid].battlefield.find(x => def(x).grantEvokeElem);
    if (src) return def(src).grantEvokeElem ?? { generic: 4 };
  }
  return undefined;
}
function pickBlightUid(g: Game, pid: number, avoid: number[] = []): number | undefined {
  const cs = creatures(g.players[pid]).filter(x => !avoid.includes(x.uid));
  if (!cs.length) return undefined;
  cs.sort((a, b) => (isCommander(g, a) ? 1 : 0) - (isCommander(g, b) ? 1 : 0) || toughness(g, a) - toughness(g, b) || (ctr(b, '-1/-1') - ctr(a, '-1/-1')));
  return cs[0].uid;
}
/** Put N -1/-1 counters on a creature the player controls (blight as a cost). */
export function payBlight(g: Game, pid: number, n: number, uid?: number): boolean {
  if (n <= 0) return true;
  const c = (uid !== undefined ? findCard(g, uid) : undefined) ?? (pickBlightUid(g, pid) !== undefined ? findCard(g, pickBlightUid(g, pid)!) : undefined);
  if (!c || ctl(c) !== pid || !isType(c, 'Creature')) return false;
  addCounters(g, c, '-1/-1', n, pid);
  log(g, `${g.players[pid].name} blights ${n}: ${nm(c)} gets ${n} -1/-1 counter${n > 1 ? 's' : ''} (cost).`);
  return true;
}
/** 'You may cast that card' while an ability resolves: timing and priority don't apply. */
const isCastNow = (g: Game, pid: number, c: Card) => g.castNow?.uid === c.uid && g.castNow.pid === pid;
/** Can the back face / Adventure of this card be cast from where it is? */
export function backCastable(g: Game, pid: number, c: Card): boolean {
  const f = frontDef(c); const b = f?.back; if (!b || c.face || c.onAdv || b.types.includes('Land')) return false;
  if (f.split || b.aftermath || f.aftermath) {
    if (b.aftermath || f.aftermath) return c.owner === pid && g.players[pid].graveyard.includes(c);
    return castZone(g, pid, c) === 'hand';
  }
  if (!(f.mdfc || b.adventure)) return false;
  const z = castZone(g, pid, c); return z === 'hand' || (z === 'command' && !!f.mdfc) || (z === 'exile' && !c.foretold);
}
function withBack<T>(c: Card, f: () => T): T { flipFace(c); try { return f(); } finally { frontFace(c); } }
/** As Foretold sources the player controls that haven't been used this turn and have enough time counters for this spell's mana value (X included). */
export function foretoldSrc(g: Game, pid: number, c: Card, x = 0): Card | undefined {
  const mv = cmc(def(c)) + (def(c).cost.x ? x * def(c).cost.x! : 0);
  return g.players[pid].battlefield.find(s => def(s).altCost?.foretold && !(s.foretoldUsedT === g.turn) && ctr(s, 'time') >= mv);
}
function payAltCost(g: Game, p: Player, c: Card, a: NonNullable<CardDef['altCost']>, o: CastOpts) {
  const pick = (f: Filter, n: number, untapped = false): Card[] => {
    const given = (o.sacs ?? []).map(u => p.battlefield.find(q => q.uid === u)).filter((q): q is Card => !!q && matches(g, q, f, p.id) && (!untapped || !q.tapped));
    const rest = p.battlefield.filter(q => matches(g, q, f, p.id) && (!untapped || !q.tapped) && !given.includes(q));
    return [...given, ...rest].slice(0, n);
  };
  if (a.sacF) for (const q of pick(a.sacF.f, a.sacF.n)) { sacrifice(g, q); log(g, `${p.name} sacrifices ${nm(q)} rather than pay ${def(c).name}'s mana cost.`); }
  if (a.retF) for (const q of pick(a.retF.f, a.retF.n)) { moveCard(g, q, 'hand'); log(g, `${p.name} returns ${nm(q)} to ${g.players[q.owner].name}'s hand rather than pay ${def(c).name}'s mana cost.`); }
  if (a.tapF) for (const q of pick(a.tapF.f, a.tapF.n, true)) { q.tapped = true; log(g, `${p.name} taps ${nm(q)} rather than pay ${def(c).name}'s mana cost.`); }
}


/** 'Noncreature spells you cast from exile have convoke' (Hoarding Broodlord, Party Thrasher). */
export function exileConvoke(g: Game, pid: number, c: Card, d: CardDef): boolean {
  return !d.types.includes('Creature') && g.players.some(q => q.exile.includes(c)) && g.players[pid].battlefield.some(x => ctl(x) === pid && !!def(x).exileConvoke);
}
export function canCast(g: Game, pid: number, c: Card, o: CastOpts = {}): boolean {
  if (o.overload) { const oid = overloadId(c.id); if (!oid) return false; const id0 = c.id; c.id = oid; c.face = id0; try { return canCast(g, pid, c, { ...o, overload: false }); } finally { c.id = id0; delete c.face; } }
  if (o.back) return backCastable(g, pid, c) && withBack(c, () => canCast(g, pid, c, { ...o, back: false }));
  if (o.fuse) { const f = frontDef(c); if (!f?.fuse || !f.back || c.face || c.onAdv || castZone(g, pid, c) !== 'hand') return false; return withFused(c, () => canCast(g, pid, c, { ...o, fuse: false })); }
  const p = g.players[pid]; const d = def(c); const now = isCastNow(g, pid, c);
  if ((!now && !hasPriority(g, pid)) || p.lost || isType(c, 'Land')) return false;
  if (!now && g.stack.some(it => it.kind === 'spell' && (it.card ? def(it.card).splitSecond : CARDS[it.sourceId]?.splitSecond))) return false;
  const z = castZone(g, pid, c, !!o.p4bGy) ?? (now && p.exile.includes(c) ? 'exile' : null); if (!z) return false;
  if (o.p4bGy && !(z === 'graveyard' && p4bAnyGyOk(g, pid, c))) return false;
  const sneakOk = !!o.sneak && !!d.sneak && z === 'hand' && sneakRets(g, pid).length > 0; if (o.sneak && !sneakOk) return false;
  if (d.noCastTurns && g.turn <= d.noCastTurns && g.active === pid) return false;
  if (d.castOnly === 'declareAttackers') { if (g.step !== 'attackers' || g.awaiting === 'attack') return false; if (!attackers(g).some(a => a.attacking === pid)) return false; }
  if (d.castOnly === 'afterOppUpkeep') { if (g.active === pid || g.step === 'untap' || g.step === 'upkeep') return false; }
  const plottedCast = c.plotted !== undefined && c.plotted < g.turn && z === 'exile';
  if (plottedCast && !now && !sorceryTiming(g, pid)) return false;
  if (!plottedCast && !now && !sneakOk && !instantSpeed(d) && !p3dFlashOk(g, pid, c, d, o) && !(p.flashSorc && d.types.includes('Sorcery')) && !sorceryTiming(g, pid) && !anyFlash(g, pid) && !flashSpellOk(g, pid, d) && !(p.flashT?.turn === g.turn && subtypes(d).includes(p.flashT.type))) return false;
  if (!now && p.noCastT === g.turn) return false;
  if (!now && p.b4gCantCastT === g.turn) return false; // Orim's Chant
  if (!now && d.legendary && (d.types.includes('Instant') || d.types.includes('Sorcery')) && !p.battlefield.some(x => def(x).legendary && (isType(x, 'Creature') || isType(x, 'Planeswalker')))) return false; // CR 205.4h legendary instant/sorcery
  if (!d.types.includes('Creature') && p.spells?.turn === g.turn && p.spells.nonc >= 1 && g.players.some(q => q.battlefield.some(x => (def(x).statics ?? []).some(st => (st.k as string) === 'b4gDeafening')))) return false; // Deafening Silence
  if (!now && g.active !== pid && hasPStatic(g, [g.active], 'oppsCantCast')) return false;
  if (opponents(g, pid).some(o => o.silenceT === g.turn)) return false;
  if (cmc(d) % 2 === 0 && opponents(g, pid).some(o => o.battlefield.some(x => (def(x).statics ?? []).some(st => st.k === 'oppNoEvenCast')))) return false;
  { const z0 = castZone(g, pid, c, !!o.p4bGy) ?? (now && p.exile.includes(c) ? 'exile' : null); if (z0 && z0 !== 'hand' && opponents(g, pid).some(o => o.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'oppCantCastNotHand')))) return false; }
  { const z0 = castZone(g, pid, c, !!o.p4bGy) ?? (now && p.exile.includes(c) ? 'exile' : null); if (z0 && z0 !== 'hand' && p4bHandsOnly(g, pid)) return false; } // Phase 4b: Avatar's Wrath
  if (p.ncLockT === g.turn && !d.types.includes('Creature') && !d.types.includes('Land')) return false;
  if (!now && !sorceryTiming(g, pid) && hasPStatic(g, oppIds(g, pid), 'oppsSorcery')) return false;
  const x: TCtx = { srcId: c.id };
  if (d.spell?.modes ? !modesOk(g, pid, d.spell.modes, x) : !slotsFillable(g, pid, d.kickerTslots && o.kicked ? d.kickerTslots : spellSlots(d), x)) return false;
  if (d.extraCost?.sacF && p.battlefield.filter(q => matches(g, q, d.extraCost!.sacF!.f, pid)).length < d.extraCost.sacF.n) return false;
  if (d.extraCost?.discard && p.hand.filter(q => q !== c).length < d.extraCost.discard) return false;
  if (d.extraCost?.sacOrDiscard) { const canSac = p.battlefield.some(q => matches(g, q, d.extraCost!.sacOrDiscard!.f, pid)); const canDisc = p.hand.some(q => q !== c); if (!canSac && !canDisc) return false; }
  if (d.extraCost?.discardX && p.hand.filter(q => q !== c).length < (o.x ?? 0)) return false;
  if (d.jumpStart && z === 'flashback' && p.hand.filter(q => q !== c).length < 1) return false;
  if (d.extraCost?.life && p.life < d.extraCost.life) return false;
  if (d.discardOrLife && p.hand.filter(q => q !== c).length < d.discardOrLife.discard && p.life < d.discardOrLife.life) return false;
  if (d.extraCost?.lifeX && p.life < (o.x ?? 0)) return false;
  if (hasRetrace(g, pid, c, d) && z === 'graveyard' && !p.hand.some(x => isType(x, 'Land'))) return false;
  if (escapeOf(g, c) && z === 'graveyard' && p.graveyard.filter(x => x !== c).length < escapeOf(g, c)!.n) return false;
  if (o.warp && (!d.warp || z !== 'hand')) return false;
  if (o.dash && (!d.dash || z !== 'hand')) return false;
  if (o.blitz && (!d.blitz || z !== 'hand')) return false;
  if (o.spectacle && (!d.spectacle || !opponents(g, pid).some(q => (q.lostLife ?? 0) > 0 || (q.dmgThisTurn ?? 0) > 0))) return false;
  if (o.freerunning && (!d.freerunning || p.freerunT !== g.turn)) return false;
  if (o.emerge && (!d.emerge || !creatures(p).length)) return false;
  if (o.bargain && (!d.bargain || !bargainCands(g, pid, c).length)) return false;
  if (o.casualty !== undefined && (!d.casualty || !creatures(p).some(x => power(g, x) >= d.casualty!))) return false;
  if (o.conspire && (o.conspire.length < 2 || o.conspire.some(u => { const x = findCard(g, u); return !x || ctl(x) !== pid || x.tapped || !isType(x, 'Creature') || !def(x).colors.some(k => d.colors.includes(k)); }))) return false;
  if (o.morph && (!d.morph || !d.types.includes('Creature') || (z !== 'hand' && z !== 'command'))) return false;
  if (o.awaken && !d.awaken) return false;
  if (o.prototype && !d.prototype) return false;
  if (o.awaken && d.awaken && !slotsFillable(g, pid, [{ who: 'perm', f: { types: ['Land'], ctrl: 'you' } }], x)) return false;
  if (o.impending && !d.impending) return false;
  if (o.p3dFlashPay && !d.p3dFlashPay) return false;
  if (o.bestow && (!d.bestow || !slotsFillable(g, pid, [P3D_BESTOW_SLOT], {}))) return false; // Phase 3d: bestow needs a creature to enchant
  if (o.evoke && !evokeCost(g, pid, c)) return false;
  if (o.evoke && d.evokeExile && !p.hand.some(q => q !== c && def(q).colors.includes(d.evokeExile!))) return false;
  if (o.blightPaid && (d.optBlight ?? 0) > 0 && !creatures(p).length) return false;
  if (o.free && !(d.freeCmdr && ctlCommander(g, pid))) return false;
  if (o.omni && (z !== 'hand' || !omniOn(g, pid))) return false;
  if (o.surge && (!d.surge || !(p.spells?.turn === g.turn && p.spells.n >= 1))) return false;
  if (o.webSling && (!d.webSling || !webRets(g, pid).length)) return false;
  if (d.room) { if (o.door === undefined) return d.room.doors.some((_, i) => canCast(g, pid, c, { ...o, door: i })); if (!d.room.doors[o.door]) return false; }
  if (o.exileAlt) { const alt = d.exileAlt; if (!alt || z !== 'hand') return false; if (alt.cond && !condOk(g, pid, alt.cond, c)) return false; if ((alt.life ?? 0) > p.life) return false; return p.hand.filter(q => q !== c && def(q).colors.includes(alt.color)).length >= alt.n; }
  if (o.useAlt) {
    const a: NonNullable<CardDef['altCost']> | undefined = d.altCost ?? (foretoldSrc(g, pid, c, o.x) ? { foretold: true } : undefined); if (!a) return false;
    if (a.foretold) { if (d.types.includes('Land') || !foretoldSrc(g, pid, c, o.x)) return false; }
    else if (z !== 'hand') return false;
    if (a.cond && !condOk(g, pid, a.cond, c)) return false;
    if (a.sacF && p.battlefield.filter(q => matches(g, q, a.sacF!.f, pid)).length < a.sacF.n) return false;
    if (a.retF && p.battlefield.filter(q => matches(g, q, a.retF!.f, pid)).length < a.retF.n) return false;
    if (a.tapF && p.battlefield.filter(q => !q.tapped && matches(g, q, a.tapF!.f, pid)).length < a.tapF.n) return false;
    return !!planPayment(p, a.mana ?? { generic: 0 }, { spend: { spell: d, commander: isCommander(g, c) } });
  }
  const cost = costOf(g, c, { kicked: o.kicked, dash: o.dash, offspring: o.offspring, buyback: o.buyback, madness: o.madness, miracle: o.miracle, entwine: o.entwine, spectacle: o.spectacle, blitz: o.blitz, freerunning: o.freerunning, emerge: o.emerge, emergeMv: o.emerge ? cmc(def((o.sacs?.[0] !== undefined ? findCard(g, o.sacs[0]) : undefined) ?? creatures(p).slice().sort((a,b)=>cmc(def(b))-cmc(def(a)))[0] ?? c)) : undefined, flashback: z === 'flashback', mayhem: z === 'mayhem', x: o.omni ? 0 : o.x ?? 0, warp: o.warp, sneak: o.sneak, evoke: o.evoke, webSling: o.webSling, free: o.free, omni: o.omni, surge: o.surge, morph: o.morph, impending: o.impending, door: o.door, replicate: o.replicate, squad: o.squad, bestow: o.bestow, modes: o.modes, plot: plottedCast, awaken: o.awaken, prototype: o.prototype, targets: o.targets });
  if (z === 'exile' && valgavothPlayOk(g, pid, c)) { const mv = cmc(d) + (o.x ?? 0); cost.generic = 0; for (const k of ['W','U','B','R','G'] as const) delete (cost as Cost)[k]; cost.life = (cost.life ?? 0) + mv; }
  if (z === 'library' && p.battlefield.some(s => def(s).citadelLife)) { const mv = cmc(d) + (o.x ?? 0); cost.generic = 0; for (const k of ['W','U','B','R','G'] as const) delete (cost as Cost)[k]; cost.life = (cost.life ?? 0) + mv; }
  if (d.costLessTgtTapped && !(o.targets ?? []).length && g.players.some(q => q.battlefield.some(x => isType(x, 'Creature') && x.tapped))) cost.generic = Math.max(0, cost.generic - d.costLessTgtTapped);
  if (d.costOr && o.orPay) cost.generic += d.costOr.pay;
  if (d.p3dFlashPay && !sorceryTiming(g, pid) && !instantSpeed(d) && !anyFlash(g, pid) && !flashSpellOk(g, pid, d)) { const fc = d.p3dFlashPay; cost.generic = (cost.generic ?? 0) + (fc.generic ?? 0); for (const k of ['W','U','B','R','G','C'] as const) if (fc[k]) cost[k] = (cost[k] ?? 0) + fc[k]!; } // Phase 3d
  const conv = !!d.convoke || (d.types.includes('Creature') && hasPStatic(g, [pid], 'convokeSpells')) || exileConvoke(g, pid, c, d); const imp = !!d.improvise || hasPStatic(g, [pid], 'improviseSpells') || g.players[pid].nextImproviseT === g.turn;
  if (d.p3aPitch || p3aDefilerMax(g, pid, c)) { const cc = { ...cost }; const r = p3aApplyCastChoices(g, pid, c, cc, o, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) } }); if (!r.ok) return false; Object.assign(cost, cc); if (r.defilerLife) cost.life = (cost.life ?? 0) + r.defilerLife; }
  if (d.costOrLife) { const mana = { ...cost, generic: cost.generic + d.costOrLife.pay }; const life = { ...cost, life: (cost.life ?? 0) + d.costOrLife.life }; if (o.orPay) return !!planPayment(p, mana, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) } }); return !!planPayment(p, life, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) } }) || !!planPayment(p, mana, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) } }); }
  let pay = !!planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer, p3aLifePips: o.p3aLifePips }) || (z === 'flashback' && !d.flashback && !!d.harmonize && !!harmPick(g, pid, cost, d));
  if (!pay && d.assist) {
    for (let gpay = Math.max(0, cost.generic - assistMana(g, pid)); gpay < cost.generic; gpay++) {
      if (planPayment(p, { ...cost, generic: gpay }, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer, p3aLifePips: o.p3aLifePips })) { pay = true; break; }
    }
  }
  if (!d.costOr || o.orPay) return pay;
  const orCost = d.costOr;
  const canSac = p.battlefield.filter(q => q !== c && matches(g, q, orCost.sacF.f, pid)).length >= orCost.sacF.n;
  if (canSac && pay) return true;
  cost.generic += orCost.pay; return !!planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer, p3aLifePips: o.p3aLifePips });
}
export function canUnlockDoor(g: Game, pid: number, c: Card, door: number): boolean {
  const d = def(c); const p = g.players[pid];
  if (!d.room || !d.room.doors[door] || !p.battlefield.includes(c) || ctl(c) !== pid) return false;
  if ((c.unlocked ?? []).includes(door)) return false;
  if (!hasPriority(g, pid) || !sorceryTiming(g, pid) || p.lost) return false;
  return !!planPayment(p, d.room.doors[door].cost);
}
export function unlockDoor(g: Game, pid: number, uid: number, door: number): boolean {
  const c = findCard(g, uid); if (!c || !canUnlockDoor(g, pid, c, door)) return false;
  if (!pay(g, g.players[pid], def(c).room!.doors[door].cost)) return false;
  c.unlocked = [...new Set([...(c.unlocked ?? []), door])];
  log(g, `${g.players[pid].name} unlocks ${def(c).room!.doors[door].name} of ${nm(c)}.`);
  emit(g, 'unlock', { player: pid, amount: door }, c);
  acted(g); return true;
}
/** Tapped creatures that could be returned for web-slinging. */
export const webRets = (g: Game, pid: number) => creatures(g.players[pid]).filter(c => c.tapped);
/** Harmonize: the creature to tap (least power that makes the cost affordable), or null. */
function harmPick(g: Game, pid: number, cost: Cost, d: CardDef, want?: number): Card | null {
  const p = g.players[pid]; const cs = creatures(p).filter(c => !c.tapped && power(g, c) > 0 && (want === undefined || c.uid === want)).sort((a, b) => power(g, a) - power(g, b));
  return cs.find(c => !!planPayment(p, { ...cost, generic: Math.max(0, cost.generic - power(g, c)) }, { exclude: c.uid, convoke: d.convoke, spend: { spell: d, commander: isCommander(g, c) } })) ?? null;
}
/** Largest X the player can pay for (0 if the spell has no X). */
export function maxX(g: Game, pid: number, c: Card, o: { kicked?: boolean; abil?: Cost; exclude?: number; dash?: boolean; offspring?: boolean; buyback?: boolean; madness?: boolean; miracle?: boolean; entwine?: boolean; spectacle?: boolean; blitz?: boolean; freerunning?: boolean; emerge?: boolean; sacs?: number[] } = {}) {
  if (!o.abil && def(c).extraCost?.lifeX) return Math.max(0, g.players[pid].life);
  if (!o.abil && def(c).extraCost?.discardX) return Math.max(0, g.players[pid].hand.filter(q => q !== c).length);
  const emergeMv = o.emerge ? cmc(def((o.sacs?.[0] !== undefined ? findCard(g, o.sacs[0]) : undefined) ?? creatures(g.players[pid]).slice().sort((a,b)=>cmc(def(b))-cmc(def(a)))[0] ?? c)) : undefined;
  const base = o.abil ?? costOf(g, c, { kicked: o.kicked, dash: o.dash, offspring: o.offspring, buyback: o.buyback, madness: o.madness, miracle: o.miracle, entwine: o.entwine, spectacle: o.spectacle, blitz: o.blitz, freerunning: o.freerunning, emerge: o.emerge, emergeMv, flashback: castZone(g, pid, c) === 'flashback' }); if (!base.x) return 0;
  let x = 0; while (x < 30 && planPayment(g.players[pid], { ...base, generic: base.generic + (x + 1) * base.x, x: 0 }, { exclude: o.exclude, convoke: def(c).convoke, spend: o.abil ? { act: c } : { spell: def(c) } })) x++; return x;
}
function checkTargets(g: Game, pid: number, slots: TSlot[], ts: (Target | undefined)[], active: number[], x: TCtx): boolean {
  const taken: (Target | undefined)[] = []; const takenSlots: TSlot[] = [];
  for (const i of active) { if (!validSlot(g, pid, slots[i], ts[i], { ...x, taken, takenSlots })) return false; taken.push(ts[i]); takenSlots.push(slots[i]); }
  // "X target …" needs exactly X targets (CR 601.2c): fewer is legal only if there aren't that many legal targets left.
  const groups = new Set(active.filter(i => slots[i]?.exactX && slots[i].grp !== undefined).map(i => slots[i].grp));
  for (const grp of groups) {
    const idx = active.filter(i => slots[i]?.grp === grp && slots[i].xIdx !== undefined);
    const s0 = slots[idx[0]]; const src = x.srcUid !== undefined ? findCard(g, x.srcUid) : undefined;
    const xv = (s0.xAmt === undefined || s0.xAmt === 'X') && x.xVal !== undefined ? x.xVal : s0.xAmt !== undefined && x.srcUid !== undefined ? amt(g, { item: { id: 0, kind: 'ability', controller: pid, sourceId: src?.id ?? '', sourceUid: x.srcUid, effects: [], label: '' }, i: 0, ans: {}, chosen: [], created: [] }, s0.xAmt) : (src?.x ?? x.xVal ?? 0);
    const chosen = idx.filter(i => ts[i]);
    if (chosen.length > xv || chosen.length < Math.min(xv, idx.length)) {
      if (chosen.length < xv && chosen.length < idx.length) {
        const more = idx.some(i => !ts[i] && slotTargets(g, pid, slots[i], { ...x, taken: ts.filter((t, j) => !!t && idx.includes(j)), takenSlots: slots.filter((_, j) => !!ts[j] && idx.includes(j)) }).length > 0);
        if (more) return false;
      } else if (chosen.length > xv) return false;
    }
  }
  return true;
}
/** Pawprint modes ({P} worth): total pawprints chosen; otherwise the number of modes. */
export const modeWeight = (m: Modes, ms: number[]) => m.paw ? ms.reduce((t, i) => t + (m.paw![i] ?? 1), 0) : ms.length;
export function modesMax(g: Game, pid: number, m: Modes, o: CastOpts = {}): number { if (m.escalate) return Math.min(m.max, 1 + g.players[pid].battlefield.filter(c => isType(c, 'Creature') && !c.tapped).length); if (!m.bothIf) return m.max; return (m.bothIf.k === 'teamwork' ? !!o.teamwork : condOk(g, pid, m.bothIf)) ? 2 : m.max; }
export function teamworkPick(g: Game, pid: number, c: Card, prefer: number[] = []): Card[] | null { const n = def(c).teamwork; return n === undefined ? null : crewPick(g, pid, c, n, prefer); }
/** Unblocked attackers pid could return to cast a spell for its sneak cost right now. */
export function sneakRets(g: Game, pid: number): Card[] { if (g.step !== 'blockers' || g.awaiting === 'block' || g.active !== pid) return []; return g.players[pid].battlefield.filter(c => c.attacking !== undefined && !(c.blockedBy?.length)); }
/** Ninjutsu: same window as sneak — declare blockers, after blockers are declared, card in hand. The return is a cost; the card enters tapped and attacking on resolution. */
export function canNinjutsu(g: Game, pid: number, c: Card): boolean {
  const d = def(c); if (!d.ninjutsu) return false;
  const p = g.players[pid]; if (!p.hand.includes(c) || !hasPriority(g, pid) || !sneakRets(g, pid).length) return false;
  return !!planPayment(p, d.ninjutsu);
}
export function ninjutsu(g: Game, pid: number, uid: number, retUid?: number): boolean {
  const p = g.players[pid]; const c = p.hand.find(x => x.uid === uid); if (!c || !canNinjutsu(g, pid, c)) return false;
  const rets = sneakRets(g, pid); const ret = rets.find(x => x.uid === retUid) ?? rets[0]; if (!ret) return false;
  const d = def(c); if (!pay(g, p, d.ninjutsu!)) return false;
  c.sneakAtk = { attacking: ret.attacking!, atkPw: ret.atkPw };
  moveCard(g, ret, 'hand', { quiet: true });
  log(g, `${p.name} returns ${nm(ret)} to hand to pay ${d.name}'s ninjutsu.`);
  const item: StackItem = { id: g.nextUid++, kind: 'ability', controller: pid, sourceId: c.id, sourceUid: c.uid, effects: [{ op: 'ninjutsu' }], label: `${d.name}: Ninjutsu` };
  g.stack.push(item);
  log(g, `${p.name} activates ${d.name}'s ninjutsu.`);
  acted(g); return true;
}
/** Renumber tN references so a repeated mode gets its own targets. */
function remapFx(fx: Effect[], map: Map<number, number>): Effect[] {
  const rw = (w: Ref | undefined): Ref | undefined => { if (typeof w !== 'string') return w; const m = /^t(\d+)$/.exec(w); return m && map.has(+m[1]) ? 't' + map.get(+m[1]) : w; };
  const rp = (pl?: string) => { if (!pl) return pl; const m = /^ctl:t(\d+)$/.exec(pl); return m && map.has(+m[1]) ? 'ctl:t' + map.get(+m[1]) : pl; };
  return fx.map(e => ({ ...e, who: rw(e.who), other: typeof e.other === 'string' || (e.other && typeof e.other === 'object') ? rw(e.other as Ref) : e.other, pl: rp(e.pl) as PRef | undefined, sub: e.sub ? remapFx(e.sub, map) : e.sub, else: e.else ? remapFx(e.else, map) : e.else }));
}
/** Spells/abilities an opponent controls that target a Merfolk you control cost {N} more (Kopala). Once per source, not per target. */
function merfolkTax(g: Game, pid: number, ts: (Target | undefined)[], kind: 'taxSpell' | 'taxAct'): number {
  let add = 0;
  for (const src of liveSources(g)) if (ctl(src) !== pid) for (const st of def(src).statics ?? []) if (st.k === kind && ts.some(t => { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; return !!c && ctl(c) === ctl(src) && matches(g, c, st.spellF, ctl(src)); })) add += st.n ?? 2;
  return add;
}
/** Training Grounds / Forensic Gadgeteer: activated abilities cost {N} less; can't reduce the mana in that cost below one mana. Returns the generic mana to remove. */
/** Forge Anew: the first equip ability activated during each of its controller's turns may be paid with {0}. */
function forgeFreeOk(g: Game, pid: number): boolean { const p = g.players[pid]; return g.active === pid && !(p.equipActT === g.turn && (p.equipActN ?? 0) > 0) && p.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'firstEquipFree')); }
function actLessCut(g: Game, pid: number, c: Card, a: ActAbility, cost: Cost): number {
  if (a.manaAb || !a.mana) return 0;
  let red = 0;
  for (const s of g.players[pid].battlefield) for (const st of def(s).statics ?? []) if (st.k === 'actLessFloor' && matches(g, c, st.f, pid, s.uid)) red += st.n ?? 1;
  if (!red) return 0;
  const total = (cost.generic ?? 0) + (cost.x ?? 0) * 0 + COLORS.reduce((t, k) => t + (cost[k] ?? 0), 0) + (cost.C ?? 0) + (cost.hyb?.length ?? 0) + (cost.phy?.length ?? 0);
  return Math.max(0, Math.min(red, cost.generic ?? 0, total - 1));
}
export function castSpell(g: Game, pid: number, uid: number, opt?: Target | CastOpts): boolean {
  const o: CastOpts = isTarget(opt) ? { targets: [opt] } : opt ?? {};
  const p = g.players[pid]; const c = [...p.hand, ...p.command, ...p.graveyard, ...p.exile, ...opponents(g, pid).flatMap(q => q.graveyard).filter(x => p4bAnyGyOk(g, pid, x)), ...(p.library.length && topCastable(g, pid, p.library[p.library.length - 1]) ? [p.library[p.library.length - 1]] : [])].find(x => x.uid === uid); if (!c) return false;
  if (o.overload) { const oid = overloadId(c.id); if (!oid) return false; const id0 = c.id; c.id = oid; c.face = id0; const ok = castSpell(g, pid, uid, { ...o, overload: false }); if (!ok) { c.id = id0; delete c.face; } else log(g, `(${nm(c)} was cast for its overload cost.)`); return ok; }
  if (o.back) { if (!backCastable(g, pid, c)) return false; flipFace(c); const ok = castSpell(g, pid, uid, { ...o, back: false }); if (!ok) frontFace(c); return ok; }
  if (o.fuse) { const f = frontDef(c); if (!f?.fuse || !f.back || c.face || c.onAdv || castZone(g, pid, c) !== 'hand') return false; const ok = withFused(c, () => castSpell(g, pid, uid, { ...o, fuse: false })); if (ok) { const it = g.stack[g.stack.length - 1]; if (it?.card === c) { it.sourceId = f.id; it.label = `${f.name} (fused)`; } } return ok; }
  const now = isCastNow(g, pid, c); const z = castZone(g, pid, c, !!o.p4bGy); const fb = z === 'flashback'; if (z) c.castFrom = z;
  const p4bGy = !!o.p4bGy && z === 'graveyard' && p4bAnyGyOk(g, pid, c) || z === 'graveyard' && p4bAnyGyOk(g, pid, c) && !p.graveyard.includes(c) || z === 'graveyard' && p4bAnyGyOk(g, pid, c) && !(def(c).flashback || def(c).harmonize || def(c).jumpStart || def(c).mayhem || def(c).aftermath || c.mayPlay || p.gyCastT === g.turn); if (z === 'graveyard' && escapeOf(g, c)) c.escaped = true;
  if (!canCast(g, pid, c, { kicked: o.kicked, dash: o.dash, offspring: o.offspring, buyback: o.buyback, madness: o.madness, miracle: o.miracle, entwine: o.entwine, spectacle: o.spectacle, blitz: o.blitz, freerunning: o.freerunning, emerge: o.emerge, x: o.x, warp: o.warp, morph: o.morph, impending: o.impending, sneak: o.sneak, evoke: o.evoke, webSling: o.webSling, free: o.free, omni: o.omni, surge: o.surge, orPay: o.orPay, exileAlt: o.exileAlt, useAlt: o.useAlt, door: o.door, replicate: o.replicate, squad: o.squad, bestow: o.bestow, p3dFlashPay: o.p3dFlashPay, plot: o.plot, awaken: o.awaken, prototype: o.prototype, targets: o.targets })) return false;
  const sneakRet = o.sneak ? (sneakRets(g, pid).find(q => q.uid === o.sneakRet) ?? sneakRets(g, pid).sort((a, b) => valueOf(g, a) - valueOf(g, b))[0]) : undefined;
  const d = def(c); let slots = o.bestow && d.bestow ? [P3D_BESTOW_SLOT] : spellSlotsCast(d, !!d.gift && o.gift !== false && o.gift !== undefined ? true : !!d.gift && o.gift === undefined && opponents(g, pid).length > 0, !!o.kicked); const ts0 = o.targets ?? [];
  let modes: number[] | undefined; let active = slots.map((_, i) => i); let repFx: Effect[] | undefined;
  if (d.spell?.modes) {
    modes = o.modes ?? []; const m = d.spell.modes; if (m.paw) modes = [...modes].sort((x0, y0) => x0 - y0);
    const mx = modesMax(g, pid, m, o);
    if (modes.length < m.min || modeWeight(m, modes) > mx || (!m.repeat && new Set(modes).size !== modes.length) || modes.some(i => !m.list[i])) return false;
    if (m.repeat) {
      const all = m.list.flatMap(md => md.tslots ?? []); const built: TSlot[] = []; const fx: Effect[] = [];
      for (const i of modes) { const idxs = modeRange(m, i); const map = new Map(idxs.map((old, k) => [old, built.length + k])); built.push(...idxs.map(j => ({ ...all[j] }))); fx.push(...remapFx(m.list[i].effects, map)); }
      slots = built; active = built.map((_, i) => i); repFx = fx;
    } else active = modes.flatMap(i => modeRange(m, i));
  }
  const ts = d.spell?.modes?.repeat ? ts0 : ts0;
  if (o.awaken && d.awaken) { slots = [...slots, { who: 'perm', f: { types: ['Land'], ctrl: 'you' }, harm: false }]; active = [...active, slots.length - 1]; }
  if (!checkTargets(g, pid, slots, ts, active, { srcId: c.id, srcUid: c.uid, xVal: o.x ?? 0 })) return false;
  if (d.p3dFlashIf && !now && !sorceryTiming(g, pid) && !anyFlash(g, pid) && !flashSpellOk(g, pid, d) && !p3dFlashTargetOk(g, pid, d, ts[active[0]])) return false; // Phase 3d: conditional flash depends on the chosen target
  const p3dFlashPaid = !!d.p3dFlashPay && !sorceryTiming(g, pid) && !instantSpeed(d) && !anyFlash(g, pid) && !flashSpellOk(g, pid, d);
  const cost = costOf(g, c, { kicked: o.kicked, dash: o.dash, offspring: o.offspring, buyback: o.buyback, madness: o.madness, miracle: o.miracle, entwine: o.entwine, spectacle: o.spectacle, blitz: o.blitz, freerunning: o.freerunning, emerge: o.emerge, emergeMv: o.emerge ? cmc(def((o.sacs?.[0] !== undefined ? findCard(g, o.sacs[0]) : undefined) ?? creatures(p).slice().sort((a,b)=>cmc(def(b))-cmc(def(a)))[0] ?? c)) : undefined, flashback: fb, mayhem: z === 'mayhem', x: o.omni ? 0 : o.x ?? 0, warp: o.warp, sneak: o.sneak, evoke: o.evoke, webSling: o.webSling, free: o.free, omni: o.omni, surge: o.surge, morph: o.morph, impending: o.impending, door: o.door, replicate: o.replicate, squad: o.squad, bestow: o.bestow, modes: o.modes, plot: !!(c.plotted !== undefined && z === 'exile'), awaken: o.awaken, prototype: o.prototype, targets: o.targets });
  if (z === 'exile' && valgavothPlayOk(g, pid, c)) { const mv = cmc(d) + (o.x ?? 0); cost.generic = 0; for (const k of ['W','U','B','R','G'] as const) delete (cost as Cost)[k]; cost.life = (cost.life ?? 0) + mv; }
  if (z === 'library' && p.battlefield.some(s => def(s).citadelLife)) { const mv = cmc(d) + (o.x ?? 0); cost.generic = 0; for (const k of ['W','U','B','R','G'] as const) delete (cost as Cost)[k]; cost.life = (cost.life ?? 0) + mv; }
  cost.generic += wardCost(g, pid, active.map(i => ts[i])) + merfolkTax(g, pid, active.map(i => ts[i]), 'taxSpell'); cost.life = (cost.life ?? 0) + wardLifeCost(g, pid, active.map(i => ts[i])); cost.life = (cost.life ?? 0) + [...new Set(active.map(i => ts[i]?.card))].reduce((s: number, u) => { const c = u !== undefined ? findCard(g, u) : undefined; return s + (c && ctl(c) !== pid && (def(c).statics ?? []).some(st => st.k === 'terrorTax') ? 3 : 0); }, 0);
  if (p3dFlashPaid) { const fc = d.p3dFlashPay!; cost.generic = (cost.generic ?? 0) + (fc.generic ?? 0); for (const k of ['W','U','B','R','G','C'] as const) if (fc[k]) cost[k] = (cost[k] ?? 0) + fc[k]!; } // Phase 3d: pay more to cast with flash
  let payInstead = !!o.orPay; const orCost = d.costOr; if (orCost && (payInstead || !p.battlefield.some(q => q !== c && matches(g, q, orCost.sacF.f, pid)))) { cost.generic += orCost.pay; payInstead = true; }
  if (d.costOrLife && (o.orPay || p.teferi || p.life < d.costOrLife.life)) cost.generic += d.costOrLife.pay; else if (d.costOrLife) cost.life = (cost.life ?? 0) + d.costOrLife.life;
  const altUsed = !!(o.useAlt && (d.altCost || foretoldSrc(g, pid, c, o.x)));
  if (altUsed) { const ac = d.altCost?.mana ?? { generic: 0 }; cost.generic = ac.generic; cost.W = ac.W; cost.U = ac.U; cost.B = ac.B; cost.R = ac.R; cost.G = ac.G; cost.C = ac.C; cost.life = ac.life; cost.hyb = ac.hyb; }
  const conv = !!d.convoke || (d.types.includes('Creature') && hasPStatic(g, [pid], 'convokeSpells')) || exileConvoke(g, pid, c, d); const imp = !!d.improvise || hasPStatic(g, [pid], 'improviseSpells') || g.players[pid].nextImproviseT === g.turn;
  let p3a: P3aPlan | undefined;
  if (d.p3aPitch || p3aDefilerMax(g, pid, c)) { p3a = p3aApplyCastChoices(g, pid, c, cost, o, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer }); if (!p3a.ok) return false; if (p3a.defilerLife) cost.life = (cost.life ?? 0) + p3a.defilerLife; }
  const webRet = o.webSling ? (webRets(g, pid).find(q => q.uid === o.webRet) ?? webRets(g, pid).sort((a, b) => valueOf(g, a) - valueOf(g, b))[0]) : undefined; if (o.webSling && !webRet) return false;
  let harm: Card | null = null;
  if (fb && !d.flashback && d.harmonize && (o.harmTap !== undefined || !planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer, p3aLifePips: o.p3aLifePips }))) { harm = harmPick(g, pid, cost, d, o.harmTap); if (!harm) return false; cost.generic = Math.max(0, cost.generic - power(g, harm)); harm.tapped = true; log(g, `${p.name} taps ${nm(harm)} for harmonize.`); }
  let team: Card[] | null = null; if (o.teamwork) { team = teamworkPick(g, pid, c, Array.isArray(o.teamwork) ? o.teamwork : []); if (!team) return false; }
  const wardBl = wardBlightAmounts(g, pid, active.map(i => ts[i]));
  const blightPays: { n: number; uid: number }[] = [];
  { let bi = 0; const given = o.blightUids ?? []; const used: number[] = [];
    for (const n of wardBl) {
      const uid = given[bi++] ?? pickBlightUid(g, pid, used);
      if (uid === undefined) return false;
      used.push(uid); blightPays.push({ n, uid });
    }
    if (o.blightPaid && (d.optBlight ?? 0) > 0) {
      const uid = given[bi] ?? pickBlightUid(g, pid, used);
      if (uid === undefined) return false;
      blightPays.push({ n: d.optBlight!, uid });
    }
  }
  if (o.evoke && d.evokeExile && !p.hand.some(q => q !== c && def(q).colors.includes(d.evokeExile!))) return false;
  let plan = o.exileAlt && d.exileAlt ? (() => { const blues = p.hand.filter(q => q !== c && def(q).colors.includes(d.exileAlt!.color)).sort((a, b) => cmc(def(a)) - cmc(def(b))).slice(0, d.exileAlt!.n); if (blues.length < d.exileAlt!.n) return null; for (const q of blues) { p.hand = p.hand.filter(x => x !== q); p.exile.push(q); log(g, `${p.name} exiles ${nm(q)} rather than pay ${d.name}'s mana cost.`); } if (d.exileAlt!.life) { loseLife(g, pid, d.exileAlt!.life); log(g, `${p.name} pays ${d.exileAlt!.life} life rather than pay ${d.name}'s mana cost.`); } return { srcs: [] as Card[], pool: [] as number[], life: d.exileAlt!.life ?? 0, left: [...p.pool], conv: [] as Card[], tags: [] as string[], cols: [] as string[] } satisfies Payment; })() : planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer, p3aLifePips: o.p3aLifePips });
  let assistNeed = 0;
  if (!plan && d.assist && !o.exileAlt) {
    for (let gpay = cost.generic; gpay >= 0; gpay--) {
      const pln = planPayment(p, { ...cost, generic: gpay }, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer, p3aLifePips: o.p3aLifePips });
      if (pln && assistMana(g, pid) >= cost.generic - gpay) { plan = pln; assistNeed = cost.generic - gpay; break; }
    }
  }
  if (!plan) return false;
  let esc: Card[] = []; if (d.spell?.modes?.escalate && modes && modes.length > 1) { esc = p.battlefield.filter(x => isType(x, 'Creature') && !x.tapped && !plan.srcs.includes(x)).sort((a, b) => power(g, a) - power(g, b)).slice(0, modes.length - 1); if (esc.length < modes.length - 1) return false; }
  const dmDisc = z === 'graveyard' && !!d.gyDiscard && !c.mayPlay; if (dmDisc && !p.hand.some(x => x !== c)) return false;
  c.altPaid = !!(o.useAlt && d.altCost);
  if (altUsed && !d.altCost) { const fs = foretoldSrc(g, pid, c, o.x); if (fs) fs.foretoldUsedT = g.turn; }
  const prov2c: (import('./mana-prov').ManaProv | undefined)[] = [];
  if (p3a) { for (const q of p3a.pitch) if (p.hand.includes(q)) { p.hand = p.hand.filter(x => x !== q); exileCard(g, q); log(g, `${p.name} exiles ${nm(q)} as an additional cost to cast ${d.name}.`); } if (p3a.defiler) log(g, `${p.name} pays ${p3a.defilerLife} life as an additional cost to cast ${d.name}.`); }
  if (!o.exileAlt) { payPlan(g, p, plan); prov2c.push(...((plan as Payment).spentProv ?? [])); } if (o.useAlt && d.altCost) payAltCost(g, p, c, d.altCost, o); if (assistNeed) takeAssist(g, pid, assistNeed); c.convokedBy = plan.conv?.map(x => x.uid); if (z === 'exile') emit(g, 'playExile', { player: pid }, c);
  if (d.gift === 'card' || d.gift === 'fish') {
    const to = o.gift === false ? undefined : (typeof o.gift === 'number' ? o.gift : opponents(g, pid)[0]?.id);
    if (to !== undefined) { c.giftPromised = true; c.giftTo = to; log(g, `${p.name} promises a gift to ${g.players[to].name}.`); }
  }
  if ((plan.tags ?? []).some(tg => tg.split(':')[0] === 'dragonHaste') && d.types.includes('Creature') && isTypeOrSub(d, 'Dragon')) { c.kw = [...(c.kw ?? []), 'haste']; log(g, `${d.name} gains haste (Carnelian Orb).`); }
  if ((plan.tags ?? []).some(tg => tg.split(':')[0] === 'creatureHaste') && d.types.includes('Creature')) { c.kw = [...(c.kw ?? []), 'haste']; log(g, `${d.name} gains haste.`); }
  for (const b of blightPays) if (!payBlight(g, pid, b.n, b.uid)) return false;
  if (o.evoke && d.evokeExile) {
    const ex = p.hand.filter(q => q !== c && def(q).colors.includes(d.evokeExile!)).sort((a, b) => cmc(def(a)) - cmc(def(b)))[0];
    if (!ex) return false;
    p.hand = p.hand.filter(x => x !== ex); p.exile.push(ex);
    log(g, `${p.name} exiles ${nm(ex)} to evoke ${d.name}.`);
  }
  const chainerUse = z === 'graveyard' && chainerCastOk(g, pid, c) && !(muldrothaOn(g, pid) && muldrothaCastOk(g, pid, c)) && !broodshipCastOk(g, pid, c) && !c.mayPlay && !escapeOf(g, c) && !def(c).escape && !hasRetrace(g, pid, c, def(c)) && !(def(c).gyCast === 'zombie' && p.battlefield.some(x => isTypeOrSub(def(x), 'Zombie')));
  if (z === 'graveyard' && muldrothaOn(g, pid) && muldrothaTypesOf(c).length) markMuldrotha(g, pid, c);
  if (chainerUse) p.chainer!.n--;
  if (z === 'graveyard' && broodshipCastOk(g, pid, c) && !(def(c).flashback || def(c).harmonize || def(c).retrace || def(c).escape || escapeOf(g, c) || def(c).mayhem)) {
    const lands = broodshipLandCands(g, pid);
    const uid = o.sacs?.[0] ?? lands[lands.length - 1]?.uid;
    const land = lands.find(x => x.uid === uid) ?? lands[lands.length - 1];
    if (land) { sacrifice(g, land); markBroodship(g, pid); log(g, `${g.players[pid].name} sacrifices ${nm(land)} to cast ${nm(c)} from the graveyard.`); }
  }
  if (hasRetrace(g, pid, c, d) && z === 'graveyard') { const land = p.hand.filter(x => isType(x, 'Land')).sort((a, b) => cmc(def(a)) - cmc(def(b)))[0]; if (land) { discardCard(g, land); log(g, `${p.name} discards ${nm(land)} to retrace.`); } }
  { const escA = escapeOf(g, c); if (escA && z === 'graveyard') { const cs = p.graveyard.filter(x => x !== c).sort((a, b) => cmc(def(b)) - cmc(def(a))).slice(0, escA.n); for (const x of cs) { p.graveyard = p.graveyard.filter(y => y !== x); p.exile.push(x); log(g, `${p.name} exiles ${nm(x)} to escape.`); emit(g, 'leaveGy', { player: pid, from: 'graveyard' }, x); } } }
  if (dmDisc) { const dc = [...p.hand].sort((a, b) => cmc(def(a)) - cmc(def(b)))[0]; discardCard(g, dc); }
  if (p.flashT?.turn === g.turn && subtypes(d).includes(p.flashT.type)) delete p.flashT;
  for (const x of esc) { x.tapped = true; log(g, `${p.name} taps ${nm(x)} (escalate).`); }
  pathScry(g, pid, plan, d);
  const spent = Math.max(0, cost.generic + (['W', 'U', 'B', 'R', 'G', 'C'] as const).reduce((s, k) => s + (cost[k] ?? 0), 0) + (cost.hyb?.length ?? 0) + (cost.phy?.length ?? 0) - (plan.conv?.length ?? 0) - Math.floor((plan.life ?? 0) / 2));
  c.evoked = !!o.evoke || undefined; c.webSlung = !!webRet || undefined;
  if (webRet) { moveCard(g, webRet, 'hand', { quiet: true }); log(g, `${p.name} returns ${nm(webRet)} to hand (web-slinging).`); }
  if (sneakRet) { c.sneakPaid = true; c.sneakAtk = { attacking: sneakRet.attacking!, atkPw: sneakRet.atkPw }; moveCard(g, sneakRet, 'hand', { quiet: true }); log(g, `${p.name} returns ${nm(sneakRet)} to hand to sneak ${d.name}.`); } else delete c.sneakAtk;
  if (team) { for (const t of team) t.tapped = true; log(g, `${p.name} taps ${team.map(nm).join(', ')} for teamwork.`); } if (plan.life && d.keywords?.includes('compleated')) c.compleat = plan.life;
  const prepSrc = c.prepFor !== undefined ? p.battlefield.find(y => y.uid === c.prepFor) : undefined; if (prepSrc) { prepSrc.prepared = undefined; }
  const fromCmd = p.command.includes(c) && c.prepFor === undefined;
  let extraSac: Card | undefined;
  if (d.extraCost) {
    const ex = d.extraCost;
    if (ex.life) loseLife(g, pid, ex.life);
    if (ex.lifeX && o.x) loseLife(g, pid, o.x);
    if (ex.discard) { const pick = (o.discards ?? []).map(u => p.hand.find(q => q.uid === u)).filter((q): q is Card => !!q && q !== c); const rest = p.hand.filter(q => q !== c && !pick.includes(q)).sort((a, b) => (isType(a, 'Land') ? 0 : cmc(def(a))) - (isType(b, 'Land') ? 0 : cmc(def(b)))); for (const q of [...pick, ...rest].slice(0, ex.discard)) { discardCard(g, q); extraSac ??= q; } }
    if (ex.discardX) { const n = o.x ?? 0; const pick = (o.discards ?? []).map(u => p.hand.find(q => q.uid === u)).filter((q): q is Card => !!q && q !== c); const rest = p.hand.filter(q => q !== c && !pick.includes(q)).sort((a, b) => (isType(a, 'Land') ? 0 : cmc(def(a))) - (isType(b, 'Land') ? 0 : cmc(def(b)))); for (const q of [...pick, ...rest].slice(0, n)) { discardCard(g, q); extraSac ??= q; } }
    if (ex.sacF) { const cands = p.battlefield.filter(q => matches(g, q, ex.sacF!.f, pid)); const pick = (o.sacs ?? []).map(u => cands.find(q => q.uid === u)).filter((q): q is Card => !!q); const list = [...pick, ...cands.filter(q => !pick.includes(q)).sort((a, b) => valueOf(g, a) - valueOf(g, b))].slice(0, ex.sacF.n); for (const q of list) { q.lki = isType(q, 'Creature') ? { p: power(g, q), t: toughness(g, q) } : undefined; log(g, `${p.name} sacrifices ${nm(q)} (additional cost).`); extraSac ??= q; sacrifice(g, q); } }
    if (ex.sacOrDiscard) {
      const cands = p.battlefield.filter(q => matches(g, q, ex.sacOrDiscard!.f, pid));
      const sacPick = (o.sacs ?? []).map(u => cands.find(q => q.uid === u)).filter((q): q is Card => !!q)[0];
      const discPick = (o.discards ?? []).map(u => p.hand.find(q => q.uid === u && q !== c)).filter((q): q is Card => !!q)[0];
      if (sacPick || (cands.length && !discPick)) {
        const q = sacPick ?? cands.sort((a, b) => valueOf(g, a) - valueOf(g, b))[0];
        q.lki = isType(q, 'Creature') ? { p: power(g, q), t: toughness(g, q) } : undefined;
        log(g, `${p.name} sacrifices ${nm(q)} (additional cost).`); extraSac ??= q; sacrifice(g, q);
      } else {
        const q = discPick ?? p.hand.filter(q => q !== c).sort((a, b) => (isType(a, 'Land') ? 0 : cmc(def(a))) - (isType(b, 'Land') ? 0 : cmc(def(b))))[0];
        if (q) { discardCard(g, q); extraSac ??= q; }
      }
    }

    if (ex.sacX) { const n = o.x ?? 0; const cands = p.battlefield.filter(q => isType(q, 'Creature')); const pick = (o.sacs ?? []).map(u => cands.find(q => q.uid === u)).filter((q): q is Card => !!q); const list = [...pick, ...cands.filter(q => !pick.includes(q)).sort((a, b) => valueOf(g, a) - valueOf(g, b))].slice(0, n); for (const q of list) { q.lki = isType(q, 'Creature') ? { p: power(g, q), t: toughness(g, q) } : undefined; log(g, `${p.name} sacrifices ${nm(q)} (additional cost).`); extraSac ??= q; sacrifice(g, q); } }
  }
  if (d.jumpStart && (z === 'flashback' || o.flashback)) { const pick = (o.discards ?? []).map(u => p.hand.find(q => q.uid === u && q !== c)).filter((q): q is Card => !!q); const rest = p.hand.filter(q => q !== c && !pick.includes(q)).sort((a, b) => (isType(a, 'Land') ? 0 : cmc(def(a))) - (isType(b, 'Land') ? 0 : cmc(def(b)))); const q = [...pick, ...rest][0]; if (q) { discardCard(g, q); log(g, `${p.name} discards ${nm(q)} (jump-start).`); } }
  if (o.bargain && d.bargain) {
    const cands = bargainCands(g, pid, c);
    const pick = (o.sacs ?? []).map(u => cands.find(q => q.uid === u)).filter((q): q is Card => !!q);
    const tgt = pick[0] ?? cands.sort((a, b) => valueOf(g, a) - valueOf(g, b))[0];
    if (tgt) { log(g, `${p.name} bargains, sacrificing ${nm(tgt)}.`); extraSac ??= tgt; sacrifice(g, tgt); c.bargained = true; }
  }
  if (o.emerge && d.emerge) {
    const cands = creatures(p);
    const pick = (o.sacs ?? []).map(u => cands.find(q => q.uid === u)).filter((q): q is Card => !!q);
    const tgt = pick[0] ?? cands.sort((a, b) => cmc(def(b)) - cmc(def(a)))[0];
    if (tgt) { log(g, `${p.name} sacrifices ${nm(tgt)} (emerge).`); extraSac ??= tgt; sacrifice(g, tgt); }
  }
  if (o.casualty !== undefined && d.casualty) {
    const cands = creatures(p).filter(x => power(g, x) >= d.casualty!);
    const pick = (o.sacs ?? []).map(u => cands.find(q => q.uid === u)).filter((q): q is Card => !!q);
    const tgt = pick[0] ?? cands.sort((a, b) => valueOf(g, a) - valueOf(g, b))[0];
    if (tgt) { log(g, `${p.name} pays casualty, sacrificing ${nm(tgt)}.`); extraSac ??= tgt; sacrifice(g, tgt); }
  }
  if (o.conspire && o.conspire.length >= 2) {
    for (const u of o.conspire.slice(0, 2)) { const x = findCard(g, u); if (x && !x.tapped) { x.tapped = true; log(g, `${p.name} taps ${nm(x)} (conspire).`); } }
  }
  { const we = wardExtras(g, pid, (o.targets ?? ts) );
    if (we.discard) { const rest = p.hand.filter(q => q !== c); for (const q of rest.slice(0, we.discard)) discardCard(g, q); }
    if (we.exileGy) { const cs = [...p.graveyard].slice(0, we.exileGy); for (const x of cs) { p.graveyard = p.graveyard.filter(y => y !== x); p.exile.push(x); emit(g, 'leaveGy', { player: pid, from: 'graveyard' }, x); } }
    for (const f of we.sac) { const cand = p.battlefield.filter(q => matches(g, q, f, pid)).sort((a,b)=>valueOf(g,a)-valueOf(g,b))[0]; if (cand) { log(g, `${p.name} sacrifices ${nm(cand)} (ward).`); sacrifice(g, cand); } }
  }
  if (d.discardOrLife) {
    const canDisc = p.hand.filter(q => q !== c).length >= d.discardOrLife.discard;
    const payLife = o.orPay || !canDisc || p.teferi;
    if (payLife) { loseLife(g, pid, d.discardOrLife.life); log(g, `${p.name} pays ${d.discardOrLife.life} life (additional cost).`); }
    else { const pick = (o.discards ?? []).map(u => p.hand.find(q => q.uid === u && q !== c)).filter((q): q is Card => !!q); const rest = p.hand.filter(q => q !== c && !pick.includes(q)); for (const q of [...pick, ...rest].slice(0, d.discardOrLife.discard)) discardCard(g, q); }
  }
  if (orCost && !payInstead) {
    const cands = p.battlefield.filter(q => matches(g, q, orCost.sacF.f, pid)); const pick = (o.sacs ?? []).map(u => cands.find(q => q.uid === u)).filter((q): q is Card => !!q);
    const list = [...pick, ...cands.filter(q => !pick.includes(q)).sort((a, b) => valueOf(g, a) - valueOf(g, b))].slice(0, orCost.sacF.n);
    for (const q of list) { log(g, `${p.name} sacrifices ${nm(q)} (additional cost).`); sacrifice(g, q); }
  }
  if (p4bGy) c.p4bGyExile = true; else delete c.p4bGyExile;
  for (const z2 of ['hand', 'command', 'graveyard', 'exile', 'library'] as const) p[z2] = p[z2].filter(x => x !== c);
  for (const q of g.players) if (q !== p && q.graveyard.includes(c)) { q.graveyard = q.graveyard.filter(x => x !== c); emit(g, 'leaveGy', { player: q.id, from: 'graveyard' }, c); } // Phase 4b: cast from another player's graveyard
  delete c.mayPlay; delete c.warpAfter; if (o.warp) { c.warpCast = true; g.warpTurn = g.turn; } else delete c.warpCast;
  c.morphCast = o.morph || undefined; c.impendCast = o.impending || undefined;
  if (o.door !== undefined) c.doorCast = o.door;
  if (fromCmd) { p.casts[c.id] = (p.casts[c.id] ?? 0) + 1; if (c.id === p.commanderId) p.commanderCasts = p.casts[c.id]; if ((plan.tags ?? []).includes('opal') && isCommander(g, c)) c.enterCtr = { kind: '+1/+1', n: p.casts[c.id] }; }
  const spliceFx: Effect[] = [];
  if (o.splice?.length) {
    for (const uid of o.splice) {
      const sc = p.hand.find(x => x.uid === uid); const sd = sc && def(sc).splice;
      if (!sc || !sd) continue;
      if (!pay(g, p, sd.cost)) continue; prov2c.push(...(p.lastSpentProv ?? []));
      spliceFx.push(...(def(sc).spell?.effects ?? []));
      log(g, `${p.name} splices ${nm(sc)} onto ${d.name}.`);
    }
  }
  const effects = [...(repFx ?? (d.spell?.modes ? (modes ?? []).flatMap(i => d.spell!.modes!.list[i].effects) : d.spell?.effects ?? [])), ...spliceFx, ...(o.awaken && d.awaken ? [{ op: 'script' as const, kind: 'awaken', n: d.awaken.n }] : [])];
  const targets = slots.map((_, i) => (active.includes(i) ? ts[i] : undefined));
  if (o.morph) hideMorphSpell(c);
  const pub = o.morph ? FACE_DOWN_RULES : d;
  const item: StackItem = { p3dBestow: !!(o.bestow && d.bestow) || undefined, costSacs: extraSac ? [extraSac] : undefined, id: g.nextUid++, kind: 'spell', controller: pid, sourceId: c.id, sourceUid: c.uid, card: c, effects, targetSpec: d.spell?.target, target: targets.find(Boolean), targets, tslots: slots, modes: o.entwine && d.spell?.modes ? d.spell.modes.list.map((_, i) => i) : modes, modeDef: d.spell?.modes, x: o.x ?? 0, kicked: !!o.kicked || !!o.blightPaid, blightPaid: !!o.blightPaid || undefined, flashback: fb || undefined, rebound: z === 'hand' && !!d.rebound && !prepSrc || undefined, label: o.morph ? 'Face-down creature' : d.name, uncounterable: o.morph ? undefined : (d.uncounterable || plan.tags?.some(tg => tg.includes('*Unc')) || (p.nextUncT === g.turn) || undefined), faceDown: o.morph || undefined, evCard: extraSac, spentCols: (plan.cols ?? (['W','U','B','R','G'] as const).filter(k => (cost[k] ?? 0) > 0)).length }; item.spentColors = plan.cols ?? (['W','U','B','R','G'] as const).filter(k => (cost[k] ?? 0) > 0);
  delete c.onAdv; delete c.foretold; delete c.plotted; c.kicked = !!o.kicked; c.dashed = !!o.dash; c.offspringPaid = !!o.offspring; c.blitzed = !!o.blitz; c.bargained = !!o.bargain || !!c.bargained; c.protoCast = !!o.prototype || undefined; c.x = o.x ?? 0; item.buyback = !!o.buyback; c.teamwork = !!team; item.teamwork = !!team; item.event = { player: pid, spent };
  if (d.aftermath) item.awayTo = 'exile';
  g.stack.push(item); if (p.b4gFenrirT === g.turn && d.types.includes('Creature')) { delete p.b4gFenrirT; c.b4gFenrirC = true; } emitTargeted(g, item); c.spentCols = item.spentCols; c.spentColors = item.spentColors; item.spentProv = prov2c; c.spentProv = prov2c; if (p.solarGrantT === g.turn && isType(c, 'Artifact')) { c.gainedSunburst = true; delete p.solarGrantT; log(g, `${nm(c)} gains sunburst.`); }
  const tdesc = targets.filter(Boolean).map(t => describeTarget(g, t)).join(', ');
  log(g, `${p.name} casts ${prepSrc ? 'a copy of ' : ''}${o.morph ? 'a face-down creature' : d.name}${o.warp ? ' for its warp cost' : ''}${o.impending ? ' for its impending cost' : ''}${o.x ? ` (X=${o.x})` : ''}${o.kicked ? ' (kicked)' : ''}${fb ? ' with flashback' : ''}${tdesc ? ` targeting ${tdesc}` : ''}${fromCmd ? ` from the command zone (tax ${2 * (p.casts[c.id] - 1)})` : ''}.`);
  delete c.fbT;
  if (p.spells?.turn !== g.turn) p.spells = { turn: g.turn, n: 0, nonc: 0, isv: 0, ins: 0, x: 0, insI: 0, insS: 0 };
  if (p.spellCols?.turn !== g.turn) p.spellCols = { turn: g.turn, cols: [] }; for (const k of pub.colors) if (!p.spellCols.cols.includes(k)) p.spellCols.cols.push(k);
  if (p.nextUncT === g.turn) delete p.nextUncT;
  if (p.nextImproviseT === g.turn) delete p.nextImproviseT;
  p.spells.n++; if (!pub.types.includes('Creature')) p.spells.nonc++; if (pub.types.includes('Instant') || pub.types.includes('Sorcery') || isTypeOrSub(pub, 'Villain')) p.spells.isv++; if (pub.types.includes('Instant') || pub.types.includes('Sorcery')) { p.spells.ins++; p.isMaxMv = Math.max(p.isMaxMv ?? 0, spent ?? cmc(pub)); }
  if (pub.cost.x) p.spells.x = (p.spells.x ?? 0) + 1;
  // Phase 2a: "your first instant or sorcery / instant / sorcery spell each turn"
  if (pub.types.includes('Instant')) p.spells.insI = (p.spells.insI ?? 0) + 1;
  if (pub.types.includes('Sorcery')) p.spells.insS = (p.spells.insS ?? 0) + 1;
  if (d.name === 'Necromancy') { if (!sorceryTiming(g, pid)) c.p3dNecroFlash = true; else delete c.p3dNecroFlash; } // Phase 3d
  emit(g, 'cast', { player: pid, mv: cmc(pub), spent, nth: { ...p.spells, 'ins:instantorsorcery': p.spells.ins, 'ins:instant': p.spells.insI ?? 0, 'ins:sorcery': p.spells.insS ?? 0 } }, c);
  { const Q = p as Player & { b4gMv?: { turn: number; list: { uid: number; mv: number }[] } }; if (Q.b4gMv?.turn !== g.turn) Q.b4gMv = { turn: g.turn, list: [] }; Q.b4gMv.list.push({ uid: c.uid, mv: cmc(pub) + (d.cost.x ? (o.x ?? 0) * (typeof d.cost.x === "number" ? d.cost.x : 1) : 0) }); }
  if (prov2c.some(pv => provIs(pv, 'treasure')) && p.p2cTreasFirst?.turn !== g.turn) p.p2cTreasFirst = { turn: g.turn, uid: c.uid };
  c.spentCast = spent; if (pub.name === 'Approach of the Second Sun') p.approachCasts = (p.approachCasts ?? 0) + 1;
  if (!o.morph) for (const t of d.triggers ?? []) if (t.on === 'x' && t.ev === 'castSelf') { const pd: Pending = { controller: pid, sourceId: c.id, sourceUid: c.uid, trig: t, event: { player: pid }, evCard: c }; g.pending.push(pd); if (!pub.colors.length) for (const a of p.battlefield) if (def(a).colorlessTrigTwice) { g.pending.push({ ...pd, event: { ...pd.event } }); log(g, `${nm(a)}: ${d.name}'s ability triggers an additional time.`); } }
  if ((o.squad ?? 0) > 0) c.squadN = o.squad;
  const paidCopy = (n: number, why: string, label: string) => {
    if (n <= 0) return;
    g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', ev: 'castSelf', label, effects: [{ op: 'script', kind: 'paidCopies', n, text: why }] }, event: { player: pid }, evCard: c });
  };
  paidCopy(o.replicate ?? 0, 'replicate', `Replicate — copy ${d.name}${(o.replicate ?? 0) > 1 ? ` ${o.replicate} times` : ''}`);
  if (o.casualty !== undefined && d.casualty) paidCopy(1, 'casualty', `Casualty — copy ${d.name}`);
  if (o.conspire && o.conspire.length >= 2) paidCopy(1, 'conspire', `Conspire — copy ${d.name}`);
  if (now) { delete g.castNow; delete c.mayFree; if (g.decision?.kind === 'cast') answerDecision(g, true); return true; }
  acted(g); return true;
}
export interface ActOpts { /** Phase 3a: colored pips paid with 2 life each (K'rrik); omitted = auto */ p3aLifePips?: number; crew?: number[]; targets?: (Target | undefined)[]; x?: number; sacs?: number[]; discards?: number[]; modes?: number[]; /** Prefer these mana sources when paying this activation. */ prefer?: number[] }
export function abilitySlots(a: ActAbility): TSlot[] { if (a.modes) return a.modes.list.flatMap(m => m.tslots ?? []); return a.tslots ?? (a.target ? [slotOf(a.target)] : []); }
const abZoneOk = (p: Player, c: Card, a: ActAbility) => a.zone === 'hand' ? p.hand.includes(c) : a.zone === 'graveyard' ? p.graveyard.includes(c) : p.battlefield.includes(c);
/** Batch 4g: one distinct permanent for each subtype in a.sacEach (lands count their basic land types). */
function sacEachPick(g: Game, p: Player, a: ActAbility, pref: number[]): Card[] | null {
  const need = [...(a.sacEach ?? [])]; const out: Card[] = [];
  const cands = p.battlefield.filter(x => need.some(t => subtypes(def(x)).includes(t)));
  const order = [...cands.filter(x => pref.includes(x.uid)), ...cands.filter(x => !pref.includes(x.uid))];
  const assign = (i: number, used: Set<number>): boolean => {
    if (i >= need.length) return true;
    for (const x of order) if (!used.has(x.uid) && subtypes(def(x)).includes(need[i])) { used.add(x.uid); out.push(x); if (assign(i + 1, used)) return true; out.pop(); used.delete(x.uid); }
    return false;
  };
  return assign(0, new Set()) ? [...out] : null;
}
const sacCands = (g: Game, p: Player, a: ActAbility, src: Card) => a.sacF ? p.battlefield.filter(x => matches(g, x, a.sacF!.f, p.id, src.uid) && (!a.sacF!.other || x !== src)) : [];
/** Creatures that can crew c (untapped, any summoning sickness), cheapest power first. */
const lvOf = (c: Card, kind: string) => kind === 'class' ? c.classLvl ?? 1 : ctr(c, kind);
export const crewCands = (g: Game, pid: number, c: Card) => g.players[pid].battlefield.filter(x => x !== c && !x.tapped && isType(x, 'Creature')).sort((x, y) => power(g, x) - power(g, y));
export function crewPick(g: Game, pid: number, c: Card, n: number, prefer: number[] = []): Card[] | null {
  const cands = crewCands(g, pid, c); const pick: Card[] = []; let s = 0;
  for (const u of prefer) { const x = cands.find(y => y.uid === u); if (x && !pick.includes(x)) { pick.push(x); s += Math.max(0, power(g, x)); } }
  if (s >= n) return pick;
  // smallest single creature that finishes the job, else accumulate from the weakest
  const rest = cands.filter(x => !pick.includes(x)); const one = rest.find(x => s + power(g, x) >= n); if (one) return [...pick, one];
  for (const x of rest) { if (power(g, x) <= 0) continue; pick.push(x); s += power(g, x); if (s >= n) return pick; }
  return null;
}
const tapCands = (g: Game, p: Player, a: ActAbility, src: Card) => a.tapF ? p.battlefield.filter(x => !x.tapped && matches(g, x, a.tapF!.f, p.id) && !(a.tap && x === src)) : [];
/** Mana abilities with an activation cost, offered as activatable mana abilities (they pay their cost). */
const costedManaAbs = (c: Card): ActAbility[] => (def(c).mana ?? []).map((m, i): ActAbility | null => m.cost ? ({
  label: `Add ${m.add.map(x => `{${x === 'ANY' ? 'any' : x}}`).join('')}${m.only ? ' (restricted)' : ''}`, mana: m.cost, tap: m.tap !== false, sac: m.sac, manaAb: true,
  cond: m.cond, effects: [{ op: 'addMana', mana: m.add, n: m.n ?? 1, manaIdx: i } as Effect],
} as ActAbility) : null).filter((a): a is ActAbility => !!a);
export function abilitiesOf(g: Game, c: Card): ActAbility[] {
  const base = [...(def(c).abilities ?? []), ...costedManaAbs(c)];
  if ((def(c) as CardDef & { copyOppActs?: boolean }).copyOppActs && g.players.some(p => p.battlefield.includes(c))) {
    const extra: ActAbility[] = [];
    for (const q of g.players) { if (q.id === ctl(c) || q.lost) continue; for (const x of q.battlefield) { if (!isType(x, 'Creature')) continue;
      for (const a of def(x).abilities ?? []) if (a.loyalty === undefined) extra.push({ ...a, b4eAny: true, label: `${def(x).name}: ${a.label}` } as ActAbility);
      for (const m of def(x).mana ?? []) {
        const tag = m.only || m.uncounter ? `${m.only ?? 'any'}:${x.chosenType ?? ''}${m.uncounter ? '*Unc' : ''}` : undefined;
        const ab: ActAbility & { b4eAny?: boolean } = { label: `${def(x).name}: Add mana${m.only ? ' (restricted)' : ''}`, tap: m.tap !== false, sac: m.sac, mana: m.cost, manaAb: true, b4eAny: true, cond: m.cond, effects: [{ op: 'addMana', mana: m.add, n: m.n ?? 1, b4eTag: tag, b4ePain: m.pain } as Effect] };
        extra.push(ab);
      }
    } }
    return [...base, ...extra];
  }
  if (!def(c).copyActs) return base;
  const p = g.players[ctl(c)];
  const extra: ActAbility[] = [];
  for (const x of p.battlefield) {
    if (x === c || !isType(x, 'Creature') || def(x).name === def(c).name) continue;
    for (const a of def(x).abilities ?? []) extra.push({ ...a, label: `${def(x).name}: ${a.label}` });
    for (const m of def(x).mana ?? []) extra.push({ label: `${def(x).name}: Add mana`, tap: !!m.add, manaAb: true, sac: m.sac, effects: [{ op: 'addMana', mana: m.add, n: m.n ?? 1 }] });
  }
  return [...base, ...extra];
}
/** Drana and Linvala: activated abilities of creatures your opponents control can't be activated. */
function oppCreatureActBlocked(g: Game, pid: number, c: Card): boolean {
  if (!isType(c, 'Creature')) return false;
  return g.players.some(q => q.id !== pid && !q.lost && q.battlefield.some(s => ctl(s) !== pid && (def(s).statics ?? []).some(st => (st.k as string) === 'oppCreaturesCantAct')));
}
/** Phase 1b: power-up cost reduction — reduce `cost` by the card's mana cost (CR 118.7: unmatched coloured reductions reduce generic mana). */
function reduceByManaCost(cost: Cost, mc: Cost | undefined) {
  if (!mc) return;
  let generic = mc.generic ?? 0;
  for (const k of ['W', 'U', 'B', 'R', 'G', 'C'] as const) { let n = mc[k] ?? 0; if (!n) continue; const have = cost[k] ?? 0; const take = Math.min(have, n); if (take) cost[k] = have - take; generic += n - take; }
  for (const h of mc.hyb ?? []) { const i = (cost.hyb ?? []).indexOf(h); if (i >= 0) cost.hyb!.splice(i, 1); else generic += 1; }
  for (const h of mc.phy ?? []) { const i = (cost.phy ?? []).indexOf(h); if (i >= 0) cost.phy!.splice(i, 1); else generic += 1; }
  cost.generic = Math.max(0, (cost.generic ?? 0) - generic);
}
export function canActivate(g: Game, pid: number, c: Card, i: number) {
  const a = abilitiesOf(g, c)[i]; const p = g.players[pid];
  if (!a || !abZoneOk(p, c, a)) return false;
  if (hasKw(c, '_cantactivate')) return false;
  if (oppCreatureActBlocked(g, pid, c)) return false;
  if (g.active !== pid && hasPStatic(g, [g.active], 'oppsCantAct')) { const d0 = def(c); if (d0.types.includes('Artifact') || d0.types.includes('Creature') || d0.types.includes('Enchantment')) return false; }
  if (a.oppOnly ? c.owner === pid : c.owner !== pid) return false;
  if (a.door !== undefined && !(c.unlocked ?? []).includes(a.door)) return false;
  if (a.reconfOff && !condOk(g, pid, { k: 'selfAttached' }, c)) return false;
  if (!(hasPriority(g, pid) || (a.manaAb && g.priority === pid && !g.decision && !g.choice && !g.res && g.started))) return false;
  if (a.forecast && (g.step !== 'upkeep' || g.active !== pid)) return false;
  if (!a.manaAb && g.stack.some(it => it.kind === 'spell' && (it.card ? def(it.card).splitSecond : CARDS[it.sourceId]?.splitSecond))) return false;
  if (a.p4bMinIS !== undefined && !(p.spells?.turn === g.turn && (p.spells.ins ?? 0) >= a.p4bMinIS)) return false; // Phase 4b: Urabrask
  if (((a.sorcery && a.loyalty === undefined) || (a.loyalty !== undefined && !pwInstant(g, c))) && !sorceryTiming(g, pid) && !(a.equip && a.sorcery && g.active === pid && p.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'equipInstant')))) return false;
  if (a.loyalty !== undefined && (c.usedLoyalty === g.turn || (a.loyalty < 0 && ctr(c, 'loyalty') < -a.loyalty))) return false;
  if (a.loyalty !== undefined && !p.battlefield.includes(c)) return false;
  if (a.morphTurn && !c.faceDown) return false;
  if (c.faceDown && !a.morphTurn) return false;
  if (a.once && c.usedLoyalty === -g.turn) return false;
  if (a.p3dBoast && !p3dBoastOk(g, pid, c)) return false;
  if (a.powerUp && c.powerUpUsed) return false;
  if (a.tap && !canTapNow(c)) return false;
  if (a.untap && !c.tapped) return false;
  if (a.sacF && !a.sacX && sacCands(g, p, a, c).length < a.sacF.n) return false;
  if (a.discard && p.hand.filter(x => x !== c && matches(g, x, a.discardF, pid, c.uid)).length < a.discard) return false;
  if (a.life && p.life < a.life) return false;
  if (a.remC) { const rk = a.remC.kind === '*' ? Object.entries(c.counters ?? {}).find(([, n]) => n > 0)?.[0] : a.remC.kind; if (!rk || ctr(c, rk) < a.remC.n) return false; }
  if (a.exileGy && (a.exileGy.self ? !p.graveyard.includes(c) : p.graveyard.filter(x => x !== c && matches(g, x, a.exileGy!.f, pid)).length < a.exileGy.n)) return false;
  if (a.tapF && tapCands(g, p, a, c).length < a.tapF.n) return false;
  if (a.untapF && p.battlefield.filter(x => x.tapped && matches(g, x, a.untapF!.f, pid)).length < a.untapF.n) return false;
  if (a.sacEach && !sacEachPick(g, p, a, [])) return false;
  if (a.crew !== undefined && !crewPick(g, pid, c, a.crew)) return false;
  if (a.station && !crewCands(g, pid, c).length) return false;
  if (a.cond && !condOk(g, pid, a.cond, c)) return false;
  const x: TCtx = { srcId: c.id, srcUid: c.uid };
  if (a.modes ? !modesOk(g, pid, a.modes, x) : !slotsFillable(g, pid, abilitySlots(a), x)) return false;
  if (!a.mana) return true;
  const cut = (def(c).equipColorLess && a.equip ? Math.max(0, ...creatures(p).map(x => def(x).colors.length), 0) : 0) + (a.lessLegend ? p.battlefield.filter(x => def(x).legendary && isType(x, 'Creature')).length : 0);
  const cut2 = actLessCut(g, pid, c, a, a.mana);
  if (a.powerUp && c.enteredTurn === g.turn) { const pc = { ...a.mana, hyb: a.mana.hyb ? [...a.mana.hyb] : undefined, phy: a.mana.phy ? [...a.mana.phy] : undefined }; reduceByManaCost(pc, def(c).cost); if (!planPayment(p, { ...pc, generic: Math.max(0, pc.generic - cut - cut2), x: 0 }, { exclude: a.tap ? c.uid : undefined, wb: a.wb, spend: { act: c, onlyColor: a.spendChosen ? (c.chosenColor ?? 'X') : undefined, b4eAny: !!(a as ActAbility & { b4eAny?: boolean }).b4eAny } })) return false; return true; }
  if (a.equip && forgeFreeOk(g, pid)) return true;
  return !!planPayment(p, { ...a.mana, generic: Math.max(0, a.mana.generic - cut - cut2), x: 0 }, { exclude: a.tap ? c.uid : undefined, wb: a.wb, spend: { act: c, onlyColor: a.spendChosen ? (c.chosenColor ?? 'X') : undefined, b4eAny: !!(a as ActAbility & { b4eAny?: boolean }).b4eAny } });
}
const valueOf = (g: Game, c: Card) => (isType(c, 'Creature') ? power(g, c) + toughness(g, c) : cmc(def(c))) + (c.token ? -2 : 0) + (isCommander(g, c) ? 20 : 0) + (isType(c, 'Land') ? 3 : 0);
export function activate(g: Game, pid: number, uid: number, i: number, opt?: Target | ActOpts) {
  const o: ActOpts = isTarget(opt) ? { targets: [opt] } : opt ?? {};
  const p = g.players[pid]; const c = [...p.battlefield, ...p.hand, ...p.graveyard, ...g.players.flatMap(q => q.battlefield)].find(x => x.uid === uid); if (!c || !canActivate(g, pid, c, i)) return false;
  const a = abilitiesOf(g, c)[i]; if (!a) return false; const slots = abilitySlots(a); const ts = o.targets ?? [];
  let active = slots.map((_, k) => k); let modes: number[] | undefined;
  if (a.modes) { modes = o.modes ?? AI.modes(g, pid, a.modes, c.uid); active = modes.flatMap(k => modeRange(a.modes!, k)); }
  if (!checkTargets(g, pid, slots, ts, active, { srcId: c.id, srcUid: c.uid, xVal: o.x ?? 0 })) return false;
  // costs
  const forgeFree = !!a.equip && forgeFreeOk(g, pid);
  p.lastSpentProv = [];
  if (a.equip) { if (p.equipActT !== g.turn) { p.equipActT = g.turn; p.equipActN = 0; } p.equipActN = (p.equipActN ?? 0) + 1; }
  if (a.mana && !forgeFree) { const cost = { ...a.mana, generic: a.mana.generic + (a.mana.x ?? 0) * (o.x ?? 0) + wardCost(g, pid, ts) + merfolkTax(g, pid, ts, 'taxAct'), life: (a.mana.life ?? 0) + wardLifeCost(g, pid, ts), x: 0 }; if (def(c).equipColorLess && a.equip) { const tgt = ts.map(t => t?.card !== undefined ? findCard(g, t.card) : undefined).find(x => x && isType(x, 'Creature')); cost.generic = Math.max(0, cost.generic - (tgt ? def(tgt).colors.length : 0)); } if (a.lessLegend) cost.generic = Math.max(0, cost.generic - p.battlefield.filter(x => def(x).legendary && isType(x, 'Creature')).length); if (a.equip && p.battlefield.filter(x => isType(x, 'Artifact')).length >= 3 && liveSources(g).some(s => ctl(s) === pid && (def(s).statics ?? []).some(st => st.k === 'equip0Metalcraft'))) cost.generic = 0; cost.generic = Math.max(0, cost.generic - actLessCut(g, pid, c, a, cost)); if (a.powerUp && c.enteredTurn === g.turn) reduceByManaCost(cost, def(c).cost); if (!pay(g, p, cost, { exclude: a.tap ? c.uid : undefined, wb: a.wb, spend: { act: c, onlyColor: a.spendChosen ? (c.chosenColor ?? 'X') : undefined, b4eAny: !!(a as ActAbility & { b4eAny?: boolean }).b4eAny }, prefer: o.prefer, p3aLifePips: o.p3aLifePips })) return false; }
  else if ((wardCost(g, pid, ts) || wardLifeCost(g, pid, ts) || merfolkTax(g, pid, ts, 'taxAct')) && !pay(g, p, { generic: wardCost(g, pid, ts) + merfolkTax(g, pid, ts, 'taxAct'), life: wardLifeCost(g, pid, ts) }, { exclude: a.tap ? c.uid : undefined, spend: { act: c, onlyColor: a.spendChosen ? (c.chosenColor ?? 'X') : undefined, b4eAny: !!(a as ActAbility & { b4eAny?: boolean }).b4eAny }, prefer: o.prefer })) return false;
  { const wbl = wardBlightAmounts(g, pid, ts); const used: number[] = []; for (const n of wbl) { const uid = pickBlightUid(g, pid, used); if (uid === undefined || !payBlight(g, pid, n, uid)) return false; used.push(uid); } }
  const lki = isType(c, 'Creature') && p.battlefield.includes(c) ? { p: power(g, c), t: toughness(g, c) } : undefined;
  if (a.tap) c.tapped = true;
  if (a.untap) { c.tapped = false; c.untapSeen = false; emit(g, 'untaps', { player: pid }, c); }
  if (a.life) loseLife(g, pid, a.life);
  if (a.remC) { const rk = a.remC.kind === '*' ? Object.entries(c.counters ?? {}).find(([, n]) => n > 0)?.[0] : a.remC.kind; if (rk) addCounters(g, c, rk, -a.remC.n); }
  if (a.loyX) { const L = ctr(c, 'loyalty'); o.x = Math.max(0, Math.min(L, o.x ?? (L > 1 ? L - 1 : L))); }
  if (a.loyalty !== undefined) { addCounters(g, c, 'loyalty', a.loyX ? -(o.x ?? 0) : a.loyalty); c.usedLoyalty = g.turn; }
  if (a.once) c.usedLoyalty = -g.turn;
  if (a.p3dBoast) c.p3dBoastT = { turn: g.turn, n: (c.p3dBoastT?.turn === g.turn ? c.p3dBoastT.n : 0) + 1 };
  if (a.powerUp) c.powerUpUsed = true;
  if (a.station) { const cs = crewCands(g, pid, c); const x = cs.find(y => y.uid === o.crew?.[0]) ?? cs[cs.length - 1]; x.tapped = true; o.x = Math.max(0, power(g, x)); log(g, `${p.name} taps ${nm(x)} to station ${nm(c)} (${o.x}).`); }
  if (a.crew !== undefined) { const cs = crewPick(g, pid, c, a.crew, o.crew)!; for (const x of cs) x.tapped = true; log(g, `${p.name} crews ${nm(c)} with ${cs.map(nm).join(', ')}.`); }
  if (a.tapF) { const cs = tapCands(g, p, a, c).sort((x, y) => power(g, x) - power(g, y)).slice(0, a.tapF.n); for (const x of cs) x.tapped = true; }
  if (a.untapF) { const cs = p.battlefield.filter(x => x.tapped && matches(g, x, a.untapF!.f, pid)).sort((x, y) => power(g, x) - power(g, y)).slice(0, a.untapF.n); for (const x of cs) { x.tapped = false; log(g, `${p.name} untaps ${nm(x)}.`); } }
  if (a.sacEach) { const cs = sacEachPick(g, p, a, o.sacs ?? []) ?? []; for (const x of cs) { log(g, `${p.name} sacrifices ${nm(x)}.`); sacrifice(g, x); } if (a.zone === 'graveyard' && !p.graveyard.includes(c)) return false; }
  let costDiscards: Card[] = [];
  if (a.p3cDiscardX && p.hand.filter(x => x !== c).length < (o.x ?? 0)) return false;
  if (a.p3cDiscardX) { const n = o.x ?? 0; const pick = (o.discards ?? []).map(u => p.hand.find(x => x.uid === u)).filter((x): x is Card => !!x && x !== c); const rest = p.hand.filter(x => x !== c && !pick.includes(x)).sort((x, y) => (isType(x, 'Land') ? 0 : cmc(def(x))) - (isType(y, 'Land') ? 0 : cmc(def(y)))); costDiscards = [...pick, ...rest].slice(0, n); for (const x of costDiscards) discardCard(g, x); }
  if (a.discard) { const pick = (o.discards ?? []).map(u => p.hand.find(x => x.uid === u)).filter((x): x is Card => !!x && x !== c && matches(g, x, a.discardF, pid, c.uid)); const rest = p.hand.filter(x => x !== c && !pick.includes(x) && matches(g, x, a.discardF, pid, c.uid)).sort((x, y) => (isType(x, 'Land') ? 0 : cmc(def(x))) - (isType(y, 'Land') ? 0 : cmc(def(y)))); costDiscards = [...pick, ...rest].slice(0, a.discard); for (const x of costDiscards) discardCard(g, x); }
  if (a.exileGy) { const cs = a.exileGy.self ? [c] : p.graveyard.filter(x => x !== c && matches(g, x, a.exileGy!.f, pid)).slice(0, a.exileGy.n); for (const x of cs) { p.graveyard = p.graveyard.filter(y => y !== x); p.exile.push(x); emit(g, 'leaveGy', { player: pid, from: 'graveyard' }, x); } }
  if (a.zone === 'hand' && !a.forecast && !a.keepInHand) {
    if (a.exileSelf) { p.hand = p.hand.filter(x => x !== c); p.exile.push(c); log(g, `${p.name} exiles ${nm(c)} from their hand.`); }
    else { p.hand = p.hand.filter(x => x !== c); putInGy(g, c, 'hand'); c.discarded = g.turn; p.discN = p.discT === g.turn ? (p.discN ?? 0) + 1 : 1; p.discT = g.turn; log(g, `${p.name} discards ${nm(c)} (${a.label.split(':')[0]}).`); emit(g, 'discard', { player: pid }, c); if (/cycling/i.test(a.label)) { c.x = o.x ?? 0; emit(g, 'cycled', { player: pid, amount: o.x ?? 0 }, c); } }
  }
  let sacked: Card[] = [];
  if (a.sacF) { const cands = sacCands(g, p, a, c); const pick = (o.sacs ?? []).map(u => cands.find(x => x.uid === u)).filter((x): x is Card => !!x); sacked = [...pick, ...cands.filter(x => !pick.includes(x)).sort((x, y) => valueOf(g, x) - valueOf(g, y))].slice(0, a.sacX ? Math.min(o.x ?? pick.length, cands.length) : a.sacF.n); if (a.sacX) o.x = sacked.length; }
  const label = `${nm(c)}: ${a.label}`;
  const item: StackItem = { id: g.nextUid++, kind: 'ability', controller: pid, sourceId: c.id, sourceUid: c.uid, effects: modes ? modes.flatMap(k => a.modes!.list[k].effects) : a.effects, targetSpec: a.target, targets: slots.map((_, k) => (active.includes(k) ? ts[k] : undefined)), tslots: slots, modes, x: o.x ?? 0, label, srcLki: lki, evCard: sacked[0], costDiscards };
  item.target = item.targets!.find(Boolean);
  log(g, `${p.name} activates ${label}${item.targets!.some(Boolean) ? ` → ${item.targets!.filter(Boolean).map(t => describeTarget(g, t)).join(', ')}` : ''}.`);
  for (const s of sacked) { item.srcLki ??= undefined; s.lki = { p: power(g, s), t: toughness(g, s) }; if (a.sacFExile) { log(g, `${p.name} exiles ${nm(s)}.`); exileCard(g, s); continue; } log(g, `${p.name} sacrifices ${nm(s)}.`); sacrifice(g, s); }
  if (a.sac) { log(g, `${p.name} sacrifices ${nm(c)}.`); sacrifice(g, c); }
  if (a.returnSelf && p.battlefield.includes(c)) { log(g, `${p.name} returns ${nm(c)} to its owner's hand.`); moveCard(g, c, 'hand'); }
  if (a.morphTurn) { delete c.faceDown; layer(g); if (CARDS[c.id]?.megamorph) { addCounters(g, c, '+1/+1', 1); log(g, `${nm(c)} is turned face up and gets a +1/+1 counter (megamorph).`); } else log(g, `${nm(c)} is turned face up.`); emit(g, 'turnedFaceUp', { player: pid }, c); acted(g); return true; }
  if (a.exileSelf && !p.exile.includes(c)) { if (p.graveyard.includes(c)) { p.graveyard = p.graveyard.filter(x => x !== c); p.exile.push(c); log(g, `${nm(c)} is exiled.`); emit(g, 'leaveGy', { player: pid, from: 'graveyard' }, c); } else if (p.battlefield.includes(c)) exileCard(g, c); }
  if (a.exert) { c.skipUntap = pid; log(g, `${nm(c)} is exerted.`); }
  if (a.manaAb) { item.manaTap = !!a.tap; g.res = { item, i: 0, ans: {}, chosen: [], created: [], mana: true }; continueRes(g); emit(g, 'tappedForMana', { player: pid, mana: g.lastMana }, c); emit(g, 'activate', { player: pid, kind: 'manaAb' }, c); if (g.winner === null && !g.decision) { /* mana abilities don't pass priority */ } return true; }
  item.spentProv = [...(p.lastSpentProv ?? [])];
  g.stack.push(item); emitTargeted(g, item);
  hooksReady().onActivated(g, item);
  emit(g, 'activate', { player: pid, amount: item.id }, c);
  acted(g); return true;
}

/** "Triggers only once each turn" is tracked per trigger, so a permanent with two such triggers (Jin-Gitaxias) can use each once. */
const onceTrigMap = new WeakMap<Card, { turn: number; keys: Set<string> }>();
const onceKey = (t: TriggerDef) => `${t.ev ?? ''}|${t.label ?? ''}`;
function onceTrigUsed(src: Card, t: TriggerDef, turn: number) { const m = onceTrigMap.get(src); return !!m && m.turn === turn && m.keys.has(onceKey(t)); }
/** Phase 2b: a batched zone trigger whose batch has no matching cards did not trigger, so it is not counted as used. */
function unmarkOnceTrig(src: Card, t: TriggerDef, turn: number) { const m = onceTrigMap.get(src); if (m && m.turn === turn) m.keys.delete(onceKey(t)); }
function markOnceTrig(src: Card, t: TriggerDef, turn: number) { let m = onceTrigMap.get(src); if (!m || m.turn !== turn) { m = { turn, keys: new Set() }; onceTrigMap.set(src, m); } m.keys.add(onceKey(t)); }
export {
  checkTargets, lvOf, markOnceTrig, unmarkOnceTrig, modesOk, onceTrigUsed, oppCreatureActBlocked, payWardExtra, valueOf, wardCost, wardExtras, wardLifeCost,
};


/** Phase 3d: Boast — only if this creature attacked this turn, and only once each turn (twice if a permanent you control says so, on your turn). */
export function p3dBoastOk(g: Game, pid: number, c: Card): boolean {
  if (c.atkT !== g.turn) return false;
  const twice = g.active === pid && g.players[pid].battlefield.some(s => def(s).p3dBoastTwice);
  const used = c.p3dBoastT?.turn === g.turn ? c.p3dBoastT.n : 0;
  return used < (twice ? 2 : 1);
}

/** Phase 3d: conditional flash. True if the spell may be cast now as though it had flash. */
export function p3dFlashOk(g: Game, pid: number, c: Card, d: CardDef, o: CastOpts): boolean {
  if (d.p3dFlashPay) return !!o.p3dFlashPay;
  if (d.p3dFlashIf) {
    const slots = spellSlots(d);
    if (!slots.length) return false;
    return slotTargets(g, pid, slots[0], { srcId: c.id, srcUid: c.uid }).some(t => p3dFlashTargetOk(g, pid, d, t));
  }
  return false;
}
export function p3dFlashTargetOk(g: Game, pid: number, d: CardDef, t: Target | undefined): boolean {
  if (!t || t.card === undefined) return false;
  const tc = findCard(g, t.card);
  if (!tc) return false;
  if (d.p3dFlashIf === 'commander') return isCommander(g, tc);
  if (d.p3dFlashIf === 'yours') return ctl(tc) === pid;
  return false;
}
