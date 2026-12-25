// Shared engine types. The data-driven ability system: compiled Oracle text and hand-written card data both produce these.
export type Color = 'W' | 'U' | 'B' | 'R' | 'G';
/** A mana unit; 'W|U' means one mana of either color (dual lands). */
export type ManaSym = Color | 'C' | 'ANY' | 'IDENTITY' | 'OPP' | 'LEGEND' | 'LEGEND_CP' | 'MINE' | 'CHOSEN' | 'TRON' | 'IMPRINT' | 'EACH_COLOR' | `${string}|${string}`;
export const COLORS: Color[] = ['W', 'U', 'B', 'R', 'G'];
/** Mana cost. `x` = number of {X}; `hyb` = hybrid units like 'W|U' or '2|W'; `phy` = Phyrexian colored symbols (pay color or 2 life). */
export interface Cost { generic: number; W?: number; U?: number; B?: number; R?: number; G?: number; C?: number; x?: number; hyb?: string[]; phy?: Color[]; life?: number; /** energy counters to pay */ E?: number }
/** Legacy target specs (hand-written cards). */
export type TargetSpec = 'any' | 'creature' | 'oppCreature' | 'tappedCreature' | 'nonblackCreature' | 'nonartifactCreature' | 'spell' | 'noncreatureSpell' | 'creatureSpell';

