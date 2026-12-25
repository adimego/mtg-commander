/** Hand-written card scripts and runtime bodies grouped by mechanic: graveyard (engine cleanup Phase 5a).
 *
 * Pure regrouping of the former batch-named modules (frc, trek, soc, fic, ecc, eoc, fdc, b3, b4, b4d-b4g, p3c, p3d, p4b).
 * Card entries are keyed by card name + exact normalized leftover line, as before, and every runtime kind string is unchanged.
 * Each block destructures the helpers of the module its entries came from (scripts/defs/*), so entry text is unchanged. */
import * as D_scripts from './defs/scripts';
import * as D_trek_scripts from './defs/trek-scripts';
import * as D_soc_leftovers from './defs/soc-leftovers';
import * as D_fic_scripts from './defs/fic-scripts';
import * as D_fic_leftovers from './defs/fic-leftovers';
import * as D_ecc_scripts from './defs/ecc-scripts';
import * as D_eoc_scripts from './defs/eoc-scripts';
import * as D_fdc_scripts from './defs/fdc-scripts';
import * as D_b3_scripts from './defs/b3-scripts';
import * as D_b4_scripts from './defs/b4-scripts';
import * as D_b4f_scripts from './defs/b4f-scripts';
import * as D_b4g_scripts from './defs/b4g-scripts';
import * as D_p3c_scripts from './defs/p3c-scripts';
import * as D_p3d_scripts from './defs/p3d-scripts';
import * as S_b3_run from './support/b3-run';
import * as S_b4_run from './support/b4-run';
import * as S_b4d_run from './support/b4d-run';
import * as S_b4f_run from './support/b4f-run';
import * as S_b4g_run from './support/b4g-run';
import * as S_p3c_run from './support/p3c-run';
import * as S_p3d_run from './support/p3d-run';
import * as S_ecc_run from './support/ecc-run';
import * as S_eoc_run from './support/eoc-run';
import * as S_fdc_run from './support/fdc-run';
import * as S_fic_run from './support/fic-run';
import * as S_soc_leftovers_run from './support/soc-leftovers-run';
import * as S_trek from './support/trek';

