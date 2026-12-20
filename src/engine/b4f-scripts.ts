/** Popular Batch 4f: hand-written rules for unique cards (first half of group O by rank).
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Static } from './types';

type Patch = (d: CardDef) => void;
const E = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4f:' + kind, ...extra });
const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };

const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
const YOUR_CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'], ctrl: 'you' } };
const ANY: TSlot = { who: 'any', harm: true };
const GY_CREATURE: TSlot = { who: 'card', f: { types: ['Creature'] }, zoneOwner: 'any' };

export const B4F_SCRIPTS: Record<string, Record<string, Patch>> = {
  'Kodama of the East Tree': {
    "whenever another permanent you control enters, if it wasn't put onto the battlefield with this ability, you may put a permanent card with equal or lesser mana value from your hand onto the battlefield": d =>
      trig(d, T('etb', [E('kodama')], { subj: 'other', f: { ctrl: 'you' }, label: 'you may put a permanent card from your hand onto the battlefield' })),
  },
  'Noxious Gearhulk': {
    'when ~ enters, you may destroy another target creature. if a creature is destroyed this way, you gain life equal to its toughness': d =>
      trig(d, T('etb', [E('gearhulk')], { subj: 'self', label: 'you may destroy another target creature', tslots: [{ who: 'perm', f: { types: ['Creature'], other: true }, opt: true, harm: true }] })),
  },
  'Portal to Phyrexia': {
    "at the beginning of your upkeep, put target creature card from a graveyard onto the battlefield under your control. it's a phyrexian in addition to its other types": d =>
      trig(d, T('upkeep', [E('portal')], { pl: 'you', label: 'return target creature card from a graveyard', tslots: [GY_CREATURE] })),
  },
  'Wurmcoil Engine': {
    'when ~ dies, create a 3/3 colorless phyrexian wurm artifact creature token with deathtouch and a 3/3 colorless phyrexian wurm artifact creature token with lifelink': d =>
      trig(d, T('dies', [E('wurmcoil')], { subj: 'self', label: 'create two Wurm tokens' })),
  },
  'Ocelot Pride': {
    "at the beginning of your end step, if you gained life this turn, create a 1/1 white cat creature token. then if you have the city's blessing, for each token you control that entered this turn, create a token that's a copy of it": d =>
      trig(d, T('endStep', [E('ocelot')], { pl: 'you', ifc: { k: 'lifeGainedThisTurn', n: 1 }, label: 'create a Cat; copy tokens' })),
  },
  "Hunter's Insight": {
    'choose target creature you control. whenever that creature deals combat damage to a player or planeswalker this turn, draw that many cards': d =>
      spell(d, [E('hunters')], [YOUR_CREATURE]),
  },
  'Mesmeric Orb': {
    "whenever a permanent becomes untapped, that permanent's controller mills a card": d =>
      trig(d, T('untaps', [E('mesmeric')], { subj: 'any', label: "that permanent's controller mills a card" })),
  },
  'City of Traitors': {
    'when you play another land, sacrifice ~': d =>
      trig(d, T('landPlayed', [E('cityLand')], { subj: 'other', pl: 'you', label: 'sacrifice City of Traitors' })),
  },
  'Skrelv, Defector Mite': {
    "{w/p}, {t}: choose a color. another target creature you control gains toxic 1 and hexproof from that color until end of turn. it can't be blocked by creatures of that color this turn": d =>
      abil(d, { label: 'Another target creature you control gains toxic 1 and hexproof from the chosen color', mana: { generic: 0, phy: ['W'] }, tap: true, effects: [E('skrelv')], tslots: [{ ...YOUR_CREATURE, f: { types: ['Creature'], ctrl: 'you', other: true } }] }),
  },
  'Well of Lost Dreams': {
    'whenever you gain life, you may pay {x}, where x is less than or equal to the amount of life you gained. if you do, draw x cards': d =>
      trig(d, T('gainLife', [E('well')], { pl: 'you', label: 'you may pay {X} to draw X cards' })),
  },
  'Shalai, Voice of Plenty': {
    'you, planeswalkers you control, and other creatures you control have hexproof': d => {
      st(d, { k: 'playerHexproof', who: 'self' });
      st(d, { k: 'kw', who: 'all', f: { ctrl: 'you', anyType: ['Creature', 'Planeswalker'], other: true }, kws: ['hexproof'] });
    },
  },
  'Anim Pakal, Thousandth Moon': {
    'whenever you attack with one or more non-gnome creatures, put a +1/+1 counter on ~, then create x 1/1 colorless gnome artifact creature tokens that are tapped and attacking, where x is the number of +1/+1 counters on ~': d =>
      trig(d, T('youAttack', [E('anim')], { pl: 'you', label: 'Gnome tokens tapped and attacking' })),
  },
  'Crackle with Power': {
    '~ deals five times x damage to each of up to x targets': d =>
      spell(d, [E('crackle')], Array.from({ length: 20 }, (_, i) => ({ ...ANY, opt: true, grp: 1, xIdx: i, distinct: i > 0 }))),
  },
  'Suture Priest': {
    'whenever a creature an opponent controls enters, you may have that player lose 1 life': d =>
      trig(d, T('etb', [E('suture')], { subj: 'any', f: { types: ['Creature'], ctrl: 'opp' }, label: 'you may have that player lose 1 life' })),
  },
  'Summon: Bahamut': {
    'iv — mega flare — ~ deals damage equal to the total mana value of other permanents you control to each opponent': d =>
      trig(d, T('chapter', [E('bahamut4')], { subj: 'self', ifc: { k: 'evAmt', n: 4 }, label: 'IV — Mega Flare' })),
  },
  'Nezahal, Primal Tide': {
    "discard three cards: exile ~. return it to the battlefield tapped under its owner's control at the beginning of the next end step": d =>
      abil(d, { label: 'Exile Nezahal; return it tapped at the beginning of the next end step', discard: 3, effects: [E('nezahal')] }),
  },
  'Wan Shi Tong, Librarian': {
    'when ~ enters, put x +1/+1 counters on ~. then draw half x cards, rounded down': d =>
      trig(d, T('etb', [E('wanEtb')], { subj: 'self', label: 'put X +1/+1 counters; draw half X' })),
    'whenever an opponent searches their library, put a +1/+1 counter on ~ and draw a card': d =>
      trig(d, T('searchLib', [E('wanSearch')], { pl: 'opp', label: 'put a +1/+1 counter and draw a card' })),
  },
  'Sephiroth, Fabled SOLDIER // Sephiroth, One-Winged Angel': {
    'whenever another creature dies, target opponent loses 1 life and you gain 1 life. if this is the fourth time this ability has resolved this turn, transform ~': d =>
      trig(d, T('dies', [E('sephDie')], { subj: 'other', f: { types: ['Creature'] }, label: 'target opponent loses 1 life and you gain 1 life' })),
    'back face: super nova — as ~ transforms into ~, you get an emblem with "whenever a creature dies, target opponent loses 1 life and you gain 1 life."': () => { /* the emblem is created by the transform in sephDie */ },
    'back face: whenever ~ attacks, you may sacrifice any number of other creatures. if you do, draw that many cards': d => {
      if (d.back) (d.back.triggers ??= []).push(T('attacks', [E('sephBackAtk')], { subj: 'self', label: 'you may sacrifice any number of other creatures' }));
    },
  },
  "Spymaster's Vault": {
    '{b}, {t}: target creature you control connives x, where x is the number of creatures that died this turn': d =>
      abil(d, { label: 'Target creature you control connives X', mana: { generic: 0, B: 1 }, tap: true, effects: [E('spymaster')], tslots: [YOUR_CREATURE] }),
  },
  'Homeward Path': {
    '{t}: each player gains control of all creatures they own': d =>
      abil(d, { label: 'Each player gains control of all creatures they own', tap: true, effects: [E('homeward')] }),
  },
  'Kediss, Emberclaw Familiar': {
    'whenever a commander you control deals combat damage to an opponent, it deals that much damage to each other opponent': d =>
      trig(d, T('combatDamagePlayer', [E('kediss')], { subj: 'any', f: { ctrl: 'you', cmdr: 'own' }, pl: 'opp', label: 'it deals that much damage to each other opponent' })),
  },
  'Mount Doom': {
    '{5}{b}{r}, {t}, sacrifice ~ and a legendary artifact: choose up to two creatures, then destroy the rest. activate only as a sorcery': d =>
      abil(d, { label: 'Choose up to two creatures, then destroy the rest', mana: { generic: 5, B: 1, R: 1 }, tap: true, sac: true, sacF: { f: { types: ['Artifact'], legendary: true }, n: 1 }, sorcery: true, effects: [E('mountDoom')] }),
  },
  'Siren Stormtamer': {
    '{u}, sacrifice ~: counter target spell or ability that targets you or a creature you control': d =>
      abil(d, { label: 'Counter target spell or ability that targets you or a creature you control', mana: { generic: 0, U: 1 }, sac: true, effects: [E('siren')], tslots: [{ who: 'stack', tgtYouOrC: true, harm: true }] }),
  },
  'Zopandrel, Hunger Dominus': {
    'at the beginning of each combat, double the power and toughness of each creature you control until end of turn': d =>
      trig(d, T('beginCombat', [E('zopandrel')], { pl: 'any', label: 'double power and toughness' })),
  },
  'Amulet of Vigor': {
    'whenever a permanent you control enters tapped, untap it': d =>
      trig(d, T('etb', [E('amulets')], { subj: 'any', f: { ctrl: 'you' }, label: 'untap it' })),
  },
  'Full Throttle': {
    'after this main phase, there are two additional combat phases': d =>
      spell(d, [E('fullThrottle')]),
    'at the beginning of each combat this turn, untap all creatures that attacked this turn': () => { /* handled by the delayed combat trigger above */ },
  },

  "Liberator, Urza's Battlethopter": {
    'you may cast colorless spells and artifact spells as though they had flash': d =>
      st(d, { k: 'flashSpell', who: 'self', spellF: { artOrColorless: true } }),
    "whenever you cast a spell, if the amount of mana spent to cast that spell is greater than ~'s power, put a +1/+1 counter on ~": d =>
      trig(d, T('cast', [E('liberator')], { subj: 'any', pl: 'you', label: 'put a +1/+1 counter on Liberator' })),
  },
  'Haliya, Guided by Light': {
    "at the beginning of your end step, draw a card if you've gained 3 or more life this turn": d =>
      trig(d, T('endStep', [E('haliya')], { pl: 'you', label: 'draw a card if you gained 3 or more life' })),
  },
  'Valakut, the Molten Pinnacle': {
    'whenever a mountain you control enters, if you control at least five other mountains, you may have ~ deal 3 damage to any target': d =>
      trig(d, T('etb', [E('valakut')], { subj: 'any', f: { ctrl: 'you', sub: ['Mountain'] } as never, label: 'you may have Valakut deal 3 damage to any target', tslots: [{ ...ANY, opt: true }] })),
  },
  'Vexing Bauble': {
    'whenever a player casts a spell, if no mana was spent to cast it, counter that spell': d =>
      trig(d, T('cast', [E('vexing')], { subj: 'any', pl: 'any', ifc: { k: 'spent0' }, label: 'counter that spell' })),
  },
  'Defense of the Heart': {
    'at the beginning of your upkeep, if an opponent controls three or more creatures, sacrifice ~, search your library for up to two creature cards, put those cards onto the battlefield, then shuffle': d =>
      trig(d, T('upkeep', [E('defense')], { pl: 'you', ifc: { k: 'opp3creatures' }, label: 'sacrifice; put up to two creature cards onto the battlefield' })),
  },
  'Balefire Dragon': {
    'whenever ~ deals combat damage to a player, it deals that much damage to each creature that player controls': d =>
      trig(d, T('combatDamagePlayer', [E('balefire')], { subj: 'self', label: 'damage to each creature that player controls' })),
  },
  'Peer into the Abyss': {
    'target player draws cards equal to half the number of cards in their library and loses half their life. round up each time': d =>
      spell(d, [E('peer')], [{ who: 'player' }]),
  },
  'Staff of Compleation': {
    '{t}, pay 1 life: destroy target permanent you own': d =>
      abil(d, { label: 'Destroy target permanent you own', tap: true, life: 1, effects: [E('staff')], tslots: [{ who: 'perm', f: { ownerYou: true }, harm: true }] }),
  },
  'Keeper of the Accord': {
    "at the beginning of each opponent's end step, if that player controls more creatures than you, create a 1/1 white soldier creature token": d =>
      trig(d, T('endStep', [E('keeperSoldier')], { pl: 'opp', label: 'create a Soldier token' })),
    "at the beginning of each opponent's end step, if that player controls more lands than you, you may search your library for a basic plains card, put it onto the battlefield tapped, then shuffle": d =>
      trig(d, T('endStep', [E('keeperPlains')], { pl: 'opp', label: 'you may search for a basic Plains' })),
  },
  'Ad Nauseam': {
    'reveal the top card of your library and put that card into your hand. you lose life equal to its mana value. you may repeat this process any number of times': d =>
      spell(d, [E('adNauseam')]),
  },
  'Finale of Revelation': {
    'draw x cards. if x is 10 or more, instead shuffle your graveyard into your library, draw x cards, untap up to five lands, and you have no maximum hand size for the rest of the game': d => {
      const ex = d.spell?.effects ?? [];
      d.spell = { effects: [E('finale'), ...ex.filter(e => e.op === 'exile')] };
    },
  },
  'Bulk Up': { "double target creature's power until end of turn": d => spell(d, [E('doublePow')], [CREATURE]) },
  'Unleash Fury': { 'double the power of target creature until end of turn': d => spell(d, [E('doublePow')], [CREATURE]) },
  'Legion Leadership // Legion Stronghold': {
    "until end of turn, double target creature's power and it gains first strike": d => spell(d, [E('legionLead')], [CREATURE]),
  },
  'Giver of Runes': {
    '{t}: another target creature you control gains protection from colorless or from the color until end of turn': d =>
      abil(d, { label: 'Another target creature you control gains protection from colorless or from the chosen color', tap: true, effects: [E('giver')], tslots: [{ ...YOUR_CREATURE, f: { types: ['Creature'], ctrl: 'you', other: true } }] }),
  },
  'Electrodominance': {
    '~ deals x damage to any target. you may cast a spell with mana value x or less from your hand without paying its mana cost': d =>
      spell(d, [E('electro')], [ANY]),
  },
  'Ghostly Pilferer': {
    'whenever an opponent casts a spell from anywhere other than their hand, draw a card': d =>
      trig(d, T('cast', [E('ghostly')], { subj: 'any', pl: 'opp', label: 'draw a card' })),
  },
  'Misdirection': {
    'change the target of target spell with a single target': d => spell(d, [E('misdirect')], [{ who: 'spell', single: true, harm: false }]),
  },
  'Spellskite': {
    '{u/p}: change a target of target spell or ability to ~': d =>
      abil(d, { label: 'Change a target of target spell or ability to Spellskite', mana: { generic: 0, phy: ['U'] }, effects: [E('spellskite')], tslots: [{ who: 'stack' }] }),
  },
  'No Mercy': {
    'whenever a creature deals damage to you, destroy it': d => {
      trig(d, T('damagePlayer', [E('noMercy')], { subj: 'any', f: { types: ['Creature'] }, pl: 'you', label: 'destroy it' }));
      trig(d, T('combatDamagePlayer', [E('noMercy')], { subj: 'any', f: { types: ['Creature'] }, pl: 'you', label: 'destroy it' }));
    },
  },
  'Delayed Blast Fireball': {
    '~ deals 2 damage to each opponent and each creature they control. if ~ was cast from exile, it deals 5 damage to each opponent and each creature they control instead': d =>
      spell(d, [E('blast')]),
  },
  'Shatterskull Smashing // Shatterskull, the Hammer Pass': {
    '~ deals x damage divided as you choose among up to two target creatures and/or planeswalkers. if x is 6 or more, ~ deals twice x damage divided as you choose among them instead': d =>
      spell(d, [E('shatterskull')], [{ who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] }, harm: true, opt: true }, { who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] }, harm: true, opt: true, grp: 1, distinct: true }]),
  },
  'Guide of Souls': {
    'whenever you attack, you may pay {e}{e}{e}. when you do, put two +1/+1 counters and a flying counter on target attacking creature. it becomes an angel in addition to its other types': d =>
      trig(d, T('youAttack', [E('guide')], { pl: 'you', label: 'you may pay {E}{E}{E}' })),
  },
  'Arid Archway': {
    "when ~ enters, return a land you control to its owner's hand. if another desert was returned this way, surveil 1": d =>
      trig(d, T('etb', [E('archway')], { subj: 'self', label: 'return a land you control to its owner\'s hand' })),
  },
  'Dark Deal': {
    'each player discards all the cards in their hand, then draws that many cards minus one': d => spell(d, [E('darkDeal')]),
  },
  'Eldrazi Monument': {
    "at the beginning of your upkeep, sacrifice a creature. if you can't, sacrifice ~": d =>
      trig(d, T('upkeep', [E('monument')], { pl: 'you', label: 'sacrifice a creature, or this artifact' })),
  },
  'Mantle of the Ancients': {
    'when ~ enters, return any number of target aura and/or equipment cards from your graveyard to the battlefield attached to enchanted creature': d =>
      trig(d, T('etb', [E('mantle')], { subj: 'self', label: 'return Auras and Equipment attached', tslots: Array.from({ length: 10 }, (_, i) => ({ who: 'card' as const, f: { anySub: ['Aura', 'Equipment'] } as never, zoneOwner: 'you' as const, opt: true, grp: 1, distinct: i > 0 })) })),
    'enchanted creature gets +1/+1 for each aura and equipment attached to it': d =>
      st(d, { k: 'pt', who: 'attached', p: { aurasOnIt: true } as never, t: { aurasOnIt: true } as never }),
  },
  'Triskaidekaphile': {
    'at the beginning of your upkeep, if you have exactly thirteen cards in your hand, you win the game': d =>
      trig(d, T('upkeep', [E('triska')], { pl: 'you', label: 'you win the game if you have thirteen cards' })),
  },
  'Terastodon': {
    'when ~ enters, you may destroy up to three target noncreature permanents. for each permanent put into a graveyard this way, its controller creates a 3/3 green elephant creature token': d =>
      trig(d, T('etb', [E('terastodon')], { subj: 'self', label: 'you may destroy up to three target noncreature permanents', tslots: Array.from({ length: 3 }, (_, i) => ({ who: 'perm' as const, f: { notTypes: ['Creature'] }, opt: true, harm: true, grp: 1, distinct: i > 0 })) })),
  },
  'Elixir of Immortality': {
    "{2}, {t}: you gain 5 life. shuffle ~ and your graveyard into their owner's library": d =>
      abil(d, { label: "Gain 5 life; shuffle Elixir and your graveyard into their owner's library", mana: { generic: 2 }, tap: true, effects: [E('elixir')] }),
  },
  'Thalia, Heretic Cathar': {
    'creatures and nonbasic lands your opponents control enter tapped': d =>
      st(d, { k: 'etbTappedOpp', who: 'self', spellF: { anyType: ['Creature'] } }, { k: 'etbTappedOpp', who: 'self', spellF: { types: ['Land'], nonbasic: true } }),
  },
  "Long River's Pull": {
    'counter target creature spell. if the gift was promised, instead counter target spell': d => {
      d.spell = { effects: [E('longRiver')], tslots: [{ who: 'spell', f: { types: ['Creature'] }, harm: true }] };
      d.giftTslots = [{ who: 'spell', harm: true }];
    },
  },
  'Ancient Silver Dragon': {
    'whenever ~ deals combat damage to a player, roll a d20. draw cards equal to the result. you have no maximum hand size for the rest of the game': d =>
      trig(d, T('combatDamagePlayer', [E('silverDragon')], { subj: 'self', label: 'roll a d20' })),
  },
  'Sneak Attack': {
    '{r}: you may put a creature card from your hand onto the battlefield. that creature gains haste. sacrifice the creature at the beginning of the next end step': d =>
      abil(d, { label: 'Put a creature card from your hand onto the battlefield', mana: { generic: 0, R: 1 }, effects: [E('sneak')] }),
  },
  'Rebuff the Wicked': {
    'counter target spell that targets a permanent you control': d => spell(d, [E('rebuff')], [{ who: 'spell', tgtYours: true, harm: true }]),
  },
  'Temur Battle Rage': {
    'ferocious — that creature also gains trample until end of turn if you control a creature with power 4 or greater': d =>
      d.spell = { ...(d.spell ?? { effects: [] }), effects: [...(d.spell?.effects ?? []), E('temurRage')] },
  },
  'Rites of Flourishing': {
    'each player may play an additional land on each of their turns': d => st(d, { k: 'extraLandAll', who: 'self' }),
  },
  'Tortured Existence': {
    '{b}, discard a creature card: return target creature card from your graveyard to your hand': d =>
      abil(d, { label: 'Return target creature card from your graveyard to your hand', mana: { generic: 0, B: 1 }, discard: 1, discardF: { types: ['Creature'] }, effects: [E('tortured')], tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' }] }),
  },
  'Decree of Pain': {
    'when you cycle ~, all creatures get -2/-2 until end of turn': d =>
      trig(d, T('cycled', [E('decreeCycle')], { subj: 'self', label: 'all creatures get -2/-2' })),
  },
  'Frostcliff Siege': {
    'as ~ enters, choose jeskai or temur.\n• jeskai — whenever one or more creatures you control deal combat damage to a player, draw a card.\n• temur — creatures you control get +1/+0 and have trample and haste': d => {
      d.asEnters = [...(d.asEnters ?? []), E('frostEnter')];
      trig(d, T('combatDamagePlayer', [E('frostDraw')], { subj: 'any', f: { ctrl: 'you', types: ['Creature'] }, pl: 'opp', batch: true, label: 'Jeskai — draw a card' }));
    },
  },
  'Stubborn Denial': {
    'ferocious — if you control a creature with power 4 or greater, counter that spell instead': d => {
      d.spell = { ...(d.spell ?? { effects: [] }), effects: [E('stubbornPick')] };
    },
  },
  "In Garruk's Wake": {
    "destroy all creatures you don't control and all planeswalkers you don't control": d => spell(d, [E('inGarruk')]),
  },
  'Fell the Mighty': {
    "destroy all creatures with power greater than target creature's power": d => spell(d, [E('fell')], [CREATURE]),
  },
  'Valakut Exploration': {
    'landfall — whenever a land you control enters, exile the top card of your library. you may play that card for as long as it remains exiled': d =>
      trig(d, T('etb', [E('valakutLandfall')], { subj: 'any', f: { ctrl: 'you', types: ['Land'] }, label: 'exile the top card; you may play it' })),
    "at the beginning of your end step, if there are cards exiled with ~, put them into their owner's graveyard, then ~ deals that much damage to each opponent": d =>
      trig(d, T('endStep', [E('valakutEnd')], { pl: 'you', label: 'put exiled cards into the graveyard; damage' })),
  },
  'Rumor Gatherer': {
    'alliance — whenever another creature you control enters, scry 1. if this is the second time this ability has resolved this turn, draw a card instead': d =>
      trig(d, T('etb', [E('rumor')], { subj: 'other', f: { ctrl: 'you', types: ['Creature'] }, label: 'scry 1, or draw' })),
  },
  'Dour Port-Mage': {
    'whenever one or more other creatures you control leave the battlefield without dying, draw a card': d =>
      trig(d, T('ltb', [E('dour')], { subj: 'other', f: { ctrl: 'you', types: ['Creature'] }, batch: true, label: 'draw a card' })),
  },
  'Kozilek, the Great Distortion': {
    'when you cast ~, if you have fewer than seven cards in hand, draw cards equal to the difference': d =>
      trig(d, T('castSelf', [E('kozilekCast')], { label: 'draw up to seven cards in hand' })),
    'discard a card with mana value x: counter target spell with mana value x': d =>
      abil(d, { label: 'Counter target spell with the same mana value as the discarded card', discard: 1, effects: [E('kozilekCounter')], tslots: [{ who: 'spell', harm: true }] }),
  },
  'Creeping Bloodsucker': {
    'at the beginning of your upkeep, ~ deals 1 damage to each opponent. you gain life equal to the damage dealt this way': d =>
      trig(d, T('upkeep', [E('bloodsucker')], { pl: 'you', label: 'deal 1 damage to each opponent' })),
  },
  'Phelia, Exuberant Shepherd': {
    "whenever ~ attacks, exile up to one other target nonland permanent. at the beginning of the next end step, return that card to the battlefield under its owner's control. if it entered under your control, put a +1/+1 counter on ~": d =>
      trig(d, T('attacks', [E('phelia')], { subj: 'self', label: 'exile up to one other target nonland permanent', tslots: [{ who: 'perm', f: { notTypes: ['Land'], other: true }, opt: true, harm: true }] })),
  },
  'Eerie Ultimatum': {
    'return any number of permanent cards with different names from your graveyard to the battlefield': d => spell(d, [E('eerie')]),
  },
  'Tannuk, Memorial Ensign': {
    'landfall — whenever a land you control enters, ~ deals 1 damage to each opponent. if this is the second time this ability has resolved this turn, draw a card': d =>
      trig(d, T('etb', [E('tannuk')], { subj: 'any', f: { ctrl: 'you', types: ['Land'] }, label: 'deal 1 damage to each opponent' })),
  },
  'Unstoppable Slasher': {
    "when ~ dies, if it had no counters on it, return it to the battlefield tapped under its owner's control with two stun counters on it": d =>
      trig(d, T('dies', [E('slasherDies')], { subj: 'self', label: 'return it tapped with two stun counters' })),
  },
};