/** Object filter for permanents / cards / spells. Types match card types or subtypes. */
export interface Filter {
  /** mana value is even / odd */ mvEven?: boolean; mvOdd?: boolean;
  types?: string[]; anyType?: string[]; notTypes?: string[]; ctrl?: 'you' | 'opp';
  colors?: Color[]; notColors?: Color[]; colorless?: boolean; multicolor?: boolean;
  tapped?: boolean; untapped?: boolean; other?: boolean; token?: boolean; nontoken?: boolean;
  powLE?: number; powGE?: number; mvLE?: number; mvGE?: number; attacking?: boolean; blocking?: boolean; atkOrBlk?: boolean; attackedT?: boolean;
  legendary?: boolean; nonlegendary?: boolean; basic?: boolean; nonbasic?: boolean; kw?: string; noKw?: string; name?: string; notName?: string;
  /** mana cost contains at least one mana symbol of this color (hybrid and Phyrexian count) */ pip?: Color;
  /** one or more colors */ colored?: boolean; monocolor?: boolean; /** has a counter of this kind */ ctr?: string; /** mana value <= / == the ability's X */ mvLEX?: boolean; mvEqX?: boolean; /** of / not of the source's chosen creature type */ chosenType?: boolean; notChosenType?: boolean; touGE?: number; touLE?: number; /** a commander ('own': one the evaluating player owns) */ cmdr?: 'any' | 'own'; /** controlled by the player the source is attacking */ defP?: boolean; /** has counters or an Equipment / own Aura attached */ modified?: boolean; /** mana value <= the source's power */ mvLEPow?: boolean; goaded?: boolean; /** blocking the source */ blockingSrc?: boolean; /** blocking or blocked by the source */ blockRelSrc?: boolean; /** shares the source's chosen color */ chosenColor?: boolean; /** power less than the source's power */ powLTSrc?: boolean; /** controller is the player in target slot N (resolved at effect time) */ ctrlT?: number; /** put into this zone from the battlefield this turn */ fromBfT?: boolean; /** has any counter */ anyCtr?: boolean; fromHand?: boolean; hasX?: boolean; /** artifact, legendary, or Saga */ historic?: boolean; /** owned by the evaluating player */ ownerYou?: boolean; attachedToYours?: boolean; /** printed mana cost is {0} or {1} */ cost01?: boolean; /** artifact spell or colorless spell (Mystic Forge) */ artOrColorless?: boolean; /** matches the filter, or is a basic land ("a Bird or basic land card") */ orBasicLand?: boolean; /** has a basic land type */ basicType?: boolean; /** power or toughness N or less */ ptOrLE?: number; /** mana value <= the number of cards in its controller's graveyard */ mvLEGy?: boolean;
}
/** One target slot. who: perm = permanent on battlefield; any = creature/planeswalker/player; player/opp = players; spell / ability = on the stack; card = card in a graveyard. */
export interface TSlot { /** Phase 3a: 'target player or planeswalker' — creatures and battles are not legal targets */ p3aPwOnly?: boolean; /** Phase 2d: 'mana value X or less, where X is the amount of life you gained this turn' */ p2dLifeGained?: boolean;  /** Batch 4g: must be controlled by a different player than the earlier target in this group (Run Away Together) */ diffCtl?: boolean; /** Batch 4g: graveyard card must be in the graveyard of the controller of the earlier target (Goblin Welder) */ sameGyCtl?: boolean; /** 'X target …' (exactly X): the chosen targets among this X group must number exactly X */ exactX?: boolean; /** only usable when the source was kicked more than this many times (Batroc: 'up to X targets') */ xIdx?: number; who: 'perm' | 'any' | 'p3dPermPlayer' | 'player' | 'opp' | 'spell' | 'ability' | 'card' | 'stack' | 'spellOrC' | 'spellOrPerm'; f?: Filter; zoneOwner?: 'you' | 'opp' | 'any'; opt?: boolean; harm?: boolean; label?: string; same?: number; /** slots made by one 'target' word (e.g. 'two target creatures') share a group: they need different objects */ grp?: number; /** 'another target …' after an earlier target: must differ from every earlier target */ distinct?: boolean; /** 'for each opponent, … target … that player controls': controlled by the controller's Nth opponent */ oppIdx?: number; /** spell or ability must currently have exactly one target */ single?: boolean; /** must share a creature type with the target already chosen for this slot index */ shareType?: number; /** slot i is legal only when this amount (evaluated now) is greater than xIdx */ xAmt?: Amt; /** target's mana value must be X or less (Agadeem Awakening) */ mvLEX?: boolean; /** targets in the same group must have different mana values */ distinctMv?: boolean; /** Batch 4f: a spell/ability on the stack that targets a permanent its controller (the slot chooser) controls */ tgtYours?: boolean; /** Batch 4f: a spell/ability on the stack that targets the chooser or a creature they control */ tgtYouOrC?: boolean; }
export type Amt = { p2cSpentFrom: 'treasure' | 'creature' | 'artifact' | 'land' | 'desert' | 'cave' } | { maxOppArts: true } | number | string | { maxPow: Filter } | { count: Filter; zone?: 'battlefield' | 'graveyard'; pl?: PRef } | { pow: Ref } | { tough: Ref } | { mv: Ref } | { cards: 'hand' | 'graveyard' | 'library'; pl: PRef; f?: Filter } | { life: PRef } | { mul: number; of: Amt } | { plus: number; of: Amt } | { ctr: string; who: Ref } | { half: Amt } | { devotion: Color[] } | { opps: true } | { lifeLost: true } | { lostWay: true } | { lifeGained: true } | { mvSum: Filter } | { colorsOf: Ref } | { ffColors: true } | { mvMaxNC: true } | { pips: Color } | { etbN: true } | { oppCowards: true } | { typeShare: true } | { pool: true } | { atkOpps: true } | { uniqLands: true } | { mvMaxCmd: true } | { spentCols: true } | { diedYou: true } | { powSum: Filter } | { aurasOnIt: true } | { aurasOnYours: true } | { cmdCasts: true } | { permColors: true } | { sum: Amt[] } | { domain: true } | { gyTypes: true } | { gyTypesAll: true } | { energy: true } | { maxMv: Filter } | { maxOppHand: true } | { party: true } | { died: true } | { spells: true } | { minus: number; of: Amt };
/** Reference to objects: self, ev (event card), t0..tN (targets), created, chosen, attached (what the source is attached to), host, all:filter. */
export type Ref = string | { all: Filter; zone?: 'graveyard' };
/** Player reference: you, opps, all, evp (event player), tctl (controller of target 0), t0 (player target slot 0), ctl:tN, def (defending), owner:tN. */
export type PRef = string;
export interface Cond {
  /** Phase 2c: mana provenance of the spell in question */ from?: 'treasure' | 'creature' | 'artifact' | 'land' | 'snow' | 'legendary' | 'basicLand' | 'self';
  k: 'spentFrom' | 'p2cTgtSpent0' | 'selfPowGE' | 'castSpellsGE' | 'creatureDiedAny' | 'b4gPermTypes4' | 'opp3creatures' | 'token' | 'redNcGE' | 'selfCtrsGE' | 'selfAttached' | 'solved' | 'and' | 'atkMonarch' | 'cmdrAttacking' | 'evByYou' | 'attackedLastTurn' | 'atkMoreLife' | 'subjAtkMonarchOpp' | 'evAtkMonarch' | 'yourTurnPreAtk' | 'srcDamagedEv' | 'ctrCross' | 'discardedThisTurn' | 'ctlCommander' | 'monstrous' | 'yourTurn' | 'notYourTurn' | 'control' | 'controlNo' | 'lifeGE' | 'lifeLE' | 'kicked' | 'handLE' | 'handGE' | 'gyGE' | 'oppControlsMore' | 'attacking' | 'tapped' | 'untapped' | 'evCtlYou' | 'evCtlOpp' | 'evIs' | 'xGE' | 'lifeGainedThisTurn' | 'cardsInGyGE' | 'noCardsHand' | 'manaSpent' | 'oppLifeLE' | 'gotCounters' | 'creatureDiedThisTurn' | 'descended' | 'oppsGE' | 'not' | 'enteredThisTurn' | 'prepared' | 'ctrGE' | 'maxSpeed' | 'void' | 'saddled' | 'oppLandsGE' | 'incr' | 'spentGE' | 'leftYours' | 'enduring' | 'chosenNonland' | 'teamwork' | 'evAmt' | 'evAmtGE' | 'enteredUntapped' | 'ctrIn' | 'ctrEq' | 'sneakPaid' | 'webSlung' | 'libEmpty' | 'attachedCreature' | 'refIs' | 'castNoncThisTurn' | 'oppCastThisTurn' | 'monarch' | 'noMonarch' | 'handHas' | 'otherLandsLE' | 'yourUpkeep' | 'atkMeGE' | 'wasCast' | 'yourMain' | 'atkGE' | 'oppPoisonGE' | 'toughSumGE' | 'attackedThisTurn' | 'createdTokenThisTurn' | 'evPowGE' | 'doorOpen' | 'coven' | 'goadedAttack' | 'attackersStep' | 'firstLoseLife' | 'anyHandLE' | 'modDiedYou' | 'blessing' | 'leftGyYou' | 'evVsYou' | 'evVsOpp' | 'lostLifeGE' | 'evolve' | 'noP1P1' | 'firstCombat' | 'gotCtrSelf' | 'putCtrYou' | 'oppGyGE' | 'atkMostLife' | 'giftPromised' | 'celebration' | 'delirium' | 'formidable' | 'packTactics' | 'evSpellYou' | 'battalion' | 'spellMastery' | 'powSumGE' | 'notRenowned' | 'offspringPaid' | 'training' | 'bargained' | 'tributeUnpaid' | 'anyLifeLE' | 'tgtTappedCreature' | 'attacksAlone' | 'or' | 'srcType' | 'srcZone' | 'diedYou' | 'oppLostLife' | 'castFromHand' | 'noCreatures' | 'evHandLE' | 'fullParty' | 'escaped' | 'spentColor' | 'atkOrBlkCombat' | 'isDay' | 'isNight' | 'neitherDayNight' | 'noSpellsLastTurn' | 'twoSpellsLastTurn' | 'uniqLandsGE' | 'creaturesGE' | 'earlyTurns' | 'spent0' | 'srcAtkFirst' | 'oppCast3' | 'oppCastUB' | 'harnessed';
  f?: Filter; n?: number; max?: number; ref?: Ref; c?: Cond; or?: Cond[]; kind?: string; zone?: string; color?: Color;
}
export interface TokenSpec { name: string; p?: number; t?: number; colors: Color[]; types: string[]; sub?: string[]; kws?: string[]; legendary?: boolean; /** compiled quoted abilities (\"{t}: add {g}.\") */ ext?: Pick<CardDef, 'text' | 'mana' | 'abilities' | 'triggers' | 'statics' | 'keywords'>; preset?: 'Lander' | 'Heartwood' | 'Treasure' | 'Food' | 'Clue' | 'Blood' | 'Map' | 'Gold' | 'Powerstone' | 'Vibranium'; /** printed mana value (Gingerbrute is a {1} token) */ mv?: number }