export const SCRIPTS_GRAVEYARD: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  'Flame On!': { 'put x +1/+1 counters on target creature, where x is the number of noncreature, nonland cards in your graveyard. it gains flying until end of turn': d => D_scripts.spell(d, [{ op: 'addC', who: 't0', kind: '+1/+1', n: { cards: 'graveyard', pl: 'you', f: { notTypes: ['Creature', 'Land'] } } }, { op: 'grant', who: 't0', kw: ['flying'] }], [{ who: 'perm', f: { types: ['Creature'] } }]) },
  'Loyal Retainers': { 'sacrifice ~: return target legendary creature card from your graveyard to the battlefield. activate only during your turn, before attackers are declared': d => { (d.abilities ??= []).push({ label: 'Return a legendary creature card', sac: true, cond: { k: 'yourTurnPreAtk' }, tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'], legendary: true } }], effects: [{ op: 'ret', who: 't0', dest: 'battlefield' }] }); } },
  'Moonstone, Harsh Mistress': { 'whenever you discard a card, you may exile that card from your graveyard. if you do, until the end of your next turn, you may play that card': d => D_scripts.trig(d, D_scripts.T('discard', [D_scripts.S('discExile', { until: 'yourNext' })], { pl: 'you', label: 'exile the discarded card; may play it' })) },
  'Containment Construct': { 'whenever you discard a card, you may exile that card from your graveyard. if you do, you may play that card this turn': d => D_scripts.trig(d, D_scripts.T('discard', [D_scripts.S('discExile')], { pl: 'you', label: 'exile the discarded card; may play it this turn' })) },
  'Endless Ranks of HYDRA': { 'whenever your commander enters or attacks, you may pay {1}{b}. if you do, return ~ from your graveyard to your hand': d => { const fx: D_scripts.Effect[] = [{ op: 'may', text: 'pay {1}{B} to return it to your hand', ifPaid: { generic: 1, B: 1 }, sub: [D_scripts.S('gySelf', { dest: 'hand' })] }]; D_scripts.trig(d, ...['etb', 'attacks'].map(ev => D_scripts.T(ev, fx, { subj: 'any', f: { cmdr: 'own' }, gy: true, label: 'pay {1}{B}: return from graveyard to hand' }))); } },
  "Doom's Time Platform": { "whenever you attack, exile target nonland card from your graveyard with two time counters on it. if it doesn't have suspend, it gains suspend": d => D_scripts.trig(d, D_scripts.T('youAttack', [D_scripts.S('suspendT0')], { pl: 'you', label: 'exile target nonland card from your graveyard with two time counters (suspend)', tslots: [{ who: 'card', zoneOwner: 'you', f: { notTypes: ['Land'] } }] })) },
  'Currency Converter': {
    'whenever you discard a card, you may exile that card from your graveyard': d => D_scripts.trig(d, D_scripts.T('discard', [D_scripts.S('ccExile')], { pl: 'you', subj: 'any', label: 'you may exile that card from your graveyard' })),
    "{t}: put a card exiled with ~ into its owner's graveyard. if it's a land card, create a treasure token. if it's a nonland card, create a 2/2 black rogue creature token": d => { (d.abilities ??= []).push({ label: 'Put a card exiled with it into its graveyard: Treasure (land) or 2/2 Rogue (nonland)', tap: true, effects: [D_scripts.S('ccUse')] } as never); },
  },
  'Syr Konrad, the Grim': { 'whenever another creature dies, or a creature card is put into a graveyard from anywhere other than the battlefield, or a creature card leaves your graveyard, ~ deals 1 damage to each opponent': d => D_scripts.trig(d,
    D_scripts.T('dies', [D_scripts.S('konrad')], { subj: 'other', f: { types: ['Creature'] }, label: '~ deals 1 damage to each opponent' }),
    D_scripts.T('enterGy', [D_scripts.S('konrad')], { f: { types: ['Creature'] }, label: '~ deals 1 damage to each opponent' }),
    D_scripts.T('leaveGy', [D_scripts.S('konrad')], { pl: 'you', f: { types: ['Creature'] }, label: '~ deals 1 damage to each opponent' })) },
  'Living Death': { 'each player exiles all creature cards from their graveyard, then sacrifices all creatures they control, then puts all cards they exiled this way onto the battlefield': d => D_scripts.spell(d, [D_scripts.S('livingDeath')]) },
  };
  })(),
  // from trek-scripts (8 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  'Ezri Dax, Newly Joined': { "you may have ~ enter as a copy of any creature card in your graveyard that was put there from the battlefield this turn, except her name is ~ and she's a legendary trill in addition to her other types": d => { d.asEnters = [D_trek_scripts.S('ezri')]; } },
  'Guardian Project': { "whenever a nontoken creature you control enters, if it doesn't have the same name as another creature you control or a creature card in your graveyard, draw a card": d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('guardian')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', nontoken: true }, label: 'Draw a card' })) },
  'S.S. Botany Bay': {
    '{t}: each opponent exiles a card from their graveyard. you may exile a card from your graveyard': d => D_trek_scripts.abil(d, { label: 'Each opponent exiles a card from their graveyard; you may too', tap: true, effects: [D_trek_scripts.S('botanyExile')] }),
    'whenever ~ deals combat damage to a player, return each creature card you own exiled with it to the battlefield': d => D_trek_scripts.trig(d, D_trek_scripts.T('combatDamagePlayer', [D_trek_scripts.S('botanyReturn')], { subj: 'self', label: 'Return exiled creatures' })),
  },
  'Satyr Wayfinder': { 'when ~ enters, reveal the top four cards of your library. you may put a land card from among them into your hand. put the rest into your graveyard': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [{ op: 'look', n: 4, take: 1, f: { types: ['Land'] }, dest: 'hand', rest: 'graveyard', text: 'land card' }], { subj: 'self', label: 'Look at the top four' })) },
  'Sins of the Father': { "iii — exile target player's graveyard. each opponent loses life equal to the number of creature cards exiled this way": d => D_trek_scripts.trig(d, D_trek_scripts.T('chapter', [D_trek_scripts.S('sins')], { subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'Chapter III', tslots: [{ who: 'player', harm: true }] })) },
  'Stonespeaker Crystal': { "{2}, {t}, sacrifice ~: exile any number of target players' graveyards. draw a card": d => D_trek_scripts.abil(d, { label: "Exile any number of players' graveyards; draw", mana: { generic: 2 }, tap: true, sac: true, tslots: [{ who: 'player', opt: true, harm: true, grp: 1 }, { who: 'player', opt: true, harm: true, grp: 1 }, { who: 'player', opt: true, harm: true, grp: 1 }, { who: 'player', opt: true, harm: true, grp: 1 }], effects: [D_trek_scripts.S('stonespeaker'), { op: 'draw', n: 1, pl: 'you' }] }) },
  'The Promise of Kahless': { 'you may sacrifice a klingon or warrior. if you do, return all other klingon and warrior creature cards from your graveyard to the battlefield': d => D_trek_scripts.spell(d, [{ op: 'may', text: 'sacrifice a Klingon or Warrior', sub: [{ op: 'sac', n: 1, pl: 'you', f: D_trek_scripts.TY_KW, text: 'Klingon or Warrior' }, D_trek_scripts.S('kahlessPromise')] }]) },
  'Voq, Torchbearer': { "choh'a' — you may have voq enter as a copy of a creature card in a graveyard, except he's a klingon spy in addition to his other types and has menace": d => { d.asEnters = [D_trek_scripts.S('voq')]; } },
  };
  })(),
  // from soc-leftovers (17 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Winds of Rath': {
    "destroy all creatures that aren't enchanted. they can't be regenerated": d => D_soc_leftovers.spell(d, [D_soc_leftovers.S('windsRath')]),
  },
  'Ghoulish Impetus': {
    'when enchanted creature dies, return ~ to the battlefield at the beginning of the next end step': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [{ op: 'delayRet', who: 'self', zone: 'graveyard' }], { subj: 'attached', label: 'return Impetus at end of turn' })),
  },
  'Animate Dead': {
    'enchant creature card in a graveyard': d => { d.aura = { who: 'card', zoneOwner: 'any', f: { types: ['Creature'] } }; },
    "when ~ enters, if it's on the battlefield, it loses \"enchant creature card in a graveyard\" and gains \"enchant creature put onto the battlefield with ~.\" return enchanted creature card to the battlefield under your control and attach ~ to it. when ~ leaves the battlefield, that creature's controller sacrifices it": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('animateDead')], { subj: 'self', label: 'return the enchanted card' }), D_soc_leftovers.T('ltb', [D_soc_leftovers.S('animateDeadLeave')], { subj: 'self', label: 'sacrifice the returned creature' })),
  },
  'Furygale Flocking': {
    '~ costs {1} less to cast for each instant and sorcery card in your graveyard': d => { d.selfCostLess = { n: 1, per: { cards: 'graveyard', pl: 'you', f: { anyType: ['Instant', 'Sorcery'] } } }; },
    'for each opponent, create two 3/3 blue and red elemental creature tokens with flying that attack that opponent this turn if able. they gain haste until end of turn': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('furygale')]),
  },
  'Nether Traitor': {
    'whenever another creature is put into your graveyard from the battlefield, you may pay {b}. if you do, return ~ from your graveyard to the battlefield': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [D_soc_leftovers.S('netherTraitor')], { subj: 'other', f: { types: ['Creature'] }, pl: 'you', gy: true, label: 'pay {B}: return' })),
  },
  'Witch of the Moors': {
    'at the beginning of your end step, if you gained life this turn, each opponent sacrifices a creature and you return up to one target creature card from your graveyard to your hand': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('endStep', [{ op: 'sac', pl: 'opps', f: { types: ['Creature'] }, n: 1 }, { op: 'ret', who: 't0', dest: 'hand', zone: 'graveyard' }], { pl: 'you', ifc: { k: 'lifeGainedThisTurn', n: 1 }, label: 'sac and return', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { types: ['Creature'] } }] })),
  },
  'Witherbloom Command': {
    'choose two —\n• target player mills three cards, then you return a land card from your graveyard to your hand.\n• destroy target noncreature, nonland permanent with mana value 2 or less.\n• target creature gets -3/-1 until end of turn.\n• target opponent loses 2 life and you gain 2 life': d => {
      d.spell = { effects: [], modes: { min: 2, max: 2, list: [
        { label: 'Mill 3, return a land', tslots: [{ who: 'player' }], effects: [{ op: 'mill', n: 3, pl: 't0' }, D_soc_leftovers.S('witherLand')] },
        { label: 'Destroy a cheap noncreature nonland', tslots: [{ who: 'perm', f: { notTypes: ['Creature', 'Land'], mvLE: 2 }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
        { label: 'Creature gets -3/-1', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }], effects: [{ op: 'pump', n: -3, m: -1, who: 't0' }] },
        { label: 'Opp loses 2, you gain 2', tslots: [{ who: 'opp' }], effects: [{ op: 'lose', n: 2, pl: 't0' }, { op: 'gain', n: 2, pl: 'you' }] },
      ] } };
    },
  },
  'Deadly Brew': {
    'each player sacrifices a creature or planeswalker. if you sacrificed a permanent this way, you may return another permanent card from your graveyard to your hand': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('deadlyBrew')]),
  },
  'Augusta, Order Returned': {
    'whenever ~ attacks, each player exiles a card from their graveyard. when one or more nonland cards are exiled this way, put that many +1/+1 counters on target attacking creature': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('augusta')], { subj: 'self', label: 'exile from graveyards', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true } }] })),
  },
  'Serra Paragon': {
    'once during each of your turns, you may play a land from your graveyard or cast a permanent spell with mana value 3 or less from your graveyard. if you do, it gains "when ~ is put into a graveyard from the battlefield, exile it and you gain 2 life."': d => { (d as D_soc_leftovers.CardDef).text = (d.text ?? '') + ''; (d as D_soc_leftovers.CardDef & { serraGy?: boolean }).serraGy = true; },
  },
  "Sevinne's Reclamation": {
    'return target permanent card with mana value 3 or less from your graveyard to the battlefield. if ~ was cast from a graveyard, you may copy ~ and may choose a new target for the copy': d =>
      D_soc_leftovers.spell(d, [{ op: 'ret', who: 't0', dest: 'battlefield', zone: 'graveyard' }, D_soc_leftovers.S('sevinneCopy')], [{ who: 'card', zoneOwner: 'you', f: { mvLE: 3 } }]),
  },
  'Conspiracy Theorist': {
    'whenever ~ attacks, you may pay {1} and discard a card. if you do, draw a card': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('conspiracyAtk')], { subj: 'self', label: 'pay {1} and discard, draw' })),
    'whenever you discard one or more nonland cards, you may exile one of them from your graveyard. if you do, you may cast it this turn': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('discard', [D_soc_leftovers.S('conspiracyDisc')], { pl: 'you', batch: true, label: 'exile and maybe cast' })),
  },
  'Hofri Ghostforge': {
    'whenever another nontoken creature you control dies, exile it. if you do, create a token that\'s a copy of that creature, except it\'s a spirit in addition to its other types and it has "when ~ leaves the battlefield, return the exiled card to its owner\'s graveyard."': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [D_soc_leftovers.S('hofri')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you', nontoken: true }, label: 'exile and make a Spirit' })),
  },
  'Venerable Warsinger': {
    'whenever ~ deals combat damage to a player, you may return target creature card with mana value x or less from your graveyard to the battlefield, where x is the amount of damage ~ dealt to that player': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('combatDamagePlayer', [D_soc_leftovers.S('warsinger')], { subj: 'self', label: 'return a creature', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { types: ['Creature'] } }] })),
  },
  'Anger': {
    'as long as ~ is in your graveyard and you control a mountain, creatures you control have haste': d => { d.gyHaste = true; },
  },
  'Perpetual Timepiece': {
    '{2}, exile ~: shuffle any number of target cards from your graveyard into your library': d =>
      D_soc_leftovers.abil(d, { label: 'Shuffle any number of cards from your graveyard', mana: { generic: 2 }, exileSelf: true, effects: [D_soc_leftovers.S('timepiece')] }),
  },
  'Kinetic Ooze': {
    'when ~ enters, destroy up to one target artifact or enchantment with mana value x or less. if x is 5 or more, you draw a card. if x is 10 or more, double the number of +1/+1 counters on any number of other target creatures': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('kineticOoze')], { subj: 'self', label: 'destroy, maybe draw and double', tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, opt: true, harm: true }] })),
  },
  };
  })(),
  // from fic-scripts (2 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, C, HERO, MOOGLE, REBEL, SOLDIER, TREASURE, ZOMBIE, EQ, parseModes, FIC_SCRIPTS } = D_fic_scripts;
  return {
  'Celes, Rune Knight': {
    'when ~ enters, discard any number of cards, then draw that many cards plus one': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('etb', [D_fic_scripts.S('celesLoot')], { subj: 'self', label: 'discard any number, draw that many plus one' })),
    'whenever one or more other creatures you control enter, if one or more of them entered from a graveyard or was cast from a graveyard, put a +1/+1 counter on each creature you control': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('etb', [D_fic_scripts.S('celesCounters')], { subj: 'other', f: D_fic_scripts.C, batch: true, label: '+1/+1 counters if they entered from a graveyard' })),
  },
  // ----- Tiered -----
  "Cloud's Limit Break": {
    'tiered\n• cross-slash — {0} — destroy target tapped creature.\n• blade beam — {1} — destroy any number of target tapped creatures with different controllers.\n• omnislash — {3}{w} — destroy all tapped creatures': d => {
      d.tierCosts = [{ generic: 0 }, { generic: 1 }, { W: 1, generic: 3 }];
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Cross-Slash — {0}', tslots: [{ who: 'perm', f: { types: ['Creature'], tapped: true }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
        { label: 'Blade Beam — {1}', effects: [D_fic_scripts.S('bladeBeam')] },
        { label: 'Omnislash — {3}{W}', effects: [D_fic_scripts.S('omnislash')] },
      ] } };
    },
  },
  };
  })(),
  // from fic-leftovers (11 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Damning Verdict": {
    "destroy all creatures with no counters on them": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('damningVerdict')]),
  },
  "Endless Detour": {
    "the owner of target spell, nonland permanent, or card in a graveyard puts it on their choice of the top or bottom of their library": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('endlessDetour')], [{ who: 'stack', opt: false }]),
  },
  "Fandaniel, Telophoroi Ascian": {
    "at the beginning of your end step, each opponent may sacrifice a nontoken creature. each opponent who doesn't loses 2 life for each instant and sorcery card in your graveyard": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('fandaniel')], { pl: 'you', label: 'opponents sacrifice or lose life' })),
  },
  "Flayer of the Hatebound": {
    "whenever ~ or another creature enters from your graveyard, that creature deals damage equal to its power to any target": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('flayerDmg')], { subj: 'any', f: { types: ['Creature'] }, label: 'deals damage equal to its power', tslots: [{ who: 'any', harm: true }] })),
  },
  "Rejoin the Fight": {
    "mill three cards. then starting with the next opponent in turn order, each opponent chooses a creature card in your graveyard that hasn't been chosen. return each card chosen this way to the battlefield under your control": d => D_fic_leftovers.spell(d, [{ op: 'mill', n: 3, pl: 'you' }, D_fic_leftovers.S('rejoinFight')]),
  },
  "Sabin, Master Monk": {
    "blitz—{2}{r}{r}, discard a card": d => { (d as any).ficBlitz = { generic: 2, R: 2, discard: 1 }; },
    "you may cast ~ from your graveyard using its blitz ability": d => { (d as any).ficBlitzFromGy = true; },
  },
  "Sephiroth, Fallen Hero": {
    "jenova cells — whenever ~ attacks, you may put a cell counter on target creature. until end of turn, each modified creature you control has base power and toughness 7/5": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attacks', [D_fic_leftovers.S('sephirothCells')], { subj: 'self', label: 'Jenova Cells', tslots: [{ who: 'perm', opt: true, f: { types: ['Creature'] } }] })),
    "the reunion — {3}, sacrifice a modified creature: return ~ from your graveyard to the battlefield tapped": d => D_fic_leftovers.abil(d, { label: 'The Reunion', mana: { generic: 3 }, sacF: { f: { modified: true, types: ['Creature'] }, n: 1 }, zone: 'graveyard', effects: [D_fic_leftovers.S('sephirothReunion')] }),
  },
  "Sepulchral Primordial": {
    "when ~ enters, for each opponent, you may put up to one target creature card from that player's graveyard onto the battlefield under your control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('sepulchral')], { subj: 'self', label: 'return a creature from each graveyard' })),
  },
  "Stitch Together": {
    "threshold — return that card from your graveyard to the battlefield instead if there are seven or more cards in your graveyard": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('stitchTogether')], [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }]),
  },
  "Ultimate Magic: Meteor": {
    "~ deals 7 damage to each creature. if ~ was cast from exile, for each opponent, choose an artifact or land that player controls. destroy the chosen permanents": d => D_fic_leftovers.spell(d, [{ op: 'damage', n: 7, who: { all: { types: ['Creature'] } } }, D_fic_leftovers.S('meteorExtras')]),
  },
  "Unfinished Business": {
    "return target creature card from your graveyard to the battlefield, then return up to two target aura and/or equipment cards from your graveyard to the battlefield attached to that creature": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('unfinished')], [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }, { who: 'card', zoneOwner: 'you', opt: true, f: { anyType: ['Enchantment', 'Artifact'] } }, { who: 'card', zoneOwner: 'you', opt: true, f: { anyType: ['Enchantment', 'Artifact'] }, distinct: true }]),
  },
  };
  })(),
  // from ecc-scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, abil, ELF, SNAKE, ELEMENTAL_RG, ELEMENTAL_W, SAPROLING, RHINO, TREASURE, GY_CREATURE, GY_CREATURE_ANY, GY_CREATURE_OPP, CREATURE, ECC_SCRIPTS } = D_ecc_scripts;
  return {
  'Endurance': {
    'when ~ enters, up to one target player puts all the cards from their graveyard on the bottom of their library in a random order': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('enduranceGy')], { subj: 'self', label: "bottom a player's graveyard", tslots: [{ who: 'player', opt: true }] })),
  },
  'Haunting Voyage': {
    'choose a creature type. return up to two creature cards of that type from your graveyard to the battlefield. if ~ was foretold, return all creature cards of that type from your graveyard to the battlefield instead': d =>
      D_ecc_scripts.spell(d, [{ op: 'chooseType' }, D_ecc_scripts.S('hauntingVoyage')]),
  },
  'Cavalier of Thorns': {
    'when ~ enters, reveal the top five cards of your library. put a land card from among them onto the battlefield and the rest into your graveyard': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [{ op: 'look', n: 5, take: 1, f: { types: ['Land'] }, dest: 'battlefield', rest: 'graveyard', text: 'land card' }], { subj: 'self', label: 'put a land onto the battlefield' })),
  },
  'The Reaper, King No More': {
    'whenever a creature an opponent controls with a -1/-1 counter on it dies, you may put that card onto the battlefield under your control. do this only once each turn': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [D_ecc_scripts.S('reaperSteal')], { subj: 'any', f: { types: ['Creature'], ctrl: 'opp', ctr: '-1/-1' }, once: true, label: 'you may return it under your control' })),
  },
  'Dread Tiller': {
    'whenever a creature with a -1/-1 counter on it dies, you may put a land card from your hand or graveyard onto the battlefield tapped': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [D_ecc_scripts.S('dreadTiller')], { subj: 'any', f: { types: ['Creature'], ctr: '-1/-1' }, label: 'you may put a land onto the battlefield tapped' })),
  },
  "Puca's Covenant": {
    'whenever a creature you control with a counter on it dies, you may return another target permanent card with mana value less than or equal to the number of counters on that creature from your graveyard to your hand. do this only once each turn': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [D_ecc_scripts.S('pucaCovenant')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', anyCtr: true }, once: true, label: 'you may return a permanent card to your hand' })),
  },
  'The Scorpion God': {
    "when ~ dies, return it to its owner's hand at the beginning of the next end step": d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [D_ecc_scripts.S('scorpionReturn')], { subj: 'self', label: "return to its owner's hand at the next end step" })),
  },
  'Puppeteer Clique': {
    "when ~ enters, put target creature card from an opponent's graveyard onto the battlefield under your control. it gains haste. at the beginning of your next end step, exile it": d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('puppeteer')], { subj: 'self', label: "steal from an opponent's graveyard", tslots: [D_ecc_scripts.GY_CREATURE_OPP] })),
  },
  'Persist': {
    'return target nonlegendary creature card from your graveyard to the battlefield with a -1/-1 counter on it': d =>
      D_ecc_scripts.spell(d, [D_ecc_scripts.S('persistSpell')], [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' }]),
  },
  };
  })(),
  // from eoc-scripts (10 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Fumigate': {
    'destroy all creatures. you gain 1 life for each creature destroyed this way': d =>
      D_eoc_scripts.spell(d, [D_eoc_scripts.S('fumigate')]),
  },
  'Formless Genesis': {
    'create an x/x colorless shapeshifter creature token with changeling and deathtouch, where x is the number of land cards in your graveyard': d =>
      D_eoc_scripts.spell(d, [D_eoc_scripts.S('formless')]),
  },
  'Soul of Windgrace': {
    'whenever ~ enters or attacks, you may put a land card from a graveyard onto the battlefield tapped under your control': d => {
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [D_eoc_scripts.S('windgraceLand')], { subj: 'self', label: 'you may put a land from a graveyard onto the battlefield tapped', tslots: [D_eoc_scripts.GY_LAND] }));
      D_eoc_scripts.trig(d, D_eoc_scripts.T('attacks', [D_eoc_scripts.S('windgraceLand')], { subj: 'self', label: 'you may put a land from a graveyard onto the battlefield tapped', tslots: [D_eoc_scripts.GY_LAND] }));
    },
    '{g}, discard a land card: you gain 3 life': d =>
      D_eoc_scripts.abil(d, { label: 'Gain 3 life', mana: { generic: 0, G: 1 }, effects: [D_eoc_scripts.S('discLand'), { op: 'gain', n: 3, pl: 'you' }] }),
    '{1}{r}, discard a land card: draw a card': d =>
      D_eoc_scripts.abil(d, { label: 'Draw a card', mana: { generic: 1, R: 1 }, effects: [D_eoc_scripts.S('discLand'), { op: 'draw', n: 1, pl: 'you' }] }),
    '{2}{b}, discard a land card: ~ gains indestructible until end of turn. tap it': d =>
      D_eoc_scripts.abil(d, { label: 'Indestructible and tap', mana: { generic: 2, B: 1 }, effects: [D_eoc_scripts.S('discLand'), { op: 'grant', who: 'self', kw: ['indestructible'] }, { op: 'tap', who: 'self' }] }),
  },
  'Loamcrafter Faun': {
    'when ~ enters, you may discard one or more land cards. when you do, return up to that many target nonland permanent cards from your graveyard to your hand': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [D_eoc_scripts.S('loamcrafter')], { subj: 'self', label: 'discard lands, return permanents' })),
  },
  'Centaur Vinecrasher': {
    '~ enters with a number of +1/+1 counters on it equal to the number of land cards in all graveyards': d => { d.etbCounters = { kind: '+1/+1', n: { cards: 'graveyard', pl: 'all', f: { types: ['Land'] } } as never }; },
    'whenever a land card is put into a graveyard from anywhere, you may pay {g}{g}. if you do, return ~ from your graveyard to your hand': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('enterGy', [D_eoc_scripts.S('vinecrasher')], { pl: 'any', f: { types: ['Land'] }, label: 'you may pay {G}{G} to return it to your hand' })),
  },
  "Windgrace's Judgment": {
    'for any number of opponents, destroy target nonland permanent that player controls': d =>
      D_eoc_scripts.spell(d, [D_eoc_scripts.S('windgraceJudge')]),
  },
  "Worldsoul's Rage": {
    '~ deals x damage to any target. put up to x land cards from your hand and/or graveyard onto the battlefield tapped': d =>
      D_eoc_scripts.spell(d, [{ op: 'dmg', n: 'X', who: 't0' }, D_eoc_scripts.S('worldsoul')], [D_eoc_scripts.ANY]),
  },
  'Emry, Lurker of the Loch': {
    '{t}: choose target artifact card in your graveyard. you may cast that card this turn': d =>
      D_eoc_scripts.abil(d, { label: 'You may cast an artifact from your graveyard this turn', tap: true, tslots: [D_eoc_scripts.GY_ART], effects: [D_eoc_scripts.S('emry')] }),
  },
  'Rakdos Charm': {
    "choose one —\n• exile target player's graveyard.\n• destroy target artifact.\n• each creature deals 1 damage to its controller": d => {
      const sp = (d.spell ??= { effects: [] });
      sp.modes = { min: 1, max: 1, list: [
        { label: "Exile target player's graveyard", tslots: [{ who: 'player' }], effects: [D_eoc_scripts.S('exileGy')] },
        { label: 'Destroy target artifact', tslots: [D_eoc_scripts.ARTIFACT], effects: [{ op: 'destroy', who: 't0' }] },
        { label: 'Each creature deals 1 damage to its controller', effects: [D_eoc_scripts.S('rakdosCharm3')] },
      ] };
    },
  },
  'Multani, Yavimaya\'s Avatar': {
    '~ gets +1/+1 for each land you control and each land card in your graveyard': d => {},
    "{1}{g}, return two lands you control to their owner's hand: return ~ from your graveyard to your hand": d =>
      D_eoc_scripts.abil(d, { label: 'Return it to your hand', mana: { generic: 1, G: 1 }, zone: 'graveyard', effects: [D_eoc_scripts.S('multaniRet')] }),
  },
  };
  })(),
  // from fdc-scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, ZOMBIE, ANGEL, SPIDER, BEAST, DRAGON, TREASURE, ANY, CREATURE, YOUR_CREATURE, OPP_CREATURE, NONLAND, ATTACKER, GY_CREATURE, YOUR_ART, eachOpp, FDC_SCRIPTS } = D_fdc_scripts;
  return {
  'Consumed by Greed': {
    'gift a card': d => { d.gift = 'card'; },
    'target opponent sacrifices a creature with the greatest power among creatures they control. if the gift was promised, return target creature card from your graveyard to your hand': d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('consumedGreed')], [{ who: 'opp', harm: true }, { ...D_fdc_scripts.GY_CREATURE, opt: true }]),
  },
  'Diregraf Colossus': {
    '~ enters with a +1/+1 counter on it for each zombie card in your graveyard': d => { d.etbCounters = { kind: '+1/+1', n: { count: { types: ['Zombie'] }, zone: 'graveyard', pl: 'you' } }; },
  },
  'Emeria Shepherd': {
    'landfall — whenever a land you control enters, you may return target nonland permanent card from your graveyard to your hand. if that land is a plains, you may return that nonland permanent card to the battlefield instead': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('emeria')], { subj: 'any', f: { types: ['Land'], ctrl: 'you' }, label: 'return a nonland permanent card from your graveyard', tslots: [{ who: 'card', f: { notTypes: ['Land'] }, zoneOwner: 'you', opt: true }] })),
  },
  'Gravecrawler': {
    'you may cast ~ from your graveyard as long as you control a zombie': d => { d.gyCast = 'zombie'; },
  },
  'Oversold Cemetery': {
    'at the beginning of your upkeep, if you have four or more creature cards in your graveyard, you may return target creature card from your graveyard to your hand': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('upkeep', [{ op: 'move', who: 't0', dest: 'hand' }], { pl: 'you', ifc: { k: 'gyGE', f: { types: ['Creature'] }, n: 4 }, label: 'return a creature card to your hand', tslots: [{ ...D_fdc_scripts.GY_CREATURE, opt: true }] })),
  },
  'Soulless One': {
    "~'s power and toughness are each equal to the number of zombies on the battlefield plus the number of zombie cards in all graveyards": d => D_fdc_scripts.st(d, { k: 'pt', who: 'self', p: { sum: [{ count: { types: ['Zombie'] } }, { count: { types: ['Zombie'] }, zone: 'graveyard' }] }, t: { sum: [{ count: { types: ['Zombie'] } }, { count: { types: ['Zombie'] }, zone: 'graveyard' }] } }),
  },
  'Spit Flame': {
    'whenever a dragon you control enters, you may pay {r}. if you do, return ~ from your graveyard to your hand': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('spitFlame')], { subj: 'any', f: { types: ['Dragon'], ctrl: 'you' }, label: 'pay {R}: return Spit Flame to hand' })),
  },
  'Wight of Precinct Six': {
    "~ gets +1/+1 for each creature card in your opponents' graveyards": d =>
      D_fdc_scripts.st(d, { k: 'pt', who: 'self', p: { count: { types: ['Creature'] }, zone: 'graveyard', pl: 'opps' }, t: { count: { types: ['Creature'] }, zone: 'graveyard', pl: 'opps' } }),
  },
  'Zul Ashur, Lich Lord': {
    'ward—pay 2 life': d => { d.wardLife = 2; },
    '{t}: you may cast target zombie creature card from your graveyard this turn': d =>
      D_fdc_scripts.abil(d, { label: 'Cast a Zombie from your graveyard', tap: true, tslots: [{ who: 'card', f: { types: ['Zombie'] }, zoneOwner: 'you' }], effects: [D_fdc_scripts.S('zulCast')] }),
  },
  };
  })(),
  // from b3-scripts (12 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'Necropotence': {
    'skip your draw step': d => D_b3_scripts.st(d, { k: 'skipDraw', who: 'self' }),
    'whenever you discard a card, exile that card from your graveyard': d => D_b3_scripts.trig(d, D_b3_scripts.T('discard', [D_b3_scripts.S('necroDiscard')], { pl: 'you', label: 'exile that card from your graveyard' })),
    'pay 1 life: exile the top card of your library face down. put that card into your hand at the beginning of your next end step': d => D_b3_scripts.abil(d, { label: 'Pay 1 life: exile the top card; put it into your hand at your next end step', life: 1, effects: [D_b3_scripts.S('necroDraw')] }),
  },
  'Saw in Half': {
    "destroy target creature. if that creature dies this way, its controller creates two tokens that are copies of that creature, except their power is half that creature's power and their toughness is half that creature's toughness. round up each time": d =>
      D_b3_scripts.spell(d, [D_b3_scripts.S('sawInHalf')], [{ who: 'perm', f: { types: ['Creature'] }, harm: true }]),
  },
  'Six': {
    'whenever ~ attacks, mill three cards. you may put a land card from among them into your hand': d => D_b3_scripts.trig(d, D_b3_scripts.T('attacks', [D_b3_scripts.S('sixAttack')], { subj: 'self', label: 'mill three; maybe take a land' })),
    'during your turn, nonland permanent cards in your graveyard have retrace': d => D_b3_scripts.st(d, { k: 'sixRetrace', who: 'self' }),
  },
  'Rite of Flame': {
    'add {r}{r}, then add {r} for each card named ~ in each graveyard': d => D_b3_scripts.spell(d, [D_b3_scripts.S('riteOfFlame')]),
  },
  'Whip of Erebos': {
    '{2}{b}{b}, {t}: return target creature card from your graveyard to the battlefield. it gains haste. exile it at the beginning of the next end step. if it would leave the battlefield, exile it instead of putting it anywhere else. activate only as a sorcery': d =>
      D_b3_scripts.abil(d, { label: 'Return target creature from your graveyard with haste', mana: D_b3_scripts.cost(2, { B: 2 }), tap: true, sorcery: true, tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }], effects: [D_b3_scripts.S('whip')] }),
  },
  "Kaya's Ghostform": {
    'when enchanted permanent dies or is put into exile, return that card to the battlefield under your control': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('ltb', [D_b3_scripts.S('kaya')], { subj: 'attached', label: 'return that card to the battlefield' })),
  },
  'The Soul Stone': {
    '{6}{b}, {t}, exile a creature you control: harness ~': d =>
      D_b3_scripts.abil(d, { label: 'Harness The Soul Stone', mana: D_b3_scripts.cost(6, { B: 1 }), tap: true, sacF: { f: { types: ['Creature'], ctrl: 'you' }, n: 1 }, sacFExile: true, effects: [D_b3_scripts.S('harness')] }),
    '∞ — at the beginning of your upkeep, return target creature card from your graveyard to the battlefield': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('upkeep', [{ op: 'retPick', n: 1, pl: 'you', f: { types: ['Creature'] }, dest: 'battlefield', zone: 'graveyard' }], { pl: 'you', ifc: { k: 'harnessed' } as never, label: '∞ — return target creature card', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }] })),
  },
  'Wonder': {
    'as long as ~ is in your graveyard and you control an island, creatures you control have flying': d => D_b3_scripts.trig(d, D_b3_scripts.T('noop', [], { gy: true })),
  },
  'Breach the Multiverse': {
    "each player mills ten cards. for each player, choose a creature or planeswalker card in that player's graveyard. put those cards onto the battlefield under your control. then each creature you control becomes a phyrexian in addition to its other types": d => D_b3_scripts.spell(d, [D_b3_scripts.S('breach')]),
  },
  'Scrap Trawler': {
    'whenever ~ dies or another artifact you control is put into a graveyard from the battlefield, return to your hand target artifact card in your graveyard with lesser mana value': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('dies', [D_b3_scripts.S('scrap')], { subj: 'other', f: { types: ['Artifact'], ctrl: 'you' }, label: 'return an artifact with lesser mana value', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Artifact'] } }] })),
    'whenever ~ dies or another artifact you control is put into a graveyard from the battlefield, return to your hand target artifact card in your graveyard with lesser mana value ': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('dies', [D_b3_scripts.S('scrap')], { subj: 'self', label: 'return an artifact with lesser mana value', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Artifact'] } }] })),
  },
  "Agadeem's Awakening // Agadeem, the Undercrypt": {
    'return from your graveyard to the battlefield any number of target creature cards that each have a different mana value x or less': d =>
      D_b3_scripts.spell(d, [D_b3_scripts.S('agadeem')], D_b3_scripts.many({ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] }, mvLEX: true, distinctMv: true }, 30)),
  },
  'Dawn': {
    'return all creature cards with power 2 or less from your graveyard to your hand': d => D_b3_scripts.spell(d, [{ op: 'retPick', n: 99, pl: 'you', f: { types: ['Creature'], powLE: 2 }, dest: 'hand', zone: 'graveyard' }]),
  },
  };
  })(),
  // from b4-scripts (9 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  'Lively Dirge': {
    '+ {2} — return up to two creature cards with total mana value 4 or less from your graveyard to the battlefield': d =>
      D_b4_scripts.mode(d, 1, { effects: [D_b4_scripts.S('dirgeReturn')] }),
  },
  'Drown in the Loch': {
    "choose one —\n• counter target spell with mana value less than or equal to the number of cards in its controller's graveyard.\n• destroy target creature with mana value less than or equal to the number of cards in its controller's graveyard": d =>
      D_b4_scripts.modal(d, { min: 1, max: 1, list: [
        { label: "Counter target spell with mana value ≤ cards in its controller's graveyard", tslots: [{ who: 'spell', f: { mvLEGy: true }, harm: true }], effects: [{ op: 'counter', who: 't0' }] },
        { label: "Destroy target creature with mana value ≤ cards in its controller's graveyard", tslots: [{ who: 'perm', f: { types: ['Creature'], mvLEGy: true }, harm: true }], effects: [{ op: 'destroy', who: 't1' }] },
      ] }),
  },
  'Past in Flames': {
    'each instant and sorcery card in your graveyard gains flashback until end of turn. the flashback cost is equal to its mana cost': d => {
      d.spell = { ...(d.spell ?? {}), effects: [...(d.spell?.effects ?? []), D_b4_scripts.S('pastInFlames')] };
    },
  },
  'It That Betrays': {
    'whenever an opponent sacrifices a nontoken permanent, put that card onto the battlefield under your control': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('sacrificed', [D_b4_scripts.S('betraysTake')], { subj: 'any', pl: 'opp', f: { nontoken: true }, label: 'put that card onto the battlefield under your control' })),
  },
  "Tergrid, God of Fright // Tergrid's Lantern": {
    'whenever an opponent sacrifices a nontoken permanent or discards a permanent card, you may put that card from a graveyard onto the battlefield under your control': d => {
      D_b4_scripts.trig(d, D_b4_scripts.T('sacrificed', [{ op: 'may', text: 'put that card onto the battlefield under your control', sub: [D_b4_scripts.S('tergridTake')] }], { subj: 'any', pl: 'opp', f: { nontoken: true }, label: 'you may put that card onto the battlefield under your control' }));
      D_b4_scripts.trig(d, D_b4_scripts.T('discard', [{ op: 'may', text: 'put that card onto the battlefield under your control', sub: [D_b4_scripts.S('tergridTake')] }], { subj: 'any', pl: 'opp', f: { notTypes: ['Instant', 'Sorcery'] }, label: 'you may put that discarded card onto the battlefield under your control' }));
    },
  },
  'Forgotten Cellar': {
    'when you unlock this door, you may cast spells from your graveyard this turn, and if a card would be put into your graveyard from anywhere this turn, exile it instead': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('unlock', [D_b4_scripts.S('forgottenCellar')], { subj: 'self', label: 'you may cast spells from your graveyard this turn; cards headed to your graveyard are exiled instead' })),
  },
  'Feldon of the Third Path': {
    "{2}{r}, {t}: create a token that's a copy of target creature card in your graveyard, except it's an artifact in addition to its other types. it gains haste. sacrifice it at the beginning of the next end step": d =>
      D_b4_scripts.abil(d, { label: "Create a hasty artifact token copy of target creature card in your graveyard; sacrifice it at the next end step", mana: D_b4_scripts.cost(2, { R: 1 }), tap: true, tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you', harm: false }], effects: [D_b4_scripts.D('feldon')] }),
  },
  'The Scarab God': {
    "at the beginning of your upkeep, each opponent loses x life and you scry x, where x is the number of zombies you control": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('upkeep', [D_b4_scripts.D('scarabUpkeep')], { pl: 'you', label: 'opponents lose X, scry X' })),
    "{2}{u}{b}: exile target creature card from a graveyard. create a token that's a copy of it, except it's a 4/4 black zombie": d =>
      D_b4_scripts.abil(d, { label: "Exile target creature card from a graveyard; create a 4/4 black Zombie token copy of it", mana: D_b4_scripts.cost(2, { U: 1, B: 1 }), tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'any', harm: false }], effects: [D_b4_scripts.D('scarabGod')] }),
    "when ~ dies, return it to its owner's hand at the beginning of the next end step": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('dies', [D_b4_scripts.D('scarabDies')], { subj: 'self', label: "return it to its owner's hand at the next end step" })),
  },
  'Lazotep Quarry': {
    "{x}{2}, {t}, sacrifice a desert: exile target creature card with mana value x from your graveyard. create a token that's a copy of it, except it's a 4/4 black zombie. activate only as a sorcery": d =>
      D_b4_scripts.abil(d, { label: "Exile target creature card with mana value X from your graveyard; create a 4/4 black Zombie token copy of it", mana: { generic: 2, x: 1 }, xFromMana: true, tap: true, sacF: { f: { types: ['Desert'] }, n: 1 }, sorcery: true, tslots: [{ who: 'card', f: { types: ['Creature'], mvEqX: true }, zoneOwner: 'you', harm: false }], effects: [D_b4_scripts.D('lazotep')] }),
  },
  };
  })(),
  // from b4f-scripts (7 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, ANY, GY_CREATURE, B4F_SCRIPTS } = D_b4f_scripts;
  return {
  'Noxious Gearhulk': {
    'when ~ enters, you may destroy another target creature. if a creature is destroyed this way, you gain life equal to its toughness': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('gearhulk')], { subj: 'self', label: 'you may destroy another target creature', tslots: [{ who: 'perm', f: { types: ['Creature'], other: true }, opt: true, harm: true }] })),
  },
  'Portal to Phyrexia': {
    "at the beginning of your upkeep, put target creature card from a graveyard onto the battlefield under your control. it's a phyrexian in addition to its other types": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('upkeep', [D_b4f_scripts.E('portal')], { pl: 'you', label: 'return target creature card from a graveyard', tslots: [D_b4f_scripts.GY_CREATURE] })),
  },
  'Mantle of the Ancients': {
    'when ~ enters, return any number of target aura and/or equipment cards from your graveyard to the battlefield attached to enchanted creature': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('mantle')], { subj: 'self', label: 'return Auras and Equipment attached', tslots: Array.from({ length: 10 }, (_, i) => ({ who: 'card' as const, f: { anySub: ['Aura', 'Equipment'] } as never, zoneOwner: 'you' as const, opt: true, grp: 1, distinct: i > 0 })) })),
    'enchanted creature gets +1/+1 for each aura and equipment attached to it': d =>
      D_b4f_scripts.st(d, { k: 'pt', who: 'attached', p: { aurasOnIt: true } as never, t: { aurasOnIt: true } as never }),
  },
  'Tortured Existence': {
    '{b}, discard a creature card: return target creature card from your graveyard to your hand': d =>
      D_b4f_scripts.abil(d, { label: 'Return target creature card from your graveyard to your hand', mana: { generic: 0, B: 1 }, discard: 1, discardF: { types: ['Creature'] }, effects: [D_b4f_scripts.E('tortured')], tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' }] }),
  },
  'Valakut Exploration': {
    'landfall — whenever a land you control enters, exile the top card of your library. you may play that card for as long as it remains exiled': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('valakutLandfall')], { subj: 'any', f: { ctrl: 'you', types: ['Land'] }, label: 'exile the top card; you may play it' })),
    "at the beginning of your end step, if there are cards exiled with ~, put them into their owner's graveyard, then ~ deals that much damage to each opponent": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('endStep', [D_b4f_scripts.E('valakutEnd')], { pl: 'you', label: 'put exiled cards into the graveyard; damage' })),
  },
  'Dour Port-Mage': {
    'whenever one or more other creatures you control leave the battlefield without dying, draw a card': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('ltb', [D_b4f_scripts.E('dour')], { subj: 'other', f: { ctrl: 'you', types: ['Creature'] }, batch: true, label: 'draw a card' })),
  },
  'Eerie Ultimatum': {
    'return any number of permanent cards with different names from your graveyard to the battlefield': d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('eerie')]),
  },
  };
  })(),
  // from b4g-scripts (8 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Goblin Welder": {
    "{t}: choose target artifact a player controls and target artifact card in that player's graveyard. if both targets are still legal as this ability resolves, that player simultaneously sacrifices the artifact and returns the artifact card to the battlefield": d => D_b4g_scripts.abil(d, { label: 'Swap target artifact with an artifact card in its controller\'s graveyard', tap: true, tslots: [{ who: 'perm', f: { types: ['Artifact'] }, harm: true }, { who: 'card', f: { types: ['Artifact'] }, sameGyCtl: true }], effects: [D_b4g_scripts.E('welder')] }),
  },
  "Alesha, Who Laughs at Fate": {
    "raid — at the beginning of your end step, if you attacked this turn, return target creature card with mana value less than or equal to ~'s power from your graveyard to the battlefield": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('endStep', [D_b4g_scripts.E('alesha')], { pl: 'you', ifc: { k: 'attackedThisTurn' }, label: 'raid — return a creature card', tslots: [{ who: 'card', f: { types: ['Creature'] }, zoneOwner: 'you' }] })),
  },
  "The Locust God": {
    "when ~ dies, return it to its owner's hand at the beginning of the next end step": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('dies', [D_b4g_scripts.E('locust')], { subj: 'self', label: 'return it to hand at the next end step' })),
  },
  "Jarad, Golgari Lich Lord": {
    "sacrifice a swamp and a forest: return ~ from your graveyard to your hand": d => D_b4g_scripts.abil(d, { label: 'Return Jarad from your graveyard to your hand', zone: 'graveyard', sacEach: ['Swamp', 'Forest'], effects: [D_b4g_scripts.E('jarad')] }),
  },
  "Colossal Grave-Reaver": {
    "whenever one or more creature cards are put into your graveyard from your library, put one of them onto the battlefield": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('b4gLibGy', [D_b4g_scripts.E('colossal')], { pl: 'you', label: 'put one onto the battlefield' })),
  },
  "Ancient Brass Dragon": {
    "whenever ~ deals combat damage to a player, roll a d20. when you do, put any number of target creature cards with total mana value x or less from graveyards onto the battlefield under your control, where x is the result": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('combatDamagePlayer', [D_b4g_scripts.E('brassDragon')], { subj: 'self', pl: 'opp', label: 'roll a d20' })),
  },
  "Nighthawk Scavenger": {
    "~'s power is equal to 1 plus the number of card types among cards in your opponents' graveyards": d => D_b4g_scripts.st(d, { who: 'self', p: 'b4gNighthawk', t: 0, k: 'pt' } as any),
  },
  "Brawn": {
    "as long as ~ is in your graveyard and you control a forest, creatures you control have trample": () => { /* applied in applyB4gLayers */ },
  },
  };
  })(),
  // from p3c-scripts (2 cards)
  ...(() => {
  const { S, T, trig, spell, OPP, PLAYER, P3C_SCRIPTS } = D_p3c_scripts;
  return {
  "Patriarch's Bidding": {
    "each player chooses a creature type. each player returns all creature cards of a type chosen this way from their graveyard to the battlefield": d => D_p3c_scripts.spell(d, [D_p3c_scripts.S('bidding')]),
  },
  'Rise of the Witch-king': {
    "each player sacrifices a creature. if you sacrificed a creature this way, you may return another permanent card from your graveyard to the battlefield": d => D_p3c_scripts.spell(d, [D_p3c_scripts.S('witchKing')]),
  },
  };
  })(),
  // from p3d-scripts (1 cards)
  ...(() => {
  const { S, T, trig, stat, ATTACKED, boast, P3D_BOAST, P3D_SCRIPTS } = D_p3d_scripts;
  return {
  'Necromancy': {
    "you may cast ~ as though it had flash. if you cast it any time a sorcery couldn't have been cast, the controller of the permanent it becomes sacrifices it at the beginning of the next cleanup step": d => { d.keywords = [...new Set([...(d.keywords ?? []), 'flash'])]; },
    'when ~ enters, if it\'s on the battlefield, it becomes an aura with "enchant creature put onto the battlefield with ~." put target creature card from a graveyard onto the battlefield under your control and attach ~ to it. when ~ leaves the battlefield, that creature\'s controller sacrifices it': d => D_p3d_scripts.trig(d,
      { on: 'x', ev: 'etb', subj: 'self', label: "becomes an Aura; put target creature card from a graveyard onto the battlefield under your control and attach Necromancy to it", tslots: [{ who: 'card', f: { types: ['Creature'] } }], effects: [D_p3d_scripts.S('necroEtb')] },
      { on: 'x', ev: 'ltb', subj: 'self', label: "that creature's controller sacrifices it", effects: [D_p3d_scripts.S('necroLtb')] }),
  },
  };
  })(),
};

