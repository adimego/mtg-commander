/** Popular Batch 4g: hand-written rules for the second half of group O.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Static } from './types';

type Patch = (d: CardDef) => void;
const E = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4g:' + kind, ...extra });
const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, ...(tslots ? { tslots } : {}) }; };
const cost = (generic: number, c: Record<string, number> = {}) => ({ generic, ...c });

const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
const PLAYER: TSlot = { who: 'player' };
const sword = (a: string, b: string): Patch => d => st(d, { who: 'attached', p: 2, t: 2, k: 'pt' }, { who: 'attached', kws: [`protection from ${a}`, `protection from ${b}`], k: 'kw' });

export const B4G_SCRIPTS: Record<string, Record<string, Patch>> = {
  "Malcolm, Alluring Scoundrel": {
    "whenever ~ deals combat damage to a player, put a chorus counter on it. draw a card, then discard a card. if there are four or more chorus counters on ~, you may cast the discarded card without paying its mana cost": d => trig(d, T('combatDamagePlayer', [E('malcolm')], { subj: 'self', pl: 'opp', label: 'put a chorus counter on it, loot' })),
  },
  "Ashling, Flame Dancer": {
    "magecraft — whenever you cast or copy an instant or sorcery spell, discard a card, then draw a card. if this is the second time this ability has resolved this turn, ~ deals 2 damage to each opponent and each creature they control. if it's the third time, add {r}{r}{r}{r}": d => trig(d, T('cast', [E('ashling')], { subj: 'any', f: { anyType: ['Instant', 'Sorcery'] }, pl: 'you', label: 'magecraft' }), T('b4gCopy', [E('ashling')], { pl: 'you', label: 'magecraft (copy)' })),
  },
  "Renewed Solidarity": {
    "at the beginning of your end step, for each token you control of the chosen type that entered this turn, create a token that's a copy of it": d => trig(d, T('endStep', [E('renewed')], { pl: 'you', label: 'copy tokens of the chosen type that entered this turn' })),
  },
  "Uro, Titan of Nature's Wrath": {
    "when uro enters, sacrifice it unless it escaped": d => trig(d, T('etb', [E('uroSac')], { subj: 'self', label: 'sacrifice it unless it escaped' })),
    "whenever uro enters or attacks, you gain 3 life and draw a card, then you may put a land card from your hand onto the battlefield": d => trig(d, T('etb', [E('uroEtb')], { subj: 'self', label: 'gain 3, draw, may put a land' }), T('attacks', [E('uroEtb')], { subj: 'self', label: 'gain 3, draw, may put a land' })),
  },
  "Goblin Welder": {
    "{t}: choose target artifact a player controls and target artifact card in that player's graveyard. if both targets are still legal as this ability resolves, that player simultaneously sacrifices the artifact and returns the artifact card to the battlefield": d => abil(d, { label: 'Swap target artifact with an artifact card in its controller\'s graveyard', tap: true, tslots: [{ who: 'perm', f: { types: ['Artifact'] }, harm: true }, { who: 'card', f: { types: ['Artifact'] }, sameGyCtl: true }], effects: [E('welder')] }),
  },
  "Galadriel's Dismissal": {
    "target creature phases out. if ~ was kicked, each creature target player controls phases out instead": d => { spell(d, [E('galadriel')], [CREATURE]); d.kickerTslots = [{ who: 'player' }]; },
  },
  "Cultivator Colossus": {
    "when ~ enters, you may put a land card from your hand onto the battlefield tapped. if you do, draw a card and repeat this process": d => trig(d, T('etb', [E('cultivator')], { subj: 'self', label: 'put lands, draw, repeat' })),
  },
  "Parting Gust": {
    "gift a tapped fish": d => { d.gift = 'fish'; },
    "exile target nontoken creature. if the gift wasn't promised, return that card to the battlefield under its owner's control with a +1/+1 counter on it at the beginning of the next end step": d => spell(d, [E('parting')], [{ who: 'perm', f: { types: ['Creature'], nontoken: true }, harm: true }]),
  },
  "Orim's Chant": {
    "target player can't cast spells this turn. if ~ was kicked, creatures can't attack this turn": d => spell(d, [E('orim')], [PLAYER]),
  },
  "Desynchronization": {
    "return each nonland permanent that's not historic to its owner's hand": d => spell(d, [E('desync')]),
  },
  "Brass's Tunnel-Grinder // Tecutlan, the Searing Rift": {
    "when ~ enters, discard any number of cards, then draw that many cards plus one": d => trig(d, T('etb', [E('brassEtb')], { subj: 'self', label: 'discard any number, draw that many plus one' })),
    "at the beginning of your end step, if you descended this turn, put a bore counter on ~. then if there are three or more bore counters on it, remove those counters and transform it": d => trig(d, T('endStep', [E('brassEnd')], { pl: 'you', label: 'bore counter if you descended' })),
  },
  "Urza's Ruinous Blast": {
    "exile all nonland permanents that aren't legendary": d => spell(d, [E('urza')]),
  },
  "Alesha, Who Laughs at Fate": {
    "raid — at the beginning of your end step, if you attacked this turn, return target creature card with mana value less than or equal to ~'s power from your graveyard to the battlefield": d => trig(d, T('endStep', [E('alesha')], { pl: 'you', ifc: { k: 'attackedThisTurn' }, label: 'raid — return a creature card', tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' }] })),
  },
  "Maddening Cacophony": {
    "each opponent mills eight cards. if ~ was kicked, instead each opponent mills half their library, rounded up": d => spell(d, [E('cacophony')]),
  },
  "Smuggler's Share": {
    "at the beginning of each end step, draw a card for each opponent who drew two or more cards this turn, then create a treasure token for each opponent who had two or more lands enter the battlefield under their control this turn": d => trig(d, T('endStep', [E('smuggler')], { pl: 'any', label: 'draw / Treasure for opponents who drew or played lands' })),
  },
  "Wild-Magic Sorcerer": {
    "the first spell you cast from exile each turn has cascade": d => trig(d, T('cast', [E('wildmagic')], { subj: 'any', pl: 'you', label: 'first spell from exile each turn has cascade' })),
  },
  "Teval's Judgment": {
    "whenever one or more cards leave your graveyard, choose one that hasn't been chosen this turn —\n• draw a card.\n• create a treasure token.\n• create a 2/2 black zombie druid creature token": d => trig(d, T('b4gGyLeave', [E('teval')], { pl: 'you', label: 'choose one that hasn\'t been chosen this turn' })),
  },
  "Run Away Together": {
    "choose two target creatures controlled by different players. return those creatures to their owners' hands": d => spell(d, [E('runaway')], [{ ...CREATURE, grp: 0 }, { ...CREATURE, grp: 0, diffCtl: true }]),
  },
  "Blast Zone": {
    "{3}, {t}, sacrifice ~: destroy each nonland permanent with mana value equal to the number of charge counters on ~": d => abil(d, { label: 'Destroy each nonland permanent with mana value equal to the charge counters', mana: cost(3), tap: true, sac: true, effects: [E('blastzone')] }),
  },
  "The Skullspore Nexus": {
    "whenever one or more nontoken creatures you control die, create a green fungus dinosaur creature token with base power and toughness each equal to the total power of those creatures": d => trig(d, T('dies', [E('skullspore')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you', nontoken: true }, batch: true, label: 'Fungus Dinosaur token' })),
    "{2}, {t}: double target creature's power until end of turn": d => abil(d, { label: 'Double target creature power', mana: cost(2), tap: true, tslots: [CREATURE], effects: [E('dblPower')] }),
  },
  "Replicating Ring": {
    "at the beginning of your upkeep, put a night counter on ~. then if it has eight or more night counters on it, remove all of them and create eight colorless snow artifact tokens named replicated ring with \"{t}: add one mana of any color.\"": d => trig(d, T('upkeep', [E('reprRing')], { pl: 'you', label: 'night counter' })),
  },
  "Thran Power Suit": {
    "equipped creature gets +1/+1 for each aura and equipment attached to it and has ward {2}": () => { /* applied in applyB4gLayers */ },
  },
  "Runaway Steam-Kin": {
    "whenever you cast a red spell, if ~ has fewer than three +1/+1 counters on it, put a +1/+1 counter on ~": d => { trig(d, T('cast', [E('steamkin')], { subj: 'any', f: { colors: ['R'] }, pl: 'you', label: '+1/+1 counter if fewer than three' }));  },
  },
  "Knuckles the Echidna": {
    "treasure hunter — at the beginning of your upkeep, if you control thirty or more artifacts, you win the game": d => trig(d, T('upkeep', [E('knuckles')], { pl: 'you', label: 'win with thirty artifacts' })),
  },
  "Sword of Truth and Justice": {
    "equipped creature gets +2/+2 and has protection from white and from blue": sword('white', 'blue'),
    "whenever equipped creature deals combat damage to a player, put a +1/+1 counter on a creature you control, then proliferate": d => trig(d, T('combatDamagePlayer', [E('truthJustice')], { subj: 'attached', pl: 'opp', label: '+1/+1 counter, then proliferate' })),
  },
  "Blood Money": {
    "destroy all creatures. for each nontoken creature destroyed this way, you create a tapped treasure token": d => spell(d, [E('bloodMoney')]),
  },
  "Soulherder": {
    "whenever a creature is exiled from the battlefield, put a +1/+1 counter on ~": d => { trig(d, T('b4gExBf', [E('soulherder')], { label: '+1/+1 counter' })); for (const t of d.triggers ?? []) if (t.ev === 'endStep') { t.tslots = (t.tslots ?? []).map(s => ({ ...s, opt: true })); t.effects = [E('soulBlink')]; } },
  },
  "Proft's Eidetic Memory": {
    "at the beginning of combat on your turn, if you've drawn more than one card this turn, put x +1/+1 counters on target creature you control, where x is the number of cards you've drawn this turn minus one": d => trig(d, T('beginCombat', [E('proft')], { pl: 'you', label: 'counters equal to cards drawn minus one', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }] })),
  },
  "Daxos, Blessed by the Sun": {
    "whenever another creature you control enters or dies, you gain 1 life": d => trig(d, T('etb', [E('daxos')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'gain 1 life' }), T('dies', [E('daxos')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'gain 1 life' })),
  },
  "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki": {
    "ii — you may discard up to two cards. if you do, draw that many cards": d => trig(d, T('chapter', [E('fable2')], { subj: 'self', ifc: { k: 'evAmt', n: 2 }, label: 'II — discard up to two, draw that many' })),
  },
  "Charming Prince": {
    "when ~ enters, choose one —\n• scry 2.\n• you gain 3 life.\n• exile another target creature you own. return it to the battlefield under your control at the beginning of the next end step": d => trig(d, T('etb', [E('charming')], { subj: 'self', label: 'choose one', tslots: [{ who: 'perm', f: { types: ['Creature'], ownerYou: true, other: true }, opt: true }] })),
  },
  "Barad-dûr": {
    "{x}{x}{b}, {t}: amass orcs x. activate only if a creature died this turn": d => abil(d, { label: 'Amass Orcs X', mana: { generic: 0, x: 2, B: 1 }, tap: true, cond: { k: 'creatureDiedAny' } as never, effects: [E('barad')] }),
  },
  "Overlord of the Hauntwoods": {
    "whenever ~ enters or attacks, create a tapped colorless land token named everywhere that is every basic land type": d => trig(d, T('etb', [E('everywhere')], { subj: 'self', label: 'Everywhere token' }), T('attacks', [E('everywhere')], { subj: 'self', label: 'Everywhere token' })),
  },
  "Call Forth the Tempest": {
    "~ deals damage to each creature your opponents control equal to the total mana value of other spells you've cast this turn": d => { d.spell = { effects: [...(d.spell?.effects ?? []), E('callforth')], tslots: d.spell?.tslots }; },
  },
  "The Locust God": {
    "when ~ dies, return it to its owner's hand at the beginning of the next end step": d => trig(d, T('dies', [E('locust')], { subj: 'self', label: 'return it to hand at the next end step' })),
  },
  "Gala Greeters": {
    "alliance — whenever another creature you control enters, choose one that hasn't been chosen this turn —\n• put a +1/+1 counter on ~.\n• create a tapped treasure token.\n• you gain 2 life": d => trig(d, T('etb', [E('gala')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'alliance' })),
  },
  "Blue Sun's Zenith": {
    "target player draws x cards. shuffle ~ into its owner's library": d => spell(d, [E('bluesun')], [PLAYER]),
  },
  "Humble Defector": {
    "{t}: draw two cards. target opponent gains control of ~. activate only during your turn": d => abil(d, { label: 'Draw two cards; target opponent gains control', tap: true, cond: { k: 'yourTurn' }, tslots: [{ who: 'opp' }], effects: [E('humble')] }),
  },
  "Jarad, Golgari Lich Lord": {
    "sacrifice a swamp and a forest: return ~ from your graveyard to your hand": d => abil(d, { label: 'Return Jarad from your graveyard to your hand', zone: 'graveyard', sacEach: ['Swamp', 'Forest'], effects: [E('jarad')] }),
  },
  "Ghalta and Mavren": {
    "whenever you attack, choose one —\n• create a tapped and attacking x/x green dinosaur creature token with trample, where x is the greatest power among other attacking creatures.\n• create x 1/1 white vampire creature tokens with lifelink, where x is the number of other attacking creatures": d => trig(d, T('youAttack', [E('ghalta')], { pl: 'you', label: 'choose one' })),
  },
  "Colossal Grave-Reaver": {
    "whenever one or more creature cards are put into your graveyard from your library, put one of them onto the battlefield": d => trig(d, T('b4gLibGy', [E('colossal')], { pl: 'you', label: 'put one onto the battlefield' })),
  },
  "Wedding Ring": {
    "when ~ enters, if it was cast, target opponent creates a token that's a copy of it": d => trig(d, T('etb', [E('wedEtb')], { subj: 'self', label: 'target opponent creates a copy', tslots: [{ who: 'opp' }] })),
    "whenever an opponent who controls an artifact named ~ draws a card during their turn, you draw a card": d => trig(d, T('drawCard', [E('wedDraw')], { pl: 'opp', label: 'you draw a card' })),
    "whenever an opponent who controls an artifact named ~ gains life during their turn, you gain that much life": d => trig(d, T('gainLife', [E('wedLife')], { pl: 'opp', label: 'you gain that much life' })),
  },
  "Anticausal Vestige": {
    "when ~ leaves the battlefield, draw a card, then you may put a permanent card with mana value less than or equal to the number of lands you control from your hand onto the battlefield tapped": d => trig(d, T('ltb', [E('vestige')], { subj: 'self', label: 'draw, maybe put a permanent' })),
  },
  "Ancient Brass Dragon": {
    "whenever ~ deals combat damage to a player, roll a d20. when you do, put any number of target creature cards with total mana value x or less from graveyards onto the battlefield under your control, where x is the result": d => trig(d, T('combatDamagePlayer', [E('brassDragon')], { subj: 'self', pl: 'opp', label: 'roll a d20' })),
  },
  "Battle Angels of Tyr": {
    "whenever ~ deals combat damage to a player, draw a card if that player has more cards in hand than each other player. then you create a treasure token if that player controls more lands than each other player. then you gain 3 life if that player has more life than each other player": d => trig(d, T('combatDamagePlayer', [E('battleAngels')], { subj: 'self', pl: 'opp', label: 'draw, Treasure, life' })),
  },
  "Aurelia, the Law Above": {
    "whenever a player attacks with three or more creatures, you draw a card": d => trig(d, T('youAttack', [E('aurelia3')], { pl: 'any', ifc: { k: 'evAmtGE', n: 3 }, label: 'draw a card' })),
    "whenever a player attacks with five or more creatures, ~ deals 3 damage to each of your opponents and you gain 3 life": d => trig(d, T('youAttack', [E('aurelia5')], { pl: 'any', ifc: { k: 'evAmtGE', n: 5 }, label: 'deal 3 and gain 3' })),
  },
  "Talion, the Kindly Lord": {
    "as ~ enters, choose a number between 1 and 10": d => { (d as CardDef & { b4gChooseNum?: boolean }).b4gChooseNum = true; },
    "whenever an opponent casts a spell with mana value, power, or toughness equal to the chosen number, that player loses 2 life and you draw a card": d => trig(d, T('cast', [E('talion')], { subj: 'any', pl: 'opp', label: 'lose 2, you draw' })),
  },
  "Massacre Girl": {
    "when ~ enters, each other creature gets -1/-1 until end of turn. whenever a creature dies this turn, each creature other than ~ gets -1/-1 until end of turn": d => trig(d, T('etb', [E('massacre')], { subj: 'self', label: '-1/-1 until end of turn' })),
  },
  "Matzalantli, the Great Door // The Core": {
    "{4}, {t}: transform ~. activate only if there are four or more permanent types among cards in your graveyard": d => abil(d, { label: 'Transform Matzalantli', mana: cost(4), tap: true, cond: { k: 'b4gPermTypes4' } as never, effects: [E('matz')] }),
  },
  "Summon: Fenrir": {
    "ii — heavenward howl — when you next cast a creature spell this turn, that creature enters with an additional +1/+1 counter on it": d => trig(d, T('chapter', [E('fenrir2')], { subj: 'self', ifc: { k: 'evAmt', n: 2 }, label: 'II — next creature enters with a +1/+1 counter' })),
    "iii — ecliptic growl — draw a card if you control the creature with the greatest power or tied for the greatest power": d => trig(d, T('chapter', [E('fenrir3')], { subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'III — draw if you control the greatest power' })),
  },
  "Summon: Titan": {
    "iii — until end of turn, another target creature you control gains trample and gets +x/+x, where x is the number of lands you control": d => trig(d, T('chapter', [E('titan3')], { subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'III — trample and +X/+X', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true } }] })),
  },
  "Fists of Flame": {
    "draw a card. until end of turn, target creature gains trample and gets +1/+0 for each card you've drawn this turn": d => spell(d, [E('fists')], [CREATURE]),
  },
  "Halo Fountain": {
    "{w}, {t}, untap a tapped creature you control: create a 1/1 green and white citizen creature token": d => abil(d, { label: 'Create a Citizen token', mana: cost(0, { W: 1 }), tap: true, untapF: { f: { types: ['Creature'] }, n: 1 }, effects: [E('halo1')] }),
    "{w}{w}, {t}, untap two tapped creatures you control: draw a card": d => abil(d, { label: 'Draw a card', mana: cost(0, { W: 2 }), tap: true, untapF: { f: { types: ['Creature'] }, n: 2 }, effects: [E('halo2')] }),
    "{w}{w}{w}{w}{w}, {t}, untap fifteen tapped creatures you control: you win the game": d => abil(d, { label: 'You win the game', mana: cost(0, { W: 5 }), tap: true, untapF: { f: { types: ['Creature'] }, n: 15 }, effects: [E('halo3')] }),
  },
  "Angel's Grace": {
    "you can't lose the game this turn and your opponents can't win the game this turn. until end of turn, damage that would reduce your life total to less than 1 reduces it to 1 instead": d => spell(d, [E('angelGrace')]),
  },
  "Winds of Abandon": {
    "exile target creature you don't control. for each creature exiled this way, its controller searches their library for a basic land card. those players put those cards onto the battlefield tapped, then shuffle": d => spell(d, [E('winds')], [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }]),
    "overload {4}{w}{w} ": d => { d.overload = { cost: cost(4, { W: 2 }), spell: { effects: [E('windsAll')] } }; },
  },
  "Hellkite Courser": {
    "when ~ enters, you may put a commander you own from the command zone onto the battlefield. it gains haste. return it to the command zone at the beginning of the next end step": d => trig(d, T('etb', [E('hellkite')], { subj: 'self', label: 'put a commander onto the battlefield' })),
  },
  "Ob Nixilis, the Fallen": {
    "landfall — whenever a land you control enters, you may have target player lose 3 life. if you do, put three +1/+1 counters on ~": d => trig(d, T('etb', [E('obnix')], { subj: 'any', f: { types: ['Land'], ctrl: 'you' }, label: 'landfall', tslots: [PLAYER] })),
  },
  "Deafening Silence": {
    "each player can't cast more than one noncreature spell each turn": d => st(d, { k: 'b4gDeafening', who: 'self' } as never),
  },
  "Venser, Shaper Savant": {
    "when ~ enters, return target spell or permanent to its owner's hand": d => trig(d, T('etb', [E('venser')], { subj: 'self', label: 'return target spell or permanent', tslots: [{ who: 'spellOrPerm' }] })),
  },
  "Hostage Taker": {
    "when ~ enters, exile another target creature or artifact until ~ leaves the battlefield. you may cast that card for as long as it remains exiled, and mana of any type can be spent to cast that spell": d => trig(d, T('etb', [E('hostage')], { subj: 'self', label: 'exile another target creature or artifact', tslots: [{ who: 'perm', f: { anyType: ['Creature', 'Artifact'], other: true }, harm: true }] })),
  },
  "Sunbird's Invocation": {
    "whenever you cast a spell from your hand, reveal the top x cards of your library, where x is that spell's mana value. you may cast a spell with mana value x or less from among cards revealed this way without paying its mana cost. put the rest on the bottom of your library in a random order": d => trig(d, T('cast', [E('sunbird')], { subj: 'any', pl: 'you', label: 'reveal top X, maybe cast' })),
  },
  "Wound Reflection": {
    "at the beginning of each end step, each opponent loses life equal to the life they lost this turn": d => trig(d, T('endStep', [E('wound')], { pl: 'any', label: 'opponents lose life lost this turn' })),
  },
  "Temur Sabertooth": {
    "{1}{g}: you may return another creature you control to its owner's hand. if you do, ~ gains indestructible until end of turn": d => abil(d, { label: 'Return another creature; gain indestructible', mana: cost(1, { G: 1 }), effects: [E('sabertooth')] }),
  },
  "Nighthawk Scavenger": {
    "~'s power is equal to 1 plus the number of card types among cards in your opponents' graveyards": d => st(d, { who: 'self', p: 'b4gNighthawk', t: 0, k: 'pt' } as any),
  },
  "Chart a Course": {
    "draw two cards. then discard a card unless you attacked this turn": d => spell(d, [E('chart')]),
  },
  "Nasty End": {
    "draw two cards. if the sacrificed creature was legendary, draw three cards instead": d => spell(d, [E('nasty')]),
  },
  "Ainok Strike Leader": {
    "whenever you attack with ~ and/or your commander, for each opponent, create a 1/1 red goblin creature token that's tapped and attacking that player": d => trig(d, T('youAttack', [E('ainok')], { pl: 'you', label: 'attacking Goblins' })),
  },
  "The Council of Four": {
    "whenever a player draws their second card during their turn, you draw a card": d => trig(d, T('drawCard', [E('councilDraw')], { pl: 'any', nth: { k: 'draw', n: 2 }, label: 'draw a card' })),
    "whenever a player casts their second spell during their turn, you create a 2/2 white knight creature token": d => trig(d, T('cast', [E('councilCast')], { subj: 'any', pl: 'any', nth: { k: 'n', n: 2 }, label: 'Knight token' })),
  },
  "Generous Plunderer": {
    "whenever ~ attacks, it deals damage to defending player equal to the number of artifacts they control": d => trig(d, T('attacks', [E('plunderer')], { subj: 'self', label: 'damage equal to artifacts' })),
  },
  "Quartzwood Crasher": {
    "whenever one or more creatures you control with trample deal combat damage to a player, create an x/x green dinosaur beast creature token with trample, where x is the amount of damage those creatures dealt to that player": d => trig(d, T('combatBatch', [E('quartz')], { pl: 'you', label: 'Dinosaur Beast token' })),
  },
  "Electro, Assaulting Battery": {
    "when ~ leaves the battlefield, you may pay {x}. when you do, ~ deals x damage to target player": d => trig(d, T('ltb', [E('electro')], { subj: 'self', label: 'may pay X' })),
  },
  "Tyrite Sanctum": {
    "{2}, {t}: target legendary creature becomes a god in addition to its other types. put a +1/+1 counter on it": d => abil(d, { label: 'Target legendary creature becomes a God; +1/+1 counter', mana: cost(2), tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'], legendary: true } }], effects: [E('tyrite')] }),
  },
  "Jin-Gitaxias, Core Augur": {
    "each opponent's maximum hand size is reduced by seven": () => { /* applied in applyB4gLayers */ },
  },
  "Ulamog, the Ceaseless Hunger": {
    "whenever ~ attacks, defending player exiles the top twenty cards of their library": d => trig(d, T('attacks', [E('ulamog')], { subj: 'self', label: 'defending player exiles twenty' })),
  },
  "Pollywog Prodigy": {
    "whenever an opponent casts a noncreature spell with mana value less than ~'s power, draw a card": d => trig(d, T('cast', [E('pollywog')], { subj: 'any', pl: 'opp', label: 'draw a card' })),
  },
  "Gleaming Splendor": {
    "{2}{w}: two target players each draw a card": d => abil(d, { label: 'Two target players each draw a card', mana: cost(2, { W: 1 }), tslots: [{ ...PLAYER, grp: 5 }, { ...PLAYER, grp: 5 }], effects: [E('gleamTwo')] }),
  },
  "Intruder Alarm": {
    "creatures don't untap during their controllers' untap steps": d => st(d, { k: 'doesntUntap', who: 'all', f: { types: ['Creature'] } }),
  },
  "Dragon's Rage Channeler": {
    "delirium — as long as there are four or more card types among cards in your graveyard, ~ gets +2/+2, has flying, and attacks each combat if able": d => st(d, { k: 'pt', who: 'self', p: 2, t: 2, cond: { k: 'delirium' } }, { k: 'kw', who: 'self', kws: ['flying'], cond: { k: 'delirium' } }, { k: 'mustAttack', who: 'self', cond: { k: 'delirium' } }),
  },
  "Wave Goodbye": {
    "return each creature without a +1/+1 counter on it to its owner's hand": d => spell(d, [E('wave')]),
  },
  "The Last Agni Kai": {
    "target creature you control fights target creature an opponent controls. if the creature the opponent controls is dealt excess damage this way, add that much {r}": d => spell(d, [E('agni')], [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }]),
    "until end of turn, you don't lose unspent red mana as steps and phases end": () => { /* handled with the fight */ },
  },
  "Sword of Fire and Ice": {
    "equipped creature gets +2/+2 and has protection from red and from blue": sword('red', 'blue'),
  },
  "Sword of Forge and Frontier": {
    "equipped creature gets +2/+2 and has protection from red and from green": sword('red', 'green'),
  },
  "Brawn": {
    "as long as ~ is in your graveyard and you control a forest, creatures you control have trample": () => { /* applied in applyB4gLayers */ },
  },
};
