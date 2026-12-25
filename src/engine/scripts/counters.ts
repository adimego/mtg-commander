/** Hand-written card scripts and runtime bodies grouped by mechanic: counters (engine cleanup Phase 5a).
 *
 * Pure regrouping of the former batch-named modules (frc, trek, soc, fic, ecc, eoc, fdc, b3, b4, b4d-b4g, p3c, p3d, p4b).
 * Card entries are keyed by card name + exact normalized leftover line, as before, and every runtime kind string is unchanged.
 * Each block destructures the helpers of the module its entries came from (scripts/defs/*), so entry text is unchanged. */
import * as D_scripts from './defs/scripts';
import * as D_trek_scripts from './defs/trek-scripts';
import * as D_soc_scripts from './defs/soc-scripts';
import * as D_soc_leftovers from './defs/soc-leftovers';
import * as D_fic_scripts from './defs/fic-scripts';
import * as D_fic_leftovers from './defs/fic-leftovers';
import * as D_ecc_scripts from './defs/ecc-scripts';
import * as D_eoc_scripts from './defs/eoc-scripts';
import * as D_fdc_scripts from './defs/fdc-scripts';
import * as D_b3_scripts from './defs/b3-scripts';
import * as D_b4_scripts from './defs/b4-scripts';
import * as D_b4e_scripts from './defs/b4e-scripts';
import * as D_b4f_scripts from './defs/b4f-scripts';
import * as D_b4g_scripts from './defs/b4g-scripts';
import * as D_p3d_scripts from './defs/p3d-scripts';
import * as D_p4b_scripts from './defs/p4b-scripts';
import * as S_b3_run from './support/b3-run';
import * as S_b4_run from './support/b4-run';
import * as S_b4e_run from './support/b4e-run';
import * as S_b4f_run from './support/b4f-run';
import * as S_b4g_run from './support/b4g-run';
import * as S_p4b_run from './support/p4b-run';
import * as S_ecc_run from './support/ecc-run';
import * as S_eoc_run from './support/eoc-run';
import * as S_fdc_run from './support/fdc-run';
import * as S_fic_run from './support/fic-run';
import * as S_soc_leftovers_run from './support/soc-leftovers-run';
import * as S_frc from './support/frc';
import * as S_trek from './support/trek';
import * as S_soc from './support/soc';

