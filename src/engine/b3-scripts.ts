/** Popular Batch 3: hand-written rules for exact Oracle lines in the top 1,000 the generic compiler can't express.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter, ActAbility, Static, Cost } from './types';

type Patch = (d: CardDef) => void;
const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b3:' + kind, ...extra });
const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
const mana = (d: CardDef, m: NonNullable<CardDef['mana']>[number]) => { (d.mana ??= []).push(m); };
const many = (slot: TSlot, n = 16): TSlot[] => Array.from({ length: n }, () => ({ ...slot, opt: true, grp: 90 }));
const cost = (generic: number, cols: Partial<Cost> = {}): Cost => ({ generic, ...cols });

const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };
const YOUR_CREATURES: Filter = { types: ['Creature'], ctrl: 'you' };
const LANDFALL = { ev: 'etb', subj: 'any' as const, f: { ctrl: 'you' as const, types: ['Land'] } };

const STAGE_COPY: ActAbility = { label: "Become a copy of target land, except it has this ability", mana: cost(2), tap: true, tslots: [{ who: 'perm', f: { types: ['Land'] } }], effects: [S('stageCopy')] };

export const B3_SCRIPTS: Record<string, Record<string, Patch>> = {
  'Terror of the Peaks': {
    'spells your opponents cast that target ~ cost an additional 3 life to cast': d => st(d, { k: 'terrorTax', who: 'self' }),
  },
  'Veil of Summer': {
    "draw a card if an opponent has cast a blue or black spell this turn. spells you control can't be countered this turn. you and permanents you control gain hexproof from blue and from black until end of turn": d =>
      spell(d, [{ op: 'if', cond: { k: 'oppCastUB' }, sub: [{ op: 'draw', n: 1 }] }, S('veil')]),
  },
  'Valakut Awakening // Valakut Stoneforge': {
    'put any number of cards from your hand on the bottom of your library, then draw that many cards plus one': d => spell(d, [S('valakutAwake')]),
  },
  'Necropotence': {
    'skip your draw step': d => st(d, { k: 'skipDraw', who: 'self' }),
    'whenever you discard a card, exile that card from your graveyard': d => trig(d, T('discard', [S('necroDiscard')], { pl: 'you', label: 'exile that card from your graveyard' })),
    'pay 1 life: exile the top card of your library face down. put that card into your hand at the beginning of your next end step': d => abil(d, { label: 'Pay 1 life: exile the top card; put it into your hand at your next end step', life: 1, effects: [S('necroDraw')] }),
  },
  "Green Sun's Zenith": {
    "search your library for a green creature card with mana value x or less, put it onto the battlefield, then shuffle. shuffle ~ into its owner's library": d => spell(d, [S('gsz')]),
  },
  'Wishclaw Talisman': {
    '{1}, {t}, remove a wish counter from ~: search your library for a card, put it into your hand, then shuffle. an opponent gains control of ~. activate only during your turn': d =>
      abil(d, { label: 'Search for a card; an opponent gains control', mana: cost(1), tap: true, remC: { kind: 'wish', n: 1 }, cond: { k: 'yourTurn' }, effects: [{ op: 'search', n: 1, dest: 'hand' }, S('wishclaw')] }),
  },
  'Ripples of Undeath': {
    'at the beginning of your first main phase, mill three cards. then you may pay {1} and 3 life. if you do, put a card from among those cards into your hand': d =>
      trig(d, T('firstMain', [S('ripples')], { pl: 'you', label: 'mill three; maybe return one' })),
  },
  'Gitaxian Probe': {
    "look at target player's hand": d => spell(d, [S('probe')], [{ who: 'player' }]),
  },
  'The Reaver Cleaver': {
    'equipped creature gets +1/+1 and has trample and "whenever ~ deals combat damage to a player or planeswalker, create that many treasure tokens."': d => {
      st(d, { k: 'pt', who: 'attached', p: 1, t: 1 }, { k: 'kw', who: 'attached', kws: ['trample'] },
        { k: 'grantAbil', who: 'attached', grant: { triggers: [T('combatDamagePlayerOrPw', [{ op: 'token', n: 'ev', tok: TREASURE }], { subj: 'self', label: 'create that many Treasures' })] } });
    },
  },
  'Return the Favor': {
    'spree': d => { d.spree = true; },
    '+ {1} — change the target of target spell or ability with a single target': () => {},
    '+ {1} — copy target instant spell, sorcery spell, activated ability, or triggered ability. you may choose new targets for the copy': d => {
      d.tierCosts = [cost(1), cost(1)];
      d.spell = { effects: [], modes: { min: 1, max: 2, list: [
        { label: '+ {1} — Copy target instant or sorcery spell, activated ability, or triggered ability', tslots: [{ who: 'stack', f: { anyType: ['Instant', 'Sorcery'] } }], effects: [S('rtfCopy')] },
        { label: '+ {1} — Change the target of target spell or ability with a single target', tslots: [{ who: 'stack', single: true }], effects: [{ op: 'retarget' }] },
      ] } };
    },
  },
  'Emergence Zone': {
    '{1}, {t}, sacrifice ~: you may cast spells this turn as though they had flash': d => abil(d, { label: 'You may cast spells this turn as though they had flash', mana: cost(1), tap: true, sac: true, effects: [S('flashTurn')] }),
  },
  'Sword of Feast and Famine': {
    'equipped creature gets +2/+2 and has protection from black and from green': d => st(d, { k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['protection from black', 'protection from green'] }),
    'whenever equipped creature deals combat damage to a player, that player discards a card and you untap all lands you control': d =>
      trig(d, T('combatDamagePlayer', [S('feastFamine')], { subj: 'attached', label: 'that player discards; untap your lands' })),
  },
  'Mindbreak Trap': {
    "if an opponent cast three or more spells this turn, you may pay {0} rather than pay ~'s mana cost": d => { d.altCost = { mana: cost(0), cond: { k: 'oppCast3' } }; },
    'exile any number of target spells': d => spell(d, [S('exileStack')], many({ who: 'spell' }, 40)),
  },
  'Second Harvest': {
    "for each token you control, create a token that's a copy of that permanent": d => spell(d, [S('secondHarvest')]),
  },
  'Talon Gates of Madara': {
    '{4}: put ~ from your hand onto the battlefield': d => abil(d, { label: 'Put Talon Gates of Madara from your hand onto the battlefield', mana: cost(4), zone: 'hand', keepInHand: true, effects: [S('talonPut')] }),
  },
  'Maze of Ith': {
    '{t}: untap target attacking creature. prevent all combat damage that would be dealt to and dealt by that creature this turn': d =>
      abil(d, { label: 'Untap target attacking creature; prevent its combat damage', tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true } }], effects: [S('maze')] }),
  },
  'Goblin Anarchomancer': {
    "each spell you cast that's red or green costs {1} less to cast": d => st(d, { k: 'costLess', who: 'all', n: 1, spellF: { colors: ['R', 'G'] } }),
  },
  'Saw in Half': {
    "destroy target creature. if that creature dies this way, its controller creates two tokens that are copies of that creature, except their power is half that creature's power and their toughness is half that creature's toughness. round up each time": d =>
      spell(d, [S('sawInHalf')], [{ who: 'perm', f: { types: ['Creature'] }, harm: true }]),
  },
  'Curiosity': {
    'whenever enchanted creature deals damage to an opponent, you may draw a card': d =>
      trig(d, T('damagePlayer', [{ op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], { subj: 'attached', pl: 'opp', label: 'you may draw a card' })),
  },
  'Brotherhood Regalia': {
    "equipped creature has ward {2}, is an assassin in addition to its other types, and can't be blocked": d =>
      st(d, { k: 'wardN', who: 'attached', n: 2 }, { k: 'addSub', who: 'attached', add: ['Assassin'] } as Static, { k: 'unblockable', who: 'attached' }),
  },
  'Grave Pact': {
    'whenever a creature you control dies, each other player sacrifices a creature': d =>
      trig(d, T('dies', [S('gravePact')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'each other player sacrifices a creature' })),
  },
  'Unbreakable Formation': {
    'addendum — if you cast ~ during your main phase, put a +1/+1 counter on each of those creatures and they gain vigilance until end of turn': d =>
      spell(d, [{ op: 'if', cond: { k: 'yourMain' }, sub: [{ op: 'addC', who: { all: YOUR_CREATURES }, kind: '+1/+1', n: 1 }, { op: 'grant', who: { all: YOUR_CREATURES }, kw: ['vigilance'] }] }]),
  },
  "Thespian's Stage": {
    '{2}, {t}: ~ becomes a copy of target land, except it has this ability': d => abil(d, STAGE_COPY),
  },
  'Six': {
    'whenever ~ attacks, mill three cards. you may put a land card from among them into your hand': d => trig(d, T('attacks', [S('sixAttack')], { subj: 'self', label: 'mill three; maybe take a land' })),
    'during your turn, nonland permanent cards in your graveyard have retrace': d => st(d, { k: 'sixRetrace', who: 'self' }),
  },
  'Champion of Lambholt': {
    "creatures with power less than ~'s power can't block creatures you control": d => st(d, { k: 'lambholt', who: 'self' }),
  },
  "Tibalt's Trickery": {
    "counter target spell. choose 1, 2, or 3 at random. its controller mills that many cards, then exiles cards from the top of their library until they exile a nonland card with a different name than that spell. they may cast that card without paying its mana cost. then they put the exiled cards on the bottom of their library in a random order": d =>
      spell(d, [S('tibalt')], [{ who: 'spell', harm: true }]),
  },
  'Hydroelectric Specimen // Hydroelectric Laboratory': {
    'when ~ enters, you may change the target of target instant or sorcery spell with a single target to ~': d =>
      trig(d, T('etb', [S('hydro')], { subj: 'self', label: 'you may change a spell\'s target to this creature', tslots: [{ who: 'spell', f: { anyType: ['Instant', 'Sorcery'] }, single: true, opt: true }] })),
  },
  'Strionic Resonator': {
    '{2}, {t}: copy target triggered ability you control. you may choose new targets for the copy': d =>
      abil(d, { label: 'Copy target triggered ability you control', mana: cost(2), tap: true, tslots: [{ who: 'ability', ctrlYou: true } as TSlot], effects: [S('strionic')] }),
  },
  'Trouble in Pairs': {
    'whenever an opponent attacks you with two or more creatures, draws their second card each turn, or casts their second spell each turn, you draw a card': d => {
      trig(d, T('youAttack', [{ op: 'draw', n: 1 }], { pl: 'notyou', ifc: { k: 'atkMeGE', n: 2 }, label: 'draw a card' }));
      trig(d, T('drawCard', [{ op: 'draw', n: 1 }], { pl: 'opp', nth: { k: 'draw', n: 2 }, label: 'draw a card' }));
      trig(d, T('cast', [{ op: 'draw', n: 1 }], { pl: 'opp', nth: { k: 'n', n: 2 }, label: 'draw a card' }));
    },
  },
  'Banner of Kinship': {
    'as ~ enters, choose a creature type. ~ enters with a fellowship counter on it for each creature you control of the chosen type': d => { d.chooseType = true; st(d, { k: 'bannerKinship', who: 'self' }); },
  },
  'Ancient Copper Dragon': {
    'whenever ~ deals combat damage to a player, roll a d20. you create a number of treasure tokens equal to the result': d =>
      trig(d, T('combatDamagePlayer', [S('copperDragon')], { subj: 'self', label: 'roll a d20; create that many Treasures' })),
  },
  "Archdruid's Charm": {
    "choose one —\n• search your library for a creature or land card and reveal it. put it onto the battlefield tapped if it's a land card. otherwise, put it into your hand. then shuffle.\n• put a +1/+1 counter on target creature you control. it deals damage equal to its power to target creature you don't control.\n• exile target artifact or enchantment": d => {
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Search for a creature or land card', effects: [S('archdruidSearch')] },
        { label: "Put a +1/+1 counter on target creature you control; it fights", tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }], effects: [S('archdruidFight')] },
        { label: 'Exile target artifact or enchantment', tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true }], effects: [{ op: 'exile', who: 't0' }] },
      ] } };
    },
  },
  'Torment of Hailfire': {
    'repeat the following process x times. each opponent loses 3 life unless that player sacrifices a nonland permanent or discards a card': d => spell(d, [S('torment')]),
  },
  'Tribute to the World Tree': {
    'whenever a creature you control enters, draw a card if its power is 3 or greater. otherwise, put two +1/+1 counters on it': d =>
      trig(d, T('etb', [S('tribute')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'draw or put two +1/+1 counters' })),
  },
  'The Earth Crystal': {
    '{4}{g}{g}, {t}: distribute two +1/+1 counters among one or two target creatures you control': d =>
      abil(d, { label: 'Distribute two +1/+1 counters', mana: cost(4, { G: 2 }), tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, { who: 'perm', f: { types: ['Creature'], ctrl: 'you' }, opt: true, grp: 91 }], effects: [S('earthCrystal')] }),
  },
  "Imp's Mischief": {
    "change the target of target spell with a single target. you lose life equal to that spell's mana value": d =>
      spell(d, [{ op: 'retarget' }, S('impsLife')], [{ who: 'spell', single: true }]),
  },
  'Rite of Flame': {
    'add {r}{r}, then add {r} for each card named ~ in each graveyard': d => spell(d, [S('riteOfFlame')]),
  },
  'Plaguecrafter': {
    "when ~ enters, each player sacrifices a creature or planeswalker. each player who can't discards a card": d => trig(d, T('etb', [S('plaguecrafter')], { subj: 'self', label: 'each player sacrifices or discards' })),
  },
  'Altar of Dementia': {
    "sacrifice a creature: target player mills cards equal to the sacrificed creature's power": d =>
      abil(d, { label: 'Sacrifice a creature: target player mills that many', sacF: { f: { types: ['Creature'] }, n: 1 }, tslots: [{ who: 'player', harm: true }], effects: [S('altar')] }),
  },
  'Borne Upon a Wind': {
    'you may cast spells this turn as though they had flash': d => spell(d, [S('flashTurn')]),
  },
  'Into the Flood Maw': {
    'gift a tapped fish': d => { d.gift = 'fish'; },
    "return target creature an opponent controls to its owner's hand. if the gift was promised, instead return target nonland permanent an opponent controls to its owner's hand": d => {
      spell(d, [S('floodMaw')], [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }]); d.giftTslots = [{ who: 'perm', f: { notTypes: ['Land'], ctrl: 'opp' }, harm: true }]; },
  },
  'Sea Gate Restoration // Sea Gate, Reborn': {
    'draw cards equal to the number of cards in your hand plus one. you have no maximum hand size for the rest of the game': d =>
      spell(d, [{ op: 'draw', n: { plus: 1, of: { cards: 'hand', pl: 'you' } } }, S('noMaxHand')]),
  },
  'Windbrisk Heights': {
    '{w}, {t}: you may play the exiled card without paying its mana cost if you attacked with three or more creatures this turn': d =>
      abil(d, { label: 'Play the exiled card for free (attacked with three or more)', mana: cost(0, { W: 1 }), tap: true, effects: [S('windbrisk')] }),
  },
  'Midnight Clock': {
    'when the twelfth hour counter is put on ~, shuffle your hand and graveyard into your library, then draw seven cards. exile ~': d =>
      trig(d, T('counterPut', [S('midnight')], { subj: 'self', kindF: 'hour', ifc: { k: 'ctrCross', kind: 'hour', n: 12 }, label: 'shuffle hand and graveyard in; draw seven' })),
  },
  'Sphere of Safety': {
    "creatures can't attack you or planeswalkers you control unless their controller pays {x} for each of those creatures, where x is the number of enchantments you control": d => st(d, { k: 'sphereSafety', who: 'self' }),
  },
  'Terrasymbiosis': {
    'whenever you put one or more +1/+1 counters on a creature you control, you may draw that many cards. do this only once each turn': d =>
      trig(d, T('counterPut', [S('terra')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, kindF: '+1/+1', ifc: { k: 'evByYou' }, label: 'you may draw that many cards' })),
  },
  'Archivist of Oghma': {
    'whenever an opponent searches their library, you gain 1 life and draw a card': d =>
      trig(d, T('searchLib', [{ op: 'gainLife', n: 1, pl: 'you' }, { op: 'draw', n: 1 }], { pl: 'opp', label: 'gain 1 life and draw a card' })),
  },
  'Whip of Erebos': {
    '{2}{b}{b}, {t}: return target creature card from your graveyard to the battlefield. it gains haste. exile it at the beginning of the next end step. if it would leave the battlefield, exile it instead of putting it anywhere else. activate only as a sorcery': d =>
      abil(d, { label: 'Return target creature from your graveyard with haste', mana: cost(2, { B: 2 }), tap: true, sorcery: true, tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }], effects: [S('whip')] }),
  },
  'Imperial Recruiter': {
    'when ~ enters, search your library for a creature card with power 2 or less, reveal it, put it into your hand, then shuffle': d =>
      trig(d, T('etb', [{ op: 'search', n: 1, dest: 'hand', f: { types: ['Creature'], powLE: 2 }, reveal: true }], { subj: 'self', label: 'search for a creature with power 2 or less' })),
  },
  'Castle Garenbrig': {
    '{2}{g}{g}, {t}: add six {g}. spend this mana only to cast creature spells or activate abilities of creatures': d => mana(d, { add: ['G', 'G', 'G', 'G', 'G', 'G'], cost: cost(2, { G: 2 }), tap: true, only: 'creatureOrCreatureAb' }),
  },
  "Lion's Eye Diamond": {
    'discard your hand, sacrifice ~: add three mana of any one color. activate only as an instant': d =>
      abil(d, { label: 'Discard your hand, sacrifice: add three mana of any one color', sac: true, manaAb: true, effects: [S('led')] }),
  },
  'Mossborn Hydra': {
    'landfall — whenever a land you control enters, double the number of +1/+1 counters on ~': d =>
      trig(d, T('etb', [S('doubleSelf')], { ...LANDFALL, label: 'double +1/+1 counters' })),
  },
  'Mockingbird': {
    "you may have ~ enter as a copy of any creature on the battlefield with mana value less than or equal to the amount of mana spent to cast ~, except it's a bird in addition to its other types and it has flying": d => { d.asEnters = [S('mockingbird')]; },
  },
  'Flare of Fortitude': {
    "you may sacrifice a nontoken white creature rather than pay ~'s mana cost": d => { d.altCost = { sacF: { f: { types: ['Creature'], colors: ['W'], nontoken: true }, n: 1 } }; },
    "until end of turn, your life total can't change, and permanents you control gain hexproof and indestructible": d =>
      spell(d, [S('flare'), { op: 'grant', who: { all: { ctrl: 'you' } }, kw: ['hexproof', 'indestructible'] }]),
  },
  'Spelunking': {
    'when ~ enters, draw a card, then you may put a land card from your hand onto the battlefield. if you put a cave onto the battlefield this way, you gain 4 life': d =>
      trig(d, T('etb', [S('spelunking')], { subj: 'self', label: 'draw; maybe put a land onto the battlefield' })),
  },
  "Mirari's Wake": {
    'whenever you tap a land for mana, add one mana of any type that land produced': d => st(d, { k: 'mirariWake', who: 'self' }),
  },
  'Forbidden Orchard': {
    'whenever you tap ~ for mana, target opponent creates a 1/1 colorless spirit creature token': d =>
      trig(d, T('tappedForMana', [S('orchard')], { subj: 'self', label: 'target opponent creates a Spirit', tslots: [{ who: 'opp' }] })),
  },
  'Imprisoned in the Moon': {
    'enchant creature, land, or planeswalker': d => { d.aura = { who: 'perm', f: { anyType: ['Creature', 'Land', 'Planeswalker'] } }; },
    'enchanted permanent is a colorless land with "{t}: add {c}" and loses all other card types and abilities': d => st(d, { k: 'moonLand', who: 'attached' }),
  },
  "Kaya's Ghostform": {
    'when enchanted permanent dies or is put into exile, return that card to the battlefield under your control': d =>
      trig(d, T('ltb', [S('kaya')], { subj: 'attached', label: 'return that card to the battlefield' })),
  },
  'Bloodchief Ascension': {
    'at the beginning of each end step, if an opponent lost 2 or more life this turn, you may put a quest counter on ~': d =>
      trig(d, T('endStep', [{ op: 'may', text: 'put a quest counter on Bloodchief Ascension', sub: [{ op: 'addC', who: 'self', kind: 'quest', n: 1 }] }], { pl: 'any', ifc: { k: 'oppLostLife', n: 2 }, label: 'you may put a quest counter' })),
    "whenever a card is put into an opponent's graveyard from anywhere, if ~ has three or more quest counters on it, you may have that player lose 2 life. if you do, you gain 2 life": d =>
      trig(d, T('enterGy', [S('bloodchief')], { pl: 'opp', ifc: { k: 'ctrGE', kind: 'quest', n: 3 } as never, label: 'that player loses 2 life, you gain 2' })),
  },
  'The Soul Stone': {
    '{6}{b}, {t}, exile a creature you control: harness ~': d =>
      abil(d, { label: 'Harness The Soul Stone', mana: cost(6, { B: 1 }), tap: true, sacF: { f: { types: ['Creature'], ctrl: 'you' }, n: 1 }, sacFExile: true, effects: [S('harness')] }),
    '∞ — at the beginning of your upkeep, return target creature card from your graveyard to the battlefield': d =>
      trig(d, T('upkeep', [{ op: 'retPick', n: 1, pl: 'you', f: { types: ['Creature'] }, dest: 'battlefield', zone: 'graveyard' }], { pl: 'you', ifc: { k: 'harnessed' } as never, label: '∞ — return target creature card', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }] })),
  },
  'Isochron Scepter': {
    'imprint — when ~ enters, you may exile an instant card with mana value 2 or less from your hand': d =>
      trig(d, T('etb', [S('isochronEtb')], { subj: 'self', label: 'imprint an instant' })),
    '{2}, {t}: you may copy the exiled card. if you do, you may cast the copy without paying its mana cost': d =>
      abil(d, { label: 'Copy the imprinted card and cast the copy', mana: cost(2), tap: true, effects: [S('isochronCast')] }),
  },
  'Eldritch Evolution': {
    "search your library for a creature card with mana value x or less, where x is 2 plus the sacrificed creature's mana value. put that card onto the battlefield, then shuffle. exile ~": d => spell(d, [S('eldritch')]),
  },
  'Drannith Magistrate': {
    "your opponents can't cast spells from anywhere other than their hands": d => st(d, { k: 'oppCantCastNotHand', who: 'self' }),
  },
  'Urza, Lord High Artificer': {
    '{5}: shuffle your library, then exile the top card. until end of turn, you may play that card without paying its mana cost': d => abil(d, { label: 'Shuffle, exile the top card, play it free', mana: cost(5), effects: [S('urza')] }),
  },
  'Buster Sword': {
    'whenever equipped creature deals combat damage to a player, draw a card, then you may cast a spell from your hand with mana value less than or equal to that damage without paying its mana cost': d =>
      trig(d, T('combatDamagePlayer', [{ op: 'draw', n: 1 }, S('buster')], { subj: 'attached', label: 'draw; maybe cast a spell free' })),
  },
  'Aurelia, the Warleader': {
    'whenever ~ attacks for the first time each turn, untap all creatures you control. after this phase, there is an additional combat phase': d =>
      trig(d, T('attacks', [{ op: 'untap', who: { all: YOUR_CREATURES } }, { op: 'extraCombat' }], { subj: 'self', ifc: { k: 'srcAtkFirst' }, label: 'untap creatures; additional combat' })),
  },
  'Ranger-Captain of Eos': {
    "sacrifice ~: your opponents can't cast noncreature spells this turn": d => abil(d, { label: "Opponents can't cast noncreature spells this turn", sac: true, effects: [S('rangerCaptain')] }),
  },
  'Etali, Primal Conqueror // Etali, Primal Sickness': {
    'when ~ enters, each player exiles cards from the top of their library until they exile a nonland card. you may cast any number of spells from among the nonland cards exiled this way without paying their mana costs': d =>
      trig(d, T('etb', [S('etali')], { subj: 'self', label: 'exile until nonland; cast free' })),
  },
  'Etali, Primal Sickness': {
    'whenever ~ deals combat damage to a player, they get that many poison counters': d =>
      trig(d, T('combatDamagePlayer', [S('etaliPoison')], { subj: 'self', label: 'that player gets poison counters' })),
  },
  "Mizzix's Mastery": {
    'exile target card that\'s an instant or sorcery from your graveyard. for each card exiled this way, copy it, and you may cast the copy without paying its mana cost. exile ~': d =>
      spell(d, [S('mizzix')], [{ who: 'card', zoneOwner: 'you', f: { anyType: ['Instant', 'Sorcery'] } }]),
    'overload {5}{r}{r}{r} ': d => { d.overload = { cost: cost(5, { R: 3 }), spell: { effects: [S('mizzixAll')] } }; },
  },
  "Urza's Tower": { "{t}: add {c}. if you control an urza's mine and an urza's power-plant, add {c}{c}{c} instead": d => { d.mana = [{ add: ['TRON'], tap: true }]; } },
  "Urza's Mine": { "{t}: add {c}. if you control an urza's power-plant and an urza's tower, add {c}{c} instead": d => { d.mana = [{ add: ['TRON'], tap: true }]; } },
  "Urza's Power Plant": { "{t}: add {c}. if you control an urza's mine and an urza's tower, add {c}{c} instead": d => { d.mana = [{ add: ['TRON'], tap: true }]; } },
  'Wonder': {
    'as long as ~ is in your graveyard and you control an island, creatures you control have flying': d => trig(d, T('noop', [], { gy: true })),
  },
  'Ashaya, Soul of the Wild': {
    'nontoken creatures you control are forest lands in addition to their other types': d => st(d, { k: 'ashaya', who: 'self' }),
  },
  'Beseech the Mirror': {
    "search your library for a card, exile it face down, then shuffle. if ~ was bargained, you may cast the exiled card without paying its mana cost if that spell's mana value is 4 or less. put the exiled card into your hand if it wasn't cast this way": d => spell(d, [S('beseech')]),
  },
  'Monument to Endurance': {
    'whenever you discard a card, choose one that hasn\'t been chosen this turn —\n• draw a card.\n• create a treasure token.\n• each opponent loses 3 life': d =>
      trig(d, T('discard', [S('monument')], { pl: 'you', label: 'choose one not chosen this turn' })),
  },
  'Reconnaissance': {
    '{0}: remove target attacking creature you control from combat and untap it': d =>
      abil(d, { label: 'Remove target attacking creature you control from combat and untap it', mana: cost(0), tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', attacking: true } }], effects: [S('recon')] }),
  },
  'Thousand-Year Elixir': {
    'you may activate abilities of creatures you control as though those creatures had haste': d => st(d, { k: 'creatureAbilityHaste', who: 'self' }),
  },
  'Bloodletter of Aclazotz': {
    'if an opponent would lose life during your turn, they lose twice that much life instead': d => st(d, { k: 'bloodletter', who: 'self' }),
  },
  'Delney, Streetwise Lookout': {
    "creatures you control with power 2 or less can't be blocked by creatures with power 3 or greater": d => st(d, { k: 'delneyBlock', who: 'self' }),
    'if a triggered ability of a creature you control with power 2 or less triggers, that ability triggers an additional time': d => st(d, { k: 'delneyTwice', who: 'self' }),
  },
  'Breach the Multiverse': {
    "each player mills ten cards. for each player, choose a creature or planeswalker card in that player's graveyard. put those cards onto the battlefield under your control. then each creature you control becomes a phyrexian in addition to its other types": d => spell(d, [S('breach')]),
  },
  'Kodama of the West Tree': {
    'modified creatures you control have trample': d => st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you', modified: true } as Filter, kws: ['trample'] }),
    'whenever a modified creature you control deals combat damage to a player, search your library for a basic land card, put it onto the battlefield tapped, then shuffle': d =>
      trig(d, T('combatDamagePlayer', [S('kodama')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'search for a basic land' })),
  },
  'Burgeoning': {
    'whenever an opponent plays a land, you may put a land card from your hand onto the battlefield': d =>
      trig(d, T('landPlayed', [S('burgeon')], { pl: 'opp', label: 'you may put a land onto the battlefield' })),
  },
  'Scrap Trawler': {
    'whenever ~ dies or another artifact you control is put into a graveyard from the battlefield, return to your hand target artifact card in your graveyard with lesser mana value': d =>
      trig(d, T('dies', [S('scrap')], { subj: 'other', f: { types: ['Artifact'], ctrl: 'you' }, label: 'return an artifact with lesser mana value', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Artifact'] } }] })),
    'whenever ~ dies or another artifact you control is put into a graveyard from the battlefield, return to your hand target artifact card in your graveyard with lesser mana value ': d =>
      trig(d, T('dies', [S('scrap')], { subj: 'self', label: 'return an artifact with lesser mana value', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Artifact'] } }] })),
  },
  'Tragic Slip': {
    'morbid — that creature gets -13/-13 until end of turn instead if a creature died this turn': d =>
      { d.spell = { effects: [{ op: 'if', cond: { k: 'creatureDiedThisTurn' }, sub: [{ op: 'pump', who: 't0', n: -13, m: -13 }], else: [{ op: 'pump', who: 't0', n: -1, m: -1 }] } as Effect], tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }] }; },
  },
  'Bristly Bill, Spine Sower': {
    '{3}{g}{g}: double the number of +1/+1 counters on each creature you control': d => abil(d, { label: 'Double +1/+1 counters on each creature you control', mana: cost(3, { G: 2 }), effects: [S('bristly')] }),
  },
  'Tainted Pact': {
    'exile the top card of your library. you may put that card into your hand unless it has the same name as another card exiled this way. repeat this process until you put a card into your hand or you exile two cards with the same name, whichever comes first': d => spell(d, [S('taintedPact')]),
  },
  'Grim Hireling': {
    '{b}, sacrifice x treasures: target creature gets -x/-x until end of turn. activate only as a sorcery': d =>
      abil(d, { label: 'Sacrifice X Treasures: target creature gets -X/-X', mana: cost(0, { B: 1 }), sacF: { f: { types: ['Artifact'], sub: ['Treasure'] } as Filter, n: 0 }, sacX: true, sorcery: true, tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }], effects: [S('grim')] }),
  },
  'Sword of Hearth and Home': {
    'equipped creature gets +2/+2 and has protection from green and from white': d => st(d, { k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['protection from green', 'protection from white'] }),
    'whenever equipped creature deals combat damage to a player, exile up to one target creature you own, then search your library for a basic land card. put both cards onto the battlefield under your control, then shuffle': d =>
      trig(d, T('combatDamagePlayer', [S('hearthHome')], { subj: 'attached', label: 'exile a creature you own; find a basic', tslots: [{ who: 'perm', f: { types: ['Creature'], ownerYou: true } as Filter, opt: true }] })),
  },
  'Throne of Eldraine': {
    '{t}: add four mana of the chosen color. spend this mana only to cast monocolored spells of that color': d => mana(d, { add: ['CHOSEN', 'CHOSEN', 'CHOSEN', 'CHOSEN'], tap: true, only: 'monoChosen' }),
    '{3}, {t}: draw two cards. spend only mana of the chosen color to activate this ability': d => abil(d, { label: 'Draw two cards (spend only mana of the chosen color)', mana: cost(3), tap: true, spendChosen: true, effects: [{ op: 'draw', n: 2 }] }),
  },
  'Archway of Innovation': {
    '{u}, {t}: the next spell you cast this turn has improvise': d => abil(d, { label: 'The next spell you cast this turn has improvise', mana: cost(0, { U: 1 }), tap: true, effects: [S('archway')] }),
  },
  'Demonic Consultation': {
    'choose a card name. exile the top six cards of your library, then reveal cards from the top of your library until you reveal a card with the chosen name. put that card into your hand and exile all other cards revealed this way': d => spell(d, [S('consultation')]),
  },
  'Field of Ruin': {
    '{2}, {t}, sacrifice ~: destroy target nonbasic land an opponent controls. each player searches their library for a basic land card, puts it onto the battlefield, then shuffles': d =>
      abil(d, { label: 'Destroy target nonbasic land; each player finds a basic', mana: cost(2), tap: true, sac: true, tslots: [{ who: 'perm', f: { types: ['Land'], nonbasic: true, ctrl: 'opp' }, harm: true }], effects: [{ op: 'destroy', who: 't0' }, S('fieldOfRuin')] }),
  },
  'Approach of the Second Sun': {
    "if ~ was cast from your hand and you've cast another spell named ~ this game, you win the game. otherwise, put ~ into its owner's library seventh from the top and you gain 7 life": d => spell(d, [S('approach')]),
  },
  'Krenko, Tin Street Kingpin': {
    "whenever ~ attacks, put a +1/+1 counter on it, then create a number of 1/1 red goblin creature tokens equal to ~'s power": d =>
      trig(d, T('attacks', [S('krenko')], { subj: 'self', label: '+1/+1 counter, then Goblins' })),
  },
  'Excalibur, Sword of Eden': {
    '~ costs {x} less to cast, where x is the total mana value of historic permanents you control': d => { d.selfCostLess = { n: 1, per: { mvSum: { historic: true } } }; },
  },
  "Agadeem's Awakening // Agadeem, the Undercrypt": {
    'return from your graveyard to the battlefield any number of target creature cards that each have a different mana value x or less': d =>
      spell(d, [S('agadeem')], many({ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] }, mvLEX: true, distinctMv: true }, 30)),
  },
  'Coat of Arms': {
    'each creature gets +1/+1 for each other creature on the battlefield that shares at least one creature type with it': d => st(d, { k: 'coatOfArms', who: 'self' }),
  },
  'Mechanized Production': {
    "at the beginning of your upkeep, create a token that's a copy of enchanted artifact. then if you control eight or more artifacts with the same name as one another, you win the game": d =>
      trig(d, T('upkeep', [S('mechanized')], { pl: 'you', label: 'copy enchanted artifact; maybe win' })),
  },
  'Restoration Magic': {
    'tiered\n• cure — {0} — target permanent gains hexproof and indestructible until end of turn.\n• cura — {1} — target permanent gains hexproof and indestructible until end of turn. you gain 3 life.\n• curaga — {3}{w} — permanents you control gain hexproof and indestructible until end of turn. you gain 6 life': d => {
      d.tierCosts = [cost(0), cost(1), cost(3, { W: 1 })];
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Cure — {0}', tslots: [{ who: 'perm' }], effects: [{ op: 'grant', who: 't0', kw: ['hexproof', 'indestructible'] }] },
        { label: 'Cura — {1}', tslots: [{ who: 'perm' }], effects: [{ op: 'grant', who: 't0', kw: ['hexproof', 'indestructible'] }, { op: 'gainLife', n: 3, pl: 'you' }] },
        { label: 'Curaga — {3}{W}', effects: [{ op: 'grant', who: { all: { ctrl: 'you' } }, kw: ['hexproof', 'indestructible'] }, { op: 'gainLife', n: 6, pl: 'you' }] },
      ] } };
    },
  },
  'Chain of Vapor': {
    "return target nonland permanent to its owner's hand. then that permanent's controller may sacrifice a land. if the player does, they may copy ~ and may choose a new target for that copy": d =>
      spell(d, [S('chainOfVapor')], [{ who: 'perm', f: { notTypes: ['Land'] }, harm: true }]),
  },
  'Last March of the Ents': {
    'draw cards equal to the greatest toughness among creatures you control, then put any number of creature cards from your hand onto the battlefield': d => spell(d, [S('lastMarch')]),
  },
  'Eerie Interlude': {
    "exile any number of target creatures you control. return those cards to the battlefield under their owner's control at the beginning of the next end step": d =>
      spell(d, [S('eerie')], many({ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, 40)),
  },
  'Dawn': {
    'return all creature cards with power 2 or less from your graveyard to your hand': d => spell(d, [{ op: 'retPick', n: 99, pl: 'you', f: { types: ['Creature'], powLE: 2 }, dest: 'hand', zone: 'graveyard' }]),
  },
  'Kardur, Doomscourge': {
    'when ~ enters, until your next turn, creatures your opponents control attack each combat if able and attack a player other than you if able': d => trig(d, T('etb', [S('kardur')], { subj: 'self', label: 'opponents attack each combat' })),
  },
};
