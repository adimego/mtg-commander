import { P3C_SCRIPTS } from './p3c-scripts';
import { P3D_SCRIPTS } from './p3d-scripts';
import { P4B_SCRIPTS } from './p4b-scripts';
import './scripts/register';
// Card scripts: hand-written rules for exact Oracle lines the generic compiler can't express.
// Each entry is keyed by card name, then by the exact normalized line the compiler reported as unparsed
// ("~" = the card's name, lowercase, no trailing period). If Oracle text changes, the key stops matching and
// the card honestly falls back to limited support.
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter } from './types';
import { lineHash, lookupLineOverride } from './grammar/overrides';
import { GINGER, JACE_TOK } from './frc';
import { TREK_SCRIPTS } from './trek-scripts';
import { SOC_SCRIPTS } from './soc-scripts';
import { FIC_SCRIPTS } from './fic-scripts';
import { FIC_LEFTOVERS } from './fic-leftovers';
import { ECC_SCRIPTS } from './ecc-scripts';
import { EOC_SCRIPTS } from './eoc-scripts';
import { FDC_SCRIPTS } from './fdc-scripts';
import { B3_SCRIPTS } from './b3-scripts';
import { B4_SCRIPTS } from './b4-scripts';

type Patch = (d: CardDef) => void;
const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
const YOUR_CREATURES: Filter = { types: ['Creature'], ctrl: 'you' };
const OPP_CREATURES: Filter = { types: ['Creature'], ctrl: 'opp' };
const SOLDIER: TokenSpec = { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] };