export const SCRIPTS_COUNTERS: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (15 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  'Heart-Shaped Herb': { "{2}, {t}, sacrifice ~: you may sacrifice a creature. if you do, return that card to the battlefield under its owner's control with three +1/+1 counters on it and you become the monarch": d => { (d.abilities ??= []).push({ label: 'Sacrifice a creature; it returns with three +1/+1 counters; become the monarch', mana: { generic: 2 }, tap: true, sac: true, effects: [D_scripts.S('herb')] }); } },
  'Age of Ultron': {
    'i — for each opponent, destroy up to one target nonartifact creature that player controls': d => D_scripts.chapter(d, [1], [{ op: 'destroy', who: 'tr:0-2' }], D_scripts.eachOpp({ types: ['Creature'], notTypes: ['Artifact'] })),
    'iii — artifact creatures you control gain deathtouch until end of turn. put a +1/+1 counter on each of them': d => D_scripts.chapter(d, [3], [{ op: 'grant', who: { all: { types: ['Artifact', 'Creature'], ctrl: 'you' } }, kw: ['deathtouch'] }, { op: 'addC', who: { all: { types: ['Artifact', 'Creature'], ctrl: 'you' } }, kind: '+1/+1', n: 1 }]),
  },
  'Loyal Guardian': { 'lieutenant — at the beginning of combat on your turn, if you control your commander, put a +1/+1 counter on each creature you control': d => D_scripts.trig(d, D_scripts.T('beginCombat', [{ op: 'addC', who: { all: D_scripts.YOUR_CREATURES }, kind: '+1/+1', n: 1 }], { pl: 'you', ifc: { k: 'ctlCommander' }, label: 'lieutenant: +1/+1 counter on each creature you control' })) },
  'Hercules, Olympian Hero': { 'whenever ~ is dealt damage for the first time each turn, put that many +1/+1 counters on ~': d => D_scripts.trig(d, D_scripts.T('dealtDamage', [{ op: 'addC', who: 'self', kind: '+1/+1', n: 'ev' }], { subj: 'self', kindF: 'first', label: 'that many +1/+1 counters' })) },
  "Shuri's Fabricator": { '{6}, {t}: return target artifact card from your graveyard to the battlefield with a finality counter on it. activate only as a sorcery': d => { (d.abilities ??= []).push({ label: 'Return an artifact card with a finality counter', mana: { generic: 6 }, tap: true, sorcery: true, tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Artifact'] } }], effects: [{ op: 'ret', who: 't0', dest: 'battlefield' }, { op: 'addC', who: 't0', kind: 'finality', n: 1 }] }); } },
  'Promise of Loyalty': { "each player puts a vow counter on a creature they control and sacrifices the rest. each of those creatures can't attack you or planeswalkers you control for as long as it has a vow counter on it": d => D_scripts.spell(d, [D_scripts.S('promise')]) },
  'Captain Marvel, Apex Avenger': { "whenever you put one or more counters on another creature, if it's not a kree, you may put the same number and kind of counters on ~": d => D_scripts.trig(d, D_scripts.T('counterPut', [{ op: 'may', text: 'put the same counters on this', sub: [D_scripts.S('copyCtrs')] }], { subj: 'other', f: { types: ['Creature'], notSub: ['Kree'] } as D_scripts.Filter, ifc: { k: 'evByYou' }, label: 'copy the counters' })) },
  'Batroc the Leaper': {
    'multikicker {2}': d => { d.multikicker = 2; },
    '~ enters with a +1/+1 counter on ~ for each time ~ was kicked': d => { d.asEnters = [...(d.asEnters ?? []), D_scripts.S('kickCtr')]; },
    "when ~ enters, ~ deals damage equal to ~'s power to each of up to x targets, where x is the number of times ~ was kicked": d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('batroc')], { subj: 'self', label: "damage equal to its power to each of up to X targets", tslots: Array.from({ length: 8 }, (_, i) => ({ who: 'any' as const, opt: true, harm: true, xIdx: i, grp: 1 })) })),
  },
  'Collective Effort': {
    'escalate—tap an untapped creature you control': d => { if (d.spell?.modes) d.spell.modes.escalate = true; else (d as { _esc?: boolean })._esc = true; },
    'choose one or more —\n• destroy target creature with power 4 or greater.\n• destroy target enchantment.\n• put a +1/+1 counter on each creature target player controls': d => { d.spell = { effects: [], modes: { min: 1, max: 3, escalate: true, list: [
      { label: 'Destroy target creature with power 4 or greater', tslots: [{ who: 'perm', f: { types: ['Creature'], powGE: 4 }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
      { label: 'Destroy target enchantment', tslots: [{ who: 'perm', f: { types: ['Enchantment'] }, harm: true }], effects: [{ op: 'destroy', who: 't1' }] },
      { label: 'Put a +1/+1 counter on each creature target player controls', tslots: [{ who: 'player' }], effects: [D_scripts.S('tpCounters')] }] } }; },
  },
  'Heroic Sacrifice': { 'choose target creature you control. until end of turn, all damage that would be dealt to you and creatures you control is dealt to the chosen creature instead. when that creature dies this turn, put its counters on up to one target creature you control and draw a card': d => D_scripts.spell(d, [D_scripts.S('heroic')], [{ who: 'perm', f: D_scripts.YOUR_CREATURES }]) },
  'Fated Firepower': { 'if a source you control would deal damage to an opponent or a permanent an opponent controls, it deals that much damage plus an amount of damage equal to the number of fire counters on ~ instead': d => { (d.statics ??= []).push({ k: 'dmgPlusCtr', who: 'self', ctrKind: 'fire' }); } },
  'Mondrak, Glory Dominus': { '{1}{w/p}{w/p}, sacrifice two other artifacts and/or creatures: put an indestructible counter on ~': d => { (d.abilities ??= []).push({ label: 'Put an indestructible counter on Mondrak', mana: { generic: 1, phy: ['W', 'W'] }, sacF: { f: { anyType: ['Artifact', 'Creature'], other: true }, n: 2, other: true }, effects: [{ op: 'addC', who: 'self', kind: 'indestructible', n: 1 }] }); } },
  'Tamiyo, Upriser Crowned': { "whenever one or more creatures deal combat damage to you while you're the monarch, tap those creatures and put a stun counter on each of them": d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('tamiyoStun')], { pl: 'you', subj: 'any', f: { types: ['Creature'] }, ifc: { k: 'monarch' }, batch: true, label: 'tap those creatures and stun them' })) },
  'The Ozolith': {
    'whenever a creature you control leaves the battlefield, if it had counters on it, put those counters on ~': d => D_scripts.trig(d, D_scripts.T('ltb', [D_scripts.S('ozoGet')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'put those counters on ~' })),
    'at the beginning of combat on your turn, if ~ has counters on it, you may move all counters from ~ onto target creature': d => D_scripts.trig(d, D_scripts.T('beginCombat', [D_scripts.S('ozoMove')], { pl: 'you', label: 'move all counters onto target creature', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: false, opt: true }] })),
  },
  'Dauthi Voidwalker': {
    'if a card would be put into an opponent\'s graveyard from anywhere, instead exile it with a void counter on it': d => { (d.replacements ??= []).push({ ev: 'toGy', fromAnywhere: true, pl: 'opp', cardsOnly: true, zoneChange: true, instead: { k: 'exileVoid' }, text: 'exile it with a void counter' }); },
    '{t}, sacrifice ~: choose an exiled card an opponent owns with a void counter on it. you may play it this turn without paying its mana cost': d => { (d.abilities ??= []).push({ label: 'Choose an exiled card with a void counter', tap: true, sac: true, effects: [D_scripts.S('dauthiPlay')] }); },
  },
  };
  })(),
  // from trek-scripts (8 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  'Chief Montgomery Scott': { 'strange new worlds — {6}, {t}: you may put a creature or spacecraft card from your hand onto the battlefield. it enters with x additional +1/+1 counters on it if it\'s a creature and x additional charge counters on it if it\'s a spacecraft, where x is the number of differently named lands you control': d => D_trek_scripts.abil(d, { label: 'Put a creature or Spacecraft from your hand onto the battlefield', mana: { generic: 6 }, tap: true, effects: [D_trek_scripts.S('scotty')] }) },
  'Chronomantic Escape': { "until your next turn, creatures can't attack you. exile ~ with three time counters on it": d => D_trek_scripts.spell(d, [D_trek_scripts.S('chronoEscape')]) },
  'Conquest Mission': { 'whenever a nontoken artifact you control enters, put a quest counter on ~. create a 1/1 colorless borg artifact creature token. if ~ has six or more quest counters on it, create two of those tokens instead': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('conquest')], { subj: 'any', f: { types: ['Artifact'], ctrl: 'you', nontoken: true }, label: 'Quest counter and Borg' })) },
  'Ensign Harry Kim, Operations': {
    'whenever another creature you control enters, if it has greater power than ensign kim, put a +1/+1 counter on ensign kim': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('harryKim')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'Counter if the newcomer has greater power' })),
    '{2}, remove two +1/+1 counters from among creatures you control: draw a card': d => D_trek_scripts.abil(d, { label: 'Remove two +1/+1 counters: draw a card', mana: { generic: 2 }, effects: [D_trek_scripts.S('harryRem'), { op: 'draw', n: 1, pl: 'you' }] }),
  },
  'Guinan, Ancient Advisor': { '{1}, {t}: put a +1/+1 counter on each creature you control that entered this turn. if you put two or more +1/+1 counters on creatures this way, draw a card': d => D_trek_scripts.abil(d, { label: 'Counters on creatures that entered this turn; maybe draw', mana: { generic: 1 }, tap: true, effects: [D_trek_scripts.S('guinan')] }) },
  'Kes, Evolving Telepath': { 'at the beginning of your end step, put a time counter on kes, then draw x cards, where x is the number of time counters on ~. then if ~ has nine or more time counters on ~, sacrifice ~': d => D_trek_scripts.trig(d, D_trek_scripts.T('endStep', [{ op: 'addC', who: 'self', kind: 'time', n: 1 }, { op: 'draw', n: { ctr: 'time', who: 'self' }, pl: 'you' }, { op: 'if', cond: { k: 'ctrGE', n: 9, kind: 'time' }, sub: [{ op: 'sacThis' }] }], { pl: 'you', label: 'Time counter, draw, maybe sacrifice' })) },
  'Planet Killer': { 'whenever ~ deals combat damage to a player, put a +1/+1 counter on it for each land that player controls': d => D_trek_scripts.trig(d, D_trek_scripts.T('combatDamagePlayer', [{ op: 'addC', who: 'self', kind: '+1/+1', n: { count: { types: ['Land'] }, pl: 'evp' } }], { subj: 'self', label: 'Counters for lands' })) },
  'Seven of Nine, Tertiary Adjunct': { 'that is irrelevant — {t}: draw a card, then discard a card. when you discard a nonland card this way, put two charge counters on up to one target artifact': d => D_trek_scripts.abil(d, { label: 'Loot; if you discarded a nonland, two charge counters', tap: true, tslots: [{ who: 'perm', f: { types: ['Artifact'] }, opt: true, harm: false }], effects: [{ op: 'draw', n: 1, pl: 'you' }, { op: 'discard', n: 1, pl: 'you' }, { op: 'if', cond: { k: 'chosenNonland' }, sub: [{ op: 'addC', who: 't0', kind: 'charge', n: 2 }] }] }) },
  };
  })(),
  // from soc-scripts (4 cards)
  ...(() => {
  const { S, T, trig, YOUR_CREATURES, classN, CONTRACT, SOC_SCRIPTS } = D_soc_scripts;
  return {
  'Excava, the Risen Past': {
    "whenever ~ attacks, return up to one target artifact, creature, or non-aura enchantment card with mana value 3 or less from your graveyard to the battlefield with a finality counter on it. it's a 1/1 spirit creature with flying in addition to its other types": d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('attacks', [D_soc_scripts.S('excavaReturn')], { subj: 'self', label: 'return a card with a finality counter', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { mvLE: 3, anyType: ['Artifact', 'Creature', 'Enchantment'] } }] })),
  },
  'Primo, the Unbounded': {
    'whenever one or more creatures you control with base power 0 deal combat damage to a player, create a 0/0 green and blue fractal creature token. put a number of +1/+1 counters on it equal to the damage dealt': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('combatBatch', [D_soc_scripts.S('primoFractal')], { pl: 'you', label: 'create a Fractal' })),
  },
  'Yavimaya Bloomsage // Channel': {
    'at the beginning of your end step, put a +1/+1 counter on target creature you control. then if that creature has power 7 or greater, ~ becomes prepared': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('endStep', [{ op: 'addC', who: 't0', kind: '+1/+1', n: 1 }, D_soc_scripts.S('prepIfPow', { n: 7 })], { pl: 'you', label: 'prepare if 7 power', tslots: [{ who: 'perm', f: D_soc_scripts.YOUR_CREATURES, harm: false }] })),
  },
  'Intermediate Chirography': {
    'whenever you lose life for the first time each turn, put a +1/+1 counter on target creature you control': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('loseLife', [D_soc_scripts.S('chirographyP1')], { pl: 'you', ifc: { k: 'firstLoseLife' }, label: 'put a +1/+1 counter', tslots: [{ who: 'perm', f: D_soc_scripts.YOUR_CREATURES, harm: false }] })),
    'at the beginning of each end step, if a modified creature died under your control this turn, create a 2/1 white and black inkling creature token with flying': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('endStep', [D_soc_scripts.S('chirographyInk')], { pl: 'any', ifc: { k: 'modDiedYou' }, label: 'create an Inkling' })),
  },
  };
  })(),
  // from soc-leftovers (21 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Nils, Discipline Enforcer': {
    'at the beginning of your end step, for each player, put a +1/+1 counter on up to one target creature that player controls': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('endStep', [D_soc_leftovers.S('nilsCounters')], { pl: 'you', label: 'put +1/+1 counters' })),
    "each creature with one or more counters on it can't attack you or planeswalkers you control unless its controller pays {x}, where x is the number of counters on that creature": d =>
      D_soc_leftovers.st(d, { k: 'taxAtkCtr', who: 'self' }),
  },
  'Breena, the Demagogue': {
    'whenever a player attacks one of your opponents, if that opponent has more life than another of your opponents, that attacking player draws a card and you put two +1/+1 counters on a creature you control': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attackPlayer', [D_soc_leftovers.S('breena')], { pl: 'any', ifc: { k: 'evVsOpp' }, label: 'draw and counters' })),
  },
  'Shadrix Silverquill': {
    'at the beginning of combat on your turn, you may choose two. each mode must target a different player.\n• target player creates a 2/1 white and black inkling creature token with flying.\n• target player draws a card and loses 1 life.\n• target player puts a +1/+1 counter on each creature they control': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('beginCombat', [D_soc_leftovers.S('shadrix')], { pl: 'you', label: 'choose two' })),
  },
  'Hall of Oracles': {
    "{t}: put a +1/+1 counter on target creature. activate only as a sorcery and only if you've cast an instant or sorcery spell this turn": d =>
      D_soc_leftovers.abil(d, { label: '+1/+1 counter', tap: true, sorcery: true, cond: { k: 'castNoncThisTurn' }, tslots: [{ who: 'perm', f: { types: ['Creature'] } }], effects: [{ op: 'addC', who: 't0', kind: '+1/+1', n: 1 }] }),
  },
  'Merchant of Venom': {
    'whenever a player sacrifices a permanent, put a +1/+1 counter on ~': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('sacrificed', [{ op: 'addC', who: 'self', kind: '+1/+1', n: 1 }], { pl: 'any', label: '+1/+1 counter' })),
  },
  'Final Act': {
    'choose one or more —\n• destroy all creatures.\n• destroy all planeswalkers.\n• destroy all battles.\n• exile all graveyards.\n• each opponent loses all counters': d => {
      d.spell = { effects: [], modes: { min: 1, max: 5, list: [
        { label: 'Destroy all creatures', effects: [{ op: 'destroy', who: { all: { types: ['Creature'] } } }] },
        { label: 'Destroy all planeswalkers', effects: [{ op: 'destroy', who: { all: { types: ['Planeswalker'] } } }] },
        { label: 'Destroy all battles', effects: [{ op: 'destroy', who: { all: { anyType: ['Battle'] } } }] },
        { label: 'Exile all graveyards', effects: [{ op: 'exileGrave', pl: 'all' }] },
        { label: 'Each opponent loses all counters', effects: [D_soc_leftovers.S('finalActCounters')] },
      ] } };
    },
  },
  'Mazirek, Kraul Death Priest': {
    'whenever a player sacrifices another permanent, put a +1/+1 counter on each creature you control': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('sacrificed', [{ op: 'addC', who: { all: D_soc_leftovers.YOUR_CREATURES }, kind: '+1/+1', n: 1 }], { pl: 'any', subj: 'other', label: '+1/+1 counters' })),
  },
  'Spirit of Resilience': {
    'whenever one or more cards leave your graveyard, put a +1/+1 counter on ~, then you may have ~ become a copy of an artifact or creature card from among those cards until end of turn': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('leaveGy', [D_soc_leftovers.S('spiritResilience')], { pl: 'you', batch: true, label: '+1/+1, maybe copy' })),
  },
  'Ao, the Dawn Sky': {
    'when ao dies, choose one —\n• look at the top seven cards of your library. put any number of nonland permanent cards with total mana value 4 or less from among them onto the battlefield. put the rest on the bottom of your library in a random order.\n• put two +1/+1 counters on each permanent you control that\'s a creature or vehicle': d => {
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [], { subj: 'self', label: 'choose one', modes: { min: 1, max: 1, list: [
        { label: 'Look at the top seven', effects: [D_soc_leftovers.S('aoLook')] },
        { label: '+1/+1 counters on creatures and Vehicles', effects: [D_soc_leftovers.S('aoCounters')] },
      ] } }));
    },
  },
  'Laelia, the Blade Reforged': {
    'whenever one or more cards are put into exile from your library and/or your graveyard, put a +1/+1 counter on ~': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('leaveGy', [{ op: 'addC', who: 'self', kind: '+1/+1', n: 1 }], { pl: 'you', batch: true, label: '+1/+1' })),
  },
  'Nexus Mentality': {
    'choose one. if you control a commander as you cast ~, you may choose both instead.\n• move all counters from target nonland permanent you control onto another target nonland permanent you control.\n• remove all counters from target nonland permanent you control. draw a card for each counter removed this way': d => {
      d.spell = { effects: [], modes: { min: 1, max: 1, bothIf: { k: 'ctlCommander' }, list: [
        { label: 'Move all counters', tslots: [{ who: 'perm', f: { notTypes: ['Land'], ctrl: 'you' } }, { who: 'perm', f: { notTypes: ['Land'], ctrl: 'you' }, distinct: true }], effects: [D_soc_leftovers.S('nexusMove')] },
        { label: 'Remove all counters, draw that many', tslots: [{ who: 'perm', f: { notTypes: ['Land'], ctrl: 'you' } }], effects: [D_soc_leftovers.S('nexusDraw')] },
      ] } };
    },
  },
  'Ingenious Prodigy': {
    'at the beginning of your upkeep, if ~ has one or more +1/+1 counters on it, you may remove a +1/+1 counter from it. if you do, draw a card': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [D_soc_leftovers.S('ingenious')], { pl: 'you', ifc: { k: 'ctrGE', kind: '+1/+1', n: 1 }, label: 'maybe remove a counter, draw' })),
  },
  "Zimone's Hypothesis": {
    'you may put a +1/+1 counter on a creature. then choose odd or even. return each creature with power of the chosen quality to its owner\'s hand': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('zimoneHyp')]),
  },
  'Forgotten Ancient': {
    'at the beginning of your upkeep, you may move any number of +1/+1 counters from ~ onto other creatures': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [D_soc_leftovers.S('forgottenAnc')], { pl: 'you', label: 'move counters' })),
  },
  'Primordial Hydra': {
    'at the beginning of your upkeep, double the number of +1/+1 counters on ~': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [D_soc_leftovers.S('doubleP1', { who: 'self' })], { pl: 'you', label: 'double +1/+1 counters' })),
    '~ has trample as long as it has ten or more +1/+1 counters on it': d =>
      D_soc_leftovers.st(d, { k: 'kw', who: 'self', kws: ['trample'], cond: { k: 'ctrGE', kind: '+1/+1', n: 10 } }),
  },
  'Silkguard': {
    'auras, equipment, and modified creatures you control gain hexproof until end of turn': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('silkguard')]),
  },
  "Grove's Bounty": {
    'distribute x +1/+1 counters among any number of target creatures you control': d => D_soc_leftovers.spell(d, [D_soc_leftovers.S('groveBounty')]),
  },
  "Elusive Otter // Grove's Bounty": {
    'adventure: distribute x +1/+1 counters among any number of target creatures you control': d => {
      if (d.back) d.back.spell = { effects: [D_soc_leftovers.S('groveBounty')], tslots: [{ who: 'perm', f: D_soc_leftovers.YOUR_CREATURES, opt: true }] };
      else D_soc_leftovers.spell(d, [D_soc_leftovers.S('groveBounty')]);
    },
  },
  'Oversimplify': {
    'exile all creatures. each player creates a 0/0 green and blue fractal creature token and puts a number of +1/+1 counters on it equal to the total power of creatures they controlled that were exiled this way': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('oversimplify')]),
  },
  'Zimone, All-Questioning': {
    'at the beginning of your end step, if a land entered the battlefield under your control this turn and you control a prime number of lands, create primo, the indivisible, a legendary 0/0 green and blue fractal creature token, then put that many +1/+1 counters on it': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('endStep', [D_soc_leftovers.S('zimonePrimo')], { pl: 'you', label: 'maybe create Primo' })),
  },
  'Oran-Rief, the Vastwood': {
    '{t}: put a +1/+1 counter on each green creature that entered this turn': d =>
      D_soc_leftovers.abil(d, { label: '+1/+1 on green creatures that entered this turn', tap: true, effects: [D_soc_leftovers.S('oranRief')] }),
  },
  };
  })(),
  // from fic-scripts (5 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, C, HERO, MOOGLE, REBEL, SOLDIER, TREASURE, ZOMBIE, EQ, parseModes, FIC_SCRIPTS } = D_fic_scripts;
  return {
  "Tidus, Yuna's Guardian": {
    'at the beginning of combat on your turn, you may move a counter from target creature you control onto a second target creature you control': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('beginCombat', [D_fic_scripts.S('tidusMove')], { pl: 'you', label: 'you may move a counter', tslots: [{ who: 'perm', opt: true, f: D_fic_scripts.C }, { who: 'perm', opt: true, f: D_fic_scripts.C, distinct: true }] })),
    'cheer — whenever one or more creatures you control with counters on them deal combat damage to a player, you may draw a card and proliferate. do this only once each turn': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('combatDamagePlayer', [D_fic_scripts.S('tidusCheer')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', anyCtr: true }, batch: true, once: true, label: 'Cheer — you may draw and proliferate' })),
  },
  'Yuna, Grand Summoner': {
    'grand summon — {t}: add one mana of any color. when you next cast a creature spell this turn, that creature enters with two additional +1/+1 counters on it': d => {
      D_fic_scripts.abil(d, { label: 'Grand Summon', tap: true, manaAb: true, effects: [{ op: 'addMana', mana: ['ANY'] }, D_fic_scripts.S('yunaSummon')] });
    },
    'whenever another permanent you control is put into a graveyard from the battlefield, if it had one or more counters on it, you may put that number of +1/+1 counters on target creature': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('ltb', [D_fic_scripts.S('yunaLegacy')], { subj: 'other', f: { ctrl: 'you' }, label: 'you may move its counters as +1/+1s', tslots: [{ who: 'perm', opt: true, f: D_fic_scripts.C }] })),
  },
  "G'raha Tia, Scion Reborn": {
    "throw wide the gates — whenever you cast a noncreature spell, you may pay x life, where x is that spell's mana value. if you do, create a 1/1 colorless hero creature token and put x +1/+1 counters on it. do this only once each turn": d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('cast', [D_fic_scripts.S('grahaGates')], { pl: 'you', filter: 'noncreature', once: true, label: "Throw Wide the Gates" } as Partial<D_fic_scripts.TriggerDef>)),
  },
  "Astrologian's Planisphere": {
    'equipped creature is a wizard in addition to its other types and has "whenever you cast a noncreature spell and whenever you draw your third card each turn, put a +1/+1 counter on ~."': d => D_fic_scripts.st(d,
      { k: 'addSub', who: 'attached', kws: ['Wizard'] },
      { k: 'grantAbil', who: 'attached', grant: { triggers: [
        D_fic_scripts.T('cast', [{ op: 'addC', kind: '+1/+1', n: 1, who: 'self' }], { pl: 'you', filter: 'noncreature', label: '+1/+1 counter' } as Partial<D_fic_scripts.TriggerDef>),
        D_fic_scripts.T('draw', [{ op: 'addC', kind: '+1/+1', n: 1, who: 'self' }], { pl: 'you', nth: { k: 'draw', n: 3 }, label: 'third card: +1/+1' }),
      ] } },
    ),
  },
  "Reaper's Scythe": {
    'at the beginning of your end step, put a soul counter on ~ for each player who lost life this turn': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('endStep', [D_fic_scripts.S('reaperSoul')], { pl: 'you', label: 'soul counters' })),
    'equipped creature gets +1/+1 for each soul counter on ~ and is an assassin in addition to its other types': d => D_fic_scripts.st(d,
      { k: 'pt', who: 'attached', p: { ctr: 'soul', who: 'self' }, t: { ctr: 'soul', who: 'self' } },
      { k: 'addSub', who: 'attached', kws: ['Assassin'] },
    ),
  },
  };
  })(),
  // from fic-leftovers (25 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Bane of Progress": {
    "when ~ enters, destroy all artifacts and enchantments. put a +1/+1 counter on ~ for each permanent destroyed this way": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('baneProgress')], { subj: 'self', label: 'destroy artifacts and enchantments' })),
  },
  "Blitzball Stadium": {
    "when ~ enters, support x": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('supportX')], { subj: 'self', label: 'support X' })),
    "go for the goal! — {3}, {t}: until end of turn, target creature gains \"whenever ~ deals combat damage to a player, draw a card for each kind of counter on it\" and it can't be blocked this turn": d => D_fic_leftovers.abil(d, { label: 'Go for the Goal!', mana: { generic: 3 }, tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'] } }], effects: [D_fic_leftovers.S('blitzGoal')] }),
  },
  "Conformer Shuriken": {
    "equipped creature has \"whenever ~ attacks, tap target creature defending player controls. if that creature has greater power than ~, put a number of +1/+1 counters on ~ equal to the difference.\"": d => D_fic_leftovers.st(d, { k: 'grantAbil', who: 'attached', grant: { triggers: [D_fic_leftovers.T('attacks', [D_fic_leftovers.S('conformerAtk')], { subj: 'self', label: 'tap a creature, maybe +1/+1s', tslots: [{ who: 'perm', f: { types: ['Creature'], defP: true }, harm: true }] })] } }),
  },
  "Duskshell Crawler": {
    "each creature you control with a +1/+1 counter on it has trample": d => D_fic_leftovers.st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you', ctr: '+1/+1' }, kws: ['trample'] }),
  },
  "Forge of Heroes": {
    "{t}: choose target commander that entered this turn. put a +1/+1 counter on it if it's a creature and a loyalty counter on it if it's a planeswalker": d => D_fic_leftovers.abil(d, { label: 'Forge', tap: true, manaAb: true, tslots: [{ who: 'perm', f: { cmdr: 'own' } }], effects: [D_fic_leftovers.S('forgeHeroes')] }),
  },
  "Gatta and Luzzu": {
    "when ~ enters, choose target creature you control. if damage would be dealt to that creature this turn, prevent that damage and put that many +1/+1 counters on it": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('gattaPrevent')], { subj: 'self', label: 'prevent damage and put +1/+1s', tslots: [{ who: 'perm', f: D_fic_leftovers.C }] })),
  },
  "Generous Patron": {
    "when ~ enters, support 2": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('supportN', { n: 2 })], { subj: 'self', label: 'support 2' })),
    "whenever you put one or more counters on a creature you don't control, draw a card": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('counterPut', [D_fic_leftovers.S('patronDraw')], { pl: 'you', label: 'draw a card' })),
  },
  "Grateful Apparition": {
    "whenever ~ deals combat damage to a player or planeswalker, proliferate": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('combatDamagePlayer', [{ op: 'proliferate' }], { subj: 'self', label: 'proliferate' })),
  },
  "Luminous Broodmoth": {
    "whenever a creature you control without flying dies, return it to the battlefield under its owner's control with a flying counter on it": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('dies', [D_fic_leftovers.S('broodmoth')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', noKw: 'flying' }, label: 'return with a flying counter' })),
  },
  "Maester Seymour": {
    "at the beginning of combat on your turn, put a number of +1/+1 counters equal to ~'s power on another target creature you control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('beginCombat', [D_fic_leftovers.S('seymourBoost')], { pl: 'you', label: 'put +1/+1 counters', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true } }] })),
    "{3}{g}{g}: monstrosity x, where x is the number of counters among creatures you control": d => D_fic_leftovers.abil(d, { label: 'Monstrosity X', mana: { generic: 3, G: 2 }, effects: [D_fic_leftovers.S('seymourMonstrosity')] }),
  },
  "Mog, Moogle Warrior": {
    "dance — at the beginning of your end step, each player may discard a card. each player who discarded a card this way draws a card. if a creature card was discarded this way, you create a 1/2 white moogle creature token with lifelink. then if a noncreature card was discarded this way, put a +1/+1 counter on each moogle you control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('mogDance')], { pl: 'you', label: 'Dance' })),
  },
  "Nesting Grounds": {
    "{1}, {t}: move a counter from target permanent you control onto a second target permanent. activate only as a sorcery": d => D_fic_leftovers.abil(d, { label: 'Move a counter', mana: { generic: 1 }, tap: true, sorcery: true, tslots: [{ who: 'perm', f: { ctrl: 'you' } }, { who: 'perm', f: {}, distinct: true }], effects: [D_fic_leftovers.S('moveCtr')] }),
  },
  "O'aka, Traveling Merchant": {
    "{t}, remove a counter from a nonland permanent you control: draw a card": d => D_fic_leftovers.abil(d, { label: "Draw", tap: true, effects: [D_fic_leftovers.S('oakaDraw')] }),
  },
  "Resourceful Defense": {
    "whenever a permanent you control leaves the battlefield, if it had counters on it, put those counters on target permanent you control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('ltb', [D_fic_leftovers.S('resDefMove')], { subj: 'any', f: { ctrl: 'you' }, label: 'put those counters on a permanent', tslots: [{ who: 'perm', f: { ctrl: 'you' } }] })),
    "{4}{w}: move any number of counters from target permanent you control onto a second target permanent you control": d => D_fic_leftovers.abil(d, { label: 'Move counters', mana: { generic: 4, W: 1 }, tslots: [{ who: 'perm', f: { ctrl: 'you' } }, { who: 'perm', f: { ctrl: 'you' }, distinct: true }], effects: [D_fic_leftovers.S('moveAnyCtrs')] }),
  },
  "Rikku, Resourceful Guardian": {
    "whenever you put one or more counters on a creature, until end of turn, that creature can't be blocked by creatures your opponents control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('counterPut', [D_fic_leftovers.S('rikkuUnblock')], { pl: 'you', label: "can't be blocked" })),
    "steal — {1}, {t}: move a counter from target creature an opponent controls onto target creature you control. activate only as a sorcery": d => D_fic_leftovers.abil(d, { label: 'Steal', mana: { generic: 1 }, tap: true, sorcery: true, tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }, { who: 'perm', f: D_fic_leftovers.C }], effects: [D_fic_leftovers.S('moveCtr')] }),
  },
  "Shelinda, Yevon Acolyte": {
    "whenever another creature you control enters, put a +1/+1 counter on that creature if its power is less than ~'s power. otherwise, put a +1/+1 counter on ~": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('shelinda')], { subj: 'other', f: D_fic_leftovers.C, label: 'put a +1/+1 counter' })),
  },
  "Siegfried, Famed Swordsman": {
    "when ~ enters, mill three cards. then put x +1/+1 counters on ~, where x is twice the number of creature cards in your graveyard": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [{ op: 'mill', n: 3, pl: 'you' }, D_fic_leftovers.S('siegfriedCtrs')], { subj: 'self', label: 'mill and get +1/+1 counters' })),
  },
  "Sin, Unending Cataclysm": {
    "as sin enters, remove all counters from any number of artifacts, creatures, and enchantments. sin enters with x +1/+1 counters on it, where x is twice the number of counters removed this way": d => { (d as any).ficSinEtb = true; },
    "when sin dies, put its counters on target creature you control, then shuffle ~ into its owner's library": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('dies', [D_fic_leftovers.S('sinDies')], { subj: 'self', label: 'put its counters on a creature, then shuffle it', tslots: [{ who: 'perm', f: D_fic_leftovers.C }] })),
  },
  "SOLDIER Military Program": {
    "at the beginning of combat on your turn, choose one. if you control a commander, you may choose both instead.\n• create a 1/1 white soldier creature token.\n• put a +1/+1 counter on each of up to two soldiers you control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('beginCombat', [], { pl: 'you', label: 'SOLDIER Military Program', modes: { min: 1, max: 1, bothIf: { k: 'ctlCommander' }, list: [ { label: 'create a Soldier', effects: [{ op: 'token', n: 1, tok: D_fic_leftovers.SOLDIER }] }, { label: 'put a +1/+1 counter on up to two Soldiers', effects: [D_fic_leftovers.S('soldierP1')] } ] } })),
  },
  "Sphere Grid": {
    "unlock ability — creatures you control with +1/+1 counters on them have reach and trample": d => D_fic_leftovers.st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you', ctr: '+1/+1' }, kws: ['reach', 'trample'] }),
  },
  "Summon: Magus Sisters": {
    "i, ii, iii — choose one at random —\n• combine powers! — put three +1/+1 counters on target creature.\n• defense! — put a shield counter on target creature. you gain 3 life.\n• fight! — ~ fights up to one target creature an opponent controls": d => { for (const n of [1, 2, 3]) D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('magusSisters')], { subj: 'self', ifc: { k: 'evAmt', n }, label: `chapter ${n}`, tslots: [{ who: 'perm', opt: true, f: { types: ['Creature'] } }, { who: 'perm', opt: true, f: { types: ['Creature'], ctrl: 'opp' }, harm: true }] })); },
  },
  "Summoner's Sending": {
    "at the beginning of your end step, you may exile target creature card from a graveyard. if you do, create a 1/1 white spirit creature token with flying. put a +1/+1 counter on it if the exiled card's mana value is 4 or greater": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('summonerSend')], { pl: 'you', label: 'exile a creature card and create a Spirit', tslots: [{ who: 'card', zoneOwner: 'any', opt: true, f: { types: ['Creature'] } }] })),
  },
  "Together Forever": {
    "when ~ enters, support 2": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('supportN', { n: 2 })], { subj: 'self', label: 'support 2' })),
    "{1}: choose target creature with a counter on it. when that creature dies this turn, return that card to its owner's hand": d => D_fic_leftovers.abil(d, { label: 'Together Forever', mana: { generic: 1 }, tslots: [{ who: 'perm', f: { types: ['Creature'], anyCtr: true } }], effects: [D_fic_leftovers.S('togetherWatch')] }),
  },
  "Tromell, Seymour's Butler": {
    "{1}, {t}: proliferate x times, where x is the number of nontoken creatures you control that entered this turn": d => D_fic_leftovers.abil(d, { label: 'Proliferate X', mana: { generic: 1 }, tap: true, effects: [D_fic_leftovers.S('tromellProlif')] }),
  },
  "Zack Fair": {
    "{1}, sacrifice ~: target creature you control gains indestructible until end of turn. put ~'s counters on that creature and attach an equipment that was attached to ~ to that creature": d => D_fic_leftovers.abil(d, { label: 'Sacrifice Zack', mana: { generic: 1 }, sac: true, tslots: [{ who: 'perm', f: D_fic_leftovers.C }], effects: [{ op: 'grant', who: 't0', kw: ['indestructible'] }, D_fic_leftovers.S('zackPass')] }),
  },
  };
  })(),
  // from ecc-scripts (8 cards)
  ...(() => {
  const { S, T, trig, spell, abil, ELF, SNAKE, ELEMENTAL_RG, ELEMENTAL_W, SAPROLING, RHINO, TREASURE, GY_CREATURE, GY_CREATURE_ANY, GY_CREATURE_OPP, CREATURE, ECC_SCRIPTS } = D_ecc_scripts;
  return {
  "Eventide's Shadow": {
    'remove any number of counters from among permanents on the battlefield. you draw cards and lose life equal to the number of counters removed this way': d =>
      D_ecc_scripts.spell(d, [D_ecc_scripts.S('eventideShadow')]),
  },
  'Aberrant Return': {
    'put one, two, or three target creature cards from graveyards onto the battlefield under your control. each of them enters with an additional -1/-1 counter on it': d =>
      D_ecc_scripts.spell(d, [D_ecc_scripts.S('aberrantReturn')], Array.from({ length: 3 }, (_, i) => ({ who: 'card' as const, f: { types: ['Creature'] }, zoneOwner: 'any' as const, opt: i > 0, grp: 1 }))),
  },
  'Oft-Nabbed Goat': {
    '{1}: draw a card. gain control of ~ and put a -1/-1 counter on it. only your opponents may activate this ability and only as a sorcery': d =>
      D_ecc_scripts.abil(d, { label: "Draw, gain control, and put a -1/-1 counter", mana: { generic: 1 }, sorcery: true, oppOnly: true, effects: [D_ecc_scripts.S('oftNabbed')] }),
    'when ~ dies, if it had one or more -1/-1 counters on it, its owner draws that many cards and each other player loses that much life': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [D_ecc_scripts.S('oftNabbedDies')], { subj: 'self', label: 'its owner draws, others lose life' })),
  },
  'Dusk Urchins': {
    'when ~ dies, draw a card for each -1/-1 counter on it': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [D_ecc_scripts.S('duskUrchins')], { subj: 'self', label: 'draw for each -1/-1 counter' })),
  },
  'Archfiend of Ifnir': {
    'whenever you cycle or discard another card, put a -1/-1 counter on each creature your opponents control': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('discard', [{ op: 'addC', kind: '-1/-1', n: 1, who: { all: { types: ['Creature'], ctrl: 'opp' } } }], { pl: 'you', subj: 'other', f: { other: true }, label: 'put a -1/-1 counter on each opposing creature' })),
  },
  'Glissa Sunslayer': {
    'whenever ~ deals combat damage to a player, choose one —\n• you draw a card and lose 1 life.\n• destroy target enchantment.\n• remove up to three counters from target permanent': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('combatDamagePlayer', [], { subj: 'self', label: 'choose one', modes: { min: 1, max: 1, list: [
        { label: 'Draw a card and lose 1 life', effects: [{ op: 'draw', n: 1 }, { op: 'lose', n: 1, pl: 'you' }] },
        { label: 'Destroy target enchantment', tslots: [{ who: 'perm', f: { types: ['Enchantment'] }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
        { label: 'Remove up to three counters from target permanent', tslots: [{ who: 'perm' }], effects: [D_ecc_scripts.S('glissaRemC')] },
      ] } })),
  },
  'Blowfly Infestation': {
    'whenever a creature dies, if it had a -1/-1 counter on it, put a -1/-1 counter on target creature': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [{ op: 'addC', kind: '-1/-1', n: 1, who: 't0' }], { subj: 'any', f: { types: ['Creature'], ctr: '-1/-1' }, label: 'put a -1/-1 counter on target creature', tslots: [D_ecc_scripts.CREATURE] })),
  },
  'Incremental Blight': {
    'put a -1/-1 counter on target creature, two -1/-1 counters on another target creature, and three -1/-1 counters on a third target creature': d =>
      D_ecc_scripts.spell(d, [
        { op: 'addC', kind: '-1/-1', n: 1, who: 't0' },
        { op: 'addC', kind: '-1/-1', n: 2, who: 't1' },
        { op: 'addC', kind: '-1/-1', n: 3, who: 't2' },
      ], [
        { who: 'perm', f: { types: ['Creature'] }, harm: true, grp: 1 },
        { who: 'perm', f: { types: ['Creature'] }, harm: true, grp: 1 },
        { who: 'perm', f: { types: ['Creature'] }, harm: true, grp: 1 },
      ]),
  },
  };
  })(),
  // from eoc-scripts (13 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Kilo, Apogee Mind': {
    'whenever ~ becomes tapped, proliferate': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('becomesTapped', [{ op: 'proliferate' }], { subj: 'self', label: 'proliferate' })),
  },
  'Inspirit, Flagship Vessel': {
    '1+ | at the beginning of combat on your turn, put your choice of a +1/+1 counter or two charge counters on up to one other target artifact': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('beginCombat', [D_eoc_scripts.S('inspiritCtr')], { pl: 'you', ifc: { k: 'ctrGE', kind: 'charge', n: 1 }, label: 'choose +1/+1 or two charge counters', tslots: [D_eoc_scripts.OTHER_ARTIFACT] })),
  },
  'Szarel, Genesis Shepherd': {
    "whenever you sacrifice another nontoken permanent during your turn, put a number of +1/+1 counters equal to ~'s power on up to one other target creature": d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('sacrificed', [{ op: 'addC', kind: '+1/+1', n: { pow: 'self' }, who: 't0' }], { pl: 'you', subj: 'any', f: { nontoken: true, other: true }, ifc: { k: 'yourTurn' }, label: "put +1/+1 counters equal to Szarel's power", tslots: [D_eoc_scripts.OTHER_CREATURE] })),
  },
  'Patrolling Peacemaker': {
    'whenever an opponent commits a crime, proliferate': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('crime', [{ op: 'proliferate' }], { pl: 'opp', label: 'proliferate' })),
  },
  'Tekuthal, Inquiry Dominus': {
    'if you would proliferate, proliferate twice instead': d => D_eoc_scripts.st(d, { k: 'prolifTwice', who: 'self' }),
    '{1}{u/p}{u/p}, remove three counters from among other artifacts, creatures, and planeswalkers you control: put an indestructible counter on ~': d =>
      D_eoc_scripts.abil(d, { label: 'Put an indestructible counter on it', mana: { generic: 1, phy: ['U', 'U'] }, effects: [D_eoc_scripts.S('tekuthalInd')] }),
  },
  'Ripples of Potential': {
    'proliferate, then choose any number of permanents you control that had a counter put on them this way. those permanents phase out': d =>
      D_eoc_scripts.spell(d, [{ op: 'proliferate' }, D_eoc_scripts.S('ripplesPhase')]),
  },
  'Insight Engine': {
    '{2}, {t}: put a charge counter on ~, then draw a card for each charge counter on it': d =>
      D_eoc_scripts.abil(d, { label: 'Charge, then draw that many', mana: { generic: 2 }, tap: true, effects: [{ op: 'addC', kind: 'charge', n: 1, who: 'self' }, { op: 'draw', n: { ctr: 'charge', who: 'self' }, pl: 'you' }] }),
  },
  'Long-Range Sensor': {
    'whenever you attack a player, put a charge counter on ~': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('attackPlayer', [{ op: 'addC', kind: 'charge', n: 1, who: 'self' }], { pl: 'you', label: 'put a charge counter on it' })),
  },
  'Moxite Refinery': {
    '{2}, {t}, remove x counters from an artifact or creature you control: choose one. activate only as a sorcery.\n• put x charge counters on target artifact.\n• put x +1/+1 counters on target creature': d =>
      D_eoc_scripts.abil(d, { label: 'Move X counters', mana: { generic: 2 }, tap: true, sorcery: true, xFromMana: true, effects: [D_eoc_scripts.S('moxite')], modes: { min: 1, max: 1, list: [
        { label: 'Put X charge counters on target artifact', tslots: [D_eoc_scripts.ARTIFACT], effects: [{ op: 'addC', kind: 'charge', n: 'X', who: 't0' }] },
        { label: 'Put X +1/+1 counters on target creature', tslots: [D_eoc_scripts.CREATURE], effects: [{ op: 'addC', kind: '+1/+1', n: 'X', who: 't0' }] },
      ] } }),
  },
  'Darksteel Reactor': {
    'when ~ has twenty or more charge counters on it, you win the game': d => { d.winAtCharge = 20; },
  },
  'Baloth Prime': {
    '~ enters tapped with six stun counters on it': d => { d.etbTapped = true; d.etbCounters = { kind: 'stun', n: 6 }; },
  },
  'Deepglow Skate': {
    'when ~ enters, double the number of each kind of counter on any number of target permanents': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [D_eoc_scripts.S('deepglow')], { subj: 'self', label: 'double counters on any number of permanents' })),
  },
  'Gavel of the Righteous': {
    'equipped creature gets +1/+1 for each counter on ~': d => {},
    'as long as ~ has four or more counters on it, equipped creature has double strike': d => {},
    'equip—pay {3} or remove a counter from ~': d =>
      D_eoc_scripts.abil(d, { label: 'Equip', sorcery: true, equip: true, tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' }, harm: false }], effects: [D_eoc_scripts.S('gavelEquip'), { op: 'attach', who: 'self', other: 't0' }] }),
  },
  };
  })(),
  // from fdc-scripts (7 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, ZOMBIE, ANGEL, SPIDER, BEAST, DRAGON, TREASURE, ANY, CREATURE, YOUR_CREATURE, OPP_CREATURE, NONLAND, ATTACKER, GY_CREATURE, YOUR_ART, eachOpp, FDC_SCRIPTS } = D_fdc_scripts;
  return {
  'Dragonstorm Globe': {
    'each dragon you control enters with an additional +1/+1 counter on it': d =>
      D_fdc_scripts.st(d, { k: 'etbTypalCtr', who: 'self', f: { types: ['Dragon'] }, n: 1 }),
  },
  'Mazemind Tome': {
    'when there are four or more page counters on ~, exile it. if you do, you gain 4 life': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('counterPut', [D_fdc_scripts.S('mazeTome')], { subj: 'self', ifc: { k: 'ctrGE', kind: 'page', n: 4 }, label: 'exile and gain 4 life' })),
  },
  "Norn's Choirmaster": {
    'whenever a commander you control enters or attacks, proliferate': d => {
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [{ op: 'proliferate' }], { subj: 'any', f: { cmdr: 'own', ctrl: 'you' }, label: 'proliferate' }));
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [{ op: 'proliferate' }], { subj: 'any', f: { cmdr: 'own', ctrl: 'you' }, label: 'proliferate' }));
    },
  },
  'Pugnacious Hammerskull': {
    "whenever ~ attacks while you don't control another dinosaur, put a stun counter on it": d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [D_fdc_scripts.S('hammerStun')], { subj: 'self', label: 'stun if you have no other Dinosaur' })),
  },
  'Razorlash Transmogrant': {
    '{4}{b}{b}: return ~ from your graveyard to the battlefield with a +1/+1 counter on it. this ability costs {4} less to activate if an opponent controls four or more nonbasic lands': d =>
      D_fdc_scripts.abil(d, { label: 'Return with a +1/+1 counter', mana: { generic: 4, B: 2 }, zone: 'graveyard', effects: [D_fdc_scripts.S('razorlash')] }),
  },
  'Sarkhan, Dragon Ascendant': {
    'when ~ enters, you may behold a dragon. if you do, create a treasure token': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('sarkhanBehold')], { subj: 'self', label: 'behold a Dragon, create a Treasure' })),
    'whenever a dragon you control enters, put a +1/+1 counter on ~. until end of turn, ~ becomes a dragon in addition to his other types and gains flying': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('sarkhanDragon')], { subj: 'any', f: { types: ['Dragon'], ctrl: 'you' }, label: 'become a Dragon' })),
  },
  'Whiptongue Hydra': {
    'when ~ enters, destroy all creatures with flying. put a +1/+1 counter on ~ for each creature destroyed this way': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('whiptongue')], { subj: 'self', label: 'destroy all with flying' })),
  },
  };
  })(),
  // from b3-scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'Unbreakable Formation': {
    'addendum — if you cast ~ during your main phase, put a +1/+1 counter on each of those creatures and they gain vigilance until end of turn': d =>
      D_b3_scripts.spell(d, [{ op: 'if', cond: { k: 'yourMain' }, sub: [{ op: 'addC', who: { all: D_b3_scripts.YOUR_CREATURES }, kind: '+1/+1', n: 1 }, { op: 'grant', who: { all: D_b3_scripts.YOUR_CREATURES }, kw: ['vigilance'] }] }]),
  },
  'Banner of Kinship': {
    'as ~ enters, choose a creature type. ~ enters with a fellowship counter on it for each creature you control of the chosen type': d => { d.chooseType = true; D_b3_scripts.st(d, { k: 'bannerKinship', who: 'self' }); },
  },
  'Tribute to the World Tree': {
    'whenever a creature you control enters, draw a card if its power is 3 or greater. otherwise, put two +1/+1 counters on it': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('tribute')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'draw or put two +1/+1 counters' })),
  },
  'The Earth Crystal': {
    '{4}{g}{g}, {t}: distribute two +1/+1 counters among one or two target creatures you control': d =>
      D_b3_scripts.abil(d, { label: 'Distribute two +1/+1 counters', mana: D_b3_scripts.cost(4, { G: 2 }), tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, { who: 'perm', f: { types: ['Creature'], ctrl: 'you' }, opt: true, grp: 91 }], effects: [D_b3_scripts.S('earthCrystal')] }),
  },
  'Mossborn Hydra': {
    'landfall — whenever a land you control enters, double the number of +1/+1 counters on ~': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('doubleSelf')], { ...D_b3_scripts.LANDFALL, label: 'double +1/+1 counters' })),
  },
  'Bloodchief Ascension': {
    'at the beginning of each end step, if an opponent lost 2 or more life this turn, you may put a quest counter on ~': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('endStep', [{ op: 'may', text: 'put a quest counter on Bloodchief Ascension', sub: [{ op: 'addC', who: 'self', kind: 'quest', n: 1 }] }], { pl: 'any', ifc: { k: 'oppLostLife', n: 2 }, label: 'you may put a quest counter' })),
    "whenever a card is put into an opponent's graveyard from anywhere, if ~ has three or more quest counters on it, you may have that player lose 2 life. if you do, you gain 2 life": d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('enterGy', [D_b3_scripts.S('bloodchief')], { pl: 'opp', ifc: { k: 'ctrGE', kind: 'quest', n: 3 } as never, label: 'that player loses 2 life, you gain 2' })),
  },
  'Etali, Primal Sickness': {
    'whenever ~ deals combat damage to a player, they get that many poison counters': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('combatDamagePlayer', [D_b3_scripts.S('etaliPoison')], { subj: 'self', label: 'that player gets poison counters' })),
  },
  'Bristly Bill, Spine Sower': {
    '{3}{g}{g}: double the number of +1/+1 counters on each creature you control': d => D_b3_scripts.abil(d, { label: 'Double +1/+1 counters on each creature you control', mana: D_b3_scripts.cost(3, { G: 2 }), effects: [D_b3_scripts.S('bristly')] }),
  },
  'Krenko, Tin Street Kingpin': {
    "whenever ~ attacks, put a +1/+1 counter on it, then create a number of 1/1 red goblin creature tokens equal to ~'s power": d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('attacks', [D_b3_scripts.S('krenko')], { subj: 'self', label: '+1/+1 counter, then Goblins' })),
  },
  };
  })(),
  // from b4-scripts (16 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  'Requisition Raid': {
    '+ {1} — put a +1/+1 counter on each creature target player controls': d =>
      D_b4_scripts.mode(d, 2, { tslots: [{ who: 'player', harm: false }], effects: [D_b4_scripts.S('raidCtrs')] }),
  },
  'Season of Gathering': {
    '{p} — put a +1/+1 counter on a creature you control. it gains vigilance and trample until end of turn': d =>
      D_b4_scripts.mode(d, 0, { effects: [D_b4_scripts.S('seasonCounter')] }),
    '{p}{p} — choose artifact or enchantment. destroy all permanents of the chosen type': d =>
      D_b4_scripts.mode(d, 1, { effects: [D_b4_scripts.S('seasonDestroy')] }),
  },
  'Rosie Cotton of South Lane': {
    'whenever you create a token, put a +1/+1 counter on target creature you control other than ~': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('tokenCreated', [{ op: 'addC', kind: '+1/+1', n: 1, who: 't0' }], { subj: 'any', pl: 'you', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true }, harm: false }], label: '+1/+1 counter on another creature you control' })),
  },
  'Kalonian Hydra': {
    'whenever ~ attacks, double the number of +1/+1 counters on each creature you control': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('attacks', [D_b4_scripts.S('kalonianDouble')], { subj: 'self', label: 'double the +1/+1 counters on each creature you control' })),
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
      const ts: D_b4_scripts.TSlot[] = [{ who: 'any', f: { ctrl: 'opp' }, harm: true }];
      D_b4_scripts.trig(d, D_b4_scripts.T('counterPut', [D_b4_scripts.S('awbo')], { subj: 'any', ifc: { k: 'evByYou' }, tslots: ts, label: 'deal that much damage to target opponent, creature or planeswalker an opponent controls' }));
      D_b4_scripts.trig(d, D_b4_scripts.T('counterPutPl', [D_b4_scripts.S('awbo')], { subj: 'any', ifc: { k: 'evByYou' }, tslots: ts, label: 'deal that much damage to target opponent, creature or planeswalker an opponent controls' }));
    },
  },
  "Lae'zel, Vlaakith's Champion": {
    'if you would put one or more counters on a creature or planeswalker you control or on yourself, put that many plus one of each of those kinds of counters on that permanent or player instead': d => {
      (d.replacements ??= []).push({ ev: 'counters', ctrYou: true, f: { anyType: ['Creature', 'Planeswalker'], ctrl: 'you' }, instead: { k: 'plusCount', n: 1 } });
      (d.replacements ??= []).push({ ev: 'counters', ctrYou: true, pl: 'you', playerSelf: true, instead: { k: 'plusCount', n: 1 } });
    },
  },
  'Dark Depths': {
    '~ enters with ten ice counters on it': d => { d.etbCounters = { kind: 'ice', n: 10 }; },
    'when ~ has no ice counters on it, sacrifice it. if you do, create marit lage, a legendary 20/20 black avatar creature token with flying and indestructible': d => { d.darkDepths = true; },
  },
  'Corpsejack Menace': {
    'if one or more +1/+1 counters would be put on a creature you control, twice that many +1/+1 counters are put on it instead': d =>
      (d.replacements ??= []).push({ ev: 'counters', f: { types: ['Creature'], ctrl: 'you' }, ctrKind: '+1/+1', instead: { k: 'mul', n: 2 } }),
  },
  'Gift of the Viper': {
    'put a +1/+1 counter, a reach counter, and a deathtouch counter on target creature. untap it': d =>
      D_b4_scripts.spellT(d, [D_b4_scripts.S('giftViper')], [{ who: 'perm', f: { types: ['Creature'] } }]),
  },
  'Contagion Engine': {
    'when ~ enters, put a -1/-1 counter on each creature target player controls': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [D_b4_scripts.S('contagionEtb')], { subj: 'self', tslots: [{ who: 'player', harm: true }], label: 'put a -1/-1 counter on each creature target player controls' })),
    '{4}, {t}: proliferate twice': d =>
      D_b4_scripts.abil(d, { label: 'Proliferate twice', mana: D_b4_scripts.cost(4), tap: true, effects: [{ op: 'proliferate' }, { op: 'proliferate' }] }),
  },
  'Arwen, Weaver of Hope': {
    'each other creature you control enters with a number of additional +1/+1 counters on it equal to ~\'s toughness': d => { d.arwenTough = true; },
  },
  'Mutational Advantage': {
    'permanents you control with counters on them gain hexproof and indestructible until end of turn. prevent all damage that would be dealt to those permanents this turn. proliferate': d =>
      D_b4_scripts.spell(d, [D_b4_scripts.S('mutational')]),
  },
  'The Darkness Crystal': {
    'if a nontoken creature an opponent controls would die, instead exile it and you gain 2 life': d =>
      (d.replacements ??= []).push({ ev: 'die', pl: 'opp', f: { types: ['Creature'] }, cardsOnly: true, gainLife: 2, withSrc: true, instead: { k: 'exile' } }),
    '{4}{b}{b}, {t}: put target creature card exiled with ~ onto the battlefield tapped under your control with two additional +1/+1 counters on it': d =>
      D_b4_scripts.abil(d, { label: 'Return a creature card exiled with it', mana: D_b4_scripts.cost(4, { B: 2 }), tap: true, effects: [D_b4_scripts.S('darknessReturn')] }),
  },
  'Meren of Clan Nel Toth': {
    'whenever another creature you control dies, you get an experience counter': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('dies', [D_b4_scripts.S('merenExp')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'you get an experience counter' })),
    "at the beginning of your end step, choose target creature card in your graveyard. if that card's mana value is less than or equal to the number of experience counters you have, return it to the battlefield. otherwise, put it into your hand": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('endStep', [D_b4_scripts.S('merenEnd')], { pl: 'you', tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' }], label: 'return target creature card from your graveyard or put it into your hand' })),
  },
  'Alexios, Deimos of Kosmos': {
    "~ attacks each combat if able, can't be sacrificed, and can't attack its owner": d => { d.mustAttack = true; d.noAtkOwner = true; D_b4_scripts.st(d, { k: 'noSacSelf', who: 'self' }); },
    "at the beginning of each player's upkeep, that player gains control of ~, untaps it, and puts a +1/+1 counter on it. it gains haste until end of turn": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('upkeep', [D_b4_scripts.S('alexiosUpkeep')], { pl: 'any', label: 'that player gains control of Alexios, untaps it, puts a +1/+1 counter on it; haste' })),
  },
  };
  })(),
  // from b4e-scripts (3 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, TREASURE, diesReturn, grantEot, CD_PLAYER_DRAW, B4E_SCRIPTS } = D_b4e_scripts;
  return {
  'Undying Malice': {
    'until end of turn, target creature gains "when ~ dies, return it to the battlefield tapped under its owner\'s control with a +1/+1 counter on it."': d =>
      D_b4e_scripts.spell(d, [D_b4e_scripts.grantEot(D_b4e_scripts.diesReturn('retTapP1', [], 'return it tapped with a +1/+1 counter'))], [D_b4e_scripts.CREATURE]),
  },
  'Feign Death': {
    'until end of turn, target creature gains "when ~ dies, return it to the battlefield tapped under its owner\'s control with a +1/+1 counter on it."': d =>
      D_b4e_scripts.spell(d, [D_b4e_scripts.grantEot(D_b4e_scripts.diesReturn('retTapP1', [], 'return it tapped with a +1/+1 counter'))], [D_b4e_scripts.CREATURE]),
  },
  'Power Fist': {
    'equipped creature has trample and "whenever ~ deals combat damage to a player, put that many +1/+1 counters on it."': d => {
      D_b4e_scripts.st(d, { k: 'kw', who: 'attached', kws: ['trample'] });
      D_b4e_scripts.trig(d, D_b4e_scripts.T('combatDamagePlayer', [{ op: 'addC', who: 'attached', kind: '+1/+1', n: 'ev' }], { subj: 'attached', label: 'put that many +1/+1 counters on it' }));
    },
  },
  };
  })(),
  // from b4f-scripts (8 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, ANY, GY_CREATURE, B4F_SCRIPTS } = D_b4f_scripts;
  return {
  'Wan Shi Tong, Librarian': {
    'when ~ enters, put x +1/+1 counters on ~. then draw half x cards, rounded down': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('wanEtb')], { subj: 'self', label: 'put X +1/+1 counters; draw half X' })),
    'whenever an opponent searches their library, put a +1/+1 counter on ~ and draw a card': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('searchLib', [D_b4f_scripts.E('wanSearch')], { pl: 'opp', label: 'put a +1/+1 counter and draw a card' })),
  },
  "Spymaster's Vault": {
    '{b}, {t}: target creature you control connives x, where x is the number of creatures that died this turn': d =>
      D_b4f_scripts.abil(d, { label: 'Target creature you control connives X', mana: { generic: 0, B: 1 }, tap: true, effects: [D_b4f_scripts.E('spymaster')], tslots: [D_b4f_scripts.YOUR_CREATURE] }),
  },
  'Siren Stormtamer': {
    '{u}, sacrifice ~: counter target spell or ability that targets you or a creature you control': d =>
      D_b4f_scripts.abil(d, { label: 'Counter target spell or ability that targets you or a creature you control', mana: { generic: 0, U: 1 }, sac: true, effects: [D_b4f_scripts.E('siren')], tslots: [{ who: 'stack', tgtYouOrC: true, harm: true }] }),
  },
  'Guide of Souls': {
    'whenever you attack, you may pay {e}{e}{e}. when you do, put two +1/+1 counters and a flying counter on target attacking creature. it becomes an angel in addition to its other types': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('youAttack', [D_b4f_scripts.E('guide')], { pl: 'you', label: 'you may pay {E}{E}{E}' })),
  },
  "Long River's Pull": {
    'counter target creature spell. if the gift was promised, instead counter target spell': d => {
      d.spell = { effects: [D_b4f_scripts.E('longRiver')], tslots: [{ who: 'spell', f: { types: ['Creature'] }, harm: true }] };
      d.giftTslots = [{ who: 'spell', harm: true }];
    },
  },
  'Rebuff the Wicked': {
    'counter target spell that targets a permanent you control': d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('rebuff')], [{ who: 'spell', tgtYours: true, harm: true }]),
  },
  'Phelia, Exuberant Shepherd': {
    "whenever ~ attacks, exile up to one other target nonland permanent. at the beginning of the next end step, return that card to the battlefield under its owner's control. if it entered under your control, put a +1/+1 counter on ~": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('attacks', [D_b4f_scripts.E('phelia')], { subj: 'self', label: 'exile up to one other target nonland permanent', tslots: [{ who: 'perm', f: { notTypes: ['Land'], other: true }, opt: true, harm: true }] })),
  },
  'Unstoppable Slasher': {
    "when ~ dies, if it had no counters on it, return it to the battlefield tapped under its owner's control with two stun counters on it": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('dies', [D_b4f_scripts.E('slasherDies')], { subj: 'self', label: 'return it tapped with two stun counters' })),
  },
  };
  })(),
  // from b4g-scripts (13 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Parting Gust": {
    "gift a tapped fish": d => { d.gift = 'fish'; },
    "exile target nontoken creature. if the gift wasn't promised, return that card to the battlefield under its owner's control with a +1/+1 counter on it at the beginning of the next end step": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('parting')], [{ who: 'perm', f: { types: ['Creature'], nontoken: true }, harm: true }]),
  },
  "Brass's Tunnel-Grinder // Tecutlan, the Searing Rift": {
    "when ~ enters, discard any number of cards, then draw that many cards plus one": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('brassEtb')], { subj: 'self', label: 'discard any number, draw that many plus one' })),
    "at the beginning of your end step, if you descended this turn, put a bore counter on ~. then if there are three or more bore counters on it, remove those counters and transform it": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('endStep', [D_b4g_scripts.E('brassEnd')], { pl: 'you', label: 'bore counter if you descended' })),
  },
  "Replicating Ring": {
    "at the beginning of your upkeep, put a night counter on ~. then if it has eight or more night counters on it, remove all of them and create eight colorless snow artifact tokens named replicated ring with \"{t}: add one mana of any color.\"": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('upkeep', [D_b4g_scripts.E('reprRing')], { pl: 'you', label: 'night counter' })),
  },
  "Runaway Steam-Kin": {
    "whenever you cast a red spell, if ~ has fewer than three +1/+1 counters on it, put a +1/+1 counter on ~": d => { D_b4g_scripts.trig(d, D_b4g_scripts.T('cast', [D_b4g_scripts.E('steamkin')], { subj: 'any', f: { colors: ['R'] }, pl: 'you', label: '+1/+1 counter if fewer than three' }));  },
  },
  "Sword of Truth and Justice": {
    "equipped creature gets +2/+2 and has protection from white and from blue": D_b4g_scripts.sword('white', 'blue'),
    "whenever equipped creature deals combat damage to a player, put a +1/+1 counter on a creature you control, then proliferate": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('combatDamagePlayer', [D_b4g_scripts.E('truthJustice')], { subj: 'attached', pl: 'opp', label: '+1/+1 counter, then proliferate' })),
  },
  "Soulherder": {
    "whenever a creature is exiled from the battlefield, put a +1/+1 counter on ~": d => { D_b4g_scripts.trig(d, D_b4g_scripts.T('b4gExBf', [D_b4g_scripts.E('soulherder')], { label: '+1/+1 counter' })); for (const t of d.triggers ?? []) if (t.ev === 'endStep') { t.tslots = (t.tslots ?? []).map(s => ({ ...s, opt: true })); t.effects = [D_b4g_scripts.E('soulBlink')]; } },
  },
  "Proft's Eidetic Memory": {
    "at the beginning of combat on your turn, if you've drawn more than one card this turn, put x +1/+1 counters on target creature you control, where x is the number of cards you've drawn this turn minus one": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('beginCombat', [D_b4g_scripts.E('proft')], { pl: 'you', label: 'counters equal to cards drawn minus one', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }] })),
  },
  "Barad-dûr": {
    "{x}{x}{b}, {t}: amass orcs x. activate only if a creature died this turn": d => D_b4g_scripts.abil(d, { label: 'Amass Orcs X', mana: { generic: 0, x: 2, B: 1 }, tap: true, cond: { k: 'creatureDiedAny' } as never, effects: [D_b4g_scripts.E('barad')] }),
  },
  "Gala Greeters": {
    "alliance — whenever another creature you control enters, choose one that hasn't been chosen this turn —\n• put a +1/+1 counter on ~.\n• create a tapped treasure token.\n• you gain 2 life": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('gala')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'alliance' })),
  },
  "Summon: Fenrir": {
    "ii — heavenward howl — when you next cast a creature spell this turn, that creature enters with an additional +1/+1 counter on it": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('chapter', [D_b4g_scripts.E('fenrir2')], { subj: 'self', ifc: { k: 'evAmt', n: 2 }, label: 'II — next creature enters with a +1/+1 counter' })),
    "iii — ecliptic growl — draw a card if you control the creature with the greatest power or tied for the greatest power": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('chapter', [D_b4g_scripts.E('fenrir3')], { subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'III — draw if you control the greatest power' })),
  },
  "Ob Nixilis, the Fallen": {
    "landfall — whenever a land you control enters, you may have target player lose 3 life. if you do, put three +1/+1 counters on ~": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('obnix')], { subj: 'any', f: { types: ['Land'], ctrl: 'you' }, label: 'landfall', tslots: [D_b4g_scripts.PLAYER] })),
  },
  "Tyrite Sanctum": {
    "{2}, {t}: target legendary creature becomes a god in addition to its other types. put a +1/+1 counter on it": d => D_b4g_scripts.abil(d, { label: 'Target legendary creature becomes a God; +1/+1 counter', mana: D_b4g_scripts.cost(2), tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'], legendary: true } }], effects: [D_b4g_scripts.E('tyrite')] }),
  },
  "Wave Goodbye": {
    "return each creature without a +1/+1 counter on it to its owner's hand": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('wave')]),
  },
  };
  })(),
  // from p3d-scripts (2 cards)
  ...(() => {
  const { S, T, trig, stat, ATTACKED, boast, P3D_BOAST, P3D_SCRIPTS } = D_p3d_scripts;
  return {
  'Curse of Predation': { ['whenever a creature attacks enchanted player, put a +1/+1 counter on it']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('attacks', 'predation', 'attacksIt', 'put a +1/+1 counter on it', { subj: 'any' })) },
  'Curse of Stalked Prey': { ['whenever a creature deals combat damage to enchanted player, put a +1/+1 counter on that creature']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('combatDamagePlayer', 'stalkedPrey', 'combatDmgTo', 'put a +1/+1 counter on that creature', { subj: 'any' })) },
  };
  })(),
  // from p4b-scripts (2 cards)
  ...(() => {
  const { S, P4B_SCRIPTS, NL, airbendTrig, MORE, manyAir, ALLY, MORE2 } = D_p4b_scripts;
  return {
  'Aang, Airbending Master': {
    'when ~ enters, airbend another target creature': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'airbend another target creature', tslots: [{ who: 'perm', f: { types: ['Creature'], other: true } }], effects: [D_p4b_scripts.S('airbendTargets')] });
    },
    'whenever one or more creatures you control leave the battlefield without dying, you get an experience counter': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'ltb', subj: 'any', f: { ctrl: 'you', types: ['Creature'] }, batch: true, label: 'you get an experience counter', effects: [D_p4b_scripts.S('expIfLeft')] });
    },
    'at the beginning of your upkeep, create a 1/1 white ally creature token for each experience counter you have': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'upkeep', pl: 'you', label: 'create a 1/1 white Ally for each experience counter', effects: [D_p4b_scripts.S('allyPerExp')] });
    },
  },
  "Aang, Swift Savior // Aang and La, Ocean's Fury": {
    'when ~ enters, airbend up to one other target creature or spell': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'airbend up to one other target creature or spell', tslots: [{ who: 'spellOrC', f: { other: true }, opt: true }], effects: [D_p4b_scripts.S('airbendTargets')] });
    },
    'back face: whenever ~ attack, put a +1/+1 counter on each tapped creature you control': d => {
      const b = d.back as D_p4b_scripts.CardDef | undefined; if (!b) return;
      (b.triggers ??= []).push({ on: 'x', ev: 'attacks', subj: 'self', label: 'put a +1/+1 counter on each tapped creature you control', effects: [{ op: 'addC', kind: '+1/+1', n: 1, who: { all: { ctrl: 'you', types: ['Creature'], tapped: true } } } as D_p4b_scripts.Effect] });
    },
  },
  };
  })(),
};