export function h_b3_run_necroDiscard(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const c = ctx.item.evCard; once('x', () => { if (!c) return; const l = S_b3_run.locate(g, c.uid); if (l?.zone === 'graveyard') { S_b3_run.moveCard(g, c, 'exile'); S_b3_run.log(g, `${srcName} exiles ${S_b3_run.nm(c)}.`); } }); return true; }
}

export function h_b3_run_necroDraw(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => {
      const c = P.library.pop(); if (!c) return;
      P.exile.push(c); c.necroBy = me;
      S_b3_run.log(g, `${srcName} exiles the top card of ${P.name}'s library face down.`);
      S_b3_run.addDelayed(g, ctx, { at: 'endStep', pid: me, label: `${srcName}: put the exiled card into your hand`, effects: [{ op: 'script', kind: 'b3:necroRet', n: c.uid } as never] });
    }); return true;
}

export function h_b3_run_necroRet(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { const c = S_b3_run.locate(g, e.n as number)?.c; if (c && S_b3_run.locate(g, c.uid)?.zone === 'exile') { S_b3_run.moveCard(g, c, 'hand'); S_b3_run.log(g, `${P.name} puts ${S_b3_run.nm(c)} into their hand (${srcName}).`); } }); return true;
}

export function h_b3_run_sawInHalf(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const c = S_b3_run.tgt(g, ctx); if (!c) return true;
      const ownerCtl = S_b3_run.ctl(c); const p0 = S_b3_run.power(g, c), t0 = S_b3_run.toughness(g, c);
      once('x', () => {
        if (!S_b3_run.destroy(g, c, 'dies')) return;
        const l = S_b3_run.locate(g, c.uid); if (!l || (l.zone !== 'graveyard' && !g.players.some(q => q.command.includes(c)))) return;
        const pt = { p: Math.ceil(p0 / 2), t: Math.ceil(t0 / 2) };
        for (let i = 0; i < 2; i++) S_b3_run.tokenCopy(g, ownerCtl, c, { pt });
        S_b3_run.log(g, `${g.players[ownerCtl].name} creates two ${pt.p}/${pt.t} copies of ${S_b3_run.nm(c)}.`);
      });
      return true; }
}