/** 'for each opponent, … up to one target … that player controls': one optional slot per opponent (up to 3 in a 4-player pod; extra slots stay empty). */
const eachOpp = (f: Filter, harm = true): TSlot[] => [0, 1, 2].map(i => ({ who: 'perm' as const, f, opt: true, oppIdx: i, harm }));
const chapter = (d: CardDef, n: number[], effects: Effect[], tslots?: TSlot[]) => trig(d, ...n.map(k => T('chapter', effects, { subj: 'self', ifc: { k: 'evAmt', n: k }, label: `chapter ${'I'.repeat(k).replace('IIII', 'IV')}`, tslots })));
const ROBOT: TokenSpec = { name: 'Robot Villain', p: 2, t: 2, colors: [], types: ['Artifact', 'Creature'], sub: ['Robot', 'Villain'] };
export const SCRIPTS: Record<string, Record<string, Patch>> = {
  'Syphon Mind': { 'each other player discards a card. you draw a card for each card discarded this way': d => spell(d, [{ op: 'discard', n: 1, pl: 'opps' }, { op: 'draw', n: 'chosen' }]) },
  'Cut a Deal': { 'each opponent draws a card, then you draw a card for each opponent who drew a card this way': d => spell(d, [S('cutDeal')]) },
  'Overwhelming Stampede': { 'until end of turn, creatures you control gain trample and get +x/+x, where x is the greatest power among creatures you control': d => spell(d, [{ op: 'grant', who: { all: YOUR_CREATURES }, kw: ['trample'] }, { op: 'pump', who: { all: YOUR_CREATURES }, n: { maxPow: { types: ['Creature'] } }, m: { maxPow: { types: ['Creature'] } } }]) },
  'Flame On!': { 'put x +1/+1 counters on target creature, where x is the number of noncreature, nonland cards in your graveyard. it gains flying until end of turn': d => spell(d, [{ op: 'addC', who: 't0', kind: '+1/+1', n: { cards: 'graveyard', pl: 'you', f: { notTypes: ['Creature', 'Land'] } } }, { op: 'grant', who: 't0', kw: ['flying'] }], [{ who: 'perm', f: { types: ['Creature'] } }]) },
  'Royal Talon Fighter Jet': { 'whenever ~ enters or attacks, create a number of 1/1 white soldier creature tokens equal to the number of +1/+1 counters on it': d => { const fx: Effect[] = [{ op: 'token', n: { ctr: '+1/+1', who: 'self' }, tok: SOLDIER }]; trig(d, T('etb', fx, { subj: 'self', label: 'create Soldiers' }), T('attacks', fx, { subj: 'self', label: 'create Soldiers' })); } },
  'Ultimate Nullification': { "exile all creatures and graveyards. put ~ on the bottom of its owner's library": d => spell(d, [{ op: 'exile', who: { all: { types: ['Creature'] } } }, { op: 'exileGrave', pl: 'all' }, S('selfAway', { dest: 'bottom' })]) },
  'Scourglass': { '{t}, sacrifice ~: destroy all permanents except for artifacts and lands. activate only during your upkeep': d => { (d.abilities ??= []).push({ label: 'Destroy all permanents except artifacts and lands', tap: true, sac: true, cond: { k: 'yourUpkeep' }, effects: [{ op: 'destroy', who: { all: { notTypes: ['Artifact', 'Land'] } } }] }); } },
  'Taunt from the Rampart': { "goad all creatures your opponents control. until your next turn, those creatures can't block": d => spell(d, [{ op: 'goad', who: { all: OPP_CREATURES } }, { op: 'grant', who: { all: OPP_CREATURES }, kw: ['_cantblock'], until: 'yourNext' }]) },
  'Hulkbuster Armor': { 'equipped creature has base power and toughness 9/9 and has flying': d => { (d.statics ??= []).push({ k: 'basePT', who: 'attached', p: 9, t: 9 }, { k: 'kw', who: 'attached', kws: ['flying'] }); } },
  'The Wasp, Winsome Avenger': { 'whenever ~ attacks, tap target creature defending player controls': d => trig(d, T('attacks', [{ op: 'tap', who: 't0' }], { subj: 'self', label: 'tap target creature defending player controls', tslots: [{ who: 'perm', f: { types: ['Creature'], defP: true }, harm: true }] })) },
  'Everett K. Ross, Hapless Attaché': { 'whenever an opponent attacks you with two or more creatures, draw a card': d => trig(d, T('youAttack', [{ op: 'draw', n: 1 }], { pl: 'notyou', ifc: { k: 'atkMeGE', n: 2 }, label: 'draw a card' })) },
  'Heart-Shaped Herb': { "{2}, {t}, sacrifice ~: you may sacrifice a creature. if you do, return that card to the battlefield under its owner's control with three +1/+1 counters on it and you become the monarch": d => { (d.abilities ??= []).push({ label: 'Sacrifice a creature; it returns with three +1/+1 counters; become the monarch', mana: { generic: 2 }, tap: true, sac: true, effects: [S('herb')] }); } },
  'Age of Ultron': {
    'i — for each opponent, destroy up to one target nonartifact creature that player controls': d => chapter(d, [1], [{ op: 'destroy', who: 'tr:0-2' }], eachOpp({ types: ['Creature'], notTypes: ['Artifact'] })),
    'iii — artifact creatures you control gain deathtouch until end of turn. put a +1/+1 counter on each of them': d => chapter(d, [3], [{ op: 'grant', who: { all: { types: ['Artifact', 'Creature'], ctrl: 'you' } }, kw: ['deathtouch'] }, { op: 'addC', who: { all: { types: ['Artifact', 'Creature'], ctrl: 'you' } }, kind: '+1/+1', n: 1 }]),
  },
  'Dismantling Wave': {
    'for each opponent, destroy up to one target artifact or enchantment that player controls': d => spell(d, [{ op: 'destroy', who: 'tr:0-2' }], eachOpp({ anyType: ['Artifact', 'Enchantment'] })),
    'when you cycle ~, destroy all artifacts and enchantments': d => trig(d, T('cycled', [{ op: 'destroy', who: { all: { anyType: ['Artifact', 'Enchantment'] } } }], { subj: 'self', label: 'destroy all artifacts and enchantments' })),
  },
  'Tri-Sentinel, Act of Vengeance': { 'when ~ enters, for each opponent, ~ deals 3 damage to up to one target creature that player controls': d => trig(d, T('etb', [{ op: 'damage', who: 'tr:0-2', n: 3 }], { subj: 'self', label: '3 damage to up to one creature of each opponent', tslots: eachOpp({ types: ['Creature'] }) })) },
  "King Solomon's Frogs": { 'when ~ enters, if you cast it, for each opponent, exile up to one target permanent that player controls with mana value 3 or greater. for each permanent exiled this way, its controller draws a card': d => trig(d, T('etb', [S('frogs')], { subj: 'self', ifc: { k: 'wasCast' }, label: 'exile up to one permanent (MV 3+) of each opponent', tslots: eachOpp({ mvGE: 3 }) })) },
  'Kang Dynasty': {
    'i, ii — for each opponent, tap up to one target creature that player controls. goad those creatures. until your next turn, whenever any of those creatures deals combat damage to a player, draw a card': d => chapter(d, [1, 2], [{ op: 'tap', who: 'tr:0-2' }, { op: 'goad', who: 'tr:0-2' }, { op: 'watch', who: 'tr:0-2', kind: 'combatDamagePlayer', until: 'yourNext', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], eachOpp({ types: ['Creature'] })),
    "iii — target creature you control gets +1/+1 until end of turn for each card in your hand and can't be blocked this turn": d => chapter(d, [3], [{ op: 'pump', who: 't0', n: { cards: 'hand', pl: 'you' }, m: { cards: 'hand', pl: 'you' } }, { op: 'grant', who: 't0', kw: ['_unblockable'] }], [{ who: 'perm', f: YOUR_CREATURES }]),
  },
  'Killmonger, Ruthless Usurper': { 'whenever ~ attacks, ~ gets +1/+0 until end of turn for each artifact defending player controls': d => trig(d, T('attacks', [{ op: 'pump', who: 'self', n: { count: { types: ['Artifact'] }, pl: 'def' }, m: 0 }], { subj: 'self', label: '+1/+0 per artifact defending player controls' })) },
  'Storm, Queen of Wakanda': { "whenever ~ attacks, until end of turn, another target attacking creature gains flying and gets +x/+0, where x is ~'s power": d => trig(d, T('attacks', [{ op: 'grant', who: 't0', kw: ['flying'] }, { op: 'pump', who: 't0', n: { pow: 'self' }, m: 0 }], { subj: 'self', label: 'another attacker gains flying and +X/+0', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true, other: true } }] })) },
  'Shuri, the Black Panther': { 'whenever ~ attacks, draw a card if you control three or more artifacts. then if you control six or more artifacts, creatures you control get +2/+2 until end of turn': d => trig(d, T('attacks', [{ op: 'if', cond: { k: 'control', f: { types: ['Artifact'] }, n: 3 }, sub: [{ op: 'draw', n: 1 }] }, { op: 'if', cond: { k: 'control', f: { types: ['Artifact'] }, n: 6 }, sub: [{ op: 'pump', who: { all: YOUR_CREATURES }, n: 2, m: 2 }] }], { subj: 'self', label: 'draw / +2/+2 with artifacts' })) },
  'Loyal Guardian': { 'lieutenant — at the beginning of combat on your turn, if you control your commander, put a +1/+1 counter on each creature you control': d => trig(d, T('beginCombat', [{ op: 'addC', who: { all: YOUR_CREATURES }, kind: '+1/+1', n: 1 }], { pl: 'you', ifc: { k: 'ctlCommander' }, label: 'lieutenant: +1/+1 counter on each creature you control' })) },
  'Vibranium Strike Gauntlets': { 'equipped creature gets +3/+0 and has trample and "whenever ~ deals combat damage to a player, draw a card."': d => { (d.statics ??= []).push({ k: 'pt', who: 'attached', p: 3, t: 0 }, { k: 'kw', who: 'attached', kws: ['trample'] }); trig(d, T('combatDamagePlayer', [{ op: 'draw', n: 1 }], { subj: 'attached', label: 'draw a card' })); } },
  'Hammer of Nazahn': { 'whenever ~ or another equipment you control enters, you may attach that equipment to target creature you control': d => trig(d, T('etb', [{ op: 'may', text: 'attach that Equipment', sub: [{ op: 'attach', who: 'ev', other: 't0' }] }], { subj: 'any', f: { types: ['Artifact'], anyType: ['Equipment'], ctrl: 'you' }, label: 'attach that Equipment', tslots: [{ who: 'perm', f: YOUR_CREATURES }] })) },
  'The Fantasticar': { 'whenever you cast a noncreature spell, you may have ~ become an artifact creature until end of turn': d => trig(d, T('cast', [{ op: 'may', text: 'have it become an artifact creature until end of turn', sub: [{ op: 'becomes', who: 'self', ce: { addTypes: ['Artifact', 'Creature'] }, until: 'eot' }] }], { pl: 'you', filter: 'noncreature', label: 'become an artifact creature' } as Partial<TriggerDef>)) },
  'Baron Strucker, HYDRA Overlord': { 'whenever another villain you control enters, you may have it connive. do this only once each turn': d => trig(d, T('etb', [{ op: 'may', text: 'have it connive', sub: [{ op: 'connive', who: 'ev' }] }], { subj: 'other', f: { anyType: ['Villain'], ctrl: 'you' }, once: true, label: 'connive' } as Partial<TriggerDef>)) },
  "Loki's Scepter": { 'when ~ enters, gain control of target creature until end of turn. untap that creature. until end of turn, it becomes a villain in addition to its other types and gains haste': d => trig(d, T('etb', [{ op: 'steal', who: 't0', until: 'eot' }, { op: 'untap', who: 't0' }, { op: 'becomes', who: 't0', ce: { addSub: ['Villain'] }, until: 'eot' }, { op: 'grant', who: 't0', kw: ['haste'] }], { subj: 'self', label: 'gain control of target creature until end of turn', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }] })) },
  'Iron Man, Armored Avenger': { 'whenever ~ attacks, other attacking modified creatures gain flying until end of turn': d => trig(d, T('attacks', [{ op: 'grant', who: { all: { types: ['Creature'], attacking: true, modified: true, other: true } }, kw: ['flying'] }], { subj: 'self', label: 'other attacking modified creatures gain flying' })) },
  'War Machine, Avenging Arsenal': { 'whenever ~ attacks, attacking modified creatures you control gain double strike until end of turn': d => trig(d, T('attacks', [{ op: 'grant', who: { all: { types: ['Creature'], attacking: true, modified: true, ctrl: 'you' } }, kw: ['double strike'] }], { subj: 'self', label: 'attacking modified creatures gain double strike' })) },
  "M'Baku, Jabari Chieftain": {
    'at the beginning of your end step, if there is no monarch, target opponent becomes the monarch': d => trig(d, T('endStep', [{ op: 'monarch', pl: 't0' }], { pl: 'you', ifc: { k: 'noMonarch' }, label: 'target opponent becomes the monarch', tslots: [{ who: 'opp' }] })),
    'whenever a creature attacks one of your opponents, if that player is the monarch, that creature gets +1/+1 and gains trample until end of turn': d => trig(d, T('attacks', [{ op: 'pump', who: 'ev', n: 1, m: 1 }, { op: 'grant', who: 'ev', kw: ['trample'] }], { subj: 'any', f: { types: ['Creature'] }, ifc: { k: 'subjAtkMonarchOpp' }, label: '+1/+1 and trample (attacking the monarch)' })),
  },
  'Love on the Battlefield': { 'whenever you attack with exactly two creatures, those creatures gain first strike until end of turn, then draw a card. whenever either of those creatures deals combat damage to a player this combat, put a +1/+1 counter on it': d => trig(d, T('youAttack', [{ op: 'grant', who: { all: { types: ['Creature'], attacking: true, ctrl: 'you' } }, kw: ['first strike'] }, { op: 'draw', n: 1 }, { op: 'watch', who: { all: { types: ['Creature'], attacking: true, ctrl: 'you' } }, kind: 'combatDamagePlayer', until: 'combat' as never, text: 'put a +1/+1 counter on it', sub: [{ op: 'addC', who: 'ev', kind: '+1/+1', n: 1 }] }], { pl: 'you', ifc: { k: 'evAmt', n: 2, max: 2 }, label: 'first strike, draw a card' })) },
  'Lockjaw, Slobbering Teleporter': { "at the beginning of combat on your turn, if you've cast a noncreature spell this turn, put a +1/+1 counter on ~. when you do, ~ and up to one other target creature you control can't be blocked this turn": d => trig(d, T('beginCombat', [{ op: 'reflex', kind: 'always', sub: [{ op: 'addC', who: 'self', kind: '+1/+1', n: 1 }], rt: { label: "Lockjaw and up to one other creature can't be blocked", effects: [{ op: 'grant', who: 'self', kw: ['_unblockable'] }, { op: 'grant', who: 't0', kw: ['_unblockable'] }], tslots: [{ who: 'perm', f: { ...YOUR_CREATURES, other: true }, opt: true }] } }], { pl: 'you', ifc: { k: 'castNoncThisTurn' }, label: '+1/+1 counter' })) },
  'Invisible Woman': { "whenever you attack, you may pay {r}{g}{w}{u}. when you do, target creature gets +1/+0 until end of turn for each creature you control and can't be blocked this turn": d => trig(d, T('youAttack', [{ op: 'reflex', sub: [{ op: 'may', text: 'pay {R}{G}{W}{U}', ifPaid: { generic: 0, R: 1, G: 1, W: 1, U: 1 } }], rt: { label: "+1/+0 per creature you control and can't be blocked", effects: [{ op: 'pump', who: 't0', n: { count: YOUR_CREATURES }, m: 0 }, { op: 'grant', who: 't0', kw: ['_unblockable'] }], tslots: [{ who: 'perm', f: { types: ['Creature'] } }] } }], { pl: 'you', label: 'may pay {R}{G}{W}{U}' })) },
  'Speed, Young Avenger': { "whenever you cast a noncreature spell, you may pay {1}. when you do, target creature with haste can't be blocked this turn except by creatures with haste": d => trig(d, T('cast', [{ op: 'reflex', sub: [{ op: 'may', text: 'pay {1}', ifPaid: { generic: 1 } }], rt: { label: "can't be blocked except by creatures with haste", effects: [{ op: 'grant', who: 't0', kw: ['_hasteonly'] }], tslots: [{ who: 'perm', f: { types: ['Creature'], kw: 'haste' } }] } }], { pl: 'you', filter: 'noncreature', label: 'may pay {1}' } as Partial<TriggerDef>)) },
  'Okoye, Mighty and Adored': { 'at the beginning of combat on your turn, put a +1/+1 counter on target creature. whenever that creature attacks the monarch this turn, it gains double strike and trample until end of turn': d => trig(d, T('beginCombat', [{ op: 'addC', who: 't0', kind: '+1/+1', n: 1 }, { op: 'watch', who: 't0', kind: 'attacks', until: 'eot', text: 'double strike and trample (attacking the monarch)', sub: [{ op: 'if', cond: { k: 'evAtkMonarch' }, sub: [{ op: 'grant', who: 'ev', kw: ['double strike', 'trample'] }] }] }], { pl: 'you', label: '+1/+1 counter on target creature', tslots: [{ who: 'perm', f: { types: ['Creature'] } }] })) },
  'Baxter Building': { '{4}, {t}: add four mana in any combination of colors': d => { (d.abilities ??= []).push({ label: 'Add four mana in any combination of colors', mana: { generic: 4 }, tap: true, effects: [{ op: 'addMana', n: 4, mana: ['ANY'] }] }); } },
  "T'Chaka, Venerable King": {
    'when ~ enters, mill three cards, then you may put an artifact or land card from among the milled cards into your hand': d => trig(d, T('etb', [{ op: 'mill', n: 3, pl: 'you' }, S('tchaka')], { subj: 'self', label: 'mill three; maybe take an artifact or land' })),
    '{3}, exile ~ from your graveyard: you become the monarch. activate only if you control your commander': d => { (d.abilities ??= []).push({ label: 'Become the monarch', mana: { generic: 3 }, zone: 'graveyard', exileSelf: true, cond: { k: 'ctlCommander' }, effects: [{ op: 'monarch', pl: 'you' }] }); },
  },
  'Loyal Retainers': { 'sacrifice ~: return target legendary creature card from your graveyard to the battlefield. activate only during your turn, before attackers are declared': d => { (d.abilities ??= []).push({ label: 'Return a legendary creature card', sac: true, cond: { k: 'yourTurnPreAtk' }, tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'], legendary: true } }], effects: [{ op: 'ret', who: 't0', dest: 'battlefield' }] }); } },
  "N'Yami-Class Mother Ship": { "whenever ~ deals combat damage to a player, look at the top card of your library. if it's a permanent card, you may put it onto the battlefield. if you don't put it onto the battlefield, put it into your hand": d => trig(d, T('combatDamagePlayer', [S('nyami')], { subj: 'self', label: 'top card onto the battlefield or into your hand' })) },
  'Genesis Ultimatum': { 'look at the top five cards of your library. put any number of permanent cards from among them onto the battlefield and the rest into your hand. exile ~': d => spell(d, [S('genesis'), S('selfAway', { dest: 'exile' })]) },
  'Expressive Iteration': { 'look at the top three cards of your library. put one of them into your hand, put one of them on the bottom of your library, and exile one of them. you may play the exiled card this turn': d => spell(d, [S('expressive')]) },
  'Wakanda Forever!': { 'reveal the top six cards of your library. you may put a permanent card from among them onto the battlefield with an indestructible counter on it. you may put a permanent card from among them into your hand. put the rest into your graveyard': d => spell(d, [S('wakanda')]) },
  'Chaos Warp': { "the owner of target permanent shuffles it into their library, then reveals the top card of their library. if it's a permanent card, they put it onto the battlefield": d => spell(d, [S('chaosWarp')], [{ who: 'perm', harm: true }]) },
  'Titan of Littjara': { 'whenever ~ enters or attacks, you may draw a card for each other creature you control that shares a creature type with it. if you do, discard a card': d => trig(d, T('etb', [S('titan')], { subj: 'self', label: 'draw per creature sharing a type, then discard' }), T('attacks', [S('titan')], { subj: 'self', label: 'draw per creature sharing a type, then discard' })) },
  'Damocles Base, Sword of Kang': { 'whenever ~ deals combat damage to a player, that player faces a villainous choice — they sacrifice a nontoken creature, or they lose 2 life and you draw two cards': d => trig(d, T('combatDamagePlayer', [S('villain')], { subj: 'self', label: 'villainous choice' })) },
  'Avenge': {
    '~ costs {2} less to cast if a player attacked you during their last turn': d => { d.costLessIf = { n: 2, cond: { k: 'attackedLastTurn' } }; },
    'destroy all creatures. you gain 1 life for each creature destroyed this way': d => spell(d, [S('avenge')]),
  },
  'Heroic Return': {
    '~ costs {2} less to cast if a creature is attacking you': d => { d.costLessIf = { n: 2, cond: { k: 'atkMeGE', n: 1 } }; },
    'return target creature card from your graveyard to the battlefield. if a hero enters this way, it enters with two additional +1/+1 counters on it': d => spell(d, [S('retHero', { n: 2 })], [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }]),
  },
  'Metalwork Colossus': { '~ costs {x} less to cast, where x is the total mana value of noncreature artifacts you control': d => { d.selfCostLess = { n: 1, per: { mvSum: { types: ['Artifact'], notTypes: ['Creature'] } } }; } },
  'Winter Soldier, Reborn Avenger': { "whenever ~ attacks, return target creature card with mana value less than or equal to ~'s power from your graveyard to the battlefield. if a hero enters this way, it enters with an additional +1/+1 counter on it": d => trig(d, T('attacks', [S('retHero', { n: 1 })], { subj: 'self', label: 'return a creature card with MV ≤ power', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'], mvLEPow: true } }] })) },
  'West Coast Expansion': { 'draw x cards. if x is 5 or more, you may cast a hero spell from your hand without paying its mana cost': d => spell(d, [S('westCoast')]) },
  'Crystal, Inhuman Princess': { 'whenever you cast a noncreature spell, ~ deals x damage to each opponent, where x is the number of colors that spell is': d => trig(d, T('cast', [{ op: 'damage', pl: 'opps', n: { colorsOf: 'ev' } }], { pl: 'you', filter: 'noncreature', label: 'X damage to each opponent (colors of that spell)' } as Partial<TriggerDef>)) },
  'First Family': { "you draw x cards and gain x life, where x is the number of colors among permanents you control and spells you've cast this turn": d => spell(d, [{ op: 'draw', n: { ffColors: true } }, { op: 'gain', n: { ffColors: true }, pl: 'you' }]) },
  'Namor, Atlantean King': { 'whenever ~ attacks a player who has more life than you, other creatures you control attacking that player get +2/+0 until end of turn': d => trig(d, T('attacks', [S('namor')], { subj: 'self', ifc: { k: 'atkMoreLife' }, label: 'others attacking that player get +2/+0' })) },
  'Alicia Masters, Skilled Sculptor': { 'sense the good — at the beginning of your end step, each player gains control of all creatures they own': d => trig(d, T('endStep', [S('alicia')], { pl: 'you', label: 'each player gains control of creatures they own' })) },
  'Moonstone, Harsh Mistress': { 'whenever you discard a card, you may exile that card from your graveyard. if you do, until the end of your next turn, you may play that card': d => trig(d, T('discard', [S('discExile', { until: 'yourNext' })], { pl: 'you', label: 'exile the discarded card; may play it' })) },
  'Containment Construct': { 'whenever you discard a card, you may exile that card from your graveyard. if you do, you may play that card this turn': d => trig(d, T('discard', [S('discExile')], { pl: 'you', label: 'exile the discarded card; may play it this turn' })) },
  'Hawkeye, Avenging Archer': { 'whenever a creature an opponent controls dies, if ~ dealt damage to it this turn, draw a card': d => trig(d, T('dies', [{ op: 'draw', n: 1 }], { subj: 'any', f: OPP_CREATURES, ifc: { k: 'srcDamagedEv' }, label: 'draw a card' })) },
  'Hercules, Olympian Hero': { 'whenever ~ is dealt damage for the first time each turn, put that many +1/+1 counters on ~': d => trig(d, T('dealtDamage', [{ op: 'addC', who: 'self', kind: '+1/+1', n: 'ev' }], { subj: 'self', kindF: 'first', label: 'that many +1/+1 counters' })) },
  'Shang-Chi and the Ten Rings': { 'when the tenth +1/+1 counter is put on ~, you draw five cards and gain 5 life': d => trig(d, T('counterPut', [{ op: 'draw', n: 5 }, { op: 'gain', n: 5, pl: 'you' }], { subj: 'self', ifc: { k: 'ctrCross', kind: '+1/+1', n: 10 }, label: 'draw five, gain 5' })) },
  "Shuri's Fabricator": { '{6}, {t}: return target artifact card from your graveyard to the battlefield with a finality counter on it. activate only as a sorcery': d => { (d.abilities ??= []).push({ label: 'Return an artifact card with a finality counter', mana: { generic: 6 }, tap: true, sorcery: true, tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Artifact'] } }], effects: [{ op: 'ret', who: 't0', dest: 'battlefield' }, { op: 'addC', who: 't0', kind: 'finality', n: 1 }] }); } },
  'Divine Visitation': { 'if one or more creature tokens would be created under your control, that many 4/4 white angel creature tokens with flying and vigilance are created instead': d => { (d.statics ??= []).push({ k: 'angelTokens', who: 'self' }); } },
  'Council of Reeds': { 'the "legend rule" doesn\'t apply to creatures you control': d => { (d.statics ??= []).push({ k: 'noLegendRule', who: 'self' }); } },
  'Fight for the Throne': { 'put a +1/+1 counter on target creature you control. then it fights target creature an opponent controls. when the creature an opponent controls dies this turn, if you control your commander, you become the monarch': d => spell(d, [{ op: 'addC', who: 't0', kind: '+1/+1', n: 1 }, { op: 'fight', who: 't0', other: 't1' }, { op: 'watch', who: 't1', kind: 'dies', until: 'eot', text: 'if you control your commander, you become the monarch', sub: [S('throne')] }], [{ who: 'perm', f: YOUR_CREATURES }, { who: 'perm', f: OPP_CREATURES, harm: true }]) },
  'Glorious Purpose': { 'when the sixth plan counter is put on ~, sacrifice it. if you do, exile the top four cards of your library. you may cast any number of spells from among them without paying their mana costs. put the rest into your hand': d => trig(d, T('counterPut', [S('glorious')], { subj: 'self', ifc: { k: 'ctrCross', kind: 'plan', n: 6 }, label: 'sacrifice; cast spells from the top four free' })) },
  'Black Market Connections': { 'at the beginning of your first main phase, choose one or more —\n• sell contraband — create a treasure token. you lose 1 life.\n• buy information — draw a card. you lose 2 life.\n• hire a mercenary — create a 3/2 colorless shapeshifter creature token with changeling. you lose 3 life': d => trig(d, T('firstMain', [], { pl: 'you', label: 'choose one or more', modes: { min: 1, max: 3, list: [
    { label: 'Sell Contraband — Treasure, lose 1 life', effects: [{ op: 'token', n: 1, tok: { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } as TokenSpec }, { op: 'loseLife', n: 1 }] },
    { label: 'Buy Information — draw, lose 2 life', effects: [{ op: 'draw', n: 1 }, { op: 'loseLife', n: 2 }] },
    { label: 'Hire a Mercenary — 3/2 Shapeshifter, lose 3 life', effects: [{ op: 'token', n: 1, tok: { name: 'Shapeshifter', p: 3, t: 2, colors: [], types: ['Creature'], sub: ['Shapeshifter'], kws: ['changeling'] } }, { op: 'loseLife', n: 3 }] }] } })) },
  'Typhoid Mary, Fractured': { 'whenever ~ attacks, choose one at random. if you discarded a card this turn, you choose one instead.\n• mary — create a treasure token.\n• ~ — draw a card.\n• bloody mary — each opponent loses 2 life and you gain 2 life': d => trig(d, T('attacks', [S('typhoid')], { subj: 'self', label: 'choose one at random (you choose if you discarded this turn)' })) },
  'Kimoyo Beads': { "at the beginning of your end step, choose one that hasn't been chosen —\n• av bead — draw a card.\n• communication bead — create two 1/1 white soldier creature tokens.\n• prime bead — you gain 3 life. exile ~, then return it to the battlefield under its owner's control": d => trig(d, T('endStep', [S('kimoyo')], { pl: 'you', label: "choose one that hasn't been chosen" })) },
  'Tragic Arrogance': { 'for each player, you choose from among the permanents that player controls an artifact, a creature, an enchantment, and a planeswalker. then each player sacrifices all other nonland permanents they control': d => spell(d, [S('tragic')]) },
  'Ant-Man, Elusive Avenger': { "~ can't be blocked by creatures with greater power": d => { (d.keywords ??= []).push('_noblockgtpow'); } },
  'Palace Jailer': { 'when ~ enters, exile target creature an opponent controls until an opponent becomes the monarch': d => trig(d, T('etb', [S('jail')], { subj: 'self', label: 'exile target creature until an opponent becomes the monarch', tslots: [{ who: 'perm', f: OPP_CREATURES, harm: true }] })) },
  'She-Hulk, Wallbreaker': { 'whenever a hero you control becomes blocked, put a +1/+1 counter on that hero for each creature blocking it': d => trig(d, T('blocked', [S('sheHulk')], { subj: 'any', f: { types: ['Creature'], sub: ['Hero'], ctrl: 'you' } as Filter, label: '+1/+1 counter per blocker' })) },
  'Human Torch': { 'whenever ~ attacks, you may pay {r}{g}{w}{u}. if you do, until end of turn, whenever ~ deals combat damage to an opponent, ~ deals that much damage to each other opponent': d => trig(d, T('attacks', [{ op: 'may', text: 'pay {R}{G}{W}{U}', ifPaid: { generic: 0, R: 1, G: 1, W: 1, U: 1 }, sub: [{ op: 'watch', who: 'self', kind: 'combatDamagePlayer', until: 'eot', text: 'that much damage to each other opponent', sub: [S('torch')] }] }], { subj: 'self', label: 'pay {R}{G}{W}{U}: damage spreads to each other opponent' })) },
  'Endless Ranks of HYDRA': { 'whenever your commander enters or attacks, you may pay {1}{b}. if you do, return ~ from your graveyard to your hand': d => { const fx: Effect[] = [{ op: 'may', text: 'pay {1}{B} to return it to your hand', ifPaid: { generic: 1, B: 1 }, sub: [S('gySelf', { dest: 'hand' })] }]; trig(d, ...['etb', 'attacks'].map(ev => T(ev, fx, { subj: 'any', f: { cmdr: 'own' }, gy: true, label: 'pay {1}{B}: return from graveyard to hand' }))); } },
  'Jocasta, Automaton Avenger': { 'whenever you attack with your commander, if ~ is in your graveyard, you may return it to the battlefield tapped and attacking': d => trig(d, T('youAttack', [{ op: 'may', text: 'return it tapped and attacking', sub: [S('gySelf', { dest: 'battlefield' })] }], { pl: 'you', ifc: { k: 'cmdrAttacking' }, gy: true, label: 'return from graveyard tapped and attacking' })) },
  'Propaganda': { "creatures can't attack you unless their controller pays {2} for each creature they control that's attacking you": d => { (d.statics ??= []).push({ k: 'propaganda', who: 'self' }); } },
  'Queen Mother Ramonda': { "as long as you're the monarch, creatures with power 2 or less can't attack you": d => { (d.statics ??= []).push({ k: 'ramonda', who: 'self' }); } },
  'Promise of Loyalty': { "each player puts a vow counter on a creature they control and sacrifices the rest. each of those creatures can't attack you or planeswalkers you control for as long as it has a vow counter on it": d => spell(d, [S('promise')]) },
  'Willie Lumpkin, Postman': { "whenever ~ deals combat damage to an opponent, you draw a card and that player may draw a card. if they do, that player can't attack you or permanents you control during their next turn": d => trig(d, T('combatDamagePlayer', [S('willie')], { subj: 'self', label: 'draw; that player may draw' })) },
  'Photon, Mighty Marvel': { "whenever ~ deals combat damage to a player, add that much mana of any one color. until end of turn, you don't lose this mana as steps and phases end": d => trig(d, T('combatDamagePlayer', [S('photon')], { subj: 'self', label: 'add that much mana of one color' })) },
  'Captain Marvel, Apex Avenger': { "whenever you put one or more counters on another creature, if it's not a kree, you may put the same number and kind of counters on ~": d => trig(d, T('counterPut', [{ op: 'may', text: 'put the same counters on this', sub: [S('copyCtrs')] }], { subj: 'other', f: { types: ['Creature'], notSub: ['Kree'] } as Filter, ifc: { k: 'evByYou' }, label: 'copy the counters' })) },
  'Galactus, Devourer of Worlds': { "insatiable hunger — ~ attacks an opponent with the most life among your opponents each combat if able unless you control a creature named silver surfer, ~'s herald": d => { (d.statics ??= []).push({ k: 'atkMostLife', who: 'self' }); } },
  "Silver Surfer, Galactus's Herald": {
    "when ~ enters, you may search your library for a card named galactus, devourer of worlds, reveal it, put it into your hand, then shuffle": d => trig(d, T('etb', [{ op: 'search', n: 1, f: { name: 'Galactus, Devourer of Worlds' } as Filter, dest: 'hand', text: 'card named Galactus, Devourer of Worlds' }], { subj: 'self', label: 'search for Galactus' })),
    'whenever ~ deals combat damage to a player, until the end of your next turn, target creature attacks that player each combat if able': d => trig(d, T('combatDamagePlayer', [S('surfer')], { subj: 'self', label: 'target creature attacks that player each combat', tslots: [{ who: 'perm', f: { types: ['Creature'] } }] })),
  },
  'The Spear of Bashenga': { 'whenever equipped creature attacks the monarch, destroy target tapped nonland permanent that player controls': d => trig(d, T('attacks', [{ op: 'destroy', who: 't0' }], { subj: 'attached', ifc: { k: 'atkMonarch' }, label: 'destroy target tapped nonland permanent the monarch controls', tslots: [{ who: 'perm', f: { notTypes: ['Land'], tapped: true, defP: true }, harm: true }] })) },
  'Doctor Doom, King of Latveria': { 'whenever you discard one or more land cards, each opponent loses 2 life': d => trig(d, T('discard', [{ op: 'lose', n: 2, pl: 'opps' }], { pl: 'you', subj: 'any', f: { types: ['Land'] }, batch: true, label: 'each opponent loses 2 life' })) },
  'Puppet Master, String Puller': { 'whenever one or more goaded creatures deal combat damage to one of your opponents, create a treasure token': d => trig(d, T('combatDamagePlayer', [{ op: 'token', n: 1, tok: { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } as TokenSpec }], { pl: 'opp', subj: 'any', f: { goaded: true } as Filter, batch: true, label: 'create a Treasure' })) },
  'Quicksilver, Speedster': { 'as long as ~ is tapped, you may cast spells as though they had flash': d => { (d.statics ??= []).push({ k: 'flashIfTapped', who: 'self' }); } },
  'Captain Mar-Vell, Space-Born': { 'cosmic awareness — as long as an opponent has cast a spell this turn, you may cast spells as though they had flash': d => { (d.statics ??= []).push({ k: 'flashIfOppCast', who: 'self' }); } },
  'Spark Double': { "you may have ~ enter as a copy of a creature or planeswalker you control, except it enters with an additional +1/+1 counter on it if it's a creature, it enters with an additional loyalty counter on it if it's a planeswalker, and it isn't legendary": d => { d.asEnters = [S('cloneSpark')]; } },
  'Chameleon, Master of Disguise': { 'you may have ~ enter as a copy of a creature you control, except his name is ~': d => { d.asEnters = [S('clone')]; } },
  'Mirage Mirror': { '{2}: ~ becomes a copy of target artifact, creature, enchantment, or land until end of turn': d => { (d.abilities ??= []).push({ label: 'Become a copy until end of turn', mana: { generic: 2 }, tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Creature', 'Enchantment', 'Land'] } }], effects: [S('mirage')] }); } },
  'Ancestral Communion': { 'when you cast ~ while you control your commander, copy ~. you may choose a new target for the copy': d => trig(d, T('castSelf', [S('copySpell')], { ifc: { k: 'ctlCommander' }, label: 'copy this spell' })) },
  'Hatut Zeraze Strike Force': { "when you cast ~, copy it for each time you've cast your commander from the command zone this game": d => trig(d, T('castSelf', [S('copySpellCmd')], { label: 'copy it per commander cast from the command zone' })) },
  'Galvanic Iteration': { 'when you next cast an instant or sorcery spell this turn, copy that spell. you may choose new targets for the copy': d => spell(d, [S('galvanic')]) },
  'Cosmic Crucible': {
    'at the beginning of your first main phase, add four mana in any combination of colors': d => trig(d, T('firstMain', [S('crucibleMana')], { pl: 'you', label: 'add four mana in any combination of colors' })),
    'whenever you cast a noncreature spell, you may copy it. you may choose new targets for the copy. do this only once each turn': d => trig(d, T('cast', [S('copySpellOnce')], { pl: 'you', filter: 'noncreature', label: 'you may copy it (once each turn)' })),
  },
  'Batroc the Leaper': {
    'multikicker {2}': d => { d.multikicker = 2; },
    '~ enters with a +1/+1 counter on ~ for each time ~ was kicked': d => { d.asEnters = [...(d.asEnters ?? []), S('kickCtr')]; },
    "when ~ enters, ~ deals damage equal to ~'s power to each of up to x targets, where x is the number of times ~ was kicked": d => trig(d, T('etb', [S('batroc')], { subj: 'self', label: "damage equal to its power to each of up to X targets", tslots: Array.from({ length: 8 }, (_, i) => ({ who: 'any' as const, opt: true, harm: true, xIdx: i, grp: 1 })) })),
  },
  'Collective Effort': {
    'escalate—tap an untapped creature you control': d => { if (d.spell?.modes) d.spell.modes.escalate = true; else (d as { _esc?: boolean })._esc = true; },
    'choose one or more —\n• destroy target creature with power 4 or greater.\n• destroy target enchantment.\n• put a +1/+1 counter on each creature target player controls': d => { d.spell = { effects: [], modes: { min: 1, max: 3, escalate: true, list: [
      { label: 'Destroy target creature with power 4 or greater', tslots: [{ who: 'perm', f: { types: ['Creature'], powGE: 4 }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
      { label: 'Destroy target enchantment', tslots: [{ who: 'perm', f: { types: ['Enchantment'] }, harm: true }], effects: [{ op: 'destroy', who: 't1' }] },
      { label: 'Put a +1/+1 counter on each creature target player controls', tslots: [{ who: 'player' }], effects: [S('tpCounters')] }] } }; },
  },
  'Clever Concealment': { 'any number of target nonland permanents you control phase out': d => spell(d, [S('phaseT')], Array.from({ length: 10 }, () => ({ who: 'perm' as const, f: { notTypes: ['Land'], ctrl: 'you' } as Filter, opt: true, grp: 1 }))) },
  'Vision, Synthezoid Avenger': { "whenever a player casts a spell, if it isn't that player's turn, choose one —\n• put a +1/+1 counter on ~.\n• ~ phases out": d => trig(d, T('cast', [S('vision')], { pl: 'any', label: "+1/+1 counter or phase out (spell cast on another player's turn)" })) },
  "Doom's Time Platform": { "whenever you attack, exile target nonland card from your graveyard with two time counters on it. if it doesn't have suspend, it gains suspend": d => trig(d, T('youAttack', [S('suspendT0')], { pl: 'you', label: 'exile target nonland card from your graveyard with two time counters (suspend)', tslots: [{ who: 'card', zoneOwner: 'you', f: { notTypes: ['Land'] } }] })) },
  'Kang Prime': { "whenever ~ enters or attacks, exile cards from the top of your library until you exile a nonland card. put two time counters on that card. if it doesn't have suspend, it gains suspend": d => trig(d, ...['etb', 'attacks'].map(ev => T(ev, [S('kang')], { subj: 'self', label: 'exile until a nonland card; suspend it with two time counters' }))) },
  'Molecule Man': { 'nonland cards in your hand have miracle {0}': d => { d.miracle0 = true; } },
  'Negative Zone Portal': { "at the beginning of your upkeep, if there are four or more creature cards exiled with ~, flip a coin. if you lose the flip, sacrifice ~ and return a card exiled with it at random to its owner's hand": d => { const a = d.abilities?.[0]; if (a) a.effects.splice(1, a.effects.length - 1, S('nzpTag')); trig(d, T('upkeep', [S('nzpFlip')], { pl: 'you', label: 'if four or more creature cards are exiled with it, flip a coin' })); } },

  'Mister Fantastic': { '{r}{g}{w}{u}, {t}: copy target triggered ability you control twice. you may choose new targets for the copies': d => { (d.abilities ??= []).push({ label: 'Copy target triggered ability you control twice', tap: true, mana: { generic: 0, R: 1, G: 1, W: 1, U: 1 }, tslots: [{ who: 'ability', label: 'triggered ability you control' }], effects: [S('copyTrig')] }); } },
  'Annie Joins Up': { 'if a triggered ability of a legendary creature you control triggers, that ability triggers an additional time': d => { d.legendTrigTwice = true; } },

  'Living Laser': { "whenever ~ attacks, for each card you've discarded this turn, create a token that's a copy of ~, except the token isn't legendary. the tokens enter tapped and attacking. exile the tokens at the beginning of the next end step": d => trig(d, T('attacks', [S('laser')], { subj: 'self', label: "a tapped and attacking token copy for each card you've discarded this turn" })) },
  'Loki, the Deceiver': {
    "whenever ~ attacks, create a tapped and attacking token that's a copy of another target villain you control, except it isn't legendary and it's an illusion in addition to its other types. sacrifice that token at the beginning of the next end step": d => trig(d, T('attacks', [S('loki')], { subj: 'self', label: 'tapped and attacking token copy of another target Villain you control', tslots: [{ who: 'perm', f: { types: ['Creature'], sub: ['Villain'], ctrl: 'you', other: true } as Filter }] })),
    'whenever one or more villains you control deal combat damage to a player, draw a card': d => trig(d, T('combatDamagePlayer', [{ op: 'draw', n: 1 }], { pl: 'any', subj: 'any', f: { sub: ['Villain'], ctrl: 'you' } as Filter, batch: true, label: 'draw a card' })),
  },
  'Folk Hero': { 'commander creatures you own have "whenever you cast a spell that shares a creature type with ~, draw a card. this ability triggers only once each turn."': d => trig(d, T('cast', [S('folkHero')], { pl: 'you', label: 'commander creatures you own: draw a card if the spell shares a creature type (once each turn)' })) },
  'Heroic Sacrifice': { 'choose target creature you control. until end of turn, all damage that would be dealt to you and creatures you control is dealt to the chosen creature instead. when that creature dies this turn, put its counters on up to one target creature you control and draw a card': d => spell(d, [S('heroic')], [{ who: 'perm', f: YOUR_CREATURES }]) },
  'Archnemesis': {
    'enchant opponent': d => { d.asEnters = [...(d.asEnters ?? []), S('archEnter')]; },
    'whenever you attack enchanted player, that player loses 2 life. you draw a card and gain 2 life': d => trig(d, T('youAttack', [S('archAtk')], { pl: 'you', label: 'enchanted player loses 2 life; you draw a card and gain 2 life' })),
    'whenever a player attacks you, you may attach ~ to that player': d => trig(d, T('youAttack', [S('archMove')], { pl: 'any', label: 'you may attach it to the attacking player' })),
  },
  'Black Bolt, Inhuman King': { 'lethal voice — whenever ~ becomes the target of a spell or ability an opponent controls, destroy target nonland permanent that player controls': d => trig(d, T('targeted', [S('blackBolt')], { subj: 'self', label: 'destroy target nonland permanent that player controls' })) },
  'Captain America, Living Legend': { "whenever a creature you control becomes tapped during your turn, if it's the first time that creature has become tapped this turn, untap it": d => { (d.keywords ??= []).push('_capUntap'); } },

  'Scarlet Witch, Chaotic Avenger': { 'whenever ~ deals combat damage to a player, look at the top two cards of your library, then exile them face down. then you may cast a hero or noncreature spell from among cards exiled with ~ without paying its mana cost': d => trig(d, T('combatDamagePlayer', [S('witch')], { subj: 'self', label: 'exile the top two cards; you may cast a Hero or noncreature spell from among them free' })) },
  'Gift of Immortality': { "when enchanted creature dies, return that card to the battlefield under its owner's control. return ~ to the battlefield attached to that creature at the beginning of the next end step": d => trig(d, T('dies', [S('gift')], { subj: 'attached', label: 'return that creature; return this at the next end step attached to it' })) },
  'Conduit of Worlds': {
    'you may play lands from your graveyard': d => { d.landsFromGy = true; },
    "{t}: choose target nonland permanent card in your graveyard. if you haven't cast a spell this turn, you may cast that card. if you do, you can't cast additional spells this turn. activate only as a sorcery": d => { (d.abilities ??= []).push({ label: 'Cast target nonland permanent card from your graveyard (if no spell cast this turn)', tap: true, sorcery: true, tslots: [{ who: 'card', zoneOwner: 'you', f: { notTypes: ['Land', 'Instant', 'Sorcery'] } }], effects: [S('conduit')] } as never); },
  },
  'Coveted Jewel': { "whenever one or more creatures an opponent controls attack you and aren't blocked, that player draws three cards and gains control of ~. untap it": d => { d.jewel = true; } },
  'The Thing': { 'whenever ~ attacks, you may pay {r}{g}{w}{u}. when you do, double the number of each kind of counter on any number of target permanents you control': d => trig(d, T('attacks', [{ op: 'may', text: 'pay {R}{G}{W}{U}', ifPaid: { generic: 0, R: 1, G: 1, W: 1, U: 1 }, sub: [S('thingDbl')] }], { subj: 'self', label: 'pay {R}{G}{W}{U}: double counters on your permanents' })) },
  'Dragon Man, Reformed Robot': {
    "~'s power is equal to the greatest mana value among noncreature permanents you control and noncreature cards in your graveyard": d => { (d.statics ??= []).push({ k: 'pt', who: 'self', p: { mvMaxNC: true }, t: 0 }); },
    'you may cast ~ from your graveyard by discarding a card in addition to paying its other costs': d => { d.gyDiscard = true; },
  },
  'Power Pack': { 'whenever ~ deals combat damage to a player, exile target instant or sorcery card from your graveyard chosen at random. at the beginning of your next upkeep, you may cast that card without paying its mana cost. if that spell would be put into your graveyard, exile it instead': d => trig(d, T('combatDamagePlayer', [S('ppack')], { subj: 'self', label: 'exile a random instant or sorcery from your graveyard; cast it free next upkeep' })) },
  "Mind's Dilation": { "whenever an opponent casts their first spell each turn, that player exiles the top card of their library. if it's a nonland card, you may cast it without paying its mana cost": d => trig(d, T('cast', [S('dilation')], { pl: 'opp', nth: { k: 'n', n: 1 }, label: "that player exiles their top card; you may cast it free" })) },
  'Extract Power': { "look at the top card of each player's library, then exile those cards face down. you may play them without paying their mana costs for as long as they remain exiled": d => spell(d, [S('extract')]) },
  'Helmut Zemo, Mastermind': { "whenever ~ attacks, you may cast target instant or sorcery card with mana value less than or equal to ~'s power from your graveyard. if that spell would be put into your graveyard, exile it instead. if you cast a spell this way, put a +1/+1 counter on ~": d => trig(d, T('attacks', [S('zemo')], { subj: 'self', label: 'you may cast an instant or sorcery (MV ≤ its power) from your graveyard', tslots: [{ who: 'card', zoneOwner: 'you', f: { anyType: ['Instant', 'Sorcery'], mvLEPow: true } as Filter }] })) },
  'Klaw, Master of Sound': {
    'whenever you play a card from exile, ~ gains indestructible until end of turn': d => trig(d, T('playExile', [{ op: 'grant', who: 'self', kw: ['indestructible'] }], { pl: 'you', label: 'gains indestructible until end of turn' })),
    "whenever ~ deals combat damage to a player, look at the top card of that player's library, then exile it face down. you may play it for as long as it remains exiled. mana of any type can be spent to cast a spell this way": d => trig(d, T('combatDamagePlayer', [S('klaw')], { subj: 'self', label: "exile the top card of that player's library; you may play it" })),
  },
  'Lady Loki, Agent of Chaos': { "whenever you cast your first instant, sorcery, or villain spell each turn, exile it, then exile cards from the top of your library until you exile a nonland card. ~ deals damage to each opponent equal to the difference between that spell's mana value and that nonland card's mana value. you may cast that card without paying its mana cost": d => trig(d, T('cast', [S('ladyLoki')], { pl: 'you', nth: { k: 'isv', n: 1 }, label: 'exile it; exile until a nonland card; damage = MV difference; cast it free' })) },
  'Stilt-Man, Towering Terror': { "whenever one or more villains you control deal combat damage to a player, gain control of target noncreature, nonland permanent that player controls until the end of your next turn. it gains \"~ can't be sacrificed\" until the end of your next turn": d => trig(d, T('combatDamagePlayer', [S('stilt')], { pl: 'any', subj: 'any', f: { sub: ['Villain'], ctrl: 'you' } as Filter, batch: true, label: 'gain control of target noncreature, nonland permanent that player controls', tslots: [{ who: 'perm', f: { notTypes: ['Creature', 'Land'], ctrl: 'opp' } as Filter, harm: true }] })) },
  'Lethal Scheme': { 'destroy target creature or planeswalker. each creature that convoked ~ connives': d => spell(d, [{ op: 'destroy', who: 't0' }, S('scheme')], [{ who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] } as Filter, harm: true }]) },
  'Currency Converter': {
    'whenever you discard a card, you may exile that card from your graveyard': d => trig(d, T('discard', [S('ccExile')], { pl: 'you', subj: 'any', label: 'you may exile that card from your graveyard' })),
    "{t}: put a card exiled with ~ into its owner's graveyard. if it's a land card, create a treasure token. if it's a nonland card, create a 2/2 black rogue creature token": d => { (d.abilities ??= []).push({ label: 'Put a card exiled with it into its graveyard: Treasure (land) or 2/2 Rogue (nonland)', tap: true, effects: [S('ccUse')] } as never); },
  },
  "Progenitor's Icon": { '{t}: the next spell of the chosen type you cast this turn can be cast as though it had flash': d => { (d.abilities ??= []).push({ label: 'The next spell of the chosen type this turn has flash', tap: true, effects: [S('icon')] } as never); } },
  'Superior Foes of Spider-Man': { 'whenever you cast a spell with mana value 4 or greater, you may exile the top card of your library. if you do, you may play that card until you exile another card with ~': d => trig(d, T('cast', [S('sfoes')], { pl: 'you', f: { mvGE: 4 }, label: 'you may exile the top card of your library; you may play it' })) },

  'Adeline, Resplendent Cathar': { "whenever you attack, for each opponent, create a 1/1 white human creature token that's tapped and attacking that player or a planeswalker they control": d => trig(d, T('youAttack', [S('perOppToken', { tok: { name: 'Human', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Human'] } })], { pl: 'you', label: 'for each opponent, a tapped and attacking 1/1 Human' })) },
  'All-Out Assault': { "when ~ enters, if it's your main phase, there is an additional combat phase after this phase followed by an additional main phase. when you next attack this turn, untap each creature you control": d => trig(d, T('etb', [S('assault')], { subj: 'self', ifc: { k: 'yourMain' }, label: 'additional combat; untap creatures the next time you attack' })) },
  'Command Bridge': { 'when ~ enters, sacrifice it unless you tap an untapped permanent you control': d => trig(d, T('etb', [S('bridgeUnless')], { subj: 'self', label: 'sacrifice it unless you tap a permanent' })) },
  'Crackling Doom': { '~ deals 2 damage to each opponent. each opponent sacrifices a creature with the greatest power among creatures that player controls': d => spell(d, [S('crackling')]) },
  'Desperate Measures': { 'target creature gets +1/-1 until end of turn. when it dies under your control this turn, draw two cards': d => spell(d, [{ op: 'pump', who: 't0', n: 1, m: -1 }, { op: 'watch', who: 't0', kind: 'dies', until: 'eot', text: 'draw two cards', sub: [S('diesDraw', { n: 2 })] }], [{ who: 'perm', f: { types: ['Creature'] } }]) },
  'Dragonfire Blade': {
    'equipped creature gets +2/+2 and has hexproof from monocolored': d => { (d.statics ??= []).push({ k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['hexproof from monocolored'] }); },
    'equip {4}. this ability costs {1} less to activate for each color of the creature it targets': d => { d.equipColorLess = true; (d.abilities ??= []).push({ label: 'Equip {4}', mana: { generic: 4 }, sorcery: true, equip: true, tslots: [{ who: 'perm', f: YOUR_CREATURES }], effects: [{ op: 'attach', who: 'self', other: 't0' }] }); },
  },
  'Enter the Avatar State': { 'until end of turn, target creature you control becomes an avatar in addition to its other types and gains flying, first strike, lifelink, and hexproof': d => spell(d, [{ op: 'becomes', who: 't0', until: 'eot', ce: { addSub: ['Avatar'], addKw: ['flying', 'first strike', 'lifelink', 'hexproof'] } }], [{ who: 'perm', f: YOUR_CREATURES }]) },
  'Fated Firepower': { 'if a source you control would deal damage to an opponent or a permanent an opponent controls, it deals that much damage plus an amount of damage equal to the number of fire counters on ~ instead': d => { (d.statics ??= []).push({ k: 'dmgPlusCtr', who: 'self', ctrKind: 'fire' }); } },
  'Fire Nation Palace': { '{1}{r}, {t}: target creature you control gains firebending 4 until end of turn': d => { (d.abilities ??= []).push({ label: 'Target creature gains firebending 4', mana: { generic: 1, R: 1 }, tap: true, tslots: [{ who: 'perm', f: YOUR_CREATURES }], effects: [{ op: 'grant', who: 't0', kw: ['firebending 4'] }] }); } },
  'Gornog, the Red Reaper': {
    "cowards can't block warriors": d => { (d.statics ??= []).push({ k: 'cowardBlock', who: 'self' }); },
    'whenever one or more warriors you control attack a player, target creature that player controls becomes a coward': d => trig(d, T('attackPlayer', [S('gornog')], { f: { types: ['Warrior'], ctrl: 'you' }, label: 'target creature that player controls becomes a Coward' })),
    'attacking warriors you control get +x/+0, where x is the number of cowards your opponents control': d => { (d.statics ??= []).push({ k: 'pt', who: 'all', f: { types: ['Warrior'], ctrl: 'you', attacking: true }, p: { oppCowards: true }, t: 0 }); },
  },
  'Hexing Squelcher': {
    'ward—pay 2 life': d => { d.wardLife = 2; },
    "spells you control can't be countered": d => { (d.statics ??= []).push({ k: 'spellsUncounterable', who: 'self' }); },
    'other creatures you control have "ward—pay 2 life."': d => { (d.statics ??= []).push({ k: 'wardLifeN', who: 'others', f: { types: ['Creature'], ctrl: 'you' }, n: 2 }); },
  },
  'Infantry Shield': { 'equipped creature has menace and mobilize x, where x is its power': d => { (d.statics ??= []).push({ k: 'kw', who: 'attached', kws: ['menace'] }); const fx: Effect[] = [{ op: 'token', n: { pow: 'attached' }, tok: { name: 'Warrior', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Warrior'] }, tapped: true, attacking: true }, { op: 'delaySac', who: 'created' }]; trig(d, T('attacks', fx, { subj: 'attached', label: 'mobilize X' })); } },
  'Iroas, God of Victory': {
    "as long as your devotion to red and white is less than seven, ~ isn't a creature": d => { (d.statics ??= []).push({ k: 'devotionNotCreature', who: 'self', n: 7, colors: ['R', 'W'] }); },
    'prevent all damage that would be dealt to attacking creatures you control': d => { (d.statics ??= []).push({ k: 'preventAttackers', who: 'self' }); },
  },
  'Isshin, Two Heavens as One': { 'if a creature attacking causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.attackTrigTwice = true; } },
  'Kinbinding': { 'creatures you control get +x/+x, where x is the number of creatures that entered the battlefield under your control this turn': d => { (d.statics ??= []).push({ k: 'pt', who: 'all', f: { types: ['Creature'], ctrl: 'you' }, p: { etbN: true }, t: { etbN: true } }); } },
  'Mardu Siegebreaker': {
    'when ~ enters, exile up to one other target creature you control until ~ leaves the battlefield': d => trig(d, T('etb', [S('ring')], { subj: 'self', label: 'exile up to one other creature you control until this leaves', tslots: [{ who: 'perm', f: { ...YOUR_CREATURES, other: true }, opt: true }] })),
    "whenever ~ attacks, for each opponent, create a tapped token that's a copy of the exiled card attacking that opponent. at the beginning of your next end step, sacrifice those tokens": d => trig(d, T('attacks', [S('siegeAtk')], { subj: 'self', label: 'a tapped and attacking copy of the exiled card for each opponent' })),
  },
  'Mirkwood Bats': { 'whenever you create or sacrifice a token, each opponent loses 1 life': d => trig(d, T('tokenCreated', [{ op: 'lose', n: 1, pl: 'opps' }], { pl: 'you', subj: 'any', label: 'each opponent loses 1 life' }), T('sacrificed', [{ op: 'lose', n: 1, pl: 'opps' }], { pl: 'you', subj: 'any', f: { token: true }, label: 'each opponent loses 1 life' })) },
  'Mirrormind Crown': { "as long as ~ is attached to a creature, the first time you would create one or more tokens each turn, you may instead create that many tokens that are copies of equipped creature": d => { d.crown = true; } },
  'Mondrak, Glory Dominus': { '{1}{w/p}{w/p}, sacrifice two other artifacts and/or creatures: put an indestructible counter on ~': d => { (d.abilities ??= []).push({ label: 'Put an indestructible counter on Mondrak', mana: { generic: 1, phy: ['W', 'W'] }, sacF: { f: { anyType: ['Artifact', 'Creature'], other: true }, n: 2, other: true }, effects: [{ op: 'addC', who: 'self', kind: 'indestructible', n: 1 }] }); } },
  "Morningtide's Light": {
    "exile any number of target creatures. at the beginning of the next end step, return those cards to the battlefield tapped under their owners' control": d => spell(d, [S('morningtide')], Array.from({ length: 12 }, () => ({ who: 'perm' as const, f: { types: ['Creature'] }, opt: true, grp: 1 }))),
    'until your next turn, prevent all damage that would be dealt to you': d => spell(d, []),
  },
  'Mutavault': { "{1}: ~ becomes a 2/2 creature with all creature types until end of turn. it's still a land": d => { (d.abilities ??= []).push({ label: 'Become a 2/2 with all creature types', mana: { generic: 1 }, effects: [{ op: 'animate', n: 2, m: 2, kw: ['changeling'] }] }); } },
  'Opal Palace': { "{1}, {t}: add one mana of any color in your commander's color identity. if you spend this mana to cast your commander, it enters with a number of additional +1/+1 counters on it equal to the number of times it's been cast from the command zone this game": d => { (d.abilities ??= []).push({ label: "Add one mana in your commander's identity", mana: { generic: 1 }, tap: true, manaAb: true, effects: [{ op: 'addMana', mana: ['IDENTITY'], n: 1, kind: 'opal' }] }); } },
  'Redirect Lightning': {
    'as an additional cost to cast ~, pay 5 life or pay {2}': d => { d.costOrLife = { life: 5, pay: 2 }; },
    'change the target of target spell or ability with a single target': d => spell(d, [S('retarget')], [{ who: 'stack', single: true }]),
  },
  'Redoubled Stormsinger': { "whenever ~ attacks, for each creature token you control that entered this turn, create a tapped and attacking token that's a copy of that token. at the beginning of the next end step, sacrifice those tokens": d => trig(d, T('attacks', [S('stormsinger')], { subj: 'self', label: 'copy each creature token that entered this turn, attacking' })) },
  'Roaming Throne': { 'if a triggered ability of another creature you control of the chosen type triggers, it triggers an additional time': d => { d.typeTrigTwice = true; } },
  'Commandeer': {
    "you may exile two blue cards from your hand rather than pay ~'s mana cost": d => { d.exileAlt = { n: 2, color: 'U' }; },
    'gain control of target noncreature spell. you may choose new targets for it': d => spell(d, [S('commandeer')], [{ who: 'spell', f: { notTypes: ['Creature'] }, harm: true }]),
  },
  'Deeproot Pilgrimage': { 'whenever one or more nontoken merfolk you control become tapped, create a 1/1 blue merfolk creature token with hexproof': d => trig(d, T('becomesTapped', [{ op: 'token', n: 1, tok: { name: 'Merfolk', p: 1, t: 1, colors: ['U'], types: ['Creature'], sub: ['Merfolk'], kws: ['hexproof'] } }], { subj: 'any', f: { types: ['Creature'], anyType: ['Merfolk'], nontoken: true, ctrl: 'you' }, batch: true, label: 'create a 1/1 Merfolk with hexproof' })) },
  'Orysa, Tide Choreographer': { '~ costs {3} less to cast if creatures you control have total toughness 10 or greater': d => { d.costLessIf = { n: 3, cond: { k: 'toughSumGE', n: 10, f: { types: ['Creature'] } } }; } },
  'Secret Tunnel': { "{4}, {t}: two target creatures you control that share a creature type can't be blocked this turn": d => { (d.abilities ??= []).push({ label: "Two creatures that share a type can't be blocked", mana: { generic: 4 }, tap: true, tslots: [{ who: 'perm', f: YOUR_CREATURES, grp: 1 }, { who: 'perm', f: YOUR_CREATURES, grp: 1, shareType: 0 }], effects: [{ op: 'grant', who: 't0', kw: ['_unblockable'] }, { op: 'grant', who: 't1', kw: ['_unblockable'] }] }); } },
  'Static Snare': { 'when ~ enters, exile target artifact or creature an opponent controls until ~ leaves the battlefield': d => trig(d, T('etb', [S('ring')], { subj: 'self', label: 'exile target artifact or creature an opponent controls until this leaves', tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Creature'], ctrl: 'opp' }, harm: true }] })) },
  'Stormbeacon Blade': { 'whenever equipped creature attacks, draw a card if you control three or more attacking creatures': d => trig(d, T('attacks', [{ op: 'if', cond: { k: 'control', f: { types: ['Creature'], attacking: true }, n: 3 }, sub: [{ op: 'draw', n: 1 }] }], { subj: 'attached', label: 'draw a card if three or more creatures are attacking' })) },
  "Teferi's Protection": { "until your next turn, your life total can't change and you gain protection from everything. all permanents you control phase out": d => spell(d, [S('teferi')]) },
  'Thriving Bluff': {
    '~ enters tapped. as it enters, choose a color other than red': d => { d.etbTapped = true; d.asEnters = [S('thriving', { kind: 'R' })]; d.colorMana = 'R'; },
    '{t}: add {r} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Heath': {
    '~ enters tapped. as it enters, choose a color other than white': d => { d.etbTapped = true; d.asEnters = [S('thriving', { kind: 'W' })]; d.colorMana = 'W'; },
    '{t}: add {w} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Moor': {
    '~ enters tapped. as it enters, choose a color other than black': d => { d.etbTapped = true; d.asEnters = [S('thriving', { kind: 'B' })]; d.colorMana = 'B'; },
    '{t}: add {b} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Grove': {
    '~ enters tapped. as it enters, choose a color other than green': d => { d.etbTapped = true; d.asEnters = [S('thriving', { kind: 'G' })]; d.colorMana = 'G'; },
    '{t}: add {g} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Isle': {
    '~ enters tapped. as it enters, choose a color other than blue': d => { d.etbTapped = true; d.asEnters = [S('thriving', { kind: 'U' })]; d.colorMana = 'U'; },
    '{t}: add {u} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  "Vincent's Limit Break": {
    'tiered': d => { /* mode costs live on the spell built by the next line */ },
    'until end of turn, target creature you control gains "when ~ dies, return it to the battlefield tapped under its owner\'s control" and has the chosen base power and toughness.\n• galian beast — {0} — 3/2.\n• death gigas — {1} — 5/2.\n• hellmasker — {3} — 7/2': d => { const mode = (label: string, p: number, t: number) => ({ label, tslots: [{ who: 'perm' as const, f: YOUR_CREATURES }], effects: [{ op: 'becomes', who: 't0', until: 'eot' as const, n: p, m: t, ce: {} }, { op: 'watch', who: 't0', kind: 'dies', until: 'eot' as const, text: 'return it tapped', sub: [S('dieReturn')] }] }); d.tierCosts = [{ generic: 0 }, { generic: 1 }, { generic: 3 }]; d.spell = { effects: [], modes: { min: 1, max: 1, list: [mode('Galian Beast — 3/2', 3, 2), mode('Death Gigas — 5/2', 5, 2), mode('Hellmasker — 7/2', 7, 2)] } }; },
  },
  'Voice of Victory': { "your opponents can't cast spells during your turn": d => { (d.statics ??= []).push({ k: 'oppsCantCast', who: 'self' }); } },
  'War Effort': { "whenever you attack, create a 1/1 red warrior creature token that's tapped and attacking. sacrifice it at the beginning of the next end step": d => trig(d, T('youAttack', [S('warToken')], { pl: 'you', label: 'a tapped and attacking Warrior, sacrificed at the next end step' })) },
  'White Lotus Tile': { '{t}: add x mana of any one color, where x is the greatest number of creatures you control that have a creature type in common': d => { (d.abilities ??= []).push({ label: 'Add X mana of any one color', tap: true, manaAb: true, effects: [S('lotus')] }); } },
  'Within Range': { 'whenever you attack, each opponent loses life equal to the number of creatures attacking them': d => trig(d, T('youAttack', [S('withinRange')], { pl: 'you', label: 'each opponent loses life equal to the creatures attacking them' })) },
  'Zurgo Stormrender': { 'whenever a creature token you control leaves the battlefield, draw a card if it was attacking. otherwise, each opponent loses 1 life': d => trig(d, T('ltb', [S('stormrender')], { subj: 'any', f: { types: ['Creature'], token: true, ctrl: 'you' }, label: 'draw if it was attacking; otherwise each opponent loses 1' })) },
  "Zurgo, Thunder's Decree": { 'during your end step, warrior tokens you control have "~ can\'t be sacrificed."': d => { (d.statics ??= []).push({ k: 'noSacWarriors', who: 'self' }); } },
  'Eirdu, Carrier of Dawn // Isilu, Carrier of Twilight': {
    'creature spells you cast have convoke': d => { (d.statics ??= []).push({ k: 'convokeSpells', who: 'self' }); },
    'at the beginning of your first main phase, you may pay {b}. if you do, transform ~': d => trig(d, T('firstMain', [{ op: 'may', text: 'pay {B}', ifPaid: { generic: 0, B: 1 }, sub: [{ op: 'transform', who: 'self' }] }], { pl: 'you', label: 'you may pay {B} to transform' })),
  },
  'Isilu, Carrier of Twilight': {
    'each other nontoken creature you control has persist': d => { (d.statics ??= []).push({ k: 'kw', who: 'others', f: { types: ['Creature'], nontoken: true }, kws: ['persist'] }); },
    'at the beginning of your first main phase, you may pay {w}. if you do, transform ~': d => trig(d, T('firstMain', [{ op: 'may', text: 'pay {W}', ifPaid: { generic: 0, W: 1 }, sub: [{ op: 'transform', who: 'self' }] }], { pl: 'you', label: 'you may pay {W} to transform' })),
  },
  'Ojer Taq, Deepest Foundation // Temple of Civilization': {
    'if one or more creature tokens would be created under your control, three times that many of those tokens are created instead': d => { (d.statics ??= []).push({ k: 'tokenTriple', who: 'self' }); },
    "when ~ dies, return it to the battlefield tapped and transformed under its owner's control": d => trig(d, T('dies', [S('ojerDies')], { subj: 'self', label: 'return tapped and transformed' })),
  },
  'Temple of Civilization': { '{2}{w}, {t}: transform ~. activate only if you attacked with three or more creatures this turn and only as a sorcery': d => { (d.abilities ??= []).push({ label: 'Transform', mana: { generic: 2, W: 1 }, tap: true, sorcery: true, cond: { k: 'atkGE', n: 3 }, effects: [{ op: 'transform', who: 'self' }] }); } },

  'Jace, Multiverse Architect': { "at the beginning of combat on each opponent's turn, they may pay {2}. if they don't, creatures they control can't attack jaces you control this turn": d => trig(d, T('beginCombat', [S('jaceCombat')], { pl: 'opp', label: "pay {2} or creatures can't attack your Jaces" })) },
  'Nissa, Leyline Tamer': { 'landfall — whenever a land you control enters, draw a card. then if this is the first time this ability has resolved this turn, reveal cards from the top of your library until you reveal a creature card. put that card onto the battlefield and the rest on the bottom of your library in a random order': d => trig(d, T('etb', [S('nissaLand')], { subj: 'any', f: { types: ['Land'], ctrl: 'you' }, label: 'landfall: draw, and the first time, put a creature onto the battlefield' })) },
  'Dack Fayden, Helping Hand': { "when ~ enters, reveal cards from the top of your library until you reveal x creature cards, where x is the number of opponents you have. put those creature cards onto the battlefield, then shuffle. they're goaded for the rest of the game. for each of those permanents, choose a different opponent. each opponent gains control of the permanent for which they were chosen": d => trig(d, T('etb', [S('dack')], { subj: 'self', label: 'reveal creatures for each opponent; they enter goaded under those opponents' })) },
  'Ob Nixilis, the Ascended': { 'when ~ enters, destroy all tapped creatures your opponents control. you gain 1 life for each creature destroyed this way': d => trig(d, T('etb', [S('obNix')], { subj: 'self', label: 'destroy tapped creatures opponents control; gain 1 life for each' })) },
  "Teferi's Reproach": { "choose target opponent. until that player's next turn, they gain protection from everything and their life total can't change. all nonland permanents they control phase out": d => spell(d, [S('reproach')], [{ who: 'opp' }]) },
  'Jhoira, Weatherlight Corsair': { "whenever ~ enters or attacks, target opponent reveals cards from the top of their library until they reveal a historic permanent card. you put that card onto the battlefield under your control and lose life equal to that permanent's mana value. that player puts the rest of the revealed cards on the bottom of their library in a random order": d => trig(d, ...['etb', 'attacks'].map(ev => T(ev, [S('jhoira')], { subj: 'self', label: 'take a historic permanent from target opponent', tslots: [{ who: 'opp' }] }))) },
  'Venser, Fervent Forger': { 'when ~ enters, choose one —\n• copy target instant or sorcery spell an opponent controls twice. you may choose new targets for the copies.\n• create two tokens that are copies of target permanent an opponent controls. they gain haste. at the beginning of the next end step, sacrifice them': d => trig(d, T('etb', [], { subj: 'self', label: 'choose one', modes: { min: 1, max: 1, list: [
    { label: 'Copy target instant or sorcery spell an opponent controls twice', tslots: [{ who: 'spell', f: { anyType: ['Instant', 'Sorcery'], ctrl: 'opp' } }], effects: [S('venserCopy')] },
    { label: 'Create two hasty token copies of target permanent an opponent controls', tslots: [{ who: 'perm', f: { ctrl: 'opp' } }], effects: [S('venserTok')] },
  ] } })) },
  'Niv-Mizzet, Ghost Counsel': { 'whenever you gain life, you may pay that much life. if you do, draw that many cards': d => trig(d, T('gainLife', [S('nivPay')], { pl: 'you', label: 'you may pay that much life to draw that many cards' })) },
  'Tamiyo, Upriser Crowned': { "whenever one or more creatures deal combat damage to you while you're the monarch, tap those creatures and put a stun counter on each of them": d => trig(d, T('combatDamagePlayer', [S('tamiyoStun')], { pl: 'you', subj: 'any', f: { types: ['Creature'] }, ifc: { k: 'monarch' }, batch: true, label: 'tap those creatures and stun them' })) },
  'The Ur-Sphinx': {
    'eminence — as long as ~ is in the command zone or on the battlefield, other sphinx spells you cast cost {1} less to cast': d => { d.eminence = { n: 1, f: { types: ['Sphinx'], other: true } }; },
    'whenever one or more sphinxes you control attack, each player mills that many cards. for each player, you may cast a card that player milled this way without paying its mana cost': d => trig(d, T('youAttack', [S('urAttack')], { pl: 'you', label: 'each player mills that many; you may cast one of those cards free' })),
  },
  'Ginger, Queen of Sweets': { "at the beginning of each upkeep, if you're the monarch, create a gingerbrute token": d => trig(d, T('upkeep', [{ op: 'token', n: 1, tok: GINGER }], { pl: 'any', ifc: { k: 'monarch' }, label: 'create a Gingerbrute' })) },
  "Serra's Emissary": {
    'as ~ enters, choose a card type': d => { d.asEnters = [...(d.asEnters ?? []), S('serra')]; },
    'you and creatures you control have protection from the chosen card type': d => { /* protection is protType, checked while this is on the battlefield */ },
  },
  "Skrelv's Hive": { 'at the beginning of your upkeep, you lose 1 life and create a 1/1 colorless phyrexian mite artifact creature token with toxic 1 and "~ can\'t block."': d => trig(d, T('upkeep', [{ op: 'lose', n: 1, pl: 'you' }, { op: 'token', n: 1, tok: { name: 'Phyrexian Mite', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Mite'], kws: ['toxic 1', '_cantblock'] } }], { pl: 'you', label: "lose 1 life and create a Mite that can't block" })) },
  'Sunfall': { 'exile all creatures. incubate x, where x is the number of creatures exiled this way': d => spell(d, [S('sunfall')]) },
  "White Sun's Twilight": { 'you gain x life. create x 1/1 colorless phyrexian mite artifact creature tokens with toxic 1 and "~ can\'t block." if x is 5 or more, destroy all other creatures': d => spell(d, [S('whiteSun')]) },
  'Fact or Fiction': { 'reveal the top five cards of your library. an opponent separates those cards into two piles. put one pile into your hand and the other into your graveyard': d => spell(d, [S('fact')]) },
  'Mass Polymorph': { 'exile all creatures you control, then reveal cards from the top of your library until you reveal that many creature cards. put all creature cards revealed this way onto the battlefield, then shuffle the rest of the revealed cards into your library': d => spell(d, [S('massPoly')]) },
  'Occult Epiphany': { 'draw x cards, then discard x cards. create a 1/1 white spirit creature token with flying for each card type among cards discarded this way': d => spell(d, [S('occult')]) },
  'Shark Typhoon': {
    "whenever you cast a noncreature spell, create an x/x blue shark creature token with flying, where x is that spell's mana value": d => trig(d, T('cast', [S('shark', { text: 'cast' })], { pl: 'you', filter: 'noncreature', label: "create an X/X Shark, X = that spell's mana value" })),
    'when you cycle ~, create an x/x blue shark creature token with flying': d => trig(d, T('cycled', [S('shark', { text: 'cycle' })], { subj: 'self', label: 'create an X/X Shark, X = the cycling X' })),
  },
  'Synthetic Destiny': { 'exile all creatures you control. at the beginning of the next end step, reveal cards from the top of your library until you reveal that many creature cards, put all creature cards revealed this way onto the battlefield, then shuffle the rest of the revealed cards into your library': d => spell(d, [S('synth')]) },
  'Cursed Mirror': { 'as ~ enters, you may have it become a copy of any creature on the battlefield until end of turn, except it has haste': d => { d.asEnters = [...(d.asEnters ?? []), S('cursed')]; } },
  'Windcrag Siege': { 'as ~ enters, choose mardu or jeskai.\n• mardu — if a creature attacking causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.\n• jeskai — at the beginning of your upkeep, create a 1/1 red goblin creature token. it gains lifelink and haste until end of turn': d => { d.asEnters = [S('windcrag')]; trig(d, T('upkeep', [S('windUp')], { pl: 'you', label: 'Jeskai: create a Goblin with lifelink and haste' })); } },
  'Proteus Staff': { "{2}{u}, {t}: put target creature on the bottom of its owner's library. that creature's controller reveals cards from the top of their library until they reveal a creature card. the player puts that card onto the battlefield and the rest on the bottom of their library in any order. activate only as a sorcery": d => { (d.abilities ??= []).push({ label: "Bottom a creature; its controller reveals until a creature", mana: { generic: 2, U: 1 }, tap: true, sorcery: true, tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }], effects: [S('proteus')] }); } },
  'Kher Keep': { '{1}{r}, {t}: create a 0/1 red kobold creature token named kobolds of ~': d => { (d.abilities ??= []).push({ label: 'Create a Kobolds of Kher Keep', mana: { generic: 1, R: 1 }, tap: true, effects: [{ op: 'token', n: 1, tok: { name: 'Kobolds of Kher Keep', p: 0, t: 1, colors: ['R'], types: ['Creature'], sub: ['Kobold'] } }] }); } },
  'Plan for All Outcomes': { 'when ~ enters, the owner of up to one other target nonland permanent puts it on their choice of the top or bottom of their library': d => trig(d, T('etb', [S('planTuck')], { subj: 'self', label: 'tuck up to one other nonland permanent', tslots: [{ who: 'perm', f: { notTypes: ['Land'], other: true }, opt: true }] })) },
  'Fatehold Charm': { 'choose one —\n• draw a card. empower jace 2.\n• return target spell or creature to its owner\'s hand.\n• creatures you control get +1/+2 until end of turn': d => {
    const modes = { min: 1, max: 1, list: [
      { label: 'Draw a card. Empower Jace 2.', effects: [{ op: 'draw', n: 1, pl: 'you' }, { op: 'empower', n: 2, tok: JACE_TOK }] },
      { label: "Return target spell or creature to its owner's hand", tslots: [{ who: 'spellOrC' as const }], effects: [S('fateBounce')] },
      { label: 'Creatures you control get +1/+2 until end of turn', effects: [{ op: 'pump', who: { all: YOUR_CREATURES }, n: 1, m: 2 }] },
    ] };
    d.spell = { effects: [], modes };
  } },

  'Gogo, Mysterious Mime': { 'at the beginning of combat on your turn, you may have ~ become a copy of another target creature you control until end of turn, except its name is ~. if you do, ~ and that creature each get +2/+0 and gain haste until end of turn and attack this turn if able': d => trig(d, T('beginCombat', [S('gogo')], { pl: 'you', label: 'Gogo may become a copy', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true } }] })) },
  'Grenzo, Havoc Raiser': { "whenever a creature you control deals combat damage to a player, choose one —\n• goad target creature that player controls.\n• exile the top card of that player's library. until end of turn, you may cast that card and you may spend mana as though it were mana of any color to cast that spell": d => trig(d, T('combatDamagePlayer', [S('grenzo')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'goad or exile-cast' })) },
  'Marvin, Murderous Mimic': { "~ has all activated abilities of creatures you control that don't have the same name as ~": d => { d.copyActs = true; } },
  'Zada, Hedron Grinder': { 'whenever you cast an instant or sorcery spell that targets only ~, copy that spell for each other creature you control that the spell could target. each copy targets a different one of those creatures': d => trig(d, T('cast', [S('zada')], { pl: 'you', f: { types: ['Instant', 'Sorcery'] }, label: 'copy that spell for each other creature' })) },
  'Sylvan Library': { 'at the beginning of your draw step, you may draw two additional cards. if you do, choose two cards in your hand drawn this turn. for each of those cards, pay 4 life or put the card on top of your library': d => trig(d, T('drawStep', [S('sylvan')], { pl: 'you', label: 'you may draw two additional cards' })) },
  'Syr Konrad, the Grim': { 'whenever another creature dies, or a creature card is put into a graveyard from anywhere other than the battlefield, or a creature card leaves your graveyard, ~ deals 1 damage to each opponent': d => trig(d,
    T('dies', [S('konrad')], { subj: 'other', f: { types: ['Creature'] }, label: '~ deals 1 damage to each opponent' }),
    T('enterGy', [S('konrad')], { f: { types: ['Creature'] }, label: '~ deals 1 damage to each opponent' }),
    T('leaveGy', [S('konrad')], { pl: 'you', f: { types: ['Creature'] }, label: '~ deals 1 damage to each opponent' })) },
  'Etali, Primal Storm': { 'whenever ~ attacks, exile the top card of each player\'s library, then you may cast any number of spells from among those cards without paying their mana costs': d => trig(d, T('attacks', [S('etali')], { subj: 'self', label: 'exile the top of each library and you may cast them' })) },
  'Ragavan, Nimble Pilferer': { 'whenever ~ deals combat damage to a player, create a treasure token and exile the top card of that player\'s library. until end of turn, you may cast that card': d => trig(d, T('combatDamagePlayer', [S('ragavan')], { subj: 'self', label: 'Treasure and exile-cast' })) },
  'Finale of Devastation': { 'search your library and/or graveyard for a creature card with mana value x or less and put it onto the battlefield. if you search your library this way, shuffle. if x is 10 or more, creatures you control get +x/+x and gain haste until end of turn': d => spell(d, [S('finale')]) },
  'The Ozolith': {
    'whenever a creature you control leaves the battlefield, if it had counters on it, put those counters on ~': d => trig(d, T('ltb', [S('ozoGet')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'put those counters on ~' })),
    'at the beginning of combat on your turn, if ~ has counters on it, you may move all counters from ~ onto target creature': d => trig(d, T('beginCombat', [S('ozoMove')], { pl: 'you', label: 'move all counters onto target creature', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: false, opt: true }] })),
  },
  'Dauthi Voidwalker': {
    'if a card would be put into an opponent\'s graveyard from anywhere, instead exile it with a void counter on it': d => { (d.replacements ??= []).push({ ev: 'toGy', fromAnywhere: true, pl: 'opp', cardsOnly: true, zoneChange: true, instead: { k: 'exileVoid' }, text: 'exile it with a void counter' }); },
    '{t}, sacrifice ~: choose an exiled card an opponent owns with a void counter on it. you may play it this turn without paying its mana cost': d => { (d.abilities ??= []).push({ label: 'Choose an exiled card with a void counter', tap: true, sac: true, effects: [S('dauthiPlay')] }); },
  },
  'Kutzil, Malamet Exemplar': { 'whenever one or more creatures you control each with power greater than its base power deals combat damage to a player, draw a card': d => trig(d, T('combatDamagePlayer', [S('kutzil')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'draw a card' })) },
  'Living Death': { 'each player exiles all creature cards from their graveyard, then sacrifices all creatures they control, then puts all cards they exiled this way onto the battlefield': d => spell(d, [S('livingDeath')]) },
  "Thassa's Oracle": { 'when ~ enters, look at the top x cards of your library, where x is your devotion to blue. put up to one of them on top of your library and the rest on the bottom of your library in a random order. if x is greater than or equal to the number of cards in your library, you win the game': d => trig(d, T('etb', [S('thassaOracle')], { subj: 'self', label: 'look at the top X and maybe win' })) },
  'Entish Restoration': { 'sacrifice a land. search your library for up to two basic land cards, put them onto the battlefield tapped, then shuffle. if you control a creature with power 4 or greater, instead search your library for up to three basic land cards, put them onto the battlefield tapped, then shuffle': d => { d.extraCost = { sacF: { f: { types: ['Land'] }, n: 1 } }; spell(d, [S('entish')]); } },

};

Object.assign(SCRIPTS, TREK_SCRIPTS);
Object.assign(SCRIPTS, SOC_SCRIPTS);
Object.assign(SCRIPTS, FIC_SCRIPTS);
Object.assign(SCRIPTS, FIC_LEFTOVERS);
Object.assign(SCRIPTS, ECC_SCRIPTS);
Object.assign(SCRIPTS, EOC_SCRIPTS);
Object.assign(SCRIPTS, FDC_SCRIPTS);
Object.assign(SCRIPTS, B3_SCRIPTS);
Object.assign(SCRIPTS, B4_SCRIPTS);
Object.assign(SCRIPTS, P3C_SCRIPTS);
Object.assign(SCRIPTS, P3D_SCRIPTS);
Object.assign(SCRIPTS, P4B_SCRIPTS);

/** Apply scripts for lines the compiler couldn't parse; covered lines are removed from `unparsed`. */
export function applyScripts(name: string, d: CardDef, unparsed: string[], oracleId?: string) {
  for (let i = unparsed.length - 1; i >= 0; i--) {
    const key = unparsed[i].replace(/\.$/, "");
    const p = lookupLineOverride(oracleId, key) ?? SCRIPTS[name]?.[key] ?? SCRIPTS[name]?.[lineHash(key)];
    if (!p) continue;
    p(d);
    unparsed.splice(i, 1);
  }
  if (!unparsed.length) d.compiled = true;
  B4_FIX[name]?.(d);
  exactXTargets(d);
  if (d.back) exactXTargets(d.back as CardDef);
}

/** Batch 4 audit fixes: correct lines the generic compiler parsed wrongly (applied to every copy of the card). */
const B4_FIX: Record<string, (d: CardDef) => void> = {
  'Davriel, Rogue Shadowmage': d => { for (const t of d.triggers ?? []) if (t.ev === 'upkeep') t.effects = t.effects.map(e => e.op === 'damage' && e.who === 'self' ? { op: 'damage', n: e.n, pl: 'evp' } : e); },
  'Razorkin Needlehead': d => { for (const t of d.triggers ?? []) if (t.ev === 'drawCard') t.effects = t.effects.map(e => e.op === 'damage' && e.who === 'self' ? { op: 'damage', n: e.n, pl: 'evp' } : e); },
  // Phase 1b: "Whenever one or more … attack" fires once per combat; the grammar's per-attacker 'attacks' trigger would fire once per attacker. Keep the batched script.
  'Alibou, Ancient Witness': d => { d.triggers = (d.triggers ?? []).map(t => t.ev === 'attacks' && t.subj === 'any' ? { on: 'x', ev: 'youAttack', label: 'deal X and scry X', pl: 'you', ifc: { k: 'attacking' }, tslots: t.tslots, effects: [{ op: 'script', kind: 'alibou' }] } as TriggerDef : t); },
};

/**
 * "X target …" (not "up to X target …") needs exactly X targets (CR 601.2c); fewer is legal only when fewer legal
 * targets exist. The generic compiler makes those slots optional and caps them at 8. Mark each such X group exactX and,
 * when the group ends its target list, extend it to 40 slots and widen the "tr:a-b" references that cover it.
 */
export function exactXTargets(d: CardDef) {
  const text = (d.text ?? '').toLowerCase();
  const exact = (label?: string) => {
    const t = (label ?? '').toLowerCase();
    const has = (s: string) => /(^|[^a-z])x targets?\b/.test(s.replace(/up to x targets?\b/g, ''));
    if (label !== undefined && /(^|[^a-z])x targets?\b/.test(t)) return has(t);
    return has(text);
  };
  const seen = new Set<object>();
  const visit = (o: any, label?: string) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    if (Array.isArray(o)) { for (const v of o) visit(v, label); return; }
    const slots: TSlot[] | undefined = Array.isArray(o.tslots) ? o.tslots : undefined;
    if (slots && slots.some(sl => sl?.xIdx !== undefined)) {
      let k = 0; const origLen = slots.length;
      while (k < origLen) {
        if (slots[k]?.xIdx === undefined) { k++; continue; }
        const start = k; while (k < origLen && slots[k]?.xIdx !== undefined) k++;
        const end = k - 1; const grpSlots = slots.slice(start, end + 1);
        const lab = typeof o.label === 'string' ? o.label : label;
        if (!exact(lab)) continue;
        const grp = grpSlots[0].grp ?? start;
        for (const sl of grpSlots) { sl.opt = true; sl.exactX = true; sl.grp = grp; }
        let last = end;
        if (end === origLen - 1 && grpSlots.length < 40) {
          const tmpl = grpSlots[grpSlots.length - 1];
          for (let i = grpSlots.length; i < 40; i++) slots.push({ ...tmpl, ...(tmpl.f ? { f: { ...tmpl.f } } : {}), xIdx: i, distinct: true });
          last = slots.length - 1;
        }
        const wseen = new Set<object>();
        const widen = (v: any): void => {
          if (!v || typeof v !== 'object' || wseen.has(v)) return; wseen.add(v);
          if (Array.isArray(v)) { for (const w of v) widen(w); return; }
          for (const [key, w] of Object.entries(v)) {
            if (typeof w === 'string') { const m = /^tr:(\d+)-(\d+)$/.exec(w); if (m && +m[1] <= end && +m[2] >= start && +m[2] < last) v[key] = `tr:${m[1]}-${last}`; }
            else widen(w);
          }
        };
        widen(o.effects); if (o.modes) widen(o.modes);
      }
    }
    for (const [key, v] of Object.entries(o)) if (key !== 'tslots' && v && typeof v === 'object') visit(v, typeof o.label === 'string' ? o.label : label);
  };
  visit(d);
}
