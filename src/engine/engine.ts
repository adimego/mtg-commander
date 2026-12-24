import cardData from '../data/cards.json';
import deckData from '../data/decks.json';
import { CEFx, Color, ManaSym, COLORS, Cost, TargetSpec, Filter, TSlot, Amt, Ref, PRef, Cond, TokenSpec, Effect, ActAbility, TriggerDef, CardDef, DeckDef, Modes, ManaAbility, Static, Replacement } from './types';
import { runFrc, ensureIncubator } from './frc';
import { runTrek } from './trek';
import { runSoc } from './soc';
import { runFic } from './fic';
import { runEcc } from './ecc';
import { runEoc } from './eoc';
import { runFdc } from './fdc';
import { runB3 } from './b3';
import { runB4 } from './b4';
import { recordActivated } from './b4d-run';
import { applyReplacements, addTempRepl, planTokenEvent, planTokenEventFull, clearEotRepls } from './replacements';
import { b4gScan, applyB4gLayers } from './b4g-run';
export * from './types';

export const CARDS: Record<string, CardDef> = Object.fromEntries((cardData as unknown as CardDef[]).map(c => [c.id, c]));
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

export interface Card { /** Batch 4g: Summon: Fenrir II extra counter */ b4gFenrirC?: boolean; foretoldUsedT?: number; /** cast for its alternative mana cost (Baleful Mastery) */ altPaid?: boolean; /** Carpet of Flowers: turn its mana was added */ carpetT?: number; enterTapped?: boolean; giftPromised?: boolean; giftTo?: number; parapetUsed?: number[]; scourgeT?: number; 
  /** player it was attacking, and who controlled it, when it last left the battlefield */ leftAtk?: number; leftCtl?: number; /** persist will return it */ willPersist?: boolean; /** Thriving land's chosen color */ chosenColor?: Color; /** turn Mirrormind Crown's replacement was used */ crownT?: number;
  /** may be played from exile by this player (cross-owner) */ playBy?: number; /** play it without paying its mana cost */ playFree?: boolean; /** mana of any type can be spent to cast it */ anyMana?: boolean; /** exile it instead of putting it into a graveyard after it resolves */ exileAfter?: boolean; /** creatures that convoked it */ convokedBy?: number[]; /** can't be sacrificed through this turn */ noSacT?: number;
  /** Archnemesis: the player this Aura enchants */ encP?: number; /** counters it had when it last left the battlefield */ lastCtrs?: Record<string, number>; /** until-EOT keyword loss */ loseKwT?: { kws: string[]; t: number }; /** Enduring: returned as a noncreature enchantment */ asEnch?: boolean; /** Captain America, Living Legend: turn it was untapped / was already tapped */ capT?: number; preTapT?: number; tapSeen?: boolean; /** Folk Hero: turn its granted ability triggered */ folkT?: number;
  /** suspended in exile (time counters in counters.time) */ suspended?: boolean; /** cast via suspend: gains haste when it enters */ susHaste?: boolean; /** exiled with this source uid (Negative Zone Portal) */ exBy?: number;
  /** a copy of a spell (ceases to exist when it leaves the stack) */ isCopy?: boolean; /** Cosmic Crucible: turn it last copied */ copyT?: number;
  /** extra counters to put on as it enters (Spark Double) */ enterCtr?: { kind: string; n: number };
  /** copy effects: original card id, and 'until end of turn' marker */ origId?: string; copyEot?: number;
  /** Room: unlocked door indexes; door paid when this was cast */ unlocked?: number[]; doorCast?: number;
  /** cast for its morph cost; consumed as it enters face down */ morphCast?: boolean; /** cast for impending; consumed as it enters with time counters */ impendCast?: boolean; /** impending permanent: not a creature while it has a time counter */ impend?: boolean;
  /** Serra's Emissary: you and creatures you control have protection from this card type */ protType?: string; /** Windcrag Siege mode */ siege?: 'mardu' | 'jeskai'; /** Isshin-style extra attack trigger while chosen */ atkTwice?: boolean;
  /** combat damage dealt to this player during the current damage step */ hitVs?: number; /** Nissa: resolutions of her landfall this turn */ nissaR?: number;
  /** 'choose one that hasn't been chosen' (Kimoyo Beads) */ chosenModes?: number[];
  /** vow counter: can't attack this player */ vowVs?: number; /** must attack this player each combat until turn t */ mustAtk?: { pid: number; t: number };
  /** source uid -> turn it last dealt damage to this */ dmgBy?: Record<number, number>; /** turn this was last dealt damage */ dmgT?: number;
  evoked?: boolean; discarded?: number; webSlung?: boolean; earthbent?: boolean;
  /** entered from a resolving spell ("if you cast it") */ wasCast?: boolean; mockDone?: boolean; necroBy?: number; terraT?: number; monT?: number; monUsed?: string[]; addSubP?: string[]; /** Maze of Ith: prevent combat damage to and by this creature this turn */ mazeT?: number; /** Mox Diamond: land already discarded as it would enter */ enterPaid?: boolean; /** characteristics as it last left the battlefield (granted abilities included) */ lkiDef?: CardDef; /** front-face id while the back face is up */ face?: string; /** on an adventure (exile) */ onAdv?: boolean; /** exiled by rebound on this turn */ reboundT?: number; /** turn it was foretold */ foretold?: number;
  /** 'As this enters, choose a creature type' */ chosenType?: string;
  /** Soulbond: uid of the paired creature. */ pair?: number;
  /** CR 406.3: players who have looked at this face-down exiled card (they may keep looking while it stays exiled). */ fdSeen?: number[];
  /** Batch 4f: was tapped at the last untap scan (to notice untaps that no effect announced) */ untapSeen?: boolean;
  /** Batch 4f: entered the battlefield tapped (Amulet of Vigor) */ etbWasTapped?: boolean;
  /** Batch 4f: token copy remembers the permanent it copies (Ocelot Pride) */ copyOfUid?: number;
  /** Batch 4f: put onto the battlefield by Kodama of the East Tree's ability */ kodamaBy?: number;
  /** Batch 4f: until end of turn, can't be blocked by creatures of this color (Skrelv) */ noBlockColorT?: { color: string; t: number };
  /** Batch 4f: 'protection from chosen' granted until end of turn (cleared at cleanup) */ chosenProtT?: number;
  /** Batch 4f: chosen Jeskai / Temur mode (Frostcliff Siege) */ siegeMode?: 'jeskai' | 'temur';
  /** Champion: uid of the exiled card. */ champ?: number;
  /** Doesn't untap during this player's next untap step. */ freeze?: number;
  /** A flood counter on this land makes it an Island (Aquitect's Will, Eluge). */ floodIsle?: boolean;
  /** Loses all abilities while this permanent's uid is on the battlefield (Tishana's Tidebinder). */ loseSrc?: number;
  uid: number; id: string; owner: number; tapped: boolean; sick: boolean; damage: number; pp: number; pt: number; deathtouched?: boolean; attacking?: number; blockedBy?: number[]; blocking?: number; atkT?: number;
  token?: boolean; counters?: Record<string, number>; kw?: string[]; attachedTo?: number; regen?: number; goad?: { by: number; turn: number; untilSrc?: number }; snwPt?: boolean; exertedTurn?: number; grilkaT?: number; fightT?: number; squadN?: number; manifest?: boolean;
  /** static-ability layer results (recomputed by layer()) */ sp?: number; st?: number; skw?: string[]; monstrous?: boolean; /** unearthed: exiled instead if it would leave the battlefield */ unearthed?: boolean; /** turn this card was put into its current zone from the battlefield */ fromBfT?: number; /** source uid that assimilated this permanent */ assimBy?: number; /** keywords granted with no duration */ pkw?: string[]; manaN?: number; /** extra mana when tapped for mana (Nissa) */ manaX?: ManaSym[];
  /** Sting-style: attacked players this turn */ atkHist?: { turn: number; pids: number[] }; /** Black Gate: can't be blocked by creatures this player controls this turn */ noBlockByP?: { pid: number; t: number }; usedLoyalty?: number; /** owner when controlled by someone else */ realOwner?: number; /** attacking this planeswalker uid */ atkPw?: number;
  /** times this has attacked this turn (Moraug) */ atkTimes?: number;
  /** unique colors of mana spent to cast this (sunburst / converge) */ spentCols?: number; /** actual colors spent to cast this */ spentColors?: string[]; /** a granted sunburst replacement this spell */ gainedSunburst?: boolean; /** state trigger already announced at winAtCharge */ winAtSeen?: boolean;
  /** which simultaneous event batch it left the battlefield in (look-back for Teysa-style doublers) */ leftK?: string;
  /** has flashback (cost = its mana cost) until end of this turn (Snapcaster Mage, Past in Flames) */ fbT?: number;
  /** Case: solved (CR 702.169) */ solved?: boolean;
  /** 'becomes a creature' until end of turn */ anim?: { p: number; t: number; kw?: string[]; prevent?: boolean; ts?: number; perm?: boolean }; /** layered characteristics (layer()); def() returns this */ eff?: CardDef; /** timestamp (entered the battlefield / emblem created) */ ts?: number; faceDown?: boolean; /** prepare mechanic: this creature is prepared */ prepared?: boolean; /** a castable copy of the prepare spell of this permanent (lives in the command zone) */ prepFor?: number; /** warped: castable from exile after this turn */ warpAfter?: number; /** Class level (starts at 1) */ classLvl?: number; /** cast using teamwork */ teamwork?: boolean; /** sneak: attack to inherit on entering; set once the sneak cost was paid */ sneakAtk?: { attacking: number; atkPw?: number }; sneakPaid?: boolean; /** turn this mount became saddled */ saddled?: number; /** this spell was cast for its warp cost */ warpCast?: boolean; /** Ugin: exiled card returned when this token leaves */ linkRet?: number; /** effects lasting until a player's next turn */ nx?: { by: number; p: number; t: number; kw: string[] }; kicked?: boolean; dashed?: boolean; offspringPaid?: boolean; renowned?: boolean; exploited?: boolean; bargained?: boolean; blitzed?: boolean; tributePaid?: boolean; tributePending?: boolean; plotted?: number; protoCast?: boolean; encoded?: { id: string; owner: number; uid: number }[]; skipUntap?: number; alsoBlocking?: number[]; exileIfDiesT?: number; /** loyalty lost to compleated (phyrexian life) */ compleat?: number; /** subtypes / colors added by effects */ addSub?: string[]; addColors?: Color[]; /** turn it entered the battlefield */ enteredTurn?: number; /** turn a counter was last put on it */ gotCtrT?: number; /** keywords this loses (Colossus Hammer) */ lkw?: string[]; x?: number; mayPlay?: number; castFrom?: 'hand' | 'command' | 'flashback' | 'exile' | 'graveyard' | 'mayhem' | 'library'; escaped?: boolean; /** turn this card was drawn */ drawnT?: number; /** may cast it from exile without paying its mana cost this turn */ mayFree?: number; flicker?: number; /** Batch 3: mana spent to cast this */ spentCast?: number; /** Soul Stone harnessed */ harnessed?: boolean; /** Kardur: must attack a player other than this one until their next turn */ kardurBy?: number; /** Whip of Erebos: exile instead of leaving the battlefield */ whipExile?: boolean; lki?: { p: number; t: number };
}
export interface Player { b4gHandMinus?: number; /** Batch 4g */ b4gCantCastT?: number; b4gNoAtkT?: number; b4gGraceT?: number; b4gPersistRT?: number; b4gNcLockT?: number; b4gFenrirT?: number; equipActT?: number; equipActN?: number; /** Savage Ventmaw mana kept until end of turn */ ventEot?: number;
  /** Progenitor's Icon: next spell of this type this turn has flash */ flashT?: { type: string; turn: number }; /** Conduit of Worlds: can't cast more spells on this turn */ noCastT?: number; /** Lady Loki: first I/S/Villain spell handled */ ladyT?: number;
  /** cards discarded on turn discT */ discN?: number;
  /** permanents phased out until this player's next turn */ phased?: Card[];
  /** Photon: mana tagged @keep stays until end of this turn */ keepT?: number; /** Willie Lumpkin: can't attack this player during turn <= t */ noAtkVs?: { pid: number; t: number }[];
  /** players attacked during this player's most recent turn */ atkDefs?: { turn: number; defs: number[] }; /** colors of spells cast this turn */ spellCols?: { turn: number; cols: string[] }; /** turn of last discard */ discT?: number;
  id: number; /** colors opponents' lands could produce / lands you control could produce / among your legendary permanents (kept by layer()) */ oppCols?: string[]; mineCols?: string[]; legCols?: string[]; /** Jace, Multiverse Architect: can't attack Jaces controlled by `by` this turn */ noAtkJace?: { by: number; turn: number }[]; name: string; human: boolean; life: number; deckName: string; commanderId: string; commanderCasts: number; commanderIds: string[]; casts: Record<string, number>; identity: Color[];
  library: Card[]; hand: Card[]; battlefield: Card[]; graveyard: Card[]; exile: Card[]; command: Card[]; cmdDamage: Record<string, number>; lost: boolean; landPlayed: boolean; mulligans: number; drewEmpty?: boolean;
  /** spells cast this turn (all / noncreature / instant-sorcery-or-villain / instant-or-sorcery / with {X}) */ spells?: { turn: number; n: number; nonc: number; isv: number; ins: number; x?: number };
  /** creatures that died under this player's control this turn */ diedN?: number; diedT?: number; /** turn a modified creature died under this player's control */ modDied?: number; /** Channel: may pay 1 life to add {C} this turn */ channel?: number; /** city's blessing (ascend) */ blessing?: boolean; isMaxMv?: number; leftGyT?: number; flashAll?: number; /** turns this player has begun (Starting Town) */ turnsTaken?: number; /** Batch 3 player flags */ noMaxHandP?: boolean; uncSpellsT?: number; hexUB?: number; lifeLockT?: number; ncLockT?: number; nextImproviseT?: number; creatureAbHaste?: boolean; approachCasts?: number; inkPrev?: number; inkN?: number; /** you put a counter on a permanent this turn */ ctrPutT?: number;
  /** Chainer, Nightmare Adept: creature spells you may still cast from your graveyard this turn */ chainer?: { turn: number; n: number };
  /** experience counters (Meren) */ experience?: number;
  /** Forgotten Cellar: may cast spells from the graveyard this turn */ gyCastT?: number;
  /** noncombat damage dealt by red sources this player controlled this turn (Temple of Power) */ redNc?: { turn: number; n: number };
  /** poison counters */ poison?: number; /** energy counters ({E}) */ energy?: number; /** turn a permanent you controlled last left the battlefield */ leftTurn?: number; /** Storied: enduring story */ enduring?: boolean; /** Start your engines! speed (1-4) */ speed?: number; speedTurn?: number; /** firebending {R} that lasts until end of combat */ fireMana?: number; /** floating mana; each unit is a symbol like 'G', 'C', 'W|U' or 'ANY' */ pool: string[]; gained: number; lostLife: number; emblems?: Card[]; extraTurns?: number; extraLands?: number; landsPlayed?: number; /** Muldrotha types already used this turn */ muldrothaTypes?: { turn: number; types: string[] }; /** Exploration Broodship uses this turn */ broodUsed?: { turn: number; uids: number[] }; /** Solar Array: next artifact spell this turn gains sunburst */ solarGrantT?: number; /** a nontoken permanent was sacrificed this turn */ sacNontokenT?: number;
  /** cards drawn this turn ({turn, n}) */ drawn?: { turn: number; n: number }; /** may cast sorceries at instant speed until their next turn */ flashSorc?: boolean; /** turn on which their creature spells can't be countered */ uncCreatures?: number; /** token creation doubled until end of this turn */ tokDouble?: number;
  /** last "can't lose" reason already announced (Platinum Angel / Darksteel Angel) */ angelWhy?: string; /** Teferi's Protection: life total can't change and protection from everything, until this player's next turn */ teferi?: boolean; /** The One Ring: protection from everything until this player's next turn (does not lock life totals or phase permanents out) */ protAll?: boolean; /** prevent all damage that would be dealt to this player, until their next turn */ dmgShield?: boolean; /** creatures that entered under this player's control this turn */ etbN?: number; etbT?: number; /** nonland permanents that entered under this player this turn (celebration) */ nlEtbN?: number; nlEtbT?: number; /** first life-gain turn for Vanguard Seraph */ vanguardGainT?: number; /** combat+noncombat damage received this turn */ dmgThisTurn?: number; /** you dealt combat damage to a player with an Assassin or a commander this turn */ freerunT?: number; /** Circle of Protection: prevent the next damage to you from a color this turn */ preventColor?: { color: string; turn: number }[];  /** creatures that attacked this turn */ atkN?: number; /** total power of creatures that attacked this turn */ atkPow?: number; atkPowT?: number; /** opponent ids you attacked this turn */ atkOpps?: number[]; /** tokens you created this turn */ tokN?: number; tokT?: number; /** All-Out Assault: untap everything the next time you attack */ untapAtk?: number;
  /** Võx: this turn, next artifact creature and next spacecraft have undaunted */ voxUndaunted?: number; voxArt?: boolean; voxShip?: boolean;
  /** Silence: opponents can't cast spells this turn */ silenceT?: number; /** Mistrise: next spell this turn is uncounterable */ nextUncT?: number; /** you have hexproof this turn */ hexproofT?: number;
}
export interface Target { player?: number; card?: number; stack?: number }
export interface GameEvent { /** Batch 4g combatBatch: the damaged player */ b4gTo?: number;  /** 'activate' events: stack id of the activated ability (amount); kind 'manaAb' for mana abilities */ firstDrawStep?: boolean; /** controller of the resolving effect that caused it */ by?: number; /** nth spell this turn by kind (cast events) */ nth?: { n: number; nonc: number; isv: number; x?: number }; /** mana spent to cast the spell */ spent?: number; player?: number; mv?: number; amount?: number; kind?: string; from?: string; /** defending player for "attack a player" batches */ vs?: number; /** mana symbols just produced */ mana?: string[] }
export interface StackItem { /** mana ability that tapped its source */ manaTap?: boolean; /** unique colors of mana spent to cast (converge) */ spentCols?: number; spentColors?: string[];
  /** permanent spell with asEnters: resolving through its replacement steps */ aeDone?: boolean;
  /** cards discarded to pay this ability's cost */ costDiscards?: Card[]; /** Batch 4g: permanents sacrificed as an additional cost to cast this spell (Nasty End) */ costSacs?: Card[]; b4gCards?: Card[]; id: number; kind: 'spell' | 'ability' | 'trigger'; controller: number; sourceId: string; sourceUid: number; card?: Card; effects: Effect[]; targetSpec?: TargetSpec; target?: Target; label: string; event?: GameEvent; uncounterable?: boolean; trig?: TriggerDef;
  /** where a resolved spell goes instead of the graveyard */ awayTo?: 'bottom' | 'exile' | 'shuffleIn' | 'seventh';
  targets?: (Target | undefined)[]; tslots?: TSlot[]; modes?: number[]; modeDef?: Modes; x?: number; kicked?: boolean; blightPaid?: boolean; buyback?: boolean; teamwork?: boolean; flashback?: boolean; rebound?: boolean; evCard?: Card; ifc?: Cond; srcLki?: { p: number; t: number }; chapter?: boolean; /** links a trigger to the ability Aboleth Spawn may copy */ inst?: number; /** morph: a 2/2 face-down spell. Opponents use the public face; the controller can look at the printed card. */ faceDown?: boolean;
}
export interface Pending { /** 'one or more' batch key */ bk?: string; controller: number; sourceId: string; sourceUid: number; trig: TriggerDef; event?: GameEvent; evCard?: Card; srcLki?: { p: number; t: number }; inst?: number }
export type Decision = { key: string; pid: number; text: string; src?: string } & (
  | { kind: 'may' }
  | { kind: 'pick'; cards: Card[]; min: number; max: number; zone: string; /** players offered alongside the cards (proliferate); chosen players come back as -(pid + 1) */ players?: number[] }
  | { kind: 'scry'; cards: Card[]; mode: 'scry' | 'surveil' }
  | { kind: 'order'; items: Pending[] }
  | { kind: 'orderTop'; cards: Card[]; shuffle?: boolean }
  | { kind: 'color'; options: string[] }
  | { kind: 'ctype'; options: string[]; mode?: 'mine' | 'keep' }
  | { kind: 'player'; players: number[] }
  | { kind: 'cast'; uid: number; free?: boolean });
export interface ResCtx { item: StackItem; i: number; ans: Record<string, unknown>; chosen: Card[]; created: Card[]; done?: boolean; mana?: boolean; excess?: number }
export const STEPS = ['untap', 'upkeep', 'draw', 'main1', 'beginCombat', 'attackers', 'blockers', 'firstStrike', 'damage', 'endCombat', 'main2', 'end', 'cleanup'] as const;
export type Step = typeof STEPS[number];
export interface Watch { uid?: number; ev: string; controller: number; sourceId: string; sourceUid: number; label: string; effects: Effect[]; until: 'eot' | 'yourNext' | 'combat'; by: number; vsYou?: boolean; fightT?: number }
export interface Game { /** 'this turn' delayed triggers (Great Train Heist): fire when a creature `subjCtl` controls deals combat damage to `toPlayer` */ turnWatch?: { turn: number; ev: 'combatDamagePlayer'; toPlayer: number; subjCtl: number; controller: number; sourceId: string; sourceUid: number; label: string; effects: Effect[] }[]; /** Galvanic Iteration: copy the next instant/sorcery this player casts this turn */ nextIS?: { pid: number; turn: number; sourceId: string; sourceUid: number }[];
  /** Palace Jailer: exiled until an opponent of 'by' becomes the monarch */ jail?: { uid: number; by: number }[]; /** exile until the source leaves the battlefield (Oblivion Ring, Static Snare, Mardu Siegebreaker) */ oRing?: { uid: number; src: number }[]; /** event batch id (one per effect) */ batch?: number;
  /** Heroic Sacrifice: damage to pid and their creatures goes to uid this turn */ redirect?: { pid: number; uid: number; turn: number };
  /** creature-linked delayed triggers ('whenever any of those creatures deals combat damage …') */ watch?: Watch[];
  /** additional combat phases pending after this main phase (Seize the Day) */ extraCombats?: number; combatAfter?: boolean;
  /** Full Throttle: turn on which 'at the beginning of each combat this turn, untap all creatures that attacked this turn' applies */ ftTurn?: number;
  /** additional combats after the current combat phase (Tifa); combats started this turn */ extraAfterCombat?: number; combatsThisTurn?: number;
  /** symbols produced by the most recent mana ability */ lastMana?: string[]; /** Merciful Mandate: end the current combat after this spell resolves */ endCombatNow?: boolean;
  /** After a human Chekov replacement prompt, finish the draw step. */ chekovAfter?: 'drawStep'; chekovAns?: Record<string, unknown>; chekovSeq?: number; drawOpen?: { pid: number; n: number; done: number };
  players: Player[]; active: number; step: Step; turn: number; log: string[]; seed: number; nextUid: number; winner: number | null; started: boolean;
  stack: StackItem[]; priority: number | null; passes: number; awaiting: 'attack' | 'block' | null; blockersDone: number[];
  pending: Pending[]; choice: (Pending & { needModes?: boolean }) | null; res: ResCtx | null; decision: Decision | null; died: number; gyPerm?: number; gyPermT?: number; ordered?: boolean; steals?: { uid: number; back: number; t?: number; src?: number }[];
  /** continuous effects from resolved spells/abilities */ ces?: CE[]; tsN?: number; /** a card being cast mid-resolution ('you may cast that card') */ castNow?: { pid: number; uid: number; free?: boolean };
  /** player id of the monarch */ monarch?: number;
  /** CR 732: the game's day/night designation (undefined = neither) */ dayNight?: 'day' | 'night';
  /** Spells the previous turn's active player cast; max any player cast last turn; total last turn. */ prevActiveCasts?: number; prevTurnCastMax?: number; prevTurnCastTotal?: number;
  /** delayed triggers */ delayed?: Delayed[]; /** turn a nonland permanent last left the battlefield / a spell was last warped (void) */ leftNL?: number; warpTurn?: number;
  /** High Tide: Islands add an extra {U} during this turn. */ highTide?: number; /** trigger-instance ids for copying abilities */ instN?: number;
  /** Damage-prevention effects lasting this turn (Fog and similar). */ preventions?: { turn: number; kind: string; n?: number; uid?: number; pid?: number; any?: boolean; toUid?: number }[];
  /** Opening-hand Leylines still waiting to be offered. */ leyQ?: { pid: number; uid: number }[];
  /** Mox Diamond waiting on a land discard as it would enter. */ holdEnter?: { c: Card; pid: number; kind: 'diamond' | 'mock' };
  /** Temporary “this turn” replacement effects. */ tempRepls?: { id: string; r: import('./types').Replacement; by: number; srcUid?: number; turn: number; until?: 'eot' }[];
  /** CR 903.9a: for each commander, the graveyard/exile zone it sat in when state-based actions were last checked (null = elsewhere). */
  cmdSeen?: Record<number, 'graveyard' | 'exile' | null>;
  /** CR 903.9b: last zone seen for each commander, and arrivals in hand/library waiting for the owner's choice */ /** Batch 4g: zone/battlefield snapshots and per-turn counters */ b4g?: import('./b4g-run').B4gState;
  cmdHLSeen?: Record<number, string>; cmdHLPend?: { uid: number; zone: 'hand' | 'library' }[];
  /** Test hook: choose among 616-bucket replacements (index into the label list). */ pickRepl?: (labels: string[], ev: import('./replacements').ReplEvt) => number;
}

// ---------------- helpers ----------------
export const def = (c: { id: string; eff?: CardDef } & Partial<Card>) => {
  let base = c.eff ?? CARDS[c.id];
  if (!base) return base;
  if (base.reconfigure && c.attachedTo !== undefined) base = { ...base, types: base.types.filter(ty => ty !== 'Creature'), power: undefined, toughness: undefined };
  if (c.asEnch) base = { ...base, types: [...new Set([...base.types.filter(ty => ty !== 'Creature'), 'Enchantment'])], power: undefined, toughness: undefined };
  if (_G && base.types.includes('Creature') && !base.keywords?.includes('changeling') && maskwoodApplies(_G, c as Card))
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

export interface CE extends CEFx { ts: number; uid: number; until: 'eot' | 'yourNext' | 'perm'; by: number; chosen?: boolean }
export interface Delayed { at: 'endStep' | 'upkeep' | 'beginCombat' | 'endCombat' | 'main'; pid?: number; turnAfter: number; controller: number; sourceId: string; sourceUid: number; label: string; effects: Effect[]; evCard?: Card }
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

// ---------------- characteristics & static abilities ----------------
/** Controller of a permanent (control-changing effects are not modelled: always the owner). */
export const ctl = (c: Card) => c.owner;
/** Source whose chosen creature type 'of the chosen type' filters use when no source uid is passed. */
let CT_SRC: Card | undefined;
const findAny = (g: Game, uid: number) => findCard(g, uid) ?? g.stack.find(x => x.card?.uid === uid)?.card ?? (g.res?.item.card?.uid === uid ? g.res.item.card : undefined);
export function matches(g: Game, c: Card, f: Filter | undefined, pid: number, srcUid?: number): boolean {
  if (!f) return true; const d = def(c); if (!d) return false;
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
  if (f.chosenType || f.notChosenType) { const s = (srcUid !== undefined && srcUid >= 0 ? findAny(g, srcUid) : undefined) ?? CT_SRC; const ty = s?.chosenType; if (f.chosenType && (!ty || !ist(ty))) return false; if (f.notChosenType && ty && ist(ty)) return false; }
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
  g0 = g;
  trackFdExile(g);
  _G = g;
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
  // Wonder: in your graveyard while you control an Island, creatures you control have flying.
  for (const p of g.players) if (p.graveyard.some(c => (CARDS[c.id]?.statics ?? []).some(st => st.k === 'gyWonder')) && p.battlefield.some(c => isType(c, 'Land') && subtypes(def(c)).includes('Island'))) for (const c of creatures(p)) (c.skw ??= []).push('flying');
  // Coat of Arms: each creature gets +1/+1 for each other creature that shares a creature type with it.
  { const coats = all.filter(s => (def(s).statics ?? []).some(st => st.k === 'coatOfArms')).length; if (coats) { const crs = all.filter(c => isType(c, 'Creature')); for (const c of crs) { const k = crs.filter(o => o !== c && sharesCreatureType(def(c), def(o))).length; c.sp = (c.sp ?? 0) + k * coats; c.st = (c.st ?? 0) + k * coats; } } }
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
  // Mirror Box: each nontoken creature you control gets +1/+1 for each other creature you control with the same name.
  for (const src of liveSources(g)) if ((def(src).statics ?? []).some(st => (st.k as string) === 'mirrorNames')) {
    const mine = g.players[ctl(src)].battlefield;
    for (const c of mine) if (!c.token && isType(c, 'Creature')) { const k = mine.filter(o => o !== c && isType(o, 'Creature') && def(o).name === def(c).name).length; c.sp = (c.sp ?? 0) + k; c.st = (c.st ?? 0) + k; }
  }
  // Frostcliff Siege, Temur: creatures you control get +1/+0 and have trample and haste.
  for (const src of all) if (def(src).name === 'Frostcliff Siege' && src.siegeMode === 'temur') for (const c of g.players[ctl(src)].battlefield) if (isType(c, 'Creature')) { c.sp = (c.sp ?? 0) + 1; c.skw = [...(c.skw ?? []), 'trample', 'haste']; }
  applyEocLayers(g);
  applyFdcLayers(g);
  applyB4gLayers(g);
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

// ---------------- mana ----------------
export const symColors = (p: Player, s0: string): string[] => { const s = s0.split('@')[0]; return symColors0(p, s); };
const symColors0 = (p: Player, s: string): string[] => s.includes('|') ? s.split('|') : s === 'ANY' ? COLORS : s === 'IDENTITY' ? (p.identity.length ? p.identity : ['C']) : s === 'OPP' ? p.oppCols ?? [] : s === 'MINE' ? p.mineCols ?? [] : s === 'LEGEND' ? p.legCols ?? [] : [s];
const canTapNow = (c: Card) => !c.tapped && (!isType(c, 'Creature') || !c.sick || hasKw(c, 'haste') || (_G !== null && isType(c, 'Creature') && g_hasAbilityHaste(c)));
const g_hasAbilityHaste = (c: Card) => !!_G && _G.players[ctl(c)].battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'creatureAbilityHaste'));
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
const manaMult = (c: Card) => { if (!_G) return 1; let m = 1; for (const s of _G.players[ctl(c)].battlefield) for (const st of def(s).statics ?? []) if (st.k === 'manaTimes') m *= st.n ?? 2; return m; };
const unitsOf = (c: Card, i = 0) => { const m = def(c).mana![i]; if (m.luckAny && (c.counters?.luck ?? 0) > 0) return ['ANY']; const n = m.n !== undefined ? (c.manaN ?? 0) : 1; const raw = [...Array.from({ length: n }, () => m.add).flat(), ...(c.manaX ?? [])]; const u = raw.flatMap(s => expandManaSym(_G, c, s)); if (m.tap === false) return u; const k = manaMult(c); return k === 1 ? u : Array.from({ length: k }, () => u).flat(); };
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
  const plottedFree = c.plotted !== undefined && c.plotted < g.turn && p.exile.includes(c);
  const base: Cost = { ...(o.omni || plottedFree ? { generic: 0 } : o.awaken && d.awaken ? { ...d.awaken.cost } : o.prototype && d.prototype ? { ...d.prototype.cost } : o.morph ? { generic: 3 } : o.impending && d.impending ? { ...d.impending.cost } : o.madness && d.madness ? d.madness : o.miracle && d.miracle ? d.miracle : o.spectacle && d.spectacle ? d.spectacle : o.blitz && d.blitz ? d.blitz : o.freerunning && d.freerunning ? d.freerunning : o.emerge && d.emerge ? { ...d.emerge } : o.dash && d.dash ? d.dash : o.surge && d.surge ? d.surge : o.sneak && d.sneak ? d.sneak : o.warp && d.warp ? d.warp : o.evoke && evokeCost(g, ctl(c), c) ? evokeCost(g, ctl(c), c)! : o.webSling && d.webSling ? d.webSling : o.mayhem && d.mayhem ? d.mayhem : o.flashback && (d.flashback || d.harmonize) ? (d.flashback ?? d.harmonize)! : o.flashback && c.fbT === g.turn ? { ...d.cost } : escapeOf(g, c) && p.graveyard.includes(c) ? { ...escapeOf(g, c)!.cost } : d.bestow && (o as { bestow?: boolean }).bestow ? { ...d.bestow } : c.foretold !== undefined && d.foretell && p.exile.includes(c) ? d.foretell : doorCost ? { ...doorCost } : d.cost) };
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
export interface Payment { /** which mana ability of each src */ abs?: number[]; /** restriction tags of mana used */ tags?: string[]; /** unique colors of mana actually spent (converge) */ cols?: string[]; srcs: Card[]; pool: number[]; life: number; left: string[]; conv: Card[]; delve?: Card[]; imp?: Card[]; energy?: number }
/** Mana abilities don't use the stack: choose floating mana and sources (lands, rocks, dorks) that pay the cost. */
export function planPayment(p: Player, cost: Cost, o: PayOpts = {}): Payment | null {
  if ((cost.E ?? 0) > (p.energy ?? 0)) return null;
  type Src = { c?: Card; i?: number; pi?: number; units: string[][]; rank: number };
  const tagU = (u: string[], tg?: string) => { if (tg) (u as Tagged).tag = tg; return u; };
  const srcs: Src[] = [
    ...p.pool.map((s, pi) => ({ pi, units: [tagU(symColors(p, s), s.split('@')[1])], rank: 0 })).filter(x => { const tg = (x.units[0] as Tagged).tag; return !tg || restrOk(tg, o.spend); }).map(x => o.spend?.onlyColor ? { ...x, units: x.units.map(u => u.includes(o.spend!.onlyColor!) ? [o.spend!.onlyColor!] : []) } : x).filter(x => x.units.some(u => u.length)),
    ...manaSources(p).filter(c => c.uid !== o.exclude && !hasKw(c, '_cantactivate') && !oppCreatureActBlocked(_G ?? ({ players: [] } as unknown as Game), p.id, c) && !(_G && _G.active !== p.id && hasPStatic(_G, [_G.active], 'oppsCantAct') && (isType(c, 'Artifact') || isType(c, 'Creature') || isType(c, 'Enchantment')))).flatMap(c => manaIdx(c).filter(i => !manaTag(c, i) || restrOk(manaTag(c, i)!, o.spend)).map(i => ({ c, i, units: unitsOf(c, i).map(s => tagU(symColors(p, s), manaTag(c, i))).filter(u => u.length).map(u => o.spend?.onlyColor ? (u.includes(o.spend.onlyColor) ? [o.spend.onlyColor] : []) : u).filter(u => u.length), rank: def(c).mana![i].sac ? 3 : isType(c, 'Creature') ? 2 : 1 })).filter(x => x.units.length)),
  ];
  if (o.convoke) for (const c of creatures(p)) if (!c.tapped && c.uid !== o.exclude && !srcs.some(s => s.c === c)) srcs.push({ c, units: [[...def(c).colors, 'C']], rank: 4 });
  if (o.improvise) for (const c of p.battlefield) if (isType(c, 'Artifact') && !c.tapped && c.uid !== o.exclude && !srcs.some(s => s.c === c)) srcs.push({ c, units: [['C']], rank: 7 });
  if (o.delve || o.spend?.spell?.delve) for (const c of p.graveyard) if (c.uid !== o.exclude && !srcs.some(s => s.c === c)) srcs.push({ c, units: [['C']], rank: 5 });
  if (!p.teferi && ((o.channel || p.channel !== undefined) && _G && p.channel === _G.turn)) for (let i = 0; i < Math.max(0, p.life - 1); i++) srcs.push({ units: [['C']], rank: 6 });
  if (o.wb) { let k = 0; for (const c of p.battlefield) if (k < o.wb && !c.tapped && c.uid !== o.exclude && (isType(c, 'Creature') || isType(c, 'Artifact')) && !srcs.some(s => s.c === c)) { srcs.push({ c, units: [['WB']], rank: 4 }); k++; } }
  const preferOf = (s: Src) => s.pi !== undefined ? -1 : (s.c && o.prefer?.includes(s.c.uid) ? 0 : 1);
  const flex = (s: Src) => new Set(s.units.flat()).size;
  const chosen = new Set<Src>(); const pool: string[][] = []; let life = 0;
  const spentCols = new Set<string>();
  const record = (u: string[], want?: string[]) => {
    const cols = u.filter(x => (COLORS as readonly string[]).includes(x));
    if (!cols.length) return;
    const pick = (want && want.length ? cols.find(c => want.includes(c)) : undefined) ?? cols.find(c => !spentCols.has(c)) ?? cols[0];
    if (pick) spentCols.add(pick);
  };
  const take = (ok: (u: string[]) => boolean, generic: boolean, remaining: number, want?: string[]) => {
    const i = pool.findIndex(ok); if (i >= 0) { record(pool[i], want); pool.splice(i, 1); return true; }
    const cand = srcs.filter(s => !chosen.has(s) && !(s.c && [...chosen].some(x => x.c === s.c)) && s.units.some(ok))
      .sort((a, b) => preferOf(a) - preferOf(b) || a.rank - b.rank || flex(a) - flex(b) || (generic ? (remaining >= 2 ? b.units.length - a.units.length : a.units.length - b.units.length) : 0))[0];
    if (!cand) return false;
    chosen.add(cand); const u = [...cand.units]; const j = u.findIndex(ok); record(u[j], want); u.splice(j, 1); pool.push(...u); return true;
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
  return { abs: used.map(s => s.i ?? 0), tags: all.flatMap(s => s.units.map(u => (u as Tagged).tag).filter((t): t is string => !!t)), cols: [...spentCols], srcs: used.map(s => s.c!), pool: all.filter(s => s.pi !== undefined).map(s => s.pi!), life, left: pool.map(u => (u.length >= 5 ? 'ANY' : u.join('|')) + ((u as Tagged).tag ? '@' + (u as Tagged).tag : '')), conv: all.filter(s => s.rank === 4).map(s => s.c!), delve: all.filter(s => s.rank === 5).map(s => s.c!), imp: all.filter(s => s.rank === 7).map(s => s.c!), energy };
}
type Tagged = string[] & { tag?: string };
/** What mana is being spent on (for "spend this mana only to …" restrictions). */
export interface Spend { b4eAny?: boolean; spell?: CardDef; act?: Card; commander?: boolean; /** Throne of Eldraine draw ability: spend only mana of this color */ onlyColor?: string }
export interface PayOpts { exclude?: number; convoke?: boolean; improvise?: boolean; wb?: number; spend?: Spend; delve?: boolean; channel?: boolean; /** Prefer these sources when several can pay (lands, convoke, delve, improvise). Pool is still spent first. */ prefer?: number[] }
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
  return false;
}
/** Sources to tap for a cost (null if unaffordable). */
export function findPayment(p: Player, cost: Cost, exclude?: number): Card[] | null { const pl = planPayment(p, cost, { exclude }); return pl ? pl.srcs : null; }
function payPlan(g: Game, p: Player, pl: Payment) {
  for (const c of [...pl.srcs, ...pl.conv, ...(pl.imp ?? [])]) c.tapped = true;
  for (const c of pl.delve ?? []) { if (p.graveyard.includes(c)) { p.graveyard = p.graveyard.filter(x => x !== c); p.exile.push(c); log(g, `${p.name} delves ${nm(c)}.`); emit(g, 'leaveGy', { player: p.id, from: 'graveyard' }, c); } }
  p.pool = p.pool.filter((_, i) => !pl.pool.includes(i)); p.pool.push(...pl.left);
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
  for (let w = 0; w < wakes; w++) { const add = prod.length >= 5 ? 'ANY' : prod.length === 1 ? prod[0] : prod.join('|'); if (prod.length) { p.pool.push(add); log(g, `Mirari's Wake: ${p.name} adds {${add}}.`); } }
  for (const s of p.battlefield) for (const st of CARDS[s.id]?.statics ?? []) if (st.k === 'cagedSun' && s.chosenColor && prod.includes(s.chosenColor)) { p.pool.push(s.chosenColor); log(g, `Caged Sun: ${p.name} adds an additional {${s.chosenColor}}.`); }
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
  c.tapped = true; const u = unitsOf(c, ai).filter(s => symColors(p, s).length); const tg = manaTag(c, ai); p.pool.push(...u.map(s => (s === 'IDENTITY' ? (p.identity.length > 1 ? p.identity.join('|') : p.identity[0] ?? 'C') : s) + (tg ? '@' + tg : '')));
  if (def(c).mana![ai].sac) sacrifice(g, c);
  if (def(c).mana![ai].pain) dealDamage(g, c.id, c, { player: pid }, def(c).mana![ai].pain!);
  if (def(c).mana![ai].skipNextUntap) c.skipUntap = pid;
  log(g, `${p.name} taps ${nm(c)} for ${u.map(s => `{${s}}`).join('')}.`); g.lastMana = u;
  manaTapBonuses(g, p, c, u);
  emit(g, 'tappedForMana', { player: pid, mana: u }, c); return true;
}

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
let g0: Game;
function chosenProtOf(c: Card): string | undefined {
  if (hasKw(c, 'protection from chosen') && c.chosenColor) return c.chosenColor;
  for (const q of g0?.players ?? []) for (const a of q.battlefield) if (a.attachedTo === c.uid && a.chosenColor && (def(a).statics ?? []).some(st => st.k === 'kw' && st.who === 'attached' && st.kws?.includes('protection from chosen'))) return a.chosenColor;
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
    if (slot.mvLEX) { const sc = x.srcUid !== undefined ? findCard(g, x.srcUid) : undefined; const xv = x.xVal ?? (x.srcUid !== undefined ? g.stack.find(si => si.sourceUid === x.srcUid && si.kind === 'spell')?.x : undefined) ?? sc?.x ?? 0; if (!tc || cmc(def(tc)) > xv) return false; }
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
    if (slot.who !== 'perm' && slot.who !== 'any') return false;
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
    if (slot.oppIdx !== undefined && ctl(c) !== opponents(g, pid)[slot.oppIdx]?.id) return false;
    return matches(g, c, slot.f, pid, x.srcUid);
  }
  if (t.player !== undefined) {
    const p = g.players[t.player]; if (!p || p.lost) return false;
    if (slot.who === 'any' || slot.who === 'player') return true;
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
    : [...g.players.flatMap(p => p.battlefield.map(c => ({ card: c.uid }))), ...(slot.who === 'any' ? g.players.map(p => ({ player: p.id })) : [])];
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
/** What an opponent is allowed to see. */
const FACE_DOWN_VIEW: CardDef = { id: 'face-down', name: 'Face-down creature', types: ['Creature'], cost: { generic: 0 }, colors: [], power: 2, toughness: 2, text: 'A 2/2 colorless creature with no name, no abilities, and no mana cost.', typeLine: 'Creature' };
CARDS['face-down'] = FACE_DOWN_VIEW;
CARDS['fd-back'] = { id: 'fd-back', name: 'Face-down card', types: [], cost: { generic: 0 }, colors: [], text: "A card exiled face down. You aren't allowed to look at it.", typeLine: 'Face-down card' };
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
export function castZone(g: Game, pid: number, c: Card): 'hand' | 'command' | 'flashback' | 'exile' | 'graveyard' | 'mayhem' | 'library' | null {
  const p = g.players[pid];
  if (p.hand.includes(c)) return 'hand'; if (p.command.includes(c)) return 'command';
  if (topCastable(g, pid, c)) return 'library';
  if (c.owner === pid && p.exile.includes(c) && (c.onAdv || (c.foretold !== undefined && c.foretold < g.turn && !!frontDef(c)?.foretell) || (c.plotted !== undefined && c.plotted < g.turn))) return 'exile';
  if (c.mayPlay && c.mayPlay >= g.turn && p.exile.includes(c) && !(c.warpAfter !== undefined && c.warpAfter >= g.turn)) return 'exile';
  if (evendoPlayOk(g, pid, c)) return 'exile';
  if (valgavothPlayOk(g, pid, c)) return 'exile';
  if (p.graveyard.includes(c) && def(c).gyDiscard && !c.mayPlay && p.hand.length) return 'graveyard';
  if (p.graveyard.includes(c)) return def(c).flashback || def(c).harmonize || def(c).jumpStart || (c.fbT === g.turn && !def(c).noMana) ? 'flashback' : def(c).mayhem && c.discarded === g.turn ? 'mayhem' : (def(c).aftermath || hasRetrace(g, pid, c, def(c)) || def(c).escape || escapeOf(g, c) || c.mayPlay || muldrothaCastOk(g, pid, c) || broodshipCastOk(g, pid, c) || chainerCastOk(g, pid, c) || p.gyCastT === g.turn || (def(c).gyCast === 'zombie' && p.battlefield.some(x => isTypeOrSub(def(x), 'Zombie')))) ? 'graveyard' : null;
  return null;
}
export interface CastOpts { dash?: boolean; offspring?: boolean; buyback?: boolean; madness?: boolean; miracle?: boolean; entwine?: boolean; spectacle?: boolean; blitz?: boolean; freerunning?: boolean; emerge?: boolean; bargain?: boolean; casualty?: number; conspire?: number[]; splice?: number[]; /** Gift a card: false = don't promise; number = opponent who receives it */ gift?: number | false;  /** cast face down for {3} */ morph?: boolean; plot?: boolean; awaken?: boolean; prototype?: boolean; /** cast for its impending cost */ impending?: boolean; /** cast for its overload cost */ overload?: boolean; /** cast without paying its mana cost (if you control a commander) */ free?: boolean; /** Omniscience: cast from hand without paying its mana cost */ omni?: boolean; /** cast for its surge cost */ surge?: boolean; /** Louisoix's Sacrifice: pay {2} instead of sacrificing */ orPay?: boolean; evoke?: boolean; webSling?: boolean; webRet?: number; harmTap?: number; /** cast the back face (modal DFC, Adventure, split half, or aftermath) */ back?: boolean; /** Fuse: cast both halves of a split card from hand */ fuse?: boolean; sneak?: boolean; sneakRet?: number; teamwork?: boolean | number[]; warp?: boolean; sacs?: number[]; discards?: number[]; targets?: (Target | undefined)[]; modes?: number[]; x?: number; kicked?: boolean; blightPaid?: boolean; blightUids?: number[]; flashback?: boolean; /** exile cards from hand rather than pay mana (Commandeer) */ exileAlt?: boolean; /** pay the card's alternative cost rather than its mana cost */ useAlt?: boolean; door?: number; replicate?: number; squad?: number; bestow?: boolean; /** Prefer these mana sources when paying this spell. */ prefer?: number[] }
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
    while (left > 0 && q.pool.length) { q.pool.pop(); left--; }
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
  const z = castZone(g, pid, c) ?? (now && p.exile.includes(c) ? 'exile' : null); if (!z) return false;
  const sneakOk = !!o.sneak && !!d.sneak && z === 'hand' && sneakRets(g, pid).length > 0; if (o.sneak && !sneakOk) return false;
  if (d.noCastTurns && g.turn <= d.noCastTurns && g.active === pid) return false;
  if (d.castOnly === 'declareAttackers') { if (g.step !== 'attackers' || g.awaiting === 'attack') return false; if (!attackers(g).some(a => a.attacking === pid)) return false; }
  if (d.castOnly === 'afterOppUpkeep') { if (g.active === pid || g.step === 'untap' || g.step === 'upkeep') return false; }
  const plottedCast = c.plotted !== undefined && c.plotted < g.turn && z === 'exile';
  if (plottedCast && !now && !sorceryTiming(g, pid)) return false;
  if (!plottedCast && !now && !sneakOk && !instantSpeed(d) && !(p.flashSorc && d.types.includes('Sorcery')) && !sorceryTiming(g, pid) && !anyFlash(g, pid) && !flashSpellOk(g, pid, d) && !(p.flashT?.turn === g.turn && subtypes(d).includes(p.flashT.type))) return false;
  if (!now && p.noCastT === g.turn) return false;
  if (!now && p.b4gCantCastT === g.turn) return false; // Orim's Chant
  if (!now && d.legendary && (d.types.includes('Instant') || d.types.includes('Sorcery')) && !p.battlefield.some(x => def(x).legendary && (isType(x, 'Creature') || isType(x, 'Planeswalker')))) return false; // CR 205.4h legendary instant/sorcery
  if (!d.types.includes('Creature') && p.spells?.turn === g.turn && p.spells.nonc >= 1 && g.players.some(q => q.battlefield.some(x => (def(x).statics ?? []).some(st => (st.k as string) === 'b4gDeafening')))) return false; // Deafening Silence
  if (!now && g.active !== pid && hasPStatic(g, [g.active], 'oppsCantCast')) return false;
  if (opponents(g, pid).some(o => o.silenceT === g.turn)) return false;
  if (cmc(d) % 2 === 0 && opponents(g, pid).some(o => o.battlefield.some(x => (def(x).statics ?? []).some(st => st.k === 'oppNoEvenCast')))) return false;
  { const z0 = castZone(g, pid, c) ?? (now && p.exile.includes(c) ? 'exile' : null); if (z0 && z0 !== 'hand' && opponents(g, pid).some(o => o.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'oppCantCastNotHand')))) return false; }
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
  const conv = !!d.convoke || (d.types.includes('Creature') && hasPStatic(g, [pid], 'convokeSpells')) || exileConvoke(g, pid, c, d); const imp = !!d.improvise || hasPStatic(g, [pid], 'improviseSpells') || g.players[pid].nextImproviseT === g.turn;
  if (d.costOrLife) { const mana = { ...cost, generic: cost.generic + d.costOrLife.pay }; const life = { ...cost, life: (cost.life ?? 0) + d.costOrLife.life }; if (o.orPay) return !!planPayment(p, mana, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) } }); return !!planPayment(p, life, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) } }) || !!planPayment(p, mana, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) } }); }
  let pay = !!planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer }) || (z === 'flashback' && !d.flashback && !!d.harmonize && !!harmPick(g, pid, cost, d));
  if (!pay && d.assist) {
    for (let gpay = Math.max(0, cost.generic - assistMana(g, pid)); gpay < cost.generic; gpay++) {
      if (planPayment(p, { ...cost, generic: gpay }, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer })) { pay = true; break; }
    }
  }
  if (!d.costOr || o.orPay) return pay;
  const orCost = d.costOr;
  const canSac = p.battlefield.filter(q => q !== c && matches(g, q, orCost.sacF.f, pid)).length >= orCost.sacF.n;
  if (canSac && pay) return true;
  cost.generic += orCost.pay; return !!planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer });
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
  const p = g.players[pid]; const c = [...p.hand, ...p.command, ...p.graveyard, ...p.exile, ...(p.library.length && topCastable(g, pid, p.library[p.library.length - 1]) ? [p.library[p.library.length - 1]] : [])].find(x => x.uid === uid); if (!c) return false;
  if (o.overload) { const oid = overloadId(c.id); if (!oid) return false; const id0 = c.id; c.id = oid; c.face = id0; const ok = castSpell(g, pid, uid, { ...o, overload: false }); if (!ok) { c.id = id0; delete c.face; } else log(g, `(${nm(c)} was cast for its overload cost.)`); return ok; }
  if (o.back) { if (!backCastable(g, pid, c)) return false; flipFace(c); const ok = castSpell(g, pid, uid, { ...o, back: false }); if (!ok) frontFace(c); return ok; }
  if (o.fuse) { const f = frontDef(c); if (!f?.fuse || !f.back || c.face || c.onAdv || castZone(g, pid, c) !== 'hand') return false; const ok = withFused(c, () => castSpell(g, pid, uid, { ...o, fuse: false })); if (ok) { const it = g.stack[g.stack.length - 1]; if (it?.card === c) { it.sourceId = f.id; it.label = `${f.name} (fused)`; } } return ok; }
  const now = isCastNow(g, pid, c); const z = castZone(g, pid, c); const fb = z === 'flashback'; if (z) c.castFrom = z; if (z === 'graveyard' && escapeOf(g, c)) c.escaped = true;
  if (!canCast(g, pid, c, { kicked: o.kicked, dash: o.dash, offspring: o.offspring, buyback: o.buyback, madness: o.madness, miracle: o.miracle, entwine: o.entwine, spectacle: o.spectacle, blitz: o.blitz, freerunning: o.freerunning, emerge: o.emerge, x: o.x, warp: o.warp, morph: o.morph, impending: o.impending, sneak: o.sneak, evoke: o.evoke, webSling: o.webSling, free: o.free, omni: o.omni, surge: o.surge, orPay: o.orPay, exileAlt: o.exileAlt, useAlt: o.useAlt, door: o.door, replicate: o.replicate, squad: o.squad, bestow: o.bestow, plot: o.plot, awaken: o.awaken, prototype: o.prototype, targets: o.targets })) return false;
  const sneakRet = o.sneak ? (sneakRets(g, pid).find(q => q.uid === o.sneakRet) ?? sneakRets(g, pid).sort((a, b) => valueOf(g, a) - valueOf(g, b))[0]) : undefined;
  const d = def(c); let slots = spellSlotsCast(d, !!d.gift && o.gift !== false && o.gift !== undefined ? true : !!d.gift && o.gift === undefined && opponents(g, pid).length > 0, !!o.kicked); const ts0 = o.targets ?? [];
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
  const cost = costOf(g, c, { kicked: o.kicked, dash: o.dash, offspring: o.offspring, buyback: o.buyback, madness: o.madness, miracle: o.miracle, entwine: o.entwine, spectacle: o.spectacle, blitz: o.blitz, freerunning: o.freerunning, emerge: o.emerge, emergeMv: o.emerge ? cmc(def((o.sacs?.[0] !== undefined ? findCard(g, o.sacs[0]) : undefined) ?? creatures(p).slice().sort((a,b)=>cmc(def(b))-cmc(def(a)))[0] ?? c)) : undefined, flashback: fb, mayhem: z === 'mayhem', x: o.omni ? 0 : o.x ?? 0, warp: o.warp, sneak: o.sneak, evoke: o.evoke, webSling: o.webSling, free: o.free, omni: o.omni, surge: o.surge, morph: o.morph, impending: o.impending, door: o.door, replicate: o.replicate, squad: o.squad, bestow: o.bestow, modes: o.modes, plot: !!(c.plotted !== undefined && z === 'exile'), awaken: o.awaken, prototype: o.prototype, targets: o.targets });
  if (z === 'exile' && valgavothPlayOk(g, pid, c)) { const mv = cmc(d) + (o.x ?? 0); cost.generic = 0; for (const k of ['W','U','B','R','G'] as const) delete (cost as Cost)[k]; cost.life = (cost.life ?? 0) + mv; }
  if (z === 'library' && p.battlefield.some(s => def(s).citadelLife)) { const mv = cmc(d) + (o.x ?? 0); cost.generic = 0; for (const k of ['W','U','B','R','G'] as const) delete (cost as Cost)[k]; cost.life = (cost.life ?? 0) + mv; }
  cost.generic += wardCost(g, pid, active.map(i => ts[i])) + merfolkTax(g, pid, active.map(i => ts[i]), 'taxSpell'); cost.life = (cost.life ?? 0) + wardLifeCost(g, pid, active.map(i => ts[i])); cost.life = (cost.life ?? 0) + [...new Set(active.map(i => ts[i]?.card))].reduce((s: number, u) => { const c = u !== undefined ? findCard(g, u) : undefined; return s + (c && ctl(c) !== pid && (def(c).statics ?? []).some(st => st.k === 'terrorTax') ? 3 : 0); }, 0);
  let payInstead = !!o.orPay; const orCost = d.costOr; if (orCost && (payInstead || !p.battlefield.some(q => q !== c && matches(g, q, orCost.sacF.f, pid)))) { cost.generic += orCost.pay; payInstead = true; }
  if (d.costOrLife && (o.orPay || p.teferi || p.life < d.costOrLife.life)) cost.generic += d.costOrLife.pay; else if (d.costOrLife) cost.life = (cost.life ?? 0) + d.costOrLife.life;
  const altUsed = !!(o.useAlt && (d.altCost || foretoldSrc(g, pid, c, o.x)));
  if (altUsed) { const ac = d.altCost?.mana ?? { generic: 0 }; cost.generic = ac.generic; cost.W = ac.W; cost.U = ac.U; cost.B = ac.B; cost.R = ac.R; cost.G = ac.G; cost.C = ac.C; cost.life = ac.life; cost.hyb = ac.hyb; }
  const conv = !!d.convoke || (d.types.includes('Creature') && hasPStatic(g, [pid], 'convokeSpells')) || exileConvoke(g, pid, c, d); const imp = !!d.improvise || hasPStatic(g, [pid], 'improviseSpells') || g.players[pid].nextImproviseT === g.turn;
  const webRet = o.webSling ? (webRets(g, pid).find(q => q.uid === o.webRet) ?? webRets(g, pid).sort((a, b) => valueOf(g, a) - valueOf(g, b))[0]) : undefined; if (o.webSling && !webRet) return false;
  let harm: Card | null = null;
  if (fb && !d.flashback && d.harmonize && (o.harmTap !== undefined || !planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer }))) { harm = harmPick(g, pid, cost, d, o.harmTap); if (!harm) return false; cost.generic = Math.max(0, cost.generic - power(g, harm)); harm.tapped = true; log(g, `${p.name} taps ${nm(harm)} for harmonize.`); }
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
  let plan = o.exileAlt && d.exileAlt ? (() => { const blues = p.hand.filter(q => q !== c && def(q).colors.includes(d.exileAlt!.color)).sort((a, b) => cmc(def(a)) - cmc(def(b))).slice(0, d.exileAlt!.n); if (blues.length < d.exileAlt!.n) return null; for (const q of blues) { p.hand = p.hand.filter(x => x !== q); p.exile.push(q); log(g, `${p.name} exiles ${nm(q)} rather than pay ${d.name}'s mana cost.`); } if (d.exileAlt!.life) { loseLife(g, pid, d.exileAlt!.life); log(g, `${p.name} pays ${d.exileAlt!.life} life rather than pay ${d.name}'s mana cost.`); } return { srcs: [] as Card[], pool: [] as number[], life: d.exileAlt!.life ?? 0, left: [...p.pool], conv: [] as Card[], tags: [] as string[], cols: [] as string[] } satisfies Payment; })() : planPayment(p, cost, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer });
  let assistNeed = 0;
  if (!plan && d.assist && !o.exileAlt) {
    for (let gpay = cost.generic; gpay >= 0; gpay--) {
      const pln = planPayment(p, { ...cost, generic: gpay }, { convoke: conv, improvise: imp, spend: { spell: d, commander: isCommander(g, c) }, prefer: o.prefer });
      if (pln && assistMana(g, pid) >= cost.generic - gpay) { plan = pln; assistNeed = cost.generic - gpay; break; }
    }
  }
  if (!plan) return false;
  let esc: Card[] = []; if (d.spell?.modes?.escalate && modes && modes.length > 1) { esc = p.battlefield.filter(x => isType(x, 'Creature') && !x.tapped && !plan.srcs.includes(x)).sort((a, b) => power(g, a) - power(g, b)).slice(0, modes.length - 1); if (esc.length < modes.length - 1) return false; }
  const dmDisc = z === 'graveyard' && !!d.gyDiscard && !c.mayPlay; if (dmDisc && !p.hand.some(x => x !== c)) return false;
  c.altPaid = !!(o.useAlt && d.altCost);
  if (altUsed && !d.altCost) { const fs = foretoldSrc(g, pid, c, o.x); if (fs) fs.foretoldUsedT = g.turn; }
  if (!o.exileAlt) payPlan(g, p, plan); if (o.useAlt && d.altCost) payAltCost(g, p, c, d.altCost, o); if (assistNeed) takeAssist(g, pid, assistNeed); c.convokedBy = plan.conv?.map(x => x.uid); if (z === 'exile') emit(g, 'playExile', { player: pid }, c);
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
  for (const z2 of ['hand', 'command', 'graveyard', 'exile', 'library'] as const) p[z2] = p[z2].filter(x => x !== c);
  delete c.mayPlay; delete c.warpAfter; if (o.warp) { c.warpCast = true; g.warpTurn = g.turn; } else delete c.warpCast;
  c.morphCast = o.morph || undefined; c.impendCast = o.impending || undefined;
  if (o.door !== undefined) c.doorCast = o.door;
  if (fromCmd) { p.casts[c.id] = (p.casts[c.id] ?? 0) + 1; if (c.id === p.commanderId) p.commanderCasts = p.casts[c.id]; if ((plan.tags ?? []).includes('opal') && isCommander(g, c)) c.enterCtr = { kind: '+1/+1', n: p.casts[c.id] }; }
  const spliceFx: Effect[] = [];
  if (o.splice?.length) {
    for (const uid of o.splice) {
      const sc = p.hand.find(x => x.uid === uid); const sd = sc && def(sc).splice;
      if (!sc || !sd) continue;
      if (!pay(g, p, sd.cost)) continue;
      spliceFx.push(...(def(sc).spell?.effects ?? []));
      log(g, `${p.name} splices ${nm(sc)} onto ${d.name}.`);
    }
  }
  const effects = [...(repFx ?? (d.spell?.modes ? (modes ?? []).flatMap(i => d.spell!.modes!.list[i].effects) : d.spell?.effects ?? [])), ...spliceFx, ...(o.awaken && d.awaken ? [{ op: 'script' as const, kind: 'awaken', n: d.awaken.n }] : [])];
  const targets = slots.map((_, i) => (active.includes(i) ? ts[i] : undefined));
  if (o.morph) hideMorphSpell(c);
  const pub = o.morph ? FACE_DOWN_RULES : d;
  const item: StackItem = { costSacs: extraSac ? [extraSac] : undefined, id: g.nextUid++, kind: 'spell', controller: pid, sourceId: c.id, sourceUid: c.uid, card: c, effects, targetSpec: d.spell?.target, target: targets.find(Boolean), targets, tslots: slots, modes: o.entwine && d.spell?.modes ? d.spell.modes.list.map((_, i) => i) : modes, modeDef: d.spell?.modes, x: o.x ?? 0, kicked: !!o.kicked || !!o.blightPaid, blightPaid: !!o.blightPaid || undefined, flashback: fb || undefined, rebound: z === 'hand' && !!d.rebound && !prepSrc || undefined, label: o.morph ? 'Face-down creature' : d.name, uncounterable: o.morph ? undefined : (d.uncounterable || plan.tags?.some(tg => tg.includes('*Unc')) || (p.nextUncT === g.turn) || undefined), faceDown: o.morph || undefined, evCard: extraSac, spentCols: (plan.cols ?? (['W','U','B','R','G'] as const).filter(k => (cost[k] ?? 0) > 0)).length }; item.spentColors = plan.cols ?? (['W','U','B','R','G'] as const).filter(k => (cost[k] ?? 0) > 0);
  delete c.onAdv; delete c.foretold; delete c.plotted; c.kicked = !!o.kicked; c.dashed = !!o.dash; c.offspringPaid = !!o.offspring; c.blitzed = !!o.blitz; c.bargained = !!o.bargain || !!c.bargained; c.protoCast = !!o.prototype || undefined; c.x = o.x ?? 0; item.buyback = !!o.buyback; c.teamwork = !!team; item.teamwork = !!team; item.event = { player: pid, spent };
  if (d.aftermath) item.awayTo = 'exile';
  g.stack.push(item); if (p.b4gFenrirT === g.turn && d.types.includes('Creature')) { delete p.b4gFenrirT; c.b4gFenrirC = true; } emitTargeted(g, item); c.spentCols = item.spentCols; c.spentColors = item.spentColors; if (p.solarGrantT === g.turn && isType(c, 'Artifact')) { c.gainedSunburst = true; delete p.solarGrantT; log(g, `${nm(c)} gains sunburst.`); }
  const tdesc = targets.filter(Boolean).map(t => describeTarget(g, t)).join(', ');
  log(g, `${p.name} casts ${prepSrc ? 'a copy of ' : ''}${o.morph ? 'a face-down creature' : d.name}${o.warp ? ' for its warp cost' : ''}${o.impending ? ' for its impending cost' : ''}${o.x ? ` (X=${o.x})` : ''}${o.kicked ? ' (kicked)' : ''}${fb ? ' with flashback' : ''}${tdesc ? ` targeting ${tdesc}` : ''}${fromCmd ? ` from the command zone (tax ${2 * (p.casts[c.id] - 1)})` : ''}.`);
  delete c.fbT;
  if (p.spells?.turn !== g.turn) p.spells = { turn: g.turn, n: 0, nonc: 0, isv: 0, ins: 0, x: 0 };
  if (p.spellCols?.turn !== g.turn) p.spellCols = { turn: g.turn, cols: [] }; for (const k of pub.colors) if (!p.spellCols.cols.includes(k)) p.spellCols.cols.push(k);
  if (p.nextUncT === g.turn) delete p.nextUncT;
  if (p.nextImproviseT === g.turn) delete p.nextImproviseT;
  p.spells.n++; if (!pub.types.includes('Creature')) p.spells.nonc++; if (pub.types.includes('Instant') || pub.types.includes('Sorcery') || isTypeOrSub(pub, 'Villain')) p.spells.isv++; if (pub.types.includes('Instant') || pub.types.includes('Sorcery')) { p.spells.ins++; p.isMaxMv = Math.max(p.isMaxMv ?? 0, spent ?? cmc(pub)); }
  if (pub.cost.x) p.spells.x = (p.spells.x ?? 0) + 1;
  emit(g, 'cast', { player: pid, mv: cmc(pub), spent, nth: { ...p.spells } }, c);
  { const Q = p as Player & { b4gMv?: { turn: number; list: { uid: number; mv: number }[] } }; if (Q.b4gMv?.turn !== g.turn) Q.b4gMv = { turn: g.turn, list: [] }; Q.b4gMv.list.push({ uid: c.uid, mv: cmc(pub) + (d.cost.x ? (o.x ?? 0) * (typeof d.cost.x === "number" ? d.cost.x : 1) : 0) }); }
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
export interface ActOpts { crew?: number[]; targets?: (Target | undefined)[]; x?: number; sacs?: number[]; discards?: number[]; modes?: number[]; /** Prefer these mana sources when paying this activation. */ prefer?: number[] }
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
  if (((a.sorcery && a.loyalty === undefined) || (a.loyalty !== undefined && !pwInstant(g, c))) && !sorceryTiming(g, pid) && !(a.equip && a.sorcery && g.active === pid && p.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'equipInstant')))) return false;
  if (a.loyalty !== undefined && (c.usedLoyalty === g.turn || (a.loyalty < 0 && ctr(c, 'loyalty') < -a.loyalty))) return false;
  if (a.loyalty !== undefined && !p.battlefield.includes(c)) return false;
  if (a.morphTurn && !c.faceDown) return false;
  if (c.faceDown && !a.morphTurn) return false;
  if (a.once && c.usedLoyalty === -g.turn) return false;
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
  if (a.equip) { if (p.equipActT !== g.turn) { p.equipActT = g.turn; p.equipActN = 0; } p.equipActN = (p.equipActN ?? 0) + 1; }
  if (a.mana && !forgeFree) { const cost = { ...a.mana, generic: a.mana.generic + (a.mana.x ?? 0) * (o.x ?? 0) + wardCost(g, pid, ts) + merfolkTax(g, pid, ts, 'taxAct'), life: (a.mana.life ?? 0) + wardLifeCost(g, pid, ts), x: 0 }; if (def(c).equipColorLess && a.equip) { const tgt = ts.map(t => t?.card !== undefined ? findCard(g, t.card) : undefined).find(x => x && isType(x, 'Creature')); cost.generic = Math.max(0, cost.generic - (tgt ? def(tgt).colors.length : 0)); } if (a.lessLegend) cost.generic = Math.max(0, cost.generic - p.battlefield.filter(x => def(x).legendary && isType(x, 'Creature')).length); if (a.equip && p.battlefield.filter(x => isType(x, 'Artifact')).length >= 3 && liveSources(g).some(s => ctl(s) === pid && (def(s).statics ?? []).some(st => st.k === 'equip0Metalcraft'))) cost.generic = 0; cost.generic = Math.max(0, cost.generic - actLessCut(g, pid, c, a, cost)); if (!pay(g, p, cost, { exclude: a.tap ? c.uid : undefined, wb: a.wb, spend: { act: c, onlyColor: a.spendChosen ? (c.chosenColor ?? 'X') : undefined, b4eAny: !!(a as ActAbility & { b4eAny?: boolean }).b4eAny }, prefer: o.prefer })) return false; }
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
  if (a.station) { const cs = crewCands(g, pid, c); const x = cs.find(y => y.uid === o.crew?.[0]) ?? cs[cs.length - 1]; x.tapped = true; o.x = Math.max(0, power(g, x)); log(g, `${p.name} taps ${nm(x)} to station ${nm(c)} (${o.x}).`); }
  if (a.crew !== undefined) { const cs = crewPick(g, pid, c, a.crew, o.crew)!; for (const x of cs) x.tapped = true; log(g, `${p.name} crews ${nm(c)} with ${cs.map(nm).join(', ')}.`); }
  if (a.tapF) { const cs = tapCands(g, p, a, c).sort((x, y) => power(g, x) - power(g, y)).slice(0, a.tapF.n); for (const x of cs) x.tapped = true; }
  if (a.untapF) { const cs = p.battlefield.filter(x => x.tapped && matches(g, x, a.untapF!.f, pid)).sort((x, y) => power(g, x) - power(g, y)).slice(0, a.untapF.n); for (const x of cs) { x.tapped = false; log(g, `${p.name} untaps ${nm(x)}.`); } }
  if (a.sacEach) { const cs = sacEachPick(g, p, a, o.sacs ?? []) ?? []; for (const x of cs) { log(g, `${p.name} sacrifices ${nm(x)}.`); sacrifice(g, x); } if (a.zone === 'graveyard' && !p.graveyard.includes(c)) return false; }
  let costDiscards: Card[] = [];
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
  g.stack.push(item); emitTargeted(g, item);
  recordActivated(g, item);
  emit(g, 'activate', { player: pid, amount: item.id }, c);
  acted(g); return true;
}

/** "Triggers only once each turn" is tracked per trigger, so a permanent with two such triggers (Jin-Gitaxias) can use each once. */
const onceTrigMap = new WeakMap<Card, { turn: number; keys: Set<string> }>();
const onceKey = (t: TriggerDef) => `${t.ev ?? ''}|${t.label ?? ''}`;
function onceTrigUsed(src: Card, t: TriggerDef, turn: number) { const m = onceTrigMap.get(src); return !!m && m.turn === turn && m.keys.has(onceKey(t)); }
function markOnceTrig(src: Card, t: TriggerDef, turn: number) { let m = onceTrigMap.get(src); if (!m || m.turn !== turn) { m = { turn, keys: new Set() }; onceTrigMap.set(src, m); } m.keys.add(onceKey(t)); }
// ---------------- triggers ----------------
function trigMatches(g: Game, src: Card, t: TriggerDef, type: string, ev: GameEvent, subj?: Card, evCard?: Card): boolean {
  const me = ctl(src); CT_SRC = src;
  if (t.on === 'x') {
    const evOk = t.ev === type || (t.ev === 'damagePlayer' && type === 'combatDamagePlayer') || (t.ev === 'combatDamagePlayerOrPw' && (type === 'combatDamagePlayer' || type === 'combatDamagePw')) || (t.ev === 'ltb' && type === 'dies');
    if (!evOk) return false;
    if (t.ev === 'ltb' && type === 'dies') return false; // ltb is emitted separately for every departure
    if (t.ev === 'attackPlayer') return ev.player === me && attackers(g).some(a => a.attacking === ev.vs && matches(g, a, t.f, me, src.uid));
    switch (t.subj) {
      case 'self': if (!subj || subj.uid !== src.uid) return false; break;
      case 'attached': if (!subj || src.attachedTo !== subj.uid) return false; break;
      case 'other': if (!subj || subj.uid === src.uid || !matches(g, subj, t.f, me, src.uid)) return false; break;
      case 'any': if (!subj || !matches(g, subj, t.f, me, -1)) return false; break;
    }
    if (t.pl === 'you' && ev.player !== me) return false;
    if (t.pl === 'opp' && (ev.player === undefined || ev.player === me)) return false;
    if (t.evF) { const that = evCard ?? subj; if (!that || !matches(g, that, t.evF, me, src.uid)) return false; }
    if (t.kindF && ev.kind !== t.kindF) return false;
    if (t.zoneFrom && ev.from !== t.zoneFrom) return false;
    if ((t as TriggerDef & { b4eFromExile?: boolean }).b4eFromExile && (!subj || subj.castFrom !== 'exile')) return false;
    if (t.filter === 'noncreature' && (!subj || isType(subj, 'Creature'))) return false;
    if (t.filter === 'instantSorcery' && (!subj || isPermanentCard(def(subj)))) return false;
    if (t.filter === 'nonland' && (!subj || isType(subj, 'Land'))) return false;
    if (t.filter === 'commander' && (!subj || !g.players.some(p => p.commanderIds.includes(subj.id)))) return false;
    if (t.nth && (t.nth.k === 'draw' ? ev.amount !== t.nth.n : ev.nth?.[t.nth.k] !== t.nth.n)) return false;
    if (t.exceptFirstDraw && ev.firstDrawStep) return false;
    if (t.mvGE !== undefined && (ev.mv ?? 0) < t.mvGE) return false;
    if (t.once && onceTrigUsed(src, t, g.turn)) return false;
    if (t.ifc && !condOk(g, me, t.ifc, src, ev, subj)) return false;
    return true;
  }
  switch (t.on) {
    case 'etb': case 'dies': case 'attacks': case 'combatDamagePlayer': return t.on === type && subj === src;
    case 'damageOpponent': return type === 'combatDamagePlayer' && subj === src && ev.player !== me;
    case 'yourCreatureDies': return type === 'dies' && !!subj && subj.owner === me && isType(subj, 'Creature');
    case 'creatureAttacksYou': return type === 'attacks' && ev.player === me;
    case 'upkeep': case 'endStep': return t.on === type && ev.player === me && legacyCond(g, me, t.cond);
    case 'youCast': return type === 'cast' && ev.player === me && (t.filter !== 'instantSorcery' || !isPermanentCard(def(subj!)));
    case 'anyCastNoncreature': return type === 'cast' && !isType(subj!, 'Creature');
    default: return false;
  }
}
function legacyCond(g: Game, pid: number, cond?: string) {
  const cs = creatures(g.players[pid]);
  if (cond === 'totalPower8') return cs.reduce((s, c) => s + power(g, c), 0) >= 8;
  if (cond === 'power5') return cs.some(c => power(g, c) >= 5);
  return true;
}
export const ctlCommander = (g: Game, pid: number) => g.players.some(q => q.battlefield.some(c => isCommander(g, c) && ctl(c) === pid));
const PARTY = new Set(['Cleric', 'Rogue', 'Warrior', 'Wizard']);
function partyCount(g: Game, pid: number): number {
  const kinds = new Set<string>();
  for (const c of g.players[pid].battlefield) {
    if (!isType(c, 'Creature')) continue;
    for (const s of def(c).sub ?? []) if (PARTY.has(s)) kinds.add(s);
  }
  return kinds.size;
}


export function condOk(g: Game, pid: number, c: Cond, src?: Card, ev?: GameEvent, subj?: Card, ctx?: ResCtx): boolean {
  const p = g.players[pid];
  switch (c.k) {
    case 'selfAttached': { if (!src || src.attachedTo === undefined) return false; const h = findCard(g, src.attachedTo); return !!h && isType(h, 'Creature'); }
    case 'solved': return !!src?.solved;
    case 'harnessed': return !!src?.harnessed;
    case 'earlyTurns': return g.active === pid && (p.turnsTaken ?? 0) <= 3;
    case 'spent0': return ((ctx?.item.event ?? ev)?.spent ?? 0) === 0;
    case 'srcAtkFirst': return !!src && (src.atkTimes ?? 0) === 0;
    case 'oppCast3': return opponents(g, pid).some(o => o.spells?.turn === g.turn && o.spells.n >= 3);
    case 'oppCastUB': return opponents(g, pid).some(o => o.spellCols?.turn === g.turn && (o.spellCols.cols.includes('U') || o.spellCols.cols.includes('B')));
    case 'cmdrAttacking': return p.battlefield.some(x => x.attacking !== undefined && isCommander(g, x) && x.owner === pid);
    case 'evByYou': return ev?.by === pid;
    case 'attackedLastTurn': return opponents(g, pid).some(q => !!q.atkDefs?.defs.includes(pid));
    case 'atkMonarch': { const a = subj ?? src; return a?.attacking !== undefined && a.attacking === g.monarch; }
    case 'atkMoreLife': return src?.attacking !== undefined && g.players[src.attacking].life > p.life;
    case 'subjAtkMonarchOpp': return subj?.attacking !== undefined && subj.attacking === g.monarch && g.monarch !== pid;
    case 'evAtkMonarch': return subj?.attacking !== undefined && subj.attacking === g.monarch;
    case 'yourTurnPreAtk': return g.active === pid && ['upkeep', 'draw', 'main1', 'beginCombat'].includes(g.step) && !g.players[pid].battlefield.some(x => x.attacking !== undefined);
    case 'srcDamagedEv': return !!src && subj?.dmgBy?.[src.uid] === g.turn;
    case 'ctrCross': { const s = subj ?? src; if (!s || ev?.kind !== c.kind) return false; const v = ctr(s, c.kind!); return v >= c.n! && v - (ev?.amount ?? 0) < c.n!; }
    case 'discardedThisTurn': return p.discT === g.turn;
    case 'attackedThisTurn': return (p.atkN ?? 0) > 0;
    case 'uniqLandsGE': return new Set(p.battlefield.filter(c => isType(c, 'Land')).map(c => def(c).name)).size >= (c.n ?? 7);
    case 'creaturesGE': return g.players.reduce((s, q) => s + q.battlefield.filter(x => isType(x, 'Creature')).length, 0) >= (c.n ?? 13);
    case 'createdTokenThisTurn': return p.tokT === g.turn && (p.tokN ?? 0) > 0;
    case 'evPowGE': { const ev = subj ?? ctx?.item.evCard; const pw = ev?.lki?.p ?? (ev && findCard(g, ev.uid) ? power(g, ev) : (ev ? (def(ev).power ?? 0) : 0)); return pw >= (c.n ?? 0); }
    case 'doorOpen': return !!src && (src.unlocked ?? []).includes(c.n ?? 0);
    case 'coven': { const ps = [...new Set(p.battlefield.filter(x => isType(x, 'Creature')).map(x => power(g, x)))]; return ps.length >= 3; }
    case 'goadedAttack': return attackers(g).some(x => isGoaded(g, x));
    case 'attackersStep': return g.step === 'attackers';
    case 'attachedCreature': { const h = src?.attachedTo !== undefined ? findCard(g, src.attachedTo) : undefined; return !!h && isType(h, 'Creature'); }
    case 'refIs': { const r = ctx ? refCards(g, ctx, c.ref)[0] : undefined; return !!r && !!findCard(g, r.uid) && matches(g, r, c.f, pid); }
    case 'enteredThisTurn': return !!src && src.enteredTurn === g.turn;
    case 'libEmpty': return p.library.length === 0;
    case 'not': return !condOk(g, pid, c.c!, src, ev, subj, ctx);
    case 'yourTurn': return g.active === pid;
    case 'ctlCommander': return ctlCommander(g, pid);
    case 'notYourTurn': return g.active !== pid;
    case 'control': return p.battlefield.filter(x => matches(g, x, c.f, pid, c.f?.other ? src?.uid : -1)).length >= (c.n ?? 1);
    case 'controlNo': return !p.battlefield.some(x => matches(g, x, c.f, pid, src?.uid));
    case 'lifeGE': return p.life >= (c.n ?? 0);
    case 'redNcGE': return !!p.redNc && p.redNc.turn === g.turn && p.redNc.n >= (c.n ?? 0);
    case 'selfCtrsGE': return !!src && Object.values(src.counters ?? {}).reduce((x, y) => x + Math.max(0, y), 0) >= (c.n ?? 0);
    case 'lifeLE': return p.life <= (c.n ?? 0);
    case 'anyLifeLE': return g.players.some(q => !q.lost && q.life <= (c.n ?? 0));
    case 'tgtTappedCreature': return !!(ctx?.item.targets ?? []).some(tg => { const x = tg?.card !== undefined ? findCard(g, tg.card) : undefined; return !!x && isType(x, 'Creature') && !!x.tapped; });
    case 'attacksAlone': return attackers(g).length === 1;
    case 'or': return (c.or ?? []).some(x => condOk(g, pid, x, src, ev, subj, ctx));
    case 'and': return (c.or ?? []).every(x => condOk(g, pid, x, src, ev, subj, ctx));
    case 'srcType': return !!src && matches(g, src, c.f ?? {}, pid, src.uid);
    case 'srcZone': { const loc = src ? locate(g, src.uid) : undefined; return !!loc && loc.zone === (c.zone ?? 'graveyard') && (c.zone !== 'graveyard' || loc.c.owner === pid || ctl(src!) === pid); }
    case 'diedYou': return g.players[pid].diedT === g.turn && (g.players[pid].diedN ?? 0) > 0;
    case 'oppLostLife': return opponents(g, pid).some(o => (o.lostLife ?? 0) >= (c.n ?? 1));
    case 'castFromHand': return !!src?.wasCast && src.castFrom === 'hand';
    case 'opp3creatures': return g.players.some(q => q.id !== pid && q.battlefield.filter(x => isType(x, 'Creature')).length >= 3);
    case 'noCreatures': return g.players.every(q => !q.battlefield.some(x => isType(x, 'Creature')));
    case 'evHandLE': { const pl = ev?.player ?? subj?.owner ?? ctx?.item.event?.player; return pl !== undefined && g.players[pl].hand.length <= (c.n ?? 0); }
    case 'fullParty': return partyCount(g, pid) >= 4;
    case 'escaped': return !!(src?.escaped);
    case 'spentColor': return !!(src?.spentColors ?? []).includes(c.color ?? '');
    case 'kicked': return !!ctx?.item.kicked || !!src?.kicked || !!ctx?.item.blightPaid;
    case 'handLE': return p.hand.length <= (c.n ?? 0);
    case 'handGE': return p.hand.length >= (c.n ?? 0);
    case 'noCardsHand': return p.hand.length === 0;
    case 'gyGE': case 'cardsInGyGE': return p.graveyard.filter(x => matches(g, x, c.f, pid)).length >= (c.n ?? 0);
    case 'oppControlsMore': return opponents(g, pid).some(o => o.battlefield.filter(x => matches(g, x, c.f, o.id)).length > p.battlefield.filter(x => matches(g, x, c.f, pid)).length);
    case 'attacking': { if (src && findCard(g, src.uid) && isType(src, 'Creature')) return src.attacking !== undefined; const c0 = ctx ? (refCards(g, ctx, 't0')[0] ?? ctx.item.evCard) : undefined; return !!(c0 ?? src)?.attacking; }
    case 'atkOrBlkCombat': return !!(src && (src.attacking !== undefined || src.blocking !== undefined || (src.alsoBlocking ?? []).length));
    case 'isDay': return g.dayNight === 'day';
    case 'isNight': return g.dayNight === 'night';
    case 'neitherDayNight': return !g.dayNight;
    case 'noSpellsLastTurn': return (g.prevTurnCastTotal ?? 0) === 0;
    case 'twoSpellsLastTurn': return (g.prevTurnCastMax ?? 0) >= 2;
    case 'tapped': return !!src && src.tapped;
    case 'monstrous': return !!src?.monstrous;
    case 'prepared': return !!src?.prepared;
    case 'saddled': return src?.saddled === g.turn;
    case 'oppLandsGE': return g.players.filter((q, i) => i !== pid && !q.lost).reduce((s, q) => s + q.battlefield.filter(x => isType(x, 'Land')).length, 0) >= (c.n ?? 0);
    case 'void': return g.leftNL === g.turn || g.warpTurn === g.turn;
    case 'ctrGE': return !!src && lvOf(src, c.kind ?? 'charge') >= (c.n ?? 0);
    case 'ctrEq': return !!src && lvOf(src, c.kind ?? 'charge') === (c.n ?? 0);
    case 'ctrIn': return !!src && lvOf(src, c.kind ?? 'level') >= (c.n ?? 0) && lvOf(src, c.kind ?? 'level') <= (c.max ?? 999);
    case 'incr': { const s = ev?.spent ?? 0; return !!src && (s > power(g, src) || s > toughness(g, src)); }
    case 'spentGE': return ((ctx?.item.event ?? ev)?.spent ?? 0) >= (c.n ?? 0);
    case 'leftYours': return (p.leftTurn ?? -1) === g.turn;
    case 'enduring': return !!p.enduring;
    case 'sneakPaid': return !!src?.sneakPaid;
    case 'webSlung': return !!src?.webSlung;
    case 'teamwork': return !!ctx?.item.teamwork || !!src?.teamwork;
    case 'chosenNonland': return ctx?.chosen.length ? ctx.chosen.some(x => !isType(x, 'Land')) : !!(ctx?.item.evCard && !isType(ctx.item.evCard, 'Land'));
    case 'evAmt': return ev?.amount === c.n;
    case 'evAmtGE': return (ev?.amount ?? 0) >= (c.n ?? 0);
    case 'enteredUntapped': return !!src && !src.tapped;
    case 'maxSpeed': return (g.players[pid].speed ?? 0) >= 4;
    case 'untapped': return !!src && !src.tapped;
    case 'evCtlYou': return !!subj && ctl(subj) === pid;
    case 'evCtlOpp': return !!subj && ctl(subj) !== pid;
    case 'evIs': return !!subj && matches(g, subj, c.f, pid);
    case 'xGE': return (ctx?.item.x ?? 0) >= (c.n ?? 0);
    case 'lifeGainedThisTurn': return p.gained >= (c.n ?? 1);
    case 'oppLifeLE': return opponents(g, pid).some(o => o.life <= (c.n ?? 0));
    case 'oppPoisonGE': return opponents(g, pid).some(o => (o.poison ?? 0) >= (c.n ?? 0));
    case 'creatureDiedThisTurn': return g.died > 0;
    case 'creatureDiedAny': return g.players.some(q => q.diedT === g.turn && (q.diedN ?? 0) > 0);
    case 'b4gPermTypes4': { const T = new Set<string>(); for (const x of p.graveyard) for (const ty of def(x).types) if (['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'].includes(ty)) T.add(ty); return T.size >= 4; }
    case 'firstLoseLife': return (ev?.amount ?? 0) > 0 && p.lostLife === ev!.amount;
    case 'anyHandLE': return g.players.some(q => !q.lost && q.hand.length <= (c.n ?? 0));
    case 'modDiedYou': return p.modDied === g.turn;
    case 'blessing': return !!p.blessing;
    case 'leftGyYou': return p.leftGyT === g.turn;
    case 'evVsYou': return ev?.vs === pid && (ev.amount ?? 0) >= 2;
    case 'evVsOpp': return ev?.vs !== undefined && ev.vs !== pid && ev.player !== pid;
    case 'lostLifeGE': return g.players.some(q => !q.lost && (q.lostLife ?? 0) >= (c.n ?? 1));
    case 'evolve': { if (!src || !subj) return false; const pp = power(g, subj), tt = toughness(g, subj); return pp > power(g, src) || tt > toughness(g, src); }
    case 'noP1P1': return ((src?.lastCtrs ?? src?.counters ?? {})['+1/+1'] ?? 0) <= 0;
    case 'firstCombat': return (g.combatsThisTurn ?? 0) <= 1;
    case 'gotCtrSelf': return !!src && src.gotCtrT === g.turn;
    case 'putCtrYou': return p.ctrPutT === g.turn;
    case 'oppGyGE': return opponents(g, pid).some(o => o.graveyard.length >= (c.n ?? 0));
    case 'atkMostLife': { const defn = src?.attacking; if (defn === undefined || g.players[defn]?.lost) return false; const mx = Math.max(...g.players.filter(q => !q.lost).map(q => q.life)); return g.players[defn].life >= mx; }
    case 'giftPromised': return !!src?.giftPromised;
    case 'celebration': return (p.nlEtbT === g.turn ? (p.nlEtbN ?? 0) : 0) >= 2;
    case 'oppsGE': return opponents(g, pid).length >= (c.n ?? 2);
    case 'castNoncThisTurn': return p.spells?.turn === g.turn && p.spells.nonc > 0;
    case 'oppCastThisTurn': return opponents(g, pid).some(o => o.spells?.turn === g.turn && o.spells.n > 0);
    case 'monarch': return g.monarch === pid;
    case 'noMonarch': return g.monarch === undefined || !!g.players[g.monarch]?.lost;
    case 'handHas': return p.hand.some(x => x !== src && matches(g, x, c.f, pid));
    case 'wasCast': return !!src?.wasCast;
    case 'yourMain': return g.active === pid && (g.step === 'main1' || g.step === 'main2');
    case 'atkGE': return (p.atkN ?? 0) >= (c.n ?? 1) && g.active === pid;
    case 'yourUpkeep': return g.active === pid && g.step === 'upkeep';
    case 'atkMeGE': return attackers(g).filter(a => a.attacking === pid).length >= (c.n ?? 2);
    case 'toughSumGE': return p.battlefield.filter(x => matches(g, x, c.f ?? { types: ['Creature'] }, pid)).reduce((s, x) => s + toughness(g, x), 0) >= (c.n ?? 0);
    case 'otherLandsLE': return p.battlefield.filter(x => x !== src && isType(x, 'Land')).length <= (c.n ?? 0);
    case 'descended': return p.graveyard.some(x => isPermanentCard(def(x)));
    case 'delirium': return gyCardTypes(g, pid) >= (c.n ?? 4);
    case 'formidable': return creatures(p).reduce((s, x) => s + power(g, x), 0) >= 8;
    case 'powSumGE': return creatures(p).reduce((s, x) => s + power(g, x), 0) >= (c.n ?? 0);
    case 'packTactics': return (p.atkPowT === g.turn ? (p.atkPow ?? 0) : 0) >= (c.n ?? 6);
    case 'evSpellYou': return ev?.kind === 'spell' && (ev.player === pid || ev.by === pid);
    case 'battalion': return !!src && src.attacking !== undefined && attackers(g).length >= 3;
    case 'spellMastery': return p.graveyard.filter(x => isType(x, 'Instant') || isType(x, 'Sorcery')).length >= 2;
    case 'notRenowned': return !src?.renowned;
    case 'offspringPaid': return !!src?.offspringPaid || !!ctx?.item.card?.offspringPaid;
    case 'training': return !!src && attackers(g).some(a => a !== src && power(g, a) > power(g, src));
    case 'bargained': return !!(src?.bargained || ctx?.item.card?.bargained);
    case 'tributeUnpaid': return !src?.tributePaid;
    case 'token': return !!src?.token;
    default: return true;
  }
}
const MELEE: TriggerDef = { on: '_melee', label: 'melee', effects: [{ op: 'melee' }] };
const PROWESS: TriggerDef = { on: '_prowess', label: 'prowess +1/+1', effects: [{ op: 'pumpSelf', n: 1, m: 1 }] };
/** Collect triggered abilities for an event. `subj` is the card the event is about (it may already have left the battlefield). */
const _rid = new WeakMap<object, number>(); let _ridN = 0; const resId = (o: object) => { let v = _rid.get(o); if (v === undefined) _rid.set(o, v = ++_ridN); return v; };
/** You may cast spells as though they had flash (Quicksilver while tapped; Captain Mar-Vell once an opponent has cast a spell this turn). */
function anyFlash(g: Game, pid: number): boolean {
  return g.players[pid].flashAll === g.turn || g.players[pid].battlefield.some(c => def(c).statics?.some(s => (s.k === 'flashIfTapped' && c.tapped) || (s.k === 'flashIfOppCast' && opponents(g, pid).some(o => o.spells?.turn === g.turn && o.spells.n > 0))));
}
function defMatches(d: CardDef, f?: Filter): boolean {
  if (!f) return true;
  if (f.types && !f.types.some(ty => d.types.includes(ty) || (d.sub ?? []).includes(ty))) return false;
  if (f.colors && !f.colors.every(c => d.colors.includes(c))) return false;
  if (f.powGE !== undefined && (d.power ?? 0) < f.powGE) return false;
  if (f.notTypes && f.notTypes.some(ty => d.types.includes(ty))) return false;
  return true;
}
function flashSpellOk(g: Game, pid: number, d: CardDef): boolean {
  return g.players[pid].battlefield.some(c => (def(c).statics ?? []).some(s => s.k === 'flashSpell' && defMatches(d, s.spellF)));
}

const fireN = (c: Card) => [...(def(c).keywords ?? []), ...(c.kw ?? []), ...(c.skw ?? []), ...(c.pkw ?? []), ...(c.nx?.kw ?? [])].reduce((s, k) => { const m = /^firebending (\d+)$/.exec(k); return s + (m ? +m[1] : 0); }, 0);
const leftKey = (g: Game) => g.res ? `r${resId(g.res.item)}` : `s${g.turn}:${g.step}`;
const nTrigTwice = (g: Game, a: Card, src: Card, type: string, onBf: boolean, evc: Card | undefined, ctlr: number): boolean => {
  const da = def(a);
  if (da.colorlessTrigTwice && a.uid !== src.uid && onBf && !def(src).colors.length) return true;
  if (da.dieTrigTwice && type === 'dies' && onBf && evc && (evc.lkiDef ?? def(evc)).types.includes('Creature')) return true;
  if (da.etbTrigTwiceF && type === 'etb' && findCard(g, src.uid) && evc && matches(g, evc, da.etbTrigTwiceF, ctlr)) return true;
  if (da.equippedTrigTwice && onBf && g.players.some(q => q.battlefield.some(x => x.attachedTo === a.uid && subtypes(def(x)).includes('Equipment'))) && (src.uid === a.uid || (src.attachedTo === a.uid && subtypes(def(src)).includes('Equipment')))) return true;
  return false;
};
/** Teysa / Drivnod / Echoes of Eternity / Traveling Chocobo / Cloud: 'that ability triggers an additional time'. A doubler that left the battlefield in the same event still applies (look-back). */
function moreTrigTwice(g: Game, src: Card, type: string, pend: Pending) {
  const ctlr = pend.controller; const onBf = !!findCard(g, src.uid) || (src.fromBfT === g.turn && src.leftK === leftKey(g) && !g.players.some(q => q.hand.includes(src) || q.library.includes(src))); const evc = pend.evCard;
  const gone = type === 'dies' ? g.players[ctlr].graveyard.filter(x => x.leftK === leftKey(g) && x.fromBfT === g.turn && (x.leftCtl ?? x.owner) === ctlr && def(x).dieTrigTwice) : [];
  for (const a of [...g.players[ctlr].battlefield, ...gone]) if (nTrigTwice(g, a, src, type, onBf, evc, ctlr)) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
}
/** Isshin doubles attack-caused triggers of permanents you control. Roaming Throne doubles triggers of another creature of the chosen type. Each doubler adds one copy of the original. */
function mirrorTrig(g: Game, src: Card, type: string, t: TriggerDef, pend: Pending) {
  const owner = ctl(src); const onBf = !!findCard(g, src.uid);
  const attackEv = type === 'attacks' || type === 'youAttack' || type === 'attackPlayer' || t.on === '_melee';
  if (attackEv && onBf) for (const a of g.players[owner].battlefield) if (def(a).attackTrigTwice || a.atkTwice) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
  if (onBf) for (const a of g.players[owner].battlefield) {
    const tw = def(a).trigTwice;
    if (tw === 'shamanWizard' && (isTypeOrSub(def(src), 'Shaman') || isTypeOrSub(def(src), 'Wizard'))) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
    if (tw === 'veyran' && pend.event?.player === owner && (type === 'cast' || type === 'copy') && pend.evCard && (isType(pend.evCard, 'Instant') || isType(pend.evCard, 'Sorcery'))) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
  }
  const leftOk = onBf || type === 'dies' || type === 'ltb' || type === 'sacrificed';
  if (leftOk && isType(src, 'Creature') && t.on !== '_prowess' && power(g, src) <= 2) for (const a of g.players[owner].battlefield) if ((def(a).statics ?? []).some(st => st.k === 'delneyTwice')) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
        if (leftOk && isType(src, 'Creature') && t.on !== '_prowess') for (const a of g.players[owner].battlefield) if (a.uid !== src.uid && def(a).typeTrigTwice && a.chosenType && isTypeOrSub(def(src), a.chosenType)) { g.pending.push({ ...pend, event: { ...pend.event } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
}
export function emit(g: Game, type: string, ev: GameEvent, subj?: Card, evCard?: Card) {
  if (type === 'leaveGy' && ev.player !== undefined) g.players[ev.player].leftGyT = g.turn;
  if (type === 'attacks' && subj) { const n = fireN(subj); if (n > 0) { const P = g.players[ctl(subj)]; for (let i = 0; i < n; i++) P.pool.push('R'); P.fireMana = (P.fireMana ?? 0) + n; log(g, `${nm(subj)} firebending: ${P.name} adds ${'{R}'.repeat(n)} until end of combat.`); } }
  if (type === 'dies' && subj?.willPersist) { delete subj.willPersist; const pend: Pending = { controller: subj.leftCtl ?? subj.owner, sourceId: subj.id, sourceUid: subj.uid, trig: { on: 'x', label: 'Persist — return it with a -1/-1 counter', effects: [{ op: 'script', kind: 'persistRet', n: subj.uid }] }, event: { player: subj.owner }, evCard: subj }; g.pending.push(pend); mirrorTrig(g, subj, 'dies', pend.trig, pend); }
  if (type === 'dies' && subj?.blitzed) { g.pending.push({ controller: subj.leftCtl ?? subj.owner, sourceId: subj.id, sourceUid: subj.uid, trig: { on: 'x', label: 'Blitz — draw a card', effects: [{ op: 'draw', n: 1, pl: 'you' }] }, event: { player: subj.owner }, evCard: subj }); }
  const pend0 = g.pending.length;
  if (g.turnWatch && subj) for (const w of g.turnWatch) if (w.turn === g.turn && w.ev === type && ev.player === w.toPlayer && ctl(subj) === w.subjCtl && isType(subj, 'Creature')) g.pending.push({ controller: w.controller, sourceId: w.sourceId, sourceUid: w.sourceUid, trig: { on: 'x', label: w.label, effects: w.effects }, event: { ...ev }, evCard: subj });
  if (type === 'cast' && g.nextIS && subj && (isType(subj, 'Instant') || isType(subj, 'Sorcery'))) for (const n of [...g.nextIS]) if (n.pid === ev.player && n.turn === g.turn) { g.nextIS = g.nextIS.filter(x => x !== n); g.pending.push({ controller: n.pid, sourceId: n.sourceId, sourceUid: n.sourceUid, trig: { on: 'x', label: 'copy that spell', effects: [{ op: 'script', kind: 'copySpell' }] }, event: { ...ev }, evCard: subj }); }
  const sources = liveSources(g);
  if (subj && !sources.includes(subj) && (type === 'dies' || type === 'ltb' || type === 'sacrificed' || type === 'cycled')) sources.push(subj); // leaves-the-battlefield look-back
  const gyS = new Set<Card>(); for (const p of g.players) for (const c of p.graveyard) if (def(c).triggers?.some(t => t.gy)) { gyS.add(c); sources.push(c); }
  for (const src of sources) {
    const dsrc = (!findCard(g, src.uid) && src.lkiDef) ? src.lkiDef : def(src);
    const trigs = (dsrc.triggers ?? []).filter(t => gyS.has(src) ? t.gy : !t.gy);
    if (hasKw(src, 'prowess') && type === 'cast' && ev.player === src.owner && !isType(subj!, 'Creature') && sources.includes(src) && findCard(g, src.uid)) trigs.push(PROWESS);
    if (type === 'attacks' && subj === src && hasKw(src, 'melee')) trigs.push(MELEE);
    if (type === 'attacks' && subj === src && hasKw(src, 'myriad')) trigs.push({ on: 'x', label: 'Myriad', ev: 'attacks', subj: 'self', effects: [{ op: 'script', kind: 'myriad' }] } as TriggerDef);
    for (const t of trigs) {
      if (t.door !== undefined) { if (type === 'unlock') { if (t.ev === 'unlock' ? t.door !== ev.amount : !(src.unlocked ?? []).includes(t.door)) continue; } else if (!(src.unlocked ?? []).includes(t.door)) continue; }
      if (t.on === '_prowess' || t.on === '_melee' || trigMatches(g, src, t, type, ev, subj, evCard ?? subj)) {
        if (!t.gy && !findCard(g, src.uid) && !isEmblem(src) && !(t.on === 'dies' || (t.on === 'x' && (t.ev === 'dies' || t.ev === 'ltb' || t.ev === 'sacrificed' || t.ev === 'cycled') && t.subj === 'self'))) continue;
        if (type === 'etb' && findCard(g, src.uid) && opponents(g, ctl(src)).some(o => o.battlefield.some(x => def(x).noOppEtbTrig))) continue; // Elesh Norn, Mother of Machines
        if (t.once) markOnceTrig(src, t, g.turn);
        const bk = t.batch ? (g.res ? `r${resId(g.res.item)}` : `s${g.turn}:${g.step}`) : undefined; if (bk && g.pending.some(q => q.sourceUid === src.uid && q.trig === t && q.bk === bk)) { const q = g.pending.find(q => q.sourceUid === src.uid && q.trig === t && q.bk === bk)!; ((q as Pending & { evCards?: Card[] }).evCards ??= q.evCard ? [q.evCard] : []).push(subj!); continue; }
        const pend = { bk, controller: ctl(src), sourceId: src.id, sourceUid: src.uid, trig: t, event: { ...ev }, evCard: evCard ?? subj, srcLki: src.lki ?? (isType(src, 'Creature') ? { p: power(g, src), t: toughness(g, src) } : undefined) }; g.pending.push(pend);
        if (isType(src, 'Creature') && def(src).legendary && t.on !== '_prowess' && t.on !== '_melee') for (const a of g.players[ctl(src)].battlefield) if (def(a).legendTrigTwice) { g.pending.push({ ...pend, event: { ...ev } }); log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`); }
        if (type === 'etb' && subj && findCard(g, src.uid)) {
          const landEtb = isType(subj, 'Land');
          for (const a of g.players[ctl(src)].battlefield) {
            if (def(a).permTrigTwice || (landEtb && def(a).landTrigTwice) || (def(a).etbACTrigTwice && subj && (isType(subj, 'Artifact') || isType(subj, 'Creature')))) {
              g.pending.push({ ...pend, event: { ...ev } });
              log(g, `${nm(a)}: ${nm(src)}'s ability triggers an additional time.`);
            }
          }
        }
        mirrorTrig(g, src, type, t, pend);
        moreTrigTwice(g, src, type, pend);
      }
    }
  }
  if (type === 'etb' && subj && isType(subj, 'Creature')) for (const pend of g.pending.slice(pend0)) if (pend.sourceUid === subj.uid && pend.evCard === subj) {
    pend.inst = (g.instN = (g.instN ?? 0) + 1);
    for (const src of liveSources(g)) if (def(src).copyOppEtb && ctl(src) !== ctl(subj)) g.pending.push({ controller: ctl(src), sourceId: src.id, sourceUid: src.uid, trig: { on: 'x', label: 'you may copy that ability. you may choose new targets for the copy', effects: [{ op: 'script', kind: 'copyTrigMay', n: pend.inst }] }, event: { player: ctl(src) }, evCard: subj });
  }
  if (g.watch) for (const w of g.watch) {
    if (w.ev !== type || g.players[w.controller].lost) continue;
    if (w.uid !== undefined && w.uid !== subj?.uid) continue;
    if (w.vsYou && ev.player !== w.controller) continue;
    if (w.fightT !== undefined && subj?.fightT !== w.fightT) continue;
    if (w.uid === undefined && !w.vsYou && w.fightT === undefined && !subj) continue;
    g.pending.push({ controller: w.controller, sourceId: w.sourceId, sourceUid: w.sourceUid, trig: { on: 'x', label: w.label, effects: w.effects }, event: { ...ev }, evCard: subj });
  }
}
export const trigSlots = (t: TriggerDef): TSlot[] => (t.modes ? t.modes.list.flatMap(m => m.tslots ?? []) : t.tslots ?? (t.target ? [slotOf(t.target)] : []));
/** Put pending triggers on the stack in APNAP order. Human-controlled triggers needing targets/modes wait for a choice. */
/** State triggers: Dark Depths "when ~ has no ice counters on it" triggers once until it leaves the stack. */
const ddOnStack = new WeakMap<Game, Set<number>>();
function scanStateTriggers(g: Game) {
  const seen = ddOnStack.get(g) ?? new Set<number>(); ddOnStack.set(g, seen);
  for (const u of [...seen]) if (!g.stack.some(it => it.kind === 'trigger' && it.sourceUid === u && it.trig && (it.trig as TriggerDef & { dd?: boolean }).dd) && !g.pending.some(p => p.sourceUid === u && (p.trig as TriggerDef & { dd?: boolean }).dd)) seen.delete(u);
  for (const p of g.players) for (const c of p.battlefield) {
    if (!def(c).darkDepths || (c.counters?.ice ?? 0) > 0 || seen.has(c.uid)) continue;
    seen.add(c.uid);
    g.pending.push({ controller: p.id, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'Dark Depths has no ice counters: sacrifice it; if you do, create Marit Lage', effects: [{ op: 'script', kind: 'b4:darkDepthsTrig' }], dd: true } as TriggerDef, event: { player: p.id } });
  }
}
export function flushTriggers(g: Game) {
  flushTokens(g);
  if (g.choice || g.decision || g.res || g.winner !== null) return;
  scanStateTriggers(g);
  scanBecameTapped(g);
  capUntap(g);
  const N = g.players.length;
  g.pending.sort((a, b) => ((a.controller - g.active + N) % N) - ((b.controller - g.active + N) % N));
  if (!g.ordered) {
    const byP = new Map<number, Pending[]>(); for (const p of g.pending) if (g.players[p.controller].human) byP.set(p.controller, [...(byP.get(p.controller) ?? []), p]);
    for (const [pid, items] of byP) if (items.length >= 2 && new Set(items.map(i => i.sourceUid + i.trig.label)).size > 1) {
      g.decision = { key: 'order', pid, kind: 'order', items, text: 'Several of your abilities triggered at once. Choose the order they resolve in.' }; return;
    }
  }
  g.ordered = false;
  while (g.pending.length) {
    const p = g.pending.shift()!; if (g.players[p.controller].lost) continue;
    const t = p.trig; const src = findCard(g, p.sourceUid) ?? p.evCard ?? locate(g, p.sourceUid)?.c;
    if (t.ifc && !condOk(g, p.controller, t.ifc, src, p.event, p.evCard)) continue;
    const slots = trigSlots(t); const x: TCtx = { srcId: p.sourceId, srcUid: p.sourceUid };
    if (t.modes) {
      if (!modesOk(g, p.controller, t.modes, x)) { log(g, `${CARDS[p.sourceId].name}'s trigger has no legal mode.`); continue; }
      if (g.players[p.controller].human) { g.choice = { ...p, needModes: true }; return; }
      const modes = AI.modes(g, p.controller, t.modes, p.sourceUid); const active = modes.flatMap(i => modeRange(t.modes!, i));
      const ts = active.length ? AI.targets(g, p.controller, active.map(i => slots[i]), modes.flatMap(i => t.modes!.list[i].effects), true, p.sourceUid) : [];
      if (ts === null) continue;
      const full: (Target | undefined)[] = slots.map(() => undefined); active.forEach((i, k) => (full[i] = ts[k]));
      pushTrigger(g, p, full, modes); continue;
    }
    if (slots.length) {
      if (!slotsFillable(g, p.controller, slots, x)) { log(g, `${CARDS[p.sourceId].name}'s trigger has no legal target.`); continue; }
      if (g.players[p.controller].human) { g.choice = p; return; }
      let ts: (Target | undefined)[] | null = AI.targets(g, p.controller, slots, t.effects, true, p.sourceUid);
      if ((!ts || !ts.some(Boolean)) && t.target && slots.length === 1) { const one = autoTarget(g, p.controller, t.target, t.effects, true); ts = one ? [one] : ts; }
      if (!ts) continue;
      pushTrigger(g, p, ts);
    } else pushTrigger(g, p);
  }
}
function pushTrigger(g: Game, p: Pending, ts?: (Target | undefined)[], modes?: number[]) {
  const t = p.trig; const label = `${CARDS[p.sourceId].name}: ${t.label}`;
  const effects = modes && t.modes ? modes.flatMap(i => t.modes!.list[i].effects) : t.effects;
  const item: StackItem = { id: g.nextUid++, kind: 'trigger', controller: p.controller, sourceId: p.sourceId, sourceUid: p.sourceUid, effects, targetSpec: t.target, targets: ts, tslots: trigSlots(t), target: ts?.find(Boolean), label, event: p.event, evCard: p.evCard, ifc: t.ifc, modes, chapter: t.ev === 'chapter' || undefined, srcLki: p.srcLki, b4gCards: (p as Pending & { b4gCards?: Card[] }).b4gCards, inst: p.inst, trig: t };
  // ward: a targeted opponent permanent with ward counters the trigger unless its controller pays
  const w = wardCost(g, p.controller, ts ?? []); const wL = wardLifeCost(g, p.controller, ts ?? []);
  const we = wardExtras(g, p.controller, ts ?? []);
  if ((w || wL || we.discard || we.exileGy || we.sac.length) && !payWardExtra(g, p.controller, w, wL, we)) { log(g, `⚡ ${label} is countered by ward.`); return; }
  g.stack.push(item); emitTargeted(g, item);
  log(g, `⚡ Trigger: ${label.replace(/\.$/, "")}${item.targets?.some(Boolean) ? ` → ${item.targets.filter(Boolean).map(x => describeTarget(g, x)).join(', ')}` : ''}.`);
}
/** Human picks targets (and modes) for a pending triggered ability. */
export function chooseTriggerTargets(g: Game, ts: (Target | undefined)[], modes?: number[]) {
  const p = g.choice; if (!p) return false; const t = p.trig; const slots = trigSlots(t);
  let active = slots.map((_, i) => i);
  if (t.modes) { if (!modes || modes.length < t.modes.min || modes.length > t.modes.max) return false; active = modes.flatMap(i => modeRange(t.modes!, i)); }
  if (!checkTargets(g, p.controller, slots, ts, active, { srcId: p.sourceId, srcUid: p.sourceUid, xVal: findCard(g, p.sourceUid)?.x })) return false;
  g.choice = null; pushTrigger(g, p, slots.map((_, i) => (active.includes(i) ? ts[i] : undefined)), modes); flushTriggers(g); return true;
}
export function chooseTriggerTarget(g: Game, t: Target) { return chooseTriggerTargets(g, [t]); }

// ---------------- zones ----------------
function leave(g: Game, c: Card) {
  const o = g.players[c.owner];
  c.lkiDef = def(c);
  if (isType(c, 'Creature')) c.lki = { p: power(g, c), t: toughness(g, c) };
  c.leftAtk = c.attacking; c.leftCtl = c.owner; delete c.escaped;
  o.battlefield = o.battlefield.filter(x => x !== c);
  c.lastCtrs = c.counters ? { ...c.counters } : undefined;
  Object.assign(c, { tapped: false, damage: 0, pp: 0, pt: 0, deathtouched: false, sick: false, kw: undefined, pkw: undefined, monstrous: undefined, counters: undefined, regen: 0, sp: 0, st: 0, skw: undefined });
  delete c.attacking; delete c.blocking; delete c.blockedBy; delete c.alsoBlocking; delete c.attachedTo; delete c.solved; delete c.goad; delete c.sneakPaid; delete c.webSlung; delete c.evoked; delete c.earthbent; delete c.teamwork; delete c.classLvl; delete c.saddled; delete c.usedLoyalty; delete c.atkPw; delete c.anim; delete c.nx; delete c.floodIsle; delete c.freeze; delete c.loseSrc; delete c.encoded; delete c.protoCast; delete c.skipUntap; delete c.exileIfDiesT; delete c.tributePaid; delete c.tributePending;
  if (c.pair !== undefined) { const o = findCard(g, c.pair); if (o && o.pair === c.uid) delete o.pair; delete c.pair; }
  for (const q of g.players) for (const x of q.battlefield) if (x.loseSrc === c.uid) delete x.loseSrc;
  if (g.ces) g.ces = g.ces.filter(x => x.uid !== c.uid); if (g.watch) g.watch = g.watch.filter(w => w.uid !== c.uid || w.ev === 'dies'); delete c.wasCast; offBfEff(c);
  if (c.realOwner !== undefined) { c.owner = c.realOwner; delete c.realOwner; }
}
/** Move a permanent to another player's battlefield (control change; no zone change triggers). */
function applyControlAura(g: Game, aura: Card) {
  if (!(def(aura).statics ?? []).some(s => s.k === 'controlAttached')) return;
  const host = aura.attachedTo !== undefined ? findCard(g, aura.attachedTo) : undefined;
  if (!host || ctl(host) === ctl(aura)) return;
  const back = host.owner;
  changeControl(g, host, ctl(aura));
  (g.steals ??= []).push({ uid: host.uid, back, src: aura.uid });
}
export function changeControl(g: Game, c: Card, to: number) {
  const from = g.players[c.owner]; if (c.owner === to || !from.battlefield.includes(c)) return;
  from.battlefield = from.battlefield.filter(x => x !== c); delete c.attacking; delete c.blocking; delete c.blockedBy; delete c.atkPw;
  if (c.realOwner === undefined) c.realOwner = c.owner; c.owner = to; if (c.realOwner === to) delete c.realOwner; c.sick = true;
  g.players[to].battlefield.push(c); log(g, `${g.players[to].name} gains control of ${nm(c)}.`);
  if (c.pair !== undefined) { const o = findCard(g, c.pair); if (o && o.pair === c.uid) { delete o.pair; log(g, `${nm(c)} and ${nm(o)} are no longer paired.`); } delete c.pair; }
  layer(g);
}
/** Move a card from wherever it is to another zone. Tokens cease to exist off the battlefield. Commanders go to graveyards/exile like other cards (CR 903.9a, see commanderSBA). */
let _cpN = 0;
/** c becomes a copy of t (copiable values = t's printed/copied card). Reverts when it leaves the battlefield (or at cleanup with eot). */
export function becomeCopy(g: Game, c: Card, t: Card, o: { name?: string; nonlegendary?: boolean; eot?: boolean; addTypes?: string[]; addSub?: string[]; kw?: string[]; abil?: CardDef['abilities']; pt?: { p: number; t: number } } = {}) {
  const base = CARDS[t.id]; if (!base) return;
  const types = [...new Set([...(base.types ?? []), ...(o.addTypes ?? [])])];
  const sub = [...new Set([...(base.sub ?? []), ...(o.addSub ?? [])])];
  const d: CardDef = { ...base, id: `${t.id}#cp${++_cpN}`, name: o.name ?? base.name, legendary: o.nonlegendary ? false : base.legendary, types, sub, typeLine: `${(o.nonlegendary ? '' : (base.legendary ? 'Legendary ' : ''))}${types.join(' ')}${sub.length ? ' — ' + sub.join(' ') : ''}` };
  if (o.kw?.length) d.keywords = [...new Set([...(base.keywords ?? []), ...o.kw])];
  if (o.abil?.length) d.abilities = [...(d.abilities ?? []), ...o.abil];
  if (o.pt) { d.power = o.pt.p; d.toughness = o.pt.t; }
  CARDS[d.id] = d; c.origId ??= c.id; c.id = d.id; if (o.eot) c.copyEot = g.turn; layer(g); log(g, `${o.name ?? nm({ id: c.id })} becomes a copy of ${base.name}${o.eot ? ' until end of turn' : ''}.`);
}
function queueRecover(g: Game, pid: number, died: Card) {
  const p = g.players[pid];
  for (const c of [...p.graveyard]) {
    if (!def(c).recover) continue;
    g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `Recover — you may pay ${prettyCost(def(c).recover!)} to return ${nm(c)} to your hand.`, effects: [{ op: 'script', kind: 'recover' }] }, event: { player: pid }, evCard: died });
  }
}
function prettyCost(c: Cost) { const parts = []; if (c.generic) parts.push(`{${c.generic}}`); for (const k of ['W','U','B','R','G','C'] as const) for (let i = 0; i < (c[k] ?? 0); i++) parts.push(`{${k}}`); return parts.join('') || '{0}'; }
export function moveCard(g: Game, c: Card, dest: 'hand' | 'graveyard' | 'exile' | 'top' | 'bottom' | 'battlefield', o: { tapped?: boolean; ctl?: number; quiet?: boolean; why?: string; transformed?: boolean; skipRepl?: boolean } = {}) {
  delete c.fbT;
  const l = locate(g, c.uid); if (l) (c as Card & { fromZone?: string }).fromZone = l.zone; const wasBf = l?.zone === 'battlefield'; const leftGy = l?.zone === 'graveyard' ? l.p.id : undefined;
  if (dest === 'graveyard' && !o.skipRepl) {
    const asDie = wasBf && wouldDie(c);
    const rd = applyToGyRepl(g, c, l?.zone, asDie);
    if (rd === 'exile') dest = 'exile';
    else if (rd === 'library') {
      const own = g.players[c.owner];
      if (wasBf) leave(g, c); else if (l) (l.p[l.zone] as Card[]).splice(l.p[l.zone].indexOf(c), 1);
      frontFace(c);
      own.library.push(c); shuffle(g, own.library);
      if (wasBf) emit(g, 'ltb', { player: c.owner, from: 'battlefield' }, c);
      return;
    }
  }
  if (wasBf && c.whipExile) { delete c.whipExile; if (dest !== 'exile') { dest = 'exile'; log(g, `${nm(c)} is exiled instead (Whip of Erebos).`); } }
  if (wasBf && c.unearthed) { delete c.unearthed; if (dest !== 'exile') { dest = 'exile'; log(g, `${nm(c)} is exiled instead (unearth).`); } }
  if (wasBf && !isType(c, 'Land')) g.leftNL = g.turn; if (wasBf) g.players[ctl(c)].leftTurn = g.turn;
  const eb = wasBf && !!c.earthbent;
  if (wasBf) leave(g, c); else if (l) (l.p[l.zone] as Card[]).splice(l.p[l.zone].indexOf(c), 1);
  frontFace(c); delete c.onAdv; delete c.foretold; delete c.plotted; delete c.discarded; if (c.origId) { c.id = c.origId; delete c.origId; delete c.copyEot; }
  if (eb && (dest === 'graveyard' || dest === 'exile') && !c.token) g.pending.push({ controller: c.owner, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `return ${nm(c)} to the battlefield tapped (earthbend)`, effects: [{ op: 'earthReturn', n: c.uid }] }, event: { player: c.owner } });
  const owner = g.players[c.owner];
  if (wasBf && c.linkRet !== undefined) { g.pending.push({ controller: c.owner, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'put the exiled card into your hand', effects: [{ op: 'linkHand', n: c.linkRet }] }, event: { player: c.owner } }); delete c.linkRet; }
  if (dest === 'battlefield') { if (o.transformed) flipFace(c); enter(g, c, o.ctl ?? c.owner, { tapped: o.tapped }); return; }
  if (c.token) { if (wasBf) { (c as Card & { leftTo?: string }).leftTo = dest; emit(g, 'ltb', { player: c.owner, from: 'battlefield' }, c); } return; }
  // CR 903.9a: a commander that goes to a graveyard or exile is put there; its owner may move it to the command zone
  // when state-based actions are next checked (see commanderSBA).
  if (wasBf) (c as Card & { leftTo?: string }).leftTo = dest;
  if (dest === 'top') owner.library.push(c); else if (dest === 'bottom') owner.library.unshift(c);
  else { if (wasBf) { c.fromBfT = g.turn; c.leftK = leftKey(g); } if (dest === 'exile') valgavothExile(g, c, owner); else owner[dest].push(c); }
  if (wasBf) emit(g, 'ltb', { player: c.owner, from: 'battlefield' }, c);
  if (dest === 'graveyard') emit(g, 'enterGy', { player: c.owner, from: wasBf ? 'battlefield' : (l?.zone ?? 'other') }, c);
  if (dest === 'graveyard' && wasBf && isType(c, 'Creature')) queueRecover(g, c.owner, c);
  if (leftGy !== undefined) emit(g, 'leaveGy', { player: leftGy, from: 'graveyard' }, c);
  if (wasBf && g.oRing?.some(r => r.src === c.uid)) {
    const back = g.oRing.filter(r => r.src === c.uid); g.oRing = g.oRing.filter(r => r.src !== c.uid);
    for (const r of back) { const l = locate(g, r.uid); if (l?.zone === 'exile' && !l.c.token) { log(g, `${nm(l.c)} returns from exile.`); moveCard(g, l.c, 'battlefield', { ctl: l.c.owner }); } }
  }
  if (wasBf && (g.steals ?? []).some(st => (st as { src?: number }).src === c.uid)) {
    const back = (g.steals ?? []).filter(st => (st as { src?: number }).src === c.uid);
    g.steals = (g.steals ?? []).filter(st => (st as { src?: number }).src !== c.uid);
    for (const st of back) { const t = findCard(g, st.uid); if (t && ctl(t) !== st.back) { changeControl(g, t, st.back); log(g, `${nm(t)} is no longer stolen.`); } }
  }
}
function manifestCard(g: Game, c: Card, pid: number) {
  const id = c.id;
  const d: CardDef = { id: `${id}#manifest`, name: 'Manifested creature', types: ['Creature'], cost: { generic: 0 }, colors: [], power: 2, toughness: 2, text: '', typeLine: 'Creature', token: false };
  CARDS[d.id] = d;
  c.origId ??= c.id;
  c.id = d.id;
  c.manifest = true;
  enter(g, c, pid, {});
  c.faceDown = true;
  c.manifest = true;
  layer(g);
  log(g, `${g.players[pid].name} manifests ${nm(c)}.`);
}

export function enter(g: Game, c: Card, pid: number, o: { tapped?: boolean; attachTo?: number } = {}) {
  { const d0 = CARDS[c.id] ?? def(c); const p0 = g.players[pid];
    if (d0.enterDiscardLand && !c.token && !c.enterPaid) {
      const lands = p0.hand.filter(x => x !== c && isType(x, 'Land'));
      if (p0.human && g.started) {
        g.holdEnter = { c, pid, kind: 'diamond' };
        g.decision = { key: `diamond:${c.uid}`, pid, kind: 'may', text: `Discard a land card so ${d0.name} enters the battlefield? If you don't, it goes to the graveyard.`, src: c.id } as Decision;
        return;
      }
      if (!lands.length) { log(g, `${d0.name} is put into ${p0.name}'s graveyard (no land discarded).`); toGraveyardOrCommand(g, c); return; }
      const land = [...lands].sort((a, b) => cmc(def(a)) - cmc(def(b)))[0];
      discardCard(g, land);
      log(g, `${p0.name} discards ${nm(land)} so ${d0.name} can enter.`);
      c.enterPaid = true;
    }
  }
  // Mockingbird put onto the battlefield without being cast: mana spent to cast it is 0, so it may copy a creature with mana value 0 or less.
  { const d0 = CARDS[c.origId ?? c.id] ?? def(c); const p0 = g.players[pid];
    if (!c.wasCast && !c.mockDone && d0.name === 'Mockingbird' && !o.attachTo) {
      const cands = g.players.flatMap(q => q.battlefield).filter(x => isType(x, 'Creature') && !x.faceDown && cmc(def(x)) <= 0);
      if (cands.length) {
        if (p0.human && g.started && !g.res) {
          g.holdEnter = { c, pid, kind: 'mock' };
          g.decision = { key: `mocknc:${c.uid}`, pid, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: 'Mockingbird: you may have it enter as a copy of a creature with mana value 0 or less (it wasn\'t cast, so no mana was spent).' };
          return;
        }
        if (!p0.human) { const t = [...cands].sort((a, b) => (def(b).power ?? 0) + (def(b).toughness ?? 0) - (def(a).power ?? 0) - (def(a).toughness ?? 0))[0]; if ((def(t).power ?? 0) + (def(t).toughness ?? 0) > 2) becomeCopy(g, c, t, { addSub: ['Bird'], kw: ['flying'] }); }
      }
      c.mockDone = true;
    }
    delete c.mockDone;
  }
  // Frostcliff Siege put onto the battlefield without being cast: choose Jeskai or Temur as it enters.
  { const d0 = CARDS[c.id] ?? def(c); const p0 = g.players[pid];
    if (d0.name === 'Frostcliff Siege' && !c.siegeMode) {
      if (p0.human && g.started) {
        g.holdEnter = { c, pid, kind: 'frost' as never };
        g.decision = { key: `frostnc:${c.uid}`, pid, kind: 'color', options: ['Jeskai', 'Temur'], text: 'Frostcliff Siege: choose Jeskai or Temur.' } as Decision;
        return;
      }
      c.siegeMode = p0.battlefield.some(x => isType(x, 'Creature')) ? 'temur' : 'jeskai';
    }
  }
  const morph = !!c.morphCast; delete c.morphCast; const impendN = c.impendCast ? (CARDS[c.id]?.impending?.n ?? 0) : 0; delete c.impendCast;
  delete c.eff; delete c.faceDown; delete c.impend; c.ts = nextTs(g);
  // CR 702.145b: if it's night, a daybound DFC enters transformed.
  if (g.dayNight === 'night' && (CARDS[c.id]?.keywords?.includes('daybound') || def(c).keywords?.includes('daybound')) && CARDS[c.id]?.back && !c.face) flipFace(c);
  const d = CARDS[c.id] ?? def(c); const p = g.players[pid];
  const enterTapped = !!c.enterTapped; delete c.enterTapped;
  Object.assign(c, { tapped: !!o.tapped || !!d.etbTapped || enterTapped, damage: 0, pp: 0, pt: 0, sick: true, counters: undefined, kw: undefined }); if (c.susHaste) { c.kw = ['haste']; delete c.susHaste; } if (morph) c.faceDown = true; if (impendN) { c.impend = true; c.counters = { time: impendN }; } if (c.tapped) c.preTapT = g.turn; delete c.suspended; delete c.exBy; if (pid !== c.owner && c.realOwner === undefined && !c.token) c.realOwner = c.owner; c.owner = pid; if (c.realOwner === pid) delete c.realOwner; c.enteredTurn = g.turn; if (c.b4gFenrirC) { delete c.b4gFenrirC; if (d.types.includes('Creature')) { (c.counters ??= {})['+1/+1'] = ((c.counters ?? {})['+1/+1'] ?? 0) + 1; log(g, `${nm(c)} enters with an additional +1/+1 counter (Summon: Fenrir).`); } } if (d.types.includes('Creature') && !impendN) { p.etbN = (p.etbT === g.turn ? (p.etbN ?? 0) : 0) + 1; p.etbT = g.turn; }
  if (o.attachTo !== undefined) { c.attachedTo = o.attachTo; applyControlAura(g, c); }
  c.prepared = !!(d.etbPrepared && CARDS[c.id]?.prepDef) || undefined;
  if (d.loyalty) { c.counters = { loyalty: Math.max(1, d.loyalty - (c.compleat ?? 0)) }; delete c.compleat; }
  if (d.etbCounters && (!d.etbCountersIf || condOk(g, pid, d.etbCountersIf, c))) { const n = typeof d.etbCounters.n === 'string' && d.etbCounters.n === 'X' ? c.x ?? 0 : amtStatic(g, d.etbCounters.n, c); if (n > 0) putEnterCounters(g, c, d.etbCounters.kind, n, pid); }
  if (d.bloodthirst && opponents(g, pid).some(o => (o.dmgThisTurn ?? 0) > 0 || o.lostLife > 0)) { putEnterCounters(g, c, '+1/+1', d.bloodthirst, pid); log(g, `${nm(c)} enters with ${d.bloodthirst} +1/+1 counter${d.bloodthirst > 1 ? 's' : ''} (bloodthirst).`); }
  if (c.dashed) { c.kw = [...(c.kw ?? []), 'haste']; c.sick = false; (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn, controller: pid, sourceId: c.id, sourceUid: c.uid, label: `return ${nm(c)} to its owner's hand (dash)`, effects: [{ op: 'ret', who: `uid:${c.uid}`, dest: 'hand' }] }); }
  if (c.blitzed) {
    c.kw = [...(c.kw ?? []), 'haste']; c.sick = false;
    (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn, controller: pid, sourceId: c.id, sourceUid: c.uid, label: `sacrifice ${nm(c)} (blitz)`, effects: [{ op: 'script', kind: 'blitzSac', n: c.uid }] });
  }
  if (d.tribute) {
    const opp = opponents(g, pid)[0];
    if (opp) {
      const unpaidHarmful = (CARDS[c.id]?.triggers ?? []).some(tr => tr.ifc?.k === 'tributeUnpaid' && (tr.effects ?? []).some(e => ['damage', 'lose', 'destroy', 'sac', 'sacThis', 'mill', 'discard', 'wipe'].includes(e.op)));
      if (opp.human && g.started) c.tributePending = true;
      else if (unpaidHarmful) { addCounters(g, c, '+1/+1', d.tribute, opp.id); c.tributePaid = true; log(g, `${opp.name} pays tribute: ${nm(c)} gets ${d.tribute} +1/+1 counters.`); }
      else log(g, `${opp.name} doesn't pay tribute on ${nm(c)}.`);
    }
  }
  if (!isType(c, 'Land')) { p.nlEtbN = (p.nlEtbT === g.turn ? (p.nlEtbN ?? 0) : 0) + 1; p.nlEtbT = g.turn; }
  { let extra = 0;
    for (const s of p.battlefield) if (s !== c) for (const st of def(s).statics ?? []) {
      if (st.k !== 'etbTypalCtr') continue;
      if (st.f && !matches(g, c, st.f, pid, s.uid)) continue;
      extra += st.n ?? 0;
      if (st.kws?.[0]) extra += p.battlefield.filter(x => x !== c && isTypeOrSub(def(x), st.kws![0])).length;
    }
    for (const s2 of p.battlefield) if (s2 !== c && def(s2).arwenTough && isType(c, 'Creature')) extra += Math.max(0, toughness(g, s2));
    if (extra > 0) putEnterCounters(g, c, '+1/+1', extra, pid);
  }
  if ((d.sunburst || c.gainedSunburst) && (c.spentCols ?? 0) > 0) {
    const kind = d.types.includes('Creature') ? '+1/+1' : 'charge';
    (c.counters ??= {})[kind] = (c.counters[kind] ?? 0) + (c.spentCols ?? 0);
  }
  if (c.escaped && d.escapeCtr) { const n = amtStatic(g, d.escapeCtr.n, c); if (n > 0) (c.counters ??= {})[d.escapeCtr.kind] = (c.counters[d.escapeCtr.kind] ?? 0) + n; }
  if (d.etbTappedUnless && !condOk(g, pid, d.etbTappedUnless, c)) c.tapped = true;
  for (const q of g.players) if (q.id !== pid) for (const s of q.battlefield) if ((def(s).statics ?? []).some(st => st.k === 'etbTappedOpp' && (st.spellF ? matches(g, c, st.spellF, q.id, s.uid) : isType(c, 'Creature')) && (!st.cond || condOk(g, q.id, st.cond, s)))) { c.tapped = true; break; }
  if (isType(c, 'Land') && p.battlefield.some(s => s !== c && (def(s).statics ?? []).some(st => st.k === 'landsUntapped'))) c.tapped = false;
  for (const q of p.battlefield) for (const st of def(q).statics ?? []) if (st.k === 'etbExtra' && matches(g, c, st.f, pid, q.uid)) { const k = st.kws?.[0] ?? '+1/+1'; const n = st.p !== undefined ? amtStatic(g, st.p, q) : (st.n ?? 1); if (n > 0) (c.counters ??= {})[k] = (c.counters[k] ?? 0) + n; }
  if (d.livingWeapon && !c.token) { const germ = createToken(g, pid, { name: 'Germ', p: 0, t: 0, colors: ['B'], types: ['Creature'], sub: ['Germ'] }); c.attachedTo = germ.uid; log(g, `${nm(c)} living weapon: a 0/0 Germ enters and is equipped.`); }
  for (const q of g.players) if (!q.lost && !q.blessing && q.battlefield.length >= 10 && q.battlefield.some(x => def(x).ascend)) { q.blessing = true; log(g, `${q.name} gets the city's blessing.`); }
  if ((d as CardDef & { b4gChooseNum?: boolean }).b4gChooseNum) { const opts = Array.from({ length: 10 }, (_, i) => String(i + 1)); c.chosenType = '3'; if (p.human && g.started && !g.decision) g.decision = { key: `ctype:${c.uid}`, pid, kind: 'ctype', options: opts, text: `${d.name}: choose a number between 1 and 10.`, src: c.id } as Decision; }
  if (d.chooseType) { const opts = typeOptions(g, pid); setChosen(g, c, aiType(g, pid, opts.length ? opts : ['Human'])); if (p.human && g.started && !g.decision) g.decision = { key: `ctype:${c.uid}`, pid, kind: 'ctype', options: opts.length ? opts : ['Human'], text: `${d.name}: choose a creature type.`, src: c.id } as Decision; }
  if (d.chooseType && (d.statics ?? []).some(st => st.k === 'bannerKinship') && !(p.human && g.started && g.decision?.key === `ctype:${c.uid}`)) bannerCounters(g, c);
  const clt = d as CardDef & { chooseLandType?: boolean };
  if (clt.chooseLandType && !c.chosenType) {
    const opts = [...LAND_BASIC];
    const ai = opts.slice().sort((a, b) => p.identity.indexOf(LAND_COLOR[b]) - p.identity.indexOf(LAND_COLOR[a]))[0];
    c.chosenType = p.identity.length ? ai : 'Forest';
    if (p.human && g.started && !g.decision) g.decision = { key: `ltype:${c.uid}`, pid, kind: 'ctype', options: opts, text: `${d.name}: choose a basic land type.`, src: c.id } as Decision;
  }
  if (clt.chooseLandType && g.decision?.key === `ltype:${c.uid}`) { (c as Card & { shockAfter?: boolean }).shockAfter = true; }
  if (d.chooseColor && !c.chosenColor) { if (!p.human || !g.started) c.chosenColor = 'R'; else if (!g.decision) g.decision = { key: `ccol:${c.uid}`, pid, kind: 'color', options: [...COLORS], text: `${d.name}: choose a color.`, src: c.id } as Decision; }
  if (d.colorMana && !c.chosenColor) { const opts = COLORS.filter(k => k !== d.colorMana); if (!p.human || !g.started) c.chosenColor = opts[0]; else if (!g.decision) g.decision = { key: `ccol:${c.uid}`, pid, kind: 'color', options: opts, text: `${d.name}: choose a color other than ${d.colorMana}.`, src: c.id } as Decision; }
  if (d.shock && !c.tapped) {
    if (clt.chooseLandType && !p.human && !(p.life > 12 && g.active === pid)) c.tapped = true;
    else if (p.human && g.started) { c.tapped = true; g.decision = { key: `shock:${c.uid}`, pid, kind: 'may', text: `Pay ${d.shock} life so ${d.name} enters untapped?`, src: c.id } as Decision; }
    else if (!p.human && p.life > 12 && g.active === pid) loseLife(g, pid, d.shock); else c.tapped = true;
  }
  p.battlefield.push(c); c.tapSeen = !!c.tapped; c.untapSeen = !!c.tapped; c.etbWasTapped = !!c.tapped;
  // CR 702.145d/g and "if it's neither day nor night, it becomes day as ~ enters"
  if (!g.dayNight) {
    if (hasKw(c, 'daybound') || d.dayAsEnters) setDayNight(g, 'day');
    else if (hasKw(c, 'nightbound') && !g.players.some(q => q.battlefield.some(x => hasKw(x, 'daybound')))) setDayNight(g, 'night');
  } else syncDaybound(g); if (!c.token) log(g, `${morph ? 'A face-down creature' : nm(c)} enters the battlefield under ${p.name}'s control${c.tapped ? ' tapped' : ''}${impendN ? ` with ${impendN} time counters` : ''}${c.chosenType && d.chooseType && !(p.human && g.decision?.key === `ctype:${c.uid}`) ? ` (chosen type: ${c.chosenType})` : ''}.`);
  if (c.sneakAtk) { const sa = c.sneakAtk; delete c.sneakAtk; c.sneakPaid = true; if (isType(c, 'Creature') && g.step !== 'end' && g.step !== 'cleanup' && g.step !== 'main2' && (sa.atkPw === undefined || findCard(g, sa.atkPw)) && !g.players[sa.attacking]?.lost) { c.tapped = true; c.attacking = sa.attacking; if (sa.atkPw !== undefined) c.atkPw = sa.atkPw; c.blockedBy = []; log(g, `${nm(c)} enters tapped and attacking.`); } else c.tapped = true; }
  layer(g);
  if (d.unleash && isType(c, 'Creature') && !morph) {
    const auto = !p.human || !g.started;
    if (auto) addCounters(g, c, '+1/+1', 1);
    else if (!g.decision) g.decision = { key: `unleash:${c.uid}`, pid, kind: 'may', text: `${d.name}: unleash — enter with a +1/+1 counter?`, src: c.id } as Decision;
  }
  if ((d.riot || hasKw(c, 'riot')) && isType(c, 'Creature') && !morph) {
    const auto = !p.human || !g.started;
    if (auto) { if (g.active === pid) c.kw = [...(c.kw ?? []), 'haste']; else addCounters(g, c, '+1/+1', 1); }
    else if (!g.decision) g.decision = { key: `riot:${c.uid}`, pid, kind: 'may', text: `${d.name}: riot — enter with haste? (No: a +1/+1 counter)`, src: c.id } as Decision;
  }
  if (d.room && c.doorCast !== undefined) { c.unlocked = [...new Set([...(c.unlocked ?? []), c.doorCast])]; emit(g, 'unlock', { player: pid, amount: c.doorCast }, c); }
  const yuna = (p as Player & { yunaSummon?: number }).yunaSummon; if (yuna === g.turn && isType(c, 'Creature') && c.castFrom) { addCounters(g, c, '+1/+1', 2); delete (p as Player & { yunaSummon?: number }).yunaSummon; }
  if (c.tributePending) {
    const opp = opponents(g, pid)[0];
    if (opp && !g.decision) g.decision = { key: `tribute:${c.uid}`, pid: opp.id, kind: 'may', text: `Pay tribute — ${d.name} enters with ${d.tribute} +1/+1 counters? If you don't, its unpaid trigger happens.`, src: c.id } as Decision;
  } else emit(g, 'etb', { player: pid }, c);
  const nornStop = opponents(g, pid).some(o => o.battlefield.some(x => def(x).noOppEtbTrig));
  if (d.hideaway && !nornStop) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `Hideaway ${d.hideaway}`, effects: [{ op: 'script', kind: 'hideaway' } as Effect] }, event: { player: pid } });
  if (c.squadN && !nornStop) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'Squad', effects: [{ op: 'script', kind: 'squad' } as Effect] }, event: { player: pid }, evCard: c });
  if (d.saga) addCounters(g, c, 'lore', 1);
  if (c.evoked) { delete c.evoked; if (!nornStop) g.pending.push({ controller: pid, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'evoke: sacrifice it', effects: [{ op: 'sacThis' }] }, event: { player: pid } }); }
  if (c.token) { p.tokN = (p.tokT === g.turn ? (p.tokN ?? 0) : 0) + 1; p.tokT = g.turn; emit(g, 'tokenCreated', { player: pid }, c); }
}

/** Apply CR 614 replacements to a would-go-to-graveyard event. */
/** A card that was just removed from another zone (not via moveCard) is put into its owner's graveyard, or wherever a replacement sends it. */
/** Mill N cards, after mill-count replacements (The Water Crystal: opponents mill that many plus four). */
export function millCount(g: Game, pid: number, k: number): number {
  if (k <= 0 || !g.started) return k;
  const ev = applyReplacements(g, { ev: 'mill', n: k, player: pid });
  return Math.max(0, ev.n);
}
/** Exile a card instead of putting it into a graveyard. Cards exiled with Valgavoth go to Valgavoth's controller's exile so they can be played from there. */
function valgavothExile(g: Game, c: Card, o: Player) {
  const v = c.exBy !== undefined ? findCard(g, c.exBy) : undefined;
  if (v && def(v).valgavothPlay && !c.token) g.players[ctl(v)].exile.push(c); else o.exile.push(c);
}
export function putInGy(g: Game, c: Card, from: string, stackCtl?: number): void {
  const dest = applyToGyRepl(g, c, from, false, stackCtl);
  const o = g.players[c.owner];
  if (dest === 'exile') { valgavothExile(g, c, o); log(g, `${nm(c)} is exiled instead of being put into the graveyard.`); }
  else if (dest === 'library') { o.library.push(c); shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library instead of being put into the graveyard.`); }
  else { o.graveyard.push(c); emit(g, 'enterGy', { player: c.owner, from }, c); }
}
/** Who controlled a card just before it would go to a graveyard (Valgavoth). On the battlefield the controller is the
 * player whose battlefield holds it (owner, which control changes rewrite); on the stack it is the spell's controller. */
function gyController(g: Game, c: Card, from: string | undefined, stackCtl?: number): number {
  if (from === 'battlefield') { const p = g.players.find(q => q.battlefield.includes(c)); return p ? p.id : c.owner; }
  if (from === 'stack') { if (stackCtl !== undefined) return stackCtl; const it = g.stack.find(x => x.card === c); if (it) return it.controller; if (g.res?.item.card === c) return g.res.item.controller; }
  return c.realOwner ?? c.owner;
}
function applyToGyRepl(g: Game, c: Card, from: string | undefined, asDie: boolean, stackCtl?: number): 'graveyard' | 'exile' | 'library' {
  const ev = applyReplacements(g, { ev: asDie ? 'die' : 'toGy', n: 1, card: c, player: c.realOwner ?? c.owner, from, ctlBefore: gyController(g, c, from, stackCtl) });
  if (ev.dest === 'exile' && ev.ctrKind === 'void') { (c.counters ??= {}).void = (c.counters.void ?? 0) + 1; }
  return ev.dest ?? 'graveyard';
}
function wouldDie(c: Card): boolean {
  return isType(c, 'Creature') || isType(c, 'Planeswalker') || isType(c, 'Battle');
}
/** An already-unzoned card is put into the graveyard, or wherever a replacement sends it. */
function putUnzonedInGy(g: Game, c: Card, from: string | undefined): void {
  const dest = applyToGyRepl(g, c, from, false);
  const o = g.players[c.owner];
  if (dest === 'exile') { valgavothExile(g, c, o); log(g, `${nm(c)} is exiled instead of being put into the graveyard.`); }
  else if (dest === 'library') { o.library.push(c); shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library.`); }
  else { o.graveyard.push(c); emit(g, 'enterGy', { player: c.owner, from: from ?? 'other' }, c); }
}
function toGraveyardOrCommand(g: Game, c: Card, stackCtl?: number) { frontFace(c); const dest = applyToGyRepl(g, c, 'stack', false, stackCtl); const o = g.players[c.owner]; // CR 903.9a: commanders go to the graveyard/exile here; the owner may move them to the command zone at the next SBA check.
  if (dest === 'exile') { valgavothExile(g, c, o); log(g, `${nm(c)} is exiled instead.`); }
  else if (dest === 'library') { o.library.push(c); shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library.`); }
  else o.graveyard.push(c); }
export function exileCard(g: Game, c: Card) { moveCard(g, c, 'exile', { quiet: true }); log(g, `${nm(c)} is exiled.`); }
function isModified(g: Game, c: Card) { return Object.values(c.counters ?? {}).some(v => v > 0) || g.players.some(q => q.battlefield.some(x => x.attachedTo === c.uid && (subtypes(def(x)).includes('Equipment') || (subtypes(def(x)).includes('Aura') && ctl(x) === ctl(c))))); }
function noteDeath(g: Game, c: Card) {
  g.died++; const p = g.players[ctl(c)]; p.diedN = (p.diedT === g.turn ? (p.diedN ?? 0) : 0) + 1; p.diedT = g.turn;
  if (isModified(g, c)) p.modDied = g.turn;
  g.gyPerm = (g.gyPermT === g.turn ? (g.gyPerm ?? 0) : 0) + 1; g.gyPermT = g.turn;
}
export function destroy(g: Game, c: Card, why: string = 'dies', o2: { noRegen?: boolean } = {}): boolean {
  const o = g.players[c.owner]; if (!o.battlefield.includes(c)) return false;
  if (why !== 'sacrifice') {
    if (hasKw(c, 'indestructible')) { log(g, `${nm(c)} is indestructible.`); return false; }
    if (c.regen && !o2.noRegen) { c.regen--; c.tapped = true; c.damage = 0; c.deathtouched = false; delete c.attacking; delete c.blocking; log(g, `${nm(c)} regenerates.`); return false; }
  }
  if (isType(c, 'Creature')) {
    const umbra = g.players.flatMap(q => q.battlefield).find(a => a.attachedTo === c.uid && hasKw(a, 'umbra armor'));
    if (umbra) { c.damage = 0; c.deathtouched = false; log(g, `${nm(umbra)} umbra armor: damage is removed from ${nm(c)} and ${nm(umbra)} is destroyed.`); destroy(g, umbra); return false; }
  }
  if (c.exileIfDiesT === g.turn) { log(g, `${nm(c)} is exiled instead of dying this turn.`); exileCard(g, c); return false; }
  if (ctr(c, 'finality') > 0) { log(g, `${nm(c)} has a finality counter: exiled instead.`); exileCard(g, c); return false; }
  if (isType(c, 'Creature') && !c.token) {
    const kal = opponents(g, ctl(c)).flatMap(q => q.battlefield.filter(s => def(s).kalitas))[0];
    if (kal) {
      const pid = ctl(kal);
      log(g, `${nm(kal)} exiles ${nm(c)} instead, and creates a Zombie token.`);
      exileCard(g, c);
      createToken(g, pid, { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'] });
      return false;
    }
  }
  {
    const rd = applyToGyRepl(g, c, 'battlefield', wouldDie(c));
    if (rd === 'exile') { exileCard(g, c); return false; }
    if (rd === 'library') {
      const own = g.players[c.owner];
      leave(g, c); frontFace(c); own.library.push(c); shuffle(g, own.library);
      log(g, `${nm(c)} is shuffled into ${own.name}'s library instead of dying.`);
      return false;
    }
  }
  const wasCreature = isType(c, 'Creature');
  if (wasCreature) noteDeath(g, c);
  if (wasCreature && !c.token && hasKw(c, 'persist') && ctr(c, '-1/-1') === 0) c.willPersist = true;
  if (c.unearthed) { moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true }); if (why === 'sacrifice') emit(g, 'sacrificed', { player: c.owner }, c); return true; }
  moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true });
  if (why !== 'sacrifice') log(g, `${nm(c)} ${wasCreature ? 'dies' : 'is put into the graveyard'}.`);
  emit(g, 'dies', { player: c.owner }, c);
  if (why === 'sacrifice') emit(g, 'sacrificed', { player: c.owner }, c);
  return true;
}
export function sacrifice(g: Game, c: Card) {
  const locked = (c.noSacT !== undefined && c.noSacT >= g.turn) || (g.step === 'end' && g.active === c.owner && !!c.token && isTypeOrSub(def(c), 'Warrior') && g.players[c.owner].battlefield.some(s => def(s).statics?.some(st => st.k === 'noSacWarriors')));
  if (locked || (def(c).statics ?? []).some(st => st.k === 'noSacSelf')) { log(g, `${nm(c)} can't be sacrificed.`); return; }
  if (!c.token) g.players[ctl(c)].sacNontokenT = g.turn;
  destroy(g, c, 'sacrifice');
}
export function discardCard(g: Game, c: Card) { const p = g.players[c.owner]; p.hand = p.hand.filter(x => x !== c); c.discarded = g.turn; p.discN = p.discT === g.turn ? (p.discN ?? 0) + 1 : 1; p.discT = g.turn; log(g, `${p.name} discards ${nm(c)}.`); emit(g, 'discard', { player: c.owner }, c);
  if (def(c).madness && g.started) {
    p.exile.push(c);
    g.pending.push({ controller: c.owner, sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: `Madness — you may cast ${nm(c)} for its madness cost.`, effects: [{ op: 'script', kind: 'madnessCast' }] }, event: { player: c.owner }, evCard: c });
    return;
  }
  putInGy(g, c, 'hand'); }
const lifeLocked = (g: Game, pid: number) => !!g.players[pid].teferi || g.players[pid].lifeLockT === g.turn;
/** Bloodletter of Aclazotz: opponent life loss during your turn is doubled. */
function bloodletterMul(g: Game, pid: number): number { let m = 1; if (pid === g.active) return m; for (const s of g.players[g.active]?.battlefield ?? []) if ((def(s).statics ?? []).some(st => st.k === 'bloodletter')) m *= 2; return m; }
export function gainLife(g: Game, pid: number, n: number) { if (n <= 0) return; if (lifeLocked(g, pid)) { log(g, `${g.players[pid].name}'s life total can't change.`); return; } if (hasPStatic(g, g.players.map(q => q.id), 'noLifeGainAll') || hasPStatic(g, oppIds(g, pid), 'noLifeGain')) { log(g, `${g.players[pid].name} can't gain life.`); return; } if (hasPStatic(g, [pid], 'lifePlus1')) n += liveSources(g).filter(s => ctl(s) === pid && (def(s).statics ?? []).some(st => st.k === 'lifePlus1')).length;
  { const ev = applyReplacements(g, { ev: 'gainLife', player: pid, n }); if (ev.cancelled || ev.n <= 0) return; if (ev.became === 'draw') { draw(g, pid, ev.n); return; } n = ev.n; }
  const p = g.players[pid]; p.life += n; p.gained += n; emit(g, 'gainLife', { player: pid, amount: n }); }
export function loseLife(g: Game, pid: number, n: number) { if (n <= 0) return; if (lifeLocked(g, pid)) { log(g, `${g.players[pid].name}'s life total can't change.`); return; } n *= bloodletterMul(g, pid); const p = g.players[pid]; p.life -= n; p.lostLife += n;
  { const A = g.players[g.active]; if (pid !== g.active && A.speed && A.speed < 4 && A.speedTurn !== g.turn) { A.speed++; A.speedTurn = g.turn; log(g, `${A.name}'s speed increases to ${A.speed}${A.speed === 4 ? ' (max speed)' : ''}.`); } } emit(g, 'loseLife', { player: pid, amount: n }); }
const toxicN = (c: Card): number => { const ks = [...(CARDS[c.face ?? c.id]?.keywords ?? []), ...(c.kw ?? []), ...(c.skw ?? []), ...(c.pkw ?? [])]; const m = ks.map(k => /^toxic (\d+)$/.exec(k)).find(Boolean); return m ? +m[1] : 0; };
/** A Serra's Emissary controlled by pid gives that player and their creatures protection from `src`'s card types. */
function protTypeHit(g: Game, pid: number, src: CardDef | undefined, creature: boolean): boolean {
  if (!src) return false;
  return g.players[pid].battlefield.some(s => !!s.protType && (src.types.includes(s.protType) || isTypeOrSub(src, s.protType)) && (creature || true));
}
/** Typal / quality protection from a source's types or subtypes (not colors / creatures / multicolored). */
function typalProtFrom(c: Card, src: CardDef | undefined): string | null {
  if (!src) return null;
  const ks = [...(def(c).keywords ?? []), ...(c.kw ?? []), ...(c.skw ?? []), ...(c.pkw ?? [])];
  for (const k of ks) {
    const m = /^protection from (.+)$/.exec(k); if (!m) continue;
    const w = m[1];
    if (['white', 'blue', 'black', 'red', 'green', 'creatures', 'multicolored', 'everything', 'chosen'].includes(w)) continue;
    const names = [w, w.replace(/s$/, '')].map(x => x.charAt(0).toUpperCase() + x.slice(1));
    if (names.some(n => isTypeOrSub(src, n) || src.types.some(ty => ty.toLowerCase() === w || (ty.toLowerCase() + 's') === w) || subtypes(src).some(ty => ty.toLowerCase() === w || (ty.toLowerCase() + 's') === w))) return k;
  }
  return null;
}
/** Counters a permanent enters with: put by its controller, subject to counter replacements. */
function putEnterCounters(g: Game, c: Card, kind: string, n: number, pid: number) {
  const ev = applyReplacements(g, { ev: 'counters', card: c, n, ctrKind: kind, player: pid, by: pid, entering: true });
  if (ev.cancelled || ev.n <= 0) return;
  (c.counters ??= {})[kind] = ((c.counters ?? {})[kind] ?? 0) + ev.n;
}
/** Put counters on a player (experience, poison): subject to counter replacements; emits counterPutPl. */
export function addPlayerCounters(g: Game, pid: number, kind: 'experience' | 'poison' | 'energy', n: number, by?: number) {
  if (n <= 0) return;
  const b = by ?? (g.res ? g.res.item.controller : pid);
  const ev = applyReplacements(g, { ev: 'counters', n, ctrKind: kind, player: pid, by: b, playerCtr: true });
  if (ev.cancelled || ev.n <= 0) return;
  const p = g.players[pid]; p[kind] = (p[kind] ?? 0) + ev.n;
  log(g, `${p.name} gets ${ev.n} ${kind} counter${ev.n === 1 ? '' : 's'} (${p[kind]}).`);
  emit(g, 'counterPutPl', { player: pid, kind, amount: ev.n, by: b });
}
export function addCounters(g: Game, c: Card, kind: string, n: number, by?: number) {
  if (!n) return;
  if (n > 0 && kind === '-1/-1' && isType(c, 'Creature') && hasPStatic(g, [ctl(c)], 'noMinus')) { log(g, `${nm(c)} can't have -1/-1 counters put on it.`); return; }
  if (n > 0) {
    const ev = applyReplacements(g, { ev: 'counters', card: c, n, ctrKind: kind, player: ctl(c), by: by ?? (g.res ? g.res.item.controller : ctl(c)) });
    // An 'enters with' counter is put by the permanent's controller (CR 122.6a).
    if (ev.cancelled || ev.n <= 0) return;
    n = ev.n;
  }
  const cs = (c.counters ??= {}); const old = cs[kind] ?? 0; cs[kind] = Math.max(0, old + n);
  if (n > 0) { c.gotCtrT = g.turn; const who = g.res ? g.res.item.controller : ctl(c); g.players[who].ctrPutT = g.turn; }
  if (n > 0 && findCard(g, c.uid)) emit(g, 'counterPut', { player: ctl(c), kind, amount: n, by: by ?? (g.res ? g.res.item.controller : ctl(c)) }, c);
  if (n > 0 && kind === 'lore' && def(c).saga && findCard(g, c.uid)) for (let k = old + 1; k <= old + n; k++) emit(g, 'chapter', { player: ctl(c), amount: k }, c);
  const winN = def(c).winAtCharge;
  if (winN && kind === 'charge' && (cs[kind] ?? 0) >= winN) {
    if (!c.winAtSeen) { c.winAtSeen = true; if (findCard(g, c.uid)) g.pending.push({ controller: ctl(c), sourceId: c.id, sourceUid: c.uid, trig: { on: 'x', label: 'You win the game', effects: [{ op: 'winGame' }] }, event: { player: ctl(c) } }); }
  } else if (winN && kind === 'charge' && (cs[kind] ?? 0) < winN) c.winAtSeen = false;
}
const COLOR_WORD: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
function sourceHasWither(g: Game, srcCard: Card | undefined): boolean {
  if (srcCard && hasKw(srcCard, 'wither')) return true;
  return liveSources(g).some(s => (def(s).statics ?? []).some(st => st.k === 'asThoughWither'));
}
/** Deal damage from a source to a creature/planeswalker or a player (handles protection, deathtouch, lifelink, planeswalker loyalty, commander damage). */
/** Last controller a source had when it dealt damage (Deflecting Palm: "that source's controller" uses last known information). */
const dmgSrc = new WeakMap<Card, { ctl: number; turn: number }>();
/** Controller of a damage source: the spell's controller on the stack, its controller on the battlefield, otherwise its owner
 * (or last controller, for a source that left the battlefield). */
function dmgSrcCtl(g: Game, c: Card): number {
  const it = g.stack.find(x => x.card === c); if (it) return it.controller;
  if (g.res?.item.card === c) return g.res.item.controller;
  const bf = g.players.find(q => q.battlefield.includes(c)); if (bf) return bf.id;
  return c.leftCtl ?? c.realOwner ?? c.owner;
}
/** Controller of a damage source card, falling back to what it was when it last dealt damage this turn. */
export function dmgSrcCtlOf(g: Game, c: Card): number | undefined {
  const onStack = g.stack.some(x => x.card === c) || g.res?.item.card === c;
  const onBf = g.players.some(q => q.battlefield.includes(c));
  if (onStack || onBf) return dmgSrcCtl(g, c);
  const m = dmgSrc.get(c); if (m && m.turn === g.turn) return m.ctl;
  return dmgSrcCtl(g, c);
}
/** Controller of a damage source known only by card id (a source that ceased to exist, e.g. a token). */
export function dmgSrcIdCtl(g: Game, srcId: string): number | undefined {
  for (const p of g.players) for (const z of ['battlefield', 'graveyard', 'exile', 'hand', 'command'] as const) for (const c of p[z]) if (c.id === srcId) { const k = dmgSrcCtlOf(g, c); if (k !== undefined) return k; }
  for (const it of g.stack) if (it.card?.id === srcId) return it.controller;
  const m = dmgId.get(g)?.get(srcId); return m && m.turn === g.turn ? m.ctl : undefined;
}
const dmgId = new WeakMap<Game, Map<string, { ctl: number; turn: number }>>();
export function dealDamage(g: Game, srcId: string, srcCard: Card | undefined, to: { card?: Card; player?: number }, n: number, combat = false) {
  { const sc = srcCard && srcCard.uid !== undefined ? srcCard : undefined; const k = sc ? dmgSrcCtl(g, sc) : g.res?.item.controller;
    if (sc) dmgSrc.set(sc, { ctl: k!, turn: g.turn });
    if (k !== undefined) { const m = dmgId.get(g) ?? new Map(); m.set(srcId, { ctl: k, turn: g.turn }); dmgId.set(g, m); } }
  if (combat && srcCard && srcCard.mazeT === g.turn) { log(g, `Combat damage that would be dealt by ${nm(srcCard)} is prevented (Maze of Ith).`); return 0; }
  if (combat && to.card && to.card.mazeT === g.turn) { log(g, `Combat damage that would be dealt to ${nm(to.card)} is prevented (Maze of Ith).`); return 0; }
  if (n <= 0) return 0; const sd = CARDS[srcId] ?? { name: srcId, colors: [] as Color[], types: [] as string[] }; const srcCtl = srcCard ? ctl(srcCard) : undefined;
  const noPrev = hasPStatic(g, g.players.map(q => q.id), 'noPrevent');
  if (g.redirect?.turn === g.turn) { const r = findCard(g, g.redirect.uid); const tc = to.card ? ctl(to.card) : to.player; if (r && tc === g.redirect.pid && to.card !== r) { log(g, `The damage is dealt to ${nm(r)} instead.`); to = { card: r }; } }
  {
    const n0 = n;
    const ev = applyReplacements(g, { ev: 'damage', n, combat, src: srcCard, srcId, to, card: to.card, player: to.player });
    if (ev.reflect && ev.reflect.length) { const dealt = ev.cancelled ? 0 : Math.max(0, ev.n); for (const rf of ev.reflect) if (rf.n > 0) dealDamage(g, rf.srcId, rf.src && locate(g, rf.src.uid) ? rf.src : undefined, { player: rf.toPlayer }, rf.n); void dealt; }
    if (ev.preventedTo && ev.n0 !== undefined && n0 - (ev.cancelled ? 0 : ev.n) > 0 && ev.preventedTo.card) { const pc = findCard(g, ev.preventedTo.card.uid); if (pc) addCounters(g, pc, '+1/+1', n0 - (ev.cancelled ? 0 : ev.n)); }
    if (ev.cancelled || ev.n <= 0) return 0;
    n = ev.n; if (ev.to) to = ev.to;
    if (noPrev && ev.n < n) { /* preventions already in 616 are prevention effects; noPrevent should have blocked them via instApplies. */ }
  }
  { // damage replacement / prevention statics (Thor, Panther Habit, Heart-Shaped Herb)
    const tgtCtl = to.card ? ctl(to.card) : to.player;
    for (const s0 of liveSources(g)) for (const st of def(s0).statics ?? []) {
      if (st.k === 'dmgPlus1' && srcCard && srcCard !== s0 && srcCtl === ctl(s0) && tgtCtl !== undefined && tgtCtl !== ctl(s0) && findCard(g, s0.uid)) n += 1;
    }
    for (const s0 of liveSources(g)) for (const st of def(s0).statics ?? []) {
      if (!noPrev && st.k === 'preventOppToYou' && to.player !== undefined && to.player === ctl(s0) && srcCtl !== undefined && srcCtl !== ctl(s0) && findCard(g, s0.uid)) { n = Math.max(0, n - (st.n ?? 1)); if (!n) { log(g, `${nm(s0)} prevents the damage.`); return 0; } }
      if (!noPrev && st.k === 'preventToAttachedCtr' && to.card && s0.attachedTo === to.card.uid && findCard(g, s0.uid)) { log(g, `${nm(s0)} prevents ${n} damage to ${nm(to.card)} and puts ${n} +1/+1 counter${n > 1 ? 's' : ''} on it.`); addCounters(g, to.card, '+1/+1', n); return 0; }
      if (st.k === 'dmgPlusCtr' && srcCard && srcCtl === ctl(s0) && tgtCtl !== undefined && tgtCtl !== ctl(s0) && findCard(g, s0.uid)) n += ctr(s0, st.ctrKind ?? 'fire');
    }
    if (!noPrev && to.card && to.card.attacking !== undefined && hasPStatic(g, [ctl(to.card)], 'preventAttackers')) { log(g, `Damage to attacking ${nm(to.card)} is prevented.`); return 0; }
    if (!noPrev && g.preventions) {
      for (const pr of g.preventions) {
        if (pr.turn !== g.turn) continue;
        const fromCr = !!srcCard && isType(srcCard, 'Creature');
        const toYou = to.player !== undefined && to.player === pr.pid;
        const toPerm = !!(to.card && pr.uid !== undefined && to.card.uid === pr.uid);
        const toAny = pr.any && (to.card !== undefined || to.player !== undefined);
        if (pr.kind === 'nextN') {
          const hit = toPerm || toYou || toAny || (pr.uid === undefined && pr.pid !== undefined && (to.player === pr.pid || (to.card && ctl(to.card) === pr.pid && !to.player)));
          if (!hit || !(pr.n)) continue;
          const use = Math.min(n, pr.n);
          n -= use; pr.n -= use;
          log(g, `The next ${use} damage is prevented.`);
          if (!n) return 0;
          continue;
        }
        if (pr.kind === 'redirectNext') {
          const hit = (pr.uid !== undefined && to.card?.uid === pr.uid) || (pr.uid === undefined && to.player !== undefined && to.player === pr.pid);
          if (!hit || !pr.n) continue;
          const dest = pr.toUid !== undefined ? findCard(g, pr.toUid) : undefined;
          const use = Math.min(n, pr.n);
          n -= use; pr.n -= use;
          if (dest && use) {
            log(g, `The next ${use} damage is dealt to ${nm(dest)} instead.`);
            dealDamage(g, srcId, srcCard, { card: dest }, use, combat);
          }
          if (!n) return 0;
          continue;
        }
        const hit = (pr.kind === 'combat' && combat) || pr.kind === 'all' || (pr.kind === 'fromCreatures' && fromCr)
          || (pr.kind === 'toYou' && toYou) || (pr.kind === 'combatYou' && combat && toYou)
          || (pr.kind === 'toPerm' && toPerm) || (pr.kind === 'toPermCombat' && combat && toPerm);
        if (hit) { log(g, `Damage is prevented.`); return 0; }
      }
    }
    if (!noPrev && to.player !== undefined && srcCard) {
      const list = g.players[to.player].preventColor ?? [];
      const ix = list.findIndex(x => x.turn === g.turn && def(srcCard).colors.includes(x.color as Color));
      if (ix >= 0) { list.splice(ix, 1); log(g, `Circle of Protection prevents the damage to ${g.players[to.player].name}.`); return 0; }
    }
    if (!noPrev && to.player !== undefined && (g.players[to.player].teferi || g.players[to.player].protAll || g.players[to.player].dmgShield)) { log(g, `Damage to ${g.players[to.player].name} is prevented.`); return 0; }
    if (!noPrev && combat && to.player !== undefined && g.players[to.player].inkPrev === g.turn) { g.players[to.player].inkN = (g.players[to.player].inkN ?? 0) + n; log(g, `Inkshield prevents ${n} combat damage to ${g.players[to.player].name}.`); for (let i = 0; i < n; i++) createToken(g, to.player, { name: 'Inkling', p: 2, t: 1, colors: ['W', 'B'], types: ['Creature'], sub: ['Inkling'], kws: ['flying'] }); return 0; }
  }
  if (to.card) {
    const c = to.card; if (!findCard(g, c.uid)) return 0;
    if (!noPrev && c.anim?.prevent) { log(g, `Damage to ${nm(c)} is prevented.`); return 0; }
    if (!noPrev && sd.colors.some(k => hasKw(c, `protection from ${COLOR_WORD[k]}`))) { log(g, `${nm(c)} has protection: damage prevented.`); return 0; }
    if (!noPrev && !sd.colors.length && hasKw(c, 'protection from colorless')) { log(g, `${nm(c)} has protection from colorless: damage prevented.`); return 0; }
    if (!noPrev && chosenProt(g, c) && sd.colors.includes(chosenProt(g, c)!)) { log(g, `${nm(c)} has protection from the chosen color: damage prevented.`); return 0; }
    if (!noPrev && hasKw(c, 'protection from creatures') && sd.types.includes('Creature')) { log(g, `${nm(c)} has protection from creatures: damage prevented.`); return 0; }
    if (!noPrev && hasKw(c, 'protection from multicolored') && sd.colors.length >= 2) { log(g, `${nm(c)} has protection from multicolored: damage prevented.`); return 0; }
    if (!noPrev && typalProtFrom(c, sd)) { log(g, `${nm(c)} has ${typalProtFrom(c, sd)}: damage prevented.`); return 0; }
    if (!noPrev && isType(c, 'Creature') && protTypeHit(g, ctl(c), sd, true)) { log(g, `${nm(c)} has protection from that card type: damage prevented.`); return 0; }
    if (isType(c, 'Planeswalker') && !isType(c, 'Creature')) addCounters(g, c, 'loyalty', -n);
    else if (isType(c, 'Creature') && (sourceHasWither(g, srcCard) || (srcCard && hasKw(srcCard, 'infect')))) { addCounters(g, c, '-1/-1', n, srcCtl); if (srcCard && hasKw(srcCard, 'deathtouch')) c.deathtouched = true; log(g, `${sd.name} deals ${n} damage to ${nm(c)} as -1/-1 counter${n > 1 ? 's' : ''} (${srcCard && hasKw(srcCard, 'infect') ? 'infect' : 'wither'}).`); }
    else { if (g.res && isType(c, 'Creature')) { const lethal = Math.max(0, toughness(g, c) - c.damage); g.res.excess = (g.res.excess ?? 0) + Math.max(0, n - lethal); } c.damage += n; if (srcCard && hasKw(srcCard, 'deathtouch')) c.deathtouched = true; }
    if (!combat && srcCard && def(srcCard).colors.includes('R')) { const q = g.players[ctl(srcCard)]; q.redNc = { turn: g.turn, n: (q.redNc?.turn === g.turn ? q.redNc.n : 0) + n }; }
  if (srcCard) (c.dmgBy ??= {})[srcCard.uid] = g.turn; { const first = c.dmgT !== g.turn; c.dmgT = g.turn; emit(g, 'dealtDamage', { player: ctl(c), amount: n, kind: first ? 'first' : undefined }, c); }
    if (!combat) log(g, `${sd.name} deals ${n} damage to ${nm(c)}.`);
  } else if (to.player !== undefined) {
    const v = g.players[to.player]; if (v.lost) return 0;
    if (!noPrev && protTypeHit(g, to.player, sd, false)) { log(g, `Damage to ${v.name} is prevented (protection from that card type).`); return 0; }
    if (srcCard && hasKw(srcCard, 'infect')) {
      addPlayerCounters(g, v.id, 'poison', n, srcCtl); v.dmgThisTurn = (v.dmgThisTurn ?? 0) + n;
      log(g, `${sd.name} deals ${n} damage to ${v.name} as ${n} poison counter${n > 1 ? 's' : ''} (${v.poison}).`);
    } else {
    if (lifeLocked(g, v.id)) log(g, `${v.name}'s life total can't change.`); else { const ln = n * bloodletterMul(g, v.id); v.life -= ln; v.lostLife += ln; } v.dmgThisTurn = (v.dmgThisTurn ?? 0) + n;
    if (combat && srcCard) { srcCard.hitVs = to.player; const tx = toxicN(srcCard); const pois = (srcCard.kw ?? []).map(k => /^poisonous (\d+)$/.exec(k)).find(Boolean) ?? (def(srcCard).keywords ?? []).map(k => /^poisonous (\d+)$/.exec(k)).find(Boolean); const pn = pois ? +pois[1] : 0; if (tx) { addPlayerCounters(g, v.id, 'poison', tx, srcCtl); log(g, `${nm(srcCard)} gives ${v.name} ${tx} poison counter${tx > 1 ? 's' : ''} (${v.poison}).`); } if (pn) { addPlayerCounters(g, v.id, 'poison', pn, srcCtl); log(g, `${nm(srcCard)} poisonous ${pn}: ${v.name} gets ${pn} poison (${v.poison}).`); } }
    if (combat && srcCard && isCommander(g, srcCard)) { const k = cmdKey(g, srcCard); v.cmdDamage[k] = (v.cmdDamage[k] || 0) + n; }
    if (combat && srcCard && srcCtl !== undefined && (isCommander(g, srcCard) || isTypeOrSub(def(srcCard), 'Assassin'))) g.players[srcCtl].freerunT = g.turn;
    }
    if (!combat) { log(g, `${sd.name} deals ${n} damage to ${v.name}.`); if (srcCard) emit(g, 'damagePlayer', { player: to.player, amount: n }, srcCard); }
    if (!combat && srcCard && def(srcCard).colors.includes('R')) { const q = g.players[ctl(srcCard)]; q.redNc = { turn: g.turn, n: (q.redNc?.turn === g.turn ? q.redNc.n : 0) + n }; }
    if (srcCard && srcCtl !== undefined && to.player !== srcCtl) { const mate = srcCard.pair !== undefined ? findCard(g, srcCard.pair) : undefined; const look = [srcCard, mate].find(x => x && def(x).statics?.some(st => st.k === 'soulDraw') && x.pair !== undefined); if (look && (look === srcCard || look.pair === srcCard.uid)) { draw(g, srcCtl, 1); log(g, `${nm(srcCard)} deals damage to an opponent: ${g.players[srcCtl].name} draws a card.`); } }
  }
  if (srcCard && srcCtl !== undefined && hasKw(srcCard, 'lifelink')) gainLife(g, srcCtl, n);
  if (srcCard && n > 0) emit(g, 'dealtDmgBy', { player: srcCtl, amount: n }, srcCard);
  return n;
}
const TOKEN_PRESETS: Record<string, Partial<CardDef>> = {
  Treasure: { types: ['Artifact'], sub: ['Treasure'], text: 'T, Sacrifice this artifact: Add one mana of any color.', mana: [{ add: ['ANY'], sac: true }] },
  Lander: { types: ['Artifact'], sub: ['Lander'], text: '{2}, {T}, Sacrifice this token: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.', abilities: [{ label: 'Search for a basic land', mana: { generic: 2 }, tap: true, sac: true, effects: [{ op: 'search', f: { types: ['Land'], basic: true }, dest: 'battlefield', tapped: true, n: 1 }] }] },
  Heartwood: { types: ['Artifact'], sub: ['Heartwood'], colors: ['R', 'G'], text: '{T}: Add {R} or {G}.', mana: [{ add: ['R|G'] }] },
  Gold: { types: ['Artifact'], sub: ['Gold'], text: 'Sacrifice this artifact: Add one mana of any color.', mana: [{ add: ['ANY'], sac: true }] },
  Food: { types: ['Artifact'], sub: ['Food'], text: '{2}, {T}, Sacrifice this artifact: You gain 3 life.', abilities: [{ label: 'Gain 3 life', mana: { generic: 2 }, tap: true, sac: true, effects: [{ op: 'gain', n: 3, pl: 'you' }] }] },
  Clue: { types: ['Artifact'], sub: ['Clue'], text: '{2}, Sacrifice this artifact: Draw a card.', abilities: [{ label: 'Draw a card', mana: { generic: 2 }, sac: true, effects: [{ op: 'draw', n: 1, pl: 'you' }] }] },
  Blood: { types: ['Artifact'], sub: ['Blood'], text: '{1}, {T}, Discard a card, Sacrifice this artifact: Draw a card.', abilities: [{ label: 'Rummage', mana: { generic: 1 }, tap: true, sac: true, discard: 1, effects: [{ op: 'draw', n: 1, pl: 'you' }] }] },
  Powerstone: { types: ['Artifact'], sub: ['Powerstone'], text: "{T}: Add {C}. This mana can't be spent to cast a nonartifact spell.", mana: [{ add: ['C'], only: 'artifact' }] },
  Vibranium: { types: ['Artifact'], sub: ['Vibranium'], keywords: ['indestructible'], text: "Indestructible\n{T}: Add {C}. This mana can't be spent to cast a nonartifact spell.", mana: [{ add: ['C'], only: 'artifact' }] },
  Map: { types: ['Artifact'], sub: ['Map'], text: '{1}, {T}, Sacrifice this artifact: Target creature you control explores.', abilities: [{ label: 'Explore', mana: { generic: 1 }, tap: true, sac: true, sorcery: true, tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }], effects: [{ op: 'explore', who: 't0' }] }] },
};
export function tokenDef(t: TokenSpec): CardDef {
  const id = (`tok-${t.preset ?? ''}${t.name}-${t.p ?? ''}-${t.t ?? ''}-${t.colors.join('')}-${(t.kws ?? []).join('.')}-${(t.sub ?? []).join('.')}-${t.types.join('.')}` + (t.ext ? '-' + t.ext.text.replace(/[^a-z0-9]+/gi, '').slice(0, 40) : '')).replace(/\s+/g, '_');
  if (!CARDS[id]) {
    const pre = t.preset ? TOKEN_PRESETS[t.preset] : {};
    const sub = t.sub ?? pre.sub ?? [];
    CARDS[id] = { id, name: t.name, types: t.types, sub, cost: { generic: t.mv ?? 0 }, colors: t.colors, power: t.p, toughness: t.t, keywords: t.kws?.length ? t.kws : undefined, legendary: t.legendary, text: pre.text ?? (t.kws ?? []).join(', '), typeLine: `Token ${t.legendary ? 'Legendary ' : ''}${t.types.join(' ')}${sub.length ? ' — ' + sub.join(' ') : ''}`, token: true, ...pre, identity: [] } as CardDef;
    CARDS[id].types = t.types; CARDS[id].sub = sub;
    if (t.ext) { const x = t.ext; const D = CARDS[id]; D.text = [(t.kws ?? []).join(', '), x.text].filter(Boolean).join('\n'); if (x.mana) D.mana = x.mana; if (x.abilities) D.abilities = x.abilities; if (x.triggers) D.triggers = x.triggers; if (x.statics) D.statics = x.statics; if (x.keywords?.length) D.keywords = [...(D.keywords ?? []), ...x.keywords]; }
  }
  return CARDS[id];
}
/** Popular Batch 4b: every token creation goes through one replacement point (CR 614). Tokens an instruction creates are
 * finished first, then token replacements (Mondrak, Chatterfang, Peregrin Took, …) add the extra tokens for that event. */
interface TokRec { pid: number; c: Card; spec: TokenSpec | string; after: Record<string, string> }
interface TokBatch { depth: number; recs: TokRec[]; instr: object | null; sched: boolean }
const tokB = new WeakMap<Game, TokBatch>();
const tokRaw = new WeakMap<Card, TokenSpec | string>();
let TOK_INSTR: object | null = null;
const tokState = (c: Card) => { const o: Record<string, string> = {}; for (const [k, v] of Object.entries(c)) if (k !== 'uid' && k !== 'id') o[k] = JSON.stringify(v) ?? 'undefined'; return o; };
export function createToken(g: Game, pid: number, spec: TokenSpec | string, o: { tapped?: boolean; attackingLike?: Card } = {}): Card {
  let b = tokB.get(g);
  if (!b) { b = { depth: 0, recs: [], instr: null, sched: false }; tokB.set(g, b); }
  const c = createTokenRaw(g, pid, spec, o);
  tokRaw.set(c, spec);
  if (b.depth > 0) return c;
  if (!b.recs.length && b.instr !== (g.res ?? TOK_INSTR)) b.instr = g.res ?? TOK_INSTR;
  b.recs.push({ pid, c, spec, after: tokState(c) });
  return c;
}
const TOK_CONTAINER = new Set(['may', 'if', 'repeat', 'forEach', 'unless', 'choose', 'seq']);
const tokStack = new WeakMap<Game, ResCtx[]>();
function tokEnter(g: Game, ctx: ResCtx, e: Effect) {
  const b = tokB.get(g); const st = tokStack.get(g) ?? []; tokStack.set(g, st);
  if (b && b.recs.length && st[st.length - 1] !== ctx) flushTokens(g);
  st.push(ctx);
  void e;
}
function tokLeave(g: Game, ctx: ResCtx) {
  const st = tokStack.get(g) ?? []; st.pop();
  const b = tokB.get(g); if (!b || !b.recs.length) return;
  if (st[st.length - 1] === ctx) return; // still inside the enclosing instruction
  if (g.decision && g.res === ctx) return; // paused mid-instruction
  flushTokens(g);
}
void TOK_CONTAINER;
/** Close any open token-creation event now (before state-based actions, triggers, or the next action). */
export function flushTokens(g: Game) {
  const b = tokB.get(g); if (!b || !b.recs.length || b.depth > 0) return;
  const recs = b.recs; b.recs = []; b.instr = null;
  const byPid = new Map<number, TokRec[]>();
  for (const r of recs) { if (!findCard(g, r.c.uid)) continue; (byPid.get(r.pid) ?? byPid.set(r.pid, []).get(r.pid)!).push(r); }
  for (const [pid, rs] of byPid) {
    const anyCreature = rs.some(r => isType(r.c, 'Creature'));
    const ev = planTokenEventFull(g, pid, rs.map(r => ({ spec: r.spec, creature: isType(r.c, 'Creature'), artifact: isType(r.c, 'Artifact') })));
    void anyCreature;
    b.depth++;
    try {
      for (const ex of ev.extra) {
        const src = ex.from !== undefined ? rs[ex.from] : undefined;
        const c = createTokenRaw(g, pid, src ? (tokRaw.get(src.c) ?? src.spec) : ex.spec!, src ? { tapped: src.c.tapped } : {});
        if (src) { // a doubled token is a copy of the original as the instruction left it
          const now = tokState(src.c);
          for (const [k, v] of Object.entries(now)) if (k !== 'uid' && k !== 'id' && src.after[k] !== v) (c as unknown as Record<string, unknown>)[k] = JSON.parse(v);
          if (src.c.attacking !== undefined && isType(c, 'Creature')) { c.attacking = src.c.attacking; c.atkT = src.c.atkT; c.blockedBy = []; }
        }
        log(g, `${g.players[pid].name} creates ${src ? 'a copy of ' : ''}${nm(c)} (token replacement).`);
      }
    } finally { b.depth--; }
  }
}
function createTokenRaw(g: Game, pid: number, spec: TokenSpec | string, o: { tapped?: boolean; attackingLike?: Card } = {}): Card {

  let id = typeof spec === 'string' ? spec : tokenDef(spec).id;
  if (CARDS[id]?.types.includes('Creature') && liveSources(g).some(s => ctl(s) === pid && def(s).statics?.some(st => st.k === 'angelTokens'))) id = tokenDef({ name: 'Angel', p: 4, t: 4, colors: ['W'], types: ['Creature'], sub: ['Angel'], kws: ['flying', 'vigilance'] }).id;
  const c: Card = { uid: g.nextUid++, id, owner: pid, tapped: false, sick: true, damage: 0, pp: 0, pt: 0, token: true };
  enter(g, c, pid, { tapped: o.tapped });
  if (o.attackingLike?.attacking !== undefined && isType(c, 'Creature')) { c.attacking = o.attackingLike.attacking; c.atkT = g.turn; c.blockedBy = []; c.tapped = true; c.preTapT = g.turn; }
  return c;
}

// ---------------- resolution ----------------
const WAIT = { wait: true };
export const costText = (c: Cost) => `${c.x ? '{X}'.repeat(c.x) : ''}${c.generic ? `{${c.generic}}` : ''}${(c.hyb ?? []).map(h => `{${h.replace('|', '/')}}`).join('')}${(['W', 'U', 'B', 'R', 'G', 'C'] as const).map(k => `{${k}}`.repeat(c[k] || 0)).join('')}${(c.phy ?? []).map(k => `{${k}/P}`).join('')}${c.E ? '{E}'.repeat(c.E) : ''}` || '{0}';
export function addCost(a: Cost, b: Cost): Cost {
  const r: Cost = { generic: (a.generic ?? 0) + (b.generic ?? 0) };
  for (const k of ['W', 'U', 'B', 'R', 'G', 'C', 'x', 'life', 'E'] as const) { const n = (a[k] ?? 0) + (b[k] ?? 0); if (n) r[k] = n; }
  if (a.hyb?.length || b.hyb?.length) r.hyb = [...(a.hyb ?? []), ...(b.hyb ?? [])];
  if (a.phy?.length || b.phy?.length) r.phy = [...(a.phy ?? []), ...(b.phy ?? [])];
  return r;
}
/** Combined front+back face for Fuse. */
export function fusedDef(d: CardDef): CardDef | null {
  const b = d.back; if (!d.fuse || !b) return null;
  const tslots = [...spellSlots(d), ...spellSlots(b)];
  return { ...d, cost: addCost(d.cost, b.cost), colors: [...new Set([...d.colors, ...b.colors])] as Color[], spell: { effects: [...(d.spell?.effects ?? []), ...(b.spell?.effects ?? [])], tslots: tslots.length ? tslots : undefined } };
}
function withFused<T>(c: Card, fn: () => T): T {
  const f = frontDef(c); const fd = f && fusedDef(f); if (!fd) return fn();
  const nid = `${f.id}#fuse`; CARDS[nid] ??= { ...fd, id: nid };
  const id0 = c.id; const face0 = c.face; c.id = nid; delete c.face;
  try { return fn(); } finally { c.id = id0; if (face0) c.face = face0; else delete c.face; }
}
function resolveTop(g: Game): boolean {
  const it = g.stack.pop()!;
  const slots = it.tslots ?? (it.targetSpec ? [slotOf(it.targetSpec)] : []);
  const ts = it.targets ?? (it.target ? [it.target] : []);
  if (ts.some(Boolean)) {
    const x: TCtx = { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, xVal: it.x };
    const ok = ts.map((t, i) => !!t && !!slots[i] && validSlot(g, it.controller, { ...slots[i], opt: false }, t, { ...x, taken: ts.map((u, j) => j === i ? undefined : u), takenSlots: slots }));
    if (!ok.some(Boolean)) { log(g, `${it.label} fizzles (target is gone).`); if (it.card) spellAway(g, it); return true; }
    it.targets = ts.map((t, i) => (ok[i] ? t : undefined)); it.target = it.targets.find(Boolean);
  }
  if (it.ifc && !condOk(g, it.controller, it.ifc, findCard(g, it.sourceUid) ?? it.evCard ?? locate(g, it.sourceUid)?.c, it.event, it.evCard)) { log(g, `${it.label}: condition no longer true, no effect.`); return true; }
  if (it.kind === 'spell' && it.card?.giftPromised && it.card.giftTo !== undefined && def(it.card).gift === 'card') { draw(g, it.card.giftTo, 1); } else if (it.kind === 'spell' && it.card?.giftPromised && it.card.giftTo !== undefined && def(it.card).gift === 'fish') { createToken(g, it.card.giftTo, { name: 'Fish', p: 1, t: 1, colors: ['U'], types: ['Creature'], sub: ['Fish'] }, { tapped: true }); log(g, `${g.players[it.card.giftTo].name} creates a tapped 1/1 blue Fish creature token (gift).`); }
  if (it.kind === 'spell' && it.card && def(it.card).readAhead && isPermanentCard(def(it.card)) && !it.aeDone) { it.aeDone = true; it.effects = [...(def(it.card).asEnters ?? []), { op: 'script', kind: 'enterPerm' }, { op: 'script', kind: 'readAheadLore' }]; }
  else if (it.kind === 'spell' && isPermanentCard(def(it.card!)) && def(it.card!).asEnters && !it.aeDone) { it.aeDone = true; it.effects = [...def(it.card!).asEnters!, { op: 'script', kind: 'enterPerm' }]; }
  else if (it.kind === 'spell' && isPermanentCard(def(it.card!))) {
    const c = it.card!; const d = def(c); c.wasCast = true;
    if (d.aura) { const host = it.target?.card; if (host === undefined) { log(g, `${d.name} has nothing to enchant.`); spellAway(g, it); return true; } enter(g, c, it.controller, { attachTo: host }); }
    else enter(g, c, it.controller, {});
    if (c.enterCtr && findCard(g, c.uid)) { const ec = c.enterCtr; delete c.enterCtr; if (ec.kind === 'loyalty') c.counters = { ...(c.counters ?? {}), loyalty: ctr(c, 'loyalty') + ec.n }; else addCounters(g, c, ec.kind, ec.n); }
    if (c.sneakAtk) { const sa = c.sneakAtk; delete c.sneakAtk; c.sneakPaid = true; if (isType(c, 'Creature') && g.step !== 'end' && g.step !== 'cleanup' && g.step !== 'main2' && (sa.atkPw === undefined || findCard(g, sa.atkPw)) && !g.players[sa.attacking]?.lost) { c.tapped = true; c.attacking = sa.attacking; if (sa.atkPw !== undefined) c.atkPw = sa.atkPw; c.blockedBy = []; log(g, `${nm(c)} enters tapped and attacking.`); } else c.tapped = true; }
    if (c.warpCast) { delete c.warpCast; (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: it.controller, sourceId: c.id, sourceUid: c.uid, label: `exile ${nm(c)} (warp)`, effects: [{ op: 'warpExile', who: `uid:${c.uid}` }] }); }
    checkState(g); return true;
  }
  log(g, `${it.label.replace(/\.$/, "")} resolves.`);
  g.res = { item: it, i: 0, ans: {}, chosen: [], created: [] };
  return continueRes(g);
}
function spellAway(g: Game, it: StackItem, resolved = false) { if (!it.card) return; if (it.card.prepFor !== undefined || it.card.isCopy) return; // a copy ceases to exist
  if (it.card.faceDown && it.card.morphCast) { delete it.card.faceDown; delete it.card.eff; delete it.card.morphCast; log(g, `${CARDS[it.card.id].name} is revealed.`); }
  if (resolved && it.rebound && !it.flashback) { const c = it.card; frontFace(c); g.players[c.owner].exile.push(c); c.reboundT = g.turn; (g.delayed ??= []).push({ at: 'upkeep', pid: it.controller, turnAfter: g.turn, controller: it.controller, sourceId: c.id, sourceUid: c.uid, label: `Rebound — you may cast ${nm(c)} from exile without paying its mana cost.`, effects: [{ op: 'rebound' }] }); log(g, `${nm(c)} is exiled (rebound).`); return; }
  if (resolved && !it.flashback && def(it.card).adventure) { const c = it.card; frontFace(c); g.players[c.owner].exile.push(c); c.onAdv = true; log(g, `${nm(c)} goes on an adventure (exiled; its creature may be cast later).`); return; }
  frontFace(it.card);
  if (resolved && (it.awayTo === 'shuffleIn' || it.awayTo === 'seventh')) { const c = it.card; const own = g.players[c.owner]; frontFace(c);
    if (it.awayTo === 'shuffleIn') { own.library.push(c); shuffle(g, own.library); log(g, `${nm(c)} is shuffled into its owner's library.`); }
    else { own.library.splice(Math.max(0, own.library.length - 6), 0, c); log(g, `${nm(c)} is put into ${own.name}'s library seventh from the top.`); }
    return; }
  if (resolved && it.awayTo === 'bottom') { g.players[it.card.owner].library.unshift(it.card); log(g, `${nm(it.card)} is put on the bottom of its owner's library.`); return; }
  if (it.awayTo === 'exile') { g.players[it.card.owner].exile.push(it.card); log(g, `${nm(it.card)} is exiled.`); return; }
  if (it.card.exileAfter) { delete it.card.exileAfter; g.players[it.card.owner].exile.push(it.card); log(g, `${nm(it.card)} is exiled instead.`); return; }
  if (it.buyback) { g.players[it.card.owner].hand.push(it.card); log(g, `${nm(it.card)} is returned to its owner's hand (buyback).`); }
  else if (it.flashback) { g.players[it.card.owner].exile.push(it.card); log(g, `${nm(it.card)} is exiled (flashback).`); } else toGraveyardOrCommand(g, it.card, it.controller); }
function continueRes(g: Game): boolean {
  const ctx = g.res!;
  try { while (ctx.i < ctx.item.effects.length) { exec(g, ctx, ctx.item.effects[ctx.i], String(ctx.i)); ctx.i++; layer(g); cmdHandLibScan(g); b4gScan(g); if (g.decision?.key.startsWith('cmdhl:')) throw WAIT; } }
  catch (e) { if (e === WAIT) return false; throw e; }
  g.res = null;
  if (ctx.item.kind === 'spell') spellAway(g, ctx.item, true);
  checkState(g);
  return true;
}
/** Answer the current decision (human). */
export function answerDecision(g: Game, a: unknown) {
  const d = g.decision; if (!d) return false; g.decision = null;
  if (d.key.startsWith('cmdhl:')) {
    const uid = +d.key.slice(6); const pend = (g.cmdHLPend ??= []); const x = pend[0]?.uid === uid ? pend.shift() : undefined;
    const c = locate(g, uid)?.c;
    if (x && c) { if (a) cmdHLToCommand(g, c, x.zone); else log(g, `${g.players[c.owner].name} leaves ${nm(c)} in their ${x.zone}.`); }
    cmdHandLibResolve(g);
    if ((g.decision as Game['decision'])?.key.startsWith('cmdhl:')) return true;
    const ctx = g.res;
    if (ctx) { const mana = ctx.mana; if (continueRes(g) && !mana && g.winner === null) givePriority(g); else if (mana && !g.res) checkState(g); return true; }
    checkState(g);
    if (!g.decision && !g.res && !g.choice && g.priority !== null) flushTriggers(g);
    return true;
  }
  if (d.key.startsWith('cmdzone:')) {
    const uid = +d.key.slice(8); const zone = cmdZoneOf(g, uid); const c = locate(g, uid)?.c;
    if (c && zone) cmdAnswer(g, c, zone, !!a); else (g.cmdSeen ??= {})[uid] = null;
    checkState(g);
    if (!g.decision && !g.res && !g.choice && g.priority !== null) flushTriggers(g);
    return true;
  }
  if (d.key.startsWith('atkTax:')) {
    const P = atkTaxPend.get(g); if (!P) return false;
    const q = P.queue.shift()!; P.pay[q.uid] = !!a;
    log(g, `${g.players[P.pid].name} ${a ? 'chooses to pay' : 'declines to pay'} {${q.n}} for ${findCard(g, q.uid) ? nm(findCard(g, q.uid)!) : 'a creature'} to attack.`);
    if (P.queue.length) { askAtkTax(g); return true; }
    declareAttackers0(g, P.pid, P.list);
    atkTaxPend.delete(g);
    checkState(g); if (!g.res && !g.decision && !g.choice && g.priority !== null) flushTriggers(g);
    return true;
  }
  if (d.key.startsWith('chekov:') && !g.res) {
    (g.chekovAns ??= {})[d.key] = a;
    draw(g, d.pid, g.drawOpen?.n ?? 1);
    if (g.decision) return true;
    if (g.chekovAfter === 'drawStep') {
      delete g.chekovAfter;
      emit(g, 'drawStep', { player: d.pid });
      checkState(g);
      if (g.winner === null) givePriority(g);
    }
    return true;
  }
  if (d.kind === 'cast') delete g.castNow;
  if (d.kind === 'order') {
    const order = (a as number[]).map(i => d.items[i]).filter(Boolean); const rest = d.items.filter(x => !order.includes(x));
    const mine = [...order, ...rest].reverse(); // first listed resolves first = goes on the stack last
    const N = g.players.length; const others = g.pending.filter(x => !d.items.includes(x));
    g.pending = [...others, ...mine].sort((x, y) => ((x.controller - g.active + N) % N) - ((y.controller - g.active + N) % N));
    g.ordered = true; flushTriggers(g); return true;
  }
  if (d.key.startsWith('ltype:')) { const c = findCard(g, +d.key.slice(6)); if (c) { c.chosenType = String(a); log(g, `${g.players[d.pid].name} chooses ${c.chosenType} for ${nm(c)}.`); layer(g);
      if ((c as Card & { shockAfter?: boolean }).shockAfter) { delete (c as Card & { shockAfter?: boolean }).shockAfter; checkState(g); g.decision = { key: `shock:${c.uid}`, pid: d.pid, kind: 'may', text: `Pay ${def(c).shock ?? 2} life so ${def(c).name} enters untapped?`, src: c.id } as Decision; return true; } }
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('ctype:')) { const c = findCard(g, +d.key.slice(6)); if (c) { setChosen(g, c, String(a)); log(g, `${g.players[d.pid].name} chooses ${c.chosenType} for ${nm(c)}.`); if ((def(c).statics ?? []).some(st => st.k === 'bannerKinship')) bannerCounters(g, c); layer(g); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('ccol:')) { const c = findCard(g, +d.key.slice(5)); if (c) { c.chosenColor = String(a) as Color; log(g, `${g.players[d.pid].name} chooses ${c.chosenColor} for ${nm(c)}.`); layer(g); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('shock:')) { const c = findCard(g, +d.key.slice(6)); if (c && a) { loseLife(g, d.pid, def(c).shock ?? 2); c.tapped = false; log(g, `${g.players[d.pid].name} pays ${def(c).shock} life; ${nm(c)} is untapped.`); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('unleash:')) { const c = findCard(g, +d.key.slice(8)); if (c && a) { addCounters(g, c, '+1/+1', 1); log(g, `${nm(c)} unleash: +1/+1 counter.`); } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('riot:')) { const c = findCard(g, +d.key.slice(5)); if (c) { if (a) { c.kw = [...(c.kw ?? []), 'haste']; log(g, `${nm(c)} riot: haste.`); } else { addCounters(g, c, '+1/+1', 1); log(g, `${nm(c)} riot: +1/+1 counter.`); } } checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true; }
  if (d.key.startsWith('tribute:')) {
    const c = findCard(g, +d.key.slice(8));
    if (c) {
      delete c.tributePending;
      const n = def(c).tribute ?? 0;
      if (a && n) { addCounters(g, c, '+1/+1', n, d.pid); c.tributePaid = true; log(g, `${g.players[d.pid].name} pays tribute: ${nm(c)} gets ${n} +1/+1 counters.`); }
      else log(g, `${g.players[d.pid].name} doesn't pay tribute on ${nm(c)}.`);
      emit(g, 'etb', { player: ctl(c) }, c);
    }
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key.startsWith('leyline:')) {
    const loc = locate(g, +d.key.slice(8)); const c = loc?.c;
    if (c && a && loc?.zone === 'hand') { moveCard(g, c, 'battlefield', { ctl: d.pid }); log(g, `${g.players[d.pid].name} begins the game with ${nm(c)} on the battlefield.`); if (def(c).leylineLuck) { if (applyLeylineLuck(g, c, d.pid)) return true; } }
    nextLeyline(g); return true;
  }
  if (d.key.startsWith('luckexile:')) {
    const loc = locate(g, +d.key.slice(10)); const c = loc?.c; const p = g.players[d.pid];
    const u = Array.isArray(a) ? (a as number[])[0] : undefined; const x = u !== undefined ? p.hand.find(q => q.uid === u) : undefined;
    if (x) { p.hand = p.hand.filter(q => q !== x); p.exile.push(x); log(g, `${p.name} exiles ${nm(x)} (Gemstone Caverns).`); }
    nextLeyline(g); return true;
  }
  if (d.key.startsWith('frostnc:')) {
    const held = g.holdEnter; delete g.holdEnter;
    if (!held) return true;
    held.c.siegeMode = a === 'Temur' ? 'temur' : 'jeskai'; log(g, `${g.players[held.pid].name} chooses ${held.c.siegeMode === 'temur' ? 'Temur' : 'Jeskai'} (Frostcliff Siege).`);
    enter(g, held.c, held.pid);
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key.startsWith('mocknc:')) {
    const held = g.holdEnter; delete g.holdEnter;
    if (!held) return true;
    const u = Array.isArray(a) ? (a as number[])[0] : undefined; const t = u !== undefined ? findCard(g, u) : undefined;
    if (t && isType(t, 'Creature') && cmc(def(t)) <= 0) becomeCopy(g, held.c, t, { addSub: ['Bird'], kw: ['flying'] });
    held.c.mockDone = true; enter(g, held.c, held.pid);
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key.startsWith('diamond:')) {
    const held = g.holdEnter; delete g.holdEnter;
    if (!held) return true;
    const p = g.players[held.pid]; const lands = p.hand.filter(x => x !== held.c && isType(x, 'Land'));
    if (a && lands.length) { const land = lands.sort((x, y) => cmc(def(x)) - cmc(def(y)))[0]; discardCard(g, land); log(g, `${p.name} discards ${nm(land)} so ${nm(held.c)} can enter.`); held.c.enterPaid = true; enter(g, held.c, held.pid); }
    else { log(g, `${nm(held.c)} is put into ${p.name}'s graveyard (no land discarded).`); toGraveyardOrCommand(g, held.c); }
    checkState(g); if (!g.res && g.priority !== null) flushTriggers(g); return true;
  }
  if (d.key === 'cleanupDiscard' && d.kind === 'pick') {
    const p = g.players[d.pid];
    const uids = Array.isArray(a) ? [...new Set(a as number[])] : [];
    const chosen = uids.map(u => p.hand.find(c => c.uid === u)).filter((c): c is Card => !!c);
    if (chosen.length !== d.min) { g.decision = d; return false; }
    for (const c of chosen) discardCard(g, c);
    leaveCleanup(g);
    return true;
  }
  const ctx = g.res; if (!ctx) return false;
  ctx.ans[d.key] = a;
  const mana = ctx.mana;
  if (continueRes(g) && !mana && g.winner === null) givePriority(g);
  else if (mana && !g.res) checkState(g);
  return true;
}
type DOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
function ask<T>(g: Game, ctx: ResCtx, key: string, d: DOmit<Decision, 'key'>): T {
  if (key in ctx.ans) return ctx.ans[key] as T;
  const dd = { ...d, key, src: ctx.item.sourceId } as Decision;
  if (!g.players[d.pid].human) { const a = AI.decide(g, dd); ctx.ans[key] = a; return a as T; }
  g.decision = dd; throw WAIT;
}
const sameTarget = (a?: Target, b?: Target) => !!a && !!b && a.card === b.card && a.player === b.player && a.stack === b.stack;
/** Pick among legal targets for one slot, covering card, player, and any-target (card or player). */
function pickTargetAmong(g: Game, ctx: ResCtx, key: string, pid: number, legal: Target[], cur: Target, text: string): Target {
  const cards = legal.filter(x => x.card !== undefined);
  const players = legal.filter(x => x.player !== undefined);
  const stacks = legal.filter(x => x.stack !== undefined);
  const kinds: string[] = [];
  if (cards.length) kinds.push('A permanent or card');
  if (players.length) kinds.push('A player');
  if (stacks.length) kinds.push('A spell or ability');
  const kind = kinds.length <= 1 ? kinds[0] : ask<string>(g, ctx, `${key}:kind`, { pid, kind: 'color', options: kinds, text: `${text} Choose a kind of target.` });
  if (kind === 'A player') {
    const ids = [...new Set(players.map(x => x.player!))];
    const p = ids.length === 1 ? ids[0] : ask<number>(g, ctx, `${key}:p`, { pid, kind: 'player', players: ids, text });
    return { player: p };
  }
  if (kind === 'A spell or ability') {
    if (stacks.length <= 1) return stacks[0] ?? cur;
    const labels = stacks.map(s => { const it = g.stack.find(x => x.id === s.stack); const base = it ? it.label : `spell #${s.stack}`; return `${base} (#${s.stack})`; });
    const pick = ask<string>(g, ctx, `${key}:s`, { pid, kind: 'color', options: labels, text });
    return stacks[Math.max(0, labels.indexOf(pick))] ?? stacks[0];
  }
  const cands = cards.map(x => locate(g, x.card!)?.c).filter((c): c is Card => !!c);
  if (cands.length <= 1) return cands[0] ? { card: cands[0].uid } : cur;
  cands.sort((a, b) => (a.uid === cur.card ? 1 : 0) - (b.uid === cur.card ? 1 : 0));
  const a = ask<number[]>(g, ctx, `${key}:c`, { pid, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'any', text });
  return { card: a[0] };
}
/** You may choose new targets for a copy (Replicate, Storm, Casualty, Conspire, Twincast). May keep the original. */
export function chooseTargetsForCopy(g: Game, ctx: ResCtx, key: string, pid: number, orig: StackItem): (Target | undefined)[] {
  const slots = orig.tslots ?? (orig.targetSpec ? [slotOf(orig.targetSpec)] : []);
  const ts0 = orig.targets ?? (orig.target ? [orig.target] : []);
  if (!ts0.some(Boolean)) return ts0;
  const tctx = { selfStackId: orig.id, srcId: orig.sourceId, srcUid: orig.sourceUid };
  const legalPer = ts0.map((_, j) => slots[j] ? slotTargets(g, pid, slots[j], tctx) : [] as Target[]);
  const hasAlt = ts0.some((t, j) => legalPer[j].some(x => !sameTarget(x, t)));
  if (!hasAlt) return ts0;
  if (!g.players[pid].human) {
    // Prefer a different legal card target when one exists (existing Replicate AI). Leave player/stack targets alone so Storm / pings keep their aimed player.
    return ts0.map((t, j) => {
      if (!t || t.card === undefined) return t;
      return legalPer[j].find(x => x.card !== undefined && !sameTarget(x, t)) ?? t;
    });
  }
  const name = orig.card ? nm(orig.card) : orig.label;
  if (!ask<boolean>(g, ctx, `${key}:may`, { pid, kind: 'may', text: `Choose new targets for the copy of ${name}?` })) return ts0;
  return ts0.map((t, j) => {
    const legal = legalPer[j];
    if (!t || !slots[j] || !legal.some(x => !sameTarget(x, t))) return t;
    return pickTargetAmong(g, ctx, `${key}:t${j}`, pid, legal, t, `Choose a target for the copy of ${name}.`);
  });
}
const stackSpell = (g: Game, ctx: ResCtx) => g.stack.find(s => s.kind === 'spell' && s.card && (s.card.uid === ctx.item.evCard?.uid || s.card.uid === ctx.item.sourceUid || s.sourceUid === ctx.item.sourceUid));
function pushSpellCopies(g: Game, orig: StackItem, pid: number, copies: (Target | undefined)[][], logLine: string) {
  if (!orig.card) return;
  for (const nts of copies) {
    const card: Card = { ...orig.card!, uid: g.nextUid++, isCopy: true, token: isPermanentCard(def(orig.card!)) ? true : orig.card!.token };
    g.stack.push({ ...orig, id: g.nextUid++, controller: pid, card, targets: nts, target: nts.find(Boolean), label: `copy of ${orig.label}` });
  }
  log(g, logLine);
}
/** Mirrormind Crown: the first time you would create tokens this turn, you may create that many copies of the equipped creature instead. Returns a card id (the copy) or the original token spec. */
function crownInstead(g: Game, ctx: ResCtx, key: string, pid: number, tok: TokenSpec): string | TokenSpec {
  const crown = g.players[pid]?.battlefield.find(c => def(c).crown && c.attachedTo !== undefined && c.crownT !== g.turn);
  const host = crown?.attachedTo !== undefined ? findCard(g, crown.attachedTo) : undefined;
  if (!crown || !host || !isType(host, 'Creature')) return tok;
  const yes = ask<boolean>(g, ctx, key, { pid, kind: 'may', text: `${nm(crown)}: create copies of ${nm(host)} instead?` });
  crown.crownT = g.turn;
  if (!yes) return tok;
  return (CARDS[host.origId ?? host.id] ?? def(host)).id;
}
const srcOf = (g: Game, ctx: ResCtx) => locate(g, ctx.item.sourceUid)?.c;
/** Resolve "mana value X or less" filters against the resolving ability's X. */
const fX = (g: Game, ctx: ResCtx, f: Filter | undefined): Filter | undefined => { if (!f || (!f.mvLEX && !f.mvEqX)) return f; const x = amt(g, ctx, 'X'); return { ...f, mvLEX: undefined, mvEqX: undefined, mvLE: x, ...(f.mvEqX ? { mvGE: x } : {}) }; };
export function refCards(g: Game, ctx: ResCtx, r: Ref | undefined): Card[] {
  if (!r) return [];
  if (typeof r === 'object' && (r.all.mvLEX || r.all.mvEqX)) r = { ...r, all: fX(g, ctx, r.all)! };
  if (typeof r === 'object') {
    const pid = ctx.item.controller;
    if (r.zone === 'graveyard') return g.players.flatMap(p => p.graveyard).filter(c => matches(g, c, r.all, pid));
    return g.players.flatMap(p => p.battlefield).filter(c => {
      if (r.all.ctrlT !== undefined) { const t = ctx.item.targets?.[r.all.ctrlT]; if (t?.player === undefined || ctl(c) !== t.player) return false; }
      return matches(g, c, r.all, pid, ctx.item.sourceUid);
    });
  }
  if (r === 'yours') return g.players[ctx.item.controller].battlefield;
  if (r === 'you') return [];
  if (r === 'self') { const s = srcOf(g, ctx); return s ? [s] : []; }
  if (r.startsWith('uid:')) { const l = locate(g, +r.slice(4)); return l ? [l.c] : []; }
  if (r === 'ev') return ctx.item.evCard ? [locate(g, ctx.item.evCard.uid)?.c ?? ctx.item.evCard] : [];
  if (r === 'evAll') { const es = (ctx.item as { evCards?: Card[] }).evCards ?? (ctx.item.evCard ? [ctx.item.evCard] : []); return es.map(c => locate(g, c.uid)?.c ?? c); }
  if (r === 'created') return ctx.created;
  if (r === 'chosen') return ctx.chosen;
  if (r === 'attached') { const s = findCard(g, ctx.item.sourceUid); const h = s?.attachedTo !== undefined ? findCard(g, s.attachedTo) : undefined; return h ? [h] : []; }
  if (r === 'targets') return (ctx.item.targets ?? []).flatMap(t => (t?.card !== undefined ? [locate(g, t.card)?.c].filter((x): x is Card => !!x) : []));
  const rm = /^tr:(\d+)-(\d+)$/.exec(r); if (rm) { const out: Card[] = []; for (let i = +rm[1]; i <= +rm[2]; i++) { const t = ctx.item.targets?.[i]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (l) out.push(l.c); } return out; }
  const m = /^t(\d+)$/.exec(r); if (m) { const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : []))[+m[1]]; if (t?.card !== undefined) { const l = locate(g, t.card); return l ? [l.c] : []; } }
  return [];
}
export function refPlayers(g: Game, ctx: ResCtx, r: PRef | undefined): number[] {
  const me = ctx.item.controller;
  if (!r || r === 'you') return [me];
  if (r === 'opps') return opponents(g, me).map(p => p.id);
  if (r === 'all') return alive(g).map(p => p.id);
  if (r === 'evp') return ctx.item.event?.player !== undefined ? [ctx.item.event.player] : [];
  if (r === 'active') return [g.active];
  if (r === 'def') { const s = findCard(g, ctx.item.sourceUid); return s?.attacking !== undefined ? [s.attacking] : []; }
  const m = /^(ctl:|owner:)?(t\d+|ev|self)$/.exec(r);
  if (m) {
    if (!m[1] && m[2].startsWith('t')) { const t = (ctx.item.targets ?? [])[+m[2].slice(1)]; if (t?.player !== undefined) return [t.player]; }
    const cs = refCards(g, ctx, m[2]); return cs.length ? [ctl(cs[0])] : [];
  }
  return [];
}
export function amt(g: Game, ctx: ResCtx, a: Amt | undefined): number {
  if (a === undefined) return 0; if (typeof a === 'number') return a;
  const me = ctx.item.controller;
  if (typeof a === 'object' && 'maxOppArts' in a) return Math.max(0, ...opponents(g, me).map(o => o.battlefield.filter(x => isType(x, 'Artifact')).length));
  if (typeof a === 'string') {
    if (a === 'X') return ctx.item.x ?? findCard(g, ctx.item.sourceUid)?.x ?? 0;
    if (a === 'ev') return ctx.item.event?.amount ?? 0;
    if (a === 'excess') return ctx.excess ?? 0;
    if (a === 'speed') return g.players[me].speed ?? 0;
    if (a === 'spent') return ctx.item.event?.spent ?? 0;
    if (a === 'chosen') return ctx.chosen.length;
    if (a === 'created') return ctx.created.length;
    if (a === 'destroyed' || a === 'destroyedNonArt') return (ctx.ans[a] as number) ?? 0;
    if (a === 'kicked') return ctx.item.x ?? (ctx.item.kicked ? 1 : 0);
    return 0;
  }
  if ('pips' in a) { const c = ctx.item.evCard; return c ? colorPips(def(c), a.pips) : 0; }
  if ('maxPow' in a) return Math.max(0, ...g.players[me].battlefield.filter(c => isType(c, 'Creature') && matches(g, c, a.maxPow, me, ctx.item.sourceUid)).map(c => power(g, c)));
  if ('count' in a) {
    const pls = a.pl ? refPlayers(g, ctx, a.pl) : g.players.map(p => p.id);
    return pls.reduce((s, pid) => s + g.players[pid][a.zone ?? 'battlefield'].filter(c => matches(g, c, a.count, me, ctx.item.sourceUid)).length, 0);
  }
  if ('pow' in a || 'tough' in a) { const r = 'pow' in a ? a.pow : (a as { tough: Ref }).tough; const c = refCards(g, ctx, r)[0]; const lki = r === 'self' && !c ? ctx.item.srcLki : undefined; if (!c && !lki) return 0; const onBf = c && findCard(g, c.uid); const v = onBf ? ('pow' in a ? power(g, c!) : toughness(g, c!)) : (c?.lki ?? lki ?? { p: def(c!).power ?? 0, t: def(c!).toughness ?? 0 })['pow' in a ? 'p' : 't']; return Math.max(0, v); }
  if ('mv' in a) { const c = refCards(g, ctx, a.mv)[0]; return c ? cmc(def(c)) : 0; }
  if ('cards' in a) return refPlayers(g, ctx, a.pl).reduce((s, pid) => s + g.players[pid][a.cards].filter(c => matches(g, c, a.f, me)).length, 0);
  if ('life' in a) return refPlayers(g, ctx, a.life).reduce((s, pid) => s + g.players[pid].life, 0);
  if ('mul' in a) return a.mul * amt(g, ctx, a.of);
  if ('plus' in a && typeof (a as { plus?: unknown }).plus === 'number') return (a as { plus: number; of: Amt }).plus + amt(g, ctx, (a as { of: Amt }).of);
  if ('sum' in a && Array.isArray((a as { sum?: unknown }).sum)) return (a as { sum: Amt[] }).sum.reduce((s: number, x: Amt) => s + amt(g, ctx, x), 0);
  if ('half' in a) return Math.ceil(amt(g, ctx, a.half) / 2);
  if ('ctr' in a) { const c = refCards(g, ctx, a.who)[0]; return c ? ctr(c, a.ctr) : 0; }
  if ('devotion' in a) { const src = findCard(g, ctx.item.sourceUid); const cols = (a.devotion.length ? a.devotion : (src?.chosenColor ? [src.chosenColor] : [])) as Color[]; return devotionTo(g, me, cols); }
  if ('opps' in a) return opponents(g, me).length;
  if ('mvMaxNC' in a) { const P0 = g.players[me]; return Math.max(0, ...P0.battlefield.filter(x => !isType(x, 'Creature')).map(x => cmc(def(x))), ...P0.graveyard.filter(x => !isType(x, 'Creature')).map(x => cmc(def(x)))); }
  if ('lostWay' in a) return (ctx.ans['lostWay'] as number) ?? 0;
  if ('lifeLost' in a) return opponents(g, me).reduce((s, o) => s + o.lostLife, 0);
  if ('lifeGained' in a) return g.players[me].gained;
  if ('pool' in a) return g.players[me].pool.length;
  if ('mvSum' in a) return g.players[me].battlefield.filter(c => matches(g, c, a.mvSum, me)).reduce((s, c) => s + cmc(def(c)), 0);
  if ('colorsOf' in a) { const c = refCards(g, ctx, a.colorsOf)[0]; return c ? def(c).colors.length : 0; }
  if ('ffColors' in a) { const P = g.players[me]; const s = new Set<string>(P.battlefield.flatMap(c => def(c).colors)); if (P.spellCols?.turn === g.turn) for (const k of P.spellCols.cols) s.add(k); return s.size; }
  if ('permColors' in a) { return new Set(g.players[me].battlefield.flatMap(c => def(c).colors)).size; }
  if ('etbN' in a) return g.players[me].etbT === g.turn ? g.players[me].etbN ?? 0 : 0;
  if ('oppCowards' in a) return opponents(g, me).reduce((s, o) => s + creatures(o).filter(c => isTypeOrSub(def(c), 'Coward')).length, 0);
  if ('typeShare' in a) return sharedTypeCount(g, me);
  if ('atkOpps' in a) return (g.players[me].atkOpps ?? []).length;
  if ('uniqLands' in a) return new Set(g.players[me].battlefield.filter(c => isType(c, 'Land')).map(c => def(c).name)).size;
  if ('spells' in a) return g.players[me].spells?.turn === g.turn ? g.players[me].spells.n : 0;
  if ('mvMaxCmd' in a) return Math.max(0, ...g.players[me].command.map(c => cmc(def(c))), ...g.players[me].battlefield.filter(c => isCommander(g, c)).map(c => cmc(def(c))));
  if ('spentCols' in a) return (ctx.item.spentCols ?? ctx.item.x ?? 0) as number;
  if ('diedYou' in a) return g.players[me].diedT === g.turn ? g.players[me].diedN ?? 0 : 0;
  if ('powSum' in a) return g.players[me].battlefield.filter(c => matches(g, c, a.powSum, me)).reduce((s, c) => s + power(g, c), 0);
  if ('aurasOnIt' in a) { const src = findCard(g, ctx.item.sourceUid); if (!src) return 0; const host = src.attachedTo !== undefined ? findCard(g, src.attachedTo) : src; if (!host) return 0; const mantle = src !== host && def(src).name === 'Mantle of the Ancients'; return g.players.flatMap(q => q.battlefield).filter(x => x.attachedTo === host.uid && (subtypes(def(x)).includes('Aura') || (mantle && subtypes(def(x)).includes('Equipment')))).length; }
  if ('aurasOnYours' in a) return g.players[me].battlefield.filter(x => subtypes(def(x)).includes('Aura') && x.attachedTo !== undefined && (() => { const h = findCard(g, x.attachedTo!); return !!h && isType(h, 'Creature') && ctl(h) === me; })()).length;
  if ('cmdCasts' in a) return g.players[me].commanderCasts ?? Object.values(g.players[me].casts ?? {}).reduce((s, n) => s + n, 0);
  if ('domain' in a) return domainCount(g, me);
  if ('gyTypes' in a) return gyCardTypes(g, me);
  if ('gyTypesAll' in a) return gyCardTypesAll(g);
  if ('energy' in a) return g.players[me].energy ?? 0;
  if ('maxMv' in a) return Math.max(0, ...g.players.flatMap(p => p.battlefield).filter(c => matches(g, c, a.maxMv, me, -1)).map(c => cmc(def(c))));
  if ('maxOppHand' in a) return Math.max(0, ...opponents(g, me).map(o => o.hand.length));
  if ('party' in a) return partyCount(g, me);
  if ('died' in a) return g.died ?? 0;
  return 0;
}
const BASIC_LAND_TYPES = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
function domainCount(g: Game, pid: number): number {
  const have = new Set<string>();
  for (const c of g.players[pid].battlefield) if (isType(c, 'Land')) for (const ty of BASIC_LAND_TYPES) if (isTypeOrSub(def(c), ty)) have.add(ty);
  return have.size;
}
function gyCardTypesAll(g: Game): number {
  const T = new Set(['Artifact','Battle','Creature','Enchantment','Instant','Kindred','Land','Planeswalker','Sorcery']);
  const have = new Set<string>();
  for (const p of g.players) for (const c of p.graveyard) for (const ty of def(c).types) {
    if (ty === 'Tribal') have.add('Kindred');
    else if (T.has(ty)) have.add(ty);
  }
  return have.size;
}
function gyCardTypes(g: Game, pid: number): number {
  const T = new Set(['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery']);
  const have = new Set<string>();
  for (const c of g.players[pid].graveyard) for (const ty of def(c).types) {
    if (ty === 'Tribal') have.add('Kindred');
    else if (T.has(ty)) have.add(ty);
  }
  return have.size;
}
/** Greatest number of creatures pid controls that share a creature type (changeling is every type). */
function sharedTypeCount(g: Game, pid: number): number {
  const cs = creatures(g.players[pid]); if (!cs.length) return 0;
  const types = new Set<string>(); for (const c of cs) for (const t of subtypes(def(c))) if (!LAND_TYPES.includes(t)) types.add(t);
  let best = 0; for (const t of types) best = Math.max(best, cs.filter(c => isTypeOrSub(def(c), t)).length);
  const ch = cs.filter(c => hasKw(c, 'changeling')).length; return Math.max(best, ch);
}
/** Token multipliers: Mondrak doubles every token; Ojer Taq triples creature tokens. Each replacement multiplies. */
const tokMul = (g: Game, pid: number, creature = true) => {
  let m = g.players[pid].tokDouble === g.turn ? 2 : 1;
  for (const c of liveSources(g)) if (ctl(c) === pid) for (const st of def(c).statics ?? []) { if (st.k === 'tokenDouble') m *= 2; else if (st.k === 'tokenTriple' && creature) m *= 3; }
  return m;
};
const onBf = (g: Game, cs: Card[]) => cs.filter(c => !!findCard(g, c.uid));
const bestFirst = (g: Game, cs: Card[]) => [...cs].sort((a, b) => valueOf(g, b) - valueOf(g, a));
function assimilateCard(g: Game, c: Card, me: number, srcUid: number) {
  const loc = locate(g, c.uid);
  c.enterCtr = { kind: '+1/+1', n: (c.enterCtr?.kind === '+1/+1' ? (c.enterCtr.n ?? 0) : 0) + 1 };
  c.assimBy = srcUid;
  (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, addTypes: ['Artifact', 'Creature'], setCSub: ['Borg'] });
  if (loc?.zone === 'battlefield') {
    if (ctl(c) !== me) changeControl(g, c, me);
    const ec = c.enterCtr; delete c.enterCtr;
    if (ec) addCounters(g, c, ec.kind, ec.n);
    layer(g);
  } else {
    delete c.exBy;
    moveCard(g, c, 'battlefield', { ctl: me });
    const ec = c.enterCtr; delete c.enterCtr;
    if (ec && findCard(g, c.uid)) addCounters(g, c, ec.kind, ec.n);
  }
  log(g, `${g.players[me].name} assimilates ${nm(c)}.`);
}
function exec(g: Game, ctx: ResCtx, e: Effect, key: string): void {
  tokEnter(g, ctx, e);
  try { execBody(g, ctx, e, key); } finally { tokLeave(g, ctx); }
}
function execBody(g: Game, ctx: ResCtx, e: Effect, key: string): void {
  const me = ctx.item.controller; const P = g.players[me];
  const n = () => amt(g, ctx, e.n ?? 1);
  const who = () => refCards(g, ctx, e.who);
  const once = (k: string, f: () => void) => { const dk = `once:${key}:${k}`; if (ctx.ans[dk]) return; f(); ctx.ans[dk] = true; };
  const src = findCard(g, ctx.item.sourceUid) ?? srcOf(g, ctx) ?? ctx.item.card ?? ({ id: ctx.item.sourceId, uid: ctx.item.sourceUid, owner: me } as Card);
  const srcName = CARDS[ctx.item.sourceId].name; CT_SRC = src;
  const legacyT = ctx.item.target; const tc = legacyT?.card !== undefined ? findCard(g, legacyT.card) : undefined;
  switch (e.op) {
    // ---- legacy hand-written ops ----
    case 'loseLife': loseLife(g, me, n()); break;
    case 'gainLife': gainLife(g, me, n()); break;
    case 'tempRepl': if (e.repl) addTempRepl(g, e.repl, me, src.uid); break;
    case 'energy': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl ?? 'you')) { const q = g.players[pid]; q.energy = (q.energy ?? 0) + k; log(g, `${q.name} gets ${'{E}'.repeat(k)} (${q.energy} energy).`); } break; }
    case 'flip': { const c = (e.who ? refCards(g, ctx, e.who)[0] : undefined) ?? src; if (c && frontDef(c)?.flip && !c.face && flipFace(c)) { layer(g); log(g, `${nm(c)} flips.`); } break; }
    case 'damageEachOpp': for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, src, { player: o.id }, n()); break;
    case 'damageEventPlayer': if (ctx.item.event?.player !== undefined) dealDamage(g, ctx.item.sourceId, src, { player: ctx.item.event.player }, n()); break;
    case 'drain': { const os = opponents(g, me); for (const o of os) loseLife(g, o.id, n()); gainLife(g, me, n() * os.length); break; }
    case 'exileGainPower': if (tc) { const pw = power(g, tc); const o = ctl(tc); exileCard(g, tc); gainLife(g, o, pw); } break;
    case 'exilePath': if (tc) { const o = ctl(tc); exileCard(g, tc); searchBasicAuto(g, o); } break;
    case 'pumpSelf': { const s = findCard(g, ctx.item.sourceUid); if (s) { s.pp += n(); s.pt += amt(g, ctx, e.m ?? 0); } break; }
    case 'searchBasic': for (let i = 0; i < n(); i++) searchBasicAuto(g, me, e.toHand); break;
    case 'drawEventAmount': draw(g, me, ctx.item.event?.amount ?? 0); break;
    case 'eventPlayerDrawsEventAmount': if (ctx.item.event?.player !== undefined && !g.players[ctx.item.event.player].lost) draw(g, ctx.item.event.player, ctx.item.event.amount ?? 0); break;
    // ---- generic ops ----
    case 'draw': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { draw(g, pid, k); if (k) log(g, `${g.players[pid].name} draws ${k} card${k > 1 ? 's' : ''}.`); } break; }
    case 'gain': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { gainLife(g, pid, k); log(g, `${g.players[pid].name} gains ${k} life.`); } break; }
    case 'lose': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const b = g.players[pid].life; loseLife(g, pid, k); ctx.ans['lostWay'] = ((ctx.ans['lostWay'] as number) ?? 0) + Math.max(0, b - g.players[pid].life); log(g, `${g.players[pid].name} loses ${k} life.`); } break; }
    case 'damage': {
      const k = n();
      if (e.who === undefined && e.pl === undefined && legacyT) { if (tc) dealDamage(g, ctx.item.sourceId, src, { card: tc }, k); else if (legacyT.player !== undefined) dealDamage(g, ctx.item.sourceId, src, { player: legacyT.player }, k); break; }
      for (const c of onBf(g, who())) dealDamage(g, ctx.item.sourceId, src, { card: c }, k);
      if (e.who && typeof e.who === 'string' && /^t\d+$/.test(e.who)) { const t = ctx.item.targets?.[+e.who.slice(1)]; if (t?.player !== undefined) dealDamage(g, ctx.item.sourceId, src, { player: t.player }, k); }
      if (e.pl) for (const pid of refPlayers(g, ctx, e.pl)) dealDamage(g, ctx.item.sourceId, src, { player: pid }, k);
      break;
    }
    case 'destroy': { let nDes = (ctx.ans['destroyed'] as number) ?? 0; for (const c of onBf(g, e.who ? who() : tc ? [tc] : [])) if (destroy(g, c, 'dies', { noRegen: e.kind === 'noRegen' })) nDes++; ctx.ans['destroyed'] = nDes; break; }
    case 'exile': {
      if (!e.who && e.zone === 'hand') {
        const cands = P.hand.filter(c => matches(g, c, e.f, me)); if (!cands.length) break;
        const k = Math.min(n() || 1, cands.length);
        const pick = cands.length === k ? cands : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: k, max: k, zone: 'hand', text: `${srcName}: exile ${k} ${e.text ?? 'card'}${k > 1 ? 's' : ''} from your hand.` }).map(u => cands.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
        for (const c of pick) { P.hand = P.hand.filter(x => x !== c); P.exile.push(c); if (def({ id: ctx.item.sourceId }).imprint) c.exBy = ctx.item.sourceUid; log(g, `${nm(c)} is exiled${c.exBy !== undefined ? ' (imprint)' : ''}.`); }
        break;
      }
      for (const c of e.who ? who() : tc ? [tc] : []) { if (findCard(g, c.uid)) exileCard(g, c); else if (locate(g, c.uid)) { moveCard(g, c, 'exile', { quiet: true }); log(g, `${nm(c)} is exiled.`); } if (def({ id: ctx.item.sourceId }).imprint) c.exBy = ctx.item.sourceUid; }
      break;
    }
    case 'bounce': {
      const t0 = ctx.item.targets?.[0];
      if (t0?.stack !== undefined) {
        const s = g.stack.find(x => x.id === t0.stack);
        if (s) { g.stack = g.stack.filter(x => x !== s); if (s.card) { const own = g.players[s.card.owner]; /* not a counter — the spell returns to hand */ frontFace(s.card); own.hand.push(s.card); log(g, `${nm(s.card)} returns to ${own.name}'s hand.`); } else log(g, `${s.label} is returned to its owner's hand.`); }
      }
      for (const c of e.who ? who() : tc ? [tc] : []) { if (!locate(g, c.uid)) continue; moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s hand.`); }
      break;
    }
    case 'tuck': for (const c of onBf(g, who())) { const depth = typeof e.n === 'number' ? e.n : 0; moveCard(g, c, e.dest === 'top' ? 'top' : 'bottom'); if (depth) { const L = g.players[c.owner].library; const i = L.indexOf(c); if (i >= 0) { L.splice(i, 1); L.splice(Math.max(0, L.length - depth), 0, c); } log(g, `${nm(c)} is put into its owner's library ${depth === 1 ? 'second' : 'third'} from the top.`); continue; } log(g, `${nm(c)} is put on the ${e.dest === 'top' ? 'top' : 'bottom'} of its owner's library.`); } break;
    case 'tap': for (const c of onBf(g, who())) c.tapped = true; break;
    case 'untap': for (const c of onBf(g, who())) { if (c.tapped) { c.tapped = false; c.untapSeen = false; emit(g, 'untaps', { player: ctl(c) }, c); } } break;
    case 'counter': {
      const ti = typeof e.who === 'string' && /^t\d+$/.test(e.who) ? +e.who.slice(1) : 0; const t = ctx.item.targets?.[ti] ?? legacyT; const s = g.stack.find(x => x.id === t?.stack); if (!s) break;
      if (s.uncounterable || hasPStatic(g, g.players.map(q => q.id), 'noCounter') || (s.kind === 'spell' && s.card && (g.players[s.controller].uncSpellsT === g.turn || (isType(s.card, 'Creature') && g.players[s.controller].uncCreatures === g.turn) || hasPStatic(g, [s.controller], 'spellsUncounterable', (st, src) => !st.spellF || matches(g, s.card!, st.spellF, s.controller, src.uid))))) { log(g, `${s.label} can't be countered.`); break; }
      if (s.card) ctx.ans['t0mv'] = cmc(def(s.card));
      (ctx as unknown as { counteredCtl?: number }).counteredCtl = s.controller; ctx.ans['@ctr'] = s.kind === 'spell' ? 0 : s.sourceUid; g.stack = g.stack.filter(x => x !== s); log(g, `${s.label} is countered.`);
      if (s.kind === 'spell') { emit(g, 'counters', { player: me }, s.card); if (s.card) { if (e.dest === 'exile') { s.awayTo = 'exile'; } spellAway(g, s); } } break;
    }
    case 'silenceSrc': { const uid = ctx.ans['@ctr'] as number | undefined; const perm = uid ? findCard(g, uid) : undefined; const srcP = findCard(g, ctx.item.sourceUid); if (!perm || !srcP) break; const td = def(perm); if (!(td.types.includes('Artifact') || td.types.includes('Creature') || td.types.includes('Planeswalker'))) break; perm.loseSrc = srcP.uid; layer(g); log(g, `${nm(perm)} loses all abilities for as long as ${nm(srcP)} remains on the battlefield.`); break; }
    case 'freeze': for (const c of onBf(g, who())) { c.freeze = ctl(c); log(g, `${nm(c)} doesn't untap during its controller's next untap step.`); } break;
    case 'floodIsland': for (const c of onBf(g, who())) { if (!isType(c, 'Land')) continue; c.floodIsle = true; addCounters(g, c, 'flood', 0); layer(g); log(g, `${nm(c)} is an Island for as long as it has a flood counter.`); } break;
    case 'highTide': g.highTide = g.turn; layer(g); log(g, `Until end of turn, Islands add an additional {U}.`); break;
    case 'reorder': {
      const k = Math.min(n(), P.library.length); if (!k) break; const top = P.library.slice(-k).reverse();
      const a = ask<{ order: number[] }>(g, ctx, key, { pid: me, kind: 'orderTop', cards: top, text: `${srcName}: put these cards back on top of your library in any order (1 = top).` });
      const ordered = (a.order ?? []).map(u => top.find(c => c.uid === u)).filter((c): c is Card => !!c); const rest = top.filter(c => !ordered.includes(c));
      const seq = [...ordered, ...rest]; P.library = P.library.filter(c => !top.includes(c)); P.library.push(...[...seq].reverse());
      log(g, `${P.name} puts ${seq.length} card${seq.length === 1 ? '' : 's'} back on top (${nm(seq[0])} on top).`); break;
    }
    case 'mayShuffle': if (ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: shuffle your library?` })) { shuffle(g, P.library); log(g, `${P.name} shuffles.`); } break;
    case 'tapToggle': { const c = onBf(g, who())[0]; if (!c) break; const tap = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: ['Tap it', 'Untap it'], text: `${srcName}: tap or untap ${nm(c)}?` }).startsWith('Tap'); c.tapped = tap; log(g, `${P.name} ${tap ? 'taps' : 'untaps'} ${nm(c)}.`); break; }
    case 'champion': { const s = findCard(g, ctx.item.sourceUid); const ty = s ? CARDS[s.id]?.champion : undefined; if (!s || !ty || !findCard(g, s.uid)) break;
      const cands = P.battlefield.filter(c => c !== s && isTypeOrSub(def(c), ty));
      if (!cands.length || !ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile another ${ty} you control? If you don't, sacrifice ${nm(s)}.` })) { log(g, `${P.name} sacrifices ${nm(s)} (champion).`); sacrifice(g, s); break; }
      const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key + ':c', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: exile a ${ty} you control.` });
      const ex = cands.find(c => c.uid === a[0]); if (!ex) { sacrifice(g, s); break; }
      moveCard(g, ex, 'exile'); s.champ = ex.uid; log(g, `${P.name} exiles ${nm(ex)} (championed by ${nm(s)}).`); break; }
    case 'championBack': { const l = locate(g, ctx.item.sourceUid); const uid = l?.c.champ; if (uid === undefined) break; const ex = g.players.flatMap(q => q.exile).find(c => c.uid === uid); if (!ex || ex.token) break; delete l?.c.champ; moveCard(g, ex, 'battlefield'); log(g, `${nm(ex)} returns to the battlefield.`); break; }
    case 'soulPair': { const s = findCard(g, ctx.item.sourceUid); if (!s || s.pair !== undefined || !isType(s, 'Creature')) break;
      let other = e.who === 'ev' ? (ctx.item.evCard && findCard(g, ctx.item.evCard.uid)) : undefined;
      if (e.who !== 'ev') { const cands = creatures(P).filter(c => c !== s && c.pair === undefined); if (!cands.length) break; if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: pair it with another unpaired creature you control?` })) break; const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key + ':p', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose a creature to pair with.` }); other = cands.find(c => c.uid === a[0]); }
      else if (!other || other.pair !== undefined || ctl(other) !== me || !isType(other, 'Creature') || !ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: pair it with ${nm(other)}?` })) break;
      if (!other || other.pair !== undefined) break; s.pair = other.uid; other.pair = s.uid; log(g, `${nm(s)} pairs with ${nm(other)}.`); break; }
    case 'pump': { const p = n(); const m = amt(g, ctx, e.m ?? 0); for (const c of onBf(g, e.who ? who() : tc ? [tc] : [])) { if (e.until === 'yourNext') { const x = (c.nx ??= { by: me, p: 0, t: 0, kw: [] }); x.p += p; x.t += m; } else { c.pp += p; c.pt += m; } } break; }
    case 'emblem': { const d = e.emb as CardDef | undefined; if (!d) break; CARDS[d.id] ??= d; for (const pid of refPlayers(g, ctx, e.pl ?? 'you')) { { const em = inst(g, d.id, pid); em.ts = nextTs(g); (g.players[pid].emblems ??= []).push(em); } { const nmP = g.players[pid].name; log(g, `${nmP} ${nmP === 'You' ? 'get' : 'gets'} an emblem: ${(d.text ?? d.name).replace(/\.$/, '')}.`); } } layer(g); break; }
    case 'steal': for (const c of onBf(g, who())) { const back = c.owner; changeControl(g, c, me); if (e.until === 'eot') (g.steals ??= []).push({ uid: c.uid, back }); else if (e.until === 'yourNext') (g.steals ??= []).push({ uid: c.uid, back, t: g.turn + alive(g).length }); } break;
    case 'extraTurn': { const k = n(); const pids = e.pl ? refPlayers(g, ctx, e.pl) : [me]; for (const pid of pids) { const Q = g.players[pid]; Q.extraTurns = (Q.extraTurns ?? 0) + k; log(g, `${Q.name} will take ${k > 1 ? k + ' extra turns' : 'an extra turn'}.`); } break; }
    case 'loseAtExtraEnd': (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn, pid: me, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'you lose the game', effects: [{ op: 'loseGame', pl: 'you' }] }); log(g, `${P.name} will lose the game at the beginning of that turn's end step.`); break;
    case 'nextCopyIS': (g.nextIS ??= []).push({ pid: me, turn: g.turn, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid }); log(g, `When ${P.name} next casts an instant or sorcery spell this turn, copy that spell.`); break;
    case 'winGame': if (!P.lost) winGame(g, me); break;
    case 'flashSorc': P.flashSorc = true; log(g, `${P.name} may cast sorceries as though they had flash until their next turn.`); break;
    case 'uncCreatures': P.uncCreatures = g.turn; break;
    case 'tokDouble': P.tokDouble = g.turn; break;
    case 'lookTopMayBottom': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; const top = q.library[q.library.length - 1]; if (!top) continue;
      const yes = ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: the top card of ${q.name === 'You' ? 'your' : q.name + "'s"} library is ${nm(top)}. Put it on the bottom?` });
      if (yes) { q.library.pop(); q.library.unshift(top); } log(g, `${P.name} looks at the top card of ${q.name}'s library${yes ? ' and puts it on the bottom' : ''}.`); } break;
    case 'exileLibrary': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; log(g, `${q.name}'s library (${q.library.length} cards) is exiled.`); q.exile.push(...q.library); q.library = []; } break;
    case 'shuffleHandIn': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; q.library.push(...q.hand); q.hand = []; shuffle(g, q.library); log(g, `${q.name} shuffles their hand into their library.`); } break;
    case 'keepEachType': { // each player chooses a permanent of each permanent type and sacrifices the rest
      const TY = ['Artifact', 'Creature', 'Enchantment', 'Land', 'Planeswalker', 'Battle'];
      for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; const keep = new Set<number>();
        TY.forEach((ty, i) => { const cands = q.battlefield.filter(c => isType(c, ty)); if (!cands.length) return; if (cands.some(c => keep.has(c.uid))) return;
          const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, `${key}:${pid}:${i}`, { pid, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose ${ty === 'Artifact' || ty === 'Enchantment' ? 'an' : 'a'} ${ty.toLowerCase()} to keep.` }); keep.add(a[0]); });
        for (const c of [...q.battlefield]) if (!keep.has(c.uid)) { ctx.chosen.push(c); sacrifice(g, c); }
        log(g, `${q.name} keeps ${[...keep].map(u => nm(findCard(g, u)!)).join(', ') || 'nothing'} and sacrifices the rest.`); }
      break; }
    case 'piles': { // you separate target player's permanents into two piles; they sacrifice the pile of their choice
      for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; const all = [...q.battlefield]; if (!all.length) continue;
        const a = ask<number[]>(g, ctx, `${key}:${pid}:split`, { pid: me, kind: 'pick', cards: all, min: 0, max: all.length, zone: 'battlefield', text: `${srcName}: choose the permanents for pile A (the rest form pile B). ${q.name} sacrifices one pile.` });
        const A = all.filter(c => a.includes(c.uid)); const B = all.filter(c => !a.includes(c.uid));
        const sacA = ask<boolean>(g, ctx, `${key}:${pid}:pick`, { pid, kind: 'may', text: `${srcName}: sacrifice pile A (${A.map(nm).join(', ') || 'empty'})? Otherwise you sacrifice pile B (${B.map(nm).join(', ') || 'empty'}).` });
        const gone = sacA ? A : B; for (const c of gone) if (findCard(g, c.uid)) sacrifice(g, c);
        log(g, `${q.name} sacrifices pile ${sacA ? 'A' : 'B'} (${gone.length} permanent${gone.length === 1 ? '' : 's'}).`); }
      break; }
    case 'animAll': { const p = n(), t = amt(g, ctx, e.m ?? 0); for (const c of onBf(g, who())) c.anim = { p, t, ts: nextTs(g) }; layer(g); log(g, `${srcName}: ${who().length} permanent(s) become ${p}/${t} creatures until end of turn.`); break; }
    case 'addType': for (const c of onBf(g, who())) (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, addSub: e.kw, addColors: e.mana as Color[] | undefined }); layer(g); break;
    case 'loseGame': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if (!q.lost) lose(g, q, `${srcName}`); } break;
    case 'amass': { // put +1/+1 counters on an Army you control; create a 0/0 black Army first if you have none
      const k = n(); let army = P.battlefield.find(c => isTypeOrSub(def(c), 'Army') && isType(c, 'Creature'));
      if (!army) army = createToken(g, me, { name: `${e.text ? e.text + ' ' : ''}Army`, p: 0, t: 0, colors: ['B'], types: ['Creature'], sub: [...(e.text ? [e.text] : []), 'Army'] });
      addCounters(g, army, '+1/+1', k); ctx.chosen.push(army); log(g, `${P.name} amasses ${k}.`); break;
    }
    case 'revealTop': { // reveal top N; matching cards go to dest, the rest to `rest`
      const k = Math.min(n(), P.library.length); const top = P.library.splice(P.library.length - k, k).reverse();
      const hit = top.filter(c => matches(g, c, e.f, me)); const rest = top.filter(c => !hit.includes(c));
      log(g, `${P.name} reveals ${top.map(nm).join(', ') || 'nothing'}.`);
      for (const c of hit) { ctx.chosen.push(c); if (e.dest === 'battlefield') enter(g, c, me, { tapped: e.tapped }); else P.hand.push(c); }
      if (e.rest === 'graveyard') { for (const c of rest) putInGy(g, c, 'library'); } else if (e.rest === 'hand') P.hand.push(...rest); else { shuffle(g, rest); P.library.unshift(...rest); }
      break;
    }
    case 'revealUntil': { // reveal until a matching card; dest or (if pl is opponents) stash for assimilate
      if (e.pl && e.pl !== 'you') {
        const pls = refPlayers(g, ctx, e.pl);
        const found: Card[] = [];
        once('ru', () => {
          for (const pid of pls) {
            const q = g.players[pid]; const pile: Card[] = [];
            while (q.library.length) { const c = q.library.pop()!; pile.push(c); log(g, `${q.name} reveals ${nm(c)}.`); if (matches(g, c, e.f ?? { types: ['Creature'] }, me)) { found.push(c); break; } }
            for (const c of pile) { q.exile.push(c); c.exBy = ctx.item.sourceUid; }
          }
          ctx.chosen.push(...found);
        });
        break;
      }
      const seen: Card[] = []; let hit: Card | undefined;
      while (P.library.length) { const c = P.library.pop()!; if (matches(g, c, e.f, me)) { hit = c; break; } seen.push(c); }
      log(g, `${P.name} reveals ${[...seen, ...(hit ? [hit] : [])].map(nm).join(', ') || 'nothing'}${hit ? ` and takes ${nm(hit)}` : ''}.`);
      if (hit) { ctx.chosen.push(hit); if (e.dest === 'battlefield') enter(g, hit, me, {}); else if (e.dest !== 'exile') P.hand.push(hit); else { P.exile.push(hit); hit.exBy = ctx.item.sourceUid; } }
      shuffle(g, seen); P.library.unshift(...seen); break;
    }
    case 'lifeBecomes': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if (lifeLocked(g, pid)) { log(g, `${q.name}'s life total can't change.`); continue; } if (k < q.life) { const lost = (q.life - k) * bloodletterMul(g, pid); q.lostLife += lost; q.life = q.life - lost; log(g, `${q.name}'s life total becomes ${q.life}.`); continue; } if (k < q.life) { q.lostLife += q.life - k; } q.life = k; log(g, `${q.name}'s life total becomes ${k}.`); } break; }
    case 'animate': { const s = findCard(g, ctx.item.sourceUid); if (s) { s.anim = { p: n(), t: amt(g, ctx, e.m ?? 0), kw: e.kw, prevent: !!e.eot, ts: nextTs(g) }; log(g, `${nm(s)} becomes a ${s.anim.p}/${s.anim.t} creature.`); layer(g); } break; }
    case 'dmgPlayerAndCreatures': { const k = n(); const t = ctx.item.targets?.[0]; let pid = t?.player; let wc: Card | undefined; if (t?.card !== undefined) { wc = findCard(g, t.card); pid = wc?.owner; } if (pid === undefined) break;
      if (wc) dealDamage(g, ctx.item.sourceId, src, { card: wc }, k); else dealDamage(g, ctx.item.sourceId, src, { player: pid }, k);
      for (const c of [...g.players[pid].battlefield]) if (isType(c, 'Creature') || (e.f?.types?.includes('Planeswalker') && isType(c, 'Planeswalker') && c !== wc)) dealDamage(g, ctx.item.sourceId, src, { card: c }, k); break; }
    case 'grant': {
      if (e.who === 'you' && (e.kw ?? []).includes('hexproof')) { P.hexproofT = g.turn; log(g, `${P.name} has hexproof until end of turn.`); }
      for (const c of onBf(g, who())) { if (e.until === 'perm') c.pkw = [...(c.pkw ?? []), ...(e.kw ?? [])]; else if (e.until === 'yourNext') (c.nx ??= { by: me, p: 0, t: 0, kw: [] }).kw.push(...(e.kw ?? [])); else c.kw = [...(c.kw ?? []), ...(e.kw ?? [])]; } break;
    }
    case 'addC': { const k = n(); for (const c of onBf(g, who())) addCounters(g, c, e.kind ?? '+1/+1', k); break; }
    case 'incubate': {
      const k = n();
      { const m = 1; for (let i = 0; i < m; i++) { const tok = createToken(g, me, ensureIncubator()); if (k > 0) addCounters(g, tok, '+1/+1', k); ctx.created.push(tok); } }
      log(g, `${P.name} incubates ${k}.`); break;
    }
    case 'bolster': {
      const k = n(); const cr = P.battlefield.filter(c => isType(c, 'Creature'));
      if (!cr.length) break;
      const minT = Math.min(...cr.map(c => toughness(g, c)));
      const cands = cr.filter(c => toughness(g, c) === minT);
      const pick = cands.length === 1 ? cands[0] : (cands.find(c => c.uid === (ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `Bolster ${k}: choose a creature you control with the least toughness.` })[0] ?? -1)) ?? cands[0]);
      addCounters(g, pick, '+1/+1', k);
      log(g, `${P.name} bolsters ${nm(pick)} (${k}).`); break;
    }
    case 'manifestDread': {
      const top = P.library.slice(-2);
      if (!top.length) break;
      const shown = top.slice().reverse();
      const uid = top.length === 1 ? top[0].uid : (ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: shown, min: 1, max: 1, zone: 'library', text: 'Manifest dread: manifest one of these cards. The other is put into your graveyard.' })[0] ?? shown[0].uid);
      const chosen = top.find(c => c.uid === uid) ?? top[top.length - 1];
      const rest = top.filter(c => c.uid !== chosen.uid);
      P.library = P.library.filter(c => !top.some(x => x.uid === c.uid));
      manifestCard(g, chosen, me);
      for (const o of rest) { putInGy(g, o, 'library'); log(g, `${nm(o)} is put into ${P.name}'s graveyard.`); }
      break;
    }
    case 'remC': { const k = n(); for (const c of onBf(g, who())) addCounters(g, c, e.kind ?? '+1/+1', -k); break; }
    case 'proliferate': { let times = e.n !== undefined ? Math.max(1, n()) : 1; if (P.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'prolifTwice'))) times *= 2; for (let i = 0; i < times; i++) proliferateChoose(g, ctx, me, `${key}:prolif${i}`); break; }
    case 'token': {
      const k = n(); const pls = refPlayers(g, ctx, e.pl);
      for (const pid of pls) {
        const spec = k > 0 ? crownInstead(g, ctx, `${key}:crown:${pid}`, pid, e.tok!) : e.tok!;
        const cr = typeof spec === 'string' ? !!CARDS[spec]?.types.includes('Creature') : spec.types.includes('Creature');
        const o = { tapped: e.tapped, attackingLike: e.attacking ? src : undefined };
        for (let i = 0; i < k; i++) ctx.created.push(createToken(g, pid, spec, o));
        if (k) { const nm0 = typeof spec === 'string' ? CARDS[spec].name : spec.name; log(g, `${g.players[pid].name} creates ${k} ${nm0} token${k === 1 ? '' : 's'}.`); }
      }
      break;
    }
    case 'empower': {
      const k = n(); const isJ = (c: Card) => !!c.token && isType(c, 'Planeswalker') && (def(c).sub ?? []).includes('Jace');
      let j = P.battlefield.find(isJ);
      if (!j) { for (let i = 0; i < 1; i++) ctx.created.push(createToken(g, me, e.tok!)); j = P.battlefield.find(isJ); log(g, `${P.name} creates a Jace planeswalker token.`); }
      if (j) { addCounters(g, j, 'loyalty', k); log(g, `${P.name} puts ${k} loyalty counter${k === 1 ? '' : 's'} on Jace.`); }
      break;
    }
    case 'endure': { const k = n(); if (k <= 0) break; for (const c of refCards(g, ctx, e.who ?? 'self')) {
        const on = !!findCard(g, c.uid); const ctr1 = on && ask<boolean>(g, ctx, `${key}:${c.uid}`, { pid: ctl(c), kind: 'may', text: `${nm(c)} endures ${k}: put ${k} +1/+1 counter${k > 1 ? 's' : ''} on it? (No: create a ${k}/${k} white Spirit token)` });
        if (ctr1) { addCounters(g, c, '+1/+1', k); log(g, `${nm(c)} endures ${k} (+1/+1 counters).`); } else { createToken(g, ctl(c), { name: 'Spirit', p: k, t: k, colors: ['W'], types: ['Creature'], sub: ['Spirit'] }); log(g, `${nm(c)} endures ${k} (${k}/${k} Spirit).`); } }
      break; }
    case 'earthbend': { const k = n(); for (const c of onBf(g, who())) { if (!isType(c, 'Land')) continue; c.anim = { p: 0, t: 0, kw: ['haste'], ts: nextTs(g), perm: true }; c.earthbent = true; layer(g); addCounters(g, c, '+1/+1', k); log(g, `${nm(c)} becomes a 0/0 land creature with haste and gets ${k} +1/+1 counters (earthbend ${k}).`); } layer(g); break; }
    case 'cmdrToHand': { const cs = P.command.filter(c => isCommander(g, c)); if (!cs.length) break; const u = cs.length === 1 ? [cs[0].uid] : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'command', text: `${srcName}: put your commander into your hand.` }); const c = cs.find(x => x.uid === u[0]); if (c) { P.command = P.command.filter(x => x !== c); P.hand.push(c); log(g, `${P.name} puts ${nm(c)} into their hand from the command zone.`); } break; }
    case 'earthReturn': { const u = e.n as number; const o = g.players.find(q => q.graveyard.some(x => x.uid === u) || q.exile.some(x => x.uid === u)); const c = o && [...o.graveyard, ...o.exile].find(x => x.uid === u); if (c) { moveCard(g, c, 'battlefield', { tapped: true }); log(g, `${nm(c)} returns to the battlefield tapped.`); } break; }
    case 'blight': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const cands = creatures(g.players[pid]); if (!cands.length || k <= 0) continue; const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: blight ${k} — put ${k} -1/-1 counter${k > 1 ? 's' : ''} on a creature you control.` }); const c = cands.find(x => x.uid === a[0]); if (c) { addCounters(g, c, '-1/-1', k); ctx.chosen.push(c); log(g, `${g.players[pid].name} blights ${k}: ${nm(c)} gets ${k} -1/-1 counter${k > 1 ? 's' : ''}.`); } } break; }
    case 'transform': for (const c of onBf(g, who())) { if (!frontDef(c)?.back || frontDef(c)?.mdfc || hasKw(c, 'daybound') || hasKw(c, 'nightbound')) continue; const was = nm(c); flipFace(c); layer(g); log(g, `${was} transforms into ${nm(c)}.`); emit(g, 'transformed', { player: ctl(c) }, c); } break;
    case 'becomeDay': setDayNight(g, 'day'); break;
    case 'becomeNight': setDayNight(g, 'night'); break;
    case 'becomeDayIfNeither': if (!g.dayNight) setDayNight(g, 'day'); break;
    case 'toggleDayNight': setDayNight(g, g.dayNight === 'night' ? 'day' : 'night'); break;
    case 'phaseOut': for (const c of onBf(g, who())) phaseOut(g, c); break;
    case 'exileRetT': for (const c of onBf(g, who())) { const pid = ctl(c); exileCard(g, c); const x = g.players[c.owner].exile.find(y => y.uid === c.uid); if (x) moveCard(g, x, 'battlefield', { ctl: pid, transformed: !!CARDS[x.id]?.back }); } break;
    case 'warpExile': for (const c of onBf(g, who())) { exileCard(g, c); const x = g.players[c.owner].exile.find(y => y.uid === c.uid); if (x) { x.mayPlay = 1e9; x.warpAfter = g.turn; } } break;
    case 'fireMana': { const k = n(); for (let i = 0; i < k; i++) P.pool.push('R'); P.fireMana = (P.fireMana ?? 0) + k; log(g, `${P.name} adds ${'{R}'.repeat(k)} (firebending, until end of combat).`); break; }
    case 'delaySac': { const at = e.kind === 'combat' ? 'endCombat' : 'endStep'; for (const c of who()) addDelayed(g, ctx, { at, label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); break; }
    case 'sacUid': for (const c of onBf(g, who())) if (ctl(c) === me) { log(g, `${P.name} sacrifices ${nm(c)}.`); sacrifice(g, c); } break;
    case 'classLevel': { if (src) { src.classLvl = e.n as number; log(g, `${nm(src)} becomes level ${e.n}.`); emit(g, 'classLevel', { player: me, amount: e.n as number }, src); } break; }
    case 'chosenReset': ctx.chosen.length = 0; break;
    case 'saddled': { if (src) { const first = src.saddled !== g.turn; src.saddled = g.turn; log(g, `${nm(src)} becomes saddled.`); if (first) emit(g, 'saddled', { player: me }, src); } break; }
    case 'crewed': { if (src) emit(g, 'crewed', { player: me }, src); break; }
    case 'prep': { for (const c of onBf(g, who())) { if (!CARDS[c.id]?.prepDef || !isType(c, 'Creature')) continue; const on = !!n(); if (!!c.prepared === on) continue; c.prepared = on || undefined; log(g, `${nm(c)} becomes ${on ? '' : 'un'}prepared.`); } layer(g); break; }
    case 'copyTok': { const baseN = n(); for (const c of who()) { const id0 = (e.kind === 'nl' || e.kw?.length || e.ce?.addTypes?.length || e.ce?.addSub?.length) ? copyModId(c.id, { nl: e.kind === 'nl', kw: e.kw, addTypes: e.ce?.addTypes, addSub: e.ce?.addSub }) : c.id; const faux: TokenSpec = { name: CARDS[id0]?.name ?? nm(c), colors: CARDS[id0]?.colors ?? [], types: CARDS[id0]?.types ?? ['Creature'] }; const spec = baseN > 0 ? crownInstead(g, ctx, `${key}:crown:${c.uid}`, me, faux) : id0; const id = typeof spec === 'string' ? spec : id0; const cr = !!CARDS[id]?.types.includes('Creature'); const k = baseN; for (let i = 0; i < k; i++) ctx.created.push(createToken(g, me, id, { tapped: e.tapped, attackingLike: e.attacking ? src : undefined })); log(g, `${P.name} creates ${k} token cop${k === 1 ? 'y' : 'ies'} of ${CARDS[id]?.name ?? nm(c)}.`); } break; }
    case 'search': {
      const sp = e.pl ? refPlayers(g, ctx, e.pl)[0] : me; if (sp === undefined || g.players[sp].lost) break;
      if (sp !== me) { exec(g, { ...ctx, item: { ...ctx.item, controller: sp } }, { ...e, pl: undefined }, key); break; }
      if (hasPStatic(g, oppIds(g, me), 'noSearch')) { log(g, `${P.name} can't search their library.`); break; }
      const lib = P.library.filter(c => matches(g, c, fX(g, ctx, e.f), me)); const k = Math.min(n(), lib.length);
      const pick = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: lib, min: 0, max: k, zone: 'library', text: `Search your library: choose up to ${k} ${e.text ?? 'card'}${k > 1 ? 's' : ''} (${e.dest === 'battlefield' ? `onto the battlefield${e.tapped ? ' tapped' : ''}` : e.dest === 'exile' ? 'to exile' : e.dest === 'top' ? 'on top of your library' : 'into your hand'}).` });
      const cs = pick.map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
      for (const c of cs) { P.library = P.library.filter(x => x !== c); ctx.chosen.push(c); }
      shuffle(g, P.library);
      const takeN = e.take !== undefined ? amt(g, ctx, e.take) : cs.length;
      cs.forEach((c, i) => { const dest = i < takeN ? e.dest : e.rest; if (dest === 'battlefield') { enter(g, c, me, { tapped: e.tapped }); } else if (dest === 'exile') P.exile.push(c); else if (dest === 'graveyard') putInGy(g, c, 'library'); else if (dest === 'top') P.library.push(c); else P.hand.push(c); });
      log(g, `${P.name} searches their library${cs.length ? ` and finds ${cs.map(nm).join(', ')}` : ' (finds nothing)'}.`);
      emit(g, 'searchLib', { player: sp });
      break;
    }
    case 'ret': {
      for (const c of who()) { const l = locate(g, c.uid); if (!l || l.zone === 'battlefield' || (e.zone && l.zone !== e.zone)) continue; if (e.dest === 'battlefield') { moveCard(g, c, 'battlefield', { tapped: e.tapped, ctl: e.ctl === 'you' ? me : c.owner }); } else { const dest = e.dest === 'top' ? 'top' : e.dest === 'bottom' ? 'bottom' : 'hand'; moveCard(g, c, dest); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s ${dest === 'hand' ? 'hand' : 'library'}.`); } }
      break;
    }
    case 'retPick': {
      const pool = refPlayers(g, ctx, e.pl ?? 'you').flatMap(pid => g.players[pid].graveyard).filter(c => matches(g, c, e.f, me)); const k = Math.min(n(), pool.length);
      const pick = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: pool, min: e.upTo ? 0 : k, max: k, zone: 'graveyard', text: `Choose ${e.upTo ? 'up to ' : ''}${k} ${e.text ?? 'card'}${k > 1 ? 's' : ''} from a graveyard to return ${e.dest === 'battlefield' ? 'to the battlefield' : 'to hand'}.` });
      for (const u of pick.slice(0, k)) { const c = pool.find(x => x.uid === u); if (!c) continue; ctx.chosen.push(c); if (e.dest === 'battlefield') moveCard(g, c, 'battlefield', { tapped: e.tapped, ctl: me }); else { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s hand.`); } }
      break;
    }
    case 'sac': {
      const k = n(); const pls = refPlayers(g, ctx, e.pl);
      const picks = pls.map(pid => { const cands = g.players[pid].battlefield.filter(c => matches(g, c, e.f, pid, e.f?.other ? ctx.item.sourceUid : -1)); const m = Math.min(k, cands.length); if (!m) return [] as Card[]; if (m === cands.length) return cands; const a = ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: cands, min: m, max: m, zone: 'battlefield', text: `${srcName}: sacrifice ${m} ${e.text ?? 'permanent'}${m > 1 ? 's' : ''}.` }); return a.map(u => cands.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m); });
      if (e.dest === 'hand') { for (const cs of picks) for (const c of cs) { moveCard(g, c, 'hand'); log(g, `${g.players[c.owner].name} returns ${nm(c)} to their hand.`); } break; }
      for (const cs of picks) for (const c of cs) { log(g, `${g.players[ctl(c)].name} sacrifices ${nm(c)}.`); ctx.chosen.push(c); c.lki = isType(c, 'Creature') ? { p: power(g, c), t: toughness(g, c) } : undefined; sacrifice(g, c); }
      break;
    }
    case 'discard': {
      const k = n(); const pls = refPlayers(g, ctx, e.pl);
      const picks = pls.map(pid => { const h = g.players[pid].hand; const m = Math.min(k, h.length); if (!m) return [] as Card[]; if (e.upTo) { const a = ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: [...h], min: 0, max: m, zone: 'hand', text: `${srcName}: discard up to ${m} card${m > 1 ? 's' : ''}.` }); return a.map(u => h.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m); } if (e.random) { const cs = [...h]; shuffle(g, cs); return cs.slice(0, m); } if (m === h.length) return [...h]; const a = ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: [...h], min: m, max: m, zone: 'hand', text: `${srcName}: discard ${m} card${m > 1 ? 's' : ''}.` }); return a.map(u => h.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m); });
      for (const cs of picks) for (const c of cs) { ctx.chosen.push(c); discardCard(g, c); }
      break;
    }
    case 'mill': { const k0 = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const p = g.players[pid]; const k = millCount(g, pid, k0); const cs = p.library.splice(Math.max(0, p.library.length - k), k).reverse(); ctx.chosen.push(...cs); const gy: Card[] = []; for (const c of cs) { const dest = applyToGyRepl(g, c, 'library', false); if (dest === 'exile') { valgavothExile(g, c, p); log(g, `${nm(c)} is exiled instead of being put into the graveyard.`); } else if (dest === 'library') { p.library.push(c); shuffle(g, p.library); } else { p.graveyard.push(c); gy.push(c); emit(g, 'enterGy', { player: pid, from: 'library' }, c); } } if (cs.length) log(g, `${p.name} mills ${cs.length}: ${cs.map(nm).join(', ')}.`); } break; }
    case 'scry': case 'surveil': {
      if (e.pl && e.pl !== 'you') { const pids = refPlayers(g, ctx, e.pl); if (pids.length !== 1 || pids[0] !== me) { for (const q of pids) exec(g, { ...ctx, item: { ...ctx.item, controller: q } }, { ...e, pl: undefined }, `${key}:p${q}`); break; } }
      const k = Math.min(n(), P.library.length); if (!k) break; const top = P.library.slice(-k).reverse();
      const a = ask<{ top: number[]; away: number[] }>(g, ctx, key, { pid: me, kind: 'scry', cards: top, mode: e.op as 'scry' | 'surveil', text: `${e.op === 'scry' ? 'Scry' : 'Surveil'} ${k}: keep cards on top (in order) or put them ${e.op === 'scry' ? 'on the bottom' : 'into your graveyard'}.` });
      const keep = a.top.map(u => top.find(c => c.uid === u)).filter((c): c is Card => !!c); const away = top.filter(c => !keep.includes(c));
      P.library = P.library.filter(c => !top.includes(c));
      if (e.op === 'scry') P.library.unshift(...away); else { for (const c of away) putInGy(g, c, 'library'); }
      P.library.push(...[...keep].reverse());
      log(g, `${P.name} ${e.op === 'scry' ? 'scries' : 'surveils'} ${k} (${keep.length} on top, ${away.length} ${e.op === 'scry' ? 'to the bottom' : 'to the graveyard'}).`);
      if (e.op === 'scry') emit(g, 'scry', { player: me, amount: k });
      break;
    }
    case 'look': {
      const k = Math.min(n(), P.library.length); if (!k) break; const top = P.library.slice(-k).reverse(); const take = Math.min(amt(g, ctx, e.take ?? 1), k);
      const ok = top.filter(c => matches(g, c, e.f, me));
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: top, min: 0, max: Math.min(take, ok.length), zone: 'library', text: `Look at the top ${k}: choose up to ${take} ${e.text ?? 'card'}${take > 1 ? 's' : ''} to put ${e.dest === 'battlefield' ? 'onto the battlefield' : 'into your hand'}; the rest go ${e.rest === 'graveyard' ? 'to your graveyard' : 'on the bottom'}.` });
      const cs = a.map(u => ok.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, take);
      P.library = P.library.filter(c => !top.includes(c));
      for (const c of cs) { ctx.chosen.push(c); if (e.dest === 'battlefield') enter(g, c, me, { tapped: e.tapped }); else P.hand.push(c); }
      const rest = top.filter(c => !cs.includes(c));
      if (e.random) shuffle(g, rest);
      if (e.rest === 'graveyard') { for (const c of rest) putInGy(g, c, 'library'); } else if (e.rest === 'top') P.library.push(...rest); else P.library.unshift(...rest);
      log(g, `${P.name} looks at the top ${k} card${k > 1 ? 's' : ''}${cs.length ? ` and takes ${cs.map(nm).join(', ')}` : ''}.`);
      break;
    }
    case 'exileTop': { // impulse draw: exile top N, may play them this turn
      const k = n(); const cs = P.library.splice(Math.max(0, P.library.length - k), k);
      for (const c of cs) { c.mayPlay = e.until === 'yourNext' ? g.turn + alive(g).length : g.turn; P.exile.push(c); }
      log(g, `${P.name} exiles ${cs.map(nm).join(', ')} from the top of their library (may play ${e.until === 'yourNext' ? 'until their next turn ends' : 'this turn'}).`); break;
    }
    case 'fight': case 'bite': {
      const a = onBf(g, who())[0]; const b = onBf(g, refCards(g, ctx, e.other))[0]; if (!a || !b) break;
      const pa = power(g, a), pb = power(g, b);
      dealDamage(g, a.id, a, { card: b }, pa); if (e.op === 'fight') dealDamage(g, b.id, b, { card: a }, pb);
      break;
    }
    case 'addMana': {
      if ((e.mana ?? []).includes('CHOSEN')) {
        const dev = (k: Color) => devotionTo(g, me, [k]);
        const opts = [...COLORS];
        const col = (ask<string>(g, ctx, key + ':col', { pid: me, kind: 'color', options: opts, text: `${srcName}: choose a color.` }) as Color);
        if (src) src.chosenColor = col;
        const real = findCard(g, ctx.item.sourceUid); if (real) real.chosenColor = col;
        log(g, `${P.name} chooses ${col}.`);
      }
      let k = n();
      const raw = (e.mana ?? ['C']).flatMap(s => expandManaSym(g, src ?? { ...({} as Card), owner: me, chosenColor: findCard(g, ctx.item.sourceUid)?.chosenColor }, s as ManaSym));
      const syms = raw.length ? raw : ['C'];
      const mi2 = (e as Effect & { manaIdx?: number }).manaIdx; const msrc = locate(g, ctx.item.sourceUid)?.c;
      if (msrc && ctx.item.kind === 'ability' && (mi2 === undefined || def(msrc).mana?.[mi2]?.tap !== false) && (mi2 !== undefined || ctx.item.manaTap)) k *= manaMult(msrc);
      const b4t = (e as Effect & { b4eTag?: string }).b4eTag;
      if ((e as Effect & { b4ePain?: number }).b4ePain) { const pc = findCard(g, ctx.item.sourceUid); dealDamage(g, ctx.item.sourceId, pc, { player: me }, (e as Effect & { b4ePain?: number }).b4ePain!); }
      const mi = (e as Effect & { manaIdx?: number }).manaIdx; const mtg = mi !== undefined && ctx.item.sourceUid !== undefined ? manaTag(locate(g, ctx.item.sourceUid)?.c ?? ({ id: ctx.item.sourceId } as Card), mi) : undefined;
      for (let i = 0; i < k; i++) for (const s of syms) { const sym = s === 'IDENTITY' ? (P.identity.length ? P.identity.join('|') : 'C') : s; P.pool.push(b4t ? sym + '@' + b4t : mtg ? sym + '@' + mtg : e.kind === 'opal' ? sym + '@opal' : e.kind === 'commander' ? sym + '@commander:' : e.kind === 'keep' ? sym + '@keep' : sym); }
      g.lastMana = Array.from({ length: k }, () => syms).flat();
      log(g, `${P.name} adds ${Array.from({ length: k }, () => syms.map(s => `{${s === 'ANY' ? '★' : s}}`).join('')).join('')} (floating).`);
      break;
    }
    case 'goad': for (const c of onBf(g, who())) { c.goad = { by: me, turn: g.turn }; log(g, `${nm(c)} is goaded.`); } break;
    case 'damageAtk': {
      const cr = who()[0] ?? ctx.item.evCard; if (!cr) break;
      const vs = cr.attacking; if (vs === undefined) break;
      const n0 = n();
      if (typeof vs === 'number') dealDamage(g, ctx.item.sourceId, src, { player: vs }, n0);
      else { const pw = findCard(g, vs); if (pw) dealDamage(g, ctx.item.sourceId, src, { card: pw }, n0); }
      break;
    }
    case 'exileCastIf': {
      const pids = refPlayers(g, ctx, e.pl);
      for (const pid of pids) {
        const q = g.players[pid]; const c0 = q.library.pop(); if (!c0) continue;
        q.exile.push(c0);
        if (matches(g, c0, e.f ?? {}, me)) { c0.mayPlay = e.until === 'yourNext' ? g.turn + alive(g).length : g.turn; c0.playBy = me; log(g, `${P.name} exiles ${nm(c0)} (may cast it until the end of their next turn).`); }
        else log(g, `${P.name} exiles ${nm(c0)}.`);
      }
      break;
    }
    case 'unlessDmg': {
      const cs = onBf(g, who()); if (!cs.length) break;
      const amtN = typeof e.n === 'object' && e.n && 'pow' in (e.n as object) ? power(g, src ?? cs[0]) : n();
      for (const c of cs) {
        const ctrl = ctl(c);
        const yes = ask<boolean>(g, ctx, `${key}:${c.uid}`, { pid: ctrl, kind: 'may', text: `${srcName}: have it deal ${amtN} damage to you instead of destroying ${nm(c)}?` });
        if (yes) dealDamage(g, ctx.item.sourceId, src, { player: ctrl }, amtN);
        else destroy(g, c);
      }
      break;
    }
    case 'encore': {
      const base = locate(g, ctx.item.sourceUid)?.c ?? src; if (!base) break;
      const id = copyModId(base.id, { kw: ['haste'] });
      for (const opp of oppIds(g, me)) {
        const tok = createToken(g, me, id);
        if (isType(tok, 'Creature')) { tok.mustAtk = { pid: opp, t: g.turn }; tok.kw = [...new Set([...(tok.kw ?? []), 'haste'])]; }
        ctx.created.push(tok);
        addDelayed(g, ctx, { at: 'endStep', label: `sacrifice ${nm(tok)}`, effects: [{ op: 'sacUid', who: `uid:${tok.uid}` }] });
      }
      if (ctx.created.length) log(g, `${P.name} encored ${nm(base)} (${ctx.created.length} token${ctx.created.length > 1 ? 's' : ''}).`);
      break;
    }
    case 'flicker': for (const c of onBf(g, who())) { const tok = c.token; exileCard(g, c); if (tok) continue; if (e.ret === 'eot' || e.ret === 'ownerEnd') { addDelayed(g, ctx, { at: 'endStep', pid: e.ret === 'ownerEnd' ? c.owner : undefined, label: `return ${nm(c)} to the battlefield`, effects: [{ op: 'ret', who: `uid:${c.uid}`, dest: 'battlefield', zone: 'exile' }] }); } else { g.players[c.owner].exile = g.players[c.owner].exile.filter(x => x !== c); g.players[c.owner].command = g.players[c.owner].command.filter(x => x !== c); enter(g, c, c.owner, {}); } } break;
    case 'regen': for (const c of onBf(g, who())) c.regen = (c.regen ?? 0) + 1; break;
    case 'unattachSelf': { const s0 = findCard(g, ctx.item.sourceUid); if (s0 && s0.attachedTo !== undefined) { delete s0.attachedTo; log(g, `${nm(s0)} becomes unattached.`); } break; }
    case 'attach': { const eq = onBf(g, who())[0]; const host = onBf(g, refCards(g, ctx, e.other))[0]; if (eq && host) { eq.attachedTo = host.uid; log(g, `${nm(eq)} is attached to ${nm(host)}.`); applyControlAura(g, eq); } break; }
    case 'copyStack': {
      const t0 = (typeof e.who === 'string' && /^t\d+$/.test(e.who) ? ctx.item.targets?.[+e.who.slice(1)] : undefined) ?? ctx.item.targets?.[0] ?? ctx.item.target;
      const orig = g.stack.find(s => s.kind === 'spell' && ((t0?.stack !== undefined && s.id === t0.stack) || (s.card && t0?.card !== undefined && s.card.uid === t0.card)));
      if (!orig || !orig.card) break;
      const slots = orig.tslots ?? (orig.targetSpec ? [slotOf(orig.targetSpec)] : []);
      const ts0 = orig.targets ?? (orig.target ? [orig.target] : []);
      const nts = ts0.map((t, j) => { if (!t || t.card === undefined || !slots[j]) return t; const cands = legalTargets(g, me, slots[j]).map(x => x.card !== undefined ? locate(g, x.card)?.c : undefined).filter((c): c is Card => !!c); if (cands.length <= 1) return t;
        cands.sort((a, b) => (a.uid === t.card ? 1 : 0) - (b.uid === t.card ? 1 : 0)); const cur = locate(g, t.card)?.c;
        const a = ask<number[]>(g, ctx, `${key}:${j}`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'any', text: `Choose a target for the copy of ${nm(orig.card!)}${cur ? ` (the original targets ${nm(cur)})` : ''}.` }); return { card: a[0] } as Target; });
      once('c', () => { const card: Card = { ...orig.card!, uid: g.nextUid++, isCopy: true, token: isPermanentCard(def(orig.card!)) ? true : orig.card!.token }; g.stack.push({ ...orig, id: g.nextUid++, controller: me, card, targets: nts, target: nts.find(Boolean), label: `copy of ${orig.label}` }); log(g, `${P.name} copies ${nm(orig.card!)}.`); });
      break;
    }
    case 'redirectNext': {
      const from = e.who === 'you' ? undefined : onBf(g, who())[0];
      const dest = onBf(g, refCards(g, ctx, e.other ?? 't0'))[0];
      if (!dest) break;
      (g.preventions ??= []).push({ turn: g.turn, kind: 'redirectNext', n: n(), uid: from?.uid, pid: e.who === 'you' ? me : undefined, toUid: dest.uid });
      log(g, `The next ${n()} damage that would be dealt to ${from ? nm(from) : P.name} this turn is dealt to ${nm(dest)} instead.`);
      break;
    }
    case 'prevent': {
      const kind = e.kind ?? 'combat';
      const rec: NonNullable<Game['preventions']>[number] = { turn: g.turn, kind, pid: me, n: typeof e.n === 'number' ? e.n : undefined };
      if (kind === 'nextN' || kind === 'toPerm' || kind === 'toPermCombat') {
        const cs = who();
        if (cs[0]) rec.uid = cs[0].uid;
        else if (e.who === 'you' || (e as { pl?: string }).pl === 'you') rec.pid = me;
        else rec.any = true;
      }
      (g.preventions ??= []).push(rec);
      log(g, `${srcName} prevents damage this turn.`);
      break;
    }
    case 'discardChosen': {
      const pid = refPlayers(g, ctx, e.pl ?? 't0')[0];
      if (pid === undefined) break;
      const Q = g.players[pid];
      const hand = [...Q.hand];
      log(g, `${Q.name} reveals their hand: ${hand.map(nm).join(', ') || '(empty)'}.`);
      let cands = hand.filter(x => matches(g, x, e.f, me));
      if (e.zone === 'handOrGy') cands = [...cands, ...Q.graveyard.filter(x => matches(g, x, e.f ?? {}, me))];
      if (!cands.length) { log(g, `No legal card to choose.`); break; }
      const u = cands.length === 1 ? cands[0].uid : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'hand', text: `${srcName}: choose a card` })[0];
      const chosen = cands.find(x => x.uid === u); if (!chosen) break;
      if (e.dest === 'exile') { const loc = locate(g, chosen.uid); if (loc) { (loc.p[loc.zone] as Card[]).splice(loc.p[loc.zone].indexOf(chosen), 1); Q.exile.push(chosen); log(g, `${nm(chosen)} is exiled.`); } }
      else discardCard(g, chosen);
      break;
    }
    case 'explore': for (const c of onBf(g, who())) { const top = P.library.pop(); if (!top) continue; if (isType(top, 'Land')) { P.hand.push(top); log(g, `${nm(c)} explores: reveals ${nm(top)} (to hand).`); } else { addCounters(g, c, '+1/+1', 1); P.library.push(top); log(g, `${nm(c)} explores: reveals ${nm(top)}, gets a +1/+1 counter.`); } } break;
    case 'putLand': {
      const cands = P.hand.filter(c => matches(g, c, e.f ?? { types: ['Land'] }, me)); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: Math.min(n(), cands.length), zone: 'hand', text: `You may put ${e.text ?? 'a land card'} from your hand onto the battlefield${e.tapped ? ' tapped' : ''}.` });
      for (const u of a) { const c = P.hand.find(x => x.uid === u); if (!c) continue; P.hand = P.hand.filter(x => x !== c); enter(g, c, me, { tapped: e.tapped }); }
      break;
    }
    case 'extraLand': P.extraLands = (P.extraLands ?? 0) + n(); break;
    case 'may': {
      const mp = refPlayers(g, ctx, e.pl)[0] ?? me;
      if (e.ifPaid && !planPayment(g.players[mp], e.ifPaid)) break;
      const yes = ask<boolean>(g, ctx, key, { pid: mp, kind: 'may', text: `${srcName}: ${e.text ?? 'do it'}?` });
      if (yes && e.ifPaid) { const pk = `paid:${key}`; if (!(pk in ctx.ans)) ctx.ans[pk] = pay(g, g.players[mp], e.ifPaid); if (!ctx.ans[pk]) break; }
      if (yes) runSub(g, ctx, e.sub, key);
      break;
    }
    case 'if': { const ck = `cond:${key}`; if (!(ck in ctx.ans)) ctx.ans[ck] = condOk(g, me, e.cond!, src, ctx.item.event, ctx.item.evCard, ctx); if (ctx.ans[ck]) runSub(g, ctx, e.sub, key); else if (e.else) runSub(g, ctx, e.else, `${key}e`); break; }
    case 'repeat': { const rk = `n:${key}`; if (!(rk in ctx.ans)) ctx.ans[rk] = n(); for (let j = 0; j < (ctx.ans[rk] as number); j++) runSub(g, ctx, e.sub, `${key}.${j}`); break; }
    case 'chooseColor': ask<string>(g, ctx, key, { pid: me, kind: 'color', options: COLORS, text: 'Choose a color.' }); break;
    case 'noop': break;
    case 'monarch': for (const pid of refPlayers(g, ctx, e.pl ?? 'you')) becomeMonarch(g, pid); break;
    case 'chooseType': { const ty = chooseTypeAsk(g, ctx, key, me, e.text === 'keep' ? 'keep' : 'mine'); src.chosenType = ty; const real = findAny(g, ctx.item.sourceUid); if (real) real.chosenType = ty; if (ctx.item.card) ctx.item.card.chosenType = ty; log(g, `${P.name} chooses ${ty}.`); break; }
    case 'unless': { // "... unless <payer> pays {N}"
      const payer = refPlayers(g, ctx, e.pl)[0]; const cost = e.ifPaid ?? { generic: e.n !== undefined ? amt(g, ctx, e.n) : 0 }; const q = payer !== undefined ? g.players[payer] : undefined;
      const can = !!q && !q.lost && !!planPayment(q, cost);
      const yes = can && ask<boolean>(g, ctx, key, { pid: payer!, kind: 'may', text: `${srcName}: pay ${costText(cost)}? If you don't: ${e.text ?? 'its effect happens'}.` });
      if (yes && pay(g, q!, cost)) { log(g, `${q!.name} pays ${costText(cost)}.`); break; }
      runSub(g, ctx, e.sub, key); break;
    }
    case 'unlessAct': { // "[do X] unless you [do Y]"
      const payer = (e.pl ? refPlayers(g, ctx, e.pl)[0] : undefined) ?? me;
      const yes = ask<boolean>(g, ctx, key, { pid: payer, kind: 'may', text: `${srcName}: do the alternative? If you don't: ${e.text ?? 'its effect happens'}.` });
      if (yes) {
        const snapC = ctx.chosen.length, snapD = (ctx.ans['destroyed'] as number) ?? 0, snapH = g.players[payer].hand.length, snapG = g.players[payer].graveyard.length, snapL = (ctx.ans['lostWay'] as number) ?? 0;
        runSub(g, ctx, e.else, `${key}a`);
        const did = ctx.chosen.length > snapC || ((ctx.ans['destroyed'] as number) ?? 0) > snapD || g.players[payer].hand.length !== snapH || g.players[payer].graveyard.length !== snapG || ((ctx.ans['lostWay'] as number) ?? 0) > snapL;
        if (did) break;
      }
      runSub(g, ctx, e.sub, key); break;
    }
    case 'putBack': { // put N cards from hand on top (or the bottom) of the library
      const k = Math.min(n(), P.hand.length); if (!k) break; const bot = e.dest === 'bottom';
      const a = k === P.hand.length && !bot ? P.hand.map(c => c.uid) : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: [...P.hand], min: k, max: k, zone: 'hand', text: `${srcName}: put ${k} card${k > 1 ? 's' : ''} from your hand on the ${bot ? 'bottom' : 'top'} of your library.` });
      const cs = a.map(u => P.hand.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
      P.hand = P.hand.filter(c => !cs.includes(c)); if (bot) P.library.unshift(...cs); else P.library.push(...cs.reverse()); log(g, `${P.name} puts ${cs.length} card${cs.length > 1 ? 's' : ''} on the ${bot ? 'bottom' : 'top'} of their library.`); break;
    }
    case 'loseEachLost': for (const o of opponents(g, me)) { const k = o.lostLife; if (k > 0) { loseLife(g, o.id, k); log(g, `${o.name} loses ${k} life.`); } } break;
    case 'untapLands': { const k = n(); const ls = P.battlefield.filter(c => c.tapped && isType(c, 'Land')).slice(0, k); for (const c of ls) c.tapped = false; if (ls.length) log(g, `${P.name} untaps ${ls.length} land${ls.length > 1 ? 's' : ''}.`); break; }
    case 'exileGrave': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if (q.graveyard.length) log(g, `${q.name}'s graveyard (${q.graveyard.length} cards) is exiled.`); const left = [...q.graveyard]; q.exile.push(...q.graveyard); q.graveyard = []; for (const x of left) emit(g, 'leaveGy', { player: pid, from: 'graveyard' }, x); } break;
    case 'becomes': {
      const cs = onBf(g, e.who ? who() : tc ? [tc] : []); const pv = e.n !== undefined ? n() : undefined; const tv = e.m !== undefined ? amt(g, ctx, e.m) : pv;
      for (const c of cs) { const x: CE = { ...(e.ce ?? {}), ts: nextTs(g), uid: c.uid, until: e.until ?? 'perm', by: me }; if (pv !== undefined) { x.p = pv; x.t = tv; }
        if (x.loseAll) { c.kw = undefined; if (c.nx) c.nx.kw = []; } // older 'gains ... until end of turn' grants are overwritten (timestamp order)
        (g.ces ??= []).push(x); }
      layer(g); for (const c of cs) log(g, `${nm({ id: c.id })} ${e.ce?.loseAll ? 'loses all abilities and ' : ''}becomes ${def(c).typeLine}${isType(c, 'Creature') ? ` ${power(g, c)}/${toughness(g, c)}` : ''}${e.until === 'eot' ? ' until end of turn' : e.until === 'yourNext' ? ' until your next turn' : ''}.`);
      break; }
    case 'reflex': { // "[do X]. When you do, [Y]": a reflexive triggered ability goes on the stack after this resolves
      const bk = `b:${key}`; if (!(bk in ctx.ans)) ctx.ans[bk] = ctx.chosen.length;
      runSub(g, ctx, e.sub, key);
      const did = ctx.chosen.length > (ctx.ans[bk] as number) || !!ctx.ans[`paid:${key}.0`] || (e.kind === 'always' && !!findCard(g, ctx.item.sourceUid));
      if (did && e.rt) g.pending.push({ controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, trig: { on: 'x', label: e.rt.label, effects: e.rt.effects, tslots: e.rt.tslots }, evCard: ctx.chosen[ctx.chosen.length - 1], event: { player: me } });
      break; }
    case 'ifDid': { // "[do X]. If you do, [Y]"
      const bk = `b:${key}`;
      if (!(bk in ctx.ans)) ctx.ans[bk] = { chosen: ctx.chosen.length, created: ctx.created.length, destroyed: (ctx.ans['destroyed'] as number) ?? 0, lost: (ctx.ans['lostWay'] as number) ?? 0, hand: P.hand.length, gy: P.graveyard.length };
      runSub(g, ctx, e.sub, key);
      const dk = `d:${key}`;
      if (!(dk in ctx.ans)) {
        const snap = ctx.ans[bk] as { chosen: number; created: number; destroyed: number; lost: number; hand: number; gy: number };
        ctx.ans[dk] = ctx.chosen.length > snap.chosen || ctx.created.length > snap.created
          || ((ctx.ans['destroyed'] as number) ?? 0) > snap.destroyed || ((ctx.ans['lostWay'] as number) ?? 0) > snap.lost
          || P.hand.length > snap.hand || P.graveyard.length > snap.gy
          || !!ctx.ans[`paid:${key}`] || !!ctx.ans[`paid:${key}.0`];
      }
      if (ctx.ans[dk]) runSub(g, ctx, e.else, `${key}t`); break; }
    case 'exileTopCast': { // exile the top card; you may cast it now; if you don't, [else]
      const ck = `c:${key}`; if (!(ck in ctx.ans)) { const c = P.library.pop(); if (c) { P.exile.push(c); log(g, `${P.name} exiles ${nm(c)} from the top of their library.`); } ctx.ans[ck] = c ? c.uid : -1; }
      const c = P.exile.find(x => x.uid === ctx.ans[ck]);
      const cast = !!c && castNowStep(g, ctx, `${key}:cast`, me, c, !!e.free);
      if (!cast && e.else) runSub(g, ctx, e.else, `${key}e`);
      break; }
    case 'rebound': { const c = P.exile.find(x => x.uid === ctx.item.sourceUid && x.reboundT !== undefined); if (c) { const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (cast || key + ':cast' in ctx.ans) delete c.reboundT; } break; }
    case 'unearth': { const s0 = g.players[me].graveyard.find(x => x.uid === ctx.item.sourceUid); if (!s0) break; moveCard(g, s0, 'battlefield'); s0.unearthed = true; s0.pkw = [...(s0.pkw ?? []), 'haste']; log(g, `${P.name} unearths ${nm(s0)}.`);
      (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: me, sourceId: s0.id, sourceUid: s0.uid, label: `exile ${nm(s0)} (unearth)`, effects: [{ op: 'exileUid', n: s0.uid }] }); break; }
    case 'exileUid': { const l = locate(g, amt(g, ctx, e.n)); if (l?.zone === 'battlefield') exileCard(g, l.c); break; }
    case 'ninjutsu': {
      const c = P.hand.find(x => x.uid === ctx.item.sourceUid);
      if (!c) break;
      moveCard(g, c, 'battlefield', { tapped: true, ctl: me });
      log(g, `${nm(c)} enters tapped and attacking (ninjutsu).`);
      break;
    }
    case 'undying': {
      const c = g.players.flatMap(q => q.graveyard).find(x => x.uid === ctx.item.sourceUid);
      if (!c) break;
      moveCard(g, c, 'battlefield', { ctl: c.owner });
      addCounters(g, c, '+1/+1', 1);
      log(g, `${nm(c)} returns with a +1/+1 counter (undying).`);
      break;
    }
    case 'extraCombat': {
      if (g.active !== me) break;
      if (['beginCombat', 'attackers', 'blockers', 'firstStrike', 'damage'].includes(g.step)) { g.extraAfterCombat = (g.extraAfterCombat ?? 0) + 1; log(g, `${P.name} will get an additional combat phase after this combat.`); }
      else if (g.step === 'main1' || g.step === 'main2') { g.extraCombats = (g.extraCombats ?? 0) + 1; log(g, `${P.name} will get an additional combat phase after this main phase.`); }
      break;
    }
    case 'monstrosity': { const s0 = findCard(g, ctx.item.sourceUid!); if (!s0 || s0.monstrous) break; addCounters(g, s0, '+1/+1', n()); s0.monstrous = true; log(g, `${nm(s0)} becomes monstrous.`); emit(g, 'monstrous', { player: me }, s0); break; }
    case 'melee': { const s0 = findCard(g, ctx.item.sourceUid!); if (!s0) break; const k = new Set(attackers(g).filter(c => g.players[me].battlefield.includes(c) && c.atkPw === undefined).map(c => c.attacking)).size; if (k) exec(g, ctx, { op: 'pumpSelf', n: k, m: k }, `${key}m`); break; }
    case 'connive': for (const c of who()) { // draw, then discard; a nonland discard puts a +1/+1 counter on it
      const pid = locate(g, c.uid)?.p.id ?? c.owner; const Pc = g.players[pid]; const dk = `cv:${key}:${c.uid}`;
      if (!(dk in ctx.ans)) { draw(g, pid, 1); ctx.ans[dk] = 1; }
      const h = Pc.hand; let dc: Card | undefined;
      if (h.length === 1) dc = h[0]; else if (h.length) { const a = ask<number[]>(g, ctx, `${dk}:d`, { pid, kind: 'pick', cards: [...h], min: 1, max: 1, zone: 'hand', text: `${nm(c)} connives: discard a card.` }); dc = h.find(x => x.uid === a[0]); }
      if (dc) { discardCard(g, dc); if (!isType(dc, 'Land') && findCard(g, c.uid)) addCounters(g, c, '+1/+1', 1); }
      log(g, `${nm(c)} connives.`); emit(g, 'connive', { player: pid }, c);
    } break;
    case 'discover': { // discover N / cascade: exile until a nonland card with lesser MV; cast it free or (discover) put it in hand; rest on the bottom at random
      const ck = `dv:${key}`; const k = amt(g, ctx, e.n);
      if (!(ck in ctx.ans)) { const seen: Card[] = []; let hit: Card | undefined;
        while (P.library.length) { const c = P.library.pop()!; if (!isType(c, 'Land') && (e.kind === 'cascade' ? cmc(def(c)) < k : cmc(def(c)) <= k)) { hit = c; P.exile.push(c); break; } seen.push(c); }
        shuffle(g, seen); P.library.unshift(...seen);
        log(g, `${P.name} ${e.kind === 'cascade' ? 'cascades' : `discovers ${k}`}: ${seen.length} card(s) to the bottom${hit ? `, hits ${nm(hit)}` : ''}.`); ctx.ans[ck] = hit ? hit.uid : -1; }
      const hit = P.exile.find(x => x.uid === ctx.ans[ck]);
      const cast = !!hit && castNowStep(g, ctx, `${key}:cast`, me, hit, true);
      if (hit && !cast && P.exile.includes(hit)) { P.exile = P.exile.filter(x => x !== hit); if (e.kind === 'cascade') P.library.unshift(hit); else { P.hand.push(hit); log(g, `${P.name} puts ${nm(hit)} into their hand.`); } }
      break; }
    case 'arcaneDraws': { const cp = (ctx as unknown as { counteredCtl?: number }).counteredCtl;
      if (e.kind === 'you') (g.delayed ??= []).push({ at: 'upkeep', label: 'Arcane Denial: you draw a card', effects: [{ op: 'draw', n: 1 }], turnAfter: g.turn, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid });
      if (e.kind === 'ctl' && cp !== undefined) (g.delayed ??= []).push({ at: 'upkeep', label: 'Arcane Denial: may draw up to two cards', effects: [{ op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }, { op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], turnAfter: g.turn, controller: cp, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid });
      break; }
    case 'mayCastFree': for (const c of who()) { const l = locate(g, c.uid); if (l?.zone === 'exile') { c.mayPlay = g.turn; c.mayFree = g.turn; } } if (who().length) log(g, `${P.name} may cast ${who().map(nm).join(', ')} without paying their mana costs this turn.`); break;
    case 'exileLinkTok': { // Ugin, the Ineffable: exile top face down, create a token; when it leaves, the card goes to hand
      const ck = `c:${key}`; if (!(ck in ctx.ans)) { const c = P.library.pop(); if (c) { c.faceDown = true; c.fdSeen = [me]; P.exile.push(c); } ctx.ans[ck] = c ? c.uid : -1; log(g, `${P.name} exiles the top card of their library face down.`); }
      const tok = createToken(g, me, e.tok!); ctx.created.push(tok); if ((ctx.ans[ck] as number) >= 0) tok.linkRet = ctx.ans[ck] as number; log(g, `${P.name} creates a ${e.tok!.name} token.`); break; }
    case 'linkHand': { const l = locate(g, amt(g, ctx, e.n)); if (l && l.zone === 'exile') { l.p.exile = l.p.exile.filter(x => x !== l.c); delete l.c.faceDown; l.p.hand.push(l.c); log(g, `${l.p.name} puts the exiled card into their hand.`); } break; }
    case 'poisonTo': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if ((q.poison ?? 0) < k) { q.poison = k; log(g, `${q.name} now has ${k} poison counters.`); } } break; }
    case 'poison': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; addPlayerCounters(g, q.id, 'poison', k, ctx?.item.controller ?? q.id); log(g, `${q.name} gets ${k} poison counter${k > 1 ? 's' : ''} (${q.poison}).`); } break; }
    case 'exchange': { const a = onBf(g, who())[0]; const b = onBf(g, refCards(g, ctx, e.other))[0]; if (!a || !b) { log(g, `${srcName}: the exchange doesn't happen (a target is gone).`); break; }
      const ca = ctl(a), cb = ctl(b); if (ca === cb) break; changeControl(g, a, cb); changeControl(g, b, ca); break; }
    case 'keepOneEach': { // for each player, you choose a creature they control; they sacrifice the rest
      const keep = new Set<number>();
      for (const q of alive(g)) { const cands = q.battlefield.filter(c => matches(g, c, e.f, me)); if (!cands.length) continue;
        const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, `${key}:${q.id}`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose a ${e.text ?? 'creature'} ${q.id === me ? 'you control' : q.name + ' controls'} to keep.` }); keep.add(a[0]); }
      const dk = `done:${key}:sac`; if (!ctx.ans[dk]) { ctx.ans[dk] = true; for (const q of alive(g)) for (const c of [...q.battlefield]) if (matches(g, c, e.f, me) && !keep.has(c.uid)) { ctx.chosen.push(c); sacrifice(g, c); } log(g, `Each player sacrifices all ${e.text ?? 'creature'}s not chosen.`); }
      break; }
    case 'repeatWhile': { // Grist: do sub; if a matching card was milled, do rt and repeat
      for (let j = 0; j < 60; j++) { const before = ctx.chosen.length; const jk = `${key}.${j}`; runSub(g, ctx, e.sub, jk); const milled = ctx.chosen.slice(before);
        if (!milled.some(c => matches(g, c, e.f, me))) break; runSub(g, ctx, e.rt?.effects, `${jk}r`); }
      break; }
    case 'delayRet': for (const c of who()) addDelayed(g, ctx, { at: 'endStep', label: `return ${nm(c)} to the battlefield`, effects: [{ op: 'ret', who: `uid:${c.uid}`, dest: 'battlefield', zone: e.zone ?? 'graveyard', ctl: e.ctl }] }); break;
    case 'addManaOne': { const k = n(); const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: COLORS, text: `Choose a color: add ${k} mana of that color.` }); for (let i = 0; i < k; i++) P.pool.push(col); log(g, `${P.name} adds ${k} {${col}}.`); break; }
    case 'doubleCtr': once('x', () => { for (const c of onBf(g, who())) { const ctrs = c.counters; if (!ctrs) continue; for (const k of Object.keys(ctrs)) if (ctrs[k] > 0) addCounters(g, c, k, ctrs[k]); log(g, `${P.name} doubles the counters on ${nm(c)}.`); } }); break;
    case 'assimilate': once('x', () => {
      const cs = (e.who ? who() : ctx.chosen).filter(c => !!c);
      const pick = e.kind === 'one' && cs.length > 1 ? (() => { const u = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'exile', text: `${srcName}: assimilate a creature card.` })[0]; return cs.filter(c => c.uid === u); })() : cs;
      for (const c of pick) assimilateCard(g, c, me, ctx.item.sourceUid);
    }); break;
    case 'putBackExBy': once('x', () => {
      const keep = new Set((e.who ? who() : ctx.chosen).map(c => c.uid));
      for (const q of g.players) {
        const back = q.exile.filter(c => c.exBy === ctx.item.sourceUid && !keep.has(c.uid));
        q.exile = q.exile.filter(c => !back.includes(c));
        for (const c of back) delete c.exBy;
        // random order
        for (let i = back.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [back[i], back[j]] = [back[j], back[i]]; }
        q.library.unshift(...back);
        if (back.length) log(g, `${q.name} puts ${back.length} card${back.length > 1 ? 's' : ''} on the bottom of their library in a random order.`);
      }
    }); break;
    case 'assimilateExBy': {
      const cs = g.players.flatMap(q => q.exile).filter(c => c.exBy === ctx.item.sourceUid && isType(c, 'Creature'));
      if (!cs.length) break;
      const u = cs.length === 1 ? cs[0].uid : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'exile', text: `${srcName}: assimilate a creature card exiled with it.` })[0];
      const c = cs.find(x => x.uid === u); if (c) { delete c.exBy; once('x', () => assimilateCard(g, c, me, ctx.item.sourceUid)); }
      break;
    }
    case 'assimilateBlink': once('x', () => {
      const src = findCard(g, ctx.item.sourceUid);
      const c = g.players.flatMap(q => q.battlefield).find(x => x.assimBy === ctx.item.sourceUid) ?? g.players.flatMap(q => [...q.battlefield, ...q.exile, ...q.graveyard]).find(x => x.assimBy === ctx.item.sourceUid);
      if (!c) return;
      const owner = c.realOwner ?? c.owner;
      delete c.assimBy;
      if (g.ces) g.ces = g.ces.filter(x => !(x.uid === c.uid && x.setCSub?.includes('Borg')));
      exileCard(g, c);
      if (locate(g, c.uid)?.zone === 'exile' || locate(g, c.uid)) moveCard(g, c, 'battlefield', { ctl: owner });
      log(g, `${nm(c)} is exiled and returned to the battlefield under ${g.players[owner].name}'s control.`);
    }); break;
    case 'delayExile': once('x', () => {
      const at = e.kind === 'combat' ? 'endCombat' : 'endStep';
      for (const c of (e.who === 'created' ? ctx.created : who())) addDelayed(g, ctx, { at: at as 'endStep', label: `exile ${nm(c)}`, effects: [{ op: 'exileUid', n: c.uid }] });
    }); break;
    case 'echoEons': once('x', () => {
      for (const q of alive(g)) {
        const n = [...q.hand, ...q.graveyard];
        q.hand = []; q.graveyard = []; q.library.push(...n); shuffle(g, q.library);
        draw(g, q.id, 7);
        log(g, `${q.name} shuffles their hand and graveyard into their library and draws seven cards.`);
      }
    }); break;
    case 'thirst': {
      const arts = P.hand.filter(c => isType(c, 'Artifact'));
      if (arts.length) {
        const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: P.hand, min: 1, max: 1, zone: 'hand', text: `${srcName}: discard an artifact card, or two cards.` });
        const c = P.hand.find(x => x.uid === a[0]);
        if (c && isType(c, 'Artifact')) { discardCard(g, c); break; }
      }
      const pick = P.hand.length <= 2 ? [...P.hand] : (() => { const a = ask<number[]>(g, ctx, key + '2', { pid: me, kind: 'pick', cards: P.hand, min: 2, max: 2, zone: 'hand', text: `${srcName}: discard two cards.` }); return a.map(u => P.hand.find(x => x.uid === u)!).filter(Boolean); })();
      for (const c of pick) discardCard(g, c);
      break;
    }
    case 'watchCombatUntap': (g.delayed ??= []).push({ at: 'beginCombat', turnAfter: g.turn, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'untap creatures that attacked this turn', effects: [{ op: 'untap', who: { all: { types: ['Creature'], ctrl: 'you', attackedT: true } } }] }); break;
    case 'enterCopy': {
      const s = ctx.item.card; if (!s || s.origId) break;
      const pool = e.zone === 'graveyard' ? g.players.flatMap(q => q.graveyard) : g.players.flatMap(q => q.battlefield);
      const cands = pool.filter(c => c !== s && matches(g, c, e.f ?? { types: ['Creature'] }, me, s.uid));
      if (!cands.length) break;
      const min = e.may === false ? 1 : 0;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min, max: 1, zone: e.zone === 'graveyard' ? 'graveyard' : 'battlefield', text: `${srcName}: ${min === 0 ? 'you may have it be a copy of' : 'choose'} one of these cards.` });
      const t = cands.find(c => c.uid === a[0]); if (!t) break;
      once('x', () => {
        becomeCopy(g, s, t, e.except ?? {});
        if (e.tapped) s.enterTapped = true;
      }); break; }
    case 'becomesCopy': {
      const who = onBf(g, refCards(g, ctx, e.who ?? 'self'));
      const t = (e.other ? [...onBf(g, refCards(g, ctx, e.other)), ...refCards(g, ctx, e.other)] : onBf(g, refCards(g, ctx, 't0')))[0];
      if (!t || !who.length) break;
      once('x', () => { for (const c of who) becomeCopy(g, c, t, { ...(e.except ?? {}), eot: e.eot }); });
      break; }
    case 'delayEoc': once('x', () => addDelayed(g, ctx, { at: 'endCombat', label: e.text ?? 'at end of combat', effects: e.sub ?? [] })); break;
    case 'protAll': { P.protAll = true; log(g, `Until ${P.name}'s next turn, they have protection from everything.`); break; }
    case 'windfall': {
      let mx = 0;
      for (const q of g.players) { if (q.lost) continue; mx = Math.max(mx, q.hand.length); const cs = [...q.hand]; for (const c of cs) discardCard(g, c); }
      for (const q of g.players) if (!q.lost) draw(g, q.id, mx);
      log(g, `Each player discards their hand and draws ${mx}.`);
      break;
    }
    case 'tokenOr': {
      const treasure = ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: create a Treasure token? (No: Food)` });
      const tok: TokenSpec = treasure ? { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } : (e.tok ?? { name: 'Food', colors: [], types: ['Artifact'], preset: 'Food' });
      exec(g, ctx, { op: 'token', n: e.n ?? 1, pl: e.pl ?? 'you', tok }, key + 't');
      break;
    }
    case 'delayMain': {
      const mv = amt(g, ctx, (e.sub ?? []).find(s => s.op === 'addMana')?.n) || (ctx.ans['t0mv'] as number) || 0;
      const sub = (e.sub ?? []).map(fx => fx.op === 'addMana' ? { ...fx, n: mv || (typeof fx.n === 'number' ? fx.n : 0) } : fx);
      const thisTurn = g.active === me && ['untap', 'upkeep', 'draw', 'main1'].includes(g.step);
      (g.delayed ??= []).push({ at: 'main', pid: me, turnAfter: thisTurn ? g.turn - 1 : g.turn, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: e.text ?? `${srcName} — add mana at your next main phase`, effects: sub });
      log(g, `At the beginning of ${P.name}'s next main phase, they add mana.`);
      break;
    }
    case 'gainAbil': {
      const gr = e.ce?.grant; if (!gr) break;
      for (const c of onBf(g, who())) { (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: e.until ?? 'perm', by: me, grant: gr }); log(g, `${nm(c)} gains an ability${e.until === 'eot' ? ' until end of turn' : e.until === 'yourNext' ? ' until your next turn' : ''}.`); }
      layer(g); break;
    }
    case 'maySearch': {
      exec(g, ctx, { ...e, op: 'search' }, key);
      break;
    }
    case 'retarget': {
      const it = g.stack.find(s => s.id === ctx.item.targets?.[0]?.stack); if (!it) break;
      const ts = it.targets ?? [];
      const idxs = ts.map((t, i) => t ? i : -1).filter(i => i >= 0);
      if (!idxs.length) break; // no targets to change (CR 115.7d)
      for (const i0 of idxs) {
        const slot = it.tslots?.[i0]; if (!slot) continue;
        const cur = ts[i0]!;
        const legal = slotTargets(g, it.controller, slot, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((t, i) => i === i0 ? undefined : t), takenSlots: it.tslots });
        if (!legal.length) continue;
        const same = (t: Target) => t.card === cur.card && t.player === cur.player && t.stack === cur.stack;
        const others = legal.filter(t => !same(t));
        if (!others.length) continue; // current target is the only legal one
        const keyI = `${key}:${i0}`;
        let nt: Target = cur;
        if (others.every(t => t.card !== undefined) && (same(legal[0]) || legal.every(t => t.card !== undefined))) {
          const cards = others.map(t => findCard(g, t.card!) ?? locate(g, t.card!)?.c).filter((c): c is Card => !!c);
          const u = cards.length === 1 ? cards[0].uid : ask<number[]>(g, ctx, keyI, { pid: me, kind: 'pick', cards, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose the new target (it must be different).` })[0];
          nt = { card: u };
        } else if (legal.every(t => t.player !== undefined)) {
          const pid = others.length === 1 ? others[0].player! : ask<number>(g, ctx, keyI, { pid: me, kind: 'player', players: others.map(t => t.player!), text: `${srcName}: choose the new target player (it must be different).` });
          nt = { player: pid };
        } else if (legal.every(t => t.stack !== undefined)) {
          if (others.length === 1) nt = others[0];
        } else {
          const cards = legal.filter(t => t.card !== undefined).map(t => findCard(g, t.card!) ?? locate(g, t.card!)?.c).filter((c): c is Card => !!c);
          const asPlayer = legal.some(t => t.player !== undefined) && ask<boolean>(g, ctx, keyI + ':pl', { pid: me, kind: 'may', text: `${srcName}: change the target to a player? (No: choose a permanent.)` });
          if (asPlayer) { const ps = legal.filter(t => t.player !== undefined).map(t => t.player!); const pid = ps.length === 1 ? ps[0] : ask<number>(g, ctx, keyI + ':p', { pid: me, kind: 'player', players: ps, text: `${srcName}: choose the new target player.` }); nt = { player: pid }; }
          else if (cards.length) { const u = cards.length === 1 ? cards[0].uid : ask<number[]>(g, ctx, keyI, { pid: me, kind: 'pick', cards, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose the new target.` })[0]; nt = { card: u }; }
        }
        it.targets![i0] = nt;
        if (!same(nt)) log(g, `${srcName} changes the target to ${describeTarget(g, nt)}.`);
      }
      it.target = it.targets!.find(Boolean);
      break;
    }
    case 'commandeer': {
      const tid = ctx.item.targets?.find(t => t?.stack !== undefined)?.stack; const it = g.stack.find(s => s.id === tid);
      if (!it || it.kind !== 'spell' || !it.card || isType(it.card, 'Creature')) break;
      it.controller = me; log(g, `${P.name} gains control of ${it.label}.`);
      const slots = it.tslots ?? []; const ts = it.targets ?? [];
      for (let i = 0; i < slots.length; i++) {
        if (!ts[i] || !slots[i]) continue;
        const legal = slotTargets(g, me, slots[i], { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid });
        const others = legal.filter(t => t.card !== ts[i]!.card || t.player !== ts[i]!.player || t.stack !== ts[i]!.stack);
        if (!others.length || !ask<boolean>(g, ctx, `${key}:new:${i}`, { pid: me, kind: 'may', text: `${srcName}: choose a new target for ${it.label}?` })) continue;
        const cards = others.filter(t => t.card !== undefined).map(t => findCard(g, t.card!) ?? locate(g, t.card!)?.c).filter((x): x is Card => !!x);
        const players = others.filter(t => t.player !== undefined).map(t => t.player!);
        const nt: Target = players.length && !cards.length
          ? { player: players.length === 1 ? players[0] : ask<number>(g, ctx, `${key}:p:${i}`, { pid: me, kind: 'player', players, text: `${srcName}: choose the new target player.` }) }
          : { card: cards.length === 1 ? cards[0].uid : ask<number[]>(g, ctx, `${key}:c:${i}`, { pid: me, kind: 'pick', cards, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose the new target.` })[0] };
        it.targets![i] = nt; it.target = it.targets!.find(Boolean); log(g, `${srcName} changes a target to ${describeTarget(g, nt)}.`);
      }
      break;
    }
    case 'silence': P.silenceT = g.turn; log(g, `${P.name}'s opponents can't cast spells this turn.`); break;
    case 'nextUnc': P.nextUncT = g.turn; log(g, `The next spell ${P.name} casts this turn can't be countered.`); break;
    case 'loseKwUntil': {
      const cs = e.who === 'opps' ? opponents(g, me).flatMap(q => q.battlefield) : onBf(g, who());
      for (const c of cs) c.loseKwT = { kws: [...new Set([...(c.loseKwT?.t === g.turn ? c.loseKwT.kws : []), ...(e.kw ?? [])])], t: g.turn };
      if (cs.length) log(g, `${cs.length} permanent${cs.length === 1 ? '' : 's'} lose ${(e.kw ?? []).join(', ')} until end of turn.`);
      layer(g); break;
    }
    case 'pactPay': {
      if (e.kind !== 'now') {
        addDelayed(g, ctx, { at: 'upkeep', pid: me, label: `pay ${e.text} or lose the game`, effects: [{ op: 'pactPay', text: e.text, kind: 'now' }] });
        log(g, `At the beginning of ${P.name}'s next upkeep, they will pay ${e.text} or lose the game.`);
        break;
      }
      const cost: Cost = { generic: 0 };
      const raw = (e.text ?? '').toUpperCase();
      for (const [, s0] of raw.matchAll(/\{([^}]+)\}/g)) {
        const s = s0.toUpperCase();
        if (/^\d+$/.test(s)) cost.generic += +s;
        else if (s === 'W') cost.W = (cost.W ?? 0) + 1;
        else if (s === 'U') cost.U = (cost.U ?? 0) + 1;
        else if (s === 'B') cost.B = (cost.B ?? 0) + 1;
        else if (s === 'R') cost.R = (cost.R ?? 0) + 1;
        else if (s === 'G') cost.G = (cost.G ?? 0) + 1;
        else if (s === 'C') cost.C = (cost.C ?? 0) + 1;
      }
      const can = !!planPayment(P, cost);
      const payIt = can && (!P.human || ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: pay ${e.text}? If you don't, you lose the game.` }));
      if (payIt && pay(g, P, cost)) log(g, `${P.name} pays ${e.text}.`);
      else { log(g, `${P.name} doesn't pay ${e.text} and loses the game.`); lose(g, P, srcName); }
      break;
    }
    case 'retAsEnch': {
      const c = ctx.item.evCard ?? findCard(g, ctx.item.sourceUid);
      if (!c) break;
      const loc = locate(g, c.uid);
      if (!loc || loc.zone !== 'graveyard') break;
      c.asEnch = true;
      moveCard(g, c, 'battlefield', { ctl: c.owner });
      log(g, `${nm(c)} returns to the battlefield as an enchantment.`);
      break;
    }
    case 'protChoice': {
      const c = onBf(g, who())[0] ?? tc;
      if (!c) break;
      const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: [...COLORS], text: `${srcName}: choose a color. ${nm(c)} gains protection from that color until end of turn.` }) as import('./types').Color;
      c.chosenColor = col;
      c.kw = [...(c.kw ?? []), 'protection from chosen'];
      log(g, `${nm(c)} gains protection from ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as const)[col]} until end of turn.`);
      break;
    }
    case 'script': scriptOp(g, ctx, e, key); break;
    case 'watch': for (const c of onBf(g, who())) (g.watch ??= []).push({ uid: c.uid, ev: e.kind!, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: e.text ?? 'trigger', effects: e.sub ?? [], until: (e.until as Watch['until']) ?? 'eot', by: me }); break;
    case 'sacThis': { const s = findCard(g, ctx.item.sourceUid); if (s) { log(g, `${P.name} sacrifices ${nm(s)}.`); sacrifice(g, s); } break; }
  }
}
/** Card-specific resolution steps (src/engine/scripts.ts maps exact Oracle lines to these). Each must be replay-safe: state changes happen once, guarded by ctx.ans keys, before or after any ask(). */
function scriptOp(g: Game, ctx: ResCtx, e: Effect, key: string): void {
  const me = ctx.item.controller; const P = g.players[me]; const srcName = CARDS[ctx.item.sourceId]?.name ?? '';
  const once = (k: string, f: () => void) => { const dk = `once:${key}:${k}`; if (ctx.ans[dk]) return; f(); ctx.ans[dk] = true; };
  if (runFrc(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runTrek(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runSoc(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runFic(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runEcc(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runEoc(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runFdc(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runB3(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  if (runB4(e.kind, { g, ctx, e, key, me, P, srcName, once, ask: (k, d) => ask(g, ctx, k, d as never) })) return;
  switch (e.kind) {
    case 'retarget': exec(g, ctx, { ...e, op: 'retarget' }, key); break;
    case 'commandeer': exec(g, ctx, { ...e, op: 'commandeer' }, key); break;
    case 'selfAway': ctx.item.awayTo = e.dest as 'bottom' | 'exile'; break;
    case 'cutDeal': once('d', () => { let k = 0; for (const o of opponents(g, me)) { if (o.library.length) { draw(g, o.id, 1); k++; log(g, `${o.name} draws a card.`); } } if (k) { draw(g, me, k); log(g, `${P.name} draws ${k} card${k > 1 ? 's' : ''}.`); } }); break;
    case 'frogs': once('x', () => { for (const c of onBf(g, refCards(g, ctx, 'tr:0-2'))) { const pid = ctl(c); exileCard(g, c); draw(g, pid, 1); log(g, `${g.players[pid].name} draws a card.`); } }); break;
    case 'avenge': once('x', () => { const all = g.players.flatMap(q => q.battlefield.filter(c => isType(c, 'Creature'))); for (const c of all) destroy(g, c); const k = all.filter(c => !findCard(g, c.uid)).length; gainLife(g, me, k); log(g, `${P.name} gains ${k} life.`); }); break;
    case 'retHero': once('x', () => { const c = refCards(g, ctx, 't0')[0]; if (!c || locate(g, c.uid)?.zone !== 'graveyard') return; moveCard(g, c, 'battlefield', { ctl: me }); if (findCard(g, c.uid) && isTypeOrSub(def(c), 'Hero')) { addCounters(g, c, '+1/+1', e.n as number); log(g, `${nm(c)} enters with ${e.n} additional +1/+1 counter${e.n === 1 ? '' : 's'}.`); } }); break;
    case 'westCoast': { const x = ctx.item.x ?? 0; once('d', () => { draw(g, me, x); log(g, `${P.name} draws ${x} card${x === 1 ? '' : 's'}.`); }); if (x < 5) break;
      const cands = P.hand.filter(c => isTypeOrSub(def(c), 'Hero') && !isType(c, 'Land')); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key + 'p', { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'hand', text: `${srcName}: you may cast a Hero spell from your hand without paying its mana cost.` });
      const c = cands.find(y => y.uid === a[0]); if (c) castNowStep(g, ctx, key + 'c', me, c, true); break; }
    case 'chaosWarp': once('x', () => { const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c) return; const o = g.players[c.realOwner ?? c.owner]; moveCard(g, c, 'top', { quiet: true }); const i = o.library.indexOf(c); if (i >= 0) { o.library.splice(i, 1); o.library.push(c); } shuffle(g, o.library); log(g, `${nm(c)} is shuffled into ${o.name}'s library.`); const t = o.library[o.library.length - 1]; if (!t) return; log(g, `${o.name} reveals ${nm(t)}.`); if (isPermanentCard(def(t))) moveCard(g, t, 'battlefield', { ctl: o.id }); }); break;
    case 'nyami': { const t = P.library[P.library.length - 1]; if (!t) break; const k0 = `u:${key}`; if (!(k0 in ctx.ans)) ctx.ans[k0] = t.uid; const c = P.library.find(y => y.uid === ctx.ans[k0]); if (!c) break;
      const put = isPermanentCard(def(c)) && ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: put ${nm(c)} onto the battlefield? (otherwise it goes to your hand)` });
      once('m', () => moveCard(g, c, put ? 'battlefield' : 'hand', { ctl: me })); break; }
    case 'genesis': case 'expressive': case 'wakanda': { const N = e.kind === 'genesis' ? 5 : e.kind === 'expressive' ? 3 : 6; const k0 = `u:${key}`; if (!(k0 in ctx.ans)) ctx.ans[k0] = P.library.slice(-N).map(c => c.uid);
      const cs = () => (ctx.ans[k0] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      if (e.kind === 'genesis') { const perm = cs().filter(c => isPermanentCard(def(c))); const a = perm.length ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: perm, min: 0, max: perm.length, zone: 'library', text: `${srcName}: put any number of permanent cards onto the battlefield; the rest go to your hand.` }) : [];
        once('m', () => { for (const c of cs()) moveCard(g, c, a.includes(c.uid) ? 'battlefield' : 'hand', { ctl: me }); }); break; }
      if (e.kind === 'expressive') { const all = cs(); if (!all.length) break; const h = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: all, min: 1, max: 1, zone: 'library', text: `${srcName}: put one into your hand.` });
        const r1 = all.filter(c => c.uid !== h[0]); const b = r1.length ? ask<number[]>(g, ctx, key + 'b', { pid: me, kind: 'pick', cards: r1, min: 1, max: 1, zone: 'library', text: `${srcName}: put one on the bottom of your library (the last is exiled; you may play it this turn).` }) : [];
        once('m', () => { for (const c of all) { if (c.uid === h[0]) moveCard(g, c, 'hand'); else if (c.uid === b[0]) moveCard(g, c, 'bottom'); else { moveCard(g, c, 'exile'); c.mayPlay = g.turn; } } }); break; }
      const all = cs(); const perm = all.filter(c => isPermanentCard(def(c)));
      const a = perm.length ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: perm, min: 0, max: 1, zone: 'library', text: `${srcName}: put a permanent card onto the battlefield with an indestructible counter.` }) : [];
      const r = perm.filter(c => c.uid !== a[0]); const b = r.length ? ask<number[]>(g, ctx, key + 'b', { pid: me, kind: 'pick', cards: r, min: 0, max: 1, zone: 'library', text: `${srcName}: you may put a permanent card into your hand.` }) : [];
      once('m', () => { for (const c of all) { if (c.uid === a[0]) { moveCard(g, c, 'battlefield', { ctl: me }); if (findCard(g, c.uid)) addCounters(g, c, 'indestructible', 1); } else moveCard(g, c, c.uid === b[0] ? 'hand' : 'graveyard'); } }); break; }
    case 'tchaka': { const cands = ctx.chosen.filter(c => locate(g, c.uid)?.zone === 'graveyard' && (isType(c, 'Artifact') || isType(c, 'Land'))); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'graveyard', text: `${srcName}: you may put an artifact or land card from among them into your hand.` });
      const c = cands.find(y => y.uid === a[0]); if (c) once('m', () => moveCard(g, c, 'hand')); break; }
    case 'titan': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const st = subtypes(def(s)); const all = hasKw(s, 'changeling') ? null : st;
      const k = P.battlefield.filter(c => c !== s && isType(c, 'Creature') && (all === null || hasKw(c, 'changeling') || all.some(t => isTypeOrSub(def(c), t)))).length; if (!k) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: draw ${k} card${k > 1 ? 's' : ''}, then discard a card?` })) break;
      once('d', () => { draw(g, me, k); log(g, `${P.name} draws ${k}.`); }); runSub(g, ctx, [{ op: 'discard', n: 1, pl: 'you' }], key + 'x'); break; }
    case 'villain': { const vp = ctx.item.event?.player; if (vp === undefined) break; const V = g.players[vp]; const nt = V.battlefield.filter(c => isType(c, 'Creature') && !c.token);
      const sac = nt.length > 0 && ask<boolean>(g, ctx, key, { pid: vp, kind: 'may', text: `${srcName}: villainous choice — sacrifice a nontoken creature? (otherwise you lose 2 life and ${P.name} draws two cards)` });
      if (sac) { const a = ask<number[]>(g, ctx, key + 's', { pid: vp, kind: 'pick', cards: nt, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a nontoken creature.' }); const c = nt.find(y => y.uid === a[0]); if (c) once('s', () => sacrifice(g, c)); }
      else once('l', () => { loseLife(g, vp, 2); draw(g, me, 2); log(g, `${V.name} loses 2 life; ${P.name} draws two cards.`); }); break; }
    case 'namor': { const s = findCard(g, ctx.item.sourceUid); if (!s || s.attacking === undefined) break; for (const c of P.battlefield) if (c !== s && c.attacking === s.attacking) c.pp += 2; log(g, `Other creatures attacking ${g.players[s.attacking].name} get +2/+0.`); break; }
    case 'alicia': once('x', () => { for (const q of g.players) for (const c of [...q.battlefield]) if (isType(c, 'Creature') && c.realOwner !== undefined && !g.players[c.realOwner].lost) changeControl(g, c, c.realOwner); g.steals = (g.steals ?? []).filter(s => findCard(g, s.uid) && ctl(findCard(g, s.uid)!) !== s.back); }); break;
    case 'discExile': { const c = ctx.item.evCard; if (!c || locate(g, c.uid)?.zone !== 'graveyard') break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile ${nm(c)} from your graveyard; you may play it ${e.until === 'yourNext' ? 'until the end of your next turn' : 'this turn'}?` })) break;
      once('x', () => { moveCard(g, c, 'exile'); const al = g.players.filter(q => !q.lost).map(q => q.id); const i = al.indexOf(me), j = al.indexOf(g.active); const k = i === j ? al.length : (i - j + al.length) % al.length; c.mayPlay = e.until === 'yourNext' ? g.turn + k : g.turn; }); break; }
    case 'glorious': { const s = findCard(g, ctx.item.sourceUid); const k0 = `u:${key}`;
      if (!(k0 in ctx.ans)) { if (!s) { ctx.ans[k0] = []; break; } sacrifice(g, s); const top = P.library.slice(-4); for (const c of top) moveCard(g, c, 'exile'); log(g, `${P.name} exiles the top four cards.`); ctx.ans[k0] = top.map(c => c.uid); }
      const ids = ctx.ans[k0] as number[]; for (let i = 0; i < ids.length; i++) { const c = P.exile.find(y => y.uid === ids[i]); if (c && !isType(c, 'Land')) castNowStep(g, ctx, `${key}:${i}`, me, c, true); }
      once('h', () => { for (const u of ids) { const c = P.exile.find(y => y.uid === u); if (c) moveCard(g, c, 'hand'); } }); break; }
    case 'photon': { const k0 = `n:${key}`; if (!(k0 in ctx.ans)) ctx.ans[k0] = ctx.item.event?.amount ?? 0; const n0 = ctx.ans[k0] as number; if (!n0) break;
      const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: COLORS, text: `${srcName}: add ${n0} mana of any one color (kept until end of turn).` });
      once('m', () => { for (let i = 0; i < n0; i++) P.pool.push(`${col}@keep`); P.keepT = g.turn; log(g, `${P.name} adds ${n0} {${col}} (kept until end of turn).`); }); break; }
    case 'jail': once('x', () => { const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c) return; exileCard(g, c); if (locate(g, c.uid)?.zone === 'exile') (g.jail ??= []).push({ uid: c.uid, by: me }); }); break;
    case 'torch': once('x', () => { const v = ctx.item.event?.player; const k = ctx.item.event?.amount ?? 0; if (v === undefined || !k || !opponents(g, me).some(o => o.id === v)) return; for (const o of opponents(g, me)) if (o.id !== v) { dealDamage(g, ctx.item.sourceId, findCard(g, ctx.item.sourceUid), { player: o.id }, k); } }); break;
    case 'sheHulk': once('x', () => { const c = ctx.item.evCard && findCard(g, ctx.item.evCard.uid); if (!c) return; const k = (c.blockedBy ?? []).filter(u => findCard(g, u)).length; if (k) addCounters(g, c, '+1/+1', k); }); break;
    case 'copyCtrs': once('x', () => { const s = findCard(g, ctx.item.sourceUid); const kd = ctx.item.event?.kind; const k = ctx.item.event?.amount ?? 0; if (s && kd && k) addCounters(g, s, kd, k); }); break;
    case 'gySelf': once('x', () => { const s = locate(g, ctx.item.sourceUid); if (!s || s.zone !== 'graveyard') return; if (e.dest === 'hand') { moveCard(g, s.c, 'hand'); log(g, `${nm(s.c)} returns to ${P.name}'s hand.`); return; }
      const cm = P.battlefield.find(x => x.attacking !== undefined && isCommander(g, x) && x.owner === me); moveCard(g, s.c, 'battlefield', { ctl: me }); const c = findCard(g, s.c.uid); if (c) { c.tapped = true; if (cm) c.attacking = cm.attacking; log(g, `${nm(c)} returns tapped and attacking.`); } }); break;
    case 'throne': once('x', () => { if (P.battlefield.some(x => isCommander(g, x) && x.owner === me)) becomeMonarch(g, me); }); break;
    case 'typhoid': { const L = ['Mary — create a Treasure token', 'Typhoid — draw a card', 'Bloody Mary — each opponent loses 2 life and you gain 2 life']; const k0 = `r:${key}`;
      if (!(k0 in ctx.ans)) ctx.ans[k0] = P.discT === g.turn ? -1 : Math.floor(rand(g) * 3);
      let m = ctx.ans[k0] as number; if (m < 0) m = L.indexOf(ask<string>(g, ctx, key, { pid: me, kind: 'color', options: L, text: `${srcName}: you discarded a card this turn — choose one.` }));
      else once('l', () => log(g, `${srcName}: randomly chose ${L[m]}.`));
      runSub(g, ctx, [[{ op: 'token', n: 1, tok: { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } } as Effect], [{ op: 'draw', n: 1 } as Effect], [{ op: 'lose', n: 2, pl: 'opps' } as Effect, { op: 'gain', n: 2, pl: 'you' } as Effect]][m], key + 's'); break; }
    case 'kimoyo': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const L = ['AV Bead — draw a card', 'Communication Bead — two 1/1 Soldiers', 'Prime Bead — gain 3 life, blink'];
      const used = (s.chosenModes ??= []); const opts = L.filter((_, i) => !used.includes(i)); if (!opts.length) break;
      const m = L.indexOf(opts.length === 1 ? opts[0] : ask<string>(g, ctx, key, { pid: me, kind: 'color', options: opts, text: `${srcName}: choose one that hasn't been chosen.` }));
      once('u', () => used.push(m));
      if (m === 0) runSub(g, ctx, [{ op: 'draw', n: 1 }], key + 's'); else if (m === 1) runSub(g, ctx, [{ op: 'token', n: 2, tok: { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] } }], key + 's');
      else once('p', () => { gainLife(g, me, 3); log(g, `${P.name} gains 3 life.`); exileCard(g, s); s.chosenModes = []; if (locate(g, s.uid)?.zone === 'exile') moveCard(g, s, 'battlefield', { ctl: s.owner }); }); break; }
    case 'tragic': { const keep: number[] = [];
      for (const q of g.players.filter(x => !x.lost)) for (const ty of ['Artifact', 'Creature', 'Enchantment', 'Planeswalker']) { const cs = q.battlefield.filter(c => isType(c, ty) && !isType(c, 'Land') && !keep.includes(c.uid)); if (!cs.length) continue;
        const a = cs.length === 1 ? [cs[0].uid] : ask<number[]>(g, ctx, `${key}:${q.id}:${ty}`, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose ${ty === 'Artifact' || ty === 'Enchantment' ? 'an' : 'a'} ${ty.toLowerCase()} ${q.name} keeps.` }); keep.push(a[0]); }
      once('x', () => { for (const q of g.players) for (const c of [...q.battlefield]) if (!isType(c, 'Land') && !keep.includes(c.uid)) sacrifice(g, c); }); break; }
    case 'promise': { const keep: number[] = [];
      for (const q of g.players.filter(x => !x.lost)) { const cs = creatures(q); if (!cs.length) continue; const a = cs.length === 1 ? [cs[0].uid] : ask<number[]>(g, ctx, `${key}:${q.id}`, { pid: q.id, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose a creature to keep (it gets a vow counter); sacrifice the rest.` }); keep.push(a[0]); }
      once('x', () => { for (const q of g.players) for (const c of creatures(q)) { if (keep.includes(c.uid)) { addCounters(g, c, 'vow', 1); c.vowVs = me; } else sacrifice(g, c); } }); break; }
    case 'willie': { const v = ctx.item.event?.player; if (v === undefined || !opponents(g, me).some(o => o.id === v)) break; once('d', () => { draw(g, me, 1); log(g, `${P.name} draws a card.`); });
      if (!ask<boolean>(g, ctx, key, { pid: v, kind: 'may', text: `${srcName}: draw a card? If you do, you can't attack ${P.name} during your next turn.` })) break;
      once('o', () => { draw(g, v, 1); const al = g.players.filter(q => !q.lost).map(q => q.id); const i = al.indexOf(v), j = al.indexOf(g.active); const k = i === j ? al.length : (i - j + al.length) % al.length; (g.players[v].noAtkVs ??= []).push({ pid: me, t: g.turn + k }); log(g, `${g.players[v].name} draws a card and can't attack ${P.name} next turn.`); }); break; }
    case 'surfer': once('x', () => { const v = ctx.item.event?.player; const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (v === undefined || !c) return; const al = g.players.filter(q => !q.lost).map(q => q.id); const i = al.indexOf(me), j = al.indexOf(g.active); const k = i === j ? al.length : (i - j + al.length) % al.length; c.mustAtk = { pid: v, t: g.turn + k }; log(g, `${nm(c)} must attack ${g.players[v].name} each combat until the end of ${P.name}'s next turn.`); }); break;
    case 'galvanic': once('x', () => { (g.nextIS ??= []).push({ pid: me, turn: g.turn, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid }); }); break;
    case 'crucibleMana': { const cols: string[] = []; for (let i = 0; i < 4; i++) cols.push(ask<string>(g, ctx, `${key}:${i}`, { pid: me, kind: 'color', options: COLORS, text: `${srcName}: choose the color of mana ${i + 1} of 4.` })); once('m', () => { P.pool.push(...cols); log(g, `${P.name} adds ${cols.map(c => `{${c}}`).join('')}.`); }); break; }
    case 'copySame': case 'copySpell': case 'copySpellOnce': case 'copySpellCmd': { const sc = ctx.item.evCard; const orig = g.stack.find(s => s.kind === 'spell' && !!s.card && !!sc && s.card.uid === sc.uid); if (!orig || !orig.card) break;
      if (e.kind === 'copySame') { once('c', () => { const card: Card = { ...orig.card!, uid: g.nextUid++, isCopy: true, token: isPermanentCard(def(orig.card!)) ? true : orig.card!.token }; g.stack.push({ ...orig, id: g.nextUid++, controller: me, card, label: `copy of ${orig.label}` }); log(g, `${P.name} copies ${nm(orig.card!)}.`); }); break; }
      if (e.kind === 'copySpellOnce') { const s = findCard(g, ctx.item.sourceUid); if (!s || (s.copyT === g.turn && !ctx.ans[`t:${key}`])) break; if (!ask<boolean>(g, ctx, key + 'm', { pid: me, kind: 'may', text: `${srcName}: copy ${nm(orig.card)}? (only once each turn)` })) break; once('t', () => { s.copyT = g.turn; ctx.ans[`t:${key}`] = true; }); }
      const N = e.kind === 'copySpellCmd' ? P.commanderIds.reduce((s, id) => s + (P.casts[id] ?? 0), 0) : 1;
      for (let i = 0; i < N; i++) {
        const nts = chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, orig);
        once(`c${i}`, () => { const card: Card = { ...orig.card!, uid: g.nextUid++, isCopy: true, token: isPermanentCard(def(orig.card!)) ? true : orig.card!.token }; g.stack.push({ ...orig, id: g.nextUid++, controller: me, card, targets: nts, target: nts.find(Boolean), label: `copy of ${orig.label}` }); log(g, `${P.name} copies ${nm(orig.card!)}.`); });
      } break; }
    case 'copyTrigMay': { const orig = g.stack.find(s => s.inst === e.n && s.kind === 'trigger'); if (!orig) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: copy "${orig.label}"?` })) break;
      const nts = chooseTargetsForCopy(g, ctx, key, me, orig);
      once('c', () => { g.stack.push({ ...orig, id: g.nextUid++, controller: me, targets: nts, target: nts.find(Boolean), inst: undefined, label: `copy of ${orig.label}` }); log(g, `${P.name} copies "${orig.label}".`); }); break; }
    case 'copyTrig': { const t0 = ctx.item.targets?.[0] ?? ctx.item.target; const orig = g.stack.find(s => s.id === t0?.stack && s.kind === 'trigger' && s.controller === me); if (!orig) break;
      for (let i = 0; i < 2; i++) {
        const nts = chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, orig);
        once(`c${i}`, () => { g.stack.push({ ...orig, id: g.nextUid++, targets: nts, target: nts.find(Boolean), label: `copy of ${orig.label}` }); log(g, `${P.name} copies "${orig.label}".`); });
      } break; }
    case 'laser': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s) return; const k = P.discT === g.turn ? P.discN ?? 0 : 0; for (let i = 0; i < k; i++) tokenCopyAtk(g, ctx, me, s, s, { end: 'exile' }); }); break;
    case 'loki': once('x', () => { const s = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0]; if (!t) return; tokenCopyAtk(g, ctx, me, t, s, { addSub: 'Illusion', end: 'sac' }); }); break;
    case 'folkHero': once('x', () => { const sc = ctx.item.evCard; if (!sc) return; const st = subtypes(def(sc)); if (!st.length) return;
      for (const c of P.battlefield) if (c.owner === me && isType(c, 'Creature') && isCommander(g, c) && c.folkT !== g.turn && subtypes(def(c)).some(x => st.includes(x) && !['Equipment', 'Aura'].includes(x))) { c.folkT = g.turn; draw(g, me, 1); log(g, `${nm(c)} (Folk Hero): ${P.name} draws a card.`); } }); break;
    case 'heroic': once('x', () => { const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c) return; g.redirect = { pid: me, uid: c.uid, turn: g.turn }; log(g, `Until end of turn, damage to ${P.name} and their creatures is dealt to ${nm(c)} instead.`);
      (g.watch ??= []).push({ uid: c.uid, ev: 'dies', controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'put its counters on up to one creature you control and draw a card', effects: [{ op: 'script', kind: 'heroicDies' } as Effect], until: 'eot', by: me }); }); break;
    case 'heroicDies': { const dc = ctx.item.evCard; const cs = Object.entries(dc?.lastCtrs ?? dc?.counters ?? {}).filter(([, v]) => v > 0); const cands = creatures(P);
      if (cs.length && cands.length) { const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: put ${nm(dc!)}'s counters on up to one creature you control.` }); once('c', () => { const t = cands.find(x => x.uid === a[0]); if (t) for (const [k, v] of cs) addCounters(g, t, k, v); }); }
      once('d', () => { draw(g, me, 1); log(g, `${P.name} draws a card.`); }); break; }
    case 'archEnter': { const c = ctx.item.card; if (!c) break; const os = opponents(g, me); if (!os.length) break; const nmz = os.map(o => o.name);
      const pick = os.length === 1 ? nmz[0] : P.human ? ask<string>(g, ctx, key, { pid: me, kind: 'color', options: nmz, text: `${srcName}: choose an opponent to enchant.` }) : [...os].sort((a, b) => b.life - a.life)[0].name;
      c.encP = os[Math.max(0, nmz.indexOf(pick))].id; log(g, `${nm(c)} enchants ${pick}.`); break; }
    case 'archAtk': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s || s.encP === undefined || !attackers(g).some(a => a.attacking === s.encP)) return; loseLife(g, s.encP, 2); draw(g, me, 1); gainLife(g, me, 2); log(g, `${g.players[s.encP].name} loses 2 life; ${P.name} draws a card and gains 2 life.`); }); break;
    case 'archMove': { const s = findCard(g, ctx.item.sourceUid); const v = ctx.item.event?.player; if (!s || v === undefined || v === me || s.encP === v || !attackers(g).some(a => a.attacking === me)) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: attach it to ${g.players[v].name}?` })) break; once('x', () => { s.encP = v; log(g, `${nm(s)} now enchants ${g.players[v].name}.`); }); break; }
    case 'blackBolt': { const v = ctx.item.event?.player; if (v === undefined || v === me) break; const cands = g.players[v].battlefield.filter(c => !isType(c, 'Land') && !hasKw(c, 'hexproof') && !hasKw(c, 'shroud')); if (!cands.length) break;
      const a = P.human ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: destroy target nonland permanent ${g.players[v].name} controls.` }) : [[...cands].sort((x, y) => cmc(def(y)) - cmc(def(x)))[0].uid];
      once('x', () => { const t = cands.find(x => x.uid === a[0]); if (t && findCard(g, t.uid)) destroy(g, t); }); break; }
    case 'jewel': once('x', () => { const j = findCard(g, ctx.item.sourceUid); const v = ctx.item.event?.player; if (!j || v === undefined) return; draw(g, v, 3); changeControl(g, j, v); j.tapped = false; log(g, `${g.players[v].name} draws three cards and gains control of ${nm(j)}.`); }); break;
    case 'gogo': {
      const src = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0]; if (!src || !t) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: have it become a copy of ${nm(t)} until end of turn?` })) break;
      once('x', () => {
        becomeCopy(g, src, t, { name: def(src).name.includes('Gogo') ? 'Gogo, Mysterious Mime' : def(src).name, eot: true });
        for (const c of [src, t]) { c.pp = (c.pp ?? 0) + 2; c.kw = [...new Set([...(c.kw ?? []), 'haste', '_mustattack'])]; c.mustAtk = { pid: oppIds(g, me)[0] ?? me, t: g.turn }; }
        log(g, `${nm(src)} and ${nm(t)} get +2/+0, haste, and attack this turn if able.`);
      });
      break;
    }
    case 'grenzo': {
      const v = ctx.item.event?.player; if (v === undefined || v === me) break;
      const opts = ['Goad target creature that player controls', 'Exile the top card of that library; you may cast it this turn (any color of mana)'];
      const pick = P.human ? ask<string>(g, ctx, key + ':m', { pid: me, kind: 'color', options: opts, text: `${srcName}: choose one.` }) : (g.players[v].battlefield.some(c => isType(c, 'Creature')) && g.players[v].battlefield.filter(c => isType(c, 'Creature')).length ? opts[0] : opts[1]);
      if (pick === opts[0]) {
        const cands = g.players[v].battlefield.filter(c => isType(c, 'Creature') && !hasKw(c, 'hexproof') && !hasKw(c, 'shroud') && !(ctl(c) !== me && hasKw(c, 'protection from red') /* loose */));
        if (!cands.length) break;
        const a = P.human ? ask<number[]>(g, ctx, key + ':t', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: goad target creature ${g.players[v].name} controls.` }) : [[...cands].sort((x, y) => power(g, y) - power(g, x))[0].uid];
        once('g', () => { const c = cands.find(x => x.uid === a[0]); if (c) { c.goad = { by: me, turn: g.turn }; log(g, `${nm(c)} is goaded.`); } });
      } else {
        once('e', () => { const c = g.players[v].library.pop(); if (!c) return; P.exile.push(c); Object.assign(c, { mayPlay: g.turn, anyMana: true, playBy: me }); log(g, `${P.name} exiles ${nm(c)} and may cast it this turn (mana of any color).`); });
      }
      break;
    }
    case 'sylvan': {
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: draw two additional cards? If you do, choose two cards drawn this turn and pay 4 life or put each back.` })) break;
      once('d', () => { draw(g, me, 2); log(g, `${P.name} draws two additional cards.`); });
      const drawn = P.hand.filter(c => c.drawnT === g.turn);
      if (!drawn.length) break;
      const pick = drawn.length <= 2 ? drawn.map(c => c.uid) : ask<number[]>(g, ctx, key + ':c', { pid: me, kind: 'pick', cards: drawn, min: 2, max: 2, zone: 'hand', text: `${srcName}: choose two cards drawn this turn.` });
      const chosen = drawn.filter(c => pick.includes(c.uid)).slice(0, 2);
      for (const c of chosen) {
        const pay = P.life >= 4 && (!P.human || ask<boolean>(g, ctx, `${key}:l${c.uid}`, { pid: me, kind: 'may', text: `${srcName}: pay 4 life to keep ${nm(c)}?` }));
        if (pay && P.life >= 4) { loseLife(g, me, 4); log(g, `${P.name} pays 4 life to keep ${nm(c)}.`); }
        else { P.hand = P.hand.filter(x => x !== c); P.library.push(c); log(g, `${P.name} puts ${nm(c)} on top of their library.`); }
      }
      break;
    }
    case 'konrad': {
      const evc = ctx.item.evCard; const typ = ctx.item.event;
      if (ctx.item.trig?.ev === 'enterGy' && evc && (((evc as Card & { fromZone?: string }).fromZone === 'battlefield') || typ?.from === 'battlefield')) break;
      if (ctx.item.trig?.ev === 'leaveGy' && evc && !isType(evc, 'Creature')) break;
      once(`k:${ctx.item.sourceUid}:${evc?.uid ?? 0}:${ctx.item.trig?.ev ?? ''}`, () => {
        const src = findCard(g, ctx.item.sourceUid) ?? evc;
        for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, src, { player: o.id }, 1);
      });
      break;
    }
    case 'etali': once('x', () => {
      const ex: Card[] = [];
      for (const q of g.players.filter(p => !p.lost)) { const c = q.library.pop(); if (!c) continue; P.exile.push(c); c.mayPlay = g.turn; c.mayFree = g.turn; c.playBy = me; ex.push(c); log(g, `${q.name}'s ${nm(c)} is exiled.`); }
      ctx.chosen.push(...ex);
    });
      // may cast any number
      { const cands = ctx.chosen.filter(c => P.exile.includes(c) && !isType(c, 'Land'));
        if (!cands.length) break;
        const pick = P.human ? ask<number[]>(g, ctx, key + ':c', { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'exile', text: `${srcName}: you may cast any number of these spells without paying their mana costs.` }) : cands.filter(c => canCast(g, me, c, { free: true } as never) || true).map(c => c.uid);
        for (const c of cands.filter(x => pick.includes(x.uid))) castNowStep(g, ctx, `${key}:cast${c.uid}`, me, c, true);
      }
      break;
    case 'ragavan': once('x', () => {
      const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
      { const tok = createToken(g, me, TREASURE); ctx.created.push(tok); }
      const v = ctx.item.event?.player; if (v === undefined) return;
      const c = g.players[v].library.pop(); if (!c) return;
      P.exile.push(c); c.mayPlay = g.turn; c.playBy = me; log(g, `${P.name} creates a Treasure and exiles ${nm(c)}. They may cast it this turn.`);
    }); break;
    case 'finale': once('x', () => {
      const x = ctx.item.x ?? 0;
      const cands = [...P.library, ...P.graveyard].filter(c => isType(c, 'Creature') && cmc(def(c)) <= x);
      if (cands.length) {
        const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'library', text: `${srcName}: search your library and/or graveyard for a creature card with mana value ${x} or less.` });
        const c = cands.find(q => q.uid === a[0]);
        if (c) {
          const fromLib = P.library.includes(c);
          moveCard(g, c, 'battlefield', { ctl: me });
          if (fromLib) { shuffle(g, P.library); log(g, `${P.name} shuffles.`); }
        }
      } else { shuffle(g, P.library); }
      emit(g, 'searchLib', { player: me });
      if (x >= 10) for (const c of creatures(P)) { c.pp += x; c.pt += x; c.kw = [...new Set([...(c.kw ?? []), 'haste'])]; }
    }); break;
    case 'ozoGet': once(`o${ctx.item.evCard?.uid}`, () => {
      const ev = ctx.item.evCard; const s = findCard(g, ctx.item.sourceUid); if (!ev || !s) return;
      const ctrs = ev.lastCtrs ?? ev.counters ?? {};
      for (const [k, v] of Object.entries(ctrs)) if (v > 0) addCounters(g, s, k, v);
    }); break;
    case 'ozoMove': {
      const s = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0];
      if (!s || !t || !Object.values(s.counters ?? {}).some(n => n > 0)) break;
      if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: move all counters from it onto ${nm(t)}?` })) break;
      once('m', () => { for (const [k, v] of Object.entries({ ...s.counters })) { if (v > 0) { addCounters(g, t, k, v); s.counters![k] = 0; } } if (s.counters) for (const k of Object.keys(s.counters)) if (!s.counters[k]) delete s.counters[k]; });
      break;
    }
    case 'dauthiPlay': {
      const cands = g.players.flatMap(q => q.exile).filter(c => c.owner !== me && ((c.counters ?? {})['void'] ?? 0) > 0);
      if (!cands.length) break;
      const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'exile', text: `${srcName}: choose an exiled card an opponent owns with a void counter on it.` });
      const c = cands.find(x => x.uid === a[0]); if (!c) break;
      c.mayPlay = g.turn; c.mayFree = g.turn; c.playBy = me; log(g, `${P.name} may play ${nm(c)} this turn without paying its mana cost.`);
      break;
    }
    case 'kutzil': {
      const ev = ctx.item.evCard; if (!ev || power(g, ev) <= (def(ev).power ?? 0)) break;
      once(`kz:${g.step}:${g.turn}`, () => { draw(g, me, 1); log(g, `${P.name} draws a card.`); });
      break;
    }
    case 'livingDeath': once('x', () => {
      const piled: Card[][] = g.players.map(q => [...q.graveyard.filter(c => isType(c, 'Creature'))]);
      for (let i = 0; i < g.players.length; i++) for (const c of piled[i]) moveCard(g, c, 'exile', { quiet: true });
      for (const q of g.players) for (const c of [...q.battlefield.filter(x => isType(x, 'Creature'))]) sacrifice(g, c);
      for (let i = 0; i < g.players.length; i++) for (const c of piled[i]) { const l = locate(g, c.uid); if (l?.zone === 'exile') moveCard(g, c, 'battlefield', { ctl: c.owner }); }
    }); break;
    case 'thassaOracle': once('x', () => {
      const x = devotionTo(g, me, ['U']);
      const size = P.library.length;
      const top = P.library.splice(Math.max(0, P.library.length - x), x).reverse();
      if (!top.length) { if (x >= size) winGame(g, me); return; }
      const a = top.length && P.human ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: top, min: 0, max: 1, zone: 'library', text: `${srcName}: put up to one of these cards on top of your library.` }) : [];
      const keep = top.find(c => a.includes(c.uid));
      const rest = top.filter(c => c !== keep);
      for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      P.library.unshift(...rest);
      if (keep) P.library.push(keep);
      log(g, `${P.name} puts ${rest.length} card${rest.length === 1 ? '' : 's'} on the bottom and ${keep ? nm(keep) + ' on top' : 'none on top'}.`);
      if (x >= size) winGame(g, me);
    }); break;
    case 'entish': once('x', () => {
      const n = creatures(P).some(c => power(g, c) >= 4) ? 3 : 2;
      const cands = P.library.filter(c => isType(c, 'Land') && def(c).basic);
      const pick = cands.slice(0, n);
      // let the player pick
      const a = P.human && cands.length > n ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: n, zone: 'library', text: `${srcName}: search for up to ${n} basic land cards.` }) : pick.map(c => c.uid);
      const cs = cands.filter(c => a.includes(c.uid)).slice(0, n);
      for (const c of cs) moveCard(g, c, 'battlefield', { tapped: true, ctl: me });
      shuffle(g, P.library); log(g, `${P.name} puts ${cs.map(nm).join(', ') || 'no lands'} onto the battlefield tapped and shuffles.`); emit(g, 'searchLib', { player: me });
    }); break;
    case 'zada': {
      const sc = ctx.item.evCard; if (!sc) break;
      const orig = g.stack.find(s => s.kind === 'spell' && !!s.card && s.card.uid === sc.uid); if (!orig || !orig.card) break;
      const src = findCard(g, ctx.item.sourceUid); if (!src) break;
      const ts = (orig.targets ?? (orig.target ? [orig.target] : [])).filter(Boolean);
      if (!ts.length || ts.some(t => t!.card !== src.uid)) break;
      const slots = orig.tslots ?? (orig.targetSpec ? [slotOf(orig.targetSpec)] : []);
      const others = P.battlefield.filter(c => c !== src && isType(c, 'Creature') && slots.every((sl, i) => !ts[i] || validSlot(g, me, { ...sl, opt: false }, { card: c.uid }, { srcId: orig.sourceId, srcUid: orig.sourceUid })));
      for (const c of others) {
        once(`z${c.uid}`, () => {
          const nts = (orig.targets ?? []).map(t => t && t.card !== undefined ? { card: c.uid } as Target : t);
          const card: Card = { ...orig.card!, uid: g.nextUid++, isCopy: true, token: isPermanentCard(def(orig.card!)) ? true : orig.card!.token };
          g.stack.push({ ...orig, id: g.nextUid++, card, targets: nts, target: nts.find(Boolean), label: `copy of ${orig.label}` });
          log(g, `${P.name} copies ${nm(orig.card!)} targeting ${nm(c)} (Zada).`);
        });
      }
      break;
    }
    case 'witch': { const s = findCard(g, ctx.item.sourceUid) ?? locate(g, ctx.item.sourceUid)?.c; if (!s) break;
      once('e', () => { const cs = P.library.splice(Math.max(0, P.library.length - 2), 2); for (const c of cs) { c.exBy = s.uid; P.exile.push(c); } log(g, `${P.name} exiles the top ${cs.length} cards of their library face down.`); });
      const cands = P.exile.filter(x => x.exBy === s.uid && !isType(x, 'Land') && (!isType(x, 'Creature') || subtypes(def(x)).includes('Hero'))); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'exile', text: `${srcName}: you may cast a Hero or noncreature spell from among cards exiled with it without paying its mana cost.` });
      const c = cands.find(x => x.uid === a[0]); if (c) castNowStep(g, ctx, `${key}:cast`, me, c, true); break; }
    case 'gift': once('x', () => { const dc = ctx.item.evCard; if (!dc) return; const l = locate(g, dc.uid); if (!l || l.zone !== 'graveyard') return; moveCard(g, dc, 'battlefield', { ctl: dc.owner }); addDelayed(g, ctx, { at: 'endStep', label: 'return Gift of Immortality attached to that creature', effects: [{ op: 'script', kind: 'giftBack', n: dc.uid } as Effect] }); }); break;
    case 'giftBack': once('x', () => { const l = locate(g, ctx.item.sourceUid); const t = findCard(g, e.n as number); if (!l || l.zone !== 'graveyard' || !t) return; moveCard(g, l.c, 'battlefield'); l.c.attachedTo = t.uid; log(g, `${nm(l.c)} returns attached to ${nm(t)}.`); }); break;
    case 'conduit': { const done = `${key}:cast` in ctx.ans; let c: Card | undefined;
      if (!done) { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (!l || l.zone !== 'graveyard' || (P.spells?.turn === g.turn && P.spells.n > 0)) break; c = l.c; c.mayPlay = g.turn; }
      const cast = done ? !!ctx.ans[`${key}:cast`] : castNowStep(g, ctx, `${key}:cast`, me, c!, false); if (cast) once('n', () => { P.noCastT = g.turn; log(g, `${P.name} can't cast additional spells this turn.`); }); else if (c) delete c.mayPlay; break; }
    case 'thingDbl': { const cands = P.battlefield.filter(x => Object.values(x.counters ?? {}).some(v => v > 0)); if (!cands.length) break;
      const a = P.human ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'battlefield', text: `${srcName}: double the counters on any number of target permanents you control.` }) : cands.filter(x => !Object.keys(x.counters ?? {}).some(k => k === '-1/-1')).map(x => x.uid);
      once('x', () => { for (const c of cands.filter(x => a.includes(x.uid))) for (const [k, v] of Object.entries(c.counters ?? {})) if (v > 0) addCounters(g, c, k, v); }); break; }
    case 'ppack': once('x', () => { const is = P.graveyard.filter(x => isType(x, 'Instant') || isType(x, 'Sorcery')); if (!is.length) return; const c = is[Math.floor(rand(g) * is.length)]; moveCard(g, c, 'exile'); c.exBy = ctx.item.sourceUid; log(g, `${P.name} exiles ${nm(c)} (chosen at random).`);
      addDelayed(g, ctx, { at: 'upkeep', pid: me, label: `you may cast ${nm(c)} without paying its mana cost`, effects: [{ op: 'script', kind: 'ppCast', n: c.uid } as Effect] }); }); break;
    case 'ppCast': { const c = P.exile.find(x => x.uid === e.n); if (!c) break; c.exileAfter = true; const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (!cast) delete c.exileAfter; break; }
    case 'dilation': { const v = ctx.item.event?.player; if (v === undefined || v === me) break; const O = g.players[v];
      once('e', () => { const c = O.library.pop(); if (!c) return; O.exile.push(c); log(g, `${O.name} exiles ${nm(c)} from the top of their library.`); if (!isType(c, 'Land')) ctx.ans[`dil:${key}`] = c.uid as never; });
      const uid = ctx.ans[`dil:${key}`] as unknown as number | undefined; if (uid === undefined) break; const c = O.exile.find(x => x.uid === uid) ?? P.exile.find(x => x.uid === uid); if (!c) break;
      once('m', () => { O.exile = O.exile.filter(x => x !== c); if (!P.exile.includes(c)) P.exile.push(c); });
      const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (!cast) once('b', () => { if (P.exile.includes(c)) { P.exile = P.exile.filter(x => x !== c); O.exile.push(c); } }); break; }
    case 'extract': once('x', () => { for (const q of alive(g)) { const c = q.library.pop(); if (!c) continue; P.exile.push(c); Object.assign(c, { mayPlay: 1e9, playFree: true, playBy: me }); } log(g, `${P.name} exiles the top card of each player's library face down; they may play them for free while they remain exiled.`); }); break;
    case 'zemo': { const s = findCard(g, ctx.item.sourceUid); const done = `${key}:cast` in ctx.ans; let c: Card | undefined;
      if (!done) { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (!s || !l || l.zone !== 'graveyard' || cmc(def(l.c)) > power(g, s)) break; c = l.c; c.mayPlay = g.turn; c.exileAfter = true; }
      const cast = done ? !!ctx.ans[`${key}:cast`] : castNowStep(g, ctx, `${key}:cast`, me, c!, false); if (cast) { if (s) once('c', () => addCounters(g, s, '+1/+1', 1)); } else if (c) { delete c.mayPlay; delete c.exileAfter; } break; }
    case 'klaw': once('x', () => { const v = ctx.item.event?.player; if (v === undefined || v === me) return; const c = g.players[v].library.pop(); if (!c) return; P.exile.push(c); Object.assign(c, { mayPlay: 1e9, anyMana: true, playBy: me }); log(g, `${P.name} exiles the top card of ${g.players[v].name}'s library face down (may play it; any mana).`); }); break;
    case 'ladyLoki': { const sc = ctx.item.evCard; if (!sc || P.ladyT === g.turn) break; const d0 = def(sc); if (!(d0.types.includes('Instant') || d0.types.includes('Sorcery') || subtypes(d0).includes('Villain'))) break;
      once('e', () => { P.ladyT = g.turn; const i = g.stack.findIndex(s => s.kind === 'spell' && s.card?.uid === sc.uid); if (i >= 0) { g.stack.splice(i, 1); frontFace(sc); g.players[sc.owner].exile.push(sc); log(g, `${nm(sc)} is exiled.`); }
        let c: Card | undefined; while ((c = P.library.pop())) { P.exile.push(c); log(g, `${P.name} exiles ${nm(c)}.`); if (!isType(c, 'Land')) break; }
        if (c) { const k = Math.abs(cmc(d0) - cmc(def(c))); const s = findCard(g, ctx.item.sourceUid); for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, s, { player: o.id }, k); ctx.ans[`ll:${key}`] = c.uid as never; } });
      const uid = ctx.ans[`ll:${key}`] as unknown as number | undefined; const c = uid !== undefined ? P.exile.find(x => x.uid === uid) : undefined; if (c) castNowStep(g, ctx, `${key}:cast`, me, c, true); break; }
    case 'stilt': once('x', () => { const v = ctx.item.event?.player; const c = onBf(g, refCards(g, ctx, 't0'))[0]; if (!c || v === undefined || ctl(c) !== v) return; const t = g.turn + alive(g).length; changeControl(g, c, me); (g.steals ??= []).push({ uid: c.uid, back: v, t }); c.noSacT = t; log(g, `${P.name} gains control of ${nm(c)} until the end of their next turn.`); }); break;
    case 'scheme': { const s = ctx.item.card; const conv = (s?.convokedBy ?? []).map(u => findCard(g, u)).filter((x): x is Card => !!x);
      for (const [i, c] of conv.entries()) { once(`d${i}`, () => { draw(g, ctl(c), 1); log(g, `${nm(c)} connives.`); }); const H = g.players[ctl(c)]; if (!H.hand.length) continue;
        const a = H.human ? ask<number[]>(g, ctx, `${key}:${i}`, { pid: H.id, kind: 'pick', cards: H.hand, min: 1, max: 1, zone: 'hand', text: `${nm(c)} connives: discard a card.` }) : [([...H.hand].sort((x, y) => (isType(y, 'Land') ? 1 : 0) - (isType(x, 'Land') ? 1 : 0) || cmc(def(x)) - cmc(def(y))))[0].uid];
        once(`x${i}`, () => { const dc = H.hand.find(x => x.uid === a[0]); if (!dc) return; discardCard(g, dc); if (!isType(dc, 'Land')) addCounters(g, c, '+1/+1', 1); }); } break; }
    case 'ccExile': { const dc = ctx.item.evCard; const s = findCard(g, ctx.item.sourceUid); if (!dc || !s || !P.graveyard.includes(dc)) break; if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile ${nm(dc)} from your graveyard?` })) break; once('x', () => { moveCard(g, dc, 'exile'); dc.exBy = s.uid; }); break; }
    case 'ccUse': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const cands = g.players.flatMap(q => q.exile.filter(x => x.exBy === s.uid)); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'exile', text: `${srcName}: put a card exiled with it into its owner's graveyard.` });
      once('x', () => { const c = cands.find(x => x.uid === a[0]); if (!c) return; delete c.exBy; moveCard(g, c, 'graveyard'); log(g, `${nm(c)} is put into ${g.players[c.owner].name}'s graveyard.`);
        createToken(g, me, isType(c, 'Land') ? { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } as TokenSpec : { name: 'Rogue', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Rogue'] }); }); break; }
    case 'icon': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s?.chosenType) return; P.flashT = { type: s.chosenType, turn: g.turn }; log(g, `The next ${s.chosenType} spell ${P.name} casts this turn has flash.`); }); break;
    case 'sfoes': { const s = findCard(g, ctx.item.sourceUid); if (!s || !P.library.length) break; if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile the top card of your library?` })) break;
      once('x', () => { for (const q of g.players) for (const x of q.exile) if (x.exBy === s.uid) { delete x.mayPlay; delete x.exBy; } const c = P.library.pop()!; P.exile.push(c); c.exBy = s.uid; c.mayPlay = 1e9; log(g, `${P.name} exiles ${nm(c)}; they may play it until they exile another card with ${nm(s)}.`); }); break; }
    case 'phaseT': once('x', () => { for (const t of ctx.item.targets ?? []) { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; if (c) phaseOut(g, c); } }); break;
    case 'vision': { const v = ctx.item.event?.player; if (v === undefined || v === g.active) break; const s = findCard(g, ctx.item.sourceUid); if (!s) break;
      const L = ['Put a +1/+1 counter on Vision', 'Vision phases out']; const m = L.indexOf(ask<string>(g, ctx, key, { pid: me, kind: 'color', options: L, text: `${srcName}: choose one.` }));
      once('x', () => { if (m === 1) phaseOut(g, s); else addCounters(g, s, '+1/+1', 1); }); break; }
    case 'suspendCast': { const c = P.exile.find(x => x.uid === ctx.item.sourceUid && x.suspended && !(x.counters?.time)); if (!c) break; if (isType(c, 'Creature')) c.susHaste = true;
      const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (!cast) { delete c.susHaste; delete c.suspended; } break; }
    case 'suspendT0': once('x', () => { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (!l || l.zone !== 'graveyard') return; moveCard(g, l.c, 'exile'); suspendCard(g, l.c, 2); }); break;
    case 'kang': once('x', () => { let c: Card | undefined; while ((c = P.library.pop())) { P.exile.push(c); log(g, `${P.name} exiles ${nm(c)}.`); if (!isType(c, 'Land')) break; } if (c) suspendCard(g, c, 2); }); break;
    case 'miracle': { const c = P.hand.find(x => x.uid === e.n); if (!c) break; castNowStep(g, ctx, `${key}:cast`, me, c, true); break; }
    case 'nzpTag': once('x', () => { const t = ctx.item.targets?.[0]; const l = t?.card !== undefined ? locate(g, t.card) : undefined; if (l && l.zone === 'exile') { l.c.exBy = ctx.item.sourceUid; if (isType(l.c, 'Creature')) { draw(g, me, 1); log(g, `${P.name} draws a card.`); } } }); break;
    case 'nzpFlip': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s) return; const ex = g.players.flatMap(q => q.exile.filter(x => x.exBy === s.uid)); if (ex.filter(x => isType(x, 'Creature')).length < 4) return;
      const won = rand(g) < 0.5; log(g, `${P.name} flips a coin and ${won ? 'wins' : 'loses'} the flip.`); if (won) return; moveCard(g, s, 'graveyard'); log(g, `${P.name} sacrifices ${nm(s)}.`);
      const c = ex[Math.floor(rand(g) * ex.length)]; delete c.exBy; moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s hand.`); }); break;
    case 'kickCtr': { const c = ctx.item.card; if (c && c.x) c.enterCtr = { kind: '+1/+1', n: c.x }; break; }
    case 'batroc': once('x', () => { const s = findCard(g, ctx.item.sourceUid); if (!s) return; const k = power(g, s); for (const t of (ctx.item.targets ?? []).slice(0, s.x ?? 0)) { if (!t) continue; if (t.player !== undefined) dealDamage(g, s.id, s, { player: t.player }, k); else if (t.card !== undefined) { const c = findCard(g, t.card); if (c) dealDamage(g, s.id, s, { card: c }, k); } } }); break;
    case 'tpCounters': once('x', () => { const t = (ctx.item.targets ?? []).find(x => x?.player !== undefined); if (!t) return; for (const c of creatures(g.players[t.player!])) addCounters(g, c, '+1/+1', 1); }); break;
    case 'enterPerm': once('x', () => { const c = ctx.item.card; if (!c) return; ctx.item.card = undefined; c.wasCast = true; enter(g, c, me, {}); const ec = c.enterCtr; delete c.enterCtr; if (ec && findCard(g, c.uid)) { if (ec.kind === 'loyalty') c.counters = { ...(c.counters ?? {}), loyalty: ctr(c, 'loyalty') + ec.n }; else addCounters(g, c, ec.kind, ec.n); } }); break;
    case 'clone': case 'cloneSpark': { const s = ctx.item.card; if (!s || s.origId) break; const spark = e.kind === 'cloneSpark';
      const cands = P.battlefield.filter(c => c !== s && (isType(c, 'Creature') || (spark && isType(c, 'Planeswalker')))); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: you may have it be a copy of a ${spark ? 'creature or planeswalker' : 'creature'} you control.` });
      const t = cands.find(c => c.uid === a[0]); if (!t) break;
      once('x', () => { const nm0 = def(s).name; becomeCopy(g, s, t, spark ? { nonlegendary: true } : { name: nm0 }); if (spark) s.enterCtr = isType(t, 'Planeswalker') && !isType(t, 'Creature') ? { kind: 'loyalty', n: 1 } : { kind: '+1/+1', n: 1 }; }); break; }
    case 'mirage': once('x', () => { const s = findCard(g, ctx.item.sourceUid); const t = onBf(g, refCards(g, ctx, 't0'))[0]; if (s && t) becomeCopy(g, s, t, { eot: true }); }); break;
    case 'herb': { const cands = creatures(P); if (!cands.length) break;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: you may sacrifice a creature. If you do, it returns with three +1/+1 counters and you become the monarch.` });
      const c = cands.find(x => x.uid === a[0]); if (!c) break;
      once('s', () => { log(g, `${P.name} sacrifices ${nm(c)}.`); sacrifice(g, c); const l = locate(g, c.uid); if (l && l.zone === 'graveyard') { moveCard(g, c, 'battlefield'); addCounters(g, c, '+1/+1', 3); log(g, `${nm(c)} returns to the battlefield with three +1/+1 counters.`); } becomeMonarch(g, me); }); break; }
    case 'persistRet': { const u = e.n as number; const l = locate(g, u); if (!l || l.zone !== 'graveyard' || l.c.token) break; moveCard(g, l.c, 'battlefield', { ctl: l.c.owner }); if (findCard(g, u)) { addCounters(g, l.c, '-1/-1', 1); log(g, `${nm(l.c)} returns with a -1/-1 counter (persist).`); } break; }
    case 'perOppToken': { const opps = opponents(g, me); if (!opps.length || !e.tok) break; const spec = crownInstead(g, ctx, `${key}:crown`, me, e.tok); const cr = typeof spec === 'string' ? !!CARDS[spec]?.types.includes('Creature') : spec.types.includes('Creature'); const m = 1; for (const o of opps) for (let i = 0; i < m; i++) { const pws = o.battlefield.filter(c => isType(c, 'Planeswalker')); let atkPw: number | undefined; if (pws.length) { const labels = [o.name, ...pws.map(nm)]; const pick = ask<string>(g, ctx, `${key}:pw:${o.id}:${i}`, { pid: me, kind: 'color', options: labels, text: `${srcName}: this token attacks ${o.name} or a planeswalker they control.` }); const pw = pws.find(c => nm(c) === pick); if (pw) atkPw = pw.uid; } const c = createToken(g, me, spec, { tapped: true }); c.attacking = o.id; if (atkPw !== undefined) c.atkPw = atkPw; c.blockedBy = []; c.tapped = true; ctx.created.push(c); } log(g, `${P.name} creates ${m} attacking token${m === 1 ? '' : 's'} for each opponent.`); break; }
    case 'crackling': { const srcCard = findCard(g, ctx.item.sourceUid); for (const o of opponents(g, me)) dealDamage(g, ctx.item.sourceId, srcCard, { player: o.id }, 2); for (const o of opponents(g, me)) { const cs = creatures(o); if (!cs.length) continue; const mx = Math.max(...cs.map(c => power(g, c))); const tied = cs.filter(c => power(g, c) === mx); const u = tied.length === 1 ? tied[0].uid : ask<number[]>(g, ctx, `${key}:${o.id}`, { pid: o.id, kind: 'pick', cards: tied, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a creature with the greatest power (${mx}).` })[0]; const c = tied.find(x => x.uid === u) ?? tied[0]; log(g, `${o.name} sacrifices ${nm(c)}.`); sacrifice(g, c); } break; }
    case 'bridgeUnless': { const s = findCard(g, ctx.item.sourceUid); if (!s) break; const cands = P.battlefield.filter(c => !c.tapped && c !== s); if (cands.length && ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: tap an untapped permanent you control? If you don't, sacrifice it.` })) { const u = cands.length === 1 ? cands[0].uid : ask<number[]>(g, ctx, key + ':p', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: tap an untapped permanent.` })[0]; const c = cands.find(x => x.uid === u); if (c) { c.tapped = true; log(g, `${P.name} taps ${nm(c)}.`); break; } } log(g, `${P.name} sacrifices ${nm(s)}.`); sacrifice(g, s); break; }
    case 'ring': { const t = (ctx.item.targets ?? []).find(x => x?.card !== undefined); const c = t?.card !== undefined ? findCard(g, t.card) : undefined; if (!c) break; const srcUid = ctx.item.sourceUid; once('x', () => { exileCard(g, c); if (locate(g, c.uid)?.zone === 'exile') { (g.oRing ??= []).push({ uid: c.uid, src: srcUid }); log(g, `${nm(c)} is exiled until its captor leaves the battlefield.`); } }); break; }
    case 'siegeAtk': { const s = findCard(g, ctx.item.sourceUid); const link = s ? (g.oRing ?? []).find(r => r.src === s.uid) : undefined; const ex = link ? locate(g, link.uid) : undefined; if (!s || !ex || ex.zone !== 'exile') break; const faux: TokenSpec = { name: nm(ex.c), colors: def(ex.c).colors, types: def(ex.c).types.includes('Creature') ? def(ex.c).types : ['Creature'], p: def(ex.c).power, t: def(ex.c).toughness }; const spec = crownInstead(g, ctx, `${key}:crown`, me, faux); const id = typeof spec === 'string' ? spec : ex.c.id; const m = 1; const made: Card[] = []; for (const o of opponents(g, me)) for (let i = 0; i < m; i++) { const c = createToken(g, me, id, { tapped: true }); c.attacking = o.id; c.blockedBy = []; c.tapped = true; made.push(c); ctx.created.push(c); } for (const c of made) addDelayed(g, ctx, { at: 'endStep', pid: me, label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); if (made.length) log(g, `${P.name} creates a tapped and attacking copy of ${nm(ex.c)} for each opponent.`); break; }
    case 'stormsinger': { const s = findCard(g, ctx.item.sourceUid); const toks = P.battlefield.filter(c => c.token && isType(c, 'Creature') && c.enteredTurn === g.turn && c !== s); if (!toks.length) break; const faux: TokenSpec = { name: 'Token', colors: [], types: ['Creature'] }; const spec = crownInstead(g, ctx, `${key}:crown`, me, faux); const made: Card[] = []; if (typeof spec === 'string') { const m = toks.length; for (let i = 0; i < m; i++) { const c = createToken(g, me, spec, { tapped: true, attackingLike: s }); made.push(c); ctx.created.push(c); } } else for (const t of toks) { const m = 1; for (let i = 0; i < m; i++) { const c = createToken(g, me, t.id, { tapped: true, attackingLike: s }); made.push(c); ctx.created.push(c); } } for (const c of made) addDelayed(g, ctx, { at: 'endStep', label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); log(g, `${P.name} creates ${made.length} tapped and attacking token cop${made.length === 1 ? 'y' : 'ies'}.`); break; }
    case 'morningtide': { const ids: number[] = []; for (const t of ctx.item.targets ?? []) { const c = t?.card !== undefined ? findCard(g, t.card) : undefined; if (!c || !isType(c, 'Creature')) continue; exileCard(g, c); if (locate(g, c.uid)?.zone === 'exile') ids.push(c.uid); } if (ids.length) addDelayed(g, ctx, { at: 'endStep', label: 'return the exiled creatures tapped', effects: ids.map(u => ({ op: 'ret', who: `uid:${u}`, dest: 'battlefield' as const, tapped: true, zone: 'exile' as const })) }); P.dmgShield = true; log(g, `Until ${P.name}'s next turn, damage that would be dealt to them is prevented.`); break; }
    case 'teferi': { P.teferi = true; for (const c of [...P.battlefield]) phaseOut(g, c); log(g, `Until ${P.name}'s next turn, their life total can't change and they have protection from everything.`); break; }
    case 'thriving': { const ban = (e.kind ?? 'C') as Color; const opts = COLORS.filter(k => k !== ban); const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: opts, text: `${srcName}: choose a color other than ${{ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' }[ban] ?? ban}.` }); if (ctx.item.card) ctx.item.card.chosenColor = col as Color; log(g, `${P.name} chooses ${col}.`); break; }
    case 'diesDraw': { if (ctx.item.evCard?.leftCtl === me) { draw(g, me, (e.n as number) ?? 2); log(g, `${P.name} draws ${(e.n as number) ?? 2} cards.`); } break; }
    case 'dieReturn': { const c = ctx.item.evCard; if (!c || c.token) break; const l = locate(g, c.uid); if (l?.zone === 'graveyard') { moveCard(g, c, 'battlefield', { tapped: true, ctl: c.owner }); log(g, `${nm(c)} returns to the battlefield tapped.`); } break; }
    case 'stormrender': { const c = ctx.item.evCard; if (c && c.leftAtk !== undefined) { draw(g, me, 1); log(g, `${nm(c)} was attacking: ${P.name} draws a card.`); } else { for (const o of opponents(g, me)) loseLife(g, o.id, 1); log(g, `Each opponent loses 1 life.`); } break; }
    case 'withinRange': { for (const o of opponents(g, me)) { const k = g.players.flatMap(q => q.battlefield).filter(c => c.attacking === o.id).length; if (k) { loseLife(g, o.id, k); log(g, `${o.name} loses ${k} life.`); } } break; }
    case 'lotus': { const x = sharedTypeCount(g, me); if (x <= 0) { log(g, `${P.name} adds no mana.`); break; } const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: [...COLORS], text: `${srcName}: add ${x} mana of one color.` }); for (let i = 0; i < x; i++) P.pool.push(col); log(g, `${P.name} adds ${`{${col}}`.repeat(x)}.`); break; }
    case 'warToken': { const defs = [...new Set(attackers(g).map(a => a.attacking).filter((x): x is number => x !== undefined))]; if (!defs.length) break; const defId = defs.length === 1 ? defs[0] : ask<number>(g, ctx, key, { pid: me, kind: 'player', players: defs, text: `${srcName}: which player is the Warrior attacking?` }); const base: TokenSpec = { name: 'Warrior', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Warrior'] }; const spec = crownInstead(g, ctx, `${key}:crown`, me, base); const cr = typeof spec === 'string' ? !!CARDS[spec]?.types.includes('Creature') : true; const m = 1; const made: Card[] = []; for (let i = 0; i < m; i++) { const c = createToken(g, me, spec, { tapped: true }); c.attacking = defId; c.blockedBy = []; c.tapped = true; made.push(c); ctx.created.push(c); } for (const c of made) addDelayed(g, ctx, { at: 'endStep', label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); break; }
    case 'ojerDies': { const c = g.players.flatMap(q => q.graveyard).find(x => x.uid === ctx.item.sourceUid); if (!c || !CARDS[c.id]?.back) break; moveCard(g, c, 'battlefield', { tapped: true, transformed: true, ctl: c.owner }); log(g, `${nm(c)} returns tapped and transformed.`); break; }
    case 'assault': { if (!(g.active === me && (g.step === 'main1' || g.step === 'main2'))) break; g.extraCombats = (g.extraCombats ?? 0) + 1; P.untapAtk = g.turn; log(g, `${P.name} will get an additional combat after this main phase, and will untap each creature the next time they attack this turn.`); break; }
    case 'gornog': { const vs = ctx.item.event?.vs; if (vs === undefined) break; const cs = creatures(g.players[vs]).filter(c => !hasKw(c, 'hexproof') && !hasKw(c, 'shroud')); if (!cs.length) break; const u = cs.length === 1 ? cs[0].uid : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: target creature ${g.players[vs].name} controls becomes a Coward.` })[0]; const c = cs.find(x => x.uid === u); if (!c) break; (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, setCSub: ['Coward'] }); layer(g); log(g, `${nm(c)} becomes a Coward.`); break; }
    case 'flanking': {
      const atk = findCard(g, ctx.item.sourceUid); if (!atk) break;
      for (const u of atk.blockedBy ?? []) { const b = findCard(g, u); if (b && !hasKw(b, 'flanking')) { b.pp -= 1; b.pt -= 1; log(g, `Flanking: ${nm(b)} gets -1/-1 until end of turn.`); } }
      break;
    }
    case 'modular': {
      const src = ctx.item.evCard ?? findCard(g, ctx.item.sourceUid); const n = (src?.lastCtrs ?? src?.counters ?? {})['+1/+1'] ?? 0;
      const t = onBf(g, refCards(g, ctx, 't0'))[0];
      if (t && n > 0) { addCounters(g, t, '+1/+1', n); log(g, `Modular: move ${n} +1/+1 counter${n > 1 ? 's' : ''} onto ${nm(t)}.`); }
      break;
    }
    case 'graft': {
      const src = findCard(g, ctx.item.sourceUid); const dest = ctx.item.evCard && findCard(g, ctx.item.evCard.uid);
      if (!src || !dest || ctr(src, '+1/+1') <= 0) break;
      const yes = !P.human ? true : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Graft: move a +1/+1 counter from ${nm(src)} onto ${nm(dest)}?` });
      if (yes) { addCounters(g, src, '+1/+1', -1); addCounters(g, dest, '+1/+1', 1); log(g, `Graft: a +1/+1 counter moves onto ${nm(dest)}.`); }
      break;
    }
    case 'renown': {
      const c = findCard(g, ctx.item.sourceUid); if (!c || c.renowned) break;
      addCounters(g, c, '+1/+1', (e.n as number) ?? 1); c.renowned = true; log(g, `${nm(c)} becomes renowned.`);
      break;
    }
    case 'fabricate': {
      const c = findCard(g, ctx.item.sourceUid); const n = (e.n as number) ?? 1;
      const tokens = P.human ? !ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Fabricate ${n}: put ${n} +1/+1 counter${n > 1 ? 's' : ''} on ${c ? nm(c) : 'it'}? (No: create ${n} Servo token${n > 1 ? 's' : ''})` }) : n >= 3;
      if (!tokens && c) { addCounters(g, c, '+1/+1', n); log(g, `Fabricate: ${nm(c)} gets ${n} +1/+1 counter${n > 1 ? 's' : ''}.`); }
      else { for (let i = 0; i < n; i++) createToken(g, me, { name: 'Servo', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Servo'] }); log(g, `Fabricate: create ${n} Servo token${n > 1 ? 's' : ''}.`); }
      break;
    }
    case 'offspring': {
      const src = findCard(g, ctx.item.sourceUid); if (!src) break;
      const base = def(src);
      createToken(g, me, { name: base.name, p: 1, t: 1, colors: base.colors, types: base.types.filter(x => x !== 'Legendary'), sub: base.sub ?? [], kws: base.keywords });
      log(g, `Offspring: create a 1/1 token copy of ${nm(src)}.`);
      break;
    }
    case 'extort': {
      for (const o of opponents(g, me)) loseLife(g, o.id, 1);
      gainLife(g, me, opponents(g, me).length);
      log(g, `${P.name} extorts.`);
      break;
    }
    case 'rampage': {
      const c = findCard(g, ctx.item.sourceUid); if (!c) break;
      const extra = Math.max(0, (c.blockedBy?.length ?? 0) - 1); const n = ((e.n as number) ?? 1) * extra;
      if (n) { c.pp += n; c.pt += n; log(g, `Rampage: ${nm(c)} gets +${n}/+${n} until end of turn.`); }
      break;
    }
    case 'provoke': {
      const t = onBf(g, refCards(g, ctx, 't0'))[0]; const src = findCard(g, ctx.item.sourceUid);
      if (!t || !src) break;
      t.tapped = false;
      if (g.awaiting === 'block' || g.step === 'attackers' || g.step === 'blockers') { t.blocking = src.uid; src.blockedBy = [...(src.blockedBy ?? []), t.uid]; }
      log(g, `Provoke: ${nm(t)} untaps and blocks ${nm(src)} if able.`);
      break;
    }
    case 'ingest': {
      const pl = ctx.item.event?.player; if (pl === undefined) break;
      const Q = g.players[pl]; const top = Q.library.pop();
      if (top) { Q.exile.push(top); log(g, `Ingest: ${Q.name} exiles ${nm(top)}.`); }
      break;
    }
    case 'paidCopies': {
      const n = amt(g, ctx, e.n ?? 0);
      const spell = stackSpell(g, ctx);
      if (spell?.card && n > 0) {
        const copies = Array.from({ length: n }, (_, i) => chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, spell));
        once('c', () => { pushSpellCopies(g, spell, me, copies, `${P.name} copies ${nm(spell.card!)} (${e.text ?? 'copy'})${n > 1 ? ` ${n} times` : ''}.`); });
      }
      break;
    }
    case 'storm': {
      const n = Math.max(0, (P.spells?.turn === g.turn ? P.spells.n : 1) - 1);
      const spell = stackSpell(g, ctx);
      if (spell?.card && n > 0) {
        const copies = Array.from({ length: n }, (_, i) => chooseTargetsForCopy(g, ctx, `${key}:${i}`, me, spell));
        once('storm', () => { pushSpellCopies(g, spell, me, copies, `Storm: copy ${nm(spell.card!)} ${n} time${n > 1 ? 's' : ''}.`); });
      }
      break;
    }
    case 'madnessCast': {
      const c = ctx.item.evCard ?? locate(g, ctx.item.sourceUid)?.c;
      if (!c || !def(c).madness) break;
      const loc = locate(g, c.uid);
      if (loc?.zone !== 'exile') break;
      g.castNow = { pid: me, uid: c.uid, free: false };
      const yes = !P.human ? canCast(g, me, c, { madness: true }) && cmc(def(c)) <= 5 : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Madness — cast ${nm(c)} for its madness cost?` });
      if (yes && canCast(g, me, c, { madness: true })) {
        if (!castSpell(g, me, c.uid, { madness: true })) { loc.p.exile = loc.p.exile.filter(x => x !== c); putInGy(g, c, 'exile'); }
      } else { loc.p.exile = loc.p.exile.filter(x => x !== c); putInGy(g, c, 'exile'); }
      delete g.castNow;
      break;
    }
    case 'miracleCast': {
      const c = ctx.item.evCard ?? locate(g, ctx.item.sourceUid)?.c;
      if (!c || !def(c).miracle || !P.hand.includes(c)) break;
      g.castNow = { pid: me, uid: c.uid, free: false };
      const yes = !P.human ? canCast(g, me, c, { miracle: true }) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Miracle — cast ${nm(c)} for its miracle cost?` });
      if (yes) castSpell(g, me, c.uid, { miracle: true });
      delete g.castNow;
      break;
    }
    case 'recover': {
      const c = locate(g, ctx.item.sourceUid)?.c; if (!c || !def(c).recover) break;
      const loc = locate(g, c.uid); if (loc?.zone !== 'graveyard') break;
      const cost = def(c).recover!;
      const can = !!planPayment(P, cost);
      const yes = can && (!P.human ? cmc(def(c)) >= 3 : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Recover — pay to return ${nm(c)} to your hand?` }));
      if (yes && pay(g, P, cost)) { loc.p.graveyard = loc.p.graveyard.filter(x => x !== c); P.hand.push(c); log(g, `${P.name} recovers ${nm(c)}.`); }
      else { loc.p.graveyard = loc.p.graveyard.filter(x => x !== c); P.exile.push(c); log(g, `${nm(c)} is exiled (recover).`); }
      break;
    }
    case 'transmute': {
      const src = locate(g, ctx.item.sourceUid)?.c ?? ctx.item.card;
      if (!src) break;
      const mv = cmc(def(src));
      const lib = P.library.filter(x => cmc(def(x)) === mv);
      emit(g, 'searchLib', { player: me });
      if (!lib.length) { shuffle(g, P.library); log(g, `${P.name} transmutes ${nm(src)} but finds nothing.`); break; }
      const u = P.human && lib.length > 1 ? ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: lib, min: 1, max: 1, zone: 'library', text: `Transmute — search for a card with mana value ${mv}` })[0] : lib.sort((a,b)=>cmc(def(b))-cmc(def(a)))[0].uid;
      const found = lib.find(x => x.uid === u) ?? lib[0];
      P.library = P.library.filter(x => x !== found); P.hand.push(found); shuffle(g, P.library);
      log(g, `${P.name} transmutes ${nm(src)} and finds ${nm(found)}.`);
      break;
    }
    case 'partnerWith': {
      const name = e.text; if (!name) break;
      const pid = (ctx.item.targets?.[0]?.player) ?? me;
      const Q = g.players[pid]; if (Q.lost) break;
      const yes = !Q.human ? true : ask<boolean>(g, ctx, key, { pid, kind: 'may', text: `Search your library for a card named ${name}?` });
      if (!yes) break;
      emit(g, 'searchLib', { player: pid });
      const found = Q.library.find(x => def(x).name === name);
      if (found) { Q.library = Q.library.filter(x => x !== found); Q.hand.push(found); log(g, `${Q.name} finds ${name}.`); }
      else log(g, `${Q.name} doesn't find ${name}.`);
      shuffle(g, Q.library);
      break;
    }
    case 'blitzSac': {
      const c = findCard(g, e.n as number); if (c && isType(c, 'Creature')) { log(g, `${nm(c)} is sacrificed (blitz).`); sacrifice(g, c); }
      break;
    }
    case 'exploit': {
      const cands = creatures(P).filter(x => x.uid !== ctx.item.sourceUid || true);
      if (!cands.length) break;
      const yes = !P.human ? cands.some(x => !isCommander(g, x) && valueOf(g, x) <= 4) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Exploit — sacrifice a creature?` });
      if (!yes) break;
      const u = cands.length === 1 ? cands[0].uid : ask<number[]>(g, ctx, key + 'p', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: 'Exploit — sacrifice a creature' })[0];
      const t = cands.find(x => x.uid === u); if (t) { sacrifice(g, t); const src = findCard(g, ctx.item.sourceUid); if (src) { src.exploited = true; emit(g, 'exploit', { player: me }, src); } }
      break;
    }
    case 'forMirrodin': {
      const eq = findCard(g, ctx.item.sourceUid);
      const tok = createToken(g, me, { name: 'Rebel', p: 2, t: 2, colors: ['R'], types: ['Creature'], sub: ['Rebel'] });
      if (eq) { eq.attachedTo = tok.uid; log(g, `For Mirrodin!: a Rebel enters and ${nm(eq)} is attached to it.`); }
      break;
    }
    case 'cumUpkeep': {
      const c = findCard(g, ctx.item.sourceUid); const cost = c ? def(c).cumUpkeep : undefined;
      if (!c || !cost) break;
      addCounters(g, c, 'age', 1);
      const n = ctr(c, 'age');
      const payC: Cost = { generic: (cost.generic ?? 0) * n };
      for (const k of COLORS) if (cost[k]) payC[k] = (cost[k] ?? 0) * n;
      if (cost.C) payC.C = cost.C * n;
      if (cost.life) payC.life = cost.life * n;
      if (cost.hyb) payC.hyb = Array.from({ length: n }, () => cost.hyb!).flat();
      const can = !!planPayment(P, payC);
      const yes = can && (!P.human ? (valueOf(g, c) >= 3 || isCommander(g, c)) && manaAvailable(P) >= (payC.generic ?? 0) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${nm(c)}: pay cumulative upkeep (${n})? If you don't, sacrifice it.` }));
      if (yes && pay(g, P, payC)) log(g, `${P.name} pays cumulative upkeep on ${nm(c)}.`);
      else { log(g, `${P.name} doesn't pay cumulative upkeep and sacrifices ${nm(c)}.`); sacrifice(g, c); }
      break;
    }
    case 'fading': {
      const c = findCard(g, ctx.item.sourceUid); if (!c) break;
      if (ctr(c, 'fade') > 0) { addCounters(g, c, 'fade', -1); log(g, `${nm(c)} loses a fade counter.`); }
      else { log(g, `${nm(c)} has no fade counters and is sacrificed.`); sacrifice(g, c); }
      break;
    }
    case 'vanishing': {
      const c = findCard(g, ctx.item.sourceUid); if (!c) break;
      if (ctr(c, 'time') > 0) {
        addCounters(g, c, 'time', -1);
        log(g, `${nm(c)} loses a time counter.`);
        if (ctr(c, 'time') === 0) { log(g, `${nm(c)} is sacrificed (vanishing).`); sacrifice(g, c); }
      }
      break;
    }
    case 'adapt': {
      const c = findCard(g, ctx.item.sourceUid); const n = typeof e.n === 'number' ? e.n : 0;
      if (!c || n <= 0) break;
      if (ctr(c, '+1/+1') > 0) { log(g, `${nm(c)} already has a +1/+1 counter and doesn't adapt.`); break; }
      addCounters(g, c, '+1/+1', n); log(g, `${nm(c)} adapts and gets ${n} +1/+1 counters.`);
      break;
    }
    case 'scavenge': {
      const src = locate(g, ctx.item.sourceUid)?.c ?? ctx.item.card;
      const t = ctx.item.targets?.[0]?.card !== undefined ? findCard(g, ctx.item.targets[0].card!) : undefined;
      if (!src || !t) break;
      const n = def(src).power ?? 0;
      if (n > 0) { addCounters(g, t, '+1/+1', n); log(g, `${P.name} scavenges ${nm(src)} onto ${nm(t)} (${n} +1/+1).`); }
      break;
    }
    case 'embalm':
    case 'eternalize': {
      const src = locate(g, ctx.item.sourceUid)?.c ?? ctx.item.card; if (!src) break;
      const base = CARDS[src.id] ?? def(src);
      const eternal = e.kind === 'eternalize';
      const d: CardDef = {
        ...base, id: `${base.id}#${e.kind}${g.nextUid}`,
        colors: eternal ? ['B'] : ['W'],
        cost: { generic: 0 },
        power: eternal ? 4 : base.power,
        toughness: eternal ? 4 : base.toughness,
        types: [...new Set([...(base.types ?? []), 'Creature'])],
        sub: [...new Set([...(base.sub ?? []), 'Zombie'])],
        embalm: undefined, eternalize: undefined, abilities: (base.abilities ?? []).filter(a => a.zone !== 'graveyard'),
      };
      d.typeLine = `${d.types.join(' ')}${d.sub?.length ? ' — ' + d.sub.join(' ') : ''}`;
      CARDS[d.id] = d;
      createToken(g, me, d.id);
      log(g, `${P.name} ${eternal ? 'eternalizes' : 'embalms'} ${base.name}.`);
      break;
    }
    case 'learn': {
      if (!P.hand.length) break;
      const yes = !P.human ? P.hand.some(c => cmc(def(c)) <= 2 && !isCommander(g, c)) : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: 'Learn — discard a card? If you do, draw a card.' });
      if (!yes) break;
      const cs = P.hand.filter(c => !isCommander(g, c));
      const u = !P.human ? cs.slice().sort((a, b) => cmc(def(a)) - cmc(def(b)))[0]?.uid : (cs.length === 1 ? cs[0].uid : ask<number[]>(g, ctx, key + 'd', { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'hand', text: 'Learn — discard a card' })[0]);
      const c = cs.find(x => x.uid === u); if (!c) break;
      discardCard(g, c); draw(g, me, 1); log(g, `${P.name} learns: discards ${nm(c)} and draws a card.`);
      break;
    }
    case 'preventColor': {
      const col = e.text; if (!col) break;
      (P.preventColor ??= []).push({ color: col, turn: g.turn });
      log(g, `${P.name} will prevent the next damage from a {${col}} source this turn.`);
      break;
    }
    case 'exileIfDies': {
      const t = onBf(g, refCards(g, ctx, (e.who as string) ?? 't0'))[0];
      if (t) { t.exileIfDiesT = g.turn; log(g, `If ${nm(t)} would die this turn, exile it instead.`); }
      break;
    }
    case 'awaken': {
      const slots = ctx.item.tslots ?? [];
      const ts = ctx.item.targets ?? [];
      const land = (ts[slots.length - 1]?.card !== undefined ? findCard(g, ts[slots.length - 1]!.card!) : undefined)
        ?? onBf(g, refCards(g, ctx, 't0')).find(x => isType(x, 'Land'));
      const n = typeof e.n === 'number' ? e.n : 0;
      if (!land || n <= 0) break;
      addCounters(g, land, '+1/+1', n);
      (g.ces ??= []).push({ ts: nextTs(g), uid: land.uid, until: 'perm', by: me, addTypes: ['Creature'], addSub: ['Elemental'], p: 0, t: 0, addKw: ['haste'] });
      layer(g);
      log(g, `${nm(land)} is awakened (${n} +1/+1, 0/0 Elemental with haste).`);
      break;
    }
    case 'cipher': {
      const cands = creatures(P);
      const src = ctx.item.card; if (!src || !cands.length) break;
      const yes = !P.human ? true : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Cipher — exile ${nm(src)} encoded on a creature you control?` });
      if (!yes) break;
      const u = cands.length === 1 ? cands[0].uid : (!P.human ? cands.slice().sort((a, b) => valueOf(g, b) - valueOf(g, a))[0].uid : ask<number[]>(g, ctx, key + 'e', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: 'Cipher — encode on a creature' })[0]);
      const host = cands.find(x => x.uid === u); if (!host) break;
      ctx.item.awayTo = 'exile';
      (host.encoded ??= []).push({ id: src.id, owner: me, uid: src.uid });
      log(g, `${nm(src)} is encoded on ${nm(host)}.`);
      break;
    }
    case 'cipherCast': {
      const id = e.text; const d0 = id ? CARDS[id] : undefined; if (!d0) break;
      const yes = !P.human ? true : ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `Cipher — cast a copy of ${d0.name} without paying its mana cost?` });
      if (!yes) break;
      const card: Card = { ...inst(g, id!, me), isCopy: true };
      const slots = spellSlots(d0);
      let targets: (Target | undefined)[] = [];
      if (slots.length) {
        const picked = P.human
          ? undefined
          : AI.targets(g, me, slots, d0.spell?.effects ?? [], true);
        if (picked) targets = picked;
        else if (P.human) {
          const legal = slots.map(s => slotTargets(g, me, s));
          if (legal.some(l => !l.length && !slots[legal.indexOf(l)]?.opt)) break;
          const u = ask<number[]>(g, ctx, key + 't', { pid: me, kind: 'pick', cards: (legal[0] ?? []).map(tg => findCard(g, tg.card!)).filter((x): x is Card => !!x), min: 1, max: 1, zone: 'battlefield', text: `Choose a target for ${d0.name}` })[0];
          targets = [{ card: u }];
        } else break;
      }
      g.stack.push({ id: g.nextUid++, kind: 'spell', controller: me, sourceId: card.id, sourceUid: card.uid, card, effects: d0.spell?.effects ?? [], targets, target: targets.find(Boolean), tslots: slots, label: `copy of ${d0.name}` });
      log(g, `${P.name} casts a copy of ${d0.name} (cipher).`);
      break;
    }
  }
}
/** Path of Ancestry: mana spent on a creature spell sharing a creature type with your commander → scry 1 (one trigger per such mana). */
function pathScry(g: Game, pid: number, plan: Payment, d: CardDef) {
  const n = (plan.tags ?? []).filter(t => t.startsWith('path')).length; if (!n || !d.types.includes('Creature')) return;
  const P = g.players[pid]; const cmd = P.commanderIds.map(id => CARDS[id]).filter(Boolean); const mine = new Set(subtypes(d));
  if (!cmd.some(cd => cd.types.includes('Creature') && subtypes(cd).some(t => mine.has(t)))) return;
  const src = plan.srcs.find((c, k) => def(c).mana?.[plan.abs?.[k] ?? 0]?.only === 'path') ?? plan.srcs[0];
  for (let k = 0; k < n; k++) g.pending.push({ controller: pid, sourceId: src?.id ?? 'path', sourceUid: src?.uid ?? -1, trig: { on: 'x', label: 'Path of Ancestry — scry 1.', effects: [{ op: 'scry', n: 1 }] }, event: { player: pid } });
}
/** Record a permanent's chosen creature type ('~ is the chosen type in addition to its other types' too). */
function setChosen(g: Game, c: Card, ty: string) { c.chosenType = ty; if (def(c).addChosen || CARDS[c.id]?.addChosen) { g.ces = (g.ces ?? []).filter(x => !(x.uid === c.uid && x.chosen)); (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: ctl(c), addSub: [ty], chosen: true } as CE); layer(g); } }
/** The monarch designation (rule 724). */
export function becomeMonarch(g: Game, pid: number) { if (g.monarch === pid || g.players[pid].lost) return; g.monarch = pid; log(g, `${g.players[pid].name} ${pid === 0 ? 'become' : 'becomes'} the monarch.`); emit(g, 'becameMonarch', { player: pid });
  for (const j of [...(g.jail ?? [])]) if (j.by !== pid) { g.jail = g.jail!.filter(x => x !== j); const l = locate(g, j.uid); if (l?.zone === 'exile') { log(g, `${nm(l.c)} returns from exile (an opponent became the monarch).`); moveCard(g, l.c, 'battlefield', { ctl: l.c.owner }); } } }
const MONARCH_SRC = 'monarch';
CARDS[MONARCH_SRC] ??= { id: MONARCH_SRC, name: 'The Monarch', types: [], cost: { generic: 0 }, colors: [], text: 'At the beginning of the monarch\'s end step, that player draws a card. Whenever a creature deals combat damage to the monarch, its controller becomes the monarch.' };
function monarchTrig(g: Game, pid: number, label: string, effects: Effect[]) { g.pending.push({ controller: pid, sourceId: MONARCH_SRC, sourceUid: -1, trig: { on: 'x', label, effects }, event: { player: pid } }); }
/** Every creature type that could matter in this game, most common among pid's cards first. */
export function typeOptions(g: Game, pid: number): string[] {
  const cnt = new Map<string, number>(); const bump = (t: string, w: number) => cnt.set(t, (cnt.get(t) ?? 0) + w);
  for (const q of g.players) for (const z of [q.library, q.hand, q.battlefield, q.graveyard, q.exile, q.command]) for (const c of z) { const d = def(c); if (!d.types.includes('Creature') && !d.types.includes('Kindred')) continue; for (const t of subtypes(d)) bump(t, q.id === pid ? 1000 : 1); }
  return [...cnt.keys()].sort((a, b) => cnt.get(b)! - cnt.get(a)! || a.localeCompare(b));
}
/** AI's creature-type choice: 'mine' = most common among its cards; 'keep' = most (own - opponents') creatures on the battlefield. */
export function aiType(g: Game, pid: number, opts: string[], mode: 'mine' | 'keep' = 'mine'): string {
  if (mode === 'keep') { const sc = (t: string) => g.players.reduce((s, q) => s + creatures(q).filter(c => isTypeOrSub(def(c), t)).reduce((a, c) => a + (q.id === pid ? 1 : -1) * (1 + cmc(def(c)) / 4), 0), 0); return [...opts].sort((a, b) => sc(b) - sc(a))[0] ?? 'Human'; }
  return opts[0] ?? 'Human';
}
function chooseTypeAsk(g: Game, ctx: ResCtx, key: string, pid: number, mode: 'mine' | 'keep'): string { const opts = typeOptions(g, pid); if (!opts.length) opts.push('Human'); return ask<string>(g, ctx, key, { pid, kind: 'ctype', options: opts, mode, text: 'Choose a creature type.' }); }
export function runSub(g: Game, ctx: ResCtx, subs: Effect[] | undefined, key: string) {
  (subs ?? []).forEach((s, i) => { const k = `${key}.${i}`; if (ctx.ans[`done:${k}`]) return; exec(g, ctx, s, k); ctx.ans[`done:${k}`] = true; });
}
export function addDelayed(g: Game, ctx: ResCtx, d: { at: 'endStep' | 'upkeep' | 'beginCombat' | 'endCombat' | 'main'; pid?: number; label: string; effects: Effect[]; evCard?: Card }) {
  (g.delayed ??= []).push({ ...d, evCard: d.evCard ?? ctx.item.evCard, turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: ctx.item.controller, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid });
}
/** Delayed triggered abilities ("at the beginning of the next end step"). */

/** CR 732 / 702.145: set the game's day or night designation. No-op if already that designation. Going from neither is not "day becomes night". */
export function setDayNight(g: Game, to: 'day' | 'night') {
  if (g.dayNight === to) return;
  const from = g.dayNight;
  g.dayNight = to;
  log(g, `It becomes ${to}.`);
  syncDaybound(g);
  if (from) emit(g, 'dayNight', { player: g.active });
}
/** Immediately transform daybound/nightbound permanents to match the current designation (702.145c/f, not a state-based action). */
function syncDaybound(g: Game) {
  for (const p of g.players) for (const c of [...p.battlefield]) {
    if (g.dayNight === 'night' && hasKw(c, 'daybound') && def(c).back) {
      const was = nm(c); flipFace(c); layer(g); log(g, `${was} transforms into ${nm(c)} (night).`); emit(g, 'transformed', { player: ctl(c) }, c);
    } else if (g.dayNight === 'day' && hasKw(c, 'nightbound')) {
      const was = nm(c); flipFace(c); layer(g); log(g, `${was} transforms into ${nm(c)} (day).`); emit(g, 'transformed', { player: ctl(c) }, c);
    }
  }
}

/** Phasing: the permanent (and what's attached to it) is treated as though it doesn't exist until its controller's next turn. */
export function phaseOut(g: Game, c: Card) {
  const pid = ctl(c); const grp = [c, ...g.players.flatMap(q => q.battlefield.filter(x => x.attachedTo === c.uid))];
  for (const x of grp) { const q = g.players[ctl(x)]; const i = q.battlefield.indexOf(x); if (i < 0) continue; q.battlefield.splice(i, 1); delete x.attacking; delete x.blocking; (g.players[pid].phased ??= []).push(x); }
  log(g, `${nm(c)} phases out.`); layer(g); emit(g, 'phasesOut', { player: pid }, c);
}
/** Suspend: at the beginning of your upkeep remove a time counter from each suspended card you own; when the last is removed you may cast it free. */
function suspendTick(g: Game) {
  const p = g.players[g.active];
  for (const c of p.exile) if (c.suspended) { const n = Math.max(0, (c.counters?.time ?? 0) - 1); (c.counters ??= {}).time = n; log(g, `A time counter is removed from ${nm(c)} (${n} left).`);
    if (n === 0) (g.delayed ??= []).push({ at: 'upkeep', pid: g.active, turnAfter: g.turn - 1, controller: g.active, sourceId: c.id, sourceUid: c.uid, label: `Suspend — you may cast ${nm(c)} without paying its mana cost.`, effects: [{ op: 'script', kind: 'suspendCast' } as Effect] }); }
}
export function suspendCard(g: Game, c: Card, n: number) { c.suspended = true; c.counters = { time: n }; log(g, `${nm(c)} is suspended with ${n} time counters.`); }
/** 'becomes the target of a spell or ability': fired once per targeted permanent when a spell/ability is put on the stack. */
function emitTargeted(g: Game, item: StackItem) {
  const seen = new Set<number>(); for (const t of item.targets ?? (item.target ? [item.target] : [])) { if (t?.card === undefined || seen.has(t.card)) continue; seen.add(t.card); const c = findCard(g, t.card); if (c) emit(g, 'targeted', { player: item.controller, by: item.controller, kind: item.kind }, c); }
  if (isCrimeItem(g, item)) emit(g, 'crime', { player: item.controller });
}
function isCrimeItem(g: Game, item: StackItem): boolean {
  const me = item.controller;
  for (const t of item.targets ?? (item.target ? [item.target] : [])) {
    if (!t) continue;
    if (t.player !== undefined && t.player !== me) return true;
    if (t.stack !== undefined) { const it = g.stack.find(s => s.id === t.stack); if (it && it.controller !== me) return true; }
    if (t.card !== undefined) {
      const loc = locate(g, t.card);
      if (!loc) continue;
      if (loc.zone === 'exile') continue;
      const pid = loc.zone === 'battlefield' ? ctl(loc.c) : loc.c.owner;
      if (pid !== me) return true;
    }
  }
  return false;
}
/** Captain America, Living Legend: during your turn, the first time each creature you control becomes tapped, untap it. */
function capUntap(g: Game) {
  const p = g.players[g.active]; if (!p.battlefield.some(c => def(c).name === 'Captain America, Living Legend')) return;
  for (const c of p.battlefield) if (c.tapped && isType(c, 'Creature') && c.capT !== g.turn && c.preTapT !== g.turn) { c.capT = g.turn; c.tapped = false; log(g, `Captain America: ${nm(c)} untaps.`); }
}
/** Entering tapped is not 'becomes tapped'. One event per permanent; batch triggers collapse repeats in the same step. */
function scanBecameTapped(g: Game) {
  for (const p of g.players) for (const c of p.battlefield) {
    if (c.tapped && !c.tapSeen) { c.tapSeen = true; emit(g, 'becomesTapped', { player: ctl(c) }, c); }
    else if (!c.tapped) c.tapSeen = false;
  }
  scanBecameUntapped(g);
}
/** "Becomes untapped" (Mesmeric Orb): noticed by comparing with the last scan, for untaps that no effect announced. */
function scanBecameUntapped(g: Game) {
  for (const p of g.players) for (const c of p.battlefield) {
    if (c.tapped) c.untapSeen = true;
    else if (c.untapSeen) { c.untapSeen = false; emit(g, 'untaps', { player: ctl(c) }, c); }
  }
}
/** a token copy of t (optionally non-legendary, with extra subtypes) that enters tapped and attacking like atk */
function tokenCopyAtk(g: Game, ctx: ResCtx, pid: number, t: Card, atk: Card | undefined, o: { addSub?: string; end: 'exile' | 'sac' }): Card {
  const base = CARDS[t.origId ?? t.id] ?? def(t); const d: CardDef = { ...base, id: `${base.id}#tk${g.nextUid}`, legendary: false, sub: o.addSub ? [...(base.sub ?? []), o.addSub] : base.sub };
  CARDS[d.id] = d; const c = createToken(g, pid, d.id, { tapped: true, attackingLike: atk });
  addDelayed(g, ctx, { at: 'endStep', label: `${o.end === 'exile' ? 'exile' : 'sacrifice'} ${nm(c)}`, effects: [{ op: o.end === 'exile' ? 'exile' : 'sacUid', who: `uid:${c.uid}` } as Effect] }); return c;
}
function fireDelayed(g: Game, at: 'endStep' | 'upkeep' | 'beginCombat' | 'endCombat' | 'main') {
  const due = (g.delayed ?? []).filter(d => d.at === at && g.turn > d.turnAfter && (d.pid === undefined || d.pid === g.active));
  if (!due.length) return; g.delayed = g.delayed!.filter(d => !due.includes(d));
  for (const d of due) g.pending.push({ controller: d.controller, sourceId: d.sourceId, sourceUid: d.sourceUid, trig: { on: 'x', label: d.label, effects: d.effects }, event: { player: g.active }, evCard: d.evCard });
}
/** 'You may cast that card' mid-resolution. Humans get a 'cast' decision (the UI runs the normal cast flow); AI casts directly. */
export function castNowStep(g: Game, ctx: ResCtx, key: string, pid: number, c: Card, free: boolean): boolean {
  if (key in ctx.ans) return !!ctx.ans[key];
  g.castNow = { pid, uid: c.uid, free };
  if (!canCast(g, pid, c) && !(def(c).cost.x && canCast(g, pid, c, { x: 0 }))) { delete g.castNow; ctx.ans[key] = false; return false; }
  if (!g.players[pid].human) { const r = !!AI.castNow?.(g, pid, c); delete g.castNow; ctx.ans[key] = r; return r; }
  g.decision = { key, pid, kind: 'cast', uid: c.uid, free, text: `You may cast ${nm(c)}${free ? ' without paying its mana cost' : ''} now.`, src: ctx.item.sourceId }; throw WAIT;
}
/** Banner of Kinship: enters with a fellowship counter for each creature you control of the chosen type. */
function bannerCounters(g: Game, c: Card) { const ty = c.chosenType; if (!ty) return; const n = g.players[ctl(c)].battlefield.filter(x => isType(x, 'Creature') && isTypeOrSub(def(x), ty)).length; if (n > 0) (c.counters ??= {}).fellowship = ((c.counters ?? {}).fellowship ?? 0) + n; log(g, `${nm(c)} enters with ${n} fellowship counter${n === 1 ? '' : 's'}.`); }
function searchBasicAuto(g: Game, pid: number, toHand = false) {
  emit(g, 'searchLib', { player: pid });
  const p = g.players[pid]; const l = p.library.find(c => def(c).basic && def(c).mana?.[0]?.add.some(s => p.identity.includes(s as Color)));
  if (!l) return; p.library = p.library.filter(x => x !== l);
  if (toHand) p.hand.push(l); else enter(g, l, pid, { tapped: true });
  shuffle(g, p.library); log(g, `${p.name} puts ${nm(l)} ${toHand ? 'into their hand' : 'onto the battlefield tapped'}.`);
}

// ---------------- state-based actions ----------------
/** "You win the game": every opponent loses. */
const noGameEnd = (g: Game, pid: number) => g.players[pid].b4gGraceT === g.turn || g.players[pid].battlefield.some(c => CARDS[c.id]?.statics?.some(s => s.k === 'noGameEnd'));
export function winGame(g: Game, pid: number) { if (g.players.some(q => q.id !== pid && !q.lost && (noGameEnd(g, q.id) || q.b4gGraceT === g.turn))) { log(g, `${g.players[pid].name} can't win the game.`); return; } log(g, `${g.players[pid].name} wins the game!`); for (const q of g.players) if (q.id !== pid && !q.lost) lose(g, q, `${g.players[pid].name} won`); }
function lose(g: Game, p: Player, why: string) {
  if (noGameEnd(g, p.id)) { p.drewEmpty = false; if (p.angelWhy !== why) { p.angelWhy = why; log(g, `${p.name} can't lose the game (${why}).`); } return; }
  delete p.angelWhy;
  p.lost = true; log(g, `${p.name} loses (${why}).`);
  if (g.monarch === p.id) { const nx = g.active === p.id ? nextAlive(g, p.id) : g.active; g.monarch = undefined; if (nx !== p.id && !g.players[nx].lost) becomeMonarch(g, nx); }
  p.exile.push(...p.battlefield.filter(c => !c.token)); p.battlefield = [];
  g.stack = g.stack.filter(s => s.controller !== p.id); g.pending = g.pending.filter(x => x.controller !== p.id);
  if (g.choice?.controller === p.id) g.choice = null;
  if (g.decision?.pid === p.id) { g.decision = null; g.res = null; }
  for (const c of attackers(g)) if (c.attacking === p.id) delete c.attacking;
  if (g.priority === p.id) g.priority = nextAlive(g, p.id);
  g.blockersDone = g.blockersDone.filter(x => x !== p.id);
  const a = alive(g); if (a.length === 1 && !g.players.some(q => q.id !== a[0].id && !q.lost && (noGameEnd(g, q.id) || q.b4gGraceT === g.turn))) { g.winner = a[0].id; g.priority = null; log(g, `${a[0].name} wins the game!`); }
}

/** CR 903.9a state-based action: a commander in a graveyard or exile since state-based actions were last checked may be
 *  put into the command zone by its owner. A commander exiled and returned during the resolution of one spell or ability
 *  (e.g. blinked) is back before this check, exactly as the rules allow. */
function cmdZoneOf(g: Game, uid: number): 'graveyard' | 'exile' | null {
  for (const p of g.players) { if (p.graveyard.some(c => c.uid === uid)) return 'graveyard'; if (p.exile.some(c => c.uid === uid)) return 'exile'; }
  return null;
}
function cmdToCommand(g: Game, c: Card, zone: 'graveyard' | 'exile') {
  const loc = locate(g, c.uid); if (!loc) return;
  const arr = loc.p[zone] as Card[]; arr.splice(arr.indexOf(c), 1);
  g.players[c.owner].command.push(c);
  if (zone === 'graveyard') emit(g, 'leaveGy', { player: loc.p.id, from: 'graveyard' }, c);
  log(g, `${g.players[c.owner].name} puts ${nm(c)} into the command zone.`);
}
function cmdAnswer(g: Game, c: Card, zone: 'graveyard' | 'exile', yes: boolean) {
  (g.cmdSeen ??= {})[c.uid] = zone;
  if (yes) cmdToCommand(g, c, zone); else log(g, `${g.players[c.owner].name} leaves ${nm(c)} in the ${zone}.`);
}
/** AI owner: leave the commander where a waiting effect will bring it back; otherwise take it to the command zone. */
function aiCmdToCommand(g: Game, c: Card, zone: 'graveyard' | 'exile'): boolean {
  const items: { effects?: Effect[]; evCard?: Card; sourceUid?: number }[] = [
    ...g.pending.map(x => ({ effects: x.trig.effects, evCard: x.evCard, sourceUid: x.sourceUid })),
    ...g.stack.map(x => ({ effects: x.effects, evCard: x.evCard, sourceUid: x.sourceUid })),
    ...(g.delayed ?? []).map(x => ({ effects: x.effects, evCard: x.evCard, sourceUid: x.sourceUid })),
  ];
  for (const it of items) {
    if (it.evCard?.uid !== c.uid && it.sourceUid !== c.uid) continue;
    if (/return|Ret|persist|undying|flicker|reanim/i.test(JSON.stringify(it.effects ?? []))) return false;
  }
  if (zone === 'exile') {
    if (c.flicker !== undefined) return false;
    if ((g.oRing ?? []).some(r => r.uid === c.uid)) return false;
    if ((g.jail ?? []).some(r => r.uid === c.uid)) return false;
  }
  return true;
}
function commanderSBA(g: Game): void {
  if (!g.started || g.decision) return;
  const seen = (g.cmdSeen ??= {});
  for (let guard = 0; guard < 30; guard++) {
    let next: { c: Card; zone: 'graveyard' | 'exile' } | undefined;
    outer: for (const p of g.players) for (const zone of ['graveyard', 'exile'] as const) for (const c of p[zone]) {
      if (!isCommander(g, c)) continue;
      if (seen[c.uid] !== zone) { next = { c, zone }; break outer; }
    }
    if (!next) break;
    const { c, zone } = next; const owner = g.players[c.owner];
    if (owner.lost) { seen[c.uid] = zone; continue; }
    if (owner.human) {
      g.decision = { key: `cmdzone:${c.uid}`, kind: 'may', pid: owner.id, src: c.id, text: `${nm(c)} is in your ${zone}. Put it into the command zone?` };
      return;
    }
    cmdAnswer(g, c, zone, aiCmdToCommand(g, c, zone));
  }
  // commanders that left the graveyard/exile reset, so a later arrival is offered again
  for (const k of Object.keys(seen)) if (!cmdZoneOf(g, +k)) seen[+k] = null;
}


function zoneOfUid(g: Game, uid: number): string | null {
  const l = locate(g, uid); if (l) return l.zone as Zone;
  if (g.stack.some(s => s.card?.uid === uid)) return 'stack';
  return null;
}
/** CR 903.9b: if a commander would be put into its owner's hand or library from anywhere, its owner may put it into the
 *  command zone instead. Detected from zone changes since the last scan (run between effects, after draws and in checkState). */
function cmdHandLibScan(g: Game): void {
  const seen = (g.cmdHLSeen ??= {});
  const pend = (g.cmdHLPend ??= []);
  for (const p of g.players) for (const c of [...p.command, ...p.battlefield, ...p.hand, ...p.graveyard, ...p.exile, ...p.library]) {
    if (!isCommander(g, c)) continue;
    const z = zoneOfUid(g, c.uid); if (!z || z === 'stack') continue;
    const prev = seen[c.uid];
    seen[c.uid] = z;
    if (prev === undefined || prev === z) continue;
    if ((z === 'hand' || z === 'library') && !pend.some(x => x.uid === c.uid)) pend.push({ uid: c.uid, zone: z });
  }
  for (const s of g.stack) if (s.card && isCommander(g, s.card)) seen[s.card.uid] = 'stack';
  cmdHandLibResolve(g);
}
function cmdHLToCommand(g: Game, c: Card, zone: 'hand' | 'library') {
  const loc = locate(g, c.uid); if (!loc || loc.zone !== zone) return;
  (loc.p[zone] as Card[]).splice((loc.p[zone] as Card[]).indexOf(c), 1);
  g.players[c.owner].command.push(c);
  (g.cmdHLSeen ??= {})[c.uid] = 'command';
  log(g, `${g.players[c.owner].name} puts ${nm(c)} into the command zone instead of their ${zone}.`);
}
/** AI owner: a commander in hand is castable, so keep it there; one put into the library goes to the command zone. */
const aiCmdHL = (zone: 'hand' | 'library') => zone === 'library';
function cmdHandLibResolve(g: Game): void {
  const pend = (g.cmdHLPend ??= []);
  while (pend.length) {
    if (g.decision) return;
    const x = pend[0]; const loc = locate(g, x.uid);
    if (!loc || loc.zone !== x.zone) { pend.shift(); continue; }
    const c = loc.c; const owner = g.players[c.owner];
    if (owner.lost) { pend.shift(); continue; }
    if (owner.human) {
      g.decision = { key: `cmdhl:${c.uid}`, kind: 'may', pid: owner.id, src: c.id, text: `${nm(c)} would be put into your ${x.zone}. Put it into the command zone instead?` };
      return;
    }
    pend.shift();
    if (aiCmdHL(x.zone)) cmdHLToCommand(g, c, x.zone); else log(g, `${owner.name} leaves ${nm(c)} in their ${x.zone}.`);
  }
}

export function checkState(g: Game) {
  flushTokens(g);
  for (let loop = 0; loop < 12; loop++) {
    layer(g);
    let changed = false;
    for (const p of g.players) for (const c of [...p.battlefield]) {
      if (!p.battlefield.includes(c)) continue;
      const cs = c.counters;
      { const sg = def(c).saga; if (sg && (cs?.lore ?? 0) >= sg && !g.stack.some(it => it.sourceUid === c.uid && it.chapter) && !g.pending.some(x => x.sourceUid === c.uid && x.trig.ev === 'chapter')) { log(g, `${nm(c)} is sacrificed (final chapter).`); destroy(g, c, 'sacrifice'); changed = true; continue; } }
      if (cs && cs['+1/+1'] && cs['-1/-1']) { const m = Math.min(cs['+1/+1'], cs['-1/-1']); cs['+1/+1'] -= m; cs['-1/-1'] -= m; }
      if (isType(c, 'Creature')) {
        if (toughness(g, c) <= 0) { if (c.exileIfDiesT === g.turn) { log(g, `${nm(c)} is exiled instead of dying this turn.`); exileCard(g, c); changed = true; continue; }
          const rd = applyToGyRepl(g, c, 'battlefield', true);
          if (rd === 'exile') { exileCard(g, c); changed = true; continue; }
          if (rd === 'library') { const own = g.players[c.owner]; leave(g, c); frontFace(c); own.library.push(c); shuffle(g, own.library); log(g, `${nm(c)} is shuffled into ${own.name}'s library instead of dying.`); changed = true; continue; }
          noteDeath(g, c); if (c.unearthed) { moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true }); changed = true; continue; } moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true }); log(g, `${nm(c)} dies (0 toughness).`); emit(g, 'dies', { player: c.owner }, c); changed = true; continue; }
        if ((c.damage >= toughness(g, c) || c.deathtouched) && !hasKw(c, 'indestructible')) { const before = p.battlefield.includes(c); destroy(g, c); if (before && !p.battlefield.includes(c)) changed = true; else { c.deathtouched = false; } continue; }
      }
      if (isType(c, 'Planeswalker') && !isType(c, 'Creature') && ctr(c, 'loyalty') <= 0) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)} has no loyalty left.`); emit(g, 'dies', { player: c.owner }, c); changed = true; continue; }
      if (c.attachedTo !== undefined) {
        const h = findCard(g, c.attachedTo);
        if (subtypes(def(c)).includes('Aura') && (!h || (def(c).aura && !validSlot(g, ctl(c), { ...def(c).aura!, f: { ...def(c).aura!.f, ctrl: undefined } }, { card: h.uid })))) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)} falls off (nothing to enchant).`); changed = true; continue; }
        if (h && !subtypes(def(c)).includes('Aura') && subtypes(def(c)).includes('Equipment') && protFromSrc(g, h, c.id)) { delete c.attachedTo; log(g, `${nm(c)} becomes unattached (protection).`); }
        if (!h || (!subtypes(def(c)).includes('Aura') && !isType(h, 'Creature'))) delete c.attachedTo;
      } else if (subtypes(def(c)).includes('Aura') && def(c).aura) { moveCard(g, c, 'graveyard', { quiet: true }); changed = true; continue; }
      if (def(c).sacIfNo && !p.battlefield.some(x => x !== c && matches(g, x, def(c).sacIfNo!, p.id))) { log(g, `${nm(c)} is sacrificed (you control no matching permanents).`); sacrifice(g, c); changed = true; continue; }
    }
    // legend rule (keep the newest)
    for (const p of g.players) {
      const seen = new Map<string, Card>();
      const noLR = p.battlefield.some(s => def(s).statics?.some(st => st.k === 'noLegendRule'));
      const noLRAll = p.battlefield.some(s => def(s).statics?.some(st => st.k === 'noLegendRuleAll'));
      for (const c of [...p.battlefield].reverse()) { if (!def(c).legendary || noLRAll || (noLR && isType(c, 'Creature'))) continue; if (seen.has(def(c).name)) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)}: legend rule.`); changed = true; } else seen.set(def(c).name, c); }
    }
    if (!changed) break;
  }
  layer(g);
  cmdHandLibScan(g);
  b4gScan(g);
  commanderSBA(g);
  for (const p of g.players) {
    if (p.lost || g.winner !== null) continue;
    const cd = Object.entries(p.cmdDamage).find(([, v]) => v >= 21);
    if (p.life <= 0) lose(g, p, 'life 0'); else if ((p.poison ?? 0) >= 10) lose(g, p, '10 poison counters'); else if (cd) lose(g, p, `21 commander damage from ${g.players[parseInt(cd[0])].name}`); else if (p.drewEmpty) lose(g, p, 'drew from empty library');
  }
}

// ---------------- combat ----------------
export const canAttack = (g: Game, c: Card, ignoreStep = false) => !g.players.some(q => q.b4gNoAtkT === g.turn) && (ignoreStep || (g.step === 'attackers' && g.awaiting === 'attack')) && c.owner === g.active && isType(c, 'Creature') && !hasKw(c, 'defender') && !hasKw(c, '_cantattack') && !c.tapped && (!c.sick || hasKw(c, 'haste')) && c.attacking === undefined;
const mustAttack = (c: Card) => c.kardurBy !== undefined || !!def(c).mustAttack || hasKw(c, '_mustattack') || isGoaded(_G!, c) || !!(c.mustAtk && c.mustAtk.t >= _G!.turn) || (!!def(c).statics?.some(s => s.k === 'atkMostLife') && !_G!.players[ctl(c)].battlefield.some(x => def(x).name === 'Silver Surfer, Galactus\'s Herald'));
let _G: Game | null = null;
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
  _G = g;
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
  _G = g; for (const c of p.battlefield) if (mustAttack(c) && canAttack(g, c) && !list.some(l => l.uid === c.uid) && opp.length) {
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
function maybeFinishBlocks(g: Game) { if (g.awaiting === 'block' && defenders(g).every(d => g.blockersDone.includes(d))) { g.awaiting = null; jewelCheck(g); givePriority(g); } }
/** Coveted Jewel: unblocked attackers at its controller → the attacker draws three and gains control of it. */
function jewelCheck(g: Game) { for (const q of g.players) if (q.id !== g.active) for (const j of q.battlefield) if (def(j).jewel && attackers(g).some(a => a.attacking === q.id && !a.blockedBy?.length)) g.pending.push({ controller: q.id, sourceId: j.id, sourceUid: j.uid, trig: { on: 'x', label: 'the attacking player draws three cards and gains control of it', effects: [{ op: 'script', kind: 'jewel' } as Effect] }, event: { player: g.active } }); }
interface Dmg { src: Card; toCard?: Card; toPlayer?: number; amt: number; pw?: boolean }
/** Unblocked/trample damage goes to the attacked planeswalker (if it's still there) or the defending player. */
function hitDef(g: Game, a: Card, amt: number): Dmg {
  if (a.atkPw !== undefined) { const w = findCard(g, a.atkPw); return w && w.owner === a.attacking && isType(w, 'Planeswalker') ? { src: a, toCard: w, amt, pw: true } : { src: a, amt: 0 }; }
  return { src: a, toPlayer: a.attacking, amt };
}
function dealCombat(g: Game, first: boolean, hadFirst = false) {
  for (const p of g.players) for (const c of p.battlefield) delete c.hitVs;
  const strikes = (c: Card) => first ? strikesFirst(c) : (!hadFirst || !hasKw(c, 'first strike') || hasKw(c, 'double strike'));
  const ev: Dmg[] = [];
  for (const a of attackers(g)) {
    if (!strikes(a)) continue; const pw = power(g, a); if (pw <= 0) continue;
    if (!a.blockedBy?.length || def(a).asThoughUnblocked) { ev.push(hitDef(g, a, pw)); continue; }
    const bl = a.blockedBy.map(u => findCard(g, u)).filter((x): x is Card => !!x && (x.blocking === a.uid || (x.alsoBlocking ?? []).includes(a.uid))); let rem = pw;
    bl.forEach((b, i) => {
      const lethal = hasKw(a, 'deathtouch') ? 1 : Math.max(0, toughness(g, b) - b.damage);
      const amt = i === bl.length - 1 && !hasKw(a, 'trample') ? rem : Math.min(rem, lethal);
      if (amt > 0) ev.push({ src: a, toCard: b, amt }); rem -= amt;
    });
    if (rem > 0 && hasKw(a, 'trample')) ev.push(hitDef(g, a, rem));
  }
  for (const p of g.players) for (const b of p.battlefield) {
    if (b.blocking === undefined || !strikes(b)) continue;
    const ats = [b.blocking, ...(b.alsoBlocking ?? [])].map(u => findCard(g, u)).filter((x): x is Card => !!x);
    let remB = power(g, b);
    ats.forEach((a, i) => {
      const lethal = hasKw(b, 'deathtouch') ? 1 : Math.max(0, toughness(g, a) - a.damage);
      const amt = i === ats.length - 1 ? remB : Math.min(remB, lethal);
      if (amt > 0) ev.push({ src: b, toCard: a, amt }); remB -= amt;
    });
  }
  const hits: { src: Card; player: number; amt: number }[] = []; const dealt = new Map<Card, number>();
  (g as Game & { b4gHits?: unknown[] }).b4gHits = [];
  for (const e of ev) {
    if (e.toCard) { const n = dealDamage(g, e.src.id, e.src, { card: e.toCard }, e.amt, true); dealt.set(e.src, (dealt.get(e.src) ?? 0) + (n || 0)); if (n && e.pw) log(g, `${nm(e.src)} deals ${n} combat damage to ${nm(e.toCard)}.`); if (n) emit(g, 'combatDamageCreature', { player: ctl(e.src), amount: n }, e.src, e.toCard);
      if (n && e.pw && e.toCard) emit(g, 'combatDamagePw', { player: ctl(e.src), amount: n }, e.src, e.toCard); }
    else if (e.toPlayer !== undefined) {
      const n = dealDamage(g, e.src.id, e.src, { player: e.toPlayer }, e.amt, true); dealt.set(e.src, (dealt.get(e.src) ?? 0) + (n || 0));
      if (n) { log(g, `${nm(e.src)} deals ${e.amt} combat damage to ${g.players[e.toPlayer].name}.`); hits.push({ src: e.src, player: e.toPlayer, amt: e.amt }); }
      if (n) ((g as Game & { b4gHits?: unknown[] }).b4gHits ??= []).push({ src: e.src.uid, ctl: ctl(e.src), player: e.toPlayer, amt: n, trample: hasKw(e.src, 'trample') });
    }
  }
  for (const h of hits) {
    emit(g, 'combatDamagePlayer', { player: h.player, amount: h.amt }, h.src);
    for (const enc of h.src.encoded ?? []) {
      const still = g.players.some(q => q.exile.some(x => x.uid === enc.uid));
      if (!still) continue;
      g.pending.push({ controller: enc.owner, sourceId: enc.id, sourceUid: enc.uid, trig: { on: 'x', label: `Cipher — you may cast a copy of ${CARDS[enc.id]?.name ?? 'the encoded card'} without paying its mana cost.`, effects: [{ op: 'script', kind: 'cipherCast', text: enc.id, n: enc.uid }] }, event: { player: h.player } });
    }
    if (h.src.grilkaT === g.turn && h.amt > 0) {
      const pid = ctl(h.src);
      for (let i = 0; i < h.amt; i++) { const t = createToken(g, pid, { name: 'Treasure', colors: [], types: ['Artifact'], sub: ['Treasure'], preset: 'Treasure' }, { tapped: true }); }
      log(g, `${nm(h.src)} creates ${h.amt} tapped Treasure token${h.amt === 1 ? '' : 's'}.`);
    }
  }
  for (const h of hits) if (g.monarch === h.player && ctl(h.src) !== h.player) monarchTrig(g, ctl(h.src), 'becomes the monarch (combat damage to the monarch)', [{ op: 'monarch', pl: 'you' }]);
  // 'Whenever one or more creatures you control deal combat damage to a player': once per damaged player
  for (const k of new Set(hits.map(h => `${ctl(h.src)}:${h.player}`))) emit(g, 'combatBatch', { player: +k.split(':')[0], b4gTo: +k.split(':')[1] } as GameEvent);
  for (const [src, n] of dealt) if (n > 0) emit(g, 'combatDamage', { player: ctl(src), amount: n }, src);
  checkState(g);
}

/** Proliferate (CR 701.27): choose any number of permanents and/or players that have a counter, then give each another
 * counter of each kind already there. The choice is stored in the resolution's answers so it survives WAIT. */
export function proliferateChoose(g: Game, ctx: ResCtx, me: number, key: string): void {
  const perms = g.players.flatMap(p => p.battlefield).filter(c => Object.values(c.counters ?? {}).some(v => v > 0));
  const pls = g.players.filter(p => !p.lost && ((p.poison ?? 0) > 0 || (p.experience ?? 0) > 0 || (p.energy ?? 0) > 0)).map(p => p.id);
  if (!perms.length && !pls.length) { log(g, `${g.players[me].name} proliferates (nothing has a counter).`); return; }
  const chosen = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: perms, players: pls, min: 0, max: perms.length + pls.length, zone: 'battlefield', text: `Proliferate: choose any number of permanents and/or players with counters.` });
  for (const u of chosen ?? []) {
    if (u < 0) {
      const pid = -u - 1; const p = g.players[pid]; if (!p) continue;
      for (const k of ['poison', 'experience', 'energy'] as const) if ((p[k] ?? 0) > 0) {
        addPlayerCounters(g, pid, k, 1, me);
      }
      continue;
    }
    const c = perms.find(x => x.uid === u); if (!c || !findCard(g, c.uid)) continue;
    for (const [k, v] of Object.entries({ ...(c.counters ?? {}) })) if (v > 0) addCounters(g, c, k, 1, me);
  }
  log(g, `${g.players[me].name} proliferates.`);
}