export function h_b3_run_sixAttack(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const mk = 'milled'; if (!(mk in ctx.ans)) ctx.ans[mk] = S_b3_run.milled(g, me, 3).map(c => c.uid);
      const pool = (ctx.ans[mk] as number[]).map(u => S_b3_run.locate(g, u)).filter(l => l?.zone === 'graveyard').map(l => l!.c).filter(S_b3_run.isLandCard);
      const pick = S_b3_run.pickCards(api, ':l', me, pool, 0, 1, 'graveyard', `${srcName}: you may put a land card from among them into your hand.`);
      once('h', () => { if (pick[0]) S_b3_run.moveCard(g, pick[0], 'hand'); });
      return true; }
}

export function h_b3_run_riteOfFlame(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { const n = 2 + g.players.reduce((s, q) => s + q.graveyard.filter(c => S_b3_run.nm(c) === 'Rite of Flame').length, 0); for (let i = 0; i < n; i++) S_b3_run.poolAdd(P, 'R', ctx.item.card); S_b3_run.log(g, `${P.name} adds ${'{R}'.repeat(n)}.`); }); return true;
}

export function h_b3_run_whip(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const c = S_b3_run.tgt(g, ctx); if (!c) return true;
      once('x', () => {
        if (S_b3_run.locate(g, c.uid)?.zone !== 'graveyard') return;
        S_b3_run.moveCard(g, c, 'battlefield', { ctl: me });
        const live = S_b3_run.findCard(g, c.uid); if (!live) return;
        (live.kw ??= []).push('haste'); live.whipExile = true;
        S_b3_run.addDelayed(g, ctx, { at: 'endStep', label: `exile ${S_b3_run.nm(live)} (Whip of Erebos)`, effects: [{ op: 'exile', who: `uid:${live.uid}` }] });
        S_b3_run.log(g, `${S_b3_run.nm(live)} returns with haste; it's exiled at the next end step.`);
      });
      return true; }
}

export function h_b3_run_kaya(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const host = ctx.item.evCard; if (!host) return true;
      const l = S_b3_run.locate(g, host.uid);
      const died = l && (l.zone === 'graveyard' || (l.zone === 'command'));
      const exiled = l?.zone === 'exile';
      if (!died && !exiled) return true;
      if (died && !S_b3_run.isType(host, 'Creature') && !S_b3_run.isType(host, 'Planeswalker')) return true;
      once('x', () => { S_b3_run.moveCard(g, host, 'battlefield', { ctl: me }); S_b3_run.log(g, `${srcName} returns ${S_b3_run.nm(host)} to the battlefield under ${P.name}'s control.`); });
      return true; }
}

export function h_b3_run_harness(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const src = S_b3_run.srcOf(g, ctx); once('x', () => { if (src) { src.harnessed = true; S_b3_run.log(g, `${S_b3_run.nm(src)} is harnessed.`); } }); return true; }
}

export function h_b3_run_breach(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      once('m', () => { for (const q of g.players) if (!q.lost) S_b3_run.milled(g, q.id, 10); });
      const chosen: S_b3_run.Card[] = [];
      for (const q of g.players) {
        const pool = q.graveyard.filter(c => S_b3_run.isType(c, 'Creature') || S_b3_run.isType(c, 'Planeswalker'));
        if (!pool.length) continue;
        chosen.push(...S_b3_run.pickCards(api, `:${q.id}`, me, pool, 1, 1, 'graveyard', `${srcName}: choose a creature or planeswalker card in ${q.name}'s graveyard.`));
      }
      once('p', () => { for (const c of chosen) if (S_b3_run.locate(g, c.uid)?.zone === 'graveyard') S_b3_run.moveCard(g, c, 'battlefield', { ctl: me }); for (const c of P.battlefield) if (S_b3_run.isType(c, 'Creature') && !S_b3_run.subtypes(S_b3_run.def(c)).includes('Phyrexian')) (g.ces ??= []).push({ ts: 0, uid: c.uid, until: 'perm', by: me, addSub: ['Phyrexian'] } as never); });
      return true; }
}

export function h_b3_run_scrap(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const died = ctx.item.evCard; const mv = died ? S_b3_run.cmc(S_b3_run.CARDS[died.origId ?? died.id] ?? S_b3_run.def(died)) : 0;
      const t = S_b3_run.tgt(g, ctx);
      once('x', () => { if (t && S_b3_run.locate(g, t.uid)?.zone === 'graveyard' && S_b3_run.cmc(S_b3_run.def(t)) < mv) { S_b3_run.moveCard(g, t, 'hand'); S_b3_run.log(g, `${S_b3_run.nm(t)} returns to hand.`); } else if (t) S_b3_run.log(g, `${S_b3_run.nm(t)} doesn't have lesser mana value than ${died ? S_b3_run.nm(died) : 'the artifact'}.`); });
      return true; }
}

export function h_b3_run_agadeem(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const x = ctx.item.x ?? 0; const seen = new Set<number>();
      once('x', () => { for (const c of S_b3_run.tgtCards(g, ctx)) { const mv = S_b3_run.cmc(S_b3_run.def(c)); if (mv > x || seen.has(mv)) continue; if (S_b3_run.locate(g, c.uid)?.zone !== 'graveyard') continue; seen.add(mv); S_b3_run.moveCard(g, c, 'battlefield', { ctl: me }); } });
      return true; }
}

export function h_b4_run_dirgeReturn(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const first = S_b4_run.pickCards(api, ':a', me, P.graveyard.filter(c => S_b4_run.isType(c, 'Creature') && S_b4_run.cmc(S_b4_run.def(c)) <= 4), 0, 1, 'graveyard', `${srcName}: return up to two creature cards with total mana value 4 or less (first card).`);
      const left = 4 - (first[0] ? S_b4_run.cmc(S_b4_run.def(first[0])) : 4);
      const second = first[0] ? S_b4_run.pickCards(api, ':b', me, P.graveyard.filter(c => c !== first[0] && S_b4_run.isType(c, 'Creature') && S_b4_run.cmc(S_b4_run.def(c)) <= left), 0, 1, 'graveyard', `${srcName}: choose a second creature card (mana value ${left} or less).`) : [];
      once('r', () => { for (const c of [...first, ...second]) if (P.graveyard.includes(c)) S_b4_run.moveCard(g, c, 'battlefield', { ctl: me }); });
      return true;
    }
}

export function h_b4_run_pastInFlames(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const cs = P.graveyard.filter(c => S_b4_run.isType(c, 'Instant') || S_b4_run.isType(c, 'Sorcery')); for (const c of cs) c.fbT = g.turn; S_b4_run.log(g, `${cs.length} instant and sorcery card${cs.length === 1 ? '' : 's'} in ${P.name}'s graveyard gain flashback until end of turn.`); }); return true;
}

export function h_b4_run_betraysTake_tergridTake(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const c = ctx.item.evCard; if (!c || c.token) return; const l = S_b4_run.locate(g, c.uid); if (l?.zone !== 'graveyard') return; S_b4_run.moveCard(g, c, 'battlefield', { ctl: me }); S_b4_run.log(g, `${srcName} puts ${S_b4_run.nm(c)} onto the battlefield under ${P.name}'s control.`); }); return true;
}

export function h_b4_run_forgottenCellar(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { P.gyCastT = g.turn; S_b4_run.addTempRepl(g, { ev: 'toGy', pl: 'you', until: 'eot', instead: { k: 'exile' }, text: srcName }, me, ctx.item.sourceUid); S_b4_run.log(g, `${P.name} may cast spells from their graveyard this turn; cards that would be put into their graveyard this turn are exiled instead.`); }); return true;
}

export function h_b4d_run_scarabGod(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const t = S_b4d_run.tgt(g, ctx); if (!t || S_b4d_run.locate(g, t.uid)?.zone !== 'graveyard') return true;
      once('x', () => {
        const owner = g.players.find(p => p.graveyard.includes(t)); if (owner) { owner.graveyard = owner.graveyard.filter(c => c !== t); t.faceDown = false; owner.exile.push(t); }
        S_b4d_run.tokenCopyOf(g, me, t, { pt: { p: 4, t: 4 }, colors: ['B'], addSub: ['Zombie'] });
      });
      return true;
    }
}

export function h_b4d_run_scarabUpkeep(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const x = P.battlefield.filter(c => S_b4d_run.isType(c, 'Creature') && S_b4d_run.subtypes(S_b4d_run.def(c)).includes('Zombie')).length;
      once('l', () => { for (const o of S_b4d_run.opponents(g, me)) S_b4d_run.loseLife(g, o.id, x); });
      if (x > 0) S_b4d_run.runSub(g, ctx, [{ op: 'scry', n: x }], key + ':scry');
      return true;
    }
}

export function h_b4d_run_scarabDies(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
once('x', () => S_b4d_run.delayed(g, ctx, 'endStep', g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, `return ${srcName} to its owner's hand`, [{ op: 'script', kind: 'b4d:returnSelfGy', n: ctx.item.sourceUid } as S_b4d_run.Effect])); return true;
}

export function h_b4d_run_returnSelfGy(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{ const u = e.n as number; const l = S_b4d_run.locate(g, u); if (l?.zone === 'graveyard') { S_b4d_run.moveCard(g, l.c, 'hand'); S_b4d_run.log(g, `${S_b4d_run.nm(l.c)} returns to its owner's hand.`); } return true; }
}

export function h_b4d_run_lazotep(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const t = S_b4d_run.tgt(g, ctx); if (!t || S_b4d_run.locate(g, t.uid)?.zone !== 'graveyard') return true;
      if (S_b4d_run.cmc(S_b4d_run.def(t)) !== (ctx.item.x ?? 0)) return true;
      once('x', () => {
        const owner = g.players.find(p => p.graveyard.includes(t)); if (owner) { owner.graveyard = owner.graveyard.filter(c => c !== t); owner.exile.push(t); }
        S_b4d_run.tokenCopyOf(g, me, t, { pt: { p: 4, t: 4 }, colors: ['B'], addSub: ['Zombie'] });
      });
      return true;
    }
}

export // ---------------- ETB / dies ----------------
function h_b4f_run_gearhulk(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // you may destroy another target creature. If a creature is destroyed this way, you gain life equal to its toughness.
      const c = S_b4f_run.tgtCard(api); if (!c) return true;
      once('x', () => { const l = S_b4f_run.locate(g, c.uid); const t = c.lki?.t ?? S_b4f_run.toughness(g, c); let ok = S_b4f_run.destroy(g, c); const after = S_b4f_run.locate(g, c.uid); ok = ok && !!l && l.zone === 'battlefield' && !!after && after.zone === 'graveyard'; if (ok && t > 0) S_b4f_run.gainLife(g, me, t); if (ok) S_b4f_run.log(g, `Noxious Gearhulk: ${S_b4f_run.pname(g, me)} gains ${Math.max(0, t)} life.`); });
      return true;
    }
}