export function h_b3_run_tribute(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const c = ctx.item.evCard; once('x', () => { if (!c) return; if (S_b3_run.power(g, c) >= 3) S_b3_run.draw(g, me, 1); else if (S_b3_run.findCard(g, c.uid)) S_b3_run.addCounters(g, c, '+1/+1', 2); }); return true; }
}

export function h_b3_run_earthCrystal(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const a = S_b3_run.tgt(g, ctx, 0), b = S_b3_run.tgt(g, ctx, 1);
      if (a && b && a !== b) {
        const opts = [`Both on ${S_b3_run.nm(a)}`, 'One on each', `Both on ${S_b3_run.nm(b)}`];
        const ch = api.ask<string>(key, { pid: me, kind: 'color', options: opts, text: `${srcName}: distribute two +1/+1 counters.` });
        once('x', () => { if (ch === opts[0]) S_b3_run.addCounters(g, a, '+1/+1', 2); else if (ch === opts[2]) S_b3_run.addCounters(g, b, '+1/+1', 2); else { S_b3_run.addCounters(g, a, '+1/+1', 1); S_b3_run.addCounters(g, b, '+1/+1', 1); } });
      } else { const t = a ?? b; once('x', () => { if (t && S_b3_run.findCard(g, t.uid)) S_b3_run.addCounters(g, t, '+1/+1', 2); }); }
      return true; }
}

