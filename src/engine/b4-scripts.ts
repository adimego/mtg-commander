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
        { label: 'Exile up to X target cards from graveyards', tslots: Array.from({ length: 12 }, (_, i): TSlot => ({ who: 'card', f: {}, zoneOwner: 'any', harm: false, opt: true, grp: 3, xIdx: i, xAmt: 'X' })), effects: [{ op: 'exile', who: 'tr:3-14' }] },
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
        { label: 'Destroy X target artifacts and/or enchantments', tslots: Array.from({ length: 12 }, (_, i): TSlot => ({ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true, opt: true, grp: 0, xIdx: i, xAmt: 'X' })), effects: [{ op: 'destroy', who: 'tr:0-11' }] },
        { label: 'Target player gains twice X life', tslots: [{ who: 'player', harm: false }], effects: [S('gainTwiceX', { pl: 't12' })] },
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
};
void st; void cost;