export function h_b4f_run_portal(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const u = S_b4f_run.tgt(api)?.card; const c = u !== undefined ? S_b4f_run.locate(g, u)?.c : undefined;
      once('x', () => { if (!c || S_b4f_run.locate(g, c.uid)?.zone !== 'graveyard') return; S_b4f_run.moveCard(g, c, 'battlefield', { ctl: me }); const b = S_b4f_run.findCard(g, c.uid); if (b) { (g.ces ??= []).push({ ts: S_b4f_run.nextTs(g), uid: b.uid, until: 'perm', by: me, addSub: ['Phyrexian'] } as S_b4f_run.CE); S_b4f_run.layer(g); S_b4f_run.log(g, `${S_b4f_run.nm(b)} returns under ${S_b4f_run.pname(g, me)}'s control and is a Phyrexian in addition to its other types.`); } });
      return true;
    }
}

export function h_b4f_run_mantle(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // return any number of target Aura and/or Equipment cards from your graveyard attached to enchanted creature
      const s = S_b4f_run.findCard(g, item.sourceUid); const host = s?.attachedTo !== undefined ? S_b4f_run.findCard(g, s.attachedTo) : undefined;
      const ts = (item.targets ?? []).map(t => t?.card).filter((u): u is number => u !== undefined);
      once('x', () => {
        if (!host) return;
        for (const u of ts) { const c = P.graveyard.find(x => x.uid === u); if (!c) continue; S_b4f_run.moveCard(g, c, 'battlefield', { ctl: me }); const nb = S_b4f_run.findCard(g, c.uid); if (nb) nb.attachedTo = host.uid; S_b4f_run.log(g, `${S_b4f_run.nm(c)} returns attached to ${S_b4f_run.nm(host)}.`); }
      });
      return true;
    }
}

export function h_b4f_run_dour(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      once('x', () => {
        const list = S_b4f_run.evs(api);
        if (list.some(c => { const to = (c as S_b4f_run.Card & { leftTo?: string }).leftTo; if (to) return to !== 'graveyard'; const l = S_b4f_run.locate(g, c.uid); return !!l && l.zone !== 'graveyard'; })) S_b4f_run.draw(g, me, 1);
      });
      return true;
    }
}

export function h_b4f_run_valakutLandfall(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      once('x', () => { const c = P.library.pop(); const s = S_b4f_run.findCard(g, item.sourceUid); if (!c) return; P.exile.push(c); c.exBy = s?.uid ?? item.sourceUid; c.mayPlay = 1e9; c.playBy = me; S_b4f_run.log(g, `Valakut Exploration exiles ${S_b4f_run.nm(c)}. You may play it for as long as it remains exiled.`); });
      return true;
    }
}

export function h_b4f_run_valakutEnd(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const cards = g.players.flatMap(p => p.exile.filter(c => c.exBy === item.sourceUid));
      if (!cards.length) return true;
      once('x', () => { for (const c of cards) { delete c.exBy; delete c.mayPlay; delete c.playBy; S_b4f_run.moveCard(g, c, 'graveyard'); } const s = S_b4f_run.findCard(g, item.sourceUid); for (const o of S_b4f_run.opponents(g, me)) S_b4f_run.dealDamage(g, item.sourceId, s, { player: o.id }, cards.length); });
      return true;
    }
}

export function h_b4f_run_eerie(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const opts = P.graveyard.filter(c => S_b4f_run.isPerm(c));
      const cs = S_b4f_run.pick(api, ':p', me, opts, 0, opts.length, 'graveyard', 'Eerie Ultimatum: return any number of permanent cards with different names.');
      const names = new Set<string>(); const ok = cs.filter(c => { const n = S_b4f_run.nm(c); if (names.has(n)) return false; names.add(n); return true; });
      once('x', () => { for (const c of ok) S_b4f_run.moveCard(g, c, 'battlefield', { ctl: me }); });
      return true;
    }
}

export function h_b4f_run_tortured(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.tgtCard(api) ?? (S_b4f_run.tgt(api)?.card !== undefined ? S_b4f_run.locate(g, S_b4f_run.tgt(api)!.card!)?.c : undefined); once('x', () => { if (c && P.graveyard.includes(c)) { S_b4f_run.moveCard(g, c, 'hand'); } }); return true; }
}

export function h_b4g_run_noop(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
return true;
}

export // Goblin Welder
function h_b4g_run_welder(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const a = S_b4g_run.tgtCard(api, 0), b = S_b4g_run.tgtCard(api, 1);
      if (!a || !b || !S_b4g_run.findCard(g, a.uid) || S_b4g_run.locate(g, b.uid)?.zone !== 'graveyard') { S_b4g_run.log(g, `${srcName}: a target is no longer legal.`); return true; }
      const who = S_b4g_run.ctl(a);
      once('x', () => { S_b4g_run.log(g, `${S_b4g_run.pname(g, who)} sacrifices ${S_b4g_run.nm(a)}.`); S_b4g_run.sacrifice(g, a); const l = S_b4g_run.locate(g, b.uid); if (l?.zone === 'graveyard') { S_b4g_run.moveCard(g, b, 'battlefield', { ctl: who }); S_b4g_run.log(g, `${S_b4g_run.nm(b)} returns to the battlefield under ${S_b4g_run.pname(g, who)}'s control.`); } });
      return true;
    }
}

export // Alesha
function h_b4g_run_alesha(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api) ?? S_b4g_run.locate(g, item.sourceUid)?.c; const pw = s ? S_b4g_run.power(g, s) : (item.srcLki?.p ?? 0);
      const t = S_b4g_run.tgtCard(api, 0); if (!t) return true;
      const l = S_b4g_run.locate(g, t.uid); if (!l || l.zone !== 'graveyard') return true;
      if (S_b4g_run.cmc(S_b4g_run.def(t)) > pw) return true;
      once('x', () => { S_b4g_run.moveCard(g, t, 'battlefield', { ctl: me }); });
      return true;
    }
}

export // The Locust God
function h_b4g_run_locust(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const u = item.sourceUid; S_b4g_run.nextEnd(g, api, `${srcName} returns to its owner's hand`, [S_b4g_run.S('locustRet', { n: u })]); return true; }
}

export function h_b4g_run_locustRet(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const u = (api.e as { n?: number }).n; once('x', () => { const l = u !== undefined ? S_b4g_run.locate(g, u) : undefined; if (l?.zone === 'graveyard') { S_b4g_run.moveCard(g, l.c, 'hand'); S_b4g_run.log(g, `${S_b4g_run.nm(l.c)} returns to its owner's hand.`); } }); return true; }
}

export // Jarad
function h_b4g_run_jarad(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { const l = S_b4g_run.locate(g, item.sourceUid); if (l?.zone === 'graveyard') { S_b4g_run.moveCard(g, l.c, 'hand'); S_b4g_run.log(g, `${S_b4g_run.nm(l.c)} returns to its owner's hand.`); } }); return true; }
}

export // Colossal Grave-Reaver
function h_b4g_run_colossal(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const cards = ((item as { b4gCards?: S_b4g_run.Card[] }).b4gCards ?? []).filter(c => P.graveyard.includes(c));
      if (!cards.length) return true;
      const c = cards.length === 1 ? cards[0] : S_b4g_run.pick(api, ':c', me, cards, 1, 1, 'graveyard', `${srcName}: put one of them onto the battlefield.`)[0];
      once('x', () => { if (c && P.graveyard.includes(c)) S_b4g_run.moveCard(g, c, 'battlefield', { ctl: me }); });
      return true;
    }
}

export // Ancient Brass Dragon
function h_b4g_run_brassDragon(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const k = 'roll'; if (!(k in ctx.ans)) { ctx.ans[k] = 1 + Math.floor(S_b4g_run.rand(g) * 20); S_b4g_run.log(g, `${srcName}: ${S_b4g_run.pname(g, me)} rolls a d20: ${ctx.ans[k]}.`); }
      const x = ctx.ans[k] as number;
      const pool = g.players.flatMap(p => p.graveyard).filter(c => S_b4g_run.isType(c, 'Creature'));
      if (!pool.length) return true;
      // reflexive trigger: targets chosen now; "any number"
      const chosen = S_b4g_run.pick(api, ':c', me, pool, 0, pool.length, 'graveyard', `${srcName}: put any number of target creature cards with total mana value ${x} or less onto the battlefield.`);
      if (chosen.reduce((a, c) => a + S_b4g_run.cmc(S_b4g_run.def(c)), 0) > x) { S_b4g_run.log(g, `${srcName}: total mana value too high; nothing happens.`); return true; }
      once('x', () => { for (const c of chosen) if (g.players.some(p => p.graveyard.includes(c))) S_b4g_run.moveCard(g, c, 'battlefield', { ctl: me }); });
      return true;
    }
}

export // Patriarch's Bidding: each player chooses a creature type; each player returns all creature cards of a chosen type.
function h_p3c_run_bidding(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      const tk = `types:${key}`;
      if (!(tk in ctx.ans)) {
        const chosen: string[] = [];
        for (const pid of S_p3c_run.apnap(g, g.players.filter(p => !p.lost).map(p => p.id))) {
          const opts = S_p3c_run.typeOptions(g, pid); if (!opts.length) opts.push('Human');
          const t = S_p3c_run.askPlayer<string>(api, `:t${pid}`, { pid, kind: 'ctype', options: opts, text: `${srcName}: choose a creature type.` }, () => {
            const score = (ty: string) => g.players[pid].graveyard.filter(c => S_p3c_run.isType(c, 'Creature') && S_p3c_run.subtypes(S_p3c_run.def(c)).includes(ty)).length;
            return [...opts].sort((a, b) => score(b) - score(a))[0];
          });
          chosen.push(t); if (!ctx.ans[`p3cLog:${pid}`]) { ctx.ans[`p3cLog:${pid}`] = true; S_p3c_run.log(g, `${g.players[pid].name} chooses ${t}.`); }
        }
        ctx.ans[tk] = chosen;
      }
      once('x', () => {
        const types = ctx.ans[tk] as string[];
        for (const p of g.players) for (const c of [...p.graveyard]) if (S_p3c_run.isType(c, 'Creature') && S_p3c_run.subtypes(S_p3c_run.def(c)).some(s => types.includes(s))) { S_p3c_run.moveCard(g, c, 'battlefield', { ctl: p.id }); S_p3c_run.log(g, `${S_p3c_run.nm(c)} returns to the battlefield under ${p.name}'s control.`); }
      });
      return true;
    }
}

export // Rise of the Witch-king: each player sacrifices a creature of their choice; if you did, you may return another permanent card.
function h_p3c_run_witchKing(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      const sk = `sacd:${key}`;
      if (!(sk in ctx.ans)) {
        let youDid = false;
        for (const pid of S_p3c_run.apnap(g, g.players.filter(p => !p.lost).map(p => p.id))) {
          const p = g.players[pid]; const dk = `p3cDone:${pid}`;
          if (dk in ctx.ans) { if (pid === me && ctx.ans[dk]) youDid = true; continue; }
          const cs = p.battlefield.filter(c => S_p3c_run.isType(c, 'Creature'));
          if (!cs.length) { ctx.ans[dk] = false; continue; }
          let c = cs[0];
          if (cs.length > 1) {
            const a = S_p3c_run.askPlayer<number[]>(api, `:s${pid}`, { pid, kind: 'pick', cards: [...cs], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a creature of your choice.` }, () => S_p3c_run.worst(cs, 1).map(x => x.uid));
            c = cs.find(x => x.uid === a[0]) ?? c;
          }
          S_p3c_run.log(g, `${p.name} sacrifices ${S_p3c_run.nm(c)}.`); S_p3c_run.sacrifice(g, c);
          ctx.ans[dk] = true;
          if (pid === me) { youDid = true; ctx.ans[`p3cSacUid`] = c.uid; }
        }
        ctx.ans[sk] = youDid;
      }
      once('x', () => {
        if (!ctx.ans[sk]) return;
        const sacUid = ctx.ans[`p3cSacUid`] as number | undefined;
        const pool = P.graveyard.filter(c => c.uid !== sacUid && ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle'].some(t => S_p3c_run.def(c).types.includes(t)));
        if (!pool.length) return;
        const yes = S_p3c_run.askPlayer<boolean>(api, ':m', { pid: me, kind: 'may', text: `${srcName}: return another permanent card from your graveyard to the battlefield?` }, () => true);
        if (!yes) return;
        let c = S_p3c_run.best(pool, 1)[0];
        if (pool.length > 1) {
          const a = S_p3c_run.askPlayer<number[]>(api, ':r', { pid: me, kind: 'pick', cards: [...pool], min: 1, max: 1, zone: 'graveyard', text: `${srcName}: return another permanent card from your graveyard to the battlefield.` }, () => [c.uid]);
          c = pool.find(x => x.uid === a[0]) ?? c;
        }
        S_p3c_run.moveCard(g, c, 'battlefield', { ctl: me }); S_p3c_run.log(g, `${S_p3c_run.nm(c)} returns to the battlefield under ${P.name}'s control.`);
      });
      return true;
    }
}

export // Necromancy: "When this enchantment enters, if it's on the battlefield, it becomes an Aura with 'enchant creature put onto the battlefield with Necromancy.'
    // Put target creature card from a graveyard onto the battlefield under your control and attach this enchantment to it."
function h_p3d_run_necroEtb(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => {
        if (!src || !S_p3d_run.findCard(g, src.uid)) return;
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(Boolean);
        const loc = t?.card !== undefined ? S_p3d_run.locate(g, t.card) : undefined;
        src.p3dNecro = true;
        if (!loc || loc.zone !== 'graveyard' || !S_p3d_run.isType(loc.c, 'Creature')) { S_p3d_run.log(g, `${srcName} becomes an Aura, but its target is gone.`); return; }
        const cr = loc.c;
        S_p3d_run.moveCard(g, cr, 'battlefield', { ctl: me });
        const on = S_p3d_run.findCard(g, cr.uid);
        if (!on || !S_p3d_run.findCard(g, src.uid)) { S_p3d_run.log(g, `${srcName}: the creature didn't enter.`); return; }
        src.attachedTo = on.uid; src.p3dNecroUid = on.uid;
        S_p3d_run.log(g, `${srcName} becomes an Aura and returns ${S_p3d_run.nm(on)} under ${g.players[me].name}'s control.`);
        S_p3d_run.emit(g, 'etb', { player: S_p3d_run.ctl(on) }, on);
      });
      return true;
    }
}

export // Necromancy: "When this enchantment leaves the battlefield, that creature's controller sacrifices it."
function h_p3d_run_necroLtb(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => {
        const uid = (src ?? S_p3d_run.locate(g, ctx.item.sourceUid)?.c)?.p3dNecroUid;
        const cr = uid !== undefined ? S_p3d_run.findCard(g, uid) : undefined;
        if (cr) { S_p3d_run.log(g, `${S_p3d_run.nm(cr)}'s controller sacrifices it (${srcName} left the battlefield).`); S_p3d_run.sacrifice(g, cr); }
      });
      return true;
    }
}

export function h_ecc_run_enduranceGy(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const pid = S_ecc_run.tgtPl(ctx);
      if (pid === undefined) return true;
      const q = g.players[pid];
      once('e', () => { S_ecc_run.shuffle(g, q.graveyard); q.library.unshift(...q.graveyard); q.graveyard = []; S_ecc_run.log(g, `${q.name} puts their graveyard on the bottom of their library.`); });
      return true;
    }
}

export function h_ecc_run_hauntingVoyage(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const typ = ctx.item.card?.chosenType ?? S_ecc_run.srcOf(g, ctx)?.chosenType;
      if (!typ) return true;
      const all = P.graveyard.filter(c => S_ecc_run.isType(c, 'Creature') && S_ecc_run.isTypeOrSub(S_ecc_run.def(c), typ));
      const foretold = !!ctx.item.card?.foretold || ctx.item.card?.castFrom === 'exile';
      if (foretold) {
        once('a', () => { for (const c of [...all]) S_ecc_run.moveCard(g, c, 'battlefield', { ctl: me }); S_ecc_run.log(g, `${P.name} returns ${all.map(S_ecc_run.nm).join(', ') || 'nothing'} (foretold).`); });
      } else {
        const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: all, min: 0, max: Math.min(2, all.length), zone: 'graveyard', text: `${srcName}: return up to two ${typ} creature cards.` });
        once('r', () => { for (const u of pick) { const c = all.find(x => x.uid === u); if (c) S_ecc_run.moveCard(g, c, 'battlefield', { ctl: me }); } });
      }
      return true;
    }
}