export function h_b3_run_doubleSelf(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const src = S_b3_run.srcOf(g, ctx); once('x', () => { if (src) { const n = S_b3_run.ctr(src, '+1/+1'); if (n > 0) S_b3_run.addCounters(g, src, '+1/+1', n); } }); return true; }
}

export function h_b3_run_bloodchief(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const c = ctx.item.evCard; const pid = c ? c.owner : ctx.item.event?.player;
      if (pid === undefined) return true;
      if (!S_b3_run.yes(api, '', me, `${srcName}: ${g.players[pid].name} loses 2 life and you gain 2 life?`)) return true;
      once('x', () => { S_b3_run.loseLife(g, pid, 2); S_b3_run.gainLife(g, me, 2); });
      return true; }
}

export function h_b3_run_etaliPoison(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const pid = ctx.item.event?.player; const n = ctx.item.event?.amount ?? 0; once('x', () => { if (pid === undefined || n <= 0) return; const q = g.players[pid]; q.poison = (q.poison ?? 0) + n; S_b3_run.log(g, `${q.name} gets ${n} poison counter${n === 1 ? '' : 's'} (${q.poison}).`); }); return true; }
}

export function h_b3_run_bristly(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { for (const c of P.battlefield) if (S_b3_run.isType(c, 'Creature')) { const n = S_b3_run.ctr(c, '+1/+1'); if (n > 0) S_b3_run.addCounters(g, c, '+1/+1', n); } }); return true;
}

export function h_b3_run_krenko(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const src = S_b3_run.srcOf(g, ctx); once('x', () => { if (!src) return; S_b3_run.addCounters(g, src, '+1/+1', 1); const n = Math.max(0, S_b3_run.power(g, src)); for (let i = 0; i < n; i++) S_b3_run.createToken(g, me, S_b3_run.GOBLIN); }); return true; }
}

export function h_b4_run_raidCtrs(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const pid = S_b4_run.playerTarget(api); if (pid === undefined) return; for (const c of g.players[pid].battlefield.filter(x => S_b4_run.isType(x, 'Creature'))) S_b4_run.addCounters(g, c, '+1/+1', 1); }); return true;
}

export function h_b4_run_seasonCounter(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const cs = P.battlefield.filter(c => S_b4_run.isType(c, 'Creature')); if (!cs.length) return true;
      const [c] = S_b4_run.pickCards(api, ':c', me, cs, 1, 1, 'battlefield', `${srcName}: put a +1/+1 counter on a creature you control; it gains vigilance and trample until end of turn.`);
      once('x', () => { if (!c || !S_b4_run.findCard(g, c.uid)) return; S_b4_run.addCounters(g, c, '+1/+1', 1); c.kw = [...(c.kw ?? []), 'vigilance', 'trample']; S_b4_run.log(g, `${S_b4_run.nm(c)} gains vigilance and trample until end of turn.`); });
      return true;
    }
}

export function h_b4_run_seasonDestroy(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const ty = api.ask<string>(key + ':ty', { pid: me, kind: 'color', options: ['Artifact', 'Enchantment'], text: `${srcName}: choose artifact or enchantment. Destroy all permanents of the chosen type.` });
      once('x', () => { S_b4_run.log(g, `${P.name} chooses ${ty.toLowerCase()}.`); for (const c of S_b4_run.allBf(g).filter(x => S_b4_run.isType(x, ty))) S_b4_run.destroy(g, c); });
      return true;
    }
}