/** A “would…instead” replacement (CR 614 / 616). */
export type ReplEv = 'copySpell' | 'damage' | 'die' | 'toGy' | 'draw' | 'token' | 'counters' | 'gainLife' | 'loseLife' | 'extraTurn' | 'mill';
export type ReplInstead =
  | { k: 'prevent'; n?: number }
  | { k: 'redirect'; to: 'self' | 'attached' }
  | { k: 'plus'; n: number }
  | { k: 'mul'; n: number }
  | { k: 'plusCount'; n: number }
  | { k: 'plusToken'; preset: 'Treasure' | 'Food' | 'Clue' | 'Blood' | 'Gold' | 'Map' }
  /** Phase 2a: Twinning Staff — copy it that many times plus an additional time. */
  | { k: 'copyPlus' }
  | { k: 'oneOfEachCFT' }
  | { k: 'plusTokN'; tok: TokenSpec; n: number }
  | { k: 'plusTok1'; tok: TokenSpec }
  | { k: 'halfDown' }
  | { k: 'halfPrevent' }
  | { k: 'preventCtr' }
  | { k: 'reflect' }
  | { k: 'raiseToSrcPow' }
  | { k: 'stealDraw' }
  | { k: 'exile' }
  | { k: 'exileVoid' }
  | { k: 'shuffle' }
  | { k: 'skip' }
  | { k: 'floorLife'; n: number }
  | { k: 'drawInstead' };
export interface Replacement {
  ev: ReplEv;
  /** Subject filter (the permanent/card the event happens to). */
  f?: Filter;
  /** Affected player: you / an opponent / any. For toGy, “your graveyard” is the card’s owner. */
  pl?: 'you' | 'opp' | 'any';
  /** Damage source filter. */
  srcF?: Filter;
  srcYou?: boolean;
  srcOther?: boolean;
  colors?: Color[];
  /** true = combat only; false = noncombat only; omit = any. */
  combat?: boolean;
  thisTurn?: boolean;
  /** Creature dealt damage this way (same source this turn). */
  thisWay?: boolean;
  /** Creature dealt damage by this source this turn. */
  bySrc?: boolean;
  cond?: Cond;
  may?: boolean;
  /** CR 614.15 / 616.1a: this object replacing what happens to itself. */
  self?: boolean;
  /** CR 616.1b: this replacement would cause a zone change. */
  zoneChange?: boolean;
  instead: ReplInstead;
  until?: 'eot';
  /** Only tokens matching this (e.g. Treasure). */
  tokenF?: Filter;
  /** Only this counter kind; omit for any kind. */
  ctrKind?: string;
  /** “If you would put counters…” — the player putting them. */
  ctrYou?: boolean;
  fromAnywhere?: boolean;
  /** Cards only (not tokens). */
  cardsOnly?: boolean;
  /** also applies to counters put on players ('a permanent or player') */ playersToo?: boolean;
  /** 'another creature you control' */ notSelf?: boolean;
  /** damage to players only ('to an opponent') */ toPlayersOnly?: boolean;
  /** damage amount less than the source's power */ ltSrcPow?: boolean;
  /** only damage from this source (Deflecting Palm's chosen source) */ srcUid?: number;
  /** only damage to these permanents */ toUids?: number[];
  /** only damage dealt by a source an opponent controls */ byOpp?: boolean;
  /** 'if an opponent would put counters' — the player putting them is an opponent */ ctrOpp?: boolean;
  /** the controller of the replacement gains this much life when it applies (The Darkness Crystal) */ gainLife?: number;
  /** temporary replacement: use only once */ once?: boolean;
  /** exile 'with' the replacement's source */ withSrc?: boolean;
  /** only the permanent this source is attached to */ attachedOnly?: boolean;
  /** only counters put on a player */ playerSelf?: boolean;
  /** only damage dealt by a creature an opponent of the replacement's controller controls */ byOppCreatures?: boolean;
  /** "a card you didn't control": the card's controller before the event isn't this player */ notCtlYou?: boolean;
  /** skip the first card a player draws in their draw step (Notion Thief) */ notFirstDrawStep?: boolean;
  text?: string;
}