export function h_ecc_run_reaperSteal(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev || ev.token) return true;
      const l = S_ecc_run.locate(g, ev.uid); if (!l || l.zone !== 'graveyard') return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put ${S_ecc_run.nm(ev)} onto the battlefield under your control?` });
      if (yes) { S_ecc_run.moveCard(g, ev, 'battlefield', { ctl: me }); S_ecc_run.log(g, `${P.name} returns ${S_ecc_run.nm(ev)} under their control.`); }
      return true;
    }
}

export function h_ecc_run_dreadTiller(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cands = [...P.hand, ...P.graveyard].filter(c => S_ecc_run.isType(c, 'Land'));
      if (!cands.length) return true;
      const yes = ask<boolean>(`${key}:may`, { pid: me, kind: 'may', text: `${srcName}: put a land card from your hand or graveyard onto the battlefield tapped?` });
      if (!yes) return true;
      const uid = cands.length === 1 ? cands[0].uid : ask<number[]>(`${key}:c`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'hand', text: `${srcName}: choose a land.` })[0];
      const c = cands.find(x => x.uid === uid);
      if (c) { once('d', () => { if (P.hand.includes(c)) P.hand = P.hand.filter(x => x !== c); else P.graveyard = P.graveyard.filter(x => x !== c); S_ecc_run.enter(g, c, me, { tapped: true }); S_ecc_run.log(g, `${P.name} puts ${S_ecc_run.nm(c)} onto the battlefield tapped.`); }); }
      return true;
    }
}

export function h_ecc_run_pucaCovenant(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev) return true;
      const n = S_ecc_run.totalCtrs(ev);
      const cands = P.graveyard.filter(c => S_ecc_run.isPermanentCard(S_ecc_run.def(c)) && c.uid !== ev.uid && S_ecc_run.cmc(S_ecc_run.def(c)) <= n);
      if (!cands.length) return true;
      const yes = ask<boolean>(`${key}:may`, { pid: me, kind: 'may', text: `${srcName}: return a permanent card with mana value ≤ ${n} to your hand?` });
      if (!yes) return true;
      const uid = cands.length === 1 ? cands[0].uid : ask<number[]>(`${key}:c`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'graveyard', text: `${srcName}: choose a card.` })[0];
      const c = cands.find(x => x.uid === uid);
      if (c) { S_ecc_run.moveCard(g, c, 'hand'); S_ecc_run.log(g, `${P.name} returns ${S_ecc_run.nm(c)} to their hand.`); }
      return true;
    }
}

export function h_ecc_run_scorpionReturn(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev || ev.token) return true;
      const uid = ev.uid;
      S_ecc_run.addDelayed(g, ctx, { at: 'endStep', label: `return ${S_ecc_run.nm(ev)} to its owner's hand`, effects: [{ op: 'script', kind: 'scorpionRetNow', n: uid }] });
      return true;
    }
}

export function h_ecc_run_scorpionRetNow(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const uid = e.n as number;
      const l = S_ecc_run.locate(g, uid);
      if (l && (l.zone === 'graveyard' || l.zone === 'exile')) { S_ecc_run.moveCard(g, l.c, 'hand'); S_ecc_run.log(g, `${S_ecc_run.nm(l.c)} returns to its owner's hand.`); }
      return true;
    }
}

export function h_ecc_run_puppeteer(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_ecc_run.tgt(g, ctx);
      if (!c || S_ecc_run.locate(g, c.uid)?.zone !== 'graveyard') return true;
      once('p', () => {
        S_ecc_run.moveCard(g, c, 'battlefield', { ctl: me });
        (c.kw ??= []).push('haste');
        S_ecc_run.addDelayed(g, ctx, { at: 'endStep', pid: me, label: `exile ${S_ecc_run.nm(c)}`, effects: [{ op: 'script', kind: 'exileUid', n: c.uid }] });
        S_ecc_run.log(g, `${P.name} returns ${S_ecc_run.nm(c)} with haste.`);
      });
      return true;
    }
}

export function h_ecc_run_exileUid(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const uid = e.n as number;
      const c = S_ecc_run.findCard(g, uid);
      if (c) { S_ecc_run.exileCard(g, c); S_ecc_run.log(g, `${S_ecc_run.nm(c)} is exiled.`); }
      return true;
    }
}

export function h_ecc_run_persistSpell(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_ecc_run.tgt(g, ctx);
      if (!c || S_ecc_run.def(c).legendary || S_ecc_run.locate(g, c.uid)?.zone !== 'graveyard') return true;
      once('p', () => { c.enterCtr = { kind: '-1/-1', n: 1 }; S_ecc_run.moveCard(g, c, 'battlefield', { ctl: me }); S_ecc_run.log(g, `${P.name} returns ${S_ecc_run.nm(c)} with a -1/-1 counter.`); });
      return true;
    }
}

export function h_eoc_run_fumigate(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cs = S_eoc_run.allBf(g).filter(c => S_eoc_run.isType(c, 'Creature'));
      let n = 0;
      once('d', () => {
        for (const c of cs) { if (!S_eoc_run.findCard(g, c.uid)) continue; S_eoc_run.moveCard(g, c, 'graveyard'); n++; }
        if (n) { P.life += n; P.gained += n; S_eoc_run.log(g, `${srcName} destroys ${n} creature${n === 1 ? '' : 's'}. ${P.name} gains ${n} life.`); }
      });
      return true;
    }
}

export function h_eoc_run_formless(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const x = g.players.reduce((s, q) => s + q.graveyard.filter(c => S_eoc_run.isType(c, 'Land')).length, 0);
      // X is lands in *your* graveyard
      const n = P.graveyard.filter(c => S_eoc_run.isType(c, 'Land')).length;
      once('t', () => {
        const d: S_eoc_run.CardDef = { id: `tok-formless-${g.nextUid}`, name: 'Shapeshifter', types: ['Creature'], sub: ['Shapeshifter'], cost: { generic: 0 }, colors: [], power: n, toughness: n, text: '', keywords: ['changeling'], token: true };
        // changeling is handled as keyword if the engine supports it; grant all creature types via changeling kw
        S_eoc_run.CARDS[d.id] = { ...d, keywords: ['changeling'] };
        const tok = { name: 'Shapeshifter', p: n, t: n, colors: [] as S_eoc_run.Color[], types: ['Creature'], sub: ['Shapeshifter'], kws: ['changeling', 'deathtouch'] };
        S_eoc_run.createToken(g, me, tok);
        S_eoc_run.log(g, `${srcName} creates a ${n}/${n} Shapeshifter with changeling and deathtouch.`);
      });
      return true;
    }
}

export function h_eoc_run_windgraceLand(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_eoc_run.tgt(g, ctx);
      if (!c || S_eoc_run.locate(g, c.uid)?.zone !== 'graveyard') return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put ${S_eoc_run.nm(c)} onto the battlefield tapped?` })) return true;
      S_eoc_run.moveCard(g, c, 'battlefield', { tapped: true, ctl: me });
      S_eoc_run.log(g, `${P.name} puts ${S_eoc_run.nm(c)} onto the battlefield tapped.`);
      return true;
    }
}

export function h_eoc_run_discLand(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const lands = P.hand.filter(c => S_eoc_run.isType(c, 'Land'));
      if (!lands.length) return true;
      const u = lands.length === 1 ? lands[0].uid : ask<number[]>(key, { pid: me, kind: 'pick', cards: lands, min: 1, max: 1, zone: 'hand', text: `${srcName}: discard a land card.` })[0];
      const c = lands.find(x => x.uid === u) ?? lands[0];
      P.hand = P.hand.filter(x => x !== c); S_eoc_run.putInGy(g, c, 'hand');
      S_eoc_run.log(g, `${P.name} discards ${S_eoc_run.nm(c)}.`);
      return true;
    }
}

export function h_eoc_run_loamcrafter(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const lands = P.hand.filter(c => S_eoc_run.isType(c, 'Land'));
      if (!lands.length) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: discard one or more land cards?` })) return true;
      const pick = ask<number[]>(key + ':d', { pid: me, kind: 'pick', cards: lands, min: 1, max: lands.length, zone: 'hand', text: `${srcName}: discard one or more land cards.` });
      const discarded: S_eoc_run.Card[] = [];
      for (const u of pick) { const c = lands.find(x => x.uid === u); if (c) { P.hand = P.hand.filter(x => x !== c); S_eoc_run.putInGy(g, c, 'hand'); discarded.push(c); } }
      if (!discarded.length) return true;
      S_eoc_run.log(g, `${P.name} discards ${discarded.map(S_eoc_run.nm).join(', ')}.`);
      const gy = P.graveyard.filter(c => !S_eoc_run.isType(c, 'Land') && !['Instant', 'Sorcery'].some(t => S_eoc_run.def(c).types.includes(t)));
      if (!gy.length) return true;
      const ret = ask<number[]>(key + ':r', { pid: me, kind: 'pick', cards: gy, min: 0, max: Math.min(discarded.length, gy.length), zone: 'graveyard', text: `${srcName}: return up to ${discarded.length} nonland permanent card(s) to your hand.` });
      for (const u of ret) { const c = gy.find(x => x.uid === u); if (c) { P.graveyard = P.graveyard.filter(x => x !== c); P.hand.push(c); S_eoc_run.log(g, `${S_eoc_run.nm(c)} returns to ${P.name}'s hand.`); } }
      return true;
    }
}

export function h_eoc_run_vinecrasher(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_eoc_run.evC(ctx);
      const self = S_eoc_run.locate(g, ctx.item.sourceUid)?.c;
      if (!self || S_eoc_run.locate(g, self.uid)?.zone !== 'graveyard') return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: pay {G}{G} to return it to your hand?` })) return true;
      if (!S_eoc_run.pay(g, P, { generic: 0, G: 2 })) return true;
      const z = S_eoc_run.locate(g, self.uid); if (!z || z.zone !== 'graveyard') return true;
      z.p.graveyard = z.p.graveyard.filter(x => x !== self); z.p.hand.push(self);
      S_eoc_run.log(g, `${S_eoc_run.nm(self)} returns to ${P.name}'s hand.`);
      void src;
      return true;
    }
}

export function h_eoc_run_windgraceJudge(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('j', () => {
        for (const o of S_eoc_run.opponents(g, me)) {
          const perms = o.battlefield.filter(c => !S_eoc_run.isType(c, 'Land'));
          if (!perms.length) continue;
          const u = perms.length === 1 ? perms[0].uid : ask<number[]>(`${key}:${o.id}`, { pid: me, kind: 'pick', cards: perms, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: destroy a nonland permanent ${o.name} controls?` })[0];
          const c = perms.find(x => x.uid === u);
          if (c) { S_eoc_run.moveCard(g, c, 'graveyard'); S_eoc_run.log(g, `${S_eoc_run.nm(c)} is destroyed.`); }
        }
      });
      return true;
    }
}

export function h_eoc_run_worldsoul(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const x = typeof e.n === 'number' ? e.n : (ctx.item.x ?? 0);
      const n = S_eoc_run.amt(g, ctx, 'X') || x;
      const pool = [...P.hand, ...P.graveyard].filter(c => S_eoc_run.isType(c, 'Land'));
      if (!pool.length || n <= 0) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: pool, min: 0, max: Math.min(n, pool.length), zone: 'hand', text: `${srcName}: put up to ${n} land card(s) from your hand and/or graveyard onto the battlefield tapped.` });
      for (const u of pick) {
        const c = pool.find(x => x.uid === u); if (!c) continue;
        S_eoc_run.moveCard(g, c, 'battlefield', { tapped: true, ctl: me });
        S_eoc_run.log(g, `${P.name} puts ${S_eoc_run.nm(c)} onto the battlefield tapped.`);
      }
      return true;
    }
}

export function h_eoc_run_emry(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_eoc_run.tgt(g, ctx);
      if (!c || S_eoc_run.locate(g, c.uid)?.zone !== 'graveyard') return true;
      c.mayPlay = g.turn;
      S_eoc_run.log(g, `${P.name} may cast ${S_eoc_run.nm(c)} this turn.`);
      return true;
    }
}

export function h_eoc_run_exileGy(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const pid = S_eoc_run.tgtPl(ctx); if (pid === undefined) return true;
      const q = g.players[pid];
      const cs = q.graveyard.slice();
      once('e', () => { for (const c of cs) { q.graveyard = q.graveyard.filter(x => x !== c); q.exile.push(c); } if (cs.length) S_eoc_run.log(g, `${q.name}'s graveyard is exiled.`); });
      return true;
    }
}

export function h_eoc_run_rakdosCharm3(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('d', () => {
        for (const c of S_eoc_run.allBf(g).filter(x => S_eoc_run.isType(x, 'Creature'))) {
          S_eoc_run.dealDamage(g, c.id, c, { player: S_eoc_run.ctl(c) }, 1);
        }
      });
      return true;
    }
}

export function h_eoc_run_multaniRet(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const lands = P.battlefield.filter(c => S_eoc_run.isType(c, 'Land'));
      if (lands.length < 2) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: lands, min: 2, max: 2, zone: 'battlefield', text: `${srcName}: return two lands you control to their owners' hands.` });
      if (pick.length < 2) return true;
      for (const u of pick) { const c = lands.find(x => x.uid === u); if (c) S_eoc_run.moveCard(g, c, 'hand'); }
      const self = S_eoc_run.locate(g, ctx.item.sourceUid)?.c;
      if (self && S_eoc_run.locate(g, self.uid)?.zone === 'graveyard') {
        const loc = S_eoc_run.locate(g, self.uid)!;
        loc.p.graveyard = loc.p.graveyard.filter(x => x !== self);
        loc.p.hand.push(self);
        S_eoc_run.log(g, `${S_eoc_run.nm(self)} returns to ${P.name}'s hand.`);
      }
      return true;
    }
}