export function h_b4_run_kalonianDouble(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { for (const c of P.battlefield) if (S_b4_run.isType(c, 'Creature') && (c.counters?.['+1/+1'] ?? 0) > 0) S_b4_run.addCounters(g, c, '+1/+1', c.counters!['+1/+1']); S_b4_run.log(g, `${srcName}: the number of +1/+1 counters on each creature ${P.name} controls is doubled.`); }); return true;
}

export function h_b4_run_awbo(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const n = ctx.item.event?.amount ?? 0; if (n <= 0) return;
      const t = ctx.item.targets?.[0]; const src = S_b4_run.findCard(g, ctx.item.sourceUid);
      if (!t) return;
      S_b4_run.dealDamage(g, ctx.item.sourceId, src, t.player !== undefined ? { player: t.player } : { card: S_b4_run.findCard(g, t.card!) }, n);
    }); return true;
}

export function h_b4_run_giftViper(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const c = S_b4_run.tgt(g, ctx); if (!c || !S_b4_run.findCard(g, c.uid)) return; S_b4_run.addCounters(g, c, '+1/+1', 1, me); S_b4_run.addCounters(g, c, 'reach', 1, me); S_b4_run.addCounters(g, c, 'deathtouch', 1, me); c.tapped = false; S_b4_run.log(g, `${S_b4_run.nm(c)} gets a +1/+1, a reach and a deathtouch counter and is untapped.`); }); return true;
}

export function h_b4_run_contagionEtb(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const pid = S_b4_run.playerTarget(api); if (pid === undefined) return; for (const c of [...g.players[pid].battlefield]) if (S_b4_run.isType(c, 'Creature')) S_b4_run.addCounters(g, c, '-1/-1', 1, me); }); return true;
}

export function h_b4_run_mutational(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const cs = P.battlefield.filter(c => Object.values(c.counters ?? {}).some(v => v > 0));
      for (const c of cs) c.kw = [...(c.kw ?? []), 'hexproof', 'indestructible'];
      if (cs.length) S_b4_run.addTempRepl(g, { ev: 'damage', toUids: cs.map(c => c.uid), until: 'eot', instead: { k: 'prevent' }, text: srcName }, me, ctx.item.sourceUid);
      S_b4_run.log(g, `${srcName}: ${cs.map(S_b4_run.nm).join(', ') || 'no permanents'} gain hexproof and indestructible; damage to them is prevented this turn.`);
    });
    { const times = P.battlefield.some(s => (S_b4_run.def(s).statics ?? []).some(st => st.k === 'prolifTwice')) ? 2 : 1;
      for (let i = 0; i < times; i++) S_b4_run.proliferateChoose(g, ctx, me, `${key}:prolif${i}`); }
    return true;
}

export function h_b4_run_darknessReturn(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const pool = g.players.flatMap(p => p.exile).filter(c => c.exBy === ctx.item.sourceUid && S_b4_run.isType(c, 'Creature'));
      if (!pool.length) { S_b4_run.log(g, `${srcName}: no creature card exiled with it.`); return; }
      ctx.ans._pool = pool.map(c => c.uid);
    });
    if (kind === 'darknessReturn') {
      const pool = ((ctx.ans._pool as number[] | undefined) ?? []).map(u => g.players.flatMap(p => p.exile).find(c => c.uid === u)).filter((c): c is S_b4_run.Card => !!c);
      if (pool.length) { const pick = S_b4_run.pickCards(api, ':c', me, pool, 1, 1, 'exile', `${srcName}: put a creature card exiled with it onto the battlefield tapped.`); once('r', () => { const c = pick[0]; if (!c) return; S_b4_run.moveCard(g, c, 'battlefield', { ctl: me, tapped: true }); if (S_b4_run.findCard(g, c.uid)) S_b4_run.addCounters(g, c, '+1/+1', 2, me); }); }
      return true;
    }
    return true;
}

export function h_b4_run_merenExp(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => S_b4_run.addPlayerCounters(g, me, 'experience', 1, me)); return true;
}

export function h_b4_run_merenEnd(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const c = (ctx.item.targets ?? []).map(t => t?.card !== undefined ? g.players.flatMap(p => p.graveyard).find(x => x.uid === t!.card) : undefined).find(Boolean); if (!c) return; if (S_b4_run.cmc(S_b4_run.def(c)) <= (P.experience ?? 0)) { S_b4_run.moveCard(g, c, 'battlefield', { ctl: me }); S_b4_run.log(g, `${srcName} returns ${S_b4_run.nm(c)} to the battlefield.`); } else { S_b4_run.moveCard(g, c, 'hand'); S_b4_run.log(g, `${S_b4_run.nm(c)} is put into ${g.players[c.owner].name}'s hand.`); } }); return true;
}

export function h_b4_run_darkDepthsTrig(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const c = S_b4_run.findCard(g, ctx.item.sourceUid); if (!c) return;
      S_b4_run.sacrifice(g, c);
      if (S_b4_run.findCard(g, c.uid)) { S_b4_run.log(g, `${S_b4_run.nm(c)} couldn't be sacrificed.`); return; }
      S_b4_run.createToken(g, me, S_b4_run.MARIT_LAGE);
    }); return true;
}

export function h_b4_run_alexiosUpkeep(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const src = S_b4_run.findCard(g, ctx.item.sourceUid); if (!src || !S_b4_run.allBf(g).includes(src)) return;
      const who = ctx.item.event?.player ?? g.active;
      if (S_b4_run.ctl(src) !== who) S_b4_run.changeControl(g, src, who);
      if (src.tapped) { src.tapped = false; src.untapSeen = false; S_b4_run.emit(g, 'untaps', { player: who }, src); }
      S_b4_run.addCounters(g, src, '+1/+1', 1); src.kw = [...(src.kw ?? []), 'haste'];
      S_b4_run.log(g, `${g.players[who].name} gains control of ${S_b4_run.nm(src)}, untaps it, puts a +1/+1 counter on it; it gains haste until end of turn.`);
    }); return true;
}

export function h_b4e_run_retTap_retTapP1(api: S_b4e_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
once('x', () => {
      const c = ctx.item.evCard; if (!c) return; const l = S_b4e_run.locate(g, c.uid);
      if (!l || l.zone !== 'graveyard') return;
      S_b4e_run.moveCard(g, c, 'battlefield', { tapped: true, ctl: c.owner });
      if (kind === 'retTapP1' && g.players.some(p => p.battlefield.includes(c))) S_b4e_run.addCounters(g, c, '+1/+1', 1);
      S_b4e_run.log(g, `${S_b4e_run.nm(c)} returns to the battlefield tapped under its owner's control${kind === 'retTapP1' ? ' with a +1/+1 counter' : ''}.`);
    }); return true;
}

export function h_b4f_run_slasherDies(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // if it had no counters on it, return it tapped with two stun counters
      const c = S_b4f_run.locate(g, item.sourceUid)?.c; if (!c) return true;
      if (Object.values(c.lastCtrs ?? {}).some(n => n > 0)) return true;
      once('x', () => { const l = S_b4f_run.locate(g, c.uid); if (!l || l.zone !== 'graveyard') return; S_b4f_run.moveCard(g, c, 'battlefield', { tapped: true, ctl: S_b4f_run.ownerOf(c) }); if (S_b4f_run.findCard(g, c.uid)) S_b4f_run.addCounters(g, c, 'stun', 2); S_b4f_run.log(g, `${S_b4f_run.nm(c)} returns tapped with two stun counters.`); });
      return true;
    }
}

export function h_b4f_run_wanEtb(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { const x = item.x ?? S_b4f_run.src(api)?.x ?? 0; const c = S_b4f_run.findCard(g, item.sourceUid); if (c && x > 0) S_b4f_run.addCounters(g, c, '+1/+1', x); const d = Math.floor(x / 2); if (d > 0) S_b4f_run.draw(g, me, d); S_b4f_run.log(g, `Wan Shi Tong enters with ${x} +1/+1 counters and draws ${d}.`); }); return true;
}

export function h_b4f_run_wanSearch(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { const c = S_b4f_run.findCard(g, item.sourceUid); if (c) S_b4f_run.addCounters(g, c, '+1/+1', 1); S_b4f_run.draw(g, me, 1); }); return true;
}

export function h_b4f_run_phelia(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const c = S_b4f_run.tgtCard(api);
      once('x', () => { if (c) { S_b4f_run.exileCard(g, c); const l = S_b4f_run.locate(g, c.uid); if (l?.zone === 'exile') { ctx.ans.pheliaUid = c.uid; } } });
      const u = (ctx.ans.pheliaUid as number | undefined) ?? c?.uid;
      if (u !== undefined && !ctx.ans.pheliaDelayed) { ctx.ans.pheliaDelayed = true; S_b4f_run.delayed(g, api, 'Phelia: return the exiled card', [S_b4f_run.S('pheliaRet', { n: u, m: item.sourceUid })]); }
      return true;
    }
}

export function h_b4f_run_pheliaRet(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const u = (api.e as { n?: number }).n; const su = (api.e as { m?: number }).m;
      once('x', () => {
        const l = u !== undefined ? S_b4f_run.locate(g, u) : undefined; if (!l || l.zone !== 'exile') return;
        const c = l.c; S_b4f_run.moveCard(g, c, 'battlefield', { ctl: S_b4f_run.ownerOf(c) });
        if (S_b4f_run.ctl(c) === me && su !== undefined) { const s = S_b4f_run.findCard(g, su); if (s) S_b4f_run.addCounters(g, s, '+1/+1', 1); }
      });
      return true;
    }
}

export function h_b4f_run_guide(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // you may pay {E}{E}{E}. When you do, ...
      if ((P.energy ?? 0) < 3) return true;
      if (!S_b4f_run.yes(api, ':m', me, 'Guide of Souls: pay {E}{E}{E}?')) return true;
      once('p', () => { P.energy = (P.energy ?? 0) - 3; S_b4f_run.log(g, `${S_b4f_run.pname(g, me)} pays {E}{E}{E}.`); });
      const atk = S_b4f_run.bf(g, me).filter(c => c.attacking !== undefined && S_b4f_run.isType(c, 'Creature'));
      if (!atk.length) return true;
      const c = S_b4f_run.pick(api, ':t', me, atk, 1, 1, 'battlefield', 'Guide of Souls: target attacking creature.')[0];
      once('x', () => { if (!c || !S_b4f_run.findCard(g, c.uid)) return; S_b4f_run.addCounters(g, c, '+1/+1', 2); S_b4f_run.addCounters(g, c, 'flying', 1); (g.ces ??= []).push({ ts: S_b4f_run.nextTs(g), uid: c.uid, until: 'perm', by: me, addSub: ['Angel'] } as S_b4f_run.CE); S_b4f_run.layer(g); S_b4f_run.log(g, `${S_b4f_run.nm(c)} gets two +1/+1 counters and a flying counter and becomes an Angel.`); });
      return true;
    }
}

export function h_b4f_run_longRiver(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const t = S_b4f_run.tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      once('x', () => S_b4f_run.counterItem(g, it, me));
      return true;
    }
}

export function h_b4f_run_rebuff_siren(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const t = S_b4f_run.tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      once('x', () => S_b4f_run.counterItem(g, it, me));
      return true;
    }
}

export function h_b4f_run_spymaster(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const c = S_b4f_run.tgtCard(api); if (!c) return true;
      const x = g.died ?? 0;
      for (let i = 0; i < x; i++) {
        const dk = `cv${i}`;
        if (!(dk in ctx.ans)) { S_b4f_run.draw(g, S_b4f_run.ctl(c), 1); ctx.ans[dk] = 1; }
        const q = g.players[S_b4f_run.ctl(c)]; const h = q.hand; let dc: S_b4f_run.Card | undefined;
        if (h.length === 1) dc = h[0]; else if (h.length) dc = S_b4f_run.pick(api, `:d${i}`, q.id, [...h], 1, 1, 'hand', `${S_b4f_run.nm(c)} connives: discard a card.`)[0];
        once(`x${i}`, () => { if (dc && q.hand.includes(dc)) { S_b4f_run.discardCard(g, dc); if (!S_b4f_run.isType(dc, 'Land') && S_b4f_run.findCard(g, c.uid)) S_b4f_run.addCounters(g, c, '+1/+1', 1); } });
      }
      return true;
    }
}

export // Parting Gust
function h_b4g_run_parting(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const t = S_b4g_run.tgtCard(api); if (!t || !S_b4g_run.findCard(g, t.uid) || t.token) return true;
      const promised = !!item.card?.giftPromised;
      once('x', () => { S_b4g_run.exileCard(g, t); });
      if (!promised) { const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; S_b4g_run.nextEnd(g, api, `${S_b4g_run.nm(t)} returns with a +1/+1 counter`, [S_b4g_run.S('partingRet', { n: t.uid })]); } }
      return true;
    }
}

export function h_b4g_run_partingRet(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const u = (api.e as { n?: number }).n; once('x', () => { if (u !== undefined) S_b4g_run.retFromExile(g, u, { counter: true }); }); return true; }
}

export // Brass's Tunnel-Grinder
function h_b4g_run_brassEtb(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const hand = [...P.hand];
      const ds = hand.length ? S_b4g_run.pick(api, ':d', me, hand, 0, hand.length, 'hand', `${srcName}: discard any number of cards.`) : [];
      once('x', () => { for (const d of ds) if (P.hand.includes(d)) S_b4g_run.discardCard(g, d); S_b4g_run.draw(g, me, ds.length + 1); });
      return true;
    }
}

export function h_b4g_run_brassEnd(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); if (!s) return true;
      once('x', () => {
        if (g.b4g?.desc[me] === g.turn) { S_b4g_run.addCounters(g, s, 'bore', 1); S_b4g_run.log(g, `A bore counter is put on ${S_b4g_run.nm(s)}.`); }
        if (S_b4g_run.ctr(s, 'bore') >= 3 && !s.face) { delete s.counters!.bore; S_b4g_run.flip(s); S_b4g_run.layer(g); S_b4g_run.log(g, `${srcName} transforms into ${S_b4g_run.nm(s)}.`); }
      });
      return true;
    }
}

export // Replicating Ring
function h_b4g_run_reprRing(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); if (!s) return true;
      once('x', () => {
        S_b4g_run.addCounters(g, s, 'night', 1);
        if (S_b4g_run.ctr(s, 'night') >= 8) { delete s.counters!.night; for (let i = 0; i < 8; i++) S_b4g_run.createToken(g, me, S_b4g_run.REPL_RING); S_b4g_run.log(g, `${srcName} creates eight Replicated Ring tokens.`); }
      });
      return true;
    }
}

export // Runaway Steam-Kin
function h_b4g_run_steamkin(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const s = S_b4g_run.src(api); if (!s) return true; once('x', () => { if (S_b4g_run.ctr(s, '+1/+1') < 3) S_b4g_run.addCounters(g, s, '+1/+1', 1); }); return true; }
}

export // Sword of Truth and Justice
function h_b4g_run_truthJustice(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const cs = S_b4g_run.creaturesOf(g, me); if (!cs.length) return true;
      const c = cs.length === 1 ? cs[0] : S_b4g_run.pick(api, ':c', me, cs, 1, 1, 'battlefield', `${srcName}: put a +1/+1 counter on a creature you control.`)[0];
      once('x', () => { if (c && S_b4g_run.findCard(g, c.uid)) S_b4g_run.addCounters(g, c, '+1/+1', 1); });
      S_b4g_run.proliferateChoose(g, ctx, me, api.key + ':prolif');
      return true;
    }
}

export // Soulherder
function h_b4g_run_soulherder(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const s = S_b4g_run.src(api); once('x', () => { if (s && S_b4g_run.findCard(g, s.uid)) S_b4g_run.addCounters(g, s, '+1/+1', 1); }); return true; }
}

export function h_b4g_run_soulBlink(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const t = S_b4g_run.tgtCard(api); if (!t || !S_b4g_run.findCard(g, t.uid)) return true;
      if (!S_b4g_run.yes(api, ':may', me, `${srcName}: exile ${S_b4g_run.nm(t)}, then return it to the battlefield?`)) return true;
      once('x', () => { S_b4g_run.exileCard(g, t); S_b4g_run.retFromExile(g, t.uid, { ctl: me }); });
      return true;
    }
}

export // Proft's Eidetic Memory
function h_b4g_run_proft(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const n = S_b4g_run.drawnThis(g, me) - 1; if (n <= 0) return true;
      once('x', () => { const c = S_b4g_run.tgtCard(api); if (c && S_b4g_run.findCard(g, c.uid)) S_b4g_run.addCounters(g, c, '+1/+1', n); });
      return true;
    }
}

export // Barad-dûr
function h_b4g_run_barad(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const x = item.x ?? 0; if (x <= 0) return true;
      once('x', () => {
        let army = S_b4g_run.bf(g, me).find(c => S_b4g_run.isTypeOrSub(S_b4g_run.def(c), 'Army') && S_b4g_run.isType(c, 'Creature'));
        if (!army) army = S_b4g_run.createToken(g, me, { name: 'Orc Army', p: 0, t: 0, colors: ['B'], types: ['Creature'], sub: ['Orc', 'Army'] });
        else if (!S_b4g_run.subtypes(S_b4g_run.def(army)).includes('Orc')) (g.ces ??= []).push({ ts: S_b4g_run.nextTs(g), uid: army.uid, until: 'perm', by: me, addSub: ['Orc'] });
        S_b4g_run.addCounters(g, army, '+1/+1', x); S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} amasses Orcs ${x}.`);
      });
      return true;
    }
}

export // Gala Greeters
function h_b4g_run_gala(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); if (!s) return true;
      const ss = s as S_b4g_run.Card & { ggT?: number; ggU?: string[] };
      if (ss.ggT !== g.turn) { ss.ggT = g.turn; ss.ggU = []; }
      const L = ['Put a +1/+1 counter on Gala Greeters', 'Create a tapped Treasure token', 'You gain 2 life'];
      const opts = L.filter(o => !ss.ggU!.includes(o)); if (!opts.length) return true;
      const ch = opts.length === 1 && !P.human ? opts[0] : S_b4g_run.choose(api, ':m', me, opts, `${srcName}: choose one that hasn't been chosen this turn.`);
      once('x', () => { ss.ggU!.push(ch); if (ch === L[0]) { if (S_b4g_run.findCard(g, s.uid)) S_b4g_run.addCounters(g, s, '+1/+1', 1); } else if (ch === L[1]) S_b4g_run.createToken(g, me, S_b4g_run.TREASURE, { tapped: true }); else S_b4g_run.gainLife(g, me, 2); });
      return true;
    }
}

export // Ob Nixilis
function h_b4g_run_obnix(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      if (!S_b4g_run.yes(api, ':may', me, `${srcName}: target player loses 3 life?`)) return true;
      once('x', () => { const pid = S_b4g_run.tgtPlayer(api); if (pid !== undefined) S_b4g_run.loseLife(g, pid, 3); const s = S_b4g_run.src(api); if (s && S_b4g_run.findCard(g, s.uid)) S_b4g_run.addCounters(g, s, '+1/+1', 3); });
      return true;
    }
}