export interface Effect {
  op: string; n?: Amt; m?: Amt; toHand?: boolean;
  who?: Ref; pl?: PRef; f?: Filter; kw?: string[]; kind?: string; tok?: TokenSpec; dest?: 'hand' | 'battlefield' | 'top' | 'bottom' | 'graveyard' | 'exile';
  tapped?: boolean; attacking?: boolean; sub?: Effect[]; cond?: Cond; text?: string; mana?: string[]; rest?: 'bottom' | 'graveyard' | 'top' | 'hand' | 'exile'; take?: Amt; eot?: boolean; random?: boolean; upTo?: boolean;
  zone?: 'graveyard' | 'library' | 'hand' | 'battlefield' | 'exile' | 'handOrGy'; reveal?: boolean; sh?: boolean; other?: Ref; until?: 'eot' | 'yourNext' | 'perm'; /** Phase 2b (Inti): exileTop permission lasts until the beginning of your next end step */ nextEnd?: boolean; ctl?: PRef; ret?: 'eot' | 'now' | 'ownerEnd'; ifPaid?: Cost; /** continuous effect fields (op 'becomes') */ ce?: CEFx; /** reflexive trigger (op 'reflex') */ rt?: { effects: Effect[]; tslots?: TSlot[]; label: string }; free?: boolean; /** emblem definition (op 'emblem') */ emb?: CardDef; /** 'if' otherwise-branch ("... instead") */ else?: Effect[]; /** temp replacement installed by a spell/ability */ repl?: Replacement; may?: boolean; /** CR 707 except-modifications on a copy effect */ except?: { addTypes?: string[]; addSub?: string[]; nonlegendary?: boolean; name?: string };
}
export interface ManaAbility { /** activation condition (Shrine of the Forsaken Gods: seven or more lands) */ cond?: Cond; /** spend restriction: artifact | hero | villain | ctypeSpell | ctypeAny | legendary */ only?: string; /** that spell can't be countered */ uncounter?: boolean; add: ManaSym[]; sac?: boolean; n?: Amt; cost?: Cost; tap?: boolean; /** damage dealt to you when tapped for colored mana (painlands) */ pain?: number; door?: number; /** this land doesn't untap during your next untap step after used */ skipNextUntap?: boolean; /** add any color if this has a luck counter (Gemstone Caverns) */ luckAny?: boolean }
export interface ActAbility { /** Phase 4b (Urabrask): activate only if you've cast this many or more instant and/or sorcery spells this turn */ p4bMinIS?: number; /** Phase 3d: Boast — activate only if this creature attacked this turn and only once each turn (twice with Birgi) */ p3dBoast?: boolean; /** Reconfigure's unattach half: only while attached to a creature */ reconfOff?: boolean; /** waterbend: up to N generic paid by tapping artifacts/creatures */ wb?: number;
  /** Phase 1b: power-up ability — activate only once per object; costs the card's mana cost less if it entered this turn. */ powerUp?: boolean;
  label: string; tap?: boolean; untap?: boolean; mana?: Cost; sac?: boolean; target?: TargetSpec; effects: Effect[];
  tslots?: TSlot[]; /** Batch 4g: 'untap N tapped creatures you control' as a cost (Halo Fountain) */ untapF?: { f: Filter; n: number }; /** Batch 4g: sacrifice one permanent of each listed subtype (Jarad) */ sacEach?: string[]; sacF?: { f: Filter; n: number; other?: boolean }; /** Phase 3c: discard X cards as a cost (Gix, Yawgmoth Praetor) */ p3cDiscardX?: boolean; discard?: number; /** only cards matching this can be discarded to pay the discard cost (Fauna Shaman) */ discardF?: Filter; discardRandom?: boolean; life?: number; remC?: { kind: string; n: number }; addC?: { kind: string; n: number };
  exileGy?: { f?: Filter; n: number; self?: boolean }; tapF?: { f: Filter; n: number }; /** Morph: turn this face-down permanent face up. A special action; it doesn't use the stack. */ morphTurn?: boolean; /** Crew N: tap untapped creatures with total power N or more */ crew?: number; /** Station: tap another creature, put charge counters equal to its power */ station?: boolean; loyalty?: number; /** -X loyalty: X chosen on activation */ loyX?: boolean; sorcery?: boolean; forecast?: boolean; zone?: 'hand' | 'graveyard'; /** Channel lands: {1} less per legendary creature you control */ lessLegend?: boolean; equip?: boolean; once?: boolean; /** only opponents may activate this */ oppOnly?: boolean; exileSelf?: boolean; /** hand ability that keeps this card in hand until it resolves onto the battlefield (Talon Gates of Madara) */ keepInHand?: boolean; /** sacF cost exiles the chosen permanents instead of sacrificing them (The Soul Stone) */ sacFExile?: boolean; /** Sacrifice X permanents matching sacF; X chosen on activation (Grim Hireling) */ sacX?: boolean; /** spend only mana of the source's chosen color (Throne of Eldraine) */ spendChosen?: boolean; exert?: boolean; returnSelf?: boolean; reveal?: boolean; modes?: Modes; xFromMana?: boolean; cond?: Cond; manaAb?: boolean; /** Room: this ability only functions while this door is unlocked */ door?: number;
}
export interface Modes { /** Phase 2d: 'choose one that hasn't been chosen [this turn]' — modes already chosen by this object can't be chosen again */ unchosen?: 'ever' | 'turn'; /** pawprint cost of each mode; max is the pawprint budget */ paw?: number[]; /** escalate — tap an untapped creature you control per extra mode */ escalate?: boolean; /** Escalate {M}: pay this cost for each mode beyond the first */ escalateCost?: Cost; /** 'you may choose the same mode more than once' */ repeat?: boolean; min: number; max: number; /** 'choose both instead' when this holds as you cast */ bothIf?: Cond; list: { label: string; tslots?: TSlot[]; effects: Effect[] }[] }
export interface TriggerDef { /** Phase 3d: Curses — which enchanted-player event this trigger watches */ p3dEnc?: 'attacked' | 'attacksIt' | 'upkeep' | 'etbCtl' | 'etbLandCtl' | 'combatDmgTo' | 'draw'; /** Phase 3c: only if the permanent entered untapped (Charismatic Conqueror) */ p3cUntapped?: boolean;
  on: string; filter?: string; cond?: string; target?: TargetSpec; label: string; effects: Effect[]; /** works while the card is in its owner's graveyard */ gy?: boolean; /** 'one or more': at most once per batch (one effect / event group) */ batch?: boolean;
  // Phase 2b: batched zone-change events (rules/zone-events.ts)
  /** only batch cards that came from these zones */ zbFrom?: string[]; /** batch cards controlled by you / an opponent before leaving or after entering */ zbCtl?: 'you' | 'opp'; /** lands that were played don't count */ zbNotPlayed?: boolean; /** only during your turn */ zbYourTurn?: boolean;
  // compiled triggers (on === 'x')
  /** Passionate Archaeologist: only spells cast from exile */ b4eFromExile?: boolean;
  ev?: string; subj?: 'self' | 'other' | 'any' | 'attached'; f?: Filter; /** filter on the event's other card (the blocked creature, damage recipient, …) */ evF?: Filter; pl?: 'you' | 'opp' | 'any' | 'notyou'; tslots?: TSlot[]; ifc?: Cond; modes?: Modes; /** Room door index required to be unlocked */ door?: number; kindF?: string; zoneFrom?: string; once?: boolean; combat?: boolean; /** 'your second card each turn' (draw), 'first noncreature spell each turn' */ nth?: { k: 'draw' | 'n' | 'nonc' | 'isv' | 'x' | 'ins:instantorsorcery' | 'ins:instant' | 'ins:sorcery'; n: number }; mvGE?: number; /** skip the first draw of a player's draw step (Orcish Bowmasters) */ exceptFirstDraw?: boolean;
}
export interface Static { /** Phase 3a: which creatures may assign combat damage as though unblocked */ p3aScope?: 'nonHuman' | 'all' | 'noAbilities' | 'attached'; /** Phase 3a: attack tax paid with a Phyrexian symbol of this color ({W/P}: {W} or 2 life) */ p3aPhy?: string; /** Phase 2c: extra counters per mana from this kind of source spent to cast the entering permanent */ p2cFrom?: 'treasure' | 'creature' | 'artifact' | 'land'; /** costMore: also affects spells the static's controller casts */ allSpells?: boolean; /** costMore: only while it isn't the spell's controller's turn */ notOwnTurn?: boolean; /** costMore: only spells cast from a graveyard or from exile */ oppGyExile?: boolean; /** actLessFloor: the affected abilities are those of permanents matching f, controlled by the static's controller */ k: 'p4bSearchTop4' | 'extraLandAll' | 'areMountain' | 'mirrorNames' | 'allColors' | 'songDryads' | 'chosenLandSelf' | 'witnessProt' | 'baseTough1' | 'deadeyePair' | 'oppCreaturesCantAct' | 'equipInstant' | 'firstEquipFree' | 'wubrgChosenLess' | 'oppNoEvenCast' | 'oppNoEvenBlock' | 'stingFS' | 'noSacSelf' | 'cantGainKw' | 'extraBlockS' | 'atkMaxAll' | 'blkMaxAll' | 'atkMeMax' | 'actLessFloor' | 'manaTimes' | 'asThoughWither' | 'noLifeGainAll' | 'flashIfTapped' | 'flashIfOppCast' | 'ramonda' | 'propaganda' | 'p3aUnblocked' | 'atkMostLife' | 'angelTokens' | 'noLegendRule' | 'pt' | 'kw' | 'goad' | 'cantBlock' | 'cantAttack' | 'costLess' | 'costMore' | 'unblockable' | 'mustAttack' | 'noMaxHand' | 'cantBeBlockedBy' | 'doesntUntap' | 'playerHexproof' | 'drawLimit' | 'oppsSorcery' | 'noSearch' | 'winOnEmptyDraw' | 'tokenDouble' | 'tokenTriple' | 'pwInstant' | 'manaExtra' | 'cantBeAttacked' | 'atkLimit1' | 'etbExtra' | 'grantMana' | 'dmgPlus1' | 'dmgPlusCtr' | 'preventToAttachedCtr' | 'preventOppToYou' | 'preventAttackers' | 'basePT' | 'wardN' | 'wardLifeN' | 'areIsland' | 'omni' | 'topLook' | 'topCast' | 'taxSpell' | 'taxAct' | 'pipLess' | 'soulDraw' | 'devotionNotCreature' | 'convokeSpells' | 'oppsCantCast' | 'spellsUncounterable' | 'noSacWarriors' | 'cowardBlock' | 'noGameEnd' | 'noLifeGain' | 'noMinus' | 'manaPersist' | 'toxicLink' | 'noPrevent' | 'noCounter' | 'grantAbil' | 'topPlayLand' | 'doubleLife' | 'doubleDraw' | 'plusCharge' | 'plusP1P1' | 'lifePlus1' | 'addSub' | 'cantAtkYou' | 'taxAtkCtr' | 'noLegendRuleAll' | 'oppUntapCreatures' | 'darksteel' | 'noLoyalty' | 'oppUntapArts' | 'extraC' | 'etbTappedOpp' | 'improviseSpells' | 'skipDraw' | 'moonLand' | 'coatOfArms' | 'ashaya' | 'gyWonder' | 'lambholt' | 'delneyBlock' | 'terrorTax' | 'sphereSafety' | 'creatureAbilityHaste' | 'bloodletter' | 'oppCantCastNotHand' | 'sixRetrace' | 'mirariWake' | 'bannerKinship' | 'delneyTwice' | 'oppCantCastNonc' | 'cagedSun' | 'loseKw' | 'equip0Metalcraft' | 'secondSpellLess' | 'landsUntapped' | 'prolifTwice' | 'flashSpell' | 'manaPersistColor' | 'etbTypalCtr' | 'blockMax1' | 'controlAttached' | 'blockOnlyBy' | 'blockMin2' | 'goadedCantBlock' | 'cantActivate' | 'extraBlock' | 'mustBlock' | 'addLandType' | 'oppsCantAct' | 'extraLands' | 'allCreatureTypes' | 'oppUntapAll' | 'oppUntapSelf' | 'protNotIdent'; add?: string[]; mana?: ManaAbility[]; who: 'self' | 'attached' | 'others' | 'all' | 'p3dEnc'; f?: Filter; p?: number | Amt; t?: number | Amt; kws?: string[]; n?: number; spellF?: Filter; cond?: Cond; door?: number; grant?: Pick<CardDef, 'mana' | 'abilities' | 'triggers' | 'statics'> & { text?: string }; /** pipLess: the color that is reduced, then generic (CR 118.7c) */ color?: Color; /** devotion colors, or the counter kind for dmgPlusCtr */ colors?: Color[]; ctrKind?: string; fromNotHand?: boolean; firstX?: boolean; tgtCreature?: boolean; eriette?: boolean; loseAll?: boolean }
export interface RoomDoor { name: string; cost: Cost; text?: string; triggers?: TriggerDef[]; abilities?: ActAbility[]; statics?: Static[]; /** Alexios: can't attack its owner */ noAtkOwner?: boolean; /** Port Razer: can't attack a player it already attacked this turn */ noReattack?: boolean; mana?: ManaAbility[]; keywords?: string[]; img?: string; art?: string }
export interface CardDef {
  /** 'Noncreature spells you cast from exile have convoke' (Hoarding Broodlord, Party Thrasher) */ exileConvoke?: boolean;
  /** "You may spend mana as though it were mana of any color" (Chromatic Orrery); 'creatureAbil': only to activate abilities of creatures you control (Agatha's Soul Cauldron) */
  anyColorSpend?: boolean | 'creatureAbil';
  /** 'If you control a commander, you may cast this spell without paying its mana cost.' */
  freeCmdr?: boolean;
  /** Surge: alternative cost if you have cast another spell this turn. */ surge?: Cost;
  /** Champion a [subtype]. */ champion?: string;
  /** Soulbond pairing triggers. */ soulbond?: boolean;
  /** Additional cost: sacrifice a permanent matching sacF, or pay `pay` generic mana. */ costOr?: { sacF: { f: Filter; n: number }; pay: number };
  /** Aboleth Spawn: copy ETB triggers of creatures entering under an opponent's control. */ copyOppEtb?: boolean; /** Molecule Man: nonland cards in your hand have miracle {0} */ miracle0?: boolean; /** Annie Joins Up: triggered abilities of your legendary creatures trigger an additional time */ legendTrigTwice?: boolean; /** Isshin: attack-caused triggers of your permanents trigger an additional time */ attackTrigTwice?: boolean; /** Roaming Throne: triggers of another creature of the chosen type trigger an additional time */ typeTrigTwice?: boolean; /** Conduit of Worlds */ landsFromGy?: boolean; /** Dragon Man: may be cast from your graveyard by discarding a card */ gyDiscard?: boolean; /** Coveted Jewel */ jewel?: boolean; /** Marvin: has the activated abilities of other uniquely-named creatures you control */ copyActs?: boolean;
  /** Ward — pay N life. */ wardLife?: number; /** pay `life` life, or `pay` generic mana instead */ costOrLife?: { life: number; pay: number }; /** exile N cards of one color from hand rather than pay mana */ exileAlt?: { n: number; color: Color; life?: number; cond?: Cond };
  /** Alternative cost rather than the mana cost (from hand). */ altCost?: { /** As Foretold: once each turn, {0} for a spell with mana value <= time counters */ foretold?: boolean; mana?: Cost; retF?: { f: Filter; n: number }; sacF?: { f: Filter; n: number }; tapF?: { f: Filter; n: number }; cond?: Cond };
  /** Can't attack unless another creature also attacks. */ noAtkAlone?: boolean;
  /** Can't block unless another creature also blocks. */ noBlockAlone?: boolean; /** equip costs {1} less for each color of the targeted creature */ equipColorLess?: boolean; /** tiered spell: additional cost of the chosen mode (index-aligned with modes) */ tierCosts?: Cost[]; /** spree: one or more modes, each chosen mode's tier cost is paid */ spree?: boolean; /** Thriving land: {T} adds this color or the chosen color */ colorMana?: Color; /** Mirrormind Crown replacement while attached */ crown?: boolean;
  id: string; name: string; types: string[]; legendary?: boolean; basic?: boolean; cost: Cost; colors: Color[]; power?: number; toughness?: number;
  keywords?: string[]; text: string; typeLine?: string; img?: string; art?: string; sub?: string[];
  mana?: ManaAbility[]; abilities?: ActAbility[]; triggers?: TriggerDef[]; spell?: { target?: TargetSpec; effects: Effect[]; tslots?: TSlot[]; modes?: Modes };
  static?: { p: number; t: number; others?: boolean }; statics?: Static[]; /** Phase 3d: Birgi — creatures you control can boast twice each turn */ p3dBoastTwice?: boolean; /** Phase 3d: 'as though it had flash if you pay {N} more' */ p3dFlashPay?: Cost; /** Phase 3d: 'as though it had flash if it targets …' */ p3dFlashIf?: 'commander' | 'yours'; mustAttack?: boolean; noAtkOwner?: boolean; noReattack?: boolean; uncounterable?: boolean;
  /** Enters the battlefield tapped. */ etbTapped?: boolean;
  /** Set for imported cards whose rules text is not (fully) modelled: explains what the game does with it. */ limited?: string;
  /** Scryfall color identity (imported cards); overrides the computed one. */ identity?: Color[];
  kicker?: Cost; flashback?: Cost; flashbackLife?: number; /** overload: alternative cost; "target" becomes "each" */ overload?: { cost: Cost; spell?: CardDef['spell'] }; ward?: number; loyalty?: number; aura?: TSlot; /** Phase 3d: 'Enchant player' */ p3dPlayer?: boolean; convoke?: boolean; etbCounters?: { kind: string; n: Amt }; token?: boolean;
  /** "Partner" / "Choose a Background" etc.: can be one of two commanders. */ partner?: boolean; canBeCommander?: boolean;
  /** 'As this enters, choose a creature type.' */ chooseType?: boolean; /** Rebound (rule 702.88) */ rebound?: boolean; /** '~ is the chosen type in addition to its other types' */ addChosen?: boolean;
  /** Shockland: may pay this much life to enter untapped. */ shock?: number; /** Enters tapped unless the condition holds. */ etbTappedUnless?: Cond;
  /** multikicker {N}: modelled as N X-symbols, X = times kicked */ multikicker?: number;
  /** replacement steps run as this permanent spell resolves, before it enters (clones: "you may have ~ enter as a copy") */ asEnters?: Effect[];
  /** If it is neither day nor night, it becomes day as this permanent enters. */ dayAsEnters?: boolean;
  /** "costs {1} less to cast for each ..." */ selfCostLess?: { n: number; per: Amt }; /** costs {n} less if cond */ costLessIf?: { n: number; cond: Cond };
  /** Additional casting costs. */ extraCost?: { sacF?: { f: Filter; n: number }; discard?: number; life?: number; discardX?: boolean; lifeX?: boolean; sacX?: boolean; blight?: number; sacOrDiscard?: { f: Filter } };
  /** 'that ability triggers an additional time' for: triggers of another colorless permanent / colorless spell you control (Echoes of Eternity); a creature dying (Teysa Karlov); a matching permanent entering (Traveling Chocobo); this creature or its Equipment while equipped (Cloud) */ colorlessTrigTwice?: boolean; /** Dark Depths state trigger */ darkDepths?: boolean; /** Twenty-Toed Toad */ maxHand20?: boolean; /** Valgavoth: play cards exiled with it */ valgavothPlay?: boolean; /** Arwen: each other creature you control enters with additional +1/+1 counters equal to this creature's toughness */ arwenTough?: boolean; /** permanents entering don't cause abilities of permanents your opponents control to trigger */ noOppEtbTrig?: boolean; dieTrigTwice?: boolean; etbTrigTwiceF?: Filter; equippedTrigTwice?: boolean;
  /** the card has no mana cost (an effect that uses its mana cost can't be paid) */ noMana?: boolean;
  /** Reconfigure cost (CR 702.151): while attached it isn't a creature */ reconfigure?: Cost;
  /** Prepare cards: enters prepared; the prepare spell (back face) whose copy may be cast while prepared. */ etbPrepared?: boolean; /** Saga: final chapter number */ saga?: number; /** double-faced / adventure: the other face */ back?: CardDef; /** modal DFC: the back face may be cast/played */ mdfc?: boolean; /** this face is an Adventure */ adventure?: boolean; /** split card (either or both halves may be cast) */ split?: boolean; /** Fuse: both halves may be cast together from hand */ fuse?: boolean; /** Aftermath: this face (usually the back) is only castable from the graveyard, then exiled */ aftermath?: boolean; /** Kamigawa-style flip card: the back face is reached by flipping in place */ flip?: boolean; /** foretell cost */ foretell?: Cost; /** Ninjutsu cost (activated from hand during declare blockers) */ ninjutsu?: Cost; /** Improvise: tap artifacts to help pay generic */ improvise?: boolean; /** Evolve keyword */ evolve?: boolean; evoke?: Cost; mayhem?: Cost; harmonize?: Cost; webSling?: Cost; prepDef?: CardDef; /** Spacecraft: artifact creature at this many charge counters */ stationAt?: number; /** Sneak cost */ sneak?: Cost; /** Teamwork N (optional additional cost) */ teamwork?: number; /** Storied */ storied?: boolean; /** Warp cost */ warp?: Cost; /** Start your engines! */ engines?: boolean;
  /** 'As this enters, choose a color.' */ chooseColor?: boolean;
  /** Squad {cost}: pay any number of times on ETB, create that many copies. */ squad?: Cost;
  /** Hideaway N */ hideaway?: number;
  /** Suspend N—cost */ suspend?: { n: number; cost: Cost };
  delve?: boolean; retrace?: boolean; livingWeapon?: boolean; echo?: Cost; ascend?: boolean; gyHaste?: boolean; trigTwice?: 'shamanWizard' | 'veyran'; oppUntapC?: boolean; devour?: number; backup?: number; escape?: { cost: Cost; n: number }; escapeCtr?: { kind: string; n: Amt }; bestow?: Cost; strive?: boolean; /** Strive: this cost is added for each target beyond the first */ striveCost?: Cost;
  /** additional cost: discard a card or pay N life */ discardOrLife?: { life: number; discard: number };
  /** land ETB triggers of permanents you control trigger an additional time */ landTrigTwice?: boolean;
  /** Yarok: ETB-caused triggers of permanents you control trigger an additional time */ permTrigTwice?: boolean;
  /** Panharmonicon: ETB of an artifact or creature doubles triggers of permanents you control */ etbACTrigTwice?: boolean;
  /** Underworld Breach: nonland cards in your graveyard have escape (mana cost + exile 3 other cards) */ gyEscape?: boolean;
  /** Bolas's Citadel: spells cast from the top cost life equal to mana value */ citadelLife?: boolean;
  /** Academy Manufactor: Clue/Food/Treasure becomes one of each */ manufactor?: boolean;
  /** Ward — Blight N */ wardBlight?: number;
  /** you may blight N as an additional cost */ optBlight?: number;
  /** Phase 3a (March cycle): "As an additional cost to cast this spell, you may exile any number of <color> cards from your hand. This spell costs {N} less to cast for each card exiled this way." */
  p3aPitch?: { color: Color; less: number };
  /** Phase 3a (Defiler cycle): "As an additional cost to cast <color> permanent spells, you may pay N life. Those spells cost {C} less to cast if you paid life this way." */
  p3aDefiler?: { color: Color; life: number };
  /** Phase 3a (K'rrik): "For each {C} in a cost, you may pay 2 life rather than pay that mana." */
  p3aLifePip?: Color;
  /** Elemental permanent spells you cast from hand gain this evoke cost */ grantEvokeElem?: Cost;
  /** evoke by exiling a card of this color from hand */ evokeExile?: Color;
  /** Muldrotha: play a land and one permanent of each type from your graveyard each turn */ muldrotha?: boolean;
  /** Augur of Autumn coven: cast creature spells from the top if 3+ different powers */ covenTopCast?: boolean;
  /** Combat Celebrant: may exert as it attacks for an extra combat */ celebrant?: boolean;
  /** Pavel Chekov: replacement on draws */ chekov?: boolean;
  /** Koloth: all Tribbles are goaded */ koloth?: boolean;
  /** Hugh, First of Many: artifact spells you cast have replicate {2}{U} */ hughReplicate?: boolean;
  /** Dredge N */ dredge?: number;
  /** Sunburst: ETB +1/+1 (creature) or charge counters equal to colors of mana spent */ sunburst?: boolean;
  /** State trigger: you win if this has this many charge counters */ winAtCharge?: number;
  /** Once a turn, cast a permanent from GY by sacrificing a land */ broodship?: boolean;
  /** Batch 4g: target slots used instead when the spell is kicked (Galadriel's Dismissal) */ kickerTslots?: TSlot[];
  /** Gift a card (promise as you cast; chosen opponent draws as it resolves). */ gift?: 'card' | 'fish'; /** target slots used instead when the gift is promised */ giftTslots?: TSlot[];
  /** Escalate {M} cost, copied onto spell.modes after modes parse. */ escalateCost?: Cost;
  /** Dethrone: +1/+1 when attacking the player with the most life. */ dethrone?: boolean;
  /** Kalitas: opponent nontoken creatures are exiled if they would die. */ kalitas?: boolean;
  /** Imprint: cards this exiles are tagged exBy for later. */ imprint?: boolean;
  /** Saga: choose a chapter and start with that many lore counters. */ readAhead?: boolean;
  /** Cast this from your graveyard if you control this typal (Gravecrawler). */ gyCast?: 'zombie';
  /** Sephara alternative cost: {W} and tap four fliers. */ sepharaAlt?: boolean;
  /** Phase 2c: "Spend only mana produced by creatures / basic lands to cast this spell." */ p2cSpendOnly?: 'creature' | 'basicLand';
  /** First/second/third turn restriction (Serra Avenger). */ noCastTurns?: number; /** Begin the game with this in play if it is in your opening hand. */ leyline?: boolean; /** Gemstone Caverns-style opening: not the starting player, ETB luck counter, exile a card. */ leylineLuck?: boolean; /** Mox Diamond: may discard a land as it would enter; otherwise it goes to the graveyard. */ enterDiscardLand?: boolean; /** Timing restriction on casting this spell. */ castOnly?: 'declareAttackers' | 'afterOppUpkeep'; /** Can't attack unless the defending player controls a matching permanent. */ atkUnlessDef?: Filter; /** Bloodthirst N */ bloodthirst?: number; modular?: number; graft?: number; fabricate?: number; amplify?: number; dash?: Cost; offspring?: Cost; extort?: boolean; unleash?: boolean; forMirrodin?: boolean; buyback?: Cost; jumpStart?: boolean; madness?: Cost; miracle?: Cost; entwine?: Cost; conspire?: boolean; assist?: boolean; soulshift?: number; bargain?: boolean; exploit?: boolean; splitSecond?: boolean; storm?: boolean; casualty?: number; spectacle?: Cost; blitz?: Cost; freerunning?: Cost; emerge?: Cost; recover?: Cost; transmute?: Cost; tribute?: number; splice?: { onto: string; cost: Cost }; wardDiscard?: number; wardExileGy?: number; wardSac?: Filter; partnerWith?: string; partnerKind?: 'partner' | 'partnerWith' | 'friendsForever' | 'chooseBackground' | 'doctorsCompanion';


