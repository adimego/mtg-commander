/** Popular Batch 4: hand-written rules for exact Oracle lines in ranks 1,001–2,000 the generic compiler can't express.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, ActAbility, Static, Cost, Modes } from './types';

type Patch = (d: CardDef) => void;
const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4:' + kind, ...extra });
const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
const cost = (generic: number, cols: Partial<Cost> = {}): Cost => ({ generic, ...cols });
const modal = (d: CardDef, m: Modes) => { d.spell = { effects: [], modes: m }; };
/** Fill in spree / pawprint mode i (the generic compiler left a placeholder with this mode's label). */
const mode = (d: CardDef, i: number, md: { effects: Effect[]; tslots?: TSlot[]; label?: string }) => {
  const l = d.spell?.modes?.list; if (!l?.[i]) throw new Error(`b4: no mode ${i} on ${d.name}`);
  l[i] = { ...l[i], ...md, tslots: md.tslots ?? [] };
};

const SPAWN: TokenSpec = { name: 'Eldrazi Spawn', p: 0, t: 1, colors: [], types: ['Creature'], sub: ['Eldrazi', 'Spawn'], ext: { text: 'Sacrifice this token: Add {C}.', mana: [{ add: ['C'], sac: true }] } };
const SCION: TokenSpec = { name: 'Eldrazi Scion', p: 1, t: 1, colors: [], types: ['Creature'], sub: ['Eldrazi', 'Scion'], ext: { text: 'Sacrifice this token: Add {C}.', mana: [{ add: ['C'], sac: true }] } };
const KOMA_COIL: TokenSpec = { name: "Koma's Coil", p: 3, t: 3, colors: ['U'], types: ['Creature'], sub: ['Serpent'] };
const SQUIRREL: TokenSpec = { name: 'Squirrel', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Squirrel'] };
const THOPTER: TokenSpec = { name: 'Thopter', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Thopter'], kws: ['flying'] };
const FOOD: TokenSpec = { name: 'Food', colors: [], types: ['Artifact'], preset: 'Food' };
const KRAKEN: TokenSpec = { name: 'Kraken', p: 8, t: 8, colors: ['U'], types: ['Creature'], sub: ['Kraken'] };
const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };
const spellT = spell;
const YOUR_CREATURES = { all: { ctrl: 'you' as const, types: ['Creature'] } };

export const B4_SCRIPTS: Record<string, Record<string, Patch>> = {
  // ---- 4a: spree / modal ----
  'Great Train Heist': {
    "+ {2}{r} — untap all creatures you control. if it's your combat phase, there is an additional combat phase after this phase": d =>
      mode(d, 0, { effects: [{ op: 'untap', who: YOUR_CREATURES }, S('gthCombat')] }),
    '+ {r} — choose target opponent. whenever a creature you control deals combat damage to that player this turn, create a tapped treasure token': d =>
      mode(d, 2, { tslots: [{ who: 'opp', harm: true }], effects: [S('gthWatch')] }),
  },
  'Requisition Raid': {
    '+ {1} — put a +1/+1 counter on each creature target player controls': d =>
      mode(d, 2, { tslots: [{ who: 'player', harm: false }], effects: [S('raidCtrs')] }),
  },
  "Smuggler's Surprise": {
    '+ {2} — mill four cards. you may put up to two creature and/or land cards from among the milled cards into your hand': d =>
      mode(d, 0, { effects: [S('smugMill')] }),
  },
  'Lively Dirge': {
    '+ {2} — return up to two creature cards with total mana value 4 or less from your graveyard to the battlefield': d =>
      mode(d, 1, { effects: [S('dirgeReturn')] }),
  },
  'Season of Gathering': {
    '{p} — put a +1/+1 counter on a creature you control. it gains vigilance and trample until end of turn': d =>
      mode(d, 0, { effects: [S('seasonCounter')] }),
    '{p}{p} — choose artifact or enchantment. destroy all permanents of the chosen type': d =>
      mode(d, 1, { effects: [S('seasonDestroy')] }),
  },
  "Kozilek's Command": {
    'choose two —\n• target player creates x 0/1 colorless eldrazi spawn creature tokens with "sacrifice ~: add {c}."\n• target player scries x, then draws a card.\n• exile target creature with mana value x or less.\n• exile up to x target cards from graveyards': d =>
      modal(d, { min: 2, max: 2, list: [
        { label: 'Target player creates X 0/1 Eldrazi Spawn tokens', tslots: [{ who: 'player', harm: false }], effects: [{ op: 'token', n: 'X', pl: 't0', tok: SPAWN }] },
        { label: 'Target player scries X, then draws a card', tslots: [{ who: 'player', harm: false }], effects: [{ op: 'scry', n: 'X', pl: 't1' }, { op: 'draw', n: 1, pl: 't1' }] },
        { label: 'Exile target creature with mana value X or less', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true, mvLEX: true }], effects: [{ op: 'exile', who: 't2' }] },
        { label: 'Exile up to X target cards from graveyards', tslots: Array.from({ length: 60 }, (_, i): TSlot => ({ who: 'card', f: {}, zoneOwner: 'any', harm: false, opt: true, grp: 3, xIdx: i, xAmt: 'X' })), effects: [{ op: 'exile', who: 'tr:3-62' }] },
      ] }),
  },
  'Rankle, Master of Pranks': {
    'whenever ~ deals combat damage to a player, choose any number —\n• each player discards a card.\n• each player loses 1 life and draws a card.\n• each player sacrifices a creature': d =>
      trig(d, T('combatDamagePlayer', [], { subj: 'self', label: 'choose any number', modes: { min: 0, max: 3, list: [
        { label: 'Each player discards a card', effects: [{ op: 'discard', n: 1, pl: 'all', random: false }] },
        { label: 'Each player loses 1 life and draws a card', effects: [{ op: 'lose', n: 1, pl: 'all' }, { op: 'draw', n: 1, pl: 'all' }] },
        { label: 'Each player sacrifices a creature', effects: [{ op: 'sac', n: 1, pl: 'all', f: { types: ['Creature'] }, text: 'creature' }] },
      ] } })),
  },
  'Drown in the Loch': {
    "choose one —\n• counter target spell with mana value less than or equal to the number of cards in its controller's graveyard.\n• destroy target creature with mana value less than or equal to the number of cards in its controller's graveyard": d =>
      modal(d, { min: 1, max: 1, list: [
        { label: "Counter target spell with mana value ≤ cards in its controller's graveyard", tslots: [{ who: 'spell', f: { mvLEGy: true }, harm: true }], effects: [{ op: 'counter', who: 't0' }] },
        { label: "Destroy target creature with mana value ≤ cards in its controller's graveyard", tslots: [{ who: 'perm', f: { types: ['Creature'], mvLEGy: true }, harm: true }], effects: [{ op: 'destroy', who: 't1' }] },
      ] }),
  },
  'Flame of Anor': {
    'choose one. if you control a wizard as you cast ~, you may choose two instead.\n• target player draws two cards.\n• destroy target artifact.\n• ~ deals 5 damage to target creature': d =>
      modal(d, { min: 1, max: 1, bothIf: { k: 'control', f: { types: ['Wizard'] }, n: 1 }, list: [
        { label: 'Target player draws two cards', tslots: [{ who: 'player', harm: false }], effects: [{ op: 'draw', n: 2, pl: 't0' }] },
        { label: 'Destroy target artifact', tslots: [{ who: 'perm', f: { types: ['Artifact'] }, harm: true }], effects: [{ op: 'destroy', who: 't1' }] },
        { label: 'Flame of Anor deals 5 damage to target creature', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }], effects: [{ op: 'damage', n: 5, who: 't2' }] },
      ] }),
  },
  "Heliod's Intervention": {
    'choose one —\n• destroy x target artifacts and/or enchantments.\n• target player gains twice x life': d =>
      modal(d, { min: 1, max: 1, list: [
        { label: 'Destroy X target artifacts and/or enchantments', tslots: Array.from({ length: 40 }, (_, i): TSlot => ({ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true, opt: true, exactX: true, grp: 0, xIdx: i, xAmt: 'X' })), effects: [{ op: 'destroy', who: 'tr:0-11' }] },
        { label: 'Target player gains twice X life', tslots: [{ who: 'player', harm: false }], effects: [S('gainTwiceX', { pl: 't40' })] },
      ] }),
  },
  'Warping Wail': {
    'choose one —\n• exile target creature with power or toughness 1 or less.\n• counter target sorcery spell.\n• create a 1/1 colorless eldrazi scion creature token. it has "sacrifice ~: add {c}."': d =>
      modal(d, { min: 1, max: 1, list: [
        { label: 'Exile target creature with power or toughness 1 or less', tslots: [{ who: 'perm', f: { types: ['Creature'], ptOrLE: 1 }, harm: true }], effects: [{ op: 'exile', who: 't0' }] },
        { label: 'Counter target sorcery spell', tslots: [{ who: 'spell', f: { types: ['Sorcery'] }, harm: true }], effects: [{ op: 'counter', who: 't1' }] },
        { label: 'Create a 1/1 Eldrazi Scion token', effects: [{ op: 'token', n: 1, pl: 'you', tok: SCION }] },
      ] }),
  },
  'Koma, Cosmos Serpent': {
    "at the beginning of each upkeep, create a 3/3 blue serpent creature token named ~'s coil": d =>
      trig(d, T('upkeep', [{ op: 'token', n: 1, pl: 'you', tok: KOMA_COIL }], { pl: 'any', label: "create Koma's Coil" })),
    "sacrifice another serpent: choose one —\n• tap target permanent. its activated abilities can't be activated this turn.\n• ~ gains indestructible until end of turn": d =>
      abil(d, { label: 'Sacrifice another Serpent: choose one', sacF: { f: { types: ['Serpent'] }, n: 1, other: true }, effects: [], modes: { min: 1, max: 1, list: [
        { label: "Tap target permanent; its activated abilities can't be activated this turn", tslots: [{ who: 'perm', f: { types: ['Permanent'] }, harm: true }], effects: [{ op: 'tap', who: 't0' }, { op: 'grant', who: 't0', kw: ['_cantactivate'] }] },
        { label: 'Koma gains indestructible until end of turn', effects: [{ op: 'grant', who: 'self', kw: ['indestructible'] }] },
      ] } }),
  },
  // ---- 4a: reconfigure ----
  'The Reality Chip': {
    'as long as ~ is attached to a creature, you may play lands and cast spells from the top of your library': d =>
      st(d, { k: 'topCast', who: 'self', cond: { k: 'selfAttached' } }, { k: 'topPlayLand', who: 'self', cond: { k: 'selfAttached' } }),
  },
  // ---- 4a: trigger modifiers ----
  'Elesh Norn, Mother of Machines': {
    "permanents entering don't cause abilities of permanents your opponents control to trigger": d => { d.noOppEtbTrig = true; },
  },
  'Echoes of Eternity': {
    'if a triggered ability of a colorless spell you control or another colorless permanent you control triggers, that ability triggers an additional time': d => { d.colorlessTrigTwice = true; },
  },
  'Teysa Karlov': {
    'if a creature dying causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.dieTrigTwice = true; },
  },
  'Drivnod, Carnage Dominus': {
    'if a creature dying causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.dieTrigTwice = true; },
  },
  'Starfield Vocalist': {
    'if a permanent entering the battlefield causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.permTrigTwice = true; },
  },
  'Cloud, Midgar Mercenary': {
    'as long as ~ is equipped, if a triggered ability of ~ or an equipment attached to it triggers, that ability triggers an additional time': d => { d.equippedTrigTwice = true; },
  },
  'Traveling Chocobo': {
    'you may play lands and cast bird spells from the top of your library': d =>
      st(d, { k: 'topPlayLand', who: 'self' }, { k: 'topCast', who: 'self', spellF: { types: ['Bird'] } }),
    'if a land or bird you control entering the battlefield causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.etbTrigTwiceF = { anyType: ['Land', 'Bird'], ctrl: 'you' }; },
  },
  'Kambal, Profiteering Mayor': {
    'whenever one or more tokens your opponents control enter, for each of them, create a tapped token that\'s a copy of it. this ability triggers only once each turn': d =>
      trig(d, T('etb', [{ op: 'copyTok', n: 1, who: 'evAll', tapped: true }], { subj: 'any', f: { token: true, ctrl: 'opp' }, batch: true, once: true, label: 'copy those tokens (tapped)' })),
  },
  'Rosie Cotton of South Lane': {
    'whenever you create a token, put a +1/+1 counter on target creature you control other than ~': d =>
      trig(d, T('tokenCreated', [{ op: 'addC', kind: '+1/+1', n: 1, who: 't0' }], { subj: 'any', pl: 'you', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true }, harm: false }], label: '+1/+1 counter on another creature you control' })),
  },
  // ---- 4a: graveyard casting ----
  'Snapcaster Mage': {
    'when ~ enters, target instant or sorcery card in your graveyard gains flashback until end of turn. the flashback cost is equal to its mana cost': d =>
      trig(d, T('etb', [S('grantFb')], { subj: 'self', tslots: [{ who: 'card', f: { anyType: ['Instant', 'Sorcery'] }, zoneOwner: 'you', harm: false }], label: 'target instant or sorcery card gains flashback' })),
  },
  'Flashback': {
    'target instant or sorcery card in your graveyard gains flashback until end of turn. the flashback cost is equal to its mana cost': d => {
      d.spell = { effects: [S('grantFb')], tslots: [{ who: 'card', f: { anyType: ['Instant', 'Sorcery'] }, zoneOwner: 'you', harm: false }] };
    },
  },
  'Past in Flames': {
    'each instant and sorcery card in your graveyard gains flashback until end of turn. the flashback cost is equal to its mana cost': d => {
      d.spell = { ...(d.spell ?? {}), effects: [...(d.spell?.effects ?? []), S('pastInFlames')] };
    },
  },
  'Chainer, Nightmare Adept': {
    'discard a card: you may cast a creature spell from your graveyard this turn. activate only once each turn': d =>
      abil(d, { label: 'Discard a card: you may cast a creature spell from your graveyard this turn (once each turn)', discard: 1, once: true, effects: [S('chainer')] }),
    "whenever a nontoken creature you control enters, if you didn't cast it from your hand, it gains haste until your next turn": d =>
      trig(d, T('etb', [S('chainerHaste')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', nontoken: true }, label: "if you didn't cast it from your hand, it gains haste until your next turn" })),
  },
  // ---- 4a: top of library ----
  'Case of the Locked Hothouse': {
    'to solve — you control seven or more lands': d =>
      trig(d, T('endStep', [S('caseSolve')], { pl: 'you', ifc: { k: 'and', or: [{ k: 'control', f: { types: ['Land'] }, n: 7 }, { k: 'not', c: { k: 'solved' } }] }, label: 'solve this Case (seven or more lands)' })),
    'solved — you may look at the top card of your library any time, and you may play lands and cast creature and enchantment spells from the top of your library': d =>
      st(d, { k: 'topLook', who: 'self', cond: { k: 'solved' } }, { k: 'topPlayLand', who: 'self', cond: { k: 'solved' } }, { k: 'topCast', who: 'self', spellF: { anyType: ['Creature', 'Enchantment'] }, cond: { k: 'solved' } }),
  },
  'Crystal Skull, Isu Spyglass': {
    'you may play historic lands and cast historic spells from the top of your library': d =>
      st(d, { k: 'topPlayLand', who: 'self', spellF: { historic: true } }, { k: 'topCast', who: 'self', spellF: { historic: true } }),
  },
  'Abundance': {
    'if you would draw a card, you may instead choose land or nonland and reveal cards from the top of your library until you reveal a card of the chosen kind. put that card into your hand and put all other cards revealed this way on the bottom of your library in any order': d => { d.chekov = true; },
  },
  'Scroll Rack': {
    '{1}, {t}: exile any number of cards from your hand face down. put that many cards from the top of your library into your hand. then look at the exiled cards and put them on top of your library in any order': d =>
      abil(d, { label: 'Exile cards from your hand face down; put that many from the top into your hand; put the exiled cards on top', mana: cost(1), tap: true, effects: [S('scrollRack')] }),
  },
  "Teferi's Puzzle Box": {
    "at the beginning of each player's draw step, that player puts the cards in their hand on the bottom of their library in any order, then draws that many cards": d =>
      trig(d, T('drawStep', [S('puzzleBox')], { pl: 'any', label: 'that player puts their hand on the bottom, then draws that many' })),
  },
  // ---- 4b: replacement effects and rules ----
  'Chatterfang, Squirrel General': {
    'if one or more tokens would be created under your control, those tokens plus that many 1/1 green squirrel creature tokens are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', pl: 'you', instead: { k: 'plusTokN', tok: SQUIRREL, n: 1 } }),
    '{b}, sacrifice x squirrels: target creature gets +x/-x until end of turn': d =>
      abil(d, { label: 'Sacrifice X Squirrels: target creature gets +X/-X until end of turn', mana: cost(0, { B: 1 }), sacF: { f: { types: ['Squirrel'] }, n: 0 }, sacX: true, tslots: [{ who: 'perm', f: { types: ['Creature'] } }], effects: [S('chatterfangPump')] }),
  },
  'Primal Vigor': {
    'if one or more tokens would be created, twice that many of those tokens are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', instead: { k: 'mul', n: 2 } }),
    'if one or more +1/+1 counters would be put on a creature, twice that many +1/+1 counters are put on that creature instead': d =>
      (d.replacements ??= []).push({ ev: 'counters', f: { types: ['Creature'] }, ctrKind: '+1/+1', instead: { k: 'mul', n: 2 } }),
  },
  'Stridehangar Automaton': {
    'if one or more artifact tokens would be created under your control, those tokens plus an additional 1/1 colorless thopter artifact creature token with flying are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', pl: 'you', tokenF: { types: ['Artifact'] }, instead: { k: 'plusTok1', tok: THOPTER } }),
  },
  'Peregrin Took': {
    'if one or more tokens would be created under your control, those tokens plus an additional food token are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', pl: 'you', instead: { k: 'plusTok1', tok: FOOD } }),
  },
  'Kalonian Hydra': {
    'whenever ~ attacks, double the number of +1/+1 counters on each creature you control': d =>
      trig(d, T('attacks', [S('kalonianDouble')], { subj: 'self', label: 'double the +1/+1 counters on each creature you control' })),
  },
  'Vorinclex, Monstrous Raider': {
    "if an opponent would put one or more counters on a permanent or player, they put half that many of each of those kinds of counters on that permanent or player instead, rounded down": d => {
      for (const r of d.replacements ?? []) if (r.ev === 'counters' && r.ctrYou) r.playersToo = true;
      (d.replacements ??= []).push({ ev: 'counters', ctrOpp: true, playersToo: true, instead: { k: 'halfDown' } });
    },
    'if you would put one or more counters on a permanent or player, twice that many of each of those kinds of counters are put on that permanent or player instead': d =>
      (d.replacements ??= []).push({ ev: 'counters', ctrYou: true, playersToo: true, instead: { k: 'mul', n: 2 } }),
  },
  'All Will Be One': {
    'whenever you put one or more counters on a permanent or player, ~ deals that much damage to target opponent, creature an opponent controls, or planeswalker an opponent controls': d => {
      const ts: TSlot[] = [{ who: 'any', f: { ctrl: 'opp' }, harm: true }];
      trig(d, T('counterPut', [S('awbo')], { subj: 'any', ifc: { k: 'evByYou' }, tslots: ts, label: 'deal that much damage to target opponent, creature or planeswalker an opponent controls' }));
      trig(d, T('counterPutPl', [S('awbo')], { subj: 'any', ifc: { k: 'evByYou' }, tslots: ts, label: 'deal that much damage to target opponent, creature or planeswalker an opponent controls' }));
    },
  },
  "Lae'zel, Vlaakith's Champion": {
    'if you would put one or more counters on a creature or planeswalker you control or on yourself, put that many plus one of each of those kinds of counters on that permanent or player instead': d => {
      (d.replacements ??= []).push({ ev: 'counters', ctrYou: true, f: { anyType: ['Creature', 'Planeswalker'], ctrl: 'you' }, instead: { k: 'plusCount', n: 1 } });
      (d.replacements ??= []).push({ ev: 'counters', ctrYou: true, pl: 'you', playerSelf: true, instead: { k: 'plusCount', n: 1 } });
    },
  },
  'Ominous Seas': {
    'remove eight foreshadow counters from ~: create an 8/8 blue kraken creature token': d =>
      abil(d, { label: 'Remove eight foreshadow counters: create an 8/8 blue Kraken', remC: { kind: 'foreshadow', n: 8 }, effects: [{ op: 'token', n: 1, tok: KRAKEN }] }),
  },
  'Dark Depths': {
    '~ enters with ten ice counters on it': d => { d.etbCounters = { kind: 'ice', n: 10 }; },
    'when ~ has no ice counters on it, sacrifice it. if you do, create marit lage, a legendary 20/20 black avatar creature token with flying and indestructible': d => { d.darkDepths = true; },
  },
  'Twitching Doll': {
    '{t}, sacrifice ~: create a 2/2 green spider creature token with reach for each counter on ~. activate only as a sorcery': d =>
      abil(d, { label: 'Sacrifice: create a 2/2 Spider with reach for each counter on it', tap: true, sac: true, sorcery: true, effects: [S('twitchingDoll')] }),
  },
  'Corpsejack Menace': {
    'if one or more +1/+1 counters would be put on a creature you control, twice that many +1/+1 counters are put on it instead': d =>
      (d.replacements ??= []).push({ ev: 'counters', f: { types: ['Creature'], ctrl: 'you' }, ctrKind: '+1/+1', instead: { k: 'mul', n: 2 } }),
  },
  'Twenty-Toed Toad': {
    'your maximum hand size is twenty': d => { d.maxHand20 = true; },
    'whenever ~ attacks, you win the game if there are twenty or more counters on it or you have twenty or more cards in hand': d =>
      trig(d, T('attacks', [{ op: 'if', cond: { k: 'or', or: [{ k: 'selfCtrsGE', n: 20 }, { k: 'handGE', n: 20 }] }, sub: [{ op: 'winGame' }] } as Effect], { subj: 'self', label: 'you win the game if it has twenty counters or you have twenty cards in hand' })),
  },
  'Gift of the Viper': {
    'put a +1/+1 counter, a reach counter, and a deathtouch counter on target creature. untap it': d =>
      spellT(d, [S('giftViper')], [{ who: 'perm', f: { types: ['Creature'] } }]),
  },
  'Contagion Engine': {
    'when ~ enters, put a -1/-1 counter on each creature target player controls': d =>
      trig(d, T('etb', [S('contagionEtb')], { subj: 'self', tslots: [{ who: 'player', harm: true }], label: 'put a -1/-1 counter on each creature target player controls' })),
    '{4}, {t}: proliferate twice': d =>
      abil(d, { label: 'Proliferate twice', mana: cost(4), tap: true, effects: [{ op: 'proliferate' }, { op: 'proliferate' }] }),
  },
  'Arwen, Weaver of Hope': {
    'each other creature you control enters with a number of additional +1/+1 counters on it equal to ~\'s toughness': d => { d.arwenTough = true; },
  },
  'Gisela, Blade of Goldnight': {
    'if a source would deal damage to an opponent or a permanent an opponent controls, that source deals double that damage to that player or permanent instead': d =>
      (d.replacements ??= []).push({ ev: 'damage', pl: 'opp', instead: { k: 'mul', n: 2 } }),
    'if a source would deal damage to you or a permanent you control, prevent half that damage, rounded up': d =>
      (d.replacements ??= []).push({ ev: 'damage', pl: 'you', instead: { k: 'halfPrevent' } }),
  },
  'Deflecting Palm': {
    "the next time a source would deal damage to you this turn, prevent that damage. if damage is prevented this way, ~ deals that much damage to that source's controller": d =>
      spell(d, [S('deflectingPalm')]),
  },
  'Vigor': {
    'if damage would be dealt to another creature you control, prevent that damage. put a +1/+1 counter on that creature for each 1 damage prevented this way': d =>
      (d.replacements ??= []).push({ ev: 'damage', f: { types: ['Creature'], ctrl: 'you' }, notSelf: true, instead: { k: 'preventCtr' } }),
    'when ~ is put into a graveyard from anywhere, shuffle it into its owner\'s library': d =>
      trig(d, T('enterGy', [S('shuffleSelf')], { subj: 'self', gy: true, label: "shuffle it into its owner's library" })),
  },
  'Dolmen Gate': {
    'prevent all combat damage that would be dealt to attacking creatures you control': d =>
      (d.replacements ??= []).push({ ev: 'damage', combat: true, f: { types: ['Creature'], ctrl: 'you', attacking: true }, instead: { k: 'prevent' } }),
  },
  'Caduceus, Staff of Hermes': {
    'as long as you have 30 or more life, equipped creature gets +5/+5 and has indestructible and "prevent all damage that would be dealt to ~."': d => {
      st(d, { k: 'pt', who: 'attached', p: 5, t: 5, cond: { k: 'lifeGE', n: 30 } }, { k: 'kw', who: 'attached', kws: ['indestructible'], cond: { k: 'lifeGE', n: 30 } });
      (d.replacements ??= []).push({ ev: 'damage', attachedOnly: true, cond: { k: 'lifeGE', n: 30 }, instead: { k: 'prevent' } });
    },
  },
  'Obscuring Haze': {
    'prevent all damage that would be dealt this turn by creatures your opponents control': d =>
      spell(d, [S('obscuringHaze')]),
  },
  'Gratuitous Violence': {
    'if a creature you control would deal damage to a permanent or player, it deals double that damage instead': d =>
      (d.replacements ??= []).push({ ev: 'damage', srcYou: true, srcF: { types: ['Creature'] }, instead: { k: 'mul', n: 2 } }),
  },
  "Artist's Talent": {
    'if a source you control would deal noncombat damage to an opponent or a permanent an opponent controls, it deals that much damage plus 2 instead': d => {
      const rs = (d.replacements ??= []);
      const ex = rs.find(r => r.ev === 'damage' && r.instead.k === 'plus');
      if (ex) ex.cond = { k: 'ctrGE', kind: 'class', n: 3 }; // Level 3 ability
      else rs.push({ ev: 'damage', srcYou: true, combat: false, pl: 'opp', cond: { k: 'ctrGE', kind: 'class', n: 3 }, instead: { k: 'plus', n: 2 } });
    },
  },
  'Ojer Axonil, Deepest Might // Temple of Power': {
    "when ~ dies, return it to the battlefield tapped and transformed under its owner's control": d => trig(d, T('dies', [{ op: 'script', kind: 'ojerDies' }], { subj: 'self', label: 'return tapped and transformed' })),
    "if a red source you control would deal an amount of noncombat damage less than ~'s power to an opponent, that source deals damage equal to ~'s power instead": d =>
      (d.replacements ??= []).push({ ev: 'damage', srcYou: true, colors: ['R'], combat: false, pl: 'opp', toPlayersOnly: true, ltSrcPow: true, instead: { k: 'raiseToSrcPow' } }),
  },
  'Temple of Power': {
    '{2}{r}, {t}: transform ~. activate only if red sources you controlled dealt 4 or more noncombat damage this turn and only as a sorcery': d =>
      abil(d, { label: 'Transform Temple of Power', mana: cost(2, { R: 1 }), tap: true, sorcery: true, cond: { k: 'redNcGE', n: 4 }, effects: [{ op: 'transform', who: 'self' }] }),
  },
  'Losheel, Clockwork Scholar': {
    'prevent all combat damage that would be dealt to attacking artifact creatures you control': d =>
      (d.replacements ??= []).push({ ev: 'damage', combat: true, f: { types: ['Artifact', 'Creature'], ctrl: 'you', attacking: true }, instead: { k: 'prevent' } }),
  },
  'Crystal Barricade': {
    'prevent all noncombat damage that would be dealt to other creatures you control': d =>
      (d.replacements ??= []).push({ ev: 'damage', combat: false, f: { types: ['Creature'], ctrl: 'you' }, notSelf: true, instead: { k: 'prevent' } }),
  },
  'Mutational Advantage': {
    'permanents you control with counters on them gain hexproof and indestructible until end of turn. prevent all damage that would be dealt to those permanents this turn. proliferate': d =>
      spell(d, [S('mutational')]),
  },
  'The Darkness Crystal': {
    'if a nontoken creature an opponent controls would die, instead exile it and you gain 2 life': d =>
      (d.replacements ??= []).push({ ev: 'die', pl: 'opp', f: { types: ['Creature'] }, cardsOnly: true, gainLife: 2, withSrc: true, instead: { k: 'exile' } }),
    '{4}{b}{b}, {t}: put target creature card exiled with ~ onto the battlefield tapped under your control with two additional +1/+1 counters on it': d =>
      abil(d, { label: 'Return a creature card exiled with it', mana: cost(4, { B: 2 }), tap: true, effects: [S('darknessReturn')] }),
  },
  'Kozilek, Butcher of Truth': {
    'when ~ is put into a graveyard from anywhere, its owner shuffles their graveyard into their library': d =>
      trig(d, T('enterGy', [S('eldraziShuffle')], { subj: 'self', gy: true, label: "its owner shuffles their graveyard into their library" })),
  },
  'Ulamog, the Infinite Gyre': {
    'when ~ is put into a graveyard from anywhere, its owner shuffles their graveyard into their library': d =>
      trig(d, T('enterGy', [S('eldraziShuffle')], { subj: 'self', gy: true, label: "its owner shuffles their graveyard into their library" })),
  },
  'Notion Thief': {
    'if an opponent would draw a card except the first one they draw in each of their draw steps, instead that player skips that draw and you draw a card': d =>
      (d.replacements ??= []).push({ ev: 'draw', pl: 'opp', notFirstDrawStep: true, instead: { k: 'stealDraw' } }),
  },
  'Valgavoth, Terror Eater': {
    "if a card you didn't control would be put into an opponent's graveyard from anywhere, exile it instead": d =>
      (d.replacements ??= []).push({ ev: 'toGy', pl: 'opp', withSrc: true, notCtlYou: true, instead: { k: 'exile' } }),
    'during your turn, you may play cards exiled with ~. if you cast a spell this way, pay life equal to its mana value rather than pay its mana cost': d => { d.valgavothPlay = true; },
  },
  'The Water Crystal': {
    'if an opponent would mill one or more cards, they mill that many cards plus four instead': d =>
      (d.replacements ??= []).push({ ev: 'mill', pl: 'opp', instead: { k: 'plus', n: 4 } }),
    '{4}{u}{u}, {t}: each opponent mills cards equal to the number of cards in your hand': d =>
      abil(d, { label: 'Each opponent mills cards equal to the number of cards in your hand', mana: cost(4, { U: 2 }), tap: true, effects: [S('waterCrystalMill')] }),
  },
  'Meren of Clan Nel Toth': {
    'whenever another creature you control dies, you get an experience counter': d =>
      trig(d, T('dies', [S('merenExp')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'you get an experience counter' })),
    "at the beginning of your end step, choose target creature card in your graveyard. if that card's mana value is less than or equal to the number of experience counters you have, return it to the battlefield. otherwise, put it into your hand": d =>
      trig(d, T('endStep', [S('merenEnd')], { pl: 'you', tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' }], label: 'return target creature card from your graveyard or put it into your hand' })),
  },
  'It That Betrays': {
    'whenever an opponent sacrifices a nontoken permanent, put that card onto the battlefield under your control': d =>
      trig(d, T('sacrificed', [S('betraysTake')], { subj: 'any', pl: 'opp', f: { nontoken: true }, label: 'put that card onto the battlefield under your control' })),
  },
  "Tergrid, God of Fright // Tergrid's Lantern": {
    'whenever an opponent sacrifices a nontoken permanent or discards a permanent card, you may put that card from a graveyard onto the battlefield under your control': d => {
      trig(d, T('sacrificed', [{ op: 'may', text: 'put that card onto the battlefield under your control', sub: [S('tergridTake')] }], { subj: 'any', pl: 'opp', f: { nontoken: true }, label: 'you may put that card onto the battlefield under your control' }));
      trig(d, T('discard', [{ op: 'may', text: 'put that card onto the battlefield under your control', sub: [S('tergridTake')] }], { subj: 'any', pl: 'opp', f: { notTypes: ['Instant', 'Sorcery'] }, label: 'you may put that discarded card onto the battlefield under your control' }));
    },
  },
  "Tergrid's Lantern": {
    '{t}: target player loses 3 life unless they sacrifice a nonland permanent or discard a card': d =>
      abil(d, { label: 'Target player loses 3 life unless they sacrifice a nonland permanent or discard a card', tap: true, tslots: [{ who: 'player', harm: true }], effects: [S('lantern')] }),
  },
  'Forgotten Cellar': {
    'when you unlock this door, you may cast spells from your graveyard this turn, and if a card would be put into your graveyard from anywhere this turn, exile it instead': d =>
      trig(d, T('unlock', [S('forgottenCellar')], { subj: 'self', label: 'you may cast spells from your graveyard this turn; cards headed to your graveyard are exiled instead' })),
  },
};
void st; void cost;