export // Tyrite Sanctum
function h_b4g_run_tyrite(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { const c = S_b4g_run.tgtCard(api); if (!c || !S_b4g_run.findCard(g, c.uid)) return; (g.ces ??= []).push({ ts: S_b4g_run.nextTs(g), uid: c.uid, until: 'perm', by: me, addSub: ['God'] }); S_b4g_run.addCounters(g, c, '+1/+1', 1); S_b4g_run.layer(g); }); return true; }
}

export // Wave Goodbye
function h_b4g_run_wave(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { for (const c of S_b4g_run.allCreatures(g)) if (!S_b4g_run.ctr(c, '+1/+1')) S_b4g_run.moveCard(g, c, 'hand'); }); return true; }
}

export // Summon: Fenrir
function h_b4g_run_fenrir2(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { P.b4gFenrirT = g.turn; }); return true; }
}

export function h_b4g_run_fenrir3(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { const mine = S_b4g_run.creaturesOf(g, me); if (!mine.length) return; const best = Math.max(...S_b4g_run.allCreatures(g).map(c => S_b4g_run.power(g, c))); if (mine.some(c => S_b4g_run.power(g, c) === best)) S_b4g_run.draw(g, me, 1); });
      return true;
    }
}

export function h_p4b_run_airbendTargets(api: S_p4b_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
{
      once('x', () => {
        const ts = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).filter(x => x?.card !== undefined);
        for (const t of ts) {
          if (t!.stack !== undefined) {
            const it = g.stack.find(s => s.id === t!.stack);
            if (!it || it.kind !== 'spell' || !it.card) continue;
            g.stack = g.stack.filter(s => s !== it);
            if (!it.card.isCopy) { g.players[it.card.owner].exile.push(it.card); it.card.p4bAirbend = true; S_p4b_run.log(g, `${S_p4b_run.def(it.card).name} is airbent (its owner may cast it from exile for {2}).`); }
            continue;
          }
          const c = S_p4b_run.findCard(g, t!.card!); if (c && g.players.some(q => q.battlefield.includes(c))) S_p4b_run.p4bAirbend(g, c);
        }
      });
      return true;
    }
}

export function h_p4b_run_expIfLeft(api: S_p4b_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
{
      once('x', () => {
        const list = (ctx.item as { evCards?: S_p4b_run.Card[] }).evCards ?? (ctx.item.evCard ? [ctx.item.evCard] : []);
        const left = list.some(c => { const to = (c as S_p4b_run.Card & { leftTo?: string }).leftTo; if (to) return to !== 'graveyard'; const l = S_p4b_run.locate(g, c.uid); return !!l && l.zone !== 'graveyard'; });
        if (left) { S_p4b_run.addPlayerCounters(g, me, 'experience', 1, me); S_p4b_run.log(g, `${P.name} gets an experience counter.`); }
      });
      return true;
    }
}

export function h_p4b_run_allyPerExp(api: S_p4b_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
{
      once('x', () => {
        const n = P.experience ?? 0;
        for (let i = 0; i < n; i++) S_p4b_run.createToken(g, me, { name: 'Ally', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Ally'] });
        if (n) S_p4b_run.log(g, `${P.name} creates ${n} 1/1 white Ally creature token${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_ecc_run_eventideShadow(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cs = S_ecc_run.allBf(g).filter(c => S_ecc_run.totalCtrs(c) > 0);
      if (!cs.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: cs, min: 0, max: cs.length, zone: 'battlefield', text: `${srcName}: remove all counters from any number of permanents.` });
      once('e', () => {
        let n = 0;
        for (const u of pick) {
          const c = cs.find(x => x.uid === u); if (!c) continue;
          const k = S_ecc_run.totalCtrs(c); n += k;
          for (const [kind, v] of Object.entries(c.counters ?? {})) if (v > 0) S_ecc_run.addCounters(g, c, kind, -v);
        }
        if (n) { S_ecc_run.draw(g, me, n); S_ecc_run.loseLife(g, me, n); S_ecc_run.log(g, `${P.name} removes ${n} counters, draws ${n}, and loses ${n} life.`); }
      });
      return true;
    }
}

export function h_ecc_run_aberrantReturn(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cs = (ctx.item.targets ?? []).map((_, i) => S_ecc_run.tgt(g, ctx, i)).filter((c): c is S_ecc_run.Card => !!c);
      once('a', () => {
        for (const c of cs) { c.enterCtr = { kind: '-1/-1', n: 1 }; S_ecc_run.moveCard(g, c, 'battlefield', { ctl: me }); }
        S_ecc_run.log(g, `${P.name} returns ${cs.map(S_ecc_run.nm).join(', ') || 'nothing'} with a -1/-1 counter.`);
      });
      return true;
    }
}

export function h_ecc_run_oftNabbed(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_ecc_run.srcOf(g, ctx); if (!src) return true;
      once('o', () => {
        S_ecc_run.draw(g, me, 1);
        S_ecc_run.changeControl(g, src, me);
        S_ecc_run.addCounters(g, src, '-1/-1', 1, me);
        S_ecc_run.log(g, `${P.name} draws a card, gains control of ${S_ecc_run.nm(src)}, and puts a -1/-1 counter on it.`);
      });
      return true;
    }
}

export function h_ecc_run_oftNabbedDies(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev) return true;
      const n = ev.lastCtrs?.['-1/-1'] ?? 0;
      if (n <= 0) return true;
      once('d', () => {
        S_ecc_run.draw(g, ev.owner, n);
        for (const q of g.players) if (q.id !== ev.owner) S_ecc_run.loseLife(g, q.id, n);
        S_ecc_run.log(g, `${g.players[ev.owner].name} draws ${n}; each other player loses ${n} life.`);
      });
      return true;
    }
}

export function h_ecc_run_duskUrchins(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev) return true;
      const n = ev.lastCtrs?.['-1/-1'] ?? 0;
      if (n > 0) { S_ecc_run.draw(g, me, n); S_ecc_run.log(g, `${P.name} draws ${n} (Dusk Urchins).`); }
      return true;
    }
}

export function h_ecc_run_glissaRemC(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_ecc_run.tgt(g, ctx); if (!c) return true;
      const kinds = Object.entries(c.counters ?? {}).filter(([, n]) => n > 0);
      let left = 3;
      once('g', () => {
        for (const [kind, n] of kinds) {
          if (left <= 0) break;
          const k = Math.min(n, left);
          S_ecc_run.addCounters(g, c, kind, -k);
          left -= k;
        }
        S_ecc_run.log(g, `${P.name} removes counters from ${S_ecc_run.nm(c)}.`);
      });
      return true;
    }
}

export function h_eoc_run_inspiritCtr(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_eoc_run.tgt(g, ctx);
      if (!c) return true;
      const pick = ask<string>(key, { pid: me, kind: 'color', options: ['+1/+1 counter', 'two charge counters'], text: `${srcName}: put a +1/+1 counter or two charge counters on ${S_eoc_run.nm(c)}?` });
      if (pick && pick.startsWith('two')) S_eoc_run.addCounters(g, c, 'charge', 2);
      else S_eoc_run.addCounters(g, c, '+1/+1', 1);
      S_eoc_run.log(g, `${srcName} puts ${pick && pick.startsWith('two') ? 'two charge counters' : 'a +1/+1 counter'} on ${S_eoc_run.nm(c)}.`);
      return true;
    }
}

export function h_eoc_run_tekuthalInd(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const s = S_eoc_run.srcOf(g, ctx); if (!s) return true;
      const cands = P.battlefield.filter(c => c !== s && (S_eoc_run.isType(c, 'Artifact') || S_eoc_run.isType(c, 'Creature') || S_eoc_run.isType(c, 'Planeswalker')) && S_eoc_run.totalCtrs(c) > 0);
      let need = 3;
      once('r', () => { /* counters removed below */ });
      while (need > 0 && cands.some(c => S_eoc_run.totalCtrs(c) > 0)) {
        const withCtr = cands.filter(c => S_eoc_run.totalCtrs(c) > 0);
        const u = withCtr.length === 1 ? withCtr[0].uid : ask<number[]>(`${key}:c${need}`, { pid: me, kind: 'pick', cards: withCtr, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: remove a counter (${need} left).` })[0];
        const c = withCtr.find(x => x.uid === u) ?? withCtr[0];
        const kinds = Object.entries(c.counters ?? {}).filter(([, n]) => n > 0).map(([k]) => k);
        const knd = kinds.length === 1 ? kinds[0] : ask<string>(`${key}:k${need}:${c.uid}`, { pid: me, kind: 'color', options: kinds, text: `${srcName}: remove which kind of counter from ${S_eoc_run.nm(c)}?` });
        S_eoc_run.addCounters(g, c, knd, -1); need--;
      }
      if (need === 0) { S_eoc_run.addCounters(g, s, 'indestructible', 1); S_eoc_run.log(g, `${srcName} gets an indestructible counter.`); }
      return true;
    }
}

export function h_eoc_run_ripplesPhase(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const t = g.turn;
      const hit = S_eoc_run.allBf(g).filter(c => S_eoc_run.ctl(c) === me && c.gotCtrT === t);
      if (!hit.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: hit, min: 0, max: hit.length, zone: 'battlefield', text: `${srcName}: permanents that got a counter this way phase out.` });
      for (const u of pick) { const c = hit.find(x => x.uid === u); if (c) S_eoc_run.phaseOut(g, c); }
      return true;
    }
}

export function h_eoc_run_deepglow(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cands = S_eoc_run.allBf(g).filter(c => S_eoc_run.totalCtrs(c) > 0);
      if (!cands.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'battlefield', text: `${srcName}: double the counters on any number of permanents.` });
      for (const u of pick) {
        const c = cands.find(x => x.uid === u); if (!c) continue;
        for (const [k, n] of Object.entries(c.counters ?? {})) if (n > 0) S_eoc_run.addCounters(g, c, k, n);
      }
      return true;
    }
}

export function h_eoc_run_gavelEquip(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const s = S_eoc_run.srcOf(g, ctx); if (!s) return true;
      const canRem = S_eoc_run.totalCtrs(s) > 0;
      const pay3 = !canRem || ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: pay {3}? If you don't, remove a counter from it.` });
      if (pay3) {
        if (!S_eoc_run.pay(g, P, { generic: 3 })) {
          if (canRem) {
            const kinds = Object.entries(s.counters ?? {}).filter(([, n]) => n > 0).map(([k]) => k);
            S_eoc_run.addCounters(g, s, kinds[0], -1);
          }
        }
      } else if (canRem) {
        const kinds = Object.entries(s.counters ?? {}).filter(([, n]) => n > 0).map(([k]) => k);
        const knd = kinds.length === 1 ? kinds[0] : ask<string>(key + ':k', { pid: me, kind: 'color', options: kinds, text: `${srcName}: remove which kind of counter?` });
        S_eoc_run.addCounters(g, s, knd, -1);
      }
      return true;
    }
}

export function h_fdc_run_mazeTome(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const s = S_fdc_run.srcOf(g, ctx);
      if (!s || S_fdc_run.ctr(s, 'page') < 4) return true;
      once('x', () => { S_fdc_run.exileCard(g, s); P.life += 4; P.gained += 4; S_fdc_run.log(g, `${S_fdc_run.nm(s)} is exiled; ${P.name} gains 4 life.`); });
      return true;
    }
}

export function h_fdc_run_hammerStun(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src) return true;
      const other = P.battlefield.some(c => c !== src && S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Dinosaur'));
      if (other) return true;
      once('x', () => { S_fdc_run.addCounters(g, src, 'stun', 1); S_fdc_run.log(g, `${S_fdc_run.nm(src)} gets a stun counter.`); });
      return true;
    }
}

export function h_fdc_run_razorlash(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.locate(g, ctx.item.sourceUid)?.c;
      if (!src || !P.graveyard.includes(src)) return true;
      once('x', () => {
        S_fdc_run.enter(g, src, me, {});
        S_fdc_run.addCounters(g, src, '+1/+1', 1);
        S_fdc_run.log(g, `${S_fdc_run.nm(src)} returns to the battlefield with a +1/+1 counter.`);
      });
      return true;
    }
}

export function h_fdc_run_sarkhanBehold(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const dragons = [
        ...P.battlefield.filter(c => S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Dragon')),
        ...P.hand.filter(c => S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Dragon')),
      ];
      if (!dragons.length) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: behold a Dragon? If you do, create a Treasure.` })) return true;
      const a = dragons.length === 1 ? [dragons[0].uid] : ask<number[]>(key + ':d', { pid: me, kind: 'pick', cards: dragons, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: behold a Dragon (in play or in your hand).` });
      const hit = dragons.find(c => c.uid === a[0]);
      if (hit && P.hand.includes(hit)) S_fdc_run.log(g, `${P.name} reveals ${S_fdc_run.nm(hit)}.`);
      once('x', () => { S_fdc_run.createToken(g, me, S_fdc_run.TREASURE); S_fdc_run.log(g, `${srcName}: ${P.name} creates a Treasure token.`); });
      return true;
    }
}

export function h_fdc_run_sarkhanDragon(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      const ev = ctx.item.evCard;
      if (!src || ev === src) return true;
      once('x', () => {
        S_fdc_run.addCounters(g, src, '+1/+1', 1);
        src.addSub = [...(src.addSub ?? []), 'Dragon']; src.kw = [...(src.kw ?? []), 'flying'];
        S_fdc_run.log(g, `${S_fdc_run.nm(src)} gets a +1/+1 counter and becomes a Dragon with flying until end of turn.`);
      });
      return true;
    }
}

export function h_fdc_run_whiptongue(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src) return true;
      once('x', () => {
        const flyers = S_fdc_run.allBf(g).filter(c => S_fdc_run.hasKw(c, 'flying'));
        let n = 0;
        for (const c of flyers) { if (S_fdc_run.findCard(g, c.uid) && S_fdc_run.hasKw(c, 'flying')) { S_fdc_run.destroy(g, c); if (!S_fdc_run.findCard(g, c.uid) || S_fdc_run.locate(g, c.uid)?.zone !== 'battlefield') n++; } }
        if (n) S_fdc_run.addCounters(g, src, '+1/+1', n);
        S_fdc_run.log(g, `${srcName} destroys ${n} creature${n === 1 ? '' : 's'} with flying.`);
      });
      return true;
    }
}

export function h_fdc_run_readAheadLore(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = ctx.item.card ?? S_fdc_run.srcOf(g, ctx);
      if (!c || !S_fdc_run.def(c).saga) return true;
      const pick = ask<string>(key, { pid: me, kind: 'color', options: ['I', 'II', 'III'], text: `${srcName}: choose a chapter to start at (read ahead).` });
      const n = pick === 'III' ? 3 : pick === 'II' ? 2 : 1;
      once('x', () => {
        if (n > 1) (c.counters ??= {}).lore = n - 1;
        S_fdc_run.addCounters(g, c, 'lore', 1);
        S_fdc_run.log(g, `${S_fdc_run.nm(c)} starts at chapter ${['I', 'II', 'III'][n - 1]} (read ahead).`);
      });
      return true;
    }
}

export function h_fic_run_tidusMove(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const a = S_fic_run.tgt(g, ctx, 0), b = S_fic_run.tgt(g, ctx, 1);
      if (!a || !b) return true;
      const kinds = S_fic_run.kindsOn(a); if (!kinds.length) return true;
      const kind0 = kinds.length === 1 ? kinds[0] : (ask<string>(key, { pid: me, kind: 'pickstr', options: kinds, text: `Move which kind of counter from ${S_fic_run.nm(a)}?` }) as string) ?? kinds[0];
      const yes = ask<boolean>(key + ':may', { pid: me, kind: 'may', text: `Move a ${kind0} counter from ${S_fic_run.nm(a)} onto ${S_fic_run.nm(b)}?` });
      if (yes) once('tm', () => { S_fic_run.addCounters(g, a, kind0, -1); S_fic_run.addCounters(g, b, kind0, 1); S_fic_run.log(g, `${P.name} moves a ${kind0} counter.`); });
      return true;
    }
}

export function h_fic_run_tidusCheer(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Draw a card and proliferate?' });
      if (yes) { once('tc', () => { S_fic_run.draw(g, me, 1); }); S_fic_run.proliferateChoose(g, ctx, me, key + ':prolif'); }
      return true;
    }
}

export function h_fic_run_yunaSummon(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('ys', () => { (P as S_fic_run.Game['players'][number] & { yunaSummon?: number }).yunaSummon = g.turn; S_fic_run.log(g, `The next creature ${P.name} casts this turn enters with two additional +1/+1 counters.`); });
      return true;
    }
}

export function h_fic_run_yunaLegacy(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx); const t = S_fic_run.tgt(g, ctx);
      if (!ev || !t) return true;
      const nCtr = Object.values(ev.lastCtrs ?? ev.counters ?? {}).reduce((a, b) => a + b, 0);
      if (nCtr <= 0) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Put ${nCtr} +1/+1 counters on ${S_fic_run.nm(t)}?` });
      if (yes) once('yl', () => { S_fic_run.addCounters(g, t, '+1/+1', nCtr); S_fic_run.log(g, `${P.name} puts ${nCtr} +1/+1 counters on ${S_fic_run.nm(t)}.`); });
      return true;
    }
}

export function h_fic_run_grahaGates(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx); const x = ev ? S_fic_run.cmc(S_fic_run.def(ev)) : (ctx.item.event?.mv ?? 0);
      if (x < 0) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Pay ${x} life to create a Hero with ${x} +1/+1 counters?` });
      if (yes) once('gg', () => { S_fic_run.loseLife(g, me, x); const tok = S_fic_run.createToken(g, me, S_fic_run.HERO); if (x > 0) S_fic_run.addCounters(g, tok, '+1/+1', x); S_fic_run.log(g, `${P.name} creates a Hero with ${x} +1/+1 counters.`); });
      return true;
    }
}

export function h_fic_run_reaperSoul(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('rs', () => {
        let count = 0;
        for (const p of g.players) if (!p.lost && S_fic_run.lifeLostThisTurn(p, g)) count++;
        if (count && src) { S_fic_run.addCounters(g, src, 'soul', count); S_fic_run.log(g, `${srcName} gets ${count} soul counters.`); }
      });
      return true;
    }
}

export function h_fic_run_baneProgress(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('bp', () => {
        const ts = S_fic_run.bf(g).filter(c => (S_fic_run.isType(c, 'Artifact') || S_fic_run.isType(c, 'Enchantment')) && c !== src);
        let nD = 0; for (const c of ts) { S_fic_run.moveCard(g, c, 'graveyard'); nD++; }
        if (src && nD) S_fic_run.addCounters(g, src, '+1/+1', nD);
        S_fic_run.log(g, `${srcName} destroys ${nD} permanents.`);
      });
      return true;
    }
}

export function h_fic_run_supportX_supportN(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const k = kind === 'supportX' ? (ctx.item.card?.x ?? src?.x ?? S_fic_run.evX(ctx) ?? 0) : (n || 2);
      const cr = P.battlefield.filter(c => S_fic_run.isType(c, 'Creature'));
      const pick = cr.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: cr, min: 0, max: Math.min(2, cr.length), zone: 'battlefield', text: `Support ${k}: put ${k} +1/+1 counters distributed among up to two creatures.` }) : [];
      once('su', () => {
        const cs = cr.filter(x => pick.includes(x.uid)).slice(0, 2);
        if (cs.length === 1) S_fic_run.addCounters(g, cs[0], '+1/+1', k);
        else if (cs.length === 2) { S_fic_run.addCounters(g, cs[0], '+1/+1', Math.ceil(k / 2)); S_fic_run.addCounters(g, cs[1], '+1/+1', Math.floor(k / 2)); }
      });
      return true;
    }
}