export function h_fdc_run_consumedGreed(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const opp = S_fdc_run.tgtPl(ctx, 0) ?? S_fdc_run.opponents(g, me)[0]?.id;
      if (opp === undefined) return true;
      once('x', () => {
        const cs = g.players[opp].battlefield.filter(c => S_fdc_run.isType(c, 'Creature'));
        if (cs.length) {
          const mx = Math.max(...cs.map(c => S_fdc_run.power(g, c)));
          const opts = cs.filter(c => S_fdc_run.power(g, c) === mx);
          const pick = opts.length === 1 ? opts[0] : opts.find(c => c.uid === (ask<number[]>(key + ':s', { pid: me, kind: 'pick', cards: opts, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: ${g.players[opp].name} sacrifices a greatest-power creature.` })[0] ?? -1)) ?? opts[0];
          if (pick) S_fdc_run.sacrifice(g, pick);
        }
        const src = ctx.item.card;
        if (src?.giftPromised) {
          const gy = S_fdc_run.tgt(g, ctx, 1);
          if (gy) { S_fdc_run.moveCard(g, gy, 'hand'); S_fdc_run.log(g, `${P.name} returns ${S_fdc_run.nm(gy)} to their hand (gift was promised).`); }
        }
      });
      return true;
    }
}

export function h_fdc_run_emeria(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const land = ctx.item.evCard;
      const card = S_fdc_run.tgt(g, ctx);
      if (!card) return true;
      const plains = land && S_fdc_run.isTypeOrSub(S_fdc_run.def(land), 'Plains');
      const dest = plains && ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put ${S_fdc_run.nm(card)} onto the battlefield instead of into your hand?` });
      once('x', () => {
        if (dest) { S_fdc_run.enter(g, card, me, {}); S_fdc_run.log(g, `${srcName} returns ${S_fdc_run.nm(card)} to the battlefield.`); }
        else { S_fdc_run.moveCard(g, card, 'hand'); S_fdc_run.log(g, `${srcName} returns ${S_fdc_run.nm(card)} to ${P.name}'s hand.`); }
      });
      return true;
    }
}

export function h_fdc_run_spitFlame(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const card = S_fdc_run.locate(g, ctx.item.sourceUid)?.c;
      const zone = S_fdc_run.locate(g, ctx.item.sourceUid);
      if (!card || zone?.zone !== 'graveyard') return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: pay {R} to return it to your hand?` })) return true;
      if (!S_fdc_run.pay(g, P, { generic: 0, R: 1 })) return true;
      once('x', () => { S_fdc_run.moveCard(g, card, 'hand'); S_fdc_run.log(g, `${P.name} returns ${S_fdc_run.nm(card)} to their hand.`); });
      return true;
    }
}

export function h_fdc_run_zulCast(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_fdc_run.tgt(g, ctx);
      if (!c) return true;
      once('x', () => { c.mayPlay = g.turn; S_fdc_run.log(g, `${P.name} may cast ${S_fdc_run.nm(c)} from their graveyard this turn.`); });
      return true;
    }
}

export function h_fic_run_celesLoot(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const n0 = P.hand.length;
      const pick = n0 ? ask<number[]>(key, { pid: me, kind: 'pick', cards: P.hand, min: 0, max: n0, zone: 'hand', text: 'Discard any number of cards, then draw that many plus one.' }) : [];
      once('c', () => {
        const cs = P.hand.filter(x => pick.includes(x.uid));
        for (const c of cs) { P.hand = P.hand.filter(x => x !== c); S_fic_run.putInGy(g, c, 'hand'); c.discarded = g.turn as never; }
        S_fic_run.draw(g, me, cs.length + 1);
        if (cs.length) S_fic_run.log(g, `${P.name} discards ${cs.length}, then draws ${cs.length + 1}.`);
        else S_fic_run.log(g, `${P.name} draws 1.`);
      });
      return true;
    }
}

export function h_fic_run_celesCounters(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const evs: S_fic_run.Card[] = (ctx.item as { evCards?: S_fic_run.Card[] }).evCards ?? (S_fic_run.evC(ctx) ? [S_fic_run.evC(ctx)!] : []);
      const ok = evs.some(c => (c as S_fic_run.Card & { fromZone?: string }).fromZone === 'graveyard' || c.castFrom === 'graveyard');
      if (!ok) return true;
      once('cc', () => { for (const c of P.battlefield.filter(x => S_fic_run.isType(x, 'Creature'))) S_fic_run.addCounters(g, c, '+1/+1', 1); S_fic_run.log(g, `${srcName} puts a +1/+1 counter on each creature ${P.name} controls.`); });
      return true;
    }
}

export function h_fic_run_bladeBeam(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('bb', () => {
        const tapped = S_fic_run.bf(g).filter(c => S_fic_run.isType(c, 'Creature') && c.tapped);
        const byCtl = new Map<number, S_fic_run.Card[]>();
        for (const c of tapped) { const k = c.owner; const a = byCtl.get(k) ?? []; a.push(c); byCtl.set(k, a); }
        const chosen: S_fic_run.Card[] = [];
        for (const [pid, cs] of byCtl) {
          if (cs.length === 1) chosen.push(cs[0]);
          else {
            const pick = ask<number[]>(key + ':' + pid, { pid: me, kind: 'pick', cards: cs, min: 0, max: 1, zone: 'battlefield', text: `Blade Beam: destroy a tapped creature ${g.players[pid].name} controls?` });
            const c = cs.find(x => pick.includes(x.uid)); if (c) chosen.push(c);
          }
        }
        for (const c of chosen) { S_fic_run.moveCard(g, c, 'graveyard'); S_fic_run.log(g, `${S_fic_run.nm(c)} is destroyed.`); }
      });
      return true;
    }
}

export function h_fic_run_omnislash(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('om', () => { for (const c of [...S_fic_run.bf(g)].filter(x => S_fic_run.isType(x, 'Creature') && x.tapped)) { S_fic_run.moveCard(g, c, 'graveyard'); S_fic_run.log(g, `${S_fic_run.nm(c)} is destroyed.`); } });
      return true;
    }
}

export function h_fic_run_damningVerdict(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('dv', () => { for (const c of [...S_fic_run.bf(g)].filter(x => S_fic_run.isType(x, 'Creature') && !S_fic_run.kindsOn(x).length)) S_fic_run.moveCard(g, c, 'graveyard'); });
      return true;
    }
}

export function h_fic_run_endlessDetour(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      // Best-effort: target is on stack or we pick a card
      once('ed', () => {
        const c = S_fic_run.tgt(g, ctx) ?? S_fic_run.evC(ctx);
        if (!c) return;
        const owner = g.players[c.owner];
        const top = ask<boolean>(key, { pid: c.owner, kind: 'may', text: `Put ${S_fic_run.nm(c)} on top of your library? (No = bottom.)` });
        const loc = S_fic_run.locate(g, c.uid);
        if (loc?.zone === 'battlefield' || loc?.zone === 'graveyard' || loc?.zone === 'exile') {
          /* stack: mark to move */
        }
        S_fic_run.moveCard(g, c, top ? 'top' : 'bottom');
      });
      return true;
    }
}

export function h_fic_run_fandaniel(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('fa', () => {
        const nIS = P.graveyard.filter(c => S_fic_run.isType(c, 'Instant') || S_fic_run.isType(c, 'Sorcery')).length;
        for (const o of S_fic_run.opponents(g, me)) {
          const nontok = o.battlefield.filter(c => S_fic_run.isType(c, 'Creature') && !c.token);
          const yes = nontok.length ? ask<boolean>(key + ':' + o.id, { pid: o.id, kind: 'may', text: `Sacrifice a nontoken creature? If you don't, lose ${2 * nIS} life.` }) : false;
          if (yes) {
            const pick = ask<number[]>(key + ':s' + o.id, { pid: o.id, kind: 'pick', cards: nontok, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a nontoken creature.' });
            const c = nontok.find(x => pick.includes(x.uid)); if (c) S_fic_run.sacrifice(g, c);
          } else if (nIS) S_fic_run.loseLife(g, o.id, 2 * nIS);
        }
      });
      return true;
    }
}

export function h_fic_run_flayerDmg(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const ev = S_fic_run.evC(ctx);
      if (!ev || ((ev as S_fic_run.Card & { fromZone?: string }).fromZone !== 'graveyard' && ev.castFrom !== 'graveyard' && ev !== src)) {
        // still trigger for self if it entered from gy; if unknown, only run when fromZone set or it's the Flayer itself entering? Oracle: enters from your graveyard
        if (!ev || (ev as S_fic_run.Card & { fromZone?: string }).fromZone !== 'graveyard') return true;
      }
      const t = S_fic_run.tgt(g, ctx);
      once('fl', () => { if (ev) S_fic_run.dealDamage(g, ev.id, ev, t ? { card: t } : { player: S_fic_run.tgtPl(ctx) ?? S_fic_run.opponents(g, me)[0]?.id }, S_fic_run.power(g, ev)); });
      return true;
    }
}

export function h_fic_run_rejoinFight(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('rf', () => {
        const gy = [...P.graveyard.filter(c => S_fic_run.isType(c, 'Creature'))];
        const chosen: S_fic_run.Card[] = [];
        const opps = S_fic_run.opponents(g, me);
        // starting with the next opponent in turn order
        const start = (me + 1) % g.players.length;
        const order = [...g.players.slice(start), ...g.players.slice(0, start)].filter(p => p.id !== me && !p.lost);
        for (const o of order) {
          const left = gy.filter(c => !chosen.includes(c)); if (!left.length) break;
          const pick = ask<number[]>(key + ':' + o.id, { pid: o.id, kind: 'pick', cards: left, min: 1, max: 1, zone: 'graveyard', text: 'Choose a creature card in that graveyard.' });
          const c = left.find(x => pick.includes(x.uid)); if (c) chosen.push(c);
        }
        for (const c of chosen) { S_fic_run.moveCard(g, c, 'battlefield', { ctl: me }); S_fic_run.log(g, `${S_fic_run.nm(c)} returns under ${P.name}'s control.`); }
      });
      return true;
    }
}

export function h_fic_run_sephirothCells(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx);
      once('sc', () => {
        if (t) S_fic_run.addCounters(g, t, 'cell', 1);
        for (const c of P.battlefield.filter(x => S_fic_run.isType(x, 'Creature') && S_fic_run.isModified(g, x))) {
          (c as S_fic_run.Card & { basePT?: { p: number; t: number; turn: number } }).basePT = { p: 7, t: 5, turn: g.turn };
        }
        S_fic_run.log(g, 'Modified creatures you control have base power and toughness 7/5 until end of turn.');
      });
      return true;
    }
}

export function h_fic_run_sephirothReunion(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src || S_fic_run.locate(g, src.uid)?.zone !== 'graveyard') return true;
      once('sr', () => { S_fic_run.moveCard(g, src, 'battlefield', { ctl: me, tapped: true }); });
      return true;
    }
}

export function h_fic_run_sepulchral(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('sep', () => {
        for (const o of S_fic_run.opponents(g, me)) {
          const cs = o.graveyard.filter(c => S_fic_run.isType(c, 'Creature'));
          if (!cs.length) continue;
          const pick = ask<number[]>(key + ':' + o.id, { pid: me, kind: 'pick', cards: cs, min: 0, max: 1, zone: 'graveyard', text: `Return a creature from ${o.name}'s graveyard?` });
          const c = cs.find(x => pick.includes(x.uid)); if (c) S_fic_run.moveCard(g, c, 'battlefield', { ctl: me });
        }
      });
      return true;
    }
}

export function h_fic_run_stitchTogether(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = S_fic_run.tgt(g, ctx); if (!c) return true;
      once('stg', () => { S_fic_run.moveCard(g, c, P.graveyard.length >= 7 ? 'battlefield' : 'hand', { ctl: me }); });
      return true;
    }
}

export function h_fic_run_meteorExtras(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const fromExile = ctx.item.card?.castFrom === 'exile';
      if (!fromExile) return true;
      once('me', () => {
        for (const o of S_fic_run.opponents(g, me)) {
          const cs = o.battlefield.filter(c => S_fic_run.isType(c, 'Artifact') || S_fic_run.isType(c, 'Land'));
          if (!cs.length) continue;
          const pick = ask<number[]>(key + ':' + o.id, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: `Destroy an artifact or land ${o.name} controls.` });
          const c = cs.find(x => pick.includes(x.uid)); if (c) S_fic_run.moveCard(g, c, 'graveyard');
        }
      });
      return true;
    }
}

export function h_fic_run_unfinished(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const cr = S_fic_run.tgt(g, ctx, 0); const a = S_fic_run.tgt(g, ctx, 1); const b = S_fic_run.tgt(g, ctx, 2);
      once('uf', () => {
        if (cr) S_fic_run.moveCard(g, cr, 'battlefield', { ctl: me });
        for (const aura of [a, b]) if (aura && cr) { S_fic_run.moveCard(g, aura, 'battlefield', { ctl: me }); aura.attachedTo = cr.uid; }
      });
      return true;
    }
}

export function h_soc_leftovers_run_windsRath(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('wr', () => {
        const all = g.players.flatMap(q => q.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') && !g.players.some(r => r.battlefield.some(a => a.attachedTo === c.uid && S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(a)).includes('Aura')))));
        for (const c of all) { S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(c)} is destroyed.`); S_soc_leftovers_run.moveCard(g, c, 'graveyard'); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_animateDead(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const aura = src; if (!aura) return true;
      const t = S_soc_leftovers_run.tgt(g, ctx) ?? (aura.attachedTo !== undefined ? S_soc_leftovers_run.locate(g, aura.attachedTo)?.c : undefined);
      if (!t) return true;
      once('ad', () => {
        S_soc_leftovers_run.moveCard(g, t, 'battlefield', { ctl: me });
        aura.attachedTo = t.uid;
        (aura as S_soc_leftovers_run.Card & { animHost?: number }).animHost = t.uid;
        S_soc_leftovers_run.log(g, `${P.name} returns ${S_soc_leftovers_run.nm(t)} and attaches Animate Dead.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_animateDeadLeave(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const hostUid = (src as S_soc_leftovers_run.Card & { animHost?: number })?.animHost;
      const host = hostUid !== undefined ? S_soc_leftovers_run.findCard(g, hostUid) : undefined;
      if (host) once('adl', () => { S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(host)} is sacrificed (Animate Dead).`); S_soc_leftovers_run.sacrifice(g, host); });
      return true;
    }
}

export function h_soc_leftovers_run_furygale(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('fg', () => {
        for (const o of S_soc_leftovers_run.opponents(g, me)) {
          for (let i = 0; i < 2; i++) {
            const tok = S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.ELEM_UR(3, 3, ['flying', 'haste']));
            tok.mustAtk = { pid: o.id, t: g.turn };
          }
        }
        S_soc_leftovers_run.log(g, `${P.name} creates Elementals that must attack each opponent.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_netherTraitor(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const loc = src ? S_soc_leftovers_run.locate(g, src.uid) : undefined;
      if (!loc || loc.zone !== 'graveyard') return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Pay {B} to return Nether Traitor to the battlefield?' });
      if (yes) once('nt', () => { S_soc_leftovers_run.moveCard(g, src!, 'battlefield', { ctl: me }); S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(src!)} returns to the battlefield.`); });
      return true;
    }
}

export function h_soc_leftovers_run_witherLand(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('wl', () => {
        const lands = P.graveyard.filter(c => S_soc_leftovers_run.isType(c, 'Land'));
        if (!lands.length) return;
        const a = lands.length === 1 ? [lands[0].uid] : ask<number[]>(key, { pid: me, kind: 'pick', cards: lands, min: 1, max: 1, zone: 'graveyard', text: 'Return a land card to your hand.' });
        const c = lands.find(x => a.includes(x.uid)); if (c) { P.graveyard = P.graveyard.filter(x => x !== c); P.hand.push(c); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_deadlyBrew(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('db', () => {
        let youSac = false;
        for (const q of S_soc_leftovers_run.alive(g)) {
          const cs = q.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') || S_soc_leftovers_run.isType(c, 'Planeswalker'));
          if (!cs.length) continue;
          const a = cs.length === 1 ? [cs[0].uid] : ask<number[]>(key + ':' + q.id, { pid: q.id, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a creature or planeswalker.' });
          const c = cs.find(x => a.includes(x.uid));
          if (c) { if (q.id === me) youSac = true; S_soc_leftovers_run.sacrifice(g, c); }
        }
        if (youSac) {
          const gy = P.graveyard.filter(c => S_soc_leftovers_run.isPermanentCard(S_soc_leftovers_run.def(c)));
          if (gy.length) {
            const a = ask<number[]>(key + ':ret', { pid: me, kind: 'pick', cards: gy, min: 0, max: 1, zone: 'graveyard', text: 'Return a permanent card from your graveyard to your hand?' });
            const c = gy.find(x => a.includes(x.uid)); if (c) { P.graveyard = P.graveyard.filter(x => x !== c); P.hand.push(c); }
          }
        }
      });
      return true;
    }
}

export function h_soc_leftovers_run_augusta(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('ag', () => {
        let n = 0;
        for (const q of S_soc_leftovers_run.alive(g)) {
          if (!q.graveyard.length) continue;
          const a = q.graveyard.length === 1 ? [q.graveyard[0].uid] : ask<number[]>(key + ':' + q.id, { pid: q.id, kind: 'pick', cards: q.graveyard, min: 1, max: 1, zone: 'graveyard', text: 'Exile a card from your graveyard.' });
          const c = q.graveyard.find(x => a.includes(x.uid));
          if (c) { q.graveyard = q.graveyard.filter(x => x !== c); q.exile.push(c); if (!S_soc_leftovers_run.isType(c, 'Land')) n++; }
        }
        const t = S_soc_leftovers_run.tgt(g, ctx);
        if (t && n) S_soc_leftovers_run.addCounters(g, t, '+1/+1', n);
      });
      return true;
    }
}

export function h_soc_leftovers_run_sevinneCopy(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const fromGy = ctx.item.card?.castFrom === 'flashback' || ctx.item.flashback || ctx.item.card?.castFrom === 'graveyard';
      if (fromGy) {
        const yes = ask<boolean>(key, { pid: me, kind: 'may', text: "Copy Sevinne's Reclamation?" });
        if (yes && ctx.item.card) { S_soc_leftovers_run.copySpell(g, api, ctx.item.card.uid, me); S_soc_leftovers_run.twinPlus(g, api.ctx, ctx.item.card.uid, me); }
      }
      return true;
    }
}

export function h_soc_leftovers_run_conspiracyAtk(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Pay {1} and discard a card to draw a card?' });
      if (yes && P.hand.length) once('ca2', () => {
        const a = P.hand.length === 1 ? [P.hand[0].uid] : ask<number[]>(key + ':d', { pid: me, kind: 'pick', cards: P.hand, min: 1, max: 1, zone: 'hand', text: 'Discard a card.' });
        const c = P.hand.find(x => a.includes(x.uid));
        if (c) { P.hand = P.hand.filter(x => x !== c); S_soc_leftovers_run.putInGy(g, c, 'hand'); S_soc_leftovers_run.draw(g, me, 1); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_conspiracyDisc(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('cd', () => {
        const gy = P.graveyard.filter(c => !S_soc_leftovers_run.isType(c, 'Land') && c.fromBfT !== g.turn);
        // recently discarded nonlands in gy
        const cands = P.graveyard.filter(c => !S_soc_leftovers_run.isType(c, 'Land'));
        if (!cands.length) return;
        const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'graveyard', text: 'Exile a discarded nonland card? You may cast it this turn.' });
        const c = cands.find(x => a.includes(x.uid));
        if (c) { P.graveyard = P.graveyard.filter(x => x !== c); P.exile.push(c); c.mayPlay = g.turn; }
        void gy;
      });
      return true;
    }
}

export function h_soc_leftovers_run_hofri(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); if (!ev) return true;
      once('hf', () => {
        const loc = S_soc_leftovers_run.locate(g, ev.uid);
        if (loc?.zone === 'graveyard') S_soc_leftovers_run.moveCard(g, ev, 'exile');
        const tok = S_soc_leftovers_run.createToken(g, me, ev.id);
        tok.addSub = [...(tok.addSub ?? []), 'Spirit'];
        (g.delayed ??= []).push({ at: 'endStep', turnAfter: 99999, controller: me, sourceId: ctx.item.sourceId, sourceUid: tok.uid, label: `return ${S_soc_leftovers_run.nm(ev)}`, effects: [] as S_soc_leftovers_run.Effect[] });
        S_soc_leftovers_run.log(g, `${P.name} creates a Spirit copy of ${S_soc_leftovers_run.nm(ev)}.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_warsinger(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const t = S_soc_leftovers_run.tgt(g, ctx); const dmg = ctx.item.event?.amount ?? 0;
      if (t && S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(t)) <= dmg && S_soc_leftovers_run.locate(g, t.uid)?.zone === 'graveyard') {
        const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Return ${S_soc_leftovers_run.nm(t)} to the battlefield?` });
        if (yes) once('ws', () => { S_soc_leftovers_run.moveCard(g, t, 'battlefield', { ctl: me }); });
      }
      return true;
    }
}

export function h_soc_leftovers_run_timepiece(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('tp', () => {
        if (!P.graveyard.length) return;
        const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: P.graveyard, min: 0, max: P.graveyard.length, zone: 'graveyard', text: 'Shuffle any number of cards from your graveyard into your library.' });
        const cs = P.graveyard.filter(c => a.includes(c.uid));
        P.graveyard = P.graveyard.filter(c => !cs.includes(c));
        P.library.push(...cs); S_soc_leftovers_run.shuffle(g, P.library);
      });
      return true;
    }
}

export function h_soc_leftovers_run_kineticOoze(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const t = S_soc_leftovers_run.tgt(g, ctx); const x = S_soc_leftovers_run.evX(ctx);
      once('ko', () => {
        if (t && S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(t)) <= x) { S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(t)} is destroyed.`); S_soc_leftovers_run.moveCard(g, t, 'graveyard'); }
        if (x >= 5) S_soc_leftovers_run.draw(g, me, 1);
        if (x >= 10) {
          const cr = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') && c.uid !== src?.uid);
          for (const c of cr) S_soc_leftovers_run.doubleP1(g, c);
        }
      });
      return true;
    }
}

export function h_trek_ezri(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const s = ctx.item.card; if (!s || s.origId) return true;
      const cands = P.graveyard.filter(c => S_trek.isType(c, 'Creature') && c.fromBfT === g.turn);
      if (!cands.length) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'graveyard', text: `${srcName}: you may have her enter as a copy of a creature card in your graveyard that was put there from the battlefield this turn.` });
      const t = cands.find(c => c.uid === a[0]); if (!t) return true;
      once('x', () => { S_trek.becomeCopy(g, s, t, { name: 'Ezri Dax, Newly Joined', addTypes: [], addSub: ['Trill'] }); const d = S_trek.CARDS[s.id]; if (d) { d.legendary = true; } });
      return true;
    }
}