  /** Riot: ETB choose a +1/+1 counter or haste. */ riot?: boolean;
  /** Mentor: on attack, +1/+1 on target attacking creature with lesser power. */ mentor?: boolean;
  /** Encore cost (activated from the graveyard). */ encore?: Cost;
  /** Replicate cost (paid any number of times on cast). */ replicate?: Cost;
  /** ETB counters only if this condition holds (Raid). */ etbCountersIf?: Cond;
  /** Room (split enchantment): both doors, unlock costs and face abilities. */ room?: { doors: RoomDoor[] };
  /** Morph cost. Cast face down as a 2/2 for {3}; turn face up for this cost (special action). */ morph?: Cost;
  /** Disguise: morph plus ward {2} while face down. */ disguise?: boolean;
  /** Megamorph: morph, and when turned face up put a +1/+1 counter on it. */ megamorph?: boolean;
  plot?: Cost; adapt?: number; awaken?: { n: number; cost: Cost }; scavenge?: Cost;
  prototype?: { cost: Cost; power: number; toughness: number }; cipher?: boolean;
  fading?: number; vanishing?: number; embalm?: Cost; eternalize?: Cost; learn?: boolean; outlast?: Cost;
  cumUpkeep?: Cost; extraBlock?: number; mustBlock?: boolean; asThoughUnblocked?: boolean;
  /** Sacrifice this if you control no permanents matching this filter (Seasinger etc.). */ sacIfNo?: Filter;
  /** This spell costs {N} less if it targets a tapped creature. */ costLessTgtTapped?: number;
  /** Filter land: after tapping for mana, skip next untap. */ skipNextUntap?: boolean;
  /** Impending N—cost: alternative cost; enters with N time counters and isn't a creature while it has any. */ impending?: { n: number; cost: Cost };
  /** Eminence cost reduction, from the command zone or the battlefield. */ eminence?: { n: number; f: Filter };
  /** Characteristics it has outside the battlefield (Grist). */ offBf?: CEFx;
  /** layer-system result: timestamp of the latest 'loses all abilities' effect */ loseTs?: number;
  /** Names of the rules the compiler understood (for the in-game "Supported" note). */ compiled?: boolean;
  /** Continuous “would…instead” replacements (CR 614). */ replacements?: Replacement[];
}
export interface DeckDef { id: string; name: string; /** Optional picker subtitle, e.g. FINAL FANTASY VI. */ subtitle?: string; commander: string; cards: string[]; partner?: string; /** alternative face commanders (a precon that lets you pick one). Not a partner: the game starts with exactly one of these in the command zone. */ extra?: string[] }

/** Fields of a continuous effect, by layer: 4 type/subtype, 5 color, 6 abilities, 7b base P/T. */
export interface CEFx {
  /** Witness Protection: new name */ setName?: string; /** Maha: set base toughness only */ setTough?: number; /** Mirror Entity: gain all creature types */ allCTypes?: boolean;
  setTypes?: string[]; addTypes?: string[]; /** replace creature subtypes */ setCSub?: string[]; /** replace basic land types */ setLand?: string[]; addSub?: string[];
  setColors?: Color[]; addColors?: Color[];
  loseAll?: boolean; addKw?: string[]; grant?: Pick<CardDef, 'mana' | 'abilities' | 'triggers' | 'statics'> & { text?: string };
  p?: number; t?: number;
}