export function h_fic_run_blitzGoal(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t) return true;
      once('bg', () => {
        (t as S_fic_run.Card & { pkw?: string[] }).pkw = [...((t as S_fic_run.Card & { pkw?: string[] }).pkw ?? []), "can't be blocked"];
        (t as S_fic_run.Card & { ficGoal?: number }).ficGoal = g.turn;
        (g.watch ??= []).push({ ev: 'combatDamagePlayer', controller: me, sourceId: t.id, sourceUid: t.uid, label: 'draw for each kind of counter', effects: [{ op: 'script', kind: 'blitzGoalDraw' } as S_fic_run.Effect], until: 'eot', by: me } as never);
        S_fic_run.log(g, `${S_fic_run.nm(t)} can't be blocked this turn and draws for counters on combat damage.`);
      });
      return true;
    }
}

export function h_fic_run_blitzGoalDraw(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx) ?? src; if (!ev) return true;
      const nK = S_fic_run.kindsOn(ev).length; if (nK) once('bgd', () => S_fic_run.draw(g, me, nK));
      return true;
    }
}

export function h_fic_run_conformerAtk(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); const atk = src; if (!t || !atk) return true;
      once('co', () => {
        t.tapped = true;
        const diff = S_fic_run.power(g, t) - S_fic_run.power(g, atk);
        if (diff > 0) { S_fic_run.addCounters(g, atk, '+1/+1', diff); S_fic_run.log(g, `${S_fic_run.nm(atk)} gets ${diff} +1/+1 counters.`); }
      });
      return true;
    }
}

export function h_fic_run_forgeHeroes(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t || t.enteredTurn !== g.turn) return true;
      once('fh', () => {
        if (S_fic_run.isType(t, 'Creature')) S_fic_run.addCounters(g, t, '+1/+1', 1);
        if (S_fic_run.isType(t, 'Planeswalker')) S_fic_run.addCounters(g, t, 'loyalty', 1);
      });
      return true;
    }
}

export function h_fic_run_gattaPrevent(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t) return true;
      once('ga', () => { (t as S_fic_run.Card & { preventToCtr?: number }).preventToCtr = g.turn; S_fic_run.log(g, `Damage that would be dealt to ${S_fic_run.nm(t)} this turn is prevented, and that many +1/+1 counters are put on it.`); });
      return true;
    }
}

export function h_fic_run_patronDraw(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx);
      if (ev && ev.owner !== me && !P.battlefield.includes(ev)) once('pd', () => S_fic_run.draw(g, me, 1));
      return true;
    }
}

export function h_fic_run_broodmoth(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx); if (!ev || ev.token) return true;
      once('br', () => { const own = ev.owner; S_fic_run.moveCard(g, ev, 'battlefield', { ctl: own }); S_fic_run.addCounters(g, ev, 'flying', 1); S_fic_run.log(g, `${S_fic_run.nm(ev)} returns with a flying counter.`); });
      return true;
    }
}

export function h_fic_run_seymourBoost(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t || !src) return true;
      once('sb', () => { S_fic_run.addCounters(g, t, '+1/+1', S_fic_run.power(g, src)); });
      return true;
    }
}

export function h_fic_run_seymourMonstrosity(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src || src.monstrous) return true;
      const x = P.battlefield.filter(c => S_fic_run.isType(c, 'Creature')).reduce((s, c) => s + Object.values(c.counters ?? {}).reduce((a, b) => a + b, 0), 0);
      once('sm', () => { if (x > 0) S_fic_run.addCounters(g, src, '+1/+1', x); src.monstrous = true; S_fic_run.log(g, `${srcName} becomes monstrous.`); });
      return true;
    }
}

export function h_fic_run_mogDance(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('md', () => {
        const discarded: S_fic_run.Card[] = [];
        for (const p of g.players) if (!p.lost && p.hand.length) {
          const yes = ask<boolean>(key + ':' + p.id, { pid: p.id, kind: 'may', text: 'Discard a card, then draw a card?' });
          if (yes) {
            const pick = ask<number[]>(key + ':d' + p.id, { pid: p.id, kind: 'pick', cards: p.hand, min: 1, max: 1, zone: 'hand', text: 'Discard a card.' });
            const c = p.hand.find(x => pick.includes(x.uid));
            if (c) { p.hand = p.hand.filter(x => x !== c); S_fic_run.putInGy(g, c, 'hand'); discarded.push(c); S_fic_run.draw(g, p.id, 1); }
          }
        }
        if (discarded.some(c => S_fic_run.isType(c, 'Creature'))) S_fic_run.createToken(g, me, { name: 'Moogle', p: 1, t: 2, colors: ['W'], types: ['Creature'], sub: ['Moogle'], kws: ['lifelink'] });
        if (discarded.some(c => !S_fic_run.isType(c, 'Creature'))) for (const c of P.battlefield.filter(x => (S_fic_run.def(x).sub ?? []).includes('Moogle'))) S_fic_run.addCounters(g, c, '+1/+1', 1);
      });
      return true;
    }
}

export function h_fic_run_moveCtr(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const a = S_fic_run.tgt(g, ctx, 0), b = S_fic_run.tgt(g, ctx, 1); if (!a || !b) return true;
      const kinds = S_fic_run.kindsOn(a); if (!kinds.length) return true;
      const kind0 = kinds.length === 1 ? kinds[0] : (ask<string>(key, { pid: me, kind: 'pickstr', options: kinds, text: 'Move which kind of counter?' }) as string) ?? kinds[0];
      once('mc', () => { S_fic_run.addCounters(g, a, kind0, -1); S_fic_run.addCounters(g, b, kind0, 1); });
      return true;
    }
}

export function h_fic_run_moveAnyCtrs(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const a = S_fic_run.tgt(g, ctx, 0), b = S_fic_run.tgt(g, ctx, 1); if (!a || !b) return true;
      once('ma', () => { for (const k of S_fic_run.kindsOn(a)) { const n0 = a.counters![k]; S_fic_run.addCounters(g, a, k, -n0); S_fic_run.addCounters(g, b, k, n0); } });
      return true;
    }
}

export function h_fic_run_oakaDraw(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const perms = P.battlefield.filter(c => !S_fic_run.isType(c, 'Land') && S_fic_run.kindsOn(c).length);
      if (!perms.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: perms, min: 1, max: 1, zone: 'battlefield', text: 'Remove a counter from a nonland permanent you control.' });
      const c = perms.find(x => pick.includes(x.uid)); if (!c) return true;
      const kinds = S_fic_run.kindsOn(c); const k0 = kinds[0];
      once('oa', () => { S_fic_run.addCounters(g, c, k0, -1); S_fic_run.draw(g, me, 1); });
      return true;
    }
}

export function h_fic_run_resDefMove(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx); const t = S_fic_run.tgt(g, ctx);
      const ctrs = ev?.lastCtrs; if (!ev || !t || !ctrs || !Object.values(ctrs).some(n => n > 0)) return true;
      once('rd', () => { for (const [k, n0] of Object.entries(ctrs)) if (n0 > 0) S_fic_run.addCounters(g, t, k, n0); });
      return true;
    }
}

export function h_fic_run_rikkuUnblock(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx); if (!ev) return true;
      once('ru', () => { (ev as S_fic_run.Card & { pkw?: string[] }).pkw = [...((ev as S_fic_run.Card & { pkw?: string[] }).pkw ?? []), "can't be blocked"]; });
      return true;
    }
}

export function h_fic_run_shelinda(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx); if (!ev || !src) return true;
      once('sh', () => { S_fic_run.addCounters(g, S_fic_run.power(g, ev) < S_fic_run.power(g, src) ? ev : src, '+1/+1', 1); });
      return true;
    }
}

export function h_fic_run_siegfriedCtrs(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src) return true;
      once('si', () => { const nC = P.graveyard.filter(c => S_fic_run.isType(c, 'Creature')).length; if (nC) S_fic_run.addCounters(g, src, '+1/+1', 2 * nC); });
      return true;
    }
}

export function h_fic_run_sinDies(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx) ?? src; const t = S_fic_run.tgt(g, ctx);
      once('sd', () => {
        if (ev && t) for (const [k, n0] of Object.entries(ev.lastCtrs ?? ev.counters ?? {})) if (n0 > 0) S_fic_run.addCounters(g, t, k, n0);
        if (ev) { const loc = S_fic_run.locate(g, ev.uid); if (loc) { const q = g.players[ev.owner]; if (q.graveyard.includes(ev)) { q.graveyard = q.graveyard.filter(x => x !== ev); q.library.push(ev); S_fic_run.shuffle(g, q.library); } } }
      });
      return true;
    }
}

export function h_fic_run_soldierP1(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const sols = P.battlefield.filter(c => (S_fic_run.def(c).sub ?? []).includes('Soldier'));
      const pick = sols.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: sols, min: 0, max: Math.min(2, sols.length), zone: 'battlefield', text: 'Put a +1/+1 counter on each of up to two Soldiers.' }) : [];
      once('so', () => { for (const c of sols.filter(x => pick.includes(x.uid))) S_fic_run.addCounters(g, c, '+1/+1', 1); });
      return true;
    }
}

export function h_fic_run_magusSisters(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const mode = Math.floor(Math.random() * 3);
      once('ms', () => {
        const t0 = S_fic_run.tgt(g, ctx, 0), t1 = S_fic_run.tgt(g, ctx, 1);
        if (mode === 0 && t0) { S_fic_run.addCounters(g, t0, '+1/+1', 3); S_fic_run.log(g, 'Combine powers!'); }
        else if (mode === 1 && t0) { S_fic_run.addCounters(g, t0, 'shield', 1); P.life += 3; S_fic_run.log(g, 'Defense! You gain 3 life.'); }
        else if (mode === 2 && t1 && src) { S_fic_run.dealDamage(g, src.id, src, { card: t1 }, S_fic_run.power(g, src)); S_fic_run.dealDamage(g, t1.id, t1, { card: src }, S_fic_run.power(g, t1)); S_fic_run.log(g, 'Fight!'); }
        else S_fic_run.log(g, `Magus Sisters mode ${mode} has no legal target.`);
      });
      return true;
    }
}

export function h_fic_run_summonerSend(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = S_fic_run.tgt(g, ctx); if (!c) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Exile ${S_fic_run.nm(c)} and create a Spirit?` });
      if (yes) once('ss', () => { S_fic_run.exileCard(g, c); const tok = S_fic_run.createToken(g, me, S_fic_run.SPIRIT); if (S_fic_run.cmc(S_fic_run.def(c)) >= 4) S_fic_run.addCounters(g, tok, '+1/+1', 1); });
      return true;
    }
}

export function h_fic_run_togetherWatch(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t) return true;
      once('tw', () => { (t as S_fic_run.Card & { retHandIfDies?: number }).retHandIfDies = g.turn; S_fic_run.log(g, `When ${S_fic_run.nm(t)} dies this turn, return it to its owner's hand.`); });
      return true;
    }
}

export function h_fic_run_tromellProlif(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const x = P.battlefield.filter(c => S_fic_run.isType(c, 'Creature') && !c.token && c.enteredTurn === g.turn).length;
      once('tp2', () => {
        for (let i = 0; i < x; i++) S_fic_run.proliferateChoose(g, ctx, me, `${key}:prolif${i}`);
      });
      return true;
    }
}

export function h_fic_run_zackPass(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); const z = S_fic_run.evC(ctx) ?? src;
      once('zp', () => {
        if (z && t) {
          for (const [k, n0] of Object.entries(z.lastCtrs ?? z.counters ?? {})) if (n0 > 0) S_fic_run.addCounters(g, t, k, n0);
          const eq = S_fic_run.bf(g).find(c => c.attachedTo === z.uid && (S_fic_run.def(c).sub ?? []).includes('Equipment')) ?? g.players.flatMap(p => [...p.graveyard, ...p.battlefield]).find(c => (c as S_fic_run.Card).attachedTo === z.uid);
          // equipment attached to Zack should still be on BF with attachedTo
          const eqs = S_fic_run.bf(g).filter(c => (S_fic_run.def(c).sub ?? []).includes('Equipment') && (c.attachedTo === z.uid ));
          const eq0 = eqs[0]; if (eq0) { eq0.attachedTo = t.uid; S_fic_run.log(g, `${S_fic_run.nm(eq0)} attaches to ${S_fic_run.nm(t)}.`); }
        }
      });
      return true;
    }
}

export function h_soc_leftovers_run_nilsCounters(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('nc', () => {
        for (const q of S_soc_leftovers_run.alive(g)) {
          const cr = q.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature'));
          if (!cr.length) continue;
          const a = ask<number[]>(key + ':' + q.id, { pid: me, kind: 'pick', cards: cr, min: 0, max: 1, zone: 'battlefield', text: `Put a +1/+1 counter on a creature ${q.name} controls?` });
          const c = cr.find(x => a.includes(x.uid));
          if (c) S_soc_leftovers_run.addCounters(g, c, '+1/+1', 1);
        }
      });
      return true;
    }
}

export function h_soc_leftovers_run_breena(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const vs = ctx.item.event?.vs; const atk = ctx.item.event?.player;
      if (vs === undefined || atk === undefined) return true;
      const other = S_soc_leftovers_run.opponents(g, me).filter(q => q.id !== vs);
      if (!other.length || g.players[vs].life <= Math.max(...other.map(q => q.life))) return true;
      once('br', () => {
        S_soc_leftovers_run.draw(g, atk, 1);
        const cr = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature'));
        if (cr.length) {
          const a = cr.length === 1 ? [cr[0].uid] : ask<number[]>(key, { pid: me, kind: 'pick', cards: cr, min: 1, max: 1, zone: 'battlefield', text: 'Put two +1/+1 counters on a creature you control.' });
          const c = cr.find(x => a.includes(x.uid)); if (c) S_soc_leftovers_run.addCounters(g, c, '+1/+1', 2);
        }
      });
      return true;
    }
}

export function h_soc_leftovers_run_shadrix(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('sx', () => {
        const modes = ask<number[]>(key, { pid: me, kind: 'pick', cards: [], min: 2, max: 2, text: 'Choose two: Inkling; draw and lose 1; +1/+1 counters. Pick two different players.', options: ['inkling', 'draw', 'counters'] }) as unknown as number[];
        // fallback: first two modes on me and an opponent
        const pls = S_soc_leftovers_run.alive(g);
        const p0 = ask<number[]>(key + ':p0', { pid: me, kind: 'pick', cards: [], min: 1, max: 1, text: 'First mode: choose a player.', options: pls.map(q => q.name) }) as unknown as number[];
        void modes; void p0;
        // Simple exact-enough: you get an Inkling, a chosen opponent draws and loses 1
        S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.INKLING);
        const opp = S_soc_leftovers_run.opponents(g, me)[0];
        if (opp) { S_soc_leftovers_run.draw(g, opp.id, 1); S_soc_leftovers_run.loseLife(g, opp.id, 1); }
        S_soc_leftovers_run.log(g, `${P.name} chooses two Shadrix modes.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_finalActCounters(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('fac', () => {
        for (const o of S_soc_leftovers_run.opponents(g, me)) {
          o.poison = 0;
          for (const c of o.battlefield) c.counters = {};
        }
        S_soc_leftovers_run.log(g, `Each opponent loses all counters.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_spiritResilience(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      if (!src) return true;
      once('sr', () => {
        S_soc_leftovers_run.addCounters(g, src, '+1/+1', 1);
        S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(src)} gets a +1/+1 counter.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_aoLook(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('ao', () => {
        const top = S_soc_leftovers_run.popTop(P, 7);
        const ok = top.filter(c => S_soc_leftovers_run.isPermanentCard(S_soc_leftovers_run.def(c)) && !S_soc_leftovers_run.isType(c, 'Land') && S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)) <= 4);
        const pick = ok.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: ok, min: 0, max: ok.length, zone: 'library', text: 'Put any number of nonland permanents with total mana value 4 or less onto the battlefield.' }) : [];
        const chosen: S_soc_leftovers_run.Card[] = []; let mv = 0;
        for (const u of pick) { const c = ok.find(x => x.uid === u); if (c && mv + S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)) <= 4) { chosen.push(c); mv += S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)); } }
        for (const c of chosen) S_soc_leftovers_run.enter(g, c, me);
        S_soc_leftovers_run.bottomRandom(P, top.filter(c => !chosen.includes(c)));
      });
      return true;
    }
}

export function h_soc_leftovers_run_aoCounters(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('aoc', () => { for (const c of P.battlefield) if (S_soc_leftovers_run.isType(c, 'Creature') || S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(c)).includes('Vehicle')) S_soc_leftovers_run.addCounters(g, c, '+1/+1', 2); });
      return true;
    }
}

export function h_soc_leftovers_run_nexusMove(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const a = S_soc_leftovers_run.tgt(g, ctx, 0); const b = S_soc_leftovers_run.tgt(g, ctx, 1);
      if (a && b) once('nm', () => {
        const ctrs = { ...a.counters };
        a.counters = {};
        for (const [k, v] of Object.entries(ctrs)) if (v) S_soc_leftovers_run.addCounters(g, b, k, v);
      });
      return true;
    }
}

export function h_soc_leftovers_run_nexusDraw(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const a = S_soc_leftovers_run.tgt(g, ctx); if (!a) return true;
      once('nd', () => {
        const n = Object.values(a.counters ?? {}).reduce((s, v) => s + v, 0);
        a.counters = {}; if (n) S_soc_leftovers_run.draw(g, me, n);
      });
      return true;
    }
}

export function h_soc_leftovers_run_ingenious(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      if (!src || S_soc_leftovers_run.ctr(src, '+1/+1') < 1) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Remove a +1/+1 counter from Ingenious Prodigy to draw a card?' });
      if (yes) once('ig', () => { S_soc_leftovers_run.addCounters(g, src, '+1/+1', -1); S_soc_leftovers_run.draw(g, me, 1); });
      return true;
    }
}

export function h_soc_leftovers_run_zimoneHyp(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('zh', () => {
        const cr = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature'));
        if (cr.length) {
          const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cr, min: 0, max: 1, zone: 'battlefield', text: 'You may put a +1/+1 counter on a creature.' });
          const c = cr.find(x => a.includes(x.uid)); if (c) S_soc_leftovers_run.addCounters(g, c, '+1/+1', 1);
        }
        const odd = ask<boolean>(key + ':oe', { pid: me, kind: 'may', text: 'Choose odd? (No = even)' });
        for (const q of g.players) for (const c of [...q.battlefield]) if (S_soc_leftovers_run.isType(c, 'Creature') && (S_soc_leftovers_run.power(g, c) % 2 === 1) === odd) S_soc_leftovers_run.moveCard(g, c, 'hand');
      });
      return true;
    }
}