export function h_trek_guardian(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const ev = ctx.item.evCard; if (!ev) return true;
      const name = S_trek.def(ev).name;
      const same = P.battlefield.some(c => c !== ev && S_trek.isType(c, 'Creature') && S_trek.def(c).name === name)
        || P.graveyard.some(c => S_trek.isType(c, 'Creature') && S_trek.def(c).name === name);
      if (!same) S_trek.draw(g, me, 1);
      return true;
    }
}

export function h_trek_botanyExile(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      for (const o of S_trek.opponents(g, me)) {
        if (!o.graveyard.length) continue;
        const a = ask<number[]>(`${key}:o${o.id}`, { pid: o.id, kind: 'pick', cards: [...o.graveyard], min: 1, max: 1, zone: 'graveyard', text: `${srcName}: exile a card from your graveyard.` });
        once(`o${o.id}`, () => {
          const c = o.graveyard.find(x => x.uid === a[0]);
          if (c) { o.graveyard = o.graveyard.filter(x => x !== c); o.exile.push(c); c.exBy = ctx.item.sourceUid; S_trek.log(g, `${o.name} exiles ${S_trek.nm(c)}.`); }
        });
      }
      if (P.graveyard.length) {
        const a = ask<number[]>(`${key}:you`, { pid: me, kind: 'pick', cards: [...P.graveyard], min: 0, max: 1, zone: 'graveyard', text: `${srcName}: you may exile a card from your graveyard.` });
        once('you', () => {
          const c = P.graveyard.find(x => x.uid === a[0]);
          if (c) { P.graveyard = P.graveyard.filter(x => x !== c); P.exile.push(c); c.exBy = ctx.item.sourceUid; S_trek.log(g, `${P.name} exiles ${S_trek.nm(c)}.`); }
        });
      }
      return true;
    }
}

export function h_trek_botanyReturn(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const cs = g.players.flatMap(p => p.exile.filter(c => c.exBy === ctx.item.sourceUid && c.owner === me && S_trek.isType(c, 'Creature')));
      once('r', () => {
        for (const c of cs) { const q = g.players[c.owner]; q.exile = q.exile.filter(x => x !== c); delete c.exBy; S_trek.enter(g, c, me, {}); }
        if (cs.length) S_trek.log(g, `${cs.map(S_trek.nm).join(', ')} return to the battlefield.`);
      });
      return true;
    }
}

export function h_trek_sins(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const pid = S_trek.tPlayer(g, ctx, 0); if (pid === undefined) return true;
      const q = g.players[pid];
      const n = q.graveyard.filter(c => S_trek.isType(c, 'Creature')).length;
      once('x', () => {
        const gy = [...q.graveyard];
        for (const c of gy) { q.graveyard = q.graveyard.filter(x => x !== c); q.exile.push(c); }
        S_trek.log(g, `${q.name}'s graveyard is exiled (${n} creature card${n === 1 ? '' : 's'}).`);
        for (const o of S_trek.opponents(g, me)) S_trek.loseLife(g, o.id, n);
      });
      return true;
    }
}

export function h_trek_stonespeaker(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const ids = [...new Set((ctx.item.targets ?? []).map(t => t?.player).filter((x): x is number => x !== undefined))];
      once('x', () => {
        for (const pid of ids) {
          const q = g.players[pid];
          const gy = [...q.graveyard];
          for (const c of gy) { q.graveyard = q.graveyard.filter(x => x !== c); q.exile.push(c); }
          if (gy.length) S_trek.log(g, `${q.name}'s graveyard is exiled.`);
        }
      });
      return true;
    }
}

export function h_trek_kahlessPromise(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('r', () => {
        const cs = P.graveyard.filter(c => S_trek.isType(c, 'Creature') && S_trek.isTypeOrSub(S_trek.def(c), 'Klingon') || S_trek.isType(c, 'Creature') && S_trek.isTypeOrSub(S_trek.def(c), 'Warrior'));
        // The sacrificed card is already in the graveyard; "all other" excludes it — last sacrificed this resolution is ctx.chosen
        const skip = new Set((ctx.chosen ?? []).map(c => c.uid));
        for (const c of cs) {
          if (skip.has(c.uid)) continue;
          P.graveyard = P.graveyard.filter(x => x !== c);
          S_trek.enter(g, c, me, {});
        }
        S_trek.log(g, `${P.name} returns Klingon and Warrior creature cards from their graveyard to the battlefield.`);
      });
      return true;
    }
}

export function h_trek_voq(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const s = ctx.item.card; if (!s || s.origId) return true;
      const cands = g.players.flatMap(p => p.graveyard.filter(c => S_trek.isType(c, 'Creature')));
      if (!cands.length) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'graveyard', text: `${srcName}: you may have him enter as a copy of a creature card in a graveyard.` });
      const t = cands.find(c => c.uid === a[0]); if (!t) return true;
      once('x', () => { S_trek.becomeCopy(g, s, t, { addSub: ['Klingon', 'Spy'] }); (s.pkw ??= []).push('menace'); });
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "necroDiscard": h_b3_run_necroDiscard,
  "necroDraw": h_b3_run_necroDraw,
  "necroRet": h_b3_run_necroRet,
  "sawInHalf": h_b3_run_sawInHalf,
  "sixAttack": h_b3_run_sixAttack,
  "riteOfFlame": h_b3_run_riteOfFlame,
  "whip": h_b3_run_whip,
  "kaya": h_b3_run_kaya,
  "harness": h_b3_run_harness,
  "breach": h_b3_run_breach,
  "scrap": h_b3_run_scrap,
  "agadeem": h_b3_run_agadeem,
});
registerHandlers('b4-run', {
  "dirgeReturn": h_b4_run_dirgeReturn,
  "pastInFlames": h_b4_run_pastInFlames,
  "betraysTake": h_b4_run_betraysTake_tergridTake,
  "tergridTake": h_b4_run_betraysTake_tergridTake,
  "forgottenCellar": h_b4_run_forgottenCellar,
});
registerHandlers('b4d-run', {
  "scarabGod": h_b4d_run_scarabGod,
  "scarabUpkeep": h_b4d_run_scarabUpkeep,
  "scarabDies": h_b4d_run_scarabDies,
  "returnSelfGy": h_b4d_run_returnSelfGy,
  "lazotep": h_b4d_run_lazotep,
});
registerHandlers('b4f-run', {
  "gearhulk": h_b4f_run_gearhulk,
  "portal": h_b4f_run_portal,
  "mantle": h_b4f_run_mantle,
  "dour": h_b4f_run_dour,
  "valakutLandfall": h_b4f_run_valakutLandfall,
  "valakutEnd": h_b4f_run_valakutEnd,
  "eerie": h_b4f_run_eerie,
  "tortured": h_b4f_run_tortured,
});
registerHandlers('b4g-run', {
  "noop": h_b4g_run_noop,
  "welder": h_b4g_run_welder,
  "alesha": h_b4g_run_alesha,
  "locust": h_b4g_run_locust,
  "locustRet": h_b4g_run_locustRet,
  "jarad": h_b4g_run_jarad,
  "colossal": h_b4g_run_colossal,
  "brassDragon": h_b4g_run_brassDragon,
});
registerHandlers('p3c-run', {
  "bidding": h_p3c_run_bidding,
  "witchKing": h_p3c_run_witchKing,
});
registerHandlers('p3d-run', {
  "necroEtb": h_p3d_run_necroEtb,
  "necroLtb": h_p3d_run_necroLtb,
});
registerHandlers('ecc-run', {
  "enduranceGy": h_ecc_run_enduranceGy,
  "hauntingVoyage": h_ecc_run_hauntingVoyage,
  "reaperSteal": h_ecc_run_reaperSteal,
  "dreadTiller": h_ecc_run_dreadTiller,
  "pucaCovenant": h_ecc_run_pucaCovenant,
  "scorpionReturn": h_ecc_run_scorpionReturn,
  "scorpionRetNow": h_ecc_run_scorpionRetNow,
  "puppeteer": h_ecc_run_puppeteer,
  "exileUid": h_ecc_run_exileUid,
  "persistSpell": h_ecc_run_persistSpell,
});
registerHandlers('eoc-run', {
  "fumigate": h_eoc_run_fumigate,
  "formless": h_eoc_run_formless,
  "windgraceLand": h_eoc_run_windgraceLand,
  "discLand": h_eoc_run_discLand,
  "loamcrafter": h_eoc_run_loamcrafter,
  "vinecrasher": h_eoc_run_vinecrasher,
  "windgraceJudge": h_eoc_run_windgraceJudge,
  "worldsoul": h_eoc_run_worldsoul,
  "emry": h_eoc_run_emry,
  "exileGy": h_eoc_run_exileGy,
  "rakdosCharm3": h_eoc_run_rakdosCharm3,
  "multaniRet": h_eoc_run_multaniRet,
});
registerHandlers('fdc-run', {
  "consumedGreed": h_fdc_run_consumedGreed,
  "emeria": h_fdc_run_emeria,
  "spitFlame": h_fdc_run_spitFlame,
  "zulCast": h_fdc_run_zulCast,
});
registerHandlers('fic-run', {
  "celesLoot": h_fic_run_celesLoot,
  "celesCounters": h_fic_run_celesCounters,
  "bladeBeam": h_fic_run_bladeBeam,
  "omnislash": h_fic_run_omnislash,
  "damningVerdict": h_fic_run_damningVerdict,
  "endlessDetour": h_fic_run_endlessDetour,
  "fandaniel": h_fic_run_fandaniel,
  "flayerDmg": h_fic_run_flayerDmg,
  "rejoinFight": h_fic_run_rejoinFight,
  "sephirothCells": h_fic_run_sephirothCells,
  "sephirothReunion": h_fic_run_sephirothReunion,
  "sepulchral": h_fic_run_sepulchral,
  "stitchTogether": h_fic_run_stitchTogether,
  "meteorExtras": h_fic_run_meteorExtras,
  "unfinished": h_fic_run_unfinished,
});
registerHandlers('soc-leftovers-run', {
  "windsRath": h_soc_leftovers_run_windsRath,
  "animateDead": h_soc_leftovers_run_animateDead,
  "animateDeadLeave": h_soc_leftovers_run_animateDeadLeave,
  "furygale": h_soc_leftovers_run_furygale,
  "netherTraitor": h_soc_leftovers_run_netherTraitor,
  "witherLand": h_soc_leftovers_run_witherLand,
  "deadlyBrew": h_soc_leftovers_run_deadlyBrew,
  "augusta": h_soc_leftovers_run_augusta,
  "sevinneCopy": h_soc_leftovers_run_sevinneCopy,
  "conspiracyAtk": h_soc_leftovers_run_conspiracyAtk,
  "conspiracyDisc": h_soc_leftovers_run_conspiracyDisc,
  "hofri": h_soc_leftovers_run_hofri,
  "warsinger": h_soc_leftovers_run_warsinger,
  "timepiece": h_soc_leftovers_run_timepiece,
  "kineticOoze": h_soc_leftovers_run_kineticOoze,
});
registerHandlers('trek', {
  "ezri": h_trek_ezri,
  "guardian": h_trek_guardian,
  "botanyExile": h_trek_botanyExile,
  "botanyReturn": h_trek_botanyReturn,
  "sins": h_trek_sins,
  "stonespeaker": h_trek_stonespeaker,
  "kahlessPromise": h_trek_kahlessPromise,
  "voq": h_trek_voq,
});