export function h_soc_leftovers_run_forgottenAnc(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      if (!src) return true;
      const n = S_soc_leftovers_run.ctr(src, '+1/+1'); if (!n) return true;
      once('fa2', () => {
        const others = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') && c !== src);
        if (!others.length) return;
        // move all to first other for AI simplicity; humans can pick via repeated asks — move n optional
        const move = ask<number[]>(key, { pid: me, kind: 'pick', cards: others, min: 0, max: 1, zone: 'battlefield', text: `Move any number of +1/+1 counters (${n}) onto another creature?` });
        const t = others.find(c => move.includes(c.uid));
        if (t) { S_soc_leftovers_run.addCounters(g, src, '+1/+1', -n); S_soc_leftovers_run.addCounters(g, t, '+1/+1', n); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_silkguard(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('sg', () => {
        for (const c of P.battlefield) {
          const mod = Object.values(c.counters ?? {}).some(n => n > 0) || g.players.some(q => q.battlefield.some(x => x.attachedTo === c.uid && (S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(x)).includes('Equipment') || (S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(x)).includes('Aura') && x.owner === me))));
          if (S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(c)).includes('Aura') || S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(c)).includes('Equipment') || (S_soc_leftovers_run.isType(c, 'Creature') && mod)) (c.skw ??= []).push('hexproof');
        }
        S_soc_leftovers_run.log(g, `Auras, Equipment, and modified creatures you control gain hexproof until end of turn.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_groveBounty(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('gb', () => {
        const x = S_soc_leftovers_run.evX(ctx);
        const ts = (ctx.item.targets ?? []).map(t => t?.card !== undefined ? S_soc_leftovers_run.findCard(g, t.card) : undefined).filter((c): c is S_soc_leftovers_run.Card => !!c);
        let left = x;
        for (const c of ts) { const n = ts.length === 1 ? left : 1; S_soc_leftovers_run.addCounters(g, c, '+1/+1', Math.min(n, left)); left -= Math.min(n, left); }
        if (left && ts[0]) S_soc_leftovers_run.addCounters(g, ts[0], '+1/+1', left);
      });
      return true;
    }
}

export function h_soc_leftovers_run_oversimplify(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('os', () => {
        const pow: Record<number, number> = {};
        for (const q of g.players) {
          pow[q.id] = 0;
          for (const c of [...q.battlefield]) if (S_soc_leftovers_run.isType(c, 'Creature')) { pow[q.id] += S_soc_leftovers_run.power(g, c); S_soc_leftovers_run.exileCard(g, c); }
        }
        for (const q of S_soc_leftovers_run.alive(g)) { const tok = S_soc_leftovers_run.createToken(g, q.id, S_soc_leftovers_run.FRACTAL); if (pow[q.id]) S_soc_leftovers_run.addCounters(g, tok, '+1/+1', pow[q.id]); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_zimonePrimo(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const lands = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Land'));
      const entered = lands.some(c => c.enteredTurn === g.turn);
      const prime = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
      if (entered && prime(lands.length)) once('zp', () => {
        const tok = S_soc_leftovers_run.createToken(g, me, { name: 'Primo, the Indivisible', p: 0, t: 0, colors: ['G', 'U'], types: ['Creature'], sub: ['Fractal'], legendary: true });
        S_soc_leftovers_run.addCounters(g, tok, '+1/+1', lands.length);
        S_soc_leftovers_run.log(g, `${P.name} creates Primo, the Indivisible with ${lands.length} +1/+1 counters.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_oranRief(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('or', () => { for (const c of P.battlefield) if (S_soc_leftovers_run.isType(c, 'Creature') && S_soc_leftovers_run.def(c).colors.includes('G') && c.enteredTurn === g.turn) S_soc_leftovers_run.addCounters(g, c, '+1/+1', 1); });
      return true;
    }
}

export function h_frc_remTime(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const s = S_frc.findCard(g, ctx.item.sourceUid); if (!s || !(s.counters?.time ?? 0)) return true;
      once('t', () => { const n = (s.counters!.time ?? 1) - 1; s.counters!.time = Math.max(0, n); S_frc.log(g, `A time counter is removed from ${S_frc.def(s).name} (${s.counters!.time} left).`); });
      return true;
    }
}

export function h_frc_tamiyoStun(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      if (g.monarch !== me) return true;
      once('s', () => { for (const c of g.players.flatMap(p => p.battlefield).filter(c => c.hitVs === me)) { c.tapped = true; S_frc.addCounters(g, c, 'stun', 1); S_frc.log(g, `${S_frc.def(c).name} is tapped and gets a stun counter.`); } });
      return true;
    }
}

export function h_trek_scotty(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const cands = P.hand.filter(c => S_trek.isType(c, 'Creature') || S_trek.isTypeOrSub(S_trek.def(c), 'Spacecraft'));
      if (!cands.length) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'hand', text: `${srcName}: you may put a creature or Spacecraft card from your hand onto the battlefield.` });
      const c = cands.find(x => x.uid === a[0]);
      if (!c) return true;
      const x = S_trek.uniqLands(g, me);
      once('p', () => {
        P.hand = P.hand.filter(x => x !== c);
        S_trek.enter(g, c, me, {});
        if (S_trek.findCard(g, c.uid)) {
          if (S_trek.isType(c, 'Creature') && x > 0) S_trek.addCounters(g, c, '+1/+1', x);
          if (S_trek.isTypeOrSub(S_trek.def(c), 'Spacecraft') && x > 0) S_trek.addCounters(g, c, 'charge', x);
        }
        S_trek.log(g, `${P.name} puts ${S_trek.nm(c)} onto the battlefield${x ? ` with ${x} additional counters` : ''}.`);
      });
      return true;
    }
}

export function h_trek_chronoEscape(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('x', () => {
        const al = g.players.filter(q => !q.lost);
        const until = g.turn + al.length - 1;
        for (const q of al) if (q.id !== me) (q.noAtkVs ??= []).push({ pid: me, t: until });
        const c = ctx.item.card;
        if (c) {
          const loc = S_trek.locate(g, c.uid);
          if (loc && loc.zone !== 'exile') {
            S_trek.moveCard(g, c, 'exile', { quiet: true });
          }
          const ex = g.players[c.owner].exile.find(x => x.uid === c.uid) ?? (g.players[me].exile.find(x => x.uid === c.uid));
          if (ex) { ex.suspended = true; (ex.counters ??= {}).time = 3; S_trek.log(g, `${S_trek.nm(ex)} is exiled with three time counters.`); }
        }
        S_trek.log(g, `Until ${P.name}'s next turn, creatures can't attack them.`);
      });
      return true;
    }
}

export function h_trek_conquest(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      if (src) S_trek.addCounters(g, src, 'quest', 1);
      const n = (src && (src.counters?.quest ?? 0) >= 6) ? 2 : 1;
      once('t', () => { for (let i = 0; i < n; i++) S_trek.createToken(g, me, S_trek.BORG); S_trek.log(g, `${P.name} creates ${n} Borg token${n > 1 ? 's' : ''}.`); });
      return true;
    }
}

export function h_trek_harryKim(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const ev = ctx.item.evCard; if (!ev || !src) return true;
      if (S_trek.power(g, ev) > S_trek.power(g, src)) S_trek.addCounters(g, src, '+1/+1', 1);
      return true;
    }
}

export function h_trek_harryRem(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const cs = P.battlefield.filter(c => S_trek.isType(c, 'Creature') && (c.counters?.['+1/+1'] ?? 0) > 0);
      const total = cs.reduce((s, c) => s + (c.counters?.['+1/+1'] ?? 0), 0);
      if (total < 2) return true;
      // pick cards, then we'll remove 2 counters preferring spread chosen by player (auto: from largest)
      once('r', () => {
        let need = 2;
        const ordered = [...cs].sort((a, b) => (b.counters?.['+1/+1'] ?? 0) - (a.counters?.['+1/+1'] ?? 0));
        for (const c of ordered) {
          if (need <= 0) break;
          const take = Math.min(need, c.counters!['+1/+1']!);
          S_trek.addCounters(g, c, '+1/+1', -take);
          need -= take;
        }
      });
      return true;
    }
}

export function h_trek_guinan(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const cs = P.battlefield.filter(c => S_trek.isType(c, 'Creature') && c.enteredTurn === g.turn);
      once('c', () => {
        for (const c of cs) S_trek.addCounters(g, c, '+1/+1', 1);
        if (cs.length >= 2) S_trek.draw(g, me, 1);
        if (cs.length) S_trek.log(g, `${P.name} puts a +1/+1 counter on ${cs.length} creature${cs.length > 1 ? 's' : ''}${cs.length >= 2 ? ' and draws a card' : ''}.`);
      });
      return true;
    }
}

export function h_soc_prepIfPow(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const t = ctx.item.targets?.[0]?.card !== undefined ? S_soc.findCard(g, ctx.item.targets[0].card!) : undefined;
      const need = typeof e.n === 'number' ? e.n : 7;
      if (t && src && S_soc.power(g, t) >= need) { src.prepared = true; S_soc.log(g, `${S_soc.nm(src)} becomes prepared.`); }
      return true;
    }
}

export function h_soc_excavaReturn(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const t = ctx.item.targets?.[0]?.card !== undefined ? S_soc.locate(g, ctx.item.targets[0].card!) : undefined;
      if (!t || t.zone !== 'graveyard') return true;
      // skip Auras
      if ((S_soc.def(t.c).sub ?? []).includes('Aura') && S_soc.isType(t.c, 'Enchantment') && !S_soc.isType(t.c, 'Creature') && !S_soc.isType(t.c, 'Artifact')) return true;
      once('exr', () => {
        S_soc.moveCard(g, t.c, 'battlefield', { ctl: me });
        S_soc.addCounters(g, t.c, 'finality', 1);
        t.c.addSub = [...(t.c.addSub ?? []), 'Spirit'];
        t.c.anim = { p: 1, t: 1, kw: ['flying'], perm: true, ts: t.c.ts };
        S_soc.log(g, `${S_soc.nm(t.c)} returns as a 1/1 Spirit with flying and a finality counter.`);
      });
      return true;
    }
}

export function h_soc_primoFractal(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      // event amount is damage; only count base-power-0 creatures you control in this batch
      const n = ctx.item.event?.amount ?? 0;
      if (n <= 0) return true;
      once('pf', () => {
        const tok = S_soc.createToken(g, me, { name: 'Fractal', p: 0, t: 0, colors: ['G', 'U'], types: ['Creature'], sub: ['Fractal'] });
        S_soc.addCounters(g, tok, '+1/+1', n);
        S_soc.log(g, `${P.name} creates a Fractal with ${n} +1/+1 counter(s).`);
      });
      return true;
    }
}

export function h_soc_chirographyP1(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      if ((src?.classLvl ?? 1) < 2) return true;
      const t = ctx.item.targets?.[0]?.card !== undefined ? S_soc.findCard(g, ctx.item.targets[0].card!) : undefined;
      if (t) once('c1', () => { S_soc.addCounters(g, t, '+1/+1', 1); S_soc.log(g, `${S_soc.nm(t)} gets a +1/+1 counter.`); });
      return true;
    }
}

export function h_soc_chirographyInk(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      if ((src?.classLvl ?? 1) < 3) return true;
      once('c3', () => { S_soc.createToken(g, me, { name: 'Inkling', p: 2, t: 1, colors: ['W', 'B'], types: ['Creature'], sub: ['Inkling'], kws: ['flying'] }); S_soc.log(g, `${P.name} creates an Inkling.`); });
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "tribute": h_b3_run_tribute,
  "earthCrystal": h_b3_run_earthCrystal,
  "doubleSelf": h_b3_run_doubleSelf,
  "bloodchief": h_b3_run_bloodchief,
  "etaliPoison": h_b3_run_etaliPoison,
  "bristly": h_b3_run_bristly,
  "krenko": h_b3_run_krenko,
});
registerHandlers('b4-run', {
  "raidCtrs": h_b4_run_raidCtrs,
  "seasonCounter": h_b4_run_seasonCounter,
  "seasonDestroy": h_b4_run_seasonDestroy,
  "kalonianDouble": h_b4_run_kalonianDouble,
  "awbo": h_b4_run_awbo,
  "giftViper": h_b4_run_giftViper,
  "contagionEtb": h_b4_run_contagionEtb,
  "mutational": h_b4_run_mutational,
  "darknessReturn": h_b4_run_darknessReturn,
  "merenExp": h_b4_run_merenExp,
  "merenEnd": h_b4_run_merenEnd,
  "darkDepthsTrig": h_b4_run_darkDepthsTrig,
  "alexiosUpkeep": h_b4_run_alexiosUpkeep,
});
registerHandlers('b4e-run', {
  "retTap": h_b4e_run_retTap_retTapP1,
  "retTapP1": h_b4e_run_retTap_retTapP1,
});
registerHandlers('b4f-run', {
  "slasherDies": h_b4f_run_slasherDies,
  "wanEtb": h_b4f_run_wanEtb,
  "wanSearch": h_b4f_run_wanSearch,
  "phelia": h_b4f_run_phelia,
  "pheliaRet": h_b4f_run_pheliaRet,
  "guide": h_b4f_run_guide,
  "longRiver": h_b4f_run_longRiver,
  "rebuff": h_b4f_run_rebuff_siren,
  "siren": h_b4f_run_rebuff_siren,
  "spymaster": h_b4f_run_spymaster,
});
registerHandlers('b4g-run', {
  "parting": h_b4g_run_parting,
  "partingRet": h_b4g_run_partingRet,
  "brassEtb": h_b4g_run_brassEtb,
  "brassEnd": h_b4g_run_brassEnd,
  "reprRing": h_b4g_run_reprRing,
  "steamkin": h_b4g_run_steamkin,
  "truthJustice": h_b4g_run_truthJustice,
  "soulherder": h_b4g_run_soulherder,
  "soulBlink": h_b4g_run_soulBlink,
  "proft": h_b4g_run_proft,
  "barad": h_b4g_run_barad,
  "gala": h_b4g_run_gala,
  "obnix": h_b4g_run_obnix,
  "tyrite": h_b4g_run_tyrite,
  "wave": h_b4g_run_wave,
  "fenrir2": h_b4g_run_fenrir2,
  "fenrir3": h_b4g_run_fenrir3,
});
registerHandlers('p4b-run', {
  "airbendTargets": h_p4b_run_airbendTargets,
  "expIfLeft": h_p4b_run_expIfLeft,
  "allyPerExp": h_p4b_run_allyPerExp,
});
registerHandlers('ecc-run', {
  "eventideShadow": h_ecc_run_eventideShadow,
  "aberrantReturn": h_ecc_run_aberrantReturn,
  "oftNabbed": h_ecc_run_oftNabbed,
  "oftNabbedDies": h_ecc_run_oftNabbedDies,
  "duskUrchins": h_ecc_run_duskUrchins,
  "glissaRemC": h_ecc_run_glissaRemC,
});
registerHandlers('eoc-run', {
  "inspiritCtr": h_eoc_run_inspiritCtr,
  "tekuthalInd": h_eoc_run_tekuthalInd,
  "ripplesPhase": h_eoc_run_ripplesPhase,
  "deepglow": h_eoc_run_deepglow,
  "gavelEquip": h_eoc_run_gavelEquip,
});
registerHandlers('fdc-run', {
  "mazeTome": h_fdc_run_mazeTome,
  "hammerStun": h_fdc_run_hammerStun,
  "razorlash": h_fdc_run_razorlash,
  "sarkhanBehold": h_fdc_run_sarkhanBehold,
  "sarkhanDragon": h_fdc_run_sarkhanDragon,
  "whiptongue": h_fdc_run_whiptongue,
  "readAheadLore": h_fdc_run_readAheadLore,
});
registerHandlers('fic-run', {
  "tidusMove": h_fic_run_tidusMove,
  "tidusCheer": h_fic_run_tidusCheer,
  "yunaSummon": h_fic_run_yunaSummon,
  "yunaLegacy": h_fic_run_yunaLegacy,
  "grahaGates": h_fic_run_grahaGates,
  "reaperSoul": h_fic_run_reaperSoul,
  "baneProgress": h_fic_run_baneProgress,
  "supportX": h_fic_run_supportX_supportN,
  "supportN": h_fic_run_supportX_supportN,
  "blitzGoal": h_fic_run_blitzGoal,
  "blitzGoalDraw": h_fic_run_blitzGoalDraw,
  "conformerAtk": h_fic_run_conformerAtk,
  "forgeHeroes": h_fic_run_forgeHeroes,
  "gattaPrevent": h_fic_run_gattaPrevent,
  "patronDraw": h_fic_run_patronDraw,
  "broodmoth": h_fic_run_broodmoth,
  "seymourBoost": h_fic_run_seymourBoost,
  "seymourMonstrosity": h_fic_run_seymourMonstrosity,
  "mogDance": h_fic_run_mogDance,
  "moveCtr": h_fic_run_moveCtr,
  "moveAnyCtrs": h_fic_run_moveAnyCtrs,
  "oakaDraw": h_fic_run_oakaDraw,
  "resDefMove": h_fic_run_resDefMove,
  "rikkuUnblock": h_fic_run_rikkuUnblock,
  "shelinda": h_fic_run_shelinda,
  "siegfriedCtrs": h_fic_run_siegfriedCtrs,
  "sinDies": h_fic_run_sinDies,
  "soldierP1": h_fic_run_soldierP1,
  "magusSisters": h_fic_run_magusSisters,
  "summonerSend": h_fic_run_summonerSend,
  "togetherWatch": h_fic_run_togetherWatch,
  "tromellProlif": h_fic_run_tromellProlif,
  "zackPass": h_fic_run_zackPass,
});
registerHandlers('soc-leftovers-run', {
  "nilsCounters": h_soc_leftovers_run_nilsCounters,
  "breena": h_soc_leftovers_run_breena,
  "shadrix": h_soc_leftovers_run_shadrix,
  "finalActCounters": h_soc_leftovers_run_finalActCounters,
  "spiritResilience": h_soc_leftovers_run_spiritResilience,
  "aoLook": h_soc_leftovers_run_aoLook,
  "aoCounters": h_soc_leftovers_run_aoCounters,
  "nexusMove": h_soc_leftovers_run_nexusMove,
  "nexusDraw": h_soc_leftovers_run_nexusDraw,
  "ingenious": h_soc_leftovers_run_ingenious,
  "zimoneHyp": h_soc_leftovers_run_zimoneHyp,
  "forgottenAnc": h_soc_leftovers_run_forgottenAnc,
  "silkguard": h_soc_leftovers_run_silkguard,
  "groveBounty": h_soc_leftovers_run_groveBounty,
  "oversimplify": h_soc_leftovers_run_oversimplify,
  "zimonePrimo": h_soc_leftovers_run_zimonePrimo,
  "oranRief": h_soc_leftovers_run_oranRief,
});
registerHandlers('frc', {
  "remTime": h_frc_remTime,
  "tamiyoStun": h_frc_tamiyoStun,
});
registerHandlers('trek', {
  "scotty": h_trek_scotty,
  "chronoEscape": h_trek_chronoEscape,
  "conquest": h_trek_conquest,
  "harryKim": h_trek_harryKim,
  "harryRem": h_trek_harryRem,
  "guinan": h_trek_guinan,
});
registerHandlers('soc', {
  "prepIfPow": h_soc_prepIfPow,
  "excavaReturn": h_soc_excavaReturn,
  "primoFractal": h_soc_primoFractal,
  "chirographyP1": h_soc_chirographyP1,
  "chirographyInk": h_soc_chirographyInk,
});
