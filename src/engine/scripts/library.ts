/** Hand-written card scripts and runtime bodies grouped by mechanic: library (engine cleanup Phase 5a).
 *
 * Pure regrouping of the former batch-named modules (frc, trek, soc, fic, ecc, eoc, fdc, b3, b4, b4d-b4g, p3c, p3d, p4b).
 * Card entries are keyed by card name + exact normalized leftover line, as before, and every runtime kind string is unchanged.
 * Each block destructures the helpers of the module its entries came from (scripts/defs/*), so entry text is unchanged. */
import * as D_scripts from './defs/scripts';
import * as D_trek_scripts from './defs/trek-scripts';
import * as D_soc_scripts from './defs/soc-scripts';
import * as D_soc_leftovers from './defs/soc-leftovers';
import * as D_fic_leftovers from './defs/fic-leftovers';
import * as D_ecc_scripts from './defs/ecc-scripts';
import * as D_eoc_scripts from './defs/eoc-scripts';
import * as D_fdc_scripts from './defs/fdc-scripts';
import * as D_b3_scripts from './defs/b3-scripts';
import * as D_b4_scripts from './defs/b4-scripts';
import * as D_b4e_scripts from './defs/b4e-scripts';
import * as D_b4f_scripts from './defs/b4f-scripts';
import * as D_b4g_scripts from './defs/b4g-scripts';
import * as D_p3c_scripts from './defs/p3c-scripts';
import * as D_p3d_scripts from './defs/p3d-scripts';
import * as D_p4b_scripts from './defs/p4b-scripts';
import * as S_b3_run from './support/b3-run';
import * as S_b4_run from './support/b4-run';
import * as S_b4d_run from './support/b4d-run';
import * as S_b4f_run from './support/b4f-run';
import * as S_b4g_run from './support/b4g-run';
import * as S_p3c_run from './support/p3c-run';
import * as S_ecc_run from './support/ecc-run';
import * as S_eoc_run from './support/eoc-run';
import * as S_fdc_run from './support/fdc-run';
import * as S_fic_run from './support/fic-run';
import * as S_soc_leftovers_run from './support/soc-leftovers-run';
import * as S_frc from './support/frc';
import * as S_trek from './support/trek';
import * as S_soc from './support/soc';

export const SCRIPTS_LIBRARY: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (25 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  'Syphon Mind': { 'each other player discards a card. you draw a card for each card discarded this way': d => D_scripts.spell(d, [{ op: 'discard', n: 1, pl: 'opps' }, { op: 'draw', n: 'chosen' }]) },
  'Ultimate Nullification': { "exile all creatures and graveyards. put ~ on the bottom of its owner's library": d => D_scripts.spell(d, [{ op: 'exile', who: { all: { types: ['Creature'] } } }, { op: 'exileGrave', pl: 'all' }, D_scripts.S('selfAway', { dest: 'bottom' })]) },
  "T'Chaka, Venerable King": {
    'when ~ enters, mill three cards, then you may put an artifact or land card from among the milled cards into your hand': d => D_scripts.trig(d, D_scripts.T('etb', [{ op: 'mill', n: 3, pl: 'you' }, D_scripts.S('tchaka')], { subj: 'self', label: 'mill three; maybe take an artifact or land' })),
    '{3}, exile ~ from your graveyard: you become the monarch. activate only if you control your commander': d => { (d.abilities ??= []).push({ label: 'Become the monarch', mana: { generic: 3 }, zone: 'graveyard', exileSelf: true, cond: { k: 'ctlCommander' }, effects: [{ op: 'monarch', pl: 'you' }] }); },
  },
  'Genesis Ultimatum': { 'look at the top five cards of your library. put any number of permanent cards from among them onto the battlefield and the rest into your hand. exile ~': d => D_scripts.spell(d, [D_scripts.S('genesis'), D_scripts.S('selfAway', { dest: 'exile' })]) },
  'Expressive Iteration': { 'look at the top three cards of your library. put one of them into your hand, put one of them on the bottom of your library, and exile one of them. you may play the exiled card this turn': d => D_scripts.spell(d, [D_scripts.S('expressive')]) },
  'Wakanda Forever!': { 'reveal the top six cards of your library. you may put a permanent card from among them onto the battlefield with an indestructible counter on it. you may put a permanent card from among them into your hand. put the rest into your graveyard': d => D_scripts.spell(d, [D_scripts.S('wakanda')]) },
  'Chaos Warp': { "the owner of target permanent shuffles it into their library, then reveals the top card of their library. if it's a permanent card, they put it onto the battlefield": d => D_scripts.spell(d, [D_scripts.S('chaosWarp')], [{ who: 'perm', harm: true }]) },
  'First Family': { "you draw x cards and gain x life, where x is the number of colors among permanents you control and spells you've cast this turn": d => D_scripts.spell(d, [{ op: 'draw', n: { ffColors: true } }, { op: 'gain', n: { ffColors: true }, pl: 'you' }]) },
  'Hawkeye, Avenging Archer': { 'whenever a creature an opponent controls dies, if ~ dealt damage to it this turn, draw a card': d => D_scripts.trig(d, D_scripts.T('dies', [{ op: 'draw', n: 1 }], { subj: 'any', f: D_scripts.OPP_CREATURES, ifc: { k: 'srcDamagedEv' }, label: 'draw a card' })) },
  'Shang-Chi and the Ten Rings': { 'when the tenth +1/+1 counter is put on ~, you draw five cards and gain 5 life': d => D_scripts.trig(d, D_scripts.T('counterPut', [{ op: 'draw', n: 5 }, { op: 'gain', n: 5, pl: 'you' }], { subj: 'self', ifc: { k: 'ctrCross', kind: '+1/+1', n: 10 }, label: 'draw five, gain 5' })) },
  'Klaw, Master of Sound': {
    'whenever you play a card from exile, ~ gains indestructible until end of turn': d => D_scripts.trig(d, D_scripts.T('playExile', [{ op: 'grant', who: 'self', kw: ['indestructible'] }], { pl: 'you', label: 'gains indestructible until end of turn' })),
    "whenever ~ deals combat damage to a player, look at the top card of that player's library, then exile it face down. you may play it for as long as it remains exiled. mana of any type can be spent to cast a spell this way": d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('klaw')], { subj: 'self', label: "exile the top card of that player's library; you may play it" })),
  },
  'Nissa, Leyline Tamer': { 'landfall — whenever a land you control enters, draw a card. then if this is the first time this ability has resolved this turn, reveal cards from the top of your library until you reveal a creature card. put that card onto the battlefield and the rest on the bottom of your library in a random order': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('nissaLand')], { subj: 'any', f: { types: ['Land'], ctrl: 'you' }, label: 'landfall: draw, and the first time, put a creature onto the battlefield' })) },
  'Dack Fayden, Helping Hand': { "when ~ enters, reveal cards from the top of your library until you reveal x creature cards, where x is the number of opponents you have. put those creature cards onto the battlefield, then shuffle. they're goaded for the rest of the game. for each of those permanents, choose a different opponent. each opponent gains control of the permanent for which they were chosen": d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('dack')], { subj: 'self', label: 'reveal creatures for each opponent; they enter goaded under those opponents' })) },
  'Jhoira, Weatherlight Corsair': { "whenever ~ enters or attacks, target opponent reveals cards from the top of their library until they reveal a historic permanent card. you put that card onto the battlefield under your control and lose life equal to that permanent's mana value. that player puts the rest of the revealed cards on the bottom of their library in a random order": d => D_scripts.trig(d, ...['etb', 'attacks'].map(ev => D_scripts.T(ev, [D_scripts.S('jhoira')], { subj: 'self', label: 'take a historic permanent from target opponent', tslots: [{ who: 'opp' }] }))) },
  'Niv-Mizzet, Ghost Counsel': { 'whenever you gain life, you may pay that much life. if you do, draw that many cards': d => D_scripts.trig(d, D_scripts.T('gainLife', [D_scripts.S('nivPay')], { pl: 'you', label: 'you may pay that much life to draw that many cards' })) },
  'Fact or Fiction': { 'reveal the top five cards of your library. an opponent separates those cards into two piles. put one pile into your hand and the other into your graveyard': d => D_scripts.spell(d, [D_scripts.S('fact')]) },
  'Mass Polymorph': { 'exile all creatures you control, then reveal cards from the top of your library until you reveal that many creature cards. put all creature cards revealed this way onto the battlefield, then shuffle the rest of the revealed cards into your library': d => D_scripts.spell(d, [D_scripts.S('massPoly')]) },
  'Synthetic Destiny': { 'exile all creatures you control. at the beginning of the next end step, reveal cards from the top of your library until you reveal that many creature cards, put all creature cards revealed this way onto the battlefield, then shuffle the rest of the revealed cards into your library': d => D_scripts.spell(d, [D_scripts.S('synth')]) },
  'Proteus Staff': { "{2}{u}, {t}: put target creature on the bottom of its owner's library. that creature's controller reveals cards from the top of their library until they reveal a creature card. the player puts that card onto the battlefield and the rest on the bottom of their library in any order. activate only as a sorcery": d => { (d.abilities ??= []).push({ label: "Bottom a creature; its controller reveals until a creature", mana: { generic: 2, U: 1 }, tap: true, sorcery: true, tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }], effects: [D_scripts.S('proteus')] }); } },
  'Plan for All Outcomes': { 'when ~ enters, the owner of up to one other target nonland permanent puts it on their choice of the top or bottom of their library': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('planTuck')], { subj: 'self', label: 'tuck up to one other nonland permanent', tslots: [{ who: 'perm', f: { notTypes: ['Land'], other: true }, opt: true }] })) },
  'Fatehold Charm': { 'choose one —\n• draw a card. empower jace 2.\n• return target spell or creature to its owner\'s hand.\n• creatures you control get +1/+2 until end of turn': d => {
    const modes = { min: 1, max: 1, list: [
      { label: 'Draw a card. Empower Jace 2.', effects: [{ op: 'draw', n: 1, pl: 'you' }, { op: 'empower', n: 2, tok: D_scripts.JACE_TOK }] },
      { label: "Return target spell or creature to its owner's hand", tslots: [{ who: 'spellOrC' as const }], effects: [D_scripts.S('fateBounce')] },
      { label: 'Creatures you control get +1/+2 until end of turn', effects: [{ op: 'pump', who: { all: D_scripts.YOUR_CREATURES }, n: 1, m: 2 }] },
    ] };
    d.spell = { effects: [], modes };
  } },
  'Sylvan Library': { 'at the beginning of your draw step, you may draw two additional cards. if you do, choose two cards in your hand drawn this turn. for each of those cards, pay 4 life or put the card on top of your library': d => D_scripts.trig(d, D_scripts.T('drawStep', [D_scripts.S('sylvan')], { pl: 'you', label: 'you may draw two additional cards' })) },
  'Finale of Devastation': { 'search your library and/or graveyard for a creature card with mana value x or less and put it onto the battlefield. if you search your library this way, shuffle. if x is 10 or more, creatures you control get +x/+x and gain haste until end of turn': d => D_scripts.spell(d, [D_scripts.S('finale')]) },
  "Thassa's Oracle": { 'when ~ enters, look at the top x cards of your library, where x is your devotion to blue. put up to one of them on top of your library and the rest on the bottom of your library in a random order. if x is greater than or equal to the number of cards in your library, you win the game': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('thassaOracle')], { subj: 'self', label: 'look at the top X and maybe win' })) },
  'Entish Restoration': { 'sacrifice a land. search your library for up to two basic land cards, put them onto the battlefield tapped, then shuffle. if you control a creature with power 4 or greater, instead search your library for up to three basic land cards, put them onto the battlefield tapped, then shuffle': d => { d.extraCost = { sacF: { f: { types: ['Land'] }, n: 1 } }; D_scripts.spell(d, [D_scripts.S('entish')]); } },
  };
  })(),
  // from trek-scripts (15 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  "Alexander, Ship's Fool": { '{t}: each player reveals the top card of their library, then draws a card. ~ deals x damage to a random opponent, where x is the greatest mana value among cards revealed this way': d => D_trek_scripts.abil(d, { label: 'Each player reveals, then draws; deal X to a random opponent', tap: true, effects: [D_trek_scripts.S('alexander')] }) },
  "Ambassador K'Ehleyr": { 'parley — at the beginning of combat on your turn, each player reveals the top card of their library, then draws a card. for each nonland card revealed this way, put a +1/+1 counter on ~': d => D_trek_scripts.trig(d, D_trek_scripts.T('beginCombat', [D_trek_scripts.S('parley')], { pl: 'you', label: 'Parley' })) },
  'Augur of Autumn': { 'coven — as long as you control three or more creatures with different powers, you may cast creature spells from the top of your library': d => { d.covenTopCast = true; } },
  "B'Elanna Torres, Scrapper": { '{2}, {t}: surveil 2, then you may reveal the top card of your library. if an artifact card is revealed this way, draw a card. if you don\'t draw a card this way, put two +1/+1 counters on ~': d => D_trek_scripts.abil(d, { label: 'Surveil 2, then maybe draw an artifact or get counters', mana: { generic: 2 }, tap: true, effects: [{ op: 'surveil', n: 2 }, D_trek_scripts.S('belanna')] }) },
  'Captain Kirk, Boldly Going': { 'whenever ~ enters or attacks, search your library and/or graveyard for a basic land card or a card named starship enterprise, reveal it, and put it into your hand. if you search your library this way, shuffle': d => { const fx = [D_trek_scripts.S('kirk')]; D_trek_scripts.trig(d, D_trek_scripts.T('etb', fx, { subj: 'self', label: 'Search for a basic land or Starship Enterprise' }), D_trek_scripts.T('attacks', fx, { subj: 'self', label: 'Search for a basic land or Starship Enterprise' })); } },
  'Commander Spock': { "strange new worlds — whenever ~ enters or attacks, reveal the top card of your library. you may cast that card without paying its mana cost if that spell's mana value is equal to or less than the number of differently named lands you control. if it's a land card, you may put it onto the battlefield tapped. if that card is still on top of your library, draw a card": d => { const fx = [D_trek_scripts.S('spock')]; D_trek_scripts.trig(d, D_trek_scripts.T('etb', fx, { subj: 'self', label: 'Strange New Worlds' }), D_trek_scripts.T('attacks', fx, { subj: 'self', label: 'Strange New Worlds' })); } },
  'Fevered Visions': { 'at the beginning of each player\'s end step, that player draws a card. if the player is your opponent and has four or more cards in hand, ~ deals 2 damage to that player': d => D_trek_scripts.trig(d, D_trek_scripts.T('endStep', [D_trek_scripts.S('fevered')], { pl: 'any', label: 'That player draws, maybe 2 damage' })) },
  'Janice Rand, Essential Aide': { 'whenever a commander you control enters or attacks, put a +1/+1 counter on it, then reveal cards from the top of your library until you reveal a land card. put that card onto the battlefield tapped and the rest on the bottom of your library in a random order': d => { const fx = [{ op: 'addC', who: 'ev', kind: '+1/+1', n: 1 }, D_trek_scripts.S('randReveal')]; D_trek_scripts.trig(d, D_trek_scripts.T('etb', fx, { subj: 'any', f: { cmdr: 'any', ctrl: 'you' }, label: 'Counter and find a land' }), D_trek_scripts.T('attacks', fx, { subj: 'any', f: { cmdr: 'any', ctrl: 'you' }, label: 'Counter and find a land' })); } },
  'Pavel Chekov, First Posting': { 'if you would draw a card, you may instead choose land or nonland and reveal cards from the top of your library until you reveal a card of the chosen kind. put that card into your hand and put all other cards revealed this way on the bottom of your library in a random order': d => { d.chekov = true; } },
  'Reality Shift': { 'exile target creature. its controller manifests the top card of their library': d => D_trek_scripts.spell(d, [{ op: 'exile', who: 't0' }, D_trek_scripts.S('manifestCtl')], [{ who: 'perm', f: { types: ['Creature'] }, harm: true }]) },
  'Reconnaissance Partition': { '{t}, remove a counter from ~: choose one —\n• search your library for a basic land card, put it onto the battlefield tapped, then shuffle.\n• draw a card': d => D_trek_scripts.abil(d, { label: 'Remove a counter: land or draw', tap: true, remC: { kind: '*', n: 1 }, effects: [], modes: { min: 1, max: 1, list: [{ label: 'Search for a basic land, put it onto the battlefield tapped', effects: [{ op: 'search', n: 1, f: { types: ['Land'], basic: true }, dest: 'battlefield', tapped: true, text: 'basic land card' }] }, { label: 'Draw a card', effects: [{ op: 'draw', n: 1, pl: 'you' }] }] } }) },
  'Transwarp Hub': { 'when ~ enters, mill five cards. you may put up to two artifact cards from among them into your hand': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [{ op: 'mill', n: 5, pl: 'you' }, D_trek_scripts.S('transwarp')], { subj: 'self', label: 'Mill five; maybe take artifacts' })) },
  'U.S.S. Enterprise-C, Time-Tossed': { 'when ~ enters or dies, you may discard your hand. if you do, draw a card for each card discarded this way': d => { const fx = [{ op: 'may', text: 'discard your hand, then draw that many cards', sub: [{ op: 'discard', n: 99, pl: 'you' }, { op: 'draw', n: 'chosen', pl: 'you' }] }]; D_trek_scripts.trig(d, D_trek_scripts.T('etb', fx, { subj: 'self', label: 'Cycle your hand' }), D_trek_scripts.T('dies', fx, { subj: 'self', label: 'Cycle your hand' })); } },
  'U.S.S. Farragut, Bold Explorer': { 'landfall — whenever a land you control enters, you may put a creature card from your hand onto the battlefield. that creature gains haste. at the beginning of the next end step, put it on the bottom of your library. when you do, draw a card': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('farragut')], { subj: 'any', f: { types: ['Land'], ctrl: 'you' }, label: 'Put a creature from your hand' })) },
  'Unification': {
    'i — the owner of up to one target creature draws two cards, then shuffles that creature into their library': d => D_trek_scripts.trig(d, D_trek_scripts.T('chapter', [D_trek_scripts.S('unificationI')], { subj: 'self', ifc: { k: 'evAmt', n: 1 }, label: 'Chapter I', tslots: [{ who: 'perm', f: { types: ['Creature'] }, opt: true, harm: true }] })),
    'ii — you may put a spacecraft card from your hand or graveyard onto the battlefield': d => D_trek_scripts.trig(d, D_trek_scripts.T('chapter', [D_trek_scripts.S('unificationII')], { subj: 'self', ifc: { k: 'evAmt', n: 2 }, label: 'Chapter II' })),
  },
  };
  })(),
  // from soc-scripts (1 cards)
  ...(() => {
  const { S, T, trig, YOUR_CREATURES, classN, CONTRACT, SOC_SCRIPTS } = D_soc_scripts;
  return {
  'Advanced Reconstruction': {
    'at the beginning of your first main phase, mill a card, then exile a card from your graveyard at random. you may play the exiled card this turn': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('firstMain', [D_soc_scripts.S('advReconMain')], { pl: 'you', label: 'mill, exile, and play' })),
    'spells you cast from anywhere other than your hand cost {2} less to cast': d => {
      (d.statics ??= []).push({ k: 'costLess', who: 'all', n: 2, fromNotHand: true, cond: D_soc_scripts.classN(3) });
    },
  },
  };
  })(),
  // from soc-leftovers (18 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Armored Skyhunter': {
    'whenever ~ attacks, look at the top six cards of your library. you may put an aura or equipment card from among them onto the battlefield. if an equipment is put onto the battlefield this way, you may attach it to a creature you control. put the rest of those cards on the bottom of your library in a random order': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('skyhunter')], { subj: 'self', label: 'look at the top six' })),
  },
  "Songbirds' Blessing": {
    'whenever enchanted creature attacks, reveal cards from the top of your library until you reveal an aura card. you may put that card onto the battlefield. if you don\'t, put it into your hand. put the rest on the bottom of your library in a random order': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('songbirds')], { subj: 'attached', label: 'reveal until an Aura' })),
  },
  'Keen Duelist': {
    'at the beginning of your upkeep, you and target opponent each reveal the top card of your library. you each lose life equal to the mana value of the card revealed by the other player. you each put the card you revealed into your hand': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [D_soc_leftovers.S('keenDuelist')], { pl: 'you', label: 'reveal and lose life', tslots: [{ who: 'opp' }] })),
  },
  'War Room': {
    "{3}, {t}, pay life equal to the number of colors in your commanders' color identity: draw a card": d =>
      D_soc_leftovers.abil(d, { label: 'Pay life equal to commander colors: draw', mana: { generic: 3 }, tap: true, effects: [D_soc_leftovers.S('warRoom')] }),
  },
  "Sage's Reverie": {
    "when ~ enters, draw a card for each aura you control that's attached to a creature": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [{ op: 'draw', n: { aurasOnYours: true }, pl: 'you' }], { subj: 'self', label: 'draw for each Aura' })),
    "enchanted creature gets +1/+1 for each aura you control that's attached to a creature": d =>
      D_soc_leftovers.st(d, { k: 'pt', who: 'attached', p: { aurasOnYours: true }, t: { aurasOnYours: true } }),
  },
  'Hateful Eidolon': {
    'whenever an enchanted creature dies, draw a card for each aura you controlled that was attached to it': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [D_soc_leftovers.S('hatefulEidolon')], { subj: 'any', f: { types: ['Creature'] }, label: 'draw for Auras' })),
  },
  'Creative Technique': {
    'shuffle your library, then reveal cards from the top of it until you reveal a nonland card. exile that card and put the rest on the bottom of your library in a random order. you may cast the exiled card without paying its mana cost': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('creativeTech')]),
  },
  'Dance with Calamity': {
    'shuffle your library. as many times as you choose, you may exile the top card of your library. if the total mana value of the cards exiled this way is 13 or less, you may cast any number of spells from among those cards without paying their mana costs': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('danceCalamity')]),
  },
  'Prismari Charm': {
    'choose one —\n• surveil 2, then draw a card.\n• ~ deals 1 damage to each of one or two targets.\n• return target nonland permanent to its owner\'s hand': d => {
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Surveil 2, then draw', effects: [{ op: 'surveil', n: 2 }, { op: 'draw', n: 1, pl: 'you' }] },
        { label: '1 damage to one or two targets', tslots: [{ who: 'any', harm: true }, { who: 'any', harm: true, opt: true, distinct: true }], effects: [{ op: 'damage', n: 1, who: 't0' }, { op: 'damage', n: 1, who: 't1' }] },
        { label: 'Bounce a nonland', tslots: [{ who: 'perm', f: { notTypes: ['Land'] }, harm: true }], effects: [{ op: 'bounce', who: 't0' }] },
      ] } };
    },
  },
  'Priest of Forgotten Gods': {
    '{t}, sacrifice two other creatures: any number of target players each lose 2 life and sacrifice a creature. you add {b}{b} and draw a card': d =>
      D_soc_leftovers.abil(d, { label: 'Opponents lose 2 and sac, you add BB and draw', tap: true, sacF: { f: { types: ['Creature'] }, n: 2, other: true }, effects: [D_soc_leftovers.S('priestFG')] }),
  },
  'Fateful Tempest': {
    "council's dilemma — starting with you, each player votes for past or present. you mill a card for each past vote, then ~ deals damage to each opponent equal to the total mana value of cards milled this way. exile the top card of your library for each present vote. until the end of your next turn, you may play the exiled cards": d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('fatefulTempest')]),
  },
  'Claim Jumper': {
    'when ~ enters, if an opponent controls more lands than you, you may search your library for a plains card and put it onto the battlefield tapped. then if an opponent controls more lands than you, repeat this process once. if you search your library this way, shuffle': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('claimJumper')], { subj: 'self', ifc: { k: 'oppControlsMore', f: { types: ['Land'] } }, label: 'search for Plains' })),
  },
  'Millikin': {
    '{t}, mill a card: add {c}': d => D_soc_leftovers.abil(d, { label: '{T}, mill a card: add {C}', tap: true, manaAb: true, effects: [{ op: 'mill', n: 1, pl: 'you' }, { op: 'addMana', mana: ['C'] }] }),
  },
  "Commander's Insight": {
    "target player draws x cards plus an additional card for each time they've cast a commander from the command zone this game": d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('cmdInsight')], [{ who: 'player' }]),
  },
  "Animist's Awakening": {
    'reveal the top x cards of your library. put all land cards from among them onto the battlefield tapped and the rest on the bottom of your library in a random order': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('animistAwake')]),
    'spell mastery — if there are two or more instant and/or sorcery cards in your graveyard, untap those lands': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('animistMastery')]),
  },
  'Lifeblood Hydra': {
    'when ~ dies, you gain life and draw cards equal to its power': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [D_soc_leftovers.S('lifeblood')], { subj: 'self', label: 'gain life and draw' })),
  },
  'Open the Way': {
    "x can't be greater than the number of players in the game": d => { /* enforced in runSoc / canCast clamp */ },
    'reveal cards from the top of your library until you reveal x land cards. put those land cards onto the battlefield tapped and the rest on the bottom of your library in a random order': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('openWay')]),
  },
  'Quandrix Command': {
    'choose two —\n• return target creature or planeswalker to its owner\'s hand.\n• counter target artifact or enchantment spell.\n• put two +1/+1 counters on target creature.\n• target player shuffles up to three target cards from their graveyard into their library': d => {
      d.spell = { effects: [], modes: { min: 2, max: 2, list: [
        { label: 'Bounce a creature or planeswalker', tslots: [{ who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] }, harm: true }], effects: [{ op: 'bounce', who: 't0' }] },
        { label: 'Counter an artifact or enchantment spell', tslots: [{ who: 'spell', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true }], effects: [{ op: 'counter', who: 't0' }] },
        { label: 'Two +1/+1 counters', tslots: [{ who: 'perm', f: { types: ['Creature'] } }], effects: [{ op: 'addC', who: 't0', kind: '+1/+1', n: 2 }] },
        { label: 'Shuffle up to three cards', tslots: [{ who: 'player' }, { who: 'card', zoneOwner: 'any', opt: true }, { who: 'card', zoneOwner: 'any', opt: true, distinct: true }, { who: 'card', zoneOwner: 'any', opt: true, distinct: true }], effects: [D_soc_leftovers.S('quandrixShuffle')] },
      ] } };
    },
  },
  };
  })(),
  // from fic-leftovers (16 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Cait Sith, Fortune Teller": {
    "lucky slots — at the beginning of combat on your turn, scry 1, then exile the top card of your library. you may play that card this turn. when you exile a card this way, target creature you control gets +x/+0 until end of turn, where x is that card's mana value": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('beginCombat', [D_fic_leftovers.S('caitSlots')], { pl: 'you', label: 'Lucky Slots', tslots: [{ who: 'perm', f: D_fic_leftovers.C }] })),
  },
  "Coin of Fate": {
    "{3}{w}, {t}, exile two creature cards from your graveyard, sacrifice ~: an opponent chooses one of the exiled cards. you put that card on the bottom of your library and return the other to the battlefield tapped. you become the monarch": d => D_fic_leftovers.abil(d, { label: 'Coin of Fate', mana: { generic: 3, W: 1 }, tap: true, sac: true, exileGy: { f: { types: ['Creature'] }, n: 2 }, effects: [D_fic_leftovers.S('coinFate')] }),
  },
  "Combustible Gearhulk": {
    "when ~ enters, target opponent may have you draw three cards. if the player doesn't, you mill three cards, then ~ deals damage to that player equal to the total mana value of those cards": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('combustible')], { subj: 'self', label: 'draw or mill and damage', tslots: [{ who: 'opp' }] })),
  },
  "Demolition Field": {
    "{2}, {t}, sacrifice ~: destroy target nonbasic land an opponent controls. that land's controller may search their library for a basic land card, put it onto the battlefield, then shuffle. you may search your library for a basic land card, put it onto the battlefield, then shuffle": d => D_fic_leftovers.abil(d, { label: 'Demolish', mana: { generic: 2 }, tap: true, sac: true, tslots: [{ who: 'perm', f: { types: ['Land'], nonbasic: true, ctrl: 'opp' }, harm: true }], effects: [D_fic_leftovers.S('demoField')] }),
  },
  "Explorer's Scope": {
    "whenever equipped creature attacks, look at the top card of your library. if it's a land card, you may put it onto the battlefield tapped": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attacks', [D_fic_leftovers.S('explorerScope')], { subj: 'attached', label: 'look at the top card' })),
  },
  "Furious Rise": {
    "at the beginning of your end step, if you control a creature with power 4 or greater, exile the top card of your library. you may play that card until you exile another card with ~": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('furiousRise')], { pl: 'you', ifc: { k: 'control', f: { types: ['Creature'], ctrl: 'you', powGE: 4 } }, label: 'exile the top card' })),
  },
  "Hermes, Overseer of Elpis": {
    "whenever you attack with one or more birds, scry 2": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('youAttack', [{ op: 'scry', n: 2 }], { pl: 'you', ifc: { k: 'control', f: { types: ['Creature'], attacking: true } }, label: 'scry 2' })),
  },
  "Key to the City": {
    "whenever ~ becomes untapped, you may pay {2}. if you do, draw a card": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('untaps', [D_fic_leftovers.S('keyDraw')], { subj: 'self', label: 'you may pay {2} to draw' })),
  },
  "Locke, Treasure Hunter": {
    "~ can't be blocked by creatures with greater power": d => D_fic_leftovers.st(d, { k: 'cantBeBlockedBy', who: 'self', f: { types: ['Creature'] } }),
    "mug — whenever ~ attacks, each player mills a card. if a land card was milled this way, create a treasure token. until end of turn, you may cast a spell from among those cards": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attacks', [D_fic_leftovers.S('lockeMug')], { subj: 'self', label: 'Mug' })),
  },
  "Professor Hojo": {
    "the first activated ability you activate during your turn that targets a creature you control costs {2} less to activate": d => D_fic_leftovers.st(d, { k: 'taxAct', who: 'self', n: -2, tgtCreature: true, firstX: true }),
    "whenever one or more creatures you control become the target of an activated ability, draw a card. this ability triggers only once each turn": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('targeted', [D_fic_leftovers.S('hojoDraw')], { pl: 'you', once: true, label: 'draw a card' })),
  },
  "Rampant Rejuvenator": {
    "when ~ dies, search your library for up to x basic land cards, where x is ~'s power, put them onto the battlefield, then shuffle": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('dies', [D_fic_leftovers.S('rampantSearch')], { subj: 'self', label: 'search for lands' })),
  },
  "Scholar of New Horizons": {
    "{t}, remove a counter from a permanent you control: search your library for a plains card and reveal it. if an opponent controls more lands than you, you may put that card onto the battlefield tapped. if you don't put the card onto the battlefield, put it into your hand. then shuffle": d => D_fic_leftovers.abil(d, { label: 'Search for a Plains', tap: true, effects: [D_fic_leftovers.S('scholarPlains')] }),
  },
  "Snort": {
    "each player may discard their hand and draw five cards. then ~ deals 5 damage to each opponent who discarded their hand this way": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('snort')]),
  },
  "Summon: Kujata": {
    "iii — fire — discard a card, then draw two cards. when you discard a card this way, ~ deals damage equal to that card's mana value to each opponent": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('kujataFire')], { subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'III — Fire' })),
  },
  "Yuna's Decision": {
    "choose one —\n• continue the pilgrimage — sacrifice a creature. if you do, draw a card, then you may put a creature card and/or a land card from your hand onto the battlefield.\n• find another way — return one or two target permanent cards from your graveyard to your hand": d => { d.spell = { effects: [], modes: { min: 1, max: 1, list: [ { label: 'Continue the Pilgrimage', effects: [D_fic_leftovers.S('yunaPilgrim')] }, { label: 'Find Another Way', tslots: [{ who: 'card', zoneOwner: 'you', f: { anyType: ['Artifact','Creature','Enchantment','Land','Planeswalker','Battle'] } }, { who: 'card', zoneOwner: 'you', opt: true, f: { anyType: ['Artifact','Creature','Enchantment','Land','Planeswalker','Battle'] }, distinct: true }], effects: [{ op: 'bounce', who: 't0', dest: 'hand' }, { op: 'bounce', who: 't1', dest: 'hand' }] } ] } }; },
  },
  "Yuna's Whistle": {
    "reveal cards from the top of your library until you reveal a creature card. put that card into your hand and the rest on the bottom of your library in a random order. when you reveal a creature card this way, put x +1/+1 counters on target creature you control, where x is the mana value of that card": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('yunaWhistle')], [{ who: 'perm', f: D_fic_leftovers.C }]),
  },
  };
  })(),
  // from ecc-scripts (12 cards)
  ...(() => {
  const { S, T, trig, spell, abil, ELF, SNAKE, ELEMENTAL_RG, ELEMENTAL_W, SAPROLING, RHINO, TREASURE, GY_CREATURE, GY_CREATURE_ANY, GY_CREATURE_OPP, CREATURE, ECC_SCRIPTS } = D_ecc_scripts;
  return {
  'Selvala, Heart of the Wilds': {
    "whenever another creature enters, its controller may draw a card if its power is greater than each other creature's power": d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('selvalaDraw')], { subj: 'other', f: { types: ['Creature'] }, label: 'its controller may draw' })),
  },
  'Shatter the Sky': {
    'each player who controls a creature with power 4 or greater draws a card. then destroy all creatures': d =>
      D_ecc_scripts.spell(d, [D_ecc_scripts.S('shatterSky'), { op: 'destroy', who: { all: { types: ['Creature'] } } }]),
  },
  'Slithermuse': {
    'when ~ leaves the battlefield, choose an opponent. if that player has more cards in hand than you, draw cards equal to the difference': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('ltb', [D_ecc_scripts.S('slithermuse')], { subj: 'self', label: 'draw the difference' })),
  },
  "Descendants' Fury": {
    'whenever one or more creatures you control deal combat damage to a player, you may sacrifice one of them. if you do, reveal cards from the top of your library until you reveal a creature card that shares a creature type with the sacrificed creature. put that card onto the battlefield and the rest on the bottom of your library in a random order': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('combatBatch', [D_ecc_scripts.S('descendantsFury')], { pl: 'you', f: { types: ['Creature'], ctrl: 'you' }, batch: true, label: 'you may sacrifice one to tutor a creature' })),
  },
  'Cream of the Crop': {
    "whenever a creature you control enters, you may look at the top x cards of your library, where x is that creature's power. if you do, put one of those cards on top of your library and the rest on the bottom of your library in any order": d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('creamCrop')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'look at the top X' })),
  },
  'Kindred Summons': {
    'choose a creature type. reveal cards from the top of your library until you reveal x creature cards of the chosen type, where x is the number of creatures you control of that type. put those cards onto the battlefield, then shuffle the rest of the revealed cards into your library': d =>
      D_ecc_scripts.spell(d, [{ op: 'chooseType' }, D_ecc_scripts.S('kindredSummons')]),
  },
  'Risen Reef': {
    "whenever ~ or another elemental you control enters, look at the top card of your library. if it's a land card, you may put it onto the battlefield tapped. if you don't put the card onto the battlefield, put it into your hand": d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('risenReef')], { subj: 'any', f: { types: ['Elemental'], ctrl: 'you' }, label: 'look at the top card' })),
  },
  'Auntie Ool, Cursewretch': {
    "whenever one or more -1/-1 counters are put on a creature, draw a card if you control that creature. if you don't control it, its controller loses 1 life": d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('counterPut', [D_ecc_scripts.S('auntieOol')], { subj: 'any', f: { types: ['Creature'] }, kindF: '-1/-1', label: 'draw or drain' })),
  },
  'Massacre Girl, Known Killer': {
    'whenever a creature an opponent controls dies, if its toughness was less than 1, draw a card': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [D_ecc_scripts.S('massacreDraw')], { subj: 'any', f: { types: ['Creature'], ctrl: 'opp' }, label: 'draw a card' })),
  },
  "Black Sun's Zenith": {
    "put x -1/-1 counters on each creature. shuffle ~ into its owner's library": d =>
      D_ecc_scripts.spell(d, [{ op: 'addC', kind: '-1/-1', n: 'X', who: { all: { types: ['Creature'] } } }, D_ecc_scripts.S('shuffleSelf')]),
  },
  'Burning Curiosity': {
    "exile the top two cards of your library. if ~'s additional cost was paid, exile the top three cards instead. until the end of your next turn, you may play those cards": d =>
      D_ecc_scripts.spell(d, [D_ecc_scripts.S('burningCuriosity')]),
  },
  "Hoarder's Greed": {
    'you lose 2 life and draw two cards, then clash with an opponent. if you win, repeat this process': d =>
      D_ecc_scripts.spell(d, [D_ecc_scripts.S('hoardersGreed')]),
  },
  };
  })(),
  // from eoc-scripts (10 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Etched Oracle': {
    'sunburst': d => { d.sunburst = true; },
    '{1}, remove four +1/+1 counters from ~: target player draws three cards': d =>
      D_eoc_scripts.abil(d, { label: 'Target player draws three cards', mana: { generic: 1 }, remC: { kind: '+1/+1', n: 4 }, tslots: [{ who: 'player' }], effects: [{ op: 'draw', n: 3, pl: 't0' }] }),
  },
  'Oracle of Mul Daya': {
    'play with the top card of your library revealed': d => D_eoc_scripts.st(d, { k: 'topLook', who: 'self' }),
  },
  'Evendo Brushrazer': {
    'whenever you sacrifice a nontoken permanent, exile the top card of your library': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('sacrificed', [D_eoc_scripts.S('evendoExile')], { pl: 'you', subj: 'any', f: { nontoken: true }, label: 'exile the top card of your library' })),
    "during your turn, as long as you've sacrificed a nontoken permanent this turn, you may play cards exiled with ~": d => { /* handled in evendoExile / evendoPlay */ },
  },
  'The Gitrog Monster': {
    'at the beginning of your upkeep, sacrifice ~ unless you sacrifice a land': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('upkeep', [D_eoc_scripts.S('gitrogSac')], { pl: 'you', label: 'sacrifice it unless you sacrifice a land' })),
    'whenever one or more land cards are put into your graveyard from anywhere, draw a card': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('enterGy', [{ op: 'draw', n: 1, pl: 'you' }], { pl: 'you', f: { types: ['Land'] }, batch: true, label: 'draw a card' })),
  },
  'Escape to the Wilds': {
    'exile the top five cards of your library. you may play cards exiled this way until the end of your next turn': d =>
      D_eoc_scripts.spell(d, [D_eoc_scripts.S('escapeWilds')]),
  },
  'Braids, Arisen Nightmare': {
    "at the beginning of your end step, you may sacrifice an artifact, creature, enchantment, land, or planeswalker. if you do, each opponent may sacrifice a permanent that shares a card type with it. for each opponent who doesn't, that player loses 2 life and you draw a card": d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('endStep', [D_eoc_scripts.S('braids')], { pl: 'you', label: 'you may sacrifice a permanent' })),
  },
  'Myriad Landscape': {
    '{2}, {t}, sacrifice ~: search your library for up to two basic land cards that share a land type, put them onto the battlefield tapped, then shuffle': d =>
      D_eoc_scripts.abil(d, { label: 'Search for two basics that share a type', mana: { generic: 2 }, tap: true, sac: true, effects: [D_eoc_scripts.S('myriadLand')] }),
  },
  'God-Eternal Bontu': {
    'when ~ enters, sacrifice any number of other permanents, then draw that many cards': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [D_eoc_scripts.S('bontuSac')], { subj: 'self', label: 'sacrifice any number, then draw that many' })),
    "when ~ dies or is put into exile from the battlefield, you may put her into her owner's library third from the top": d => {
      D_eoc_scripts.trig(d, D_eoc_scripts.T('dies', [D_eoc_scripts.S('bontuLib')], { subj: 'self', label: "you may put her third from the top" }));
      D_eoc_scripts.trig(d, D_eoc_scripts.T('exile', [D_eoc_scripts.S('bontuLib')], { subj: 'self', label: "you may put her third from the top" }));
    },
  },
  'Alibou, Ancient Witness': {
    'whenever one or more artifact creatures you control attack, ~ deals x damage to any target and you scry x, where x is the number of tapped artifacts you control': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('youAttack', [D_eoc_scripts.S('alibou')], { pl: 'you', ifc: { k: 'attacking' }, label: 'deal X and scry X', tslots: [D_eoc_scripts.ANY] })),
  },
  'Sprouting Goblin': {
    'when ~ enters, if it was kicked, search your library for a land card with a basic land type, reveal it, put it into your hand, then shuffle': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [{ op: 'search', n: 1, f: { types: ['Land'] }, dest: 'hand', text: 'land card with a basic land type' }], { subj: 'self', ifc: { k: 'kicked' }, label: 'search for a land with a basic land type' })),
  },
  };
  })(),
  // from fdc-scripts (11 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, ZOMBIE, ANGEL, SPIDER, BEAST, DRAGON, TREASURE, ANY, CREATURE, YOUR_CREATURE, OPP_CREATURE, NONLAND, ATTACKER, GY_CREATURE, YOUR_ART, eachOpp, FDC_SCRIPTS } = D_fdc_scripts;
  return {
  'Clifftop Lookout': {
    'when ~ enters, reveal cards from the top of your library until you reveal a land card. put that card onto the battlefield tapped and the rest on the bottom of your library in a random order': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('clifftop')], { subj: 'self', label: 'reveal until a land, put it onto the battlefield tapped' })),
  },
  'Endless Atlas': {
    '{2}, {t}: draw a card. activate only if you control three or more lands with the same name': d =>
      D_fdc_scripts.abil(d, { label: 'Draw a card', mana: { generic: 2 }, tap: true, effects: [D_fdc_scripts.S('atlasDraw')] }),
  },
  'Exemplar of Light': {
    'whenever you put one or more +1/+1 counters on ~, draw a card. this ability triggers only once each turn': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('counterPut', [{ op: 'draw', n: 1, pl: 'you' }], { subj: 'self', f: { ctr: '+1/+1' }, once: true, label: 'draw a card' })),
  },
  'Ichor Wellspring': {
    'when ~ enters or is put into a graveyard from the battlefield, draw a card': d => {
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [{ op: 'draw', n: 1, pl: 'you' }], { subj: 'self', label: 'draw a card' }));
      D_fdc_scripts.trig(d, D_fdc_scripts.T('dies', [{ op: 'draw', n: 1, pl: 'you' }], { subj: 'self', label: 'draw a card' }));
    },
  },
  'Loot, Exuberant Explorer': {
    '{4}{g}{g}, {t}: look at the top six cards of your library. you may reveal a creature card with mana value less than or equal to the number of lands you control from among them and put it onto the battlefield. put the rest on the bottom in a random order': d =>
      D_fdc_scripts.abil(d, { label: "Loot's expedition", mana: { generic: 4, G: 2 }, tap: true, effects: [D_fdc_scripts.S('lootExplore')] }),
  },
  'Outpost Siege': {
    'as ~ enters, choose khans or dragons.\n• khans — at the beginning of your upkeep, exile the top card of your library. until end of turn, you may play that card.\n• dragons — whenever a creature you control leaves the battlefield, ~ deals 1 damage to any target': d => {
      d.asEnters = [D_fdc_scripts.S('outpostChoose')];
      D_fdc_scripts.trig(d, D_fdc_scripts.T('upkeep', [D_fdc_scripts.S('outpostKhans')], { pl: 'you', label: 'Khans: exile the top card, you may play it this turn' }));
      D_fdc_scripts.trig(d, D_fdc_scripts.T('ltb', [D_fdc_scripts.S('outpostDragons')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'Dragons: 1 damage', tslots: [D_fdc_scripts.ANY] }));
    },
  },
  'Parapet Thrasher': {
    "whenever one or more dragons you control deal combat damage to an opponent, choose one that hasn't been chosen this turn —\n• destroy target artifact that opponent controls.\n• ~ deals 4 damage to each other opponent.\n• exile the top card of your library. you may play it this turn": d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('combatDamage', [D_fdc_scripts.S('parapet')], { subj: 'any', f: { types: ['Dragon'], ctrl: 'you' }, label: "Parapet Thrasher's raid" })),
  },
  'Ripjaw Raptor': {
    'enrage — whenever ~ is dealt damage, draw a card': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('dealtDamage', [{ op: 'draw', n: 1, pl: 'you' }], { subj: 'self', label: 'enrage: draw a card' })),
  },
  'The Elder Dragon War': {
    'read ahead': d => { d.readAhead = true; },
    'ii — discard any number of cards, then draw that many cards': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('chapter', [D_fdc_scripts.S('edwII')], { subj: 'self', ifc: { k: 'evAmt', n: 2 }, label: 'II — rummage any number' })),
  },
  'Thickest in the Thicket': {
    'at the beginning of your end step, draw two cards if you control the creature with the greatest power or tied for the greatest power': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('endStep', [D_fdc_scripts.S('thickest')], { pl: 'you', label: 'draw two cards' })),
  },
  'Vanguard Seraph': {
    'whenever you gain life for the first time each turn, surveil 1': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('gainLife', [D_fdc_scripts.S('vanguardSurveil')], { pl: 'you', label: 'surveil 1 the first time you gain life each turn' })),
  },
  };
  })(),
  // from b3-scripts (23 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'Veil of Summer': {
    "draw a card if an opponent has cast a blue or black spell this turn. spells you control can't be countered this turn. you and permanents you control gain hexproof from blue and from black until end of turn": d =>
      D_b3_scripts.spell(d, [{ op: 'if', cond: { k: 'oppCastUB' }, sub: [{ op: 'draw', n: 1 }] }, D_b3_scripts.S('veil')]),
  },
  'Valakut Awakening // Valakut Stoneforge': {
    'put any number of cards from your hand on the bottom of your library, then draw that many cards plus one': d => D_b3_scripts.spell(d, [D_b3_scripts.S('valakutAwake')]),
  },
  "Green Sun's Zenith": {
    "search your library for a green creature card with mana value x or less, put it onto the battlefield, then shuffle. shuffle ~ into its owner's library": d => D_b3_scripts.spell(d, [D_b3_scripts.S('gsz')]),
  },
  'Wishclaw Talisman': {
    '{1}, {t}, remove a wish counter from ~: search your library for a card, put it into your hand, then shuffle. an opponent gains control of ~. activate only during your turn': d =>
      D_b3_scripts.abil(d, { label: 'Search for a card; an opponent gains control', mana: D_b3_scripts.cost(1), tap: true, remC: { kind: 'wish', n: 1 }, cond: { k: 'yourTurn' }, effects: [{ op: 'search', n: 1, dest: 'hand' }, D_b3_scripts.S('wishclaw')] }),
  },
  'Ripples of Undeath': {
    'at the beginning of your first main phase, mill three cards. then you may pay {1} and 3 life. if you do, put a card from among those cards into your hand': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('firstMain', [D_b3_scripts.S('ripples')], { pl: 'you', label: 'mill three; maybe return one' })),
  },
  'Curiosity': {
    'whenever enchanted creature deals damage to an opponent, you may draw a card': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('damagePlayer', [{ op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], { subj: 'attached', pl: 'opp', label: 'you may draw a card' })),
  },
  'Trouble in Pairs': {
    'whenever an opponent attacks you with two or more creatures, draws their second card each turn, or casts their second spell each turn, you draw a card': d => {
      D_b3_scripts.trig(d, D_b3_scripts.T('youAttack', [{ op: 'draw', n: 1 }], { pl: 'notyou', ifc: { k: 'atkMeGE', n: 2 }, label: 'draw a card' }));
      D_b3_scripts.trig(d, D_b3_scripts.T('drawCard', [{ op: 'draw', n: 1 }], { pl: 'opp', nth: { k: 'draw', n: 2 }, label: 'draw a card' }));
      D_b3_scripts.trig(d, D_b3_scripts.T('cast', [{ op: 'draw', n: 1 }], { pl: 'opp', nth: { k: 'n', n: 2 }, label: 'draw a card' }));
    },
  },
  "Archdruid's Charm": {
    "choose one —\n• search your library for a creature or land card and reveal it. put it onto the battlefield tapped if it's a land card. otherwise, put it into your hand. then shuffle.\n• put a +1/+1 counter on target creature you control. it deals damage equal to its power to target creature you don't control.\n• exile target artifact or enchantment": d => {
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Search for a creature or land card', effects: [D_b3_scripts.S('archdruidSearch')] },
        { label: "Put a +1/+1 counter on target creature you control; it fights", tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }], effects: [D_b3_scripts.S('archdruidFight')] },
        { label: 'Exile target artifact or enchantment', tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true }], effects: [{ op: 'exile', who: 't0' }] },
      ] } };
    },
  },
  'Altar of Dementia': {
    "sacrifice a creature: target player mills cards equal to the sacrificed creature's power": d =>
      D_b3_scripts.abil(d, { label: 'Sacrifice a creature: target player mills that many', sacF: { f: { types: ['Creature'] }, n: 1 }, tslots: [{ who: 'player', harm: true }], effects: [D_b3_scripts.S('altar')] }),
  },
  'Sea Gate Restoration // Sea Gate, Reborn': {
    'draw cards equal to the number of cards in your hand plus one. you have no maximum hand size for the rest of the game': d =>
      D_b3_scripts.spell(d, [{ op: 'draw', n: { plus: 1, of: { cards: 'hand', pl: 'you' } } }, D_b3_scripts.S('noMaxHand')]),
  },
  'Midnight Clock': {
    'when the twelfth hour counter is put on ~, shuffle your hand and graveyard into your library, then draw seven cards. exile ~': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('counterPut', [D_b3_scripts.S('midnight')], { subj: 'self', kindF: 'hour', ifc: { k: 'ctrCross', kind: 'hour', n: 12 }, label: 'shuffle hand and graveyard in; draw seven' })),
  },
  'Terrasymbiosis': {
    'whenever you put one or more +1/+1 counters on a creature you control, you may draw that many cards. do this only once each turn': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('counterPut', [D_b3_scripts.S('terra')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, kindF: '+1/+1', ifc: { k: 'evByYou' }, label: 'you may draw that many cards' })),
  },
  'Archivist of Oghma': {
    'whenever an opponent searches their library, you gain 1 life and draw a card': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('searchLib', [{ op: 'gainLife', n: 1, pl: 'you' }, { op: 'draw', n: 1 }], { pl: 'opp', label: 'gain 1 life and draw a card' })),
  },
  'Imperial Recruiter': {
    'when ~ enters, search your library for a creature card with power 2 or less, reveal it, put it into your hand, then shuffle': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('etb', [{ op: 'search', n: 1, dest: 'hand', f: { types: ['Creature'], powLE: 2 }, reveal: true }], { subj: 'self', label: 'search for a creature with power 2 or less' })),
  },
  'Spelunking': {
    'when ~ enters, draw a card, then you may put a land card from your hand onto the battlefield. if you put a cave onto the battlefield this way, you gain 4 life': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('spelunking')], { subj: 'self', label: 'draw; maybe put a land onto the battlefield' })),
  },
  'Eldritch Evolution': {
    "search your library for a creature card with mana value x or less, where x is 2 plus the sacrificed creature's mana value. put that card onto the battlefield, then shuffle. exile ~": d => D_b3_scripts.spell(d, [D_b3_scripts.S('eldritch')]),
  },
  'Urza, Lord High Artificer': {
    '{5}: shuffle your library, then exile the top card. until end of turn, you may play that card without paying its mana cost': d => D_b3_scripts.abil(d, { label: 'Shuffle, exile the top card, play it free', mana: D_b3_scripts.cost(5), effects: [D_b3_scripts.S('urza')] }),
  },
  'Kodama of the West Tree': {
    'modified creatures you control have trample': d => D_b3_scripts.st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you', modified: true } as D_b3_scripts.Filter, kws: ['trample'] }),
    'whenever a modified creature you control deals combat damage to a player, search your library for a basic land card, put it onto the battlefield tapped, then shuffle': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('combatDamagePlayer', [D_b3_scripts.S('kodama')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'search for a basic land' })),
  },
  'Tainted Pact': {
    'exile the top card of your library. you may put that card into your hand unless it has the same name as another card exiled this way. repeat this process until you put a card into your hand or you exile two cards with the same name, whichever comes first': d => D_b3_scripts.spell(d, [D_b3_scripts.S('taintedPact')]),
  },
  'Sword of Hearth and Home': {
    'equipped creature gets +2/+2 and has protection from green and from white': d => D_b3_scripts.st(d, { k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['protection from green', 'protection from white'] }),
    'whenever equipped creature deals combat damage to a player, exile up to one target creature you own, then search your library for a basic land card. put both cards onto the battlefield under your control, then shuffle': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('combatDamagePlayer', [D_b3_scripts.S('hearthHome')], { subj: 'attached', label: 'exile a creature you own; find a basic', tslots: [{ who: 'perm', f: { types: ['Creature'], ownerYou: true } as D_b3_scripts.Filter, opt: true }] })),
  },
  'Demonic Consultation': {
    'choose a card name. exile the top six cards of your library, then reveal cards from the top of your library until you reveal a card with the chosen name. put that card into your hand and exile all other cards revealed this way': d => D_b3_scripts.spell(d, [D_b3_scripts.S('consultation')]),
  },
  'Field of Ruin': {
    '{2}, {t}, sacrifice ~: destroy target nonbasic land an opponent controls. each player searches their library for a basic land card, puts it onto the battlefield, then shuffles': d =>
      D_b3_scripts.abil(d, { label: 'Destroy target nonbasic land; each player finds a basic', mana: D_b3_scripts.cost(2), tap: true, sac: true, tslots: [{ who: 'perm', f: { types: ['Land'], nonbasic: true, ctrl: 'opp' }, harm: true }], effects: [{ op: 'destroy', who: 't0' }, D_b3_scripts.S('fieldOfRuin')] }),
  },
  'Last March of the Ents': {
    'draw cards equal to the greatest toughness among creatures you control, then put any number of creature cards from your hand onto the battlefield': d => D_b3_scripts.spell(d, [D_b3_scripts.S('lastMarch')]),
  },
  };
  })(),
  // from b4-scripts (40 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  "Smuggler's Surprise": {
    '+ {2} — mill four cards. you may put up to two creature and/or land cards from among the milled cards into your hand': d =>
      D_b4_scripts.mode(d, 0, { effects: [D_b4_scripts.S('smugMill')] }),
  },
  'Flame of Anor': {
    'choose one. if you control a wizard as you cast ~, you may choose two instead.\n• target player draws two cards.\n• destroy target artifact.\n• ~ deals 5 damage to target creature': d =>
      D_b4_scripts.modal(d, { min: 1, max: 1, bothIf: { k: 'control', f: { types: ['Wizard'] }, n: 1 }, list: [
        { label: 'Target player draws two cards', tslots: [{ who: 'player', harm: false }], effects: [{ op: 'draw', n: 2, pl: 't0' }] },
        { label: 'Destroy target artifact', tslots: [{ who: 'perm', f: { types: ['Artifact'] }, harm: true }], effects: [{ op: 'destroy', who: 't1' }] },
        { label: 'Flame of Anor deals 5 damage to target creature', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }], effects: [{ op: 'damage', n: 5, who: 't2' }] },
      ] }),
  },
  // ---- 4a: reconfigure ----
  'The Reality Chip': {
    'as long as ~ is attached to a creature, you may play lands and cast spells from the top of your library': d =>
      D_b4_scripts.st(d, { k: 'topCast', who: 'self', cond: { k: 'selfAttached' } }, { k: 'topPlayLand', who: 'self', cond: { k: 'selfAttached' } }),
  },
  'Traveling Chocobo': {
    'you may play lands and cast bird spells from the top of your library': d =>
      D_b4_scripts.st(d, { k: 'topPlayLand', who: 'self' }, { k: 'topCast', who: 'self', spellF: { types: ['Bird'] } }),
    'if a land or bird you control entering the battlefield causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.etbTrigTwiceF = { anyType: ['Land', 'Bird'], ctrl: 'you' }; },
  },
  // ---- 4a: top of library ----
  'Case of the Locked Hothouse': {
    'to solve — you control seven or more lands': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('endStep', [D_b4_scripts.S('caseSolve')], { pl: 'you', ifc: { k: 'and', or: [{ k: 'control', f: { types: ['Land'] }, n: 7 }, { k: 'not', c: { k: 'solved' } }] }, label: 'solve this Case (seven or more lands)' })),
    'solved — you may look at the top card of your library any time, and you may play lands and cast creature and enchantment spells from the top of your library': d =>
      D_b4_scripts.st(d, { k: 'topLook', who: 'self', cond: { k: 'solved' } }, { k: 'topPlayLand', who: 'self', cond: { k: 'solved' } }, { k: 'topCast', who: 'self', spellF: { anyType: ['Creature', 'Enchantment'] }, cond: { k: 'solved' } }),
  },
  'Crystal Skull, Isu Spyglass': {
    'you may play historic lands and cast historic spells from the top of your library': d =>
      D_b4_scripts.st(d, { k: 'topPlayLand', who: 'self', spellF: { historic: true } }, { k: 'topCast', who: 'self', spellF: { historic: true } }),
  },
  'Abundance': {
    'if you would draw a card, you may instead choose land or nonland and reveal cards from the top of your library until you reveal a card of the chosen kind. put that card into your hand and put all other cards revealed this way on the bottom of your library in any order': d => { d.chekov = true; },
  },
  'Scroll Rack': {
    '{1}, {t}: exile any number of cards from your hand face down. put that many cards from the top of your library into your hand. then look at the exiled cards and put them on top of your library in any order': d =>
      D_b4_scripts.abil(d, { label: 'Exile cards from your hand face down; put that many from the top into your hand; put the exiled cards on top', mana: D_b4_scripts.cost(1), tap: true, effects: [D_b4_scripts.S('scrollRack')] }),
  },
  "Teferi's Puzzle Box": {
    "at the beginning of each player's draw step, that player puts the cards in their hand on the bottom of their library in any order, then draws that many cards": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('drawStep', [D_b4_scripts.S('puzzleBox')], { pl: 'any', label: 'that player puts their hand on the bottom, then draws that many' })),
  },
  'Deflecting Palm': {
    "the next time a source would deal damage to you this turn, prevent that damage. if damage is prevented this way, ~ deals that much damage to that source's controller": d =>
      D_b4_scripts.spell(d, [D_b4_scripts.S('deflectingPalm')]),
  },
  'Vigor': {
    'if damage would be dealt to another creature you control, prevent that damage. put a +1/+1 counter on that creature for each 1 damage prevented this way': d =>
      (d.replacements ??= []).push({ ev: 'damage', f: { types: ['Creature'], ctrl: 'you' }, notSelf: true, instead: { k: 'preventCtr' } }),
    'when ~ is put into a graveyard from anywhere, shuffle it into its owner\'s library': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('enterGy', [D_b4_scripts.S('shuffleSelf')], { subj: 'self', gy: true, label: "shuffle it into its owner's library" })),
  },
  'Kozilek, Butcher of Truth': {
    'when ~ is put into a graveyard from anywhere, its owner shuffles their graveyard into their library': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('enterGy', [D_b4_scripts.S('eldraziShuffle')], { subj: 'self', gy: true, label: "its owner shuffles their graveyard into their library" })),
  },
  'Ulamog, the Infinite Gyre': {
    'when ~ is put into a graveyard from anywhere, its owner shuffles their graveyard into their library': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('enterGy', [D_b4_scripts.S('eldraziShuffle')], { subj: 'self', gy: true, label: "its owner shuffles their graveyard into their library" })),
  },
  'The Water Crystal': {
    'if an opponent would mill one or more cards, they mill that many cards plus four instead': d =>
      (d.replacements ??= []).push({ ev: 'mill', pl: 'opp', instead: { k: 'plus', n: 4 } }),
    '{4}{u}{u}, {t}: each opponent mills cards equal to the number of cards in your hand': d =>
      D_b4_scripts.abil(d, { label: 'Each opponent mills cards equal to the number of cards in your hand', mana: D_b4_scripts.cost(4, { U: 2 }), tap: true, effects: [D_b4_scripts.S('waterCrystalMill')] }),
  },
  'Baleful Mastery': {
    "if the {1}{b} cost was paid, an opponent draws a card": d =>
      (d.spell = { ...(d.spell ?? { effects: [] }), effects: [D_b4_scripts.S('balefulAlt'), ...(d.spell?.effects ?? [])] }),
  },
  'Krosan Verge': {
    '{2}, {t}, sacrifice ~: search your library for a forest card and a plains card, put them onto the battlefield tapped, then shuffle': d =>
      D_b4_scripts.abil(d, { label: 'Search for a Forest card and a Plains card, onto the battlefield tapped', mana: D_b4_scripts.cost(2), tap: true, sac: true, effects: [D_b4_scripts.D('krosanVerge')] }),
  },
  "Mishra's Bauble": {
    "{t}, sacrifice ~: look at the top card of target player's library. draw a card at the beginning of the next turn's upkeep": d =>
      D_b4_scripts.abil(d, { label: "Look at the top card of target player's library; draw at the next turn's upkeep", tap: true, sac: true, tslots: [{ who: 'player', harm: false }], effects: [D_b4_scripts.D('bauble')] }),
  },
  'Recruiter of the Guard': {
    'when ~ enters, you may search your library for a creature card with toughness 2 or less, reveal it, put it into your hand, then shuffle': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [D_b4_scripts.D('recruiter')], { subj: 'self', label: 'you may search for a creature with toughness 2 or less' })),
  },
  'Twilight Prophet': {
    "at the beginning of your upkeep, if you have the city's blessing, reveal the top card of your library and put it into your hand. each opponent loses x life and you gain x life, where x is that card's mana value": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('upkeep', [D_b4_scripts.D('twilight')], { pl: 'you', ifc: { k: 'blessing' }, label: "reveal the top card; opponents lose X, you gain X" })),
  },
  'Dark Confidant': {
    'at the beginning of your upkeep, reveal the top card of your library and put that card into your hand. you lose life equal to its mana value': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('upkeep', [D_b4_scripts.D('confidant')], { pl: 'you', label: 'reveal the top card, put it into your hand, lose life equal to its mana value' })),
  },
  'Scapeshift': {
    'sacrifice any number of lands. search your library for up to that many land cards, put them onto the battlefield tapped, then shuffle': d => D_b4_scripts.spell(d, [D_b4_scripts.D('scapeshift')]),
  },
  'Wandering Archaic // Explore the Vastlands': {
    'back face: each player looks at the top five cards of their library and may reveal a land card and/or an instant or sorcery card from among them. each player puts the cards they revealed this way into their hand and the rest on the bottom of their library in a random order. each player gains 3 life': d => { if (d.back) d.back.spell = { effects: [D_b4_scripts.D('exploreVastlands')] }; },
  },
  'Genesis Wave': {
    "reveal the top x cards of your library. you may put any number of permanent cards with mana value x or less from among them onto the battlefield. then put all cards revealed this way that weren't put onto the battlefield into your graveyard": d => D_b4_scripts.spell(d, [D_b4_scripts.D('genesisWave')]),
  },
  'Waterlogged Teachings // Inundated Archive': {
    'search your library for an instant card or a card with flash, reveal it, put it into your hand, then shuffle': d => D_b4_scripts.spell(d, [D_b4_scripts.D('teachings')]),
  },
  'Grisly Salvage': {
    'reveal the top five cards of your library. you may put a creature or land card from among them into your hand. put the rest into your graveyard': d => D_b4_scripts.spell(d, [D_b4_scripts.D('salvage')]),
  },
  'Coiling Oracle': {
    "when ~ enters, reveal the top card of your library. if it's a land card, put it onto the battlefield. otherwise, put that card into your hand": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [D_b4_scripts.D('oracle')], { subj: 'self', label: 'reveal the top card' })),
  },
  'Fauna Shaman': {
    '{g}, {t}, discard a creature card: search your library for a creature card, reveal it, put it into your hand, then shuffle': d =>
      D_b4_scripts.abil(d, { label: 'Discard a creature card: search for a creature card', mana: D_b4_scripts.cost(0, { G: 1 }), tap: true, discard: 1, discardF: { types: ['Creature'] }, effects: [D_b4_scripts.D('fauna')] }),
  },
  'Planar Genesis': {
    "look at the top four cards of your library. you may put a land card from among them onto the battlefield tapped. if you don't, put a card from among them into your hand. put the rest on the bottom of your library in a random order": d => D_b4_scripts.spell(d, [D_b4_scripts.D('planarGenesis')]),
  },
  'Fomori Vault': {
    '{3}, {t}, discard a card: look at the top x cards of your library, where x is the number of artifacts you control. put one of those cards into your hand and the rest on the bottom of your library in a random order': d =>
      D_b4_scripts.abil(d, { label: 'Discard a card: look at the top X (artifacts you control), put one into your hand', mana: D_b4_scripts.cost(3), tap: true, discard: 1, effects: [D_b4_scripts.D('fomori')] }),
  },
  'Consuming Aberration': {
    "~'s power and toughness are each equal to the number of cards in your opponents' graveyards": d => { D_b4_scripts.st(d, { k: 'pt', who: 'self', p: { cards: 'graveyard', pl: 'opps' }, t: { cards: 'graveyard', pl: 'opps' } }); },
    'whenever you cast a spell, each opponent reveals cards from the top of their library until they reveal a land card, then puts those cards into their graveyard': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('cast', [D_b4_scripts.D('aberration')], { pl: 'you', label: 'each opponent mills until a land' })),
  },
  'Traverse the Outlands': {
    'search your library for up to x basic land cards, where x is the greatest power among creatures you control. put those cards onto the battlefield tapped, then shuffle': d => D_b4_scripts.spell(d, [D_b4_scripts.D('traverse')]),
  },
  'Moonsilver Key': {
    '{1}, {t}, sacrifice ~: search your library for an artifact card with a mana ability or a basic land card, reveal it, put it into your hand, then shuffle': d =>
      D_b4_scripts.abil(d, { label: 'Search for an artifact card with a mana ability or a basic land card', mana: D_b4_scripts.cost(1), tap: true, sac: true, effects: [D_b4_scripts.D('moonsilver')] }),
  },
  "Praetor's Grasp": {
    "search target opponent's library for a card and exile it face down. then that player shuffles. you may play that card for as long as it remains exiled": d =>
      D_b4_scripts.spell(d, [D_b4_scripts.D('grasp')], [{ who: 'opp', harm: true }]),
  },
  'Hoarding Broodlord': {
    'when ~ enters, search your library for a card, exile it face down, then shuffle. for as long as that card remains exiled, you may play it': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [D_b4_scripts.D('broodlord')], { subj: 'self', label: 'search for a card, exile it face down; you may play it' })),
    'spells you cast from exile have convoke': d => { d.exileConvoke = true; },
  },
  'Shigeki, Jukai Visionary': {
    '{1}{g}, {t}, return ~ to its owner\'s hand: reveal the top four cards of your library. you may put a land card from among them onto the battlefield tapped. put the rest into your graveyard': d =>
      D_b4_scripts.abil(d, { label: 'Reveal the top four; you may put a land onto the battlefield tapped', mana: D_b4_scripts.cost(1, { G: 1 }), tap: true, returnSelf: true, effects: [D_b4_scripts.D('shigeki')] }),
  },
  'Circuitous Route': {
    'search your library for up to two basic land cards and/or gate cards, put them onto the battlefield tapped, then shuffle': d => D_b4_scripts.spell(d, [D_b4_scripts.D('circuitous')]),
  },
  'Demonic Counsel': {
    'delirium — if there are four or more card types among cards in your graveyard, instead search your library for any card, put it into your hand, then shuffle': d => D_b4_scripts.spell(d, [D_b4_scripts.D('counsel')]),
  },
  'Monster Manual // Zoological Study': {
    'adventure: mill five cards, then return a creature card milled this way to your hand': d => { if (d.back) d.back.spell = { effects: [D_b4_scripts.D('zoological')] }; else D_b4_scripts.spell(d, [D_b4_scripts.D('zoological')]); },
  },
  'Wild Magic Surge': {
    "destroy target permanent an opponent controls. its controller reveals cards from the top of their library until they reveal a permanent card that shares a card type with that permanent. they put that card onto the battlefield and the rest on the bottom of their library in a random order": d =>
      D_b4_scripts.spell(d, [D_b4_scripts.D('wildSurge')], [{ who: 'perm', f: { ctrl: 'opp', notTypes: [] }, harm: true }]),
  },
  'Party Thrasher': {
    'noncreature spells you cast from exile have convoke': d => { d.exileConvoke = true; },
    'at the beginning of your first main phase, you may discard a card. if you do, exile the top two cards of your library, then choose one of them. you may play that card this turn': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('firstMain', [D_b4_scripts.D('thrasher')], { pl: 'you', label: 'you may discard; exile top two, choose one to play' })),
  },
  };
  })(),
  // from b4e-scripts (1 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, TREASURE, diesReturn, grantEot, CD_PLAYER_DRAW, B4E_SCRIPTS } = D_b4e_scripts;
  return {
  'Ophidian Eye': {
    'whenever enchanted creature deals damage to an opponent, you may draw a card': d =>
      D_b4e_scripts.trig(d, D_b4e_scripts.T('damagePlayer', [{ op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], { subj: 'attached', pl: 'notyou', label: 'you may draw a card' })),
  },
  };
  })(),
  // from b4f-scripts (13 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, ANY, GY_CREATURE, B4F_SCRIPTS } = D_b4f_scripts;
  return {
  'Mesmeric Orb': {
    "whenever a permanent becomes untapped, that permanent's controller mills a card": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('untaps', [D_b4f_scripts.E('mesmeric')], { subj: 'any', label: "that permanent's controller mills a card" })),
  },
  'Well of Lost Dreams': {
    'whenever you gain life, you may pay {x}, where x is less than or equal to the amount of life you gained. if you do, draw x cards': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('gainLife', [D_b4f_scripts.E('well')], { pl: 'you', label: 'you may pay {X} to draw X cards' })),
  },
  'Haliya, Guided by Light': {
    "at the beginning of your end step, draw a card if you've gained 3 or more life this turn": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('endStep', [D_b4f_scripts.E('haliya')], { pl: 'you', label: 'draw a card if you gained 3 or more life' })),
  },
  'Defense of the Heart': {
    'at the beginning of your upkeep, if an opponent controls three or more creatures, sacrifice ~, search your library for up to two creature cards, put those cards onto the battlefield, then shuffle': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('upkeep', [D_b4f_scripts.E('defense')], { pl: 'you', ifc: { k: 'opp3creatures' }, label: 'sacrifice; put up to two creature cards onto the battlefield' })),
  },
  'Peer into the Abyss': {
    'target player draws cards equal to half the number of cards in their library and loses half their life. round up each time': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('peer')], [{ who: 'player' }]),
  },
  'Keeper of the Accord': {
    "at the beginning of each opponent's end step, if that player controls more creatures than you, create a 1/1 white soldier creature token": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('endStep', [D_b4f_scripts.E('keeperSoldier')], { pl: 'opp', label: 'create a Soldier token' })),
    "at the beginning of each opponent's end step, if that player controls more lands than you, you may search your library for a basic plains card, put it onto the battlefield tapped, then shuffle": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('endStep', [D_b4f_scripts.E('keeperPlains')], { pl: 'opp', label: 'you may search for a basic Plains' })),
  },
  'Ad Nauseam': {
    'reveal the top card of your library and put that card into your hand. you lose life equal to its mana value. you may repeat this process any number of times': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('adNauseam')]),
  },
  'Finale of Revelation': {
    'draw x cards. if x is 10 or more, instead shuffle your graveyard into your library, draw x cards, untap up to five lands, and you have no maximum hand size for the rest of the game': d => {
      const ex = d.spell?.effects ?? [];
      d.spell = { effects: [D_b4f_scripts.E('finale'), ...ex.filter(e => e.op === 'exile')] };
    },
  },
  'Arid Archway': {
    "when ~ enters, return a land you control to its owner's hand. if another desert was returned this way, surveil 1": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('archway')], { subj: 'self', label: 'return a land you control to its owner\'s hand' })),
  },
  'Dark Deal': {
    'each player discards all the cards in their hand, then draws that many cards minus one': d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('darkDeal')]),
  },
  'Elixir of Immortality': {
    "{2}, {t}: you gain 5 life. shuffle ~ and your graveyard into their owner's library": d =>
      D_b4f_scripts.abil(d, { label: "Gain 5 life; shuffle Elixir and your graveyard into their owner's library", mana: { generic: 2 }, tap: true, effects: [D_b4f_scripts.E('elixir')] }),
  },
  'Rumor Gatherer': {
    'alliance — whenever another creature you control enters, scry 1. if this is the second time this ability has resolved this turn, draw a card instead': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('rumor')], { subj: 'other', f: { ctrl: 'you', types: ['Creature'] }, label: 'scry 1, or draw' })),
  },
  'Tannuk, Memorial Ensign': {
    'landfall — whenever a land you control enters, ~ deals 1 damage to each opponent. if this is the second time this ability has resolved this turn, draw a card': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('tannuk')], { subj: 'any', f: { ctrl: 'you', types: ['Land'] }, label: 'deal 1 damage to each opponent' })),
  },
  };
  })(),
  // from b4g-scripts (10 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Cultivator Colossus": {
    "when ~ enters, you may put a land card from your hand onto the battlefield tapped. if you do, draw a card and repeat this process": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('cultivator')], { subj: 'self', label: 'put lands, draw, repeat' })),
  },
  "Maddening Cacophony": {
    "each opponent mills eight cards. if ~ was kicked, instead each opponent mills half their library, rounded up": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('cacophony')]),
  },
  "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki": {
    "ii — you may discard up to two cards. if you do, draw that many cards": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('chapter', [D_b4g_scripts.E('fable2')], { subj: 'self', ifc: { k: 'evAmt', n: 2 }, label: 'II — discard up to two, draw that many' })),
  },
  "Charming Prince": {
    "when ~ enters, choose one —\n• scry 2.\n• you gain 3 life.\n• exile another target creature you own. return it to the battlefield under your control at the beginning of the next end step": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('charming')], { subj: 'self', label: 'choose one', tslots: [{ who: 'perm', f: { types: ['Creature'], ownerYou: true, other: true }, opt: true }] })),
  },
  "Blue Sun's Zenith": {
    "target player draws x cards. shuffle ~ into its owner's library": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('bluesun')], [D_b4g_scripts.PLAYER]),
  },
  "Humble Defector": {
    "{t}: draw two cards. target opponent gains control of ~. activate only during your turn": d => D_b4g_scripts.abil(d, { label: 'Draw two cards; target opponent gains control', tap: true, cond: { k: 'yourTurn' }, tslots: [{ who: 'opp' }], effects: [D_b4g_scripts.E('humble')] }),
  },
  "Fists of Flame": {
    "draw a card. until end of turn, target creature gains trample and gets +1/+0 for each card you've drawn this turn": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('fists')], [D_b4g_scripts.CREATURE]),
  },
  "Winds of Abandon": {
    "exile target creature you don't control. for each creature exiled this way, its controller searches their library for a basic land card. those players put those cards onto the battlefield tapped, then shuffle": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('winds')], [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }]),
    "overload {4}{w}{w} ": d => { d.overload = { cost: D_b4g_scripts.cost(4, { W: 2 }), spell: { effects: [D_b4g_scripts.E('windsAll')] } }; },
  },
  "Nasty End": {
    "draw two cards. if the sacrificed creature was legendary, draw three cards instead": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('nasty')]),
  },
  "Ulamog, the Ceaseless Hunger": {
    "whenever ~ attacks, defending player exiles the top twenty cards of their library": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('attacks', [D_b4g_scripts.E('ulamog')], { subj: 'self', label: 'defending player exiles twenty' })),
  },
  };
  })(),
  // from p3c-scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, OPP, PLAYER, P3C_SCRIPTS } = D_p3c_scripts;
  return {
  'Gifts Ungiven': {
    "search your library for up to four cards with different names and reveal them. target opponent chooses two of those cards. put the chosen cards into your graveyard and the rest into your hand. then shuffle": d =>
      D_p3c_scripts.spell(d, [D_p3c_scripts.S('gifts')], [D_p3c_scripts.OPP]),
  },
  'Intuition': {
    "search your library for three cards and reveal them. target opponent chooses one. put that card into your hand and the rest into your graveyard. then shuffle": d =>
      D_p3c_scripts.spell(d, [D_p3c_scripts.S('intuition')], [D_p3c_scripts.OPP]),
  },
  'Realms Uncharted': {
    "search your library for up to four land cards with different names and reveal them. an opponent chooses two of those cards. put the chosen cards into your graveyard and the rest into your hand. then shuffle": d =>
      D_p3c_scripts.spell(d, [D_p3c_scripts.S('realms')]),
  },
  'Elemental Teachings': {
    "search your library for up to four land cards with different names and reveal them. an opponent chooses two of those cards. put the chosen cards into your graveyard and the rest onto the battlefield tapped, then shuffle": d =>
      D_p3c_scripts.spell(d, [D_p3c_scripts.S('teachings')]),
  },
  'Murmurs from Beyond': {
    "reveal the top three cards of your library. an opponent chooses one of them. put that card into your graveyard and the rest into your hand": d =>
      D_p3c_scripts.spell(d, [D_p3c_scripts.S('murmurs')]),
  },
  'Burning-Rune Demon': {
    "when ~ enters, you may search your library for exactly two cards not named ~ that have different names. if you do, reveal those cards. an opponent chooses one of them. put the chosen card into your hand and the other into your graveyard, then shuffle": d =>
      D_p3c_scripts.trig(d, D_p3c_scripts.T('etb', [D_p3c_scripts.S('burningRune')], { subj: 'self', label: 'you may search for two cards; an opponent chooses one for your hand' })),
  },
  'Scheming Symmetry': {
    "choose two target players. each of them searches their library for a card, then shuffles and puts that card on top": d =>
      D_p3c_scripts.spell(d, [D_p3c_scripts.S('scheming')], [D_p3c_scripts.PLAYER, { ...D_p3c_scripts.PLAYER, distinct: true }]),
  },
  'Palantír of Orthanc': {
    "at the beginning of your end step, put an influence counter on ~ and scry 2. then target opponent may have you draw a card. if that player doesn't, you mill x cards, where x is the number of influence counters on ~, and that player loses life equal to the total mana value of those cards": d =>
      D_p3c_scripts.trig(d, D_p3c_scripts.T('endStep', [D_p3c_scripts.S('palantir')], { pl: 'you', tslots: [D_p3c_scripts.OPP], label: 'influence counter, scry 2, then target opponent chooses' } as Partial<D_p3c_scripts.TriggerDef>)),
  },
  'Gix, Yawgmoth Praetor': {
    "whenever a creature deals combat damage to one of your opponents, its controller may pay 1 life. if they do, they draw a card": d =>
      D_p3c_scripts.trig(d, D_p3c_scripts.T('combatDamagePlayer', [D_p3c_scripts.S('gix')], { subj: 'any', f: { types: ['Creature'] }, pl: 'opp', label: 'its controller may pay 1 life to draw a card' })),
    "{4}{b}{b}{b}, discard x cards: exile the top x cards of target opponent's library. you may play lands and cast spells from among cards exiled this way without paying their mana costs": d => {
      const a: D_p3c_scripts.ActAbility = { label: "{4}{B}{B}{B}, Discard X cards: Exile the top X cards of target opponent's library", mana: { generic: 4, B: 3 } as D_p3c_scripts.Cost, p3cDiscardX: true, tslots: [D_p3c_scripts.OPP], effects: [D_p3c_scripts.S('gixAct')] };
      (d.abilities ??= []).push(a);
    },
  },
  };
  })(),
  // from p3d-scripts (1 cards)
  ...(() => {
  const { S, T, trig, stat, ATTACKED, boast, P3D_BOAST, P3D_SCRIPTS } = D_p3d_scripts;
  return {
  'Curse of the Bloody Tome': { ["at the beginning of enchanted player's upkeep, that player mills two cards"]: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('upkeep', 'bloodyTome', 'upkeep', 'that player mills two cards')) },
  };
  })(),
  // from p4b-scripts (1 cards)
  ...(() => {
  const { S, P4B_SCRIPTS, NL, airbendTrig, MORE, manyAir, ALLY, MORE2 } = D_p4b_scripts;
  return {
  'Aven Mindcensor': {
    'if an opponent would search a library, that player searches the top four cards of that library instead': d => { (d.statics ??= []).push({ k: 'p4bSearchTop4', who: 'self' } as unknown as D_p4b_scripts.Static); },
  },
  };
  })(),
};

export function h_b3_run_veil(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { P.uncSpellsT = g.turn; P.hexUB = g.turn; S_b3_run.log(g, `Spells ${P.name} controls can't be countered this turn; ${P.name} and their permanents gain hexproof from blue and from black.`); }); return true;
}

export function h_b3_run_valakutAwake(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const cs = S_b3_run.pickCards(api, '', me, [...P.hand], 0, P.hand.length, 'hand', `${srcName}: put any number of cards from your hand on the bottom of your library.`);
      once('x', () => { for (const c of cs) { P.hand = P.hand.filter(x => x !== c); P.library.unshift(c); } S_b3_run.draw(g, me, cs.length + 1); S_b3_run.log(g, `${P.name} puts ${cs.length} card${cs.length === 1 ? '' : 's'} on the bottom and draws ${cs.length + 1}.`); });
      return true; }
}

export function h_b3_run_gsz(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const x = ctx.item.x ?? 0;
      const cs = S_b3_run.searchLib(api, '', me, c => S_b3_run.isType(c, 'Creature') && S_b3_run.def(c).colors.includes('G') && S_b3_run.cmc(S_b3_run.def(c)) <= x, 1, `${srcName}: search for a green creature card with mana value ${x} or less.`);
      once('x', () => { for (const c of cs) S_b3_run.enter(g, c, me, {}); S_b3_run.shuffle(g, P.library); });
      once('s', () => { ctx.item.awayTo = 'shuffleIn'; });
      return true; }
}

export function h_b3_run_wishclaw(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); if (!src) return true;
      const opp = S_b3_run.choosePlayer(api, ':o', me, S_b3_run.opponents(g, me).map(o => o.id), `${srcName}: which opponent gains control of it?`);
      once('x', () => { if (opp !== undefined && S_b3_run.findCard(g, src.uid)) { S_b3_run.changeControl(g, src, opp); S_b3_run.log(g, `${g.players[opp].name} gains control of ${S_b3_run.nm(src)}.`); } });
      return true; }
}

export function h_b3_run_ripples(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const mk = 'milled';
      if (!(mk in ctx.ans)) { ctx.ans[mk] = S_b3_run.milled(g, me, 3).map(c => c.uid); }
      const ids = ctx.ans[mk] as number[];
      const pool = ids.map(u => S_b3_run.locate(g, u)).filter(l => l?.zone === 'graveyard').map(l => l!.c);
      if (!pool.length) return true;
      if (!S_b3_run.yes(api, ':pay', me, `${srcName}: pay {1} and 3 life to put a card from among the milled cards into your hand?`)) return true;
      const pk = 'paid';
      if (!(pk in ctx.ans)) ctx.ans[pk] = P.life >= 3 && S_b3_run.pay(g, P, { generic: 1 });
      if (!ctx.ans[pk]) return true;
      once('life', () => { S_b3_run.loseLife(g, me, 3); S_b3_run.log(g, `${P.name} pays {1} and 3 life.`); });
      const pick = S_b3_run.pickCards(api, ':c', me, pool, 1, 1, 'graveyard', `${srcName}: put a card from among the milled cards into your hand.`);
      once('h', () => { if (pick[0]) { S_b3_run.moveCard(g, pick[0], 'hand'); S_b3_run.log(g, `${P.name} puts ${S_b3_run.nm(pick[0])} into their hand.`); } });
      return true; }
}

export function h_b3_run_archdruidSearch(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const cs = S_b3_run.searchLib(api, '', me, c => S_b3_run.isType(c, 'Creature') || S_b3_run.isType(c, 'Land'), 1, `${srcName}: search for a creature or land card.`);
      once('x', () => { const c = cs[0]; if (c) { if (S_b3_run.isType(c, 'Land')) S_b3_run.enter(g, c, me, { tapped: true }); else { P.hand.push(c); S_b3_run.log(g, `${P.name} reveals ${S_b3_run.nm(c)} and puts it into their hand.`); } } S_b3_run.shuffle(g, P.library); });
      return true; }
}

export function h_b3_run_archdruidFight(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const a = S_b3_run.tgt(g, ctx, 0), b = S_b3_run.tgt(g, ctx, 1);
      once('x', () => { if (a && S_b3_run.findCard(g, a.uid)) S_b3_run.addCounters(g, a, '+1/+1', 1); });
      once('d', () => { if (a && b && S_b3_run.findCard(g, a.uid) && S_b3_run.findCard(g, b.uid)) S_b3_run.dealDamage(g, a.id, a, { card: b }, Math.max(0, S_b3_run.power(g, a))); });
      return true; }
}

export function h_b3_run_altar(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const pid = ctx.item.targets?.[0]?.player; const sac = ctx.item.evCard; once('x', () => { if (pid === undefined || !sac) return; S_b3_run.milled(g, pid, Math.max(0, sac.lki?.p ?? (S_b3_run.def(sac).power ?? 0))); }); return true; }
}

export function h_b3_run_noMaxHand(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { P.noMaxHandP = true; S_b3_run.log(g, `${P.name} has no maximum hand size for the rest of the game.`); }); return true;
}

export function h_b3_run_midnight(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx);
      once('x', () => {
        for (const c of [...P.hand, ...P.graveyard]) { const l = S_b3_run.locate(g, c.uid); if (!l) continue; (l.p[l.zone] as S_b3_run.Card[]).splice((l.p[l.zone] as S_b3_run.Card[]).indexOf(c), 1); P.library.push(c); }
        S_b3_run.shuffle(g, P.library); S_b3_run.draw(g, me, 7);
        if (src && S_b3_run.findCard(g, src.uid)) S_b3_run.exileCard(g, src);
        S_b3_run.log(g, `${srcName}: ${P.name} shuffles their hand and graveyard into their library and draws seven.`);
      });
      return true; }
}

export function h_b3_run_terra(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); if (!src || src.terraT === g.turn) return true;
      const n = ctx.item.event?.amount ?? 0; if (n <= 0) return true;
      if (!S_b3_run.yes(api, '', me, `${srcName}: draw ${n} card${n === 1 ? '' : 's'}?`)) return true;
      once('x', () => { src.terraT = g.turn; S_b3_run.draw(g, me, n); });
      return true; }
}

export function h_b3_run_spelunking(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      once('d', () => S_b3_run.draw(g, me, 1));
      const lands = P.hand.filter(S_b3_run.isLandCard);
      const pick = S_b3_run.pickCards(api, '', me, lands, 0, 1, 'hand', `${srcName}: you may put a land card from your hand onto the battlefield.`);
      once('p', () => { const c = pick[0]; if (c && P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); S_b3_run.enter(g, c, me, {}); if (S_b3_run.subtypes(S_b3_run.def(c)).includes('Cave')) { S_b3_run.gainLife(g, me, 4); } } });
      return true; }
}

export function h_b3_run_eldritch(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const sac = ctx.item.evCard; const x = 2 + (sac ? S_b3_run.cmc(S_b3_run.CARDS[sac.origId ?? sac.id] ?? S_b3_run.def(sac)) : 0);
      const cs = S_b3_run.searchLib(api, '', me, c => S_b3_run.isType(c, 'Creature') && S_b3_run.cmc(S_b3_run.def(c)) <= x, 1, `${srcName}: search for a creature card with mana value ${x} or less.`);
      once('x', () => { if (cs[0]) S_b3_run.enter(g, cs[0], me, {}); S_b3_run.shuffle(g, P.library); });
      S_b3_run.exileSelf(api);
      return true; }
}

export function h_b3_run_urza(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      once('s', () => { S_b3_run.shuffle(g, P.library); const c = P.library.pop(); if (c) { P.exile.push(c); c.mayPlay = g.turn; c.mayFree = g.turn; S_b3_run.log(g, `${srcName} exiles ${S_b3_run.nm(c)}; ${P.name} may play it this turn without paying its mana cost.`); } });
      return true; }
}

export function h_b3_run_kodama(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const c = (ctx.item as { subj?: S_b3_run.Card }).subj ?? undefined;
      void c;
      const src = ctx.item.evCard;
      void src;
      const cs = S_b3_run.searchLib(api, '', me, c => !!S_b3_run.def(c).basic && S_b3_run.isType(c, 'Land'), 1, `${srcName}: search for a basic land card.`);
      once('x', () => { if (cs[0]) S_b3_run.enter(g, cs[0], me, { tapped: true }); S_b3_run.shuffle(g, P.library); });
      return true; }
}

export function h_b3_run_taintedPact(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const ek = 'seen'; ctx.ans[ek] ??= [] as number[];
      for (let guard = 0; guard < 200; guard++) {
        const seen = (ctx.ans[ek] as number[]);
        const stepK = `step${seen.length}`;
        if (!(stepK in ctx.ans)) {
          const c = P.library.pop(); if (!c) { ctx.ans[stepK] = -1; break; }
          P.exile.push(c); ctx.ans[stepK] = c.uid;
          const dup = seen.some(u => { const o = S_b3_run.locate(g, u)?.c; return !!o && S_b3_run.nm(o) === S_b3_run.nm(c); });
          seen.push(c.uid);
          ctx.ans[stepK + 'dup'] = dup;
        }
        const u = ctx.ans[stepK] as number; if (u < 0) break;
        if (ctx.ans[stepK + 'dup']) break;
        const c = S_b3_run.locate(g, u)?.c; if (!c || S_b3_run.locate(g, u)?.zone !== 'exile') continue;
        if (S_b3_run.yes(api, ':take' + seen.length, me, `${srcName}: put ${S_b3_run.nm(c)} into your hand?`)) { once('h' + seen.length, () => { S_b3_run.moveCard(g, c, 'hand'); }); break; }
      }
      return true; }
}

export function h_b3_run_hearthHome(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const t = S_b3_run.tgt(g, ctx);
      once('e', () => { if (t && S_b3_run.findCard(g, t.uid)) { S_b3_run.exileCard(g, t); ctx.ans['ex'] = S_b3_run.locate(g, t.uid)?.zone === 'exile' ? t.uid : -1; } });
      const cs = S_b3_run.searchLib(api, '', me, c => !!S_b3_run.def(c).basic && S_b3_run.isType(c, 'Land'), 1, `${srcName}: search for a basic land card.`);
      once('p', () => {
        const u = ctx.ans['ex'] as number | undefined; const x = u !== undefined && u >= 0 ? S_b3_run.locate(g, u)?.c : undefined;
        if (x && S_b3_run.locate(g, x.uid)?.zone === 'exile') S_b3_run.moveCard(g, x, 'battlefield', { ctl: me });
        if (cs[0]) S_b3_run.enter(g, cs[0], me, {});
        S_b3_run.shuffle(g, P.library);
      });
      return true; }
}

export function h_b3_run_consultation(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const names = [...new Set(P.library.map(S_b3_run.nm))].sort();
      if (!names.length) return true;
      const chosen = names.length === 1 ? names[0] : api.ask<string>(key, { pid: me, kind: 'color', options: names.slice(0, 60), text: `${srcName}: choose a card name.` });
      once('x', () => {
        for (let i = 0; i < 6 && P.library.length; i++) { const c = P.library.pop()!; P.exile.push(c); }
        while (P.library.length) { const c = P.library.pop()!; if (S_b3_run.nm(c) === chosen) { P.hand.push(c); S_b3_run.log(g, `${P.name} reveals ${S_b3_run.nm(c)} and puts it into their hand.`); break; } P.exile.push(c); }
      });
      return true; }
}

export function h_b3_run_fieldOfRuin(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      for (const q of g.players) {
        if (q.lost) continue;
        const cs = S_b3_run.searchLib(api, `:${q.id}`, q.id, c => !!S_b3_run.def(c).basic && S_b3_run.isType(c, 'Land'), 1, `Search your library for a basic land card.`);
        once(`p${q.id}`, () => { if (cs[0]) S_b3_run.enter(g, cs[0], q.id, {}); S_b3_run.shuffle(g, q.library); });
      }
      return true; }
}

export function h_b3_run_lastMarch(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      once('d', () => { const n = Math.max(0, ...P.battlefield.filter(c => S_b3_run.isType(c, 'Creature')).map(c => S_b3_run.toughness(g, c))); S_b3_run.draw(g, me, n); });
      const cs = P.hand.filter(c => S_b3_run.isType(c, 'Creature'));
      const pick = S_b3_run.pickCards(api, '', me, cs, 0, cs.length, 'hand', `${srcName}: put any number of creature cards from your hand onto the battlefield.`);
      once('p', () => { for (const c of pick) if (P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); S_b3_run.enter(g, c, me, {}); } });
      return true; }
}

export function h_b4_run_smugMill(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      if (!('m' in ctx.ans)) ctx.ans.m = S_b4_run.milled(g, me, 4).map(c => c.uid);
      const cs = (ctx.ans.m as number[]).map(u => P.graveyard.find(c => c.uid === u)).filter((c): c is S_b4_run.Card => !!c && (S_b4_run.isType(c, 'Creature') || S_b4_run.isType(c, 'Land')));
      const pick = S_b4_run.pickCards(api, ':pick', me, cs, 0, 2, 'graveyard', `${srcName}: put up to two creature and/or land cards milled this way into your hand.`);
      once('h', () => { for (const c of pick) if (P.graveyard.includes(c)) { S_b4_run.moveCard(g, c, 'hand'); S_b4_run.log(g, `${P.name} puts ${S_b4_run.nm(c)} into their hand.`); } });
      return true;
    }
}

export // ---- 4a: top of library ----
function h_b4_run_caseSolve(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const src = S_b4_run.findCard(g, ctx.item.sourceUid); if (!src || src.solved || P.battlefield.filter(c => S_b4_run.isType(c, 'Land')).length < 7) return; src.solved = true; S_b4_run.log(g, `${S_b4_run.nm(src)} is solved.`); S_b4_run.emit(g, 'caseSolved', { player: me }, src); }); return true;
}

export function h_b4_run_scrollRack(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const ex = S_b4_run.pickCards(api, ':ex', me, [...P.hand], 0, P.hand.length, 'hand', `${srcName}: exile any number of cards from your hand face down; you'll put that many cards from the top of your library into your hand, then put the exiled cards back on top in any order.`);
      once('m', () => {
        P.hand = P.hand.filter(c => !ex.includes(c)); P.exile.push(...ex);
        const k = Math.min(ex.length, P.library.length); const top = P.library.splice(P.library.length - k, k).reverse(); P.hand.push(...top);
        S_b4_run.log(g, `${P.name} exiles ${ex.length} card${ex.length === 1 ? '' : 's'} face down and puts ${k} card${k === 1 ? '' : 's'} from the top of their library into their hand.`);
      });
      const order = ex.length > 1 ? api.ask<{ order: number[] }>(key + ':o', { pid: me, kind: 'orderTop', cards: ex, text: `${srcName}: put the exiled cards on top of your library in any order (1 = top).` }).order : ex.map(c => c.uid);
      once('t', () => {
        const seq = [...order.map(u => ex.find(c => c.uid === u)).filter((c): c is S_b4_run.Card => !!c), ...ex.filter(c => !order.includes(c.uid))].filter(c => P.exile.includes(c));
        P.exile = P.exile.filter(c => !seq.includes(c)); P.library.push(...[...seq].reverse());
        if (seq.length) S_b4_run.log(g, `${P.name} puts ${seq.length} card${seq.length === 1 ? '' : 's'} on top of their library.`);
      });
      return true;
    }
}

export function h_b4_run_puzzleBox(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const pid = ctx.item.event?.player ?? g.active; const q = g.players[pid]; if (!q || q.lost) return true;
      if (!('h' in ctx.ans)) ctx.ans.h = q.hand.map(c => c.uid);
      const hand = (ctx.ans.h as number[]).map(u => q.hand.find(c => c.uid === u)).filter((c): c is S_b4_run.Card => !!c);
      const order = hand.length > 1 ? api.ask<{ order: number[] }>(key + ':o', { pid, kind: 'orderTop', cards: hand, text: `${srcName}: put your hand on the bottom of your library in any order (1 = closest to the top).` }).order : hand.map(c => c.uid);
      once('b', () => {
        const seq = [...order.map(u => hand.find(c => c.uid === u)).filter((c): c is S_b4_run.Card => !!c), ...hand.filter(c => !order.includes(c.uid))];
        q.hand = q.hand.filter(c => !seq.includes(c)); q.library.unshift(...[...seq].reverse());
        S_b4_run.log(g, `${q.name} puts ${seq.length} card${seq.length === 1 ? '' : 's'} from their hand on the bottom of their library.`);
      });
      S_b4_run.draw(g, pid, hand.length);
      return true;
    }
}

export function h_b4_run_deflectingPalm(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const src = S_b4_run.findCard(g, ctx.item.sourceUid) ?? ctx.item.card;
      // Any source may be chosen: permanents, spells and abilities on the stack, and cards in other zones (e.g. a dies trigger's source).
      // Choosing isn't targeting, and a card in a hidden zone may be chosen (CR 101.4a): hands and libraries are included too.
      const zoneCards = g.players.flatMap(p => [...p.battlefield, ...p.graveyard, ...p.exile, ...p.command, ...p.hand, ...p.library]);
      const opts = [...new Set([...S_b4_run.allBf(g), ...g.stack.map(s => s.card).filter((c): c is S_b4_run.Card => !!c), ...zoneCards])].filter(c => c.uid !== ctx.item.sourceUid && c.uid !== src?.uid);
      if (!opts.length) { once('x', () => S_b4_run.log(g, `${srcName}: there is no source to choose.`)); return true; }
      const pick = S_b4_run.pickCards(api, ':src', me, opts, 1, 1, 'battlefield', `${srcName}: choose a source.`);
      once('x', () => { const c = pick[0]; if (!c) return; S_b4_run.addTempRepl(g, { ev: 'damage', pl: 'you', toPlayersOnly: true, srcUid: c.uid, once: true, until: 'eot', instead: { k: 'reflect' }, text: srcName }, me, src?.uid ?? ctx.item.sourceUid); S_b4_run.log(g, `${srcName}: the next time ${S_b4_run.nm(c)} would deal damage to ${P.name} this turn, prevent it and deal that much to ${S_b4_run.nm(c)}'s controller.`); });
      return true;
    }
}

export function h_b4_run_shuffleSelf(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const c = P.graveyard.find(x => x.uid === ctx.item.sourceUid) ?? g.players.flatMap(p => p.graveyard).find(x => x.uid === ctx.item.sourceUid); if (!c) return; const o = g.players[c.owner]; o.graveyard = o.graveyard.filter(x => x !== c); o.library.push(c); S_b4_run.shuffle(g, o.library); S_b4_run.log(g, `${S_b4_run.nm(c)} is shuffled into ${o.name}'s library.`); }); return true;
}

export function h_b4_run_eldraziShuffle(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const o = g.players.flatMap(p => p.graveyard).find(x => x.uid === ctx.item.sourceUid); const owner = o ? g.players[o.owner] : g.players[ctx.item.card?.owner ?? me]; const cs = [...owner.graveyard]; owner.graveyard = []; owner.library.push(...cs); S_b4_run.shuffle(g, owner.library); S_b4_run.log(g, `${owner.name} shuffles their graveyard into their library (${srcName}).`); }); return true;
}

export function h_b4_run_waterCrystalMill(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { for (const q of g.players) if (q.id !== me && !q.lost) S_b4_run.milled(g, q.id, P.hand.length); }); return true;
}

export // ---- 4c: costs ----
function h_b4_run_balefulAlt(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const c = ctx.item.card ?? S_b4_run.locate(g, ctx.item.sourceUid)?.c; if (!c?.altPaid) return;
      const opps = S_b4_run.opponents(g, me); if (!opps.length) return;
      const pid = opps.length > 1 ? api.ask<number>(key + ':opp', { pid: me, kind: 'player', players: opps.map(o => o.id), text: `${srcName}: choose an opponent to draw a card.` }) : opps[0].id;
      S_b4_run.draw(g, pid, 1); S_b4_run.log(g, `${g.players[pid].name} draws a card (${srcName}).`);
    }); return true;
}

export // ================= search / look at top =================
function h_b4d_run_krosanVerge(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => {
        const fs = S_b4d_run.searchZones(api, ':f', me, c => S_b4d_run.isType(c, 'Land') && S_b4d_run.subtypes(S_b4d_run.def(c)).includes('Forest'), 1, `${srcName}: search for a Forest card.`);
        const ps = S_b4d_run.searchZones(api, ':p', me, c => S_b4d_run.isType(c, 'Land') && S_b4d_run.subtypes(S_b4d_run.def(c)).includes('Plains'), 1, `${srcName}: search for a Plains card.`);
        for (const { c } of [...fs, ...ps]) S_b4d_run.enter0(g, c, me);
        S_b4d_run.shuffle(g, P.library);
        S_b4d_run.log(g, `${P.name} searches for ${[...fs, ...ps].map(x => S_b4d_run.nm(x.c)).join(', ') || 'nothing'}.`);
      });
      return true;
    }
}

export function h_b4d_run_bauble(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const pid = (ctx.item.targets ?? []).find(t => t?.player !== undefined)?.player; if (pid === undefined) return true;
      const top = g.players[pid].library[g.players[pid].library.length - 1];
      if (top) S_b4d_run.pickCards(api, ':see', me, [top], 0, 0, 'library', `${srcName}: the top card of ${g.players[pid].name}'s library is ${S_b4d_run.nm(top)}.`);
      once('x', () => S_b4d_run.delayed(g, ctx, 'upkeep', g.turn, `${P.name} draws a card (${srcName})`, [{ op: 'draw', n: 1, pl: 'you' }]));
      return true;
    }
}

export function h_b4d_run_recruiter(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => { const cs = S_b4d_run.searchZones(api, ':s', me, c => S_b4d_run.isType(c, 'Creature') && S_b4d_run.toughness(g, c) <= 2, 1, `${srcName}: search for a creature card with toughness 2 or less.`); for (const { c } of cs) { P.hand.push(c); S_b4d_run.log(g, `${P.name} reveals ${S_b4d_run.nm(c)} and puts it into their hand.`); } S_b4d_run.shuffle(g, P.library); });
      return true;
    }
}

export function h_b4d_run_twilight(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => { const c = P.library.pop(); let x = 0; if (c) { P.hand.push(c); x = S_b4d_run.cmc(S_b4d_run.def(c)); S_b4d_run.log(g, `${P.name} reveals ${S_b4d_run.nm(c)} and puts it into their hand.`); } for (const o of S_b4d_run.opponents(g, me)) S_b4d_run.loseLife(g, o.id, x); S_b4d_run.gainLife(g, me, x); });
      return true;
    }
}

export function h_b4d_run_confidant(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => { const c = P.library.pop(); if (!c) return; P.hand.push(c); const x = S_b4d_run.cmc(S_b4d_run.def(c)); S_b4d_run.log(g, `${P.name} reveals ${S_b4d_run.nm(c)} and puts it into their hand.`); S_b4d_run.loseLife(g, me, x); });
      return true;
    }
}

export function h_b4d_run_scapeshift(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const lands = P.battlefield.filter(c => S_b4d_run.isType(c, 'Land'));
      const sac = S_b4d_run.pickCards(api, ':sac', me, lands, 0, lands.length, 'battlefield', `${srcName}: sacrifice any number of lands.`);
      const sk = `sac:${key}`; if (!(sk in ctx.ans)) { ctx.ans[sk] = true; for (const c of sac) { S_b4d_run.log(g, `${P.name} sacrifices ${S_b4d_run.nm(c)}.`); S_b4d_run.sacrifice(g, c); } }
      const n = sac.length;
      once('x', () => { const cs = S_b4d_run.searchZones(api, ':s', me, c => S_b4d_run.isType(c, 'Land'), n, `${srcName}: search for up to ${n} land cards.`); for (const { c } of cs) S_b4d_run.enter0(g, c, me); S_b4d_run.shuffle(g, P.library); });
      return true;
    }
}

export function h_b4d_run_exploreVastlands(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      for (const q of g.players.filter(p => !p.lost)) {
        const top = q.library.slice(-5).reverse();
        // Each player may reveal a land card and/or an instant or sorcery card, choosing which one when several qualify.
        const chosen: S_b4d_run.Card[] = [];
        const lands = top.filter(c => S_b4d_run.isType(c, 'Land')), sps = top.filter(c => S_b4d_run.isType(c, 'Instant') || S_b4d_run.isType(c, 'Sorcery'));
        if (lands.length && S_b4d_run.yes(api, `:l${q.id}`, q.id, `${srcName}: reveal a land card from the top five cards of your library?`)) {
          const [l] = lands.length === 1 ? lands : S_b4d_run.pickCards(api, `:lp${q.id}`, q.id, lands, 1, 1, 'library', `${srcName}: choose a land card to reveal.`);
          if (l) chosen.push(l);
        }
        const sps2 = sps.filter(c => !chosen.includes(c));
        if (sps2.length && S_b4d_run.yes(api, `:s${q.id}`, q.id, `${srcName}: reveal an instant or sorcery card from the top five cards of your library?`)) {
          const [l] = sps2.length === 1 ? sps2 : S_b4d_run.pickCards(api, `:sp${q.id}`, q.id, sps2, 1, 1, 'library', `${srcName}: choose an instant or sorcery card to reveal.`);
          if (l) chosen.push(l);
        }
        once(`x${q.id}`, () => {
          q.library = q.library.filter(c => !top.includes(c));
          for (const c of chosen) q.hand.push(c);
          S_b4d_run.bottomRandom(g, q.library, top.filter(c => !chosen.includes(c)));
          S_b4d_run.log(g, `${q.name} looks at the top five cards${chosen.length ? ` and reveals ${chosen.map(S_b4d_run.nm).join(', ')}` : ''}.`);
          S_b4d_run.gainLife(g, q.id, 3);
        });
      }
      return true;
    }
}

export function h_b4d_run_genesisWave(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const x = ctx.item.x ?? 0; const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(Math.max(0, P.library.length - x)).reverse().map(c => c.uid);
      const rev = (ctx.ans[kk] as number[]).map(u => S_b4d_run.locate(g, u)?.c).filter((c): c is S_b4d_run.Card => !!c);
      if (rev.length) S_b4d_run.log0(ctx, () => S_b4d_run.log(g, `${P.name} reveals ${rev.map(S_b4d_run.nm).join(', ')}.`));
      const ok = rev.filter(c => S_b4d_run.isPermanentCard(S_b4d_run.def(c)) && S_b4d_run.cmc(S_b4d_run.def(c)) <= x);
      const put = S_b4d_run.pickCards(api, ':put', me, ok, 0, ok.length, 'library', `${srcName}: put any number of permanent cards with mana value ${x} or less onto the battlefield.`);
      once('x', () => { P.library = P.library.filter(c => !rev.includes(c)); for (const c of put) S_b4d_run.enter0(g, c, me, false); for (const c of rev) if (!put.includes(c)) S_b4d_run.putInGy(g, c, 'library'); });
      return true;
    }
}

export function h_b4d_run_teachings_fauna_counsel_moonsilver(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => {
        const delir = kind === 'counsel' && S_b4d_run.gyTypes(g, me) >= 4;
        const pred = kind === 'teachings' ? (c: S_b4d_run.Card) => S_b4d_run.isType(c, 'Instant') || S_b4d_run.hasKw(c, 'flash')
          : kind === 'fauna' ? (c: S_b4d_run.Card) => S_b4d_run.isType(c, 'Creature')
          : kind === 'moonsilver' ? (c: S_b4d_run.Card) => (S_b4d_run.isType(c, 'Artifact') && S_b4d_run.hasManaAbility(c)) || (S_b4d_run.isType(c, 'Land') && !!S_b4d_run.def(c).basic)
          : delir ? () => true : (c: S_b4d_run.Card) => S_b4d_run.subtypes(S_b4d_run.def(c)).includes('Demon');
        const cs = S_b4d_run.searchZones(api, ':s', me, pred, 1, `${srcName}: search your library for a card.`);
        for (const { c } of cs) { P.hand.push(c); S_b4d_run.log(g, `${P.name} reveals ${S_b4d_run.nm(c)} and puts it into their hand.`); }
        S_b4d_run.shuffle(g, P.library);
      });
      return true;
    }
}

export function h_b4d_run_salvage_shigeki(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(-4 - (kind === 'salvage' ? 1 : 0)).reverse().map(c => c.uid);
      const rev = (ctx.ans[kk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is S_b4d_run.Card => !!c);
      const ok = rev.filter(c => kind === 'salvage' ? (S_b4d_run.isType(c, 'Creature') || S_b4d_run.isType(c, 'Land')) : S_b4d_run.isType(c, 'Land'));
      const [pick] = S_b4d_run.pickCards(api, ':p', me, ok, 0, 1, 'library', `${srcName}: you may ${kind === 'salvage' ? 'put a creature or land card from among them into your hand' : 'put a land card from among them onto the battlefield tapped'}.`);
      once('x', () => {
        P.library = P.library.filter(c => !rev.includes(c));
        if (pick) { if (kind === 'salvage') P.hand.push(pick); else S_b4d_run.enter0(g, pick, me); }
        for (const c of rev) if (c !== pick) S_b4d_run.putInGy(g, c, 'library');
        S_b4d_run.log(g, `${P.name} reveals ${rev.map(S_b4d_run.nm).join(', ') || 'nothing'}.`);
      });
      return true;
    }
}

export function h_b4d_run_oracle(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => { const c = P.library.pop(); if (!c) return; if (S_b4d_run.isType(c, 'Land')) { S_b4d_run.log(g, `${P.name} reveals ${S_b4d_run.nm(c)}.`); S_b4d_run.enter0(g, c, me, false); } else { P.hand.push(c); S_b4d_run.log(g, `${P.name} reveals ${S_b4d_run.nm(c)} and puts it into their hand.`); } });
      return true;
    }
}

export function h_b4d_run_ikoria(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const x = ctx.item.x ?? S_b4d_run.findCard(g, ctx.item.sourceUid)?.x ?? 0;
      once('x', () => {
        const cs = S_b4d_run.searchZones(api, ':s', me, c => S_b4d_run.isType(c, 'Creature') && !S_b4d_run.subtypes(S_b4d_run.def(c)).includes('Human') && S_b4d_run.cmc(S_b4d_run.def(c)) <= x, 1, `${srcName}: search your library and/or graveyard for a non-Human creature card with mana value ${x} or less.`, true);
        const fromLib = cs.some(y => y.from === 'library');
        for (const { c } of cs) S_b4d_run.enter0(g, c, me, false);
        if (fromLib) S_b4d_run.shuffle(g, P.library);
      });
      return true;
    }
}

export function h_b4d_run_planarGenesis(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(-4).reverse().map(c => c.uid);
      const top = (ctx.ans[kk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is S_b4d_run.Card => !!c);
      const lands = top.filter(c => S_b4d_run.isType(c, 'Land'));
      const [land] = S_b4d_run.pickCards(api, ':l', me, lands, 0, 1, 'library', `${srcName}: you may put a land card from among the top four onto the battlefield tapped.`);
      const [hand] = land ? [] : S_b4d_run.pickCards(api, ':h', me, top, 1, 1, 'library', `${srcName}: put a card from among them into your hand.`);
      once('x', () => {
        P.library = P.library.filter(c => !top.includes(c));
        if (land) S_b4d_run.enter0(g, land, me); else if (hand) P.hand.push(hand);
        S_b4d_run.bottomRandom(g, P.library, top.filter(c => c !== land && c !== hand));
      });
      return true;
    }
}

export function h_b4d_run_fomori(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const x = P.battlefield.filter(c => S_b4d_run.isType(c, 'Artifact')).length;
      const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(-x).reverse().map(c => c.uid);
      const top = (ctx.ans[kk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is S_b4d_run.Card => !!c);
      const [pick] = S_b4d_run.pickCards(api, ':p', me, top, Math.min(1, top.length), Math.min(1, top.length), 'library', `${srcName}: put one of the top ${x} cards into your hand.`);
      once('x', () => { P.library = P.library.filter(c => !top.includes(c)); if (pick) P.hand.push(pick); S_b4d_run.bottomRandom(g, P.library, top.filter(c => c !== pick)); });
      return true;
    }
}

export function h_b4d_run_aberration(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => { for (const o of S_b4d_run.opponents(g, me)) { const rev: S_b4d_run.Card[] = []; for (;;) { const c = o.library.pop(); if (!c) break; rev.push(c); if (S_b4d_run.isType(c, 'Land')) break; } for (const c of rev) S_b4d_run.putInGy(g, c, 'library'); if (rev.length) S_b4d_run.log(g, `${o.name} reveals ${rev.map(S_b4d_run.nm).join(', ')} and puts them into their graveyard.`); } });
      return true;
    }
}

export function h_b4d_run_traverse(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const x = Math.max(0, ...P.battlefield.filter(c => S_b4d_run.isType(c, 'Creature')).map(c => S_b4d_run.power(g, c)));
      once('x', () => { const cs = S_b4d_run.searchZones(api, ':s', me, c => S_b4d_run.isType(c, 'Land') && !!S_b4d_run.def(c).basic, x, `${srcName}: search for up to ${x} basic land cards.`); for (const { c } of cs) S_b4d_run.enter0(g, c, me); S_b4d_run.shuffle(g, P.library); });
      return true;
    }
}

export function h_b4d_run_circuitous(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => {
        let guard = 0;
        for (;;) {
          const cs = S_b4d_run.searchZones(api, `:s${guard}`, me, c => S_b4d_run.isType(c, 'Land') && ((!!S_b4d_run.def(c).basic && S_b4d_run.subtypes(S_b4d_run.def(c)).some(s => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].includes(s))) || S_b4d_run.subtypes(S_b4d_run.def(c)).includes('Gate')), 1, `${srcName}: search for up to two basic land cards and/or Gate cards (${guard + 1} of 2).`);
          if (!cs.length) break; S_b4d_run.enter0(g, cs[0].c, me); guard++; if (guard >= 2) break;
        }
        S_b4d_run.shuffle(g, P.library);
      });
      return true;
    }
}

export function h_b4d_run_grasp_broodlord(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const pid = kind === 'grasp' ? (ctx.item.targets ?? []).find(t => t?.player !== undefined)?.player : me;
      if (pid === undefined) return true;
      once('x', () => {
        const cs = S_b4d_run.searchZones(api, ':s', pid, () => true, 1, `${srcName}: search ${kind === 'grasp' ? `${g.players[pid].name}'s` : 'your'} library for a card.`);
        for (const { c } of cs) { P.exile.push(c); c.faceDown = true; c.mayPlay = 1e9; c.playBy = me; c.fdSeen = [me]; S_b4d_run.log(g, `${P.name} exiles a card face down.`); }
        S_b4d_run.shuffle(g, g.players[pid].library);
      });
      return true;
    }
}

export function h_b4d_run_zoological(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const kk = `m:${key}`; if (!(kk in ctx.ans)) ctx.ans[kk] = S_b4d_run.milled(g, me, 5).map(c => c.uid);
      const ms = (ctx.ans[kk] as number[]).map(u => P.graveyard.find(c => c.uid === u)).filter((c): c is S_b4d_run.Card => !!c && S_b4d_run.isType(c, 'Creature'));
      const [pick] = S_b4d_run.pickCards(api, ':p', me, ms, Math.min(1, ms.length), Math.min(1, ms.length), 'graveyard', `${srcName}: return a creature card milled this way to your hand.`);
      once('x', () => { if (pick && P.graveyard.includes(pick)) { S_b4d_run.moveCard(g, pick, 'hand'); S_b4d_run.log(g, `${P.name} returns ${S_b4d_run.nm(pick)} to their hand.`); } });
      return true;
    }
}

export function h_b4d_run_wildSurge(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const t = S_b4d_run.tgt(g, ctx); if (!t) return true;
      const owner = S_b4d_run.ctl(t);
      const types = S_b4d_run.def(t).types.filter(ty => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'].includes(ty));
      once('d', () => { if (S_b4d_run.findCard(g, t.uid)) S_b4d_run.destroy(g, t); });
      once('r', () => {
        const q = g.players[owner]; const rev: S_b4d_run.Card[] = []; let hit: S_b4d_run.Card | undefined;
        for (;;) { const c = q.library.pop(); if (!c) break; rev.push(c); if (S_b4d_run.isPermanentCard(S_b4d_run.def(c)) && S_b4d_run.def(c).types.some(ty => types.includes(ty))) { hit = c; break; } }
        S_b4d_run.log(g, `${q.name} reveals ${rev.map(S_b4d_run.nm).join(', ') || 'nothing'}.`);
        if (hit) S_b4d_run.enter(g, hit, owner, { tapped: false });
        S_b4d_run.bottomRandom(g, q.library, rev.filter(c => c !== hit));
      });
      return true;
    }
}

export function h_b4d_run_thrasher(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      if (!P.hand.length) return true;
      if (!S_b4d_run.yes(api, ':d', me, `${srcName}: discard a card?`)) return true;
      const [dc] = S_b4d_run.pickCards(api, ':dc', me, P.hand, 1, 1, 'hand', `${srcName}: discard a card.`);
      const dk = `disc:${key}`; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; if (dc) { P.hand = P.hand.filter(c => c !== dc); S_b4d_run.putInGy(g, dc, 'hand'); S_b4d_run.log(g, `${P.name} discards ${S_b4d_run.nm(dc)}.`); } }
      const kk = `ex:${key}`;
      if (!(kk in ctx.ans)) { const cs = P.library.splice(Math.max(0, P.library.length - 2), 2).reverse(); for (const c of cs) P.exile.push(c); ctx.ans[kk] = cs.map(c => c.uid); }
      const ex = (ctx.ans[kk] as number[]).map(u => P.exile.find(c => c.uid === u)).filter((c): c is S_b4d_run.Card => !!c);
      const [pick] = S_b4d_run.pickCards(api, ':p', me, ex, Math.min(1, ex.length), Math.min(1, ex.length), 'exile', `${srcName}: choose one of the exiled cards. You may play it this turn.`);
      once('x', () => { if (pick) { pick.mayPlay = g.turn; S_b4d_run.log(g, `${P.name} exiles ${ex.map(S_b4d_run.nm).join(', ')} and may play ${S_b4d_run.nm(pick)} this turn.`); } });
      return true;
    }
}

export function h_b4f_run_archway(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // return a land you control; if another Desert was returned, surveil 1
      const lands = S_b4f_run.bf(g, me).filter(c => S_b4f_run.isType(c, 'Land'));
      if (!lands.length) return true;
      const c = S_b4f_run.pick(api, ':l', me, lands, 1, 1, 'battlefield', "Arid Archway: return a land you control to its owner's hand.")[0];
      if (!c) return true;
      const desert = S_b4f_run.isTypeOrSub(S_b4f_run.def(c), 'Desert') && c.uid !== item.sourceUid;
      once('x', () => { S_b4f_run.moveCard(g, c, 'hand'); S_b4f_run.log(g, `${S_b4f_run.nm(c)} returns to its owner's hand.`); });
      if (desert) S_b4f_run.surveil1(api);
      return true;
    }
}

export function h_b4f_run_rumor(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const s = S_b4f_run.src(api) as (S_b4f_run.Card & { rumorT?: number; rumorN?: number }) | undefined;
      once('x', () => {
        if (!s) return;
        const n = s.rumorT === g.turn ? (s.rumorN ?? 0) + 1 : 1; s.rumorT = g.turn; s.rumorN = n;
        if (n === 2) { S_b4f_run.draw(g, me, 1); S_b4f_run.log(g, 'Rumor Gatherer: draw a card.'); } else S_b4f_run.scry1(api);
      });
      return true;
    }
}

export function h_b4f_run_tannuk(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const s = S_b4f_run.src(api) as (S_b4f_run.Card & { tanT?: number; tanN?: number }) | undefined;
      once('x', () => {
        for (const o of S_b4f_run.opponents(g, me)) S_b4f_run.dealDamage(g, item.sourceId, s, { player: o.id }, 1);
        if (!s) return;
        const n = s.tanT === g.turn ? (s.tanN ?? 0) + 1 : 1; s.tanT = g.turn; s.tanN = n;
        if (n === 2) S_b4f_run.draw(g, me, 1);
      });
      return true;
    }
}

export function h_b4f_run_keeperSoldier(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const v = item.event?.player; if (v === undefined) return true; once('x', () => { if (S_b4f_run.creaturesOf(g, v).length > S_b4f_run.creaturesOf(g, me).length) S_b4f_run.createToken(g, me, S_b4f_run.SOLDIER); }); return true; }
}

export function h_b4f_run_keeperPlains(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const v = item.event?.player; if (v === undefined) return true;
      if (!(S_b4f_run.bf(g, v).filter(c => S_b4f_run.isType(c, 'Land')).length > S_b4f_run.bf(g, me).filter(c => S_b4f_run.isType(c, 'Land')).length)) return true;
      if (!S_b4f_run.yes(api, ':m', me, 'Keeper of the Accord: search for a basic Plains card and put it onto the battlefield tapped?')) return true;
      S_b4f_run.emit(g, 'searchLib', { player: me });
      const opts = S_b4f_run.p4bSearchPool(g, me, me, P.library.filter(c => S_b4f_run.def(c).name === 'Plains' || (S_b4f_run.isType(c, 'Land') && !!S_b4f_run.CARDS[c.id]?.basic && S_b4f_run.subtypes(S_b4f_run.def(c)).includes('Plains'))), ctx.ans, api.key);
      const c = S_b4f_run.pick(api, ':p', me, opts, 0, 1, 'library', 'Search for a basic Plains card.')[0];
      once('x', () => { if (c) { P.library = P.library.filter(x => x !== c); S_b4f_run.moveCard(g, c, 'battlefield', { tapped: true, ctl: me }); } S_b4f_run.shuffle(g, P.library); });
      return true;
    }
}

export function h_b4f_run_defense(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const s = S_b4f_run.findCard(g, item.sourceUid);
      if (!S_b4f_run.opponents(g, me).some(o => S_b4f_run.creaturesOf(g, o.id).length >= 3)) return true;
      if (!s) return true;
      once('s', () => { if (S_b4f_run.findCard(g, s.uid)) S_b4f_run.sacrifice(g, s); });
      S_b4f_run.emit(g, 'searchLib', { player: me });
      const opts = S_b4f_run.p4bSearchPool(g, me, me, P.library.filter(c => S_b4f_run.isType(c, 'Creature')), ctx.ans, api.key);
      const cs = S_b4f_run.pick(api, ':p', me, opts, 0, 2, 'library', 'Defense of the Heart: choose up to two creature cards.');
      once('x', () => { for (const c of cs) { P.library = P.library.filter(x => x !== c); S_b4f_run.moveCard(g, c, 'battlefield', { ctl: me }); } S_b4f_run.shuffle(g, P.library); });
      return true;
    }
}

export function h_b4f_run_haliya(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { if (P.gained >= 3) S_b4f_run.draw(g, me, 1); }); return true;
}

export function h_b4f_run_mesmeric(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.ev(api); if (!c) return true; once('x', () => S_b4f_run.mill(g, S_b4f_run.ctl(c), 1)); return true; }
}

export function h_b4f_run_peer(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const v = S_b4f_run.tgt(api)?.player; if (v === undefined) return true;
      once('x', () => { const q = g.players[v]; const d = Math.ceil(q.library.length / 2); S_b4f_run.draw(g, v, d); const l = Math.ceil(q.life / 2); if (l > 0) S_b4f_run.loseLife(g, v, l); });
      return true;
    }
}

export function h_b4f_run_adNauseam(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      for (let i = 0; i < 200; i++) {
        const dk = `an${i}`;
        if (!(dk in ctx.ans)) {
          if (!P.library.length) { ctx.ans[dk] = false; break; }
          if (i > 0 && !S_b4f_run.yes(api, `:r${i}`, me, 'Ad Nauseam: repeat this process?')) { ctx.ans[dk] = false; break; }
          const c = P.library.pop()!; P.hand.push(c); S_b4f_run.log(g, `${S_b4f_run.pname(g, me)} reveals ${S_b4f_run.nm(c)} and puts it into their hand.`);
          const mv = S_b4f_run.cmc(S_b4f_run.def(c)); if (mv > 0) S_b4f_run.loseLife(g, me, mv);
          ctx.ans[dk] = true;
          if (P.lost || g.winner !== null) break;
        }
        if (ctx.ans[dk] === false) break;
      }
      return true;
    }
}

export function h_b4f_run_finale(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const x = item.x ?? 0;
      if (x < 10) { once('x', () => S_b4f_run.draw(g, me, x)); return true; }
      once('x', () => { P.library.push(...P.graveyard); P.graveyard = []; S_b4f_run.shuffle(g, P.library); S_b4f_run.draw(g, me, x); P.noMaxHandP = true; S_b4f_run.log(g, `${S_b4f_run.pname(g, me)} shuffles their graveyard into their library and has no maximum hand size for the rest of the game.`); });
      const lands = S_b4f_run.bf(g, me).filter(c => S_b4f_run.isType(c, 'Land') && c.tapped);
      const cs = S_b4f_run.pick(api, ':u', me, lands, 0, Math.min(5, lands.length), 'battlefield', 'Finale of Revelation: untap up to five lands.');
      once('u', () => { for (const c of cs) c.tapped = false; });
      return true;
    }
}

export function h_b4f_run_darkDeal(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      once('x', () => {
        const counts = g.players.map(p => p.hand.length);
        for (const p of g.players) for (const c of [...p.hand]) S_b4f_run.discardCard(g, c);
        g.players.forEach((p, i) => { if (counts[i] > 1) S_b4f_run.draw(g, p.id, counts[i] - 1); });
      });
      return true;
    }
}

export function h_b4f_run_well(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const amt = item.event?.amount ?? 0;
      for (let x = amt; x >= 1; x--) {
        if (!S_b4f_run.planPayment(P, { generic: x })) continue;
        if (!S_b4f_run.yes(api, `:x${x}`, me, `Well of Lost Dreams: pay {${x}} and draw ${x} card${x === 1 ? '' : 's'}?`)) continue;
        once('x', () => { if (S_b4f_run.pay(g, P, { generic: x })) S_b4f_run.draw(g, me, x); });
        return true;
      }
      return true;
    }
}

export function h_b4f_run_elixir(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      once('x', () => {
        S_b4f_run.gainLife(g, me, 5);
        const self = S_b4f_run.locate(g, item.sourceUid)?.c;
        if (self) { for (const p of g.players) p.battlefield = p.battlefield.filter(x => x !== self); g.players[self.owner].library.push(self); }
        P.library.push(...P.graveyard); P.graveyard = []; S_b4f_run.shuffle(g, P.library);
        if (self && self.owner !== me) S_b4f_run.shuffle(g, g.players[self.owner].library);
        S_b4f_run.log(g, 'Elixir of Immortality is shuffled into its owner\'s library with the graveyard.');
      });
      return true;
    }
}

export // Cultivator Colossus
function h_b4g_run_cultivator(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      for (let i = 0; i < 30; i++) {
        const lands = P.hand.filter(c => S_b4g_run.isType(c, 'Land')); if (!lands.length) break;
        if (!S_b4g_run.yes(api, `:m${i}`, me, `${srcName}: put a land card from your hand onto the battlefield tapped?`)) break;
        const l = S_b4g_run.pick(api, `:l${i}`, me, lands, 1, 1, 'hand', `${srcName}: choose a land card.`)[0]; if (!l) break;
        once(`p${i}`, () => { S_b4g_run.putFromHand(g, me, l, true); S_b4g_run.draw(g, me, 1); });
      }
      return true;
    }
}

export // Maddening Cacophony
function h_b4g_run_cacophony(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { for (const o of S_b4g_run.opponents(g, me)) S_b4g_run.mill(g, o.id, item.kicked ? Math.ceil(o.library.length / 2) : 8); }); return true; }
}

export // Fable II
function h_b4g_run_fable2(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const hand = [...P.hand]; if (!hand.length) return true;
      const ds = S_b4g_run.pick(api, ':d', me, hand, 0, Math.min(2, hand.length), 'hand', `${srcName}: you may discard up to two cards.`);
      once('x', () => { let n = 0; for (const d of ds) if (P.hand.includes(d)) { S_b4g_run.discardCard(g, d); n++; } if (n) S_b4g_run.draw(g, me, n); });
      return true;
    }
}

export // Charming Prince
function h_b4g_run_charming(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const L = ['Scry 2', 'You gain 3 life', 'Exile another target creature you own'];
      const t = S_b4g_run.tgtCard(api);
      const opts = t ? L : L.slice(0, 2);
      const ch = S_b4g_run.choose(api, ':m', me, opts, `${srcName}: choose one.`);
      if (ch === L[0]) { S_b4g_run.runScry(api, 2); }
      else if (ch === L[1]) once('x', () => S_b4g_run.gainLife(g, me, 3));
      else if (t && S_b4g_run.findCard(g, t.uid)) { once('x', () => S_b4g_run.exileCard(g, t)); const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; S_b4g_run.nextEnd(g, api, `${S_b4g_run.nm(t)} returns`, [S_b4g_run.S('retExile', { n: t.uid })]); } }
      return true;
    }
}

export function h_b4g_run_retExile(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const u = (api.e as { n?: number }).n; once('x', () => { if (u !== undefined) S_b4g_run.retFromExile(g, u, { ctl: me }); }); return true; }
}

export // Blue Sun's Zenith
function h_b4g_run_bluesun(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const x = item.x ?? 0; once('x', () => { const pid = S_b4g_run.tgtPlayer(api); if (pid !== undefined && x > 0) S_b4g_run.draw(g, pid, x); item.awayTo = 'shuffleIn'; }); return true; }
}

export // Humble Defector
function h_b4g_run_humble(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('d', () => S_b4g_run.draw(g, me, 2));
      const opps = S_b4g_run.opponents(g, me); if (!opps.length) return true;
      const t = S_b4g_run.tgtPlayer(api); const to = t !== undefined && t !== me ? t : opps[0].id;
      once('x', () => { const s = S_b4g_run.src(api); if (s && S_b4g_run.findCard(g, s.uid)) { S_b4g_run.changeControl(g, s, to); S_b4g_run.log(g, `${S_b4g_run.pname(g, to)} gains control of ${S_b4g_run.nm(s)}.`); } });
      return true;
    }
}

export // Winds of Abandon
function h_b4g_run_winds(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const t = S_b4g_run.tgtCard(api); const ex: { ctl: number }[] = [];
      once('x', () => { if (t && S_b4g_run.findCard(g, t.uid)) { ex.push({ ctl: S_b4g_run.ctl(t) }); S_b4g_run.exileCard(g, t); } ctx.ans.winds = ex.map(e => e.ctl); });
      for (const c of (ctx.ans.winds as number[] | undefined) ?? []) S_b4g_run.searchBasic(api, ':s' + c, c);
      return true;
    }
}

export function h_b4g_run_windsAll(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { const cs = S_b4g_run.allCreatures(g).filter(c => S_b4g_run.ctl(c) !== me); ctx.ans.winds = cs.map(c => S_b4g_run.ctl(c)); for (const c of cs) S_b4g_run.exileCard(g, c); });
      const list = (ctx.ans.winds as number[] | undefined) ?? [];
      list.forEach((c, i) => S_b4g_run.searchBasic(api, `:s${i}`, c));
      return true;
    }
}

export // Nasty End
function h_b4g_run_nasty(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const sac = item.costSacs?.[0]; const n = sac && S_b4g_run.def(sac).legendary ? 3 : 2; once('x', () => S_b4g_run.draw(g, me, n)); return true; }
}

export // Ulamog
function h_b4g_run_ulamog(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { const s = S_b4g_run.src(api); const v = s?.attacking; if (v === undefined) return; const p = g.players[v]; const cs = p.library.splice(Math.max(0, p.library.length - 20), 20); p.exile.push(...cs); S_b4g_run.log(g, `${p.name} exiles the top ${cs.length} cards of their library.`); });
      return true;
    }
}

export // Fists of Flame
function h_b4g_run_fists(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('d', () => S_b4g_run.draw(g, me, 1));
      once('x', () => { const c = S_b4g_run.tgtCard(api); if (!c || !S_b4g_run.findCard(g, c.uid)) return; const n = S_b4g_run.drawnThis(g, me); c.pp += n; c.kw = [...new Set([...(c.kw ?? []), 'trample'])]; S_b4g_run.layer(g); });
      return true;
    }
}

export // Gifts Ungiven / Intuition: search, reveal, target opponent chooses, chosen to one zone, rest to the other.
function h_p3c_run_gifts_intuition(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      const gifts = kind === 'gifts';
      const max = gifts ? 4 : 3; const nChoose = gifts ? 2 : 1;
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const found = S_p3c_run.searchLib(api, ':s', me, () => true, max, `${srcName}: search your library for ${gifts ? 'up to four' : 'three'} cards${gifts ? ' with different names' : ''}.`, gifts);
        ctx.ans[fk] = found.map(c => c.uid);
        if (found.length) S_p3c_run.log(g, `${P.name} searches their library and reveals ${found.map(S_p3c_run.nm).join(', ')}.`); else S_p3c_run.log(g, `${P.name} searches their library and finds nothing.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is S_p3c_run.Card => !!c);
      once('x', () => {
        const opp = S_p3c_run.playerTargets(api)[0];
        const n = Math.min(nChoose, found.length);
        let chosen: S_p3c_run.Card[] = [];
        if (n > 0 && opp !== undefined && !g.players[opp].lost) {
          if (n === found.length) chosen = [...found];
          else {
            const a = S_p3c_run.askPlayer<number[]>(api, ':opp', { pid: opp, kind: 'pick', cards: [...found], min: n, max: n, zone: 'revealed', text: `${srcName}: choose ${n === 1 ? 'one' : 'two'} of the revealed cards. ${gifts ? 'The chosen cards go to ' + P.name + "'s graveyard and the rest to their hand." : 'The chosen card goes to ' + P.name + "'s hand and the rest to their graveyard."}` },
              // The opponent gives the caster the least valuable card(s) (Intuition) or sends the most valuable to the graveyard (Gifts).
              () => (gifts ? S_p3c_run.best(found, n) : S_p3c_run.worst(found, n)).map(c => c.uid));
            chosen = a.map(u => found.find(c => c.uid === u)).filter((c): c is S_p3c_run.Card => !!c).slice(0, n);
            for (const c of found) if (chosen.length < n && !chosen.includes(c)) chosen.push(c);
          }
          if (opp !== undefined) S_p3c_run.log(g, `${g.players[opp].name} chooses ${chosen.map(S_p3c_run.nm).join(', ') || 'nothing'}.`);
        }
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          const toGy = gifts ? chosen.includes(c) : !chosen.includes(c);
          if (toGy) S_p3c_run.putInGy(g, c, 'library'); else P.hand.push(c);
        }
        S_p3c_run.shuffle(g, P.library);
      });
      return true;
    }
}

export // Realms Uncharted / Elemental Teachings: Gifts-style search for up to four land cards with different names; an opponent chooses two for the graveyard.
function h_p3c_run_realms_teachings(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      const restBf = kind === 'teachings';
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const found = S_p3c_run.searchLib(api, ':s', me, c => S_p3c_run.isType(c, 'Land'), 4, `${srcName}: search your library for up to four land cards with different names.`, true);
        ctx.ans[fk] = found.map(c => c.uid);
        if (found.length) S_p3c_run.log(g, `${P.name} searches their library and reveals ${found.map(S_p3c_run.nm).join(', ')}.`); else S_p3c_run.log(g, `${P.name} searches their library and finds nothing.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is S_p3c_run.Card => !!c);
      const opp = found.length > 2 ? S_p3c_run.anyOpponent(api, ':who') : undefined;
      once('x', () => {
        const chosen = S_p3c_run.oppChoose(api, opp, found, 2, `${srcName}: choose two of the revealed land cards. The chosen cards go to ${P.name}'s graveyard and the rest ${restBf ? 'onto the battlefield tapped' : "to their hand"}.`, S_p3c_run.best);
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          if (chosen.includes(c)) S_p3c_run.putInGy(g, c, 'library');
          else if (restBf) { S_p3c_run.moveCard(g, c, 'battlefield', { ctl: me, tapped: true }); }
          else P.hand.push(c);
        }
        S_p3c_run.shuffle(g, P.library);
      });
      return true;
    }
}

export // Murmurs from Beyond: reveal the top three cards; an opponent chooses one for the graveyard, the rest go to hand.
function h_p3c_run_murmurs(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const top = P.library.slice(-3).reverse();
        ctx.ans[fk] = top.map(c => c.uid);
        S_p3c_run.log(g, top.length ? `${P.name} reveals ${top.map(S_p3c_run.nm).join(', ')}.` : `${P.name} has no cards in their library.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is S_p3c_run.Card => !!c);
      const opp = found.length > 1 ? S_p3c_run.anyOpponent(api, ':who') : undefined;
      once('x', () => {
        const chosen = S_p3c_run.oppChoose(api, opp, found, 1, `${srcName}: choose one of the revealed cards. It goes to ${P.name}'s graveyard and the rest to their hand.`, S_p3c_run.best);
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          if (chosen.includes(c)) S_p3c_run.putInGy(g, c, 'library'); else P.hand.push(c);
        }
        // With one revealed card and no opponent to choose, the only card is the chosen one.
        if (!chosen.length && found.length === 1) { P.hand = P.hand.filter(x => x !== found[0]); S_p3c_run.putInGy(g, found[0], 'library'); }
      });
      return true;
    }
}

export // Burning-Rune Demon: you may search for exactly two differently named cards not named Burning-Rune Demon; an opponent chooses one for your hand, the other goes to the graveyard.
function h_p3c_run_burningRune(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      const mk = `may:${key}`;
      if (!(mk in ctx.ans)) {
        ctx.ans[mk] = S_p3c_run.askPlayer<boolean>(api, ':may', { pid: me, kind: 'may', text: `${srcName}: search your library for exactly two cards not named ${srcName} that have different names?` }, () => S_p3c_run.canSearch(g, me) && P.library.filter(c => S_p3c_run.def(c).name !== srcName).length > 0);
      }
      if (!ctx.ans[mk]) return true;
      const fk = `found:${key}`;
      if (!(fk in ctx.ans)) {
        const found = S_p3c_run.searchLib(api, ':s', me, c => S_p3c_run.def(c).name !== srcName, 2, `${srcName}: search your library for exactly two cards not named ${srcName} that have different names.`, true);
        ctx.ans[fk] = found.map(c => c.uid);
        if (found.length) S_p3c_run.log(g, `${P.name} searches their library and reveals ${found.map(S_p3c_run.nm).join(', ')}.`); else S_p3c_run.log(g, `${P.name} searches their library and finds nothing.`);
      }
      const found = (ctx.ans[fk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is S_p3c_run.Card => !!c);
      const opp = found.length > 1 ? S_p3c_run.anyOpponent(api, ':who') : undefined;
      once('x', () => {
        let chosen = S_p3c_run.oppChoose(api, opp, found, 1, `${srcName}: choose one of the revealed cards. It goes to ${P.name}'s hand and the other to their graveyard.`, S_p3c_run.worst);
        if (!chosen.length && found.length === 1) chosen = [found[0]];
        for (const c of found) {
          P.library = P.library.filter(x => x !== c);
          if (chosen.includes(c)) P.hand.push(c); else S_p3c_run.putInGy(g, c, 'library');
        }
        S_p3c_run.shuffle(g, P.library);
      });
      return true;
    }
}

export // Scheming Symmetry: two target players each search for a card, shuffle, put it on top.
function h_p3c_run_scheming(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        for (const pid of S_p3c_run.apnap(g, [...new Set(S_p3c_run.playerTargets(api))])) {
          const p = g.players[pid]; if (p.lost) continue;
          const [c] = S_p3c_run.searchLib(api, `:s${pid}`, pid, () => true, 1, `${srcName}: search your library for a card to put on top.`, false);
          S_p3c_run.shuffle(g, p.library);
          if (c) { p.library = p.library.filter(x => x !== c); p.library.push(c); }
          S_p3c_run.log(g, `${p.name} searches their library, shuffles, and puts a card on top.`);
        }
      });
      return true;
    }
}

export // Palantír of Orthanc: influence counter, scry 2, target opponent may have you draw; otherwise mill X and they lose life.
function h_p3c_run_palantir(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      const src = S_p3c_run.findCard(g, ctx.item.sourceUid);
      once('ctr', () => { if (src) { S_p3c_run.addCounters(g, src, 'influence', 1); S_p3c_run.log(g, `${srcName} gets an influence counter.`); } });
      const sck = `scry:${key}`;
      if (!(sck in ctx.ans)) {
        const top = P.library.slice(-2).reverse();
        if (top.length) {
          const a = S_p3c_run.askPlayer<{ top: number[]; away: number[] }>(api, ':scry', { pid: me, kind: 'scry', cards: top, mode: 'scry', text: `${srcName}: scry 2.` }, () => ({ top: top.map(c => c.uid), away: [] }), true);
          const keep = a.top.map(u => top.find(c => c.uid === u)).filter((c): c is S_p3c_run.Card => !!c);
          const away = top.filter(c => !keep.includes(c));
          for (const c of top) P.library = P.library.filter(x => x !== c);
          P.library.unshift(...away.reverse());
          for (const c of [...keep].reverse()) P.library.push(c);
          S_p3c_run.log(g, `${P.name} scries ${top.length}.`);
        }
        ctx.ans[sck] = true;
      }
      once('x', () => {
        const opp = S_p3c_run.playerTargets(api)[0];
        let give = false;
        if (opp !== undefined && !g.players[opp].lost) {
          give = S_p3c_run.askPlayer<boolean>(api, ':opp', { pid: opp, kind: 'may', text: `${srcName}: have ${P.name} draw a card? If you don't, ${P.name} mills cards equal to the influence counters on ${srcName} and you lose life equal to their total mana value.` },
            () => { const x = src ? (src.counters?.influence ?? 0) : 0; return x <= 1; });
        }
        if (give) { S_p3c_run.draw(g, me, 1); return; }
        const x = src ? (src.counters?.influence ?? 0) : 0;
        const milled = P.library.splice(Math.max(0, P.library.length - x), x).reverse();
        for (const c of milled) S_p3c_run.putInGy(g, c, 'library');
        const mv = milled.reduce((s, c) => s + S_p3c_run.cmc(S_p3c_run.def(c)), 0);
        S_p3c_run.log(g, `${P.name} mills ${milled.length} card${milled.length === 1 ? '' : 's'}${milled.length ? ` (${milled.map(S_p3c_run.nm).join(', ')})` : ''}.`);
        if (opp !== undefined && mv > 0) S_p3c_run.loseLife(g, opp, mv);
      });
      return true;
    }
}

export // Gix, Yawgmoth Praetor: its controller may pay 1 life; if they do, they draw a card.
function h_p3c_run_gix(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        const cr = ctx.item.evCard; if (!cr) return;
        const them = S_p3c_run.ctl(cr); const p = g.players[them]; if (!p || p.lost || p.life < 1) return;
        const yes = S_p3c_run.askPlayer<boolean>(api, ':p', { pid: them, kind: 'may', text: `${srcName}: pay 1 life? If you do, you draw a card.` }, () => p.life > 5);
        if (yes) { S_p3c_run.loseLife(g, them, 1); S_p3c_run.draw(g, them, 1); }
      });
      return true;
    }
}

export // Gix activated: exile top X of target opponent's library; you may play them without paying their mana costs.
function h_p3c_run_gixAct(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        const opp = S_p3c_run.playerTargets(api)[0]; if (opp === undefined) return;
        const x = ctx.item.x ?? 0; const lib = g.players[opp].library;
        const top = lib.splice(Math.max(0, lib.length - x), x);
        for (const c of top) { P.exile.push(c); c.mayPlay = 1e9; c.playBy = me; c.playFree = true; }
        S_p3c_run.log(g, `${P.name} exiles the top ${top.length} card${top.length === 1 ? '' : 's'} of ${g.players[opp].name}'s library.`);
      });
      return true;
    }
}

export function h_ecc_run_selvalaDraw(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev) return true;
      const pw = ev.lki?.p ?? S_ecc_run.power(g, ev);
      const others = S_ecc_run.allBf(g).filter(c => c.uid !== ev.uid && S_ecc_run.isType(c, 'Creature'));
      if (others.some(c => S_ecc_run.power(g, c) >= pw)) return true;
      const pid = ev.owner;
      const yes = ask<boolean>(key, { pid, kind: 'may', text: `Selvala: ${g.players[pid].name} may draw a card.` });
      if (yes) S_ecc_run.draw(g, pid, 1);
      return true;
    }
}

export function h_ecc_run_shatterSky(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('d', () => {
        for (const q of g.players) if (q.battlefield.some(c => S_ecc_run.isType(c, 'Creature') && S_ecc_run.power(g, c) >= 4)) { S_ecc_run.draw(g, q.id, 1); S_ecc_run.log(g, `${q.name} draws a card (Shatter the Sky).`); }
      });
      return true;
    }
}

export function h_ecc_run_slithermuse(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const opps = S_ecc_run.opponents(g, me);
      if (!opps.length) return true;
      const pid = opps.length === 1 ? opps[0].id : ask<number>(key, { pid: me, kind: 'player', players: opps.map(o => o.id), text: `${srcName}: choose an opponent.` });
      const q = g.players[pid];
      const n = q.hand.length - P.hand.length;
      if (n > 0) { S_ecc_run.draw(g, me, n); S_ecc_run.log(g, `${P.name} draws ${n} (Slithermuse).`); }
      return true;
    }
}

export function h_ecc_run_descendantsFury(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const hit = S_ecc_run.allBf(g).filter(c => c.owner === me && S_ecc_run.isType(c, 'Creature') && c.hitVs !== undefined);
      const evs = ((ctx.item as { evCards?: S_ecc_run.Card[] }).evCards ?? (S_ecc_run.evC(ctx) ? [S_ecc_run.evC(ctx)!] : hit)).filter(c => S_ecc_run.findCard(g, c.uid));
      const cands = evs.length ? evs : hit;
      if (!cands.length) return true;
      const yes = ask<boolean>(`${key}:may`, { pid: me, kind: 'may', text: `${srcName}: sacrifice one of those creatures?` });
      if (!yes) return true;
      const uid = cands.length === 1 ? cands[0].uid : ask<number[]>(`${key}:sac`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice one of them.` })[0];
      const sac = cands.find(c => c.uid === uid);
      if (!sac) return true;
      const typ = S_ecc_run.def(sac).sub ?? [];
      S_ecc_run.sacrifice(g, sac);
      const seen: S_ecc_run.Card[] = [];
      let hitC: S_ecc_run.Card | undefined;
      once('r', () => {
        while (P.library.length) {
          const c = P.library.pop()!;
          if (S_ecc_run.isType(c, 'Creature') && typ.some(t => S_ecc_run.isTypeOrSub(S_ecc_run.def(c), t))) { hitC = c; break; }
          seen.push(c);
        }
        if (hitC) { S_ecc_run.enter(g, hitC, me, {}); S_ecc_run.log(g, `${P.name} puts ${S_ecc_run.nm(hitC)} onto the battlefield.`); }
        S_ecc_run.shuffle(g, seen); P.library.unshift(...seen);
      });
      return true;
    }
}

export function h_ecc_run_creamCrop(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev) return true;
      const x = ev.lki?.p ?? S_ecc_run.power(g, ev);
      if (x <= 0) return true;
      const yes = ask<boolean>(`${key}:may`, { pid: me, kind: 'may', text: `${srcName}: look at the top ${x}?` });
      if (!yes) return true;
      const top = S_ecc_run.popTop(P, x);
      if (!top.length) return true;
      const pick = top.length === 1 ? [top[0].uid] : ask<number[]>(`${key}:top`, { pid: me, kind: 'pick', cards: top, min: 1, max: 1, zone: 'library', text: `${srcName}: put one on top.` });
      const keep = top.find(c => c.uid === pick[0]) ?? top[0];
      const rest = top.filter(c => c !== keep);
      once('c', () => { P.library.push(keep); P.library.unshift(...rest); S_ecc_run.log(g, `${P.name} puts ${S_ecc_run.nm(keep)} on top and the rest on the bottom.`); });
      return true;
    }
}

export function h_ecc_run_kindredSummons(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const typ = ctx.item.card?.chosenType ?? S_ecc_run.srcOf(g, ctx)?.chosenType;
      if (!typ) return true;
      const x = P.battlefield.filter(c => S_ecc_run.isType(c, 'Creature') && S_ecc_run.isTypeOrSub(S_ecc_run.def(c), typ)).length;
      const seen: S_ecc_run.Card[] = []; const hits: S_ecc_run.Card[] = [];
      once('k', () => {
        while (P.library.length && hits.length < x) {
          const c = P.library.pop()!;
          if (S_ecc_run.isType(c, 'Creature') && S_ecc_run.isTypeOrSub(S_ecc_run.def(c), typ)) hits.push(c);
          else seen.push(c);
        }
        for (const c of hits) S_ecc_run.enter(g, c, me, {});
        P.library.push(...seen); S_ecc_run.shuffle(g, P.library);
        S_ecc_run.log(g, `${P.name} puts ${hits.map(S_ecc_run.nm).join(', ') || 'no creatures'} onto the battlefield (Kindred Summons).`);
      });
      return true;
    }
}

export function h_ecc_run_risenReef(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      if (!P.library.length) return true;
      const c = P.library[P.library.length - 1];
      const land = S_ecc_run.isType(c, 'Land');
      const put = land && ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put ${S_ecc_run.nm(c)} onto the battlefield tapped?` });
      once('r', () => {
        P.library.pop();
        if (put) S_ecc_run.enter(g, c, me, { tapped: true });
        else P.hand.push(c);
        S_ecc_run.log(g, `${P.name} ${put ? `puts ${S_ecc_run.nm(c)} onto the battlefield tapped` : `puts ${S_ecc_run.nm(c)} into their hand`}.`);
      });
      return true;
    }
}

export function h_ecc_run_auntieOol(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev) return true;
      if (ev.owner === me) { S_ecc_run.draw(g, me, 1); S_ecc_run.log(g, `${P.name} draws a card (Auntie Ool).`); }
      else { S_ecc_run.loseLife(g, ev.owner, 1); S_ecc_run.log(g, `${g.players[ev.owner].name} loses 1 life (Auntie Ool).`); }
      return true;
    }
}

export function h_ecc_run_massacreDraw(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx); if (!ev) return true;
      if ((ev.lki?.t ?? 99) < 1) { S_ecc_run.draw(g, me, 1); S_ecc_run.log(g, `${P.name} draws a card (Massacre Girl).`); }
      return true;
    }
}

export function h_ecc_run_shuffleSelf(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = ctx.item.card;
      if (!c) return true;
      ctx.item.awayTo = 'bottom';
      once('s', () => {
        // After the spell leaves, move it into the library and shuffle.
        const l = S_ecc_run.locate(g, c.uid);
        if (l) {
          const arr = l.p[l.zone === 'graveyard' ? 'graveyard' : l.zone === 'exile' ? 'exile' : l.zone === 'hand' ? 'hand' : 'graveyard'] as S_ecc_run.Card[] | undefined;
          if (arr && Array.isArray(arr)) {
            // Use move to library then shuffle
          }
        }
        const owner = g.players[c.owner];
        for (const z of ['graveyard', 'exile', 'hand', 'battlefield'] as const) {
          if ((owner as any)[z]?.includes?.(c)) (owner as any)[z] = (owner as any)[z].filter((x: S_ecc_run.Card) => x !== c);
        }
        owner.library.push(c);
        S_ecc_run.shuffle(g, owner.library);
        S_ecc_run.log(g, `${S_ecc_run.nm(c)} is shuffled into ${owner.name}'s library.`);
      });
      return true;
    }
}

export function h_ecc_run_burningCuriosity(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const n = ctx.item.blightPaid || ctx.item.kicked ? 3 : 2;
      once('b', () => {
        const cs = S_ecc_run.popTop(P, n);
        for (const c of cs) { P.exile.push(c); c.mayPlay = g.turn + (g.players.filter(q => !q.lost).length); }
        S_ecc_run.log(g, `${P.name} exiles ${cs.map(S_ecc_run.nm).join(', ') || 'nothing'} and may play ${cs.length === 1 ? 'it' : 'them'} until the end of their next turn.`);
      });
      return true;
    }
}

export function h_ecc_run_hoardersGreed(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const rec = (tag: string) => {
        S_ecc_run.loseLife(g, me, 2);
        S_ecc_run.draw(g, me, 2);
        const opp = S_ecc_run.opponents(g, me)[0];
        if (!opp || !P.library.length || !opp.library.length) return;
        const a = P.library[P.library.length - 1];
        const b = opp.library[opp.library.length - 1];
        S_ecc_run.log(g, `Clash: ${P.name} reveals ${S_ecc_run.nm(a)} (${S_ecc_run.cmc(S_ecc_run.def(a))}), ${opp.name} reveals ${S_ecc_run.nm(b)} (${S_ecc_run.cmc(S_ecc_run.def(b))}).`);
        const win = S_ecc_run.cmc(S_ecc_run.def(a)) > S_ecc_run.cmc(S_ecc_run.def(b));
        const botA = ask<boolean>(`${key}:${tag}a`, { pid: me, kind: 'may', text: `Clash: put ${S_ecc_run.nm(a)} on the bottom of your library?` });
        if (botA) { P.library.pop(); P.library.unshift(a); }
        const botB = !opp.human || ask<boolean>(`${key}:${tag}b`, { pid: opp.id, kind: 'may', text: `Clash: put ${S_ecc_run.nm(b)} on the bottom of your library?` });
        // AI opponent: put on bottom if they lost (optional, default yes if lost)
        if (botB || (!opp.human && !win)) {
          if (opp.library[opp.library.length - 1] === b) { opp.library.pop(); opp.library.unshift(b); }
        }
        if (win) rec(tag + 'x');
      };
      rec('c');
      return true;
    }
}

export function h_eoc_run_evendoExile(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const top = S_eoc_run.popTop(P, 1)[0];
      if (!top) return true;
      const src = S_eoc_run.srcOf(g, ctx);
      P.exile.push(top); top.exBy = src?.uid; top.mayPlay = g.turn;
      P.sacNontokenT = g.turn;
      S_eoc_run.log(g, `${srcName} exiles ${S_eoc_run.nm(top)}.`);
      return true;
    }
}

export function h_eoc_run_gitrogSac(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_eoc_run.srcOf(g, ctx); if (!src) return true;
      const lands = P.battlefield.filter(c => S_eoc_run.isType(c, 'Land'));
      const payLand = lands.length > 0 && ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: sacrifice a land? If you don't, sacrifice ${S_eoc_run.nm(src)}.` });
      if (payLand) {
        const u = lands.length === 1 ? lands[0].uid : ask<number[]>(key + ':l', { pid: me, kind: 'pick', cards: lands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a land.` })[0];
        const c = lands.find(x => x.uid === u) ?? lands[0];
        S_eoc_run.sacrifice(g, c);
      } else S_eoc_run.sacrifice(g, src);
      return true;
    }
}

export function h_eoc_run_escapeWilds(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const top = S_eoc_run.popTop(P, 5);
      once('e', () => {
        for (const c of top) { P.exile.push(c); c.mayPlay = g.turn + 1; c.playBy = me; S_eoc_run.log(g, `${P.name} exiles ${S_eoc_run.nm(c)}.`); }
      });
      return true;
    }
}

export function h_eoc_run_braids(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const types = ['Artifact', 'Creature', 'Enchantment', 'Land', 'Planeswalker'] as const;
      const cands = P.battlefield.filter(c => types.some(t => S_eoc_run.isType(c, t)));
      if (!cands.length || !ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: sacrifice an artifact, creature, enchantment, land, or planeswalker?` })) return true;
      const u = cands.length === 1 ? cands[0].uid : ask<number[]>(key + ':s', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a permanent.` })[0];
      const c = cands.find(x => x.uid === u) ?? cands[0];
      const shared = types.filter(t => S_eoc_run.isType(c, t));
      S_eoc_run.sacrifice(g, c);
      for (const o of S_eoc_run.opponents(g, me)) {
        const opts = o.battlefield.filter(x => shared.some(t => S_eoc_run.isType(x, t)));
        const yes = opts.length > 0 && ask<boolean>(`${key}:o${o.id}`, { pid: o.id, kind: 'may', text: `${srcName}: sacrifice a permanent that shares a type with ${S_eoc_run.nm(c)}? If you don't, you lose 2 life and ${P.name} draws a card.` });
        if (yes) {
          const ou = opts.length === 1 ? opts[0].uid : ask<number[]>(`${key}:op${o.id}`, { pid: o.id, kind: 'pick', cards: opts, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a permanent.` })[0];
          S_eoc_run.sacrifice(g, opts.find(x => x.uid === ou) ?? opts[0]);
        } else { S_eoc_run.loseLife(g, o.id, 2); S_eoc_run.draw(g, me, 1); S_eoc_run.log(g, `${o.name} loses 2 life and ${P.name} draws a card.`); }
      }
      return true;
    }
}

export function h_eoc_run_myriadLand(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      S_eoc_run.emit(g, 'searchLib', { player: me });
      const basics = S_eoc_run.p4bSearchPool(g, me, me, P.library.filter(c => S_eoc_run.def(c).basic && S_eoc_run.isType(c, 'Land')), ctx.ans, key);
      if (!basics.length) { S_eoc_run.shuffle(g, P.library); return true; }
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: basics, min: 0, max: 2, zone: 'library', text: `${srcName}: up to two basic lands that share a land type.` });
      const cs = pick.map(u => basics.find(c => c.uid === u)).filter((x): x is S_eoc_run.Card => !!x);
      const share = (a: S_eoc_run.Card, b: S_eoc_run.Card) => (S_eoc_run.def(a).sub ?? []).some(s => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].includes(s) && S_eoc_run.def(b).sub?.includes(s));
      if (cs.length === 2 && !share(cs[0], cs[1])) { cs.pop(); }
      for (const c of cs) { P.library = P.library.filter(x => x !== c); S_eoc_run.enter(g, c, me, { tapped: true }); }
      S_eoc_run.shuffle(g, P.library);
      if (cs.length) S_eoc_run.log(g, `${P.name} puts ${cs.map(S_eoc_run.nm).join(' and ')} onto the battlefield tapped.`);
      return true;
    }
}

export function h_eoc_run_bontuSac(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_eoc_run.srcOf(g, ctx);
      const cands = P.battlefield.filter(c => c !== src);
      const pick = cands.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'battlefield', text: `${srcName}: sacrifice any number of other permanents, then draw that many cards.` }) : [];
      let n = 0;
      for (const u of pick) { const c = cands.find(x => x.uid === u); if (c) { S_eoc_run.sacrifice(g, c); n++; } }
      if (n) S_eoc_run.draw(g, me, n);
      return true;
    }
}

export function h_eoc_run_bontuLib(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_eoc_run.evC(ctx) ?? S_eoc_run.locate(g, ctx.item.sourceUid)?.c;
      if (!ev) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put her into her owner's library third from the top?` })) return true;
      const loc = S_eoc_run.locate(g, ev.uid); if (!loc) return true;
      const owner = ev.realOwner ?? ev.owner;
      S_eoc_run.moveCard(g, ev, 'library' as never, { quiet: true } as never);
      const L = g.players[owner].library;
      const i = L.indexOf(ev);
      if (i >= 0) { L.splice(i, 1); L.splice(Math.max(0, L.length - 2), 0, ev); }
      else L.splice(Math.max(0, L.length - 2), 0, ev);
      S_eoc_run.log(g, `${S_eoc_run.nm(ev)} is put into ${g.players[owner].name}'s library third from the top.`);
      return true;
    }
}

export function h_eoc_run_alibou(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const atk = S_eoc_run.allBf(g).filter(c => c.attacking !== undefined && S_eoc_run.ctl(c) === me && S_eoc_run.isType(c, 'Artifact') && S_eoc_run.isType(c, 'Creature'));
      if (!atk.length) return true;
      const x = P.battlefield.filter(c => S_eoc_run.isType(c, 'Artifact') && c.tapped).length;
      if (x <= 0) return true;
      const t = S_eoc_run.tgt(g, ctx); const pl = S_eoc_run.tgtPl(ctx);
      S_eoc_run.dealDamage(g, ctx.item.sourceId, S_eoc_run.srcOf(g, ctx), t ? { card: t } : { player: pl }, x);
      // scry x: left as a scry effect if the engine supports pushing scry
      ctx.item.effects = [...(ctx.item.effects ?? []), { op: 'scry', n: x, pl: 'you' } as never];
      S_eoc_run.log(g, `${srcName} deals ${x} damage and its controller scries ${x}.`);
      return true;
    }
}

export function h_fdc_run_clifftop(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const taken: S_fdc_run.Card[] = [];
        let land: S_fdc_run.Card | undefined;
        while (P.library.length) {
          const c = P.library.pop()!;
          if (S_fdc_run.isType(c, 'Land')) { land = c; break; }
          taken.push(c);
        }
        if (land) { S_fdc_run.enter(g, land, me, { tapped: true }); S_fdc_run.log(g, `${srcName} puts ${S_fdc_run.nm(land)} onto the battlefield tapped.`); }
        if (taken.length) { S_fdc_run.shuffle(g, taken); P.library.unshift(...taken); S_fdc_run.log(g, `${taken.length} card${taken.length === 1 ? '' : 's'} go on the bottom.`); }
      });
      return true;
    }
}

export function h_fdc_run_atlasDraw(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const names = new Map<string, number>();
      for (const c of P.battlefield.filter(x => S_fdc_run.isType(x, 'Land'))) names.set(S_fdc_run.def(c).name, (names.get(S_fdc_run.def(c).name) ?? 0) + 1);
      if (![...names.values()].some(n => n >= 3)) { S_fdc_run.log(g, `${srcName}: you don't control three lands with the same name.`); return true; }
      once('x', () => { S_fdc_run.draw(g, me, 1); });
      return true;
    }
}

export function h_fdc_run_lootExplore(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const top = S_fdc_run.popTop(P, 6);
        const lands = P.battlefield.filter(c => S_fdc_run.isType(c, 'Land')).length;
        const opts = top.filter(c => S_fdc_run.isType(c, 'Creature') && S_fdc_run.cmc(S_fdc_run.def(c)) <= lands);
        let hit: S_fdc_run.Card | undefined;
        if (opts.length && ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put a creature with mana value ≤ ${lands} onto the battlefield?` })) {
          const a = opts.length === 1 ? [opts[0].uid] : ask<number[]>(key + ':c', { pid: me, kind: 'pick', cards: opts, min: 1, max: 1, zone: 'library', text: `${srcName}: choose a creature.` });
          hit = opts.find(c => c.uid === a[0]);
        }
        if (hit) { S_fdc_run.enter(g, hit, me, {}); S_fdc_run.log(g, `${srcName} puts ${S_fdc_run.nm(hit)} onto the battlefield.`); }
        const rest = top.filter(c => c !== hit);
        S_fdc_run.shuffle(g, rest);
        P.library.unshift(...rest);
      });
      return true;
    }
}

export function h_fdc_run_outpostChoose(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const pick = ask<string>(key, { pid: me, kind: 'color', options: ['Khans', 'Dragons'], text: `${srcName}: choose Khans or Dragons.` });
      const src = ctx.item.card;
      once('x', () => {
        if (!src) return;
        src.chosenType = pick.startsWith('D') ? 'Dragons' : 'Khans';
        S_fdc_run.log(g, `${P.name} chooses ${src.chosenType} for ${S_fdc_run.nm(src)}.`);
      });
      return true;
    }
}

export function h_fdc_run_parapet(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src) return true;
      const used = src.parapetUsed ?? [];
      if (used.length >= 3 && used[0] === g.turn) { /* all chosen this turn */ return true; }
      if (used[0] !== g.turn) src.parapetUsed = [g.turn];
      const done = (src.parapetUsed ?? []).slice(1);
      const options = ['Destroy an artifact', '4 damage to each other opponent', 'Exile the top card, you may play it'].filter((_, i) => !done.includes(i));
      if (!options.length) return true;
      const pick = ask<string>(key, { pid: me, kind: 'color', options, text: `${srcName}: choose a mode that hasn't been chosen this turn.` });
      const idx = options.indexOf(pick);
      const real = ['Destroy an artifact', '4 damage to each other opponent', 'Exile the top card, you may play it'].indexOf(pick);
      once('x', () => {
        (src.parapetUsed ??= [g.turn]).push(real);
        const vs = ctx.item.event?.vs ?? ctx.item.event?.player;
        if (real === 0 && vs !== undefined) {
          const arts = g.players[vs].battlefield.filter(c => S_fdc_run.isType(c, 'Artifact'));
          if (arts.length) {
            const a = arts.length === 1 ? [arts[0].uid] : ask<number[]>(key + ':a', { pid: me, kind: 'pick', cards: arts, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: destroy an artifact that opponent controls.` });
            const c = arts.find(x => x.uid === a[0]);
            if (c) { S_fdc_run.destroy(g, c); }
          }
        } else if (real === 1 && vs !== undefined) {
          for (const o of S_fdc_run.opponents(g, me)) if (o.id !== vs) S_fdc_run.dealDamage(g, src.id, src, { player: o.id }, 4);
        } else if (real === 2) {
          const c = P.library.pop();
          if (c) { P.exile.push(c); c.mayPlay = g.turn; S_fdc_run.log(g, `${srcName} exiles ${S_fdc_run.nm(c)}; ${P.name} may play it this turn.`); }
        }
        void idx;
      });
      return true;
    }
}

export function h_fdc_run_edwII(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const n = P.hand.length;
      if (!n) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: P.hand, min: 0, max: n, zone: 'hand', text: `${srcName}: discard any number of cards, then draw that many.` });
      once('x', () => {
        const sel = P.hand.filter(c => a.includes(c.uid));
        for (const c of sel) { S_fdc_run.discardCard(g, c); }
        if (sel.length) S_fdc_run.draw(g, me, sel.length);
      });
      return true;
    }
}

export function h_fdc_run_thickest(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const creats = S_fdc_run.allBf(g).filter(c => S_fdc_run.isType(c, 'Creature'));
      if (!creats.length) return true;
      const mx = Math.max(...creats.map(c => S_fdc_run.power(g, c)));
      if (!P.battlefield.some(c => S_fdc_run.isType(c, 'Creature') && S_fdc_run.power(g, c) === mx)) return true;
      once('x', () => { S_fdc_run.draw(g, me, 2); });
      return true;
    }
}

export function h_fdc_run_vanguardSurveil(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      if (P.vanguardGainT === g.turn) return true;
      once('x', () => {
        P.vanguardGainT = g.turn;
        if (!P.library.length) return;
        const c = P.library.pop()!;
        const mill = ask<boolean>(key + ':s', { pid: me, kind: 'may', text: `${srcName}: put ${S_fdc_run.nm(c)} into your graveyard? (surveil 1)` });
        if (mill) S_fdc_run.putInGy(g, c, 'library'); else P.library.push(c);
      });
      return true;
    }
}

export function h_fdc_run_outpostKhans(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src || src.chosenType !== 'Khans') return true;
      once('x', () => {
        const c = P.library.pop();
        if (!c) return;
        P.exile.push(c); c.mayPlay = g.turn; c.exBy = src.uid;
        S_fdc_run.log(g, `${srcName} (Khans) exiles ${S_fdc_run.nm(c)}; ${P.name} may play it this turn.`);
      });
      return true;
    }
}

export function h_fdc_run_outpostDragons(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src || src.chosenType !== 'Dragons') return true;
      const t = ctx.item.targets?.[0];
      once('x', () => {
        if (t?.card !== undefined) { const c = S_fdc_run.findCard(g, t.card); if (c) S_fdc_run.dealDamage(g, src.id, src, { card: c }, 1); }
        else if (t?.player !== undefined) S_fdc_run.dealDamage(g, src.id, src, { player: t.player }, 1);
        else {
          const opps = S_fdc_run.opponents(g, me);
          if (opps.length) S_fdc_run.dealDamage(g, src.id, src, { player: opps[0].id }, 1);
        }
      });
      return true;
    }
}

export function h_fic_run_caitSlots(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx);
      once('cs', () => {
        // scry 1
        if (P.library.length) {
          const top = P.library[P.library.length - 1];
          const keep = ask<boolean>(key + ':scry', { pid: me, kind: 'may', text: `Scry 1: keep ${S_fic_run.nm(top)} on top? (No = put it on the bottom.)` });
          if (!keep) { P.library.pop(); P.library.unshift(top); }
        }
        const c = P.library.pop();
        if (c) {
          P.exile.push(c); c.mayPlay = g.turn;
          const mv = S_fic_run.cmc(S_fic_run.def(c));
          if (t && mv) { t.pp = (t.pp ?? 0) + mv; S_fic_run.log(g, `${S_fic_run.nm(t)} gets +${mv}/+0 until end of turn.`); }
          S_fic_run.log(g, `${P.name} exiles ${S_fic_run.nm(c)} and may play it this turn.`);
        }
      });
      return true;
    }
}

export function h_fic_run_coinFate(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      // two creature cards already exiled as cost; find the two most recently exiled creature cards by this
      once('cf', () => {
        const ex = P.exile.filter(c => S_fic_run.isType(c, 'Creature')).slice(-2);
        if (ex.length < 2) { (P as { monarch?: boolean }); g.monarch = me; return; }
        const opp = S_fic_run.opponents(g, me)[0];
        const pick = opp ? ask<number[]>(key, { pid: opp.id, kind: 'pick', cards: ex, min: 1, max: 1, zone: 'exile', text: 'Choose one card to put on the bottom; the other returns tapped.' }) : [ex[0].uid];
        const bottom = ex.find(c => pick.includes(c.uid)) ?? ex[0];
        const ret = ex.find(c => c !== bottom) ?? ex[1];
        P.exile = P.exile.filter(x => x !== bottom && x !== ret);
        P.library.unshift(bottom);
        S_fic_run.enter(g, ret, me, { tapped: true });
        g.monarch = me;
        S_fic_run.log(g, `${P.name} returns ${S_fic_run.nm(ret)} and becomes the monarch.`);
      });
      return true;
    }
}

export function h_fic_run_combustible(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const pid = S_fic_run.tgtPl(ctx) ?? S_fic_run.opponents(g, me)[0]?.id; if (pid === undefined) return true;
      const yes = ask<boolean>(key, { pid, kind: 'may', text: `${g.players[pid].name}: have ${P.name} draw three cards? (No: they mill three and ${srcName} deals damage.)` });
      once('cg', () => {
        if (yes) S_fic_run.draw(g, me, 3);
        else {
          const milled = S_fic_run.popTop(P, S_fic_run.millCount(g, me, 3)); for (const c of milled) S_fic_run.putInGy(g, c, 'library');
          const dmg = milled.reduce((s, c) => s + S_fic_run.cmc(S_fic_run.def(c)), 0);
          if (src) S_fic_run.dealDamage(g, (src)?.id ?? ctx.item.sourceId, src, { player: pid }, dmg);
          S_fic_run.log(g, `${P.name} mills ${milled.map(S_fic_run.nm).join(', ')}; ${srcName} deals ${dmg} damage.`);
        }
      });
      return true;
    }
}

export function h_fic_run_demoField(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const land = S_fic_run.tgt(g, ctx);
      once('df', () => {
        if (land) S_fic_run.moveCard(g, land, 'graveyard');
        const searchBasic = (pid: number) => {
          const q = g.players[pid];
          S_fic_run.emit(g, 'searchLib', { player: pid });
          const basics = q.library.filter(c => S_fic_run.isType(c, 'Land') && ((S_fic_run.def(c).sub ?? []).includes('Basic') || ['Plains','Island','Swamp','Mountain','Forest'].includes(S_fic_run.def(c).name)));
          const ok = q.library.filter(c => S_fic_run.isType(c, 'Land') && ((S_fic_run.def(c).sub ?? []).some(s => ['Plains','Island','Swamp','Mountain','Forest','Wastes'].includes(s)) || S_fic_run.def(c).types.includes('Basic') || (S_fic_run.def(c).name && ['Plains','Island','Swamp','Mountain','Forest'].includes(S_fic_run.def(c).name))));
          const pool = S_fic_run.p4bSearchPool(g, pid, pid, ok.length ? ok : q.library.filter(c => S_fic_run.isType(c, 'Land') && (S_fic_run.def(c).sub ?? []).includes('Basic')), ctx.ans, key + ':s' + pid);
          if (!pool.length) { S_fic_run.shuffle(g, q.library); return; }
          const yes = ask<boolean>(key + ':s' + pid, { pid, kind: 'may', text: 'Search for a basic land and put it onto the battlefield?' });
          if (!yes) { S_fic_run.shuffle(g, q.library); return; }
          const pick = ask<number[]>(key + ':l' + pid, { pid, kind: 'pick', cards: pool, min: 1, max: 1, zone: 'library', text: 'Put a basic land onto the battlefield.' });
          const c = pool.find(x => pick.includes(x.uid));
          if (c) { q.library = q.library.filter(x => x !== c); S_fic_run.enter(g, c, pid, {}); }
          S_fic_run.shuffle(g, q.library);
        };
        if (land) searchBasic(land.owner);
        searchBasic(me);
      });
      return true;
    }
}

export function h_fic_run_explorerScope(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('exs', () => {
        const c = P.library[P.library.length - 1]; if (!c) return;
        S_fic_run.log(g, `${P.name} looks at ${S_fic_run.nm(c)}.`);
        if (S_fic_run.isType(c, 'Land')) {
          const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Put ${S_fic_run.nm(c)} onto the battlefield tapped?` });
          if (yes) { P.library.pop(); S_fic_run.enter(g, c, me, { tapped: true }); }
        }
      });
      return true;
    }
}

export function h_fic_run_furiousRise(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('fu', () => {
        const c = P.library.pop(); if (!c) return;
        P.exile.push(c); c.mayPlay = g.turn; c.exBy = src?.uid;
        // only until you exile another with this
        for (const x of P.exile) if (x !== c && x.exBy === src?.uid) delete x.mayPlay;
        S_fic_run.log(g, `${P.name} exiles ${S_fic_run.nm(c)} and may play it until they exile another card with ${srcName}.`);
      });
      return true;
    }
}

export function h_fic_run_keyDraw(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Pay {2} to draw a card?' });
      if (yes && S_fic_run.pay(g, P, { generic: 2 })) once('kd', () => S_fic_run.draw(g, me, 1));
      return true;
    }
}

export function h_fic_run_lockeMug(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('lm', () => {
        let land = false; const milled: S_fic_run.Card[] = [];
        for (const p of g.players) for (let mi = 0; mi < S_fic_run.millCount(g, p.id, 1); mi++) { const c = p.library.pop(); if (c) { S_fic_run.putInGy(g, c, 'library'); milled.push(c); if (S_fic_run.isType(c, 'Land')) land = true; } }
        if (land) S_fic_run.createToken(g, me, S_fic_run.TREASURE);
        for (const c of milled) { c.mayPlay = g.turn; }
        S_fic_run.log(g, `${P.name} mills and may cast a spell from among those cards this turn.`);
      });
      return true;
    }
}

export function h_fic_run_hojoDraw(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{ once('hd', () => S_fic_run.draw(g, me, 1)); return true; }
}

export function h_fic_run_rampantSearch(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const x = S_fic_run.evC(ctx)?.lki?.p ?? (src ? S_fic_run.power(g, src) : 0);
      S_fic_run.emit(g, 'searchLib', { player: me });
      const basics = S_fic_run.p4bSearchPool(g, me, me, P.library.filter(c => S_fic_run.isType(c, 'Land') && (['Plains','Island','Swamp','Mountain','Forest','Wastes'].includes(S_fic_run.def(c).name) || (S_fic_run.def(c).sub ?? []).some(s => ['Plains','Island','Swamp','Mountain','Forest'].includes(s)))), ctx.ans, key);
      const pick = basics.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: basics, min: 0, max: Math.min(x, basics.length), zone: 'library', text: `Put up to ${x} basic lands onto the battlefield.` }) : [];
      once('rj', () => { for (const c of basics.filter(x => pick.includes(x.uid))) { P.library = P.library.filter(y => y !== c); S_fic_run.enter(g, c, me, {}); } S_fic_run.shuffle(g, P.library); });
      return true;
    }
}

export function h_fic_run_scholarPlains(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const perms = P.battlefield.filter(c => S_fic_run.kindsOn(c).length);
      if (!perms.length) return true;
      const pickP = ask<number[]>(key, { pid: me, kind: 'pick', cards: perms, min: 1, max: 1, zone: 'battlefield', text: 'Remove a counter from a permanent you control.' });
      const host = perms.find(x => pickP.includes(x.uid)); if (!host) return true;
      const k0 = S_fic_run.kindsOn(host)[0];
      S_fic_run.emit(g, 'searchLib', { player: me });
      const plains = S_fic_run.p4bSearchPool(g, me, me, P.library.filter(c => S_fic_run.def(c).name === 'Plains' || (S_fic_run.def(c).sub ?? []).includes('Plains')), ctx.ans, key);
      once('sp', () => {
        S_fic_run.addCounters(g, host, k0, -1);
        if (!plains.length) { S_fic_run.shuffle(g, P.library); return; }
        const c = plains[0];
        const moreLands = S_fic_run.opponents(g, me).some(o => o.battlefield.filter(x => S_fic_run.isType(x, 'Land')).length > P.battlefield.filter(x => S_fic_run.isType(x, 'Land')).length);
        if (moreLands) {
          const yes = ask<boolean>(key + ':bf', { pid: me, kind: 'may', text: `Put ${S_fic_run.nm(c)} onto the battlefield tapped?` });
          if (yes) { P.library = P.library.filter(x => x !== c); S_fic_run.enter(g, c, me, { tapped: true }); S_fic_run.shuffle(g, P.library); return; }
        }
        P.library = P.library.filter(x => x !== c); P.hand.push(c); S_fic_run.shuffle(g, P.library);
        S_fic_run.log(g, `${P.name} puts ${S_fic_run.nm(c)} into their hand.`);
      });
      return true;
    }
}

export function h_fic_run_snort(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('sn', () => {
        const discarded: number[] = [];
        for (const p of g.players) if (!p.lost) {
          const yes = !p.hand.length ? false : ask<boolean>(key + ':' + p.id, { pid: p.id, kind: 'may', text: 'Discard your hand and draw five cards?' });
          if (yes) { const nH = p.hand.length; for (const c of [...p.hand]) { p.hand = p.hand.filter(x => x !== c); S_fic_run.putInGy(g, c, 'hand'); } S_fic_run.draw(g, p.id, 5); discarded.push(p.id); }
        }
        for (const pid of discarded) if (pid !== me) S_fic_run.dealDamage(g, (src ?? { id: ctx.item.sourceId } as S_fic_run.Card)?.id ?? ctx.item.sourceId, src ?? { id: ctx.item.sourceId } as S_fic_run.Card, { player: pid }, 5);
      });
      return true;
    }
}

export function h_fic_run_kujataFire(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!P.hand.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: P.hand, min: 1, max: 1, zone: 'hand', text: 'Discard a card, then draw two cards.' });
      once('kj', () => {
        const c = P.hand.find(x => pick.includes(x.uid)); if (!c) return;
        P.hand = P.hand.filter(x => x !== c); S_fic_run.putInGy(g, c, 'hand');
        S_fic_run.draw(g, me, 2);
        const mv = S_fic_run.cmc(S_fic_run.def(c));
        if (src && mv) for (const o of S_fic_run.opponents(g, me)) S_fic_run.dealDamage(g, (src)?.id ?? ctx.item.sourceId, src, { player: o.id }, mv);
      });
      return true;
    }
}

export function h_fic_run_yunaPilgrim(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const cr = P.battlefield.filter(c => S_fic_run.isType(c, 'Creature'));
      if (!cr.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: cr, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a creature.' });
      const c = cr.find(x => pick.includes(x.uid)); if (!c) return true;
      once('yp', () => {
        S_fic_run.sacrifice(g, c); S_fic_run.draw(g, me, 1);
        const hand = P.hand.filter(x => S_fic_run.isType(x, 'Creature') || S_fic_run.isType(x, 'Land'));
        const put = hand.length ? ask<number[]>(key + ':put', { pid: me, kind: 'pick', cards: hand, min: 0, max: Math.min(2, hand.length), zone: 'hand', text: 'You may put a creature card and/or a land card from your hand onto the battlefield.' }) : [];
        const chosen = hand.filter(x => put.includes(x.uid));
        const cre = chosen.find(x => S_fic_run.isType(x, 'Creature')); const land = chosen.find(x => S_fic_run.isType(x, 'Land') && x !== cre);
        for (const x of [cre, land]) if (x) { P.hand = P.hand.filter(y => y !== x); S_fic_run.enter(g, x, me, {}); }
      });
      return true;
    }
}

export function h_fic_run_yunaWhistle(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx);
      once('yw', () => {
        const revealed: S_fic_run.Card[] = []; let hit: S_fic_run.Card | undefined;
        while (P.library.length) { const c = P.library.pop()!; revealed.push(c); if (S_fic_run.isType(c, 'Creature')) { hit = c; break; } }
        if (hit) { P.hand.push(hit); const rest = revealed.filter(x => x !== hit); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } P.library.unshift(...rest);
          if (t) S_fic_run.addCounters(g, t, '+1/+1', S_fic_run.cmc(S_fic_run.def(hit)));
        } else { for (let i = revealed.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [revealed[i], revealed[j]] = [revealed[j], revealed[i]]; } P.library.unshift(...revealed); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_skyhunter(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('sk', () => {
        const top = S_soc_leftovers_run.popTop(P, 6);
        const ok = top.filter(c => S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(c)).includes('Aura') || S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(c)).includes('Equipment'));
        const pick = ok.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: ok, min: 0, max: 1, zone: 'library', text: 'Put an Aura or Equipment onto the battlefield?' }) : [];
        const chosen = ok.find(c => pick.includes(c.uid));
        const rest = top.filter(c => c !== chosen);
        if (chosen) {
          S_soc_leftovers_run.enter(g, chosen, me);
          if (S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(chosen)).includes('Equipment')) {
            const cr = P.battlefield.filter(x => S_soc_leftovers_run.isType(x, 'Creature'));
            if (cr.length) {
              const a = ask<number[]>(key + ':eq', { pid: me, kind: 'pick', cards: cr, min: 0, max: 1, zone: 'battlefield', text: `Attach ${S_soc_leftovers_run.nm(chosen)} to a creature you control?` });
              const host = cr.find(x => a.includes(x.uid));
              if (host) { chosen.attachedTo = host.uid; S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(chosen)} attaches to ${S_soc_leftovers_run.nm(host)}.`); }
            }
          }
        }
        S_soc_leftovers_run.bottomRandom(P, rest);
        S_soc_leftovers_run.log(g, `${P.name} looks at the top six cards.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_songbirds(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('sb', () => {
        const seen: S_soc_leftovers_run.Card[] = []; let hit: S_soc_leftovers_run.Card | undefined;
        while (P.library.length) { const c = P.library.pop()!; if (S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(c)).includes('Aura')) { hit = c; break; } seen.push(c); }
        if (hit) {
          const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Put ${S_soc_leftovers_run.nm(hit)} onto the battlefield? If you don't, put it into your hand.` });
          if (yes) S_soc_leftovers_run.enter(g, hit, me); else P.hand.push(hit);
        }
        S_soc_leftovers_run.bottomRandom(P, seen);
      });
      return true;
    }
}

export function h_soc_leftovers_run_keenDuelist(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const opp = ctx.item.targets?.[0]?.player;
      if (opp === undefined) return true;
      once('kd', () => {
        const a = P.library.pop(); const b = g.players[opp].library.pop();
        if (a) { S_soc_leftovers_run.log(g, `${P.name} reveals ${S_soc_leftovers_run.nm(a)}.`); S_soc_leftovers_run.loseLife(g, me, b ? S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(b)) : 0); P.hand.push(a); }
        if (b) { S_soc_leftovers_run.log(g, `${g.players[opp].name} reveals ${S_soc_leftovers_run.nm(b)}.`); S_soc_leftovers_run.loseLife(g, opp, a ? S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(a)) : 0); g.players[opp].hand.push(b); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_warRoom(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const n = P.identity.length || 1;
      once('wroom', () => { S_soc_leftovers_run.loseLife(g, me, n); S_soc_leftovers_run.draw(g, me, 1); S_soc_leftovers_run.log(g, `${P.name} pays ${n} life and draws a card.`); });
      return true;
    }
}

export function h_soc_leftovers_run_hatefulEidolon(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); if (!ev) return true;
      const n = ev.lki ? 0 : 0;
      // count auras that were attached; we may only have current state. Approximate from event amount or 1.
      const k = Math.max(1, ctx.item.event?.amount ?? 1);
      once('he', () => { S_soc_leftovers_run.draw(g, me, k); });
      void n;
      return true;
    }
}

export function h_soc_leftovers_run_creativeTech(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('ct', () => {
        S_soc_leftovers_run.shuffle(g, P.library);
        const seen: S_soc_leftovers_run.Card[] = []; let hit: S_soc_leftovers_run.Card | undefined;
        while (P.library.length) { const c = P.library.pop()!; if (!S_soc_leftovers_run.isType(c, 'Land')) { hit = c; break; } seen.push(c); }
        if (hit) { P.exile.push(hit); hit.mayFree = g.turn; hit.mayPlay = g.turn; S_soc_leftovers_run.log(g, `${P.name} exiles ${S_soc_leftovers_run.nm(hit)} and may cast it without paying its mana cost.`); }
        S_soc_leftovers_run.bottomRandom(P, seen);
      });
      return true;
    }
}

export function h_soc_leftovers_run_danceCalamity(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('dc', () => {
        S_soc_leftovers_run.shuffle(g, P.library);
        const ex: S_soc_leftovers_run.Card[] = [];
        while (P.library.length) {
          const yes = ask<boolean>(key + ':' + ex.length, { pid: me, kind: 'may', text: `Exile the top card? (total MV so far ${ex.reduce((s, c) => s + S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)), 0)})` });
          if (!yes) break;
          const c = P.library.pop()!; P.exile.push(c); ex.push(c);
        }
        const mv = ex.reduce((s, c) => s + S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)), 0);
        if (mv <= 13) for (const c of ex) { c.mayFree = g.turn; c.mayPlay = g.turn; }
        S_soc_leftovers_run.log(g, `${P.name} exiles ${ex.length} card(s) (MV ${mv}).`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_priestFG(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('pfg', () => {
        for (const q of S_soc_leftovers_run.alive(g)) {
          const yes = q.id === me ? false : true;
          if (!yes) continue;
          S_soc_leftovers_run.loseLife(g, q.id, 2);
          const cr = q.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature'));
          if (cr.length) {
            const a = cr.length === 1 ? [cr[0].uid] : ask<number[]>(key + ':' + q.id, { pid: q.id, kind: 'pick', cards: cr, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a creature.' });
            const c = cr.find(x => a.includes(x.uid)); if (c) S_soc_leftovers_run.sacrifice(g, c);
          }
        }
        S_soc_leftovers_run.poolAdd(P, ['B', 'B'], src ?? ctx.item.card); S_soc_leftovers_run.draw(g, me, 1);
      });
      return true;
    }
}

export function h_soc_leftovers_run_fatefulTempest(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('ft', () => {
        let past = 0, present = 0;
        for (const q of S_soc_leftovers_run.alive(g)) {
          const pastVote = ask<boolean>(key + ':' + q.id, { pid: q.id, kind: 'may', text: 'Vote past? (No = present)' });
          if (pastVote) past++; else present++;
        }
        const milled: S_soc_leftovers_run.Card[] = [];
        for (let i = 0; i < S_soc_leftovers_run.millCount(g, me, past); i++) { const c = P.library.pop(); if (c) { S_soc_leftovers_run.putInGy(g, c, 'library'); milled.push(c); } }
        const dmg = milled.reduce((s, c) => s + S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)), 0);
        for (const o of S_soc_leftovers_run.opponents(g, me)) S_soc_leftovers_run.dealDamage(g, ctx.item.sourceId, src, { player: o.id }, dmg);
        for (let i = 0; i < present; i++) { const c = P.library.pop(); if (c) { c.mayPlay = g.turn + S_soc_leftovers_run.alive(g).length; P.exile.push(c); } }
      });
      return true;
    }
}

export function h_soc_leftovers_run_claimJumper(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('cj', () => {
        const more = () => S_soc_leftovers_run.opponents(g, me).some(o => o.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Land')).length > P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Land')).length);
        let searched = false;
        if (more()) S_soc_leftovers_run.emit(g, 'searchLib', { player: me });
        let p4bN = 0;
        const findPlains = () => {
          const c = S_soc_leftovers_run.p4bSearchPool(g, me, me, P.library, ctx.ans, key + ':cj' + (p4bN++)).find(x => S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(x)).includes('Plains') || S_soc_leftovers_run.def(x).name === 'Plains');
          if (c) { P.library = P.library.filter(x => x !== c); S_soc_leftovers_run.enter(g, c, me, { tapped: true }); searched = true; }
        };
        if (more()) { const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Search for a Plains and put it onto the battlefield tapped?' }); if (yes) findPlains(); }
        if (more()) { const yes = ask<boolean>(key + ':2', { pid: me, kind: 'may', text: 'Repeat: search for another Plains?' }); if (yes) findPlains(); }
        if (searched) S_soc_leftovers_run.shuffle(g, P.library);
      });
      return true;
    }
}

export function h_soc_leftovers_run_cmdInsight(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const pid = ctx.item.targets?.[0]?.player ?? me;
      const q = g.players[pid];
      const n = S_soc_leftovers_run.evX(ctx) + (q.commanderCasts ?? 0);
      once('ci2', () => { S_soc_leftovers_run.draw(g, pid, n); S_soc_leftovers_run.log(g, `${q.name} draws ${n} cards.`); });
      return true;
    }
}

export function h_soc_leftovers_run_animistAwake(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('aa2', () => {
        const x = S_soc_leftovers_run.evX(ctx); const top = S_soc_leftovers_run.popTop(P, x);
        const lands = top.filter(c => S_soc_leftovers_run.isType(c, 'Land')); const rest = top.filter(c => !lands.includes(c));
        for (const c of lands) S_soc_leftovers_run.enter(g, c, me, { tapped: true });
        ctx.created.push(...lands);
        S_soc_leftovers_run.bottomRandom(P, rest);
      });
      return true;
    }
}

export function h_soc_leftovers_run_animistMastery(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const n = P.graveyard.filter(c => S_soc_leftovers_run.isType(c, 'Instant') || S_soc_leftovers_run.isType(c, 'Sorcery')).length;
      if (n >= 2) once('am2', () => { for (const c of ctx.created) c.tapped = false; });
      return true;
    }
}

export function h_soc_leftovers_run_lifeblood(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx) ?? src; const n = ev?.lki?.p ?? (ev ? (S_soc_leftovers_run.def(ev).power ?? 0) : 0);
      once('lb', () => { /* gainLife imported? */ P.life += n; P.gained += n; S_soc_leftovers_run.draw(g, me, n); S_soc_leftovers_run.log(g, `${P.name} gains ${n} life and draws ${n} cards.`); });
      return true;
    }
}

export function h_soc_leftovers_run_openWay(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('ow', () => {
        const x = Math.min(S_soc_leftovers_run.evX(ctx), S_soc_leftovers_run.alive(g).length);
        const lands: S_soc_leftovers_run.Card[] = []; const rest: S_soc_leftovers_run.Card[] = [];
        while (P.library.length && lands.length < x) { const c = P.library.pop()!; if (S_soc_leftovers_run.isType(c, 'Land')) lands.push(c); else rest.push(c); }
        for (const c of lands) S_soc_leftovers_run.enter(g, c, me, { tapped: true });
        S_soc_leftovers_run.bottomRandom(P, rest);
      });
      return true;
    }
}

export function h_soc_leftovers_run_quandrixShuffle(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('qs', () => {
        const pid = ctx.item.targets?.[0]?.player;
        const cs = (ctx.item.targets ?? []).slice(1).map(t => t?.card !== undefined ? S_soc_leftovers_run.locate(g, t.card)?.c : undefined).filter((c): c is S_soc_leftovers_run.Card => !!c);
        const q = pid !== undefined ? g.players[pid] : P;
        for (const c of cs) { const loc = S_soc_leftovers_run.locate(g, c.uid); if (loc?.zone === 'graveyard') { loc.p.graveyard = loc.p.graveyard.filter(x => x !== c); q.library.push(c); } }
        S_soc_leftovers_run.shuffle(g, q.library);
      });
      return true;
    }
}

export function h_frc_nissaLand(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      once('d', () => { S_frc.draw(g, me, 1); S_frc.log(g, `${P.name} draws a card.`); });
      const s = S_frc.findCard(g, ctx.item.sourceUid); if (!s || s.nissaR === g.turn) return true;
      const pack = S_frc.held(g, key, () => { const r = S_frc.revealUntil(P, 1, c => S_frc.isType(c, 'Creature')); return [...r.rest, ...r.hits]; });
      const hit = pack.filter(c => S_frc.isType(c, 'Creature')).slice(0, 1); const rest = pack.filter(c => !hit.includes(c));
      once('r', () => { s.nissaR = g.turn; for (const c of hit) S_frc.enter(g, c, me, {}); S_frc.shuffle(g, rest); P.library.unshift(...rest); S_frc.log(g, `${P.name} reveals ${pack.map(c => S_frc.def(c).name).join(', ') || 'nothing'}${hit[0] ? ` and puts ${S_frc.def(hit[0]).name} onto the battlefield` : ''}.`); });
      return true;
    }
}

export function h_frc_dack(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const opps = S_frc.opponents(g, me);
      const pack = S_frc.held(g, key, () => { const r = S_frc.revealUntil(P, opps.length, c => S_frc.isType(c, 'Creature')); S_frc.log(g, `${P.name} reveals ${[...r.rest, ...r.hits].map(c => S_frc.def(c).name).join(', ') || 'nothing'}.`); return [...r.hits, ...r.rest]; });
      const hits = pack.filter(c => S_frc.isType(c, 'Creature')).slice(0, opps.length); const rest = pack.filter(c => !hits.includes(c));
      const assign: number[] = [];
      for (let i = 0; i < hits.length; i++) { const ls = opps.filter(o => !assign.includes(o.id)); assign.push(ls.length <= 1 ? ls[0].id : ask<number>(`${key}:o${i}`, { pid: me, kind: 'player', players: ls.map(o => o.id), text: `${srcName}: choose who gains control of ${S_frc.def(hits[i]).name}. Each creature goes to a different opponent.` })); }
      once('r', () => { S_frc.shuffle(g, rest); P.library.unshift(...rest); hits.forEach((c, i) => { S_frc.enter(g, c, me, {}); c.goad = { by: me, turn: 1e9 }; S_frc.changeControl(g, c, assign[i]); S_frc.log(g, `${S_frc.def(c).name} is goaded for the rest of the game.`); }); });
      return true;
    }
}

export function h_frc_jhoira(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const pid = tgt()?.player; if (pid === undefined) return true; const q = g.players[pid];
      const pack = S_frc.held(g, key + ':' + pid, () => { const r = S_frc.revealUntil(q, 1, S_frc.historicPerm); return [...r.rest, ...r.hits]; });
      const hit = pack.find(S_frc.historicPerm); const rest = pack.filter(c => c !== hit);
      once('r', () => { S_frc.shuffle(g, rest); q.library.unshift(...rest); if (hit) { S_frc.enter(g, hit, me, {}); const mv = S_frc.cmc(S_frc.def(hit)); if (mv) S_frc.loseLife(g, me, mv); S_frc.log(g, `${P.name} puts ${S_frc.def(hit).name} onto the battlefield and loses ${mv} life.`); } S_frc.log(g, `${q.name} reveals ${pack.map(c => S_frc.def(c).name).join(', ') || 'nothing'}.`); });
      return true;
    }
}

export function h_frc_nivPay(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const n = ctx.item.event?.amount ?? 0; if (n <= 0 || P.teferi || P.life < n) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: pay ${n} life? If you do, draw ${n} card${n === 1 ? '' : 's'}.` })) return true;
      once('p', () => { S_frc.loseLife(g, me, n); S_frc.draw(g, me, n); S_frc.log(g, `${P.name} pays ${n} life and draws ${n}.`); });
      return true;
    }
}

export function h_frc_fact(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const cards = S_frc.held(g, key, () => P.library.splice(Math.max(0, P.library.length - 5), 5));
      if (!cards.length) return true;
      const opps = S_frc.opponents(g, me); const foe = opps.length <= 1 ? opps[0]?.id ?? me : ask<number>(key + ':who', { pid: me, kind: 'player', players: opps.map(o => o.id), text: `${srcName}: choose an opponent to separate the cards into two piles.` });
      const pileA: number[] = g.players[foe].human
        ? cards.flatMap(c => ask<string>(`${key}:pile:${c.uid}`, { pid: foe, kind: 'color', options: ['Pile A', 'Pile B'], text: `${srcName}: put ${S_frc.def(c).name} into which pile?` }) === 'Pile A' ? [c.uid] : [])
        : S_frc.splitPiles(g, me, cards);
      const aScore = S_frc.pileScore(g, me, cards.filter(c => pileA.includes(c.uid)));
      const bScore = S_frc.pileScore(g, me, cards.filter(c => !pileA.includes(c.uid)));
      const takeA = P.human
        ? ask<string>(key + ':take', { pid: me, kind: 'color', options: ['Pile A', 'Pile B'], text: `${srcName}: put one pile into your hand. The other goes to your graveyard.` }) === 'Pile A'
        : aScore >= bScore;
      once('m', () => { for (const c of cards) { const hand = pileA.includes(c.uid) === takeA; (hand ? P.hand : P.graveyard).push(c); } S_frc.log(g, `${P.name} puts ${cards.filter(c => (pileA.includes(c.uid) === takeA)).map(c => S_frc.def(c).name).join(', ') || 'nothing'} into their hand.`); });
      return true;
    }
}

export function h_frc_massPoly(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const pack = S_frc.held(g, key, () => { const n = S_frc.exileYours(g, me); const r = S_frc.revealUntil(P, n, c => S_frc.isType(c, 'Creature')); return [...r.hits, ...r.rest]; });
      const hits = pack.filter(c => P.library.indexOf(c) < 0 && !P.hand.includes(c) && !P.graveyard.includes(c) && !P.battlefield.includes(c) ? S_frc.isType(c, 'Creature') : false);
      // hits are the revealed creatures still off to the side (not in a zone)
      const realHits = pack.filter(c => S_frc.isType(c, 'Creature') && !g.players.some(q => q.library.includes(c) || q.battlefield.includes(c) || q.hand.includes(c) || q.graveyard.includes(c) || q.exile.includes(c) || q.command.includes(c)));
      const rest = pack.filter(c => !realHits.includes(c) && !g.players.some(q => [...q.library, ...q.battlefield, ...q.hand, ...q.graveyard, ...q.exile, ...q.command].includes(c)));
      once('p', () => S_frc.dropCreatures(g, me, realHits.length ? realHits : hits, rest));
      return true;
    }
}

export function h_frc_synth(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const count = S_frc.held(g, key, () => S_frc.exileYours(g, me));
      once('d', () => S_frc.delayEnd(g, ctx, 'Synthetic Destiny', [{ op: 'script', kind: 'synthNow', n: count }]));
      return true;
    }
}

export function h_frc_synthNow(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const n = typeof e.n === 'number' ? e.n : 0;
      const pack = S_frc.held(g, key, () => { const r = S_frc.revealUntil(P, n, c => S_frc.isType(c, 'Creature')); return [...r.hits, ...r.rest]; });
      const hits = pack.filter(c => S_frc.isType(c, 'Creature')).slice(0, n); const rest = pack.filter(c => !hits.includes(c));
      once('p', () => S_frc.dropCreatures(g, me, hits, rest));
      return true;
    }
}

export function h_frc_proteus(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const c0 = tgt()?.card !== undefined ? S_frc.findCard(g, tgt()!.card!) : undefined; if (!c0) return true;
      const oid = c0.owner; const q = g.players[oid];
      const pack = S_frc.held(g, key, () => { S_frc.moveCard(g, c0, 'bottom'); S_frc.log(g, `${S_frc.def(c0).name} is put on the bottom of its owner's library.`); const r = S_frc.revealUntil(q, 1, x => S_frc.isType(x, 'Creature')); return [...r.hits, ...r.rest]; });
      const hit = pack.find(c => S_frc.isType(c, 'Creature')); const rest = pack.filter(c => c !== hit);
      const order = rest.length > 1 ? ask<{ order: number[] }>(key + ':o', { pid: oid, kind: 'orderTop', cards: rest, text: `${srcName}: put the other cards on the bottom of the library. The first card is closest to the top.` }).order : rest.map(c => c.uid);
      once('p', () => { if (hit) S_frc.enter(g, hit, oid, {}); const ordered = order.map(id => rest.find(c => c.uid === id)).filter((c): c is S_frc.Card => !!c); q.library.unshift(...[...ordered].reverse()); S_frc.log(g, `${q.name} puts ${hit ? S_frc.def(hit).name : 'nothing'} onto the battlefield.`); });
      return true;
    }
}

export function h_frc_planTuck(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const c = tgt()?.card !== undefined ? S_frc.findCard(g, tgt()!.card!) : undefined; if (!c) return true;
      const oid = c.realOwner ?? c.owner;
      const top = ask<string>(key, { pid: oid, kind: 'color', options: ['Top', 'Bottom'], text: `${srcName}: put ${S_frc.def(c).name} on the top or the bottom of your library?` }) === 'Top';
      once('m', () => { S_frc.moveCard(g, c, top ? 'top' : 'bottom'); S_frc.log(g, `${S_frc.def(c).name} is put on the ${top ? 'top' : 'bottom'} of its owner's library.`); });
      return true;
    }
}

export function h_frc_fateBounce(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const t = tgt(); if (!t) return true;
      once('b', () => {
        if (t.stack !== undefined) { const it = g.stack.find(s => s.id === t.stack && s.card); if (!it?.card) return; g.stack = g.stack.filter(s => s !== it); g.players[it.card.owner].hand.push(it.card); S_frc.log(g, `${S_frc.def(it.card).name} returns to its owner's hand.`); return; }
        const c = t.card !== undefined ? S_frc.findCard(g, t.card) : undefined; if (c) { S_frc.moveCard(g, c, 'hand'); S_frc.log(g, `${S_frc.def(c).name} returns to its owner's hand.`); }
      });
      return true;
    }
}

export function h_trek_alexander(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('rev', () => {
        const revealed: S_trek.Card[] = [];
        for (const q of g.players.filter(x => !x.lost)) {
          const c = q.library[q.library.length - 1];
          if (c) { revealed.push(c); S_trek.log(g, `${q.name} reveals ${S_trek.nm(c)}.`); }
        }
        ctx.ans[`${key}:mv`] = Math.max(0, ...revealed.map(c => S_trek.cmc(S_trek.def(c))));
      });
      for (const q of g.players.filter(x => !x.lost)) S_trek.draw(g, q.id, 1);
      const dmg = (ctx.ans[`${key}:mv`] as number) ?? 0;
      if (dmg > 0) {
        const opps = S_trek.opponents(g, me);
        if (opps.length) {
          once('hit', () => {
            const o = opps[Math.floor(Math.abs(g.seed + g.turn + me) % opps.length)];
S_trek.dealDamage(g, ctx.item.sourceId, src, { player: o.id }, dmg);
            S_trek.log(g, `${srcName} deals ${dmg} damage to ${o.name}.`);
          });
        }
      }
      return true;
    }
}

export function h_trek_parley(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('rev', () => {
        let n = 0;
        for (const q of g.players.filter(x => !x.lost)) {
          const c = q.library[q.library.length - 1];
          if (c) { if (!S_trek.isType(c, 'Land')) n++; S_trek.log(g, `${q.name} reveals ${S_trek.nm(c)}.`); }
        }
        ctx.ans[`${key}:n`] = n;
      });
      for (const q of g.players.filter(x => !x.lost)) S_trek.draw(g, q.id, 1);
      const n = (ctx.ans[`${key}:n`] as number) ?? 0;
      if (n && src) S_trek.addCounters(g, src, '+1/+1', n);
      return true;
    }
}

export function h_trek_belanna(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      if (!P.library.length) { if (src) S_trek.addCounters(g, src, '+1/+1', 2); return true; }
      const top = P.library[P.library.length - 1];
      const yes = ask<boolean>(key + ':rev', { pid: me, kind: 'may', text: `${srcName}: reveal ${S_trek.nm(top)}?` });
      if (!yes) { if (src) S_trek.addCounters(g, src, '+1/+1', 2); return true; }
      once('rev', () => { S_trek.log(g, `${P.name} reveals ${S_trek.nm(top)}.`); });
      if (S_trek.isType(top, 'Artifact')) S_trek.draw(g, me, 1);
      else if (src) S_trek.addCounters(g, src, '+1/+1', 2);
      return true;
    }
}

export function h_trek_kirk(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      S_trek.emit(g, 'searchLib', { player: me });
      const ok = (c: S_trek.Card) => !!S_trek.def(c).basic || S_trek.def(c).name === 'Starship Enterprise';
      const gy = P.graveyard.filter(ok);
      const lib = S_trek.p4bSearchPool(g, me, me, P.library.filter(ok), ctx.ans, key);
      const all = [...gy, ...lib];
      if (!all.length) { once('sh', () => { /* still may have searched library: shuffle if we looked */ }); return true; }
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: all, min: 0, max: 1, zone: 'any', text: `${srcName}: you may search your library and/or graveyard for a basic land card or a card named Starship Enterprise.` });
      once('t', () => {
        const c = all.find(x => x.uid === a[0]);
        const fromLib = !!(c && P.library.includes(c));
        if (c) {
          P.library = P.library.filter(x => x !== c);
          P.graveyard = P.graveyard.filter(x => x !== c);
          P.hand.push(c);
          S_trek.log(g, `${P.name} finds ${S_trek.nm(c)}.`);
        }
        S_trek.shuffle(g, P.library);
        if (fromLib || !c) { /* library was searched */ }
        else if (lib.length || true) { /* Oracle: if you search your library this way, shuffle. If only graveyard, no shuffle required — but looking at library to offer cards searches it. */ }
      });
      // Searching "library and/or graveyard" looks at the library, so shuffle always.
      return true;
    }
}

export function h_trek_spock(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const top = P.library[P.library.length - 1]; if (!top) return true;
      once('rev', () => { S_trek.log(g, `${P.name} reveals ${S_trek.nm(top)}.`); });
      const x = S_trek.uniqLands(g, me);
      if (S_trek.isType(top, 'Land')) {
        const yes = ask<boolean>(key + ':land', { pid: me, kind: 'may', text: `${srcName}: put ${S_trek.nm(top)} onto the battlefield tapped?` });
        if (yes) {
          once('l', () => { P.library.pop(); S_trek.enter(g, top, me, { tapped: true }); });
          return true;
        }
      } else if (S_trek.cmc(S_trek.def(top)) <= x) {
        const cast = S_trek.castNowStep(g, ctx, key + ':cast', me, top, true);
        if (cast) return true;
      }
      if (P.library[P.library.length - 1] === top) S_trek.draw(g, me, 1);
      return true;
    }
}

export function h_trek_fevered(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const pid = ctx.item.event?.player ?? g.active;
      S_trek.draw(g, pid, 1);
      const q = g.players[pid];
      if (pid !== me && q.hand.length >= 4) {
        once('d', () => { S_trek.dealDamage(g, ctx.item.sourceId, src, { player: pid }, 2); S_trek.log(g, `${srcName} deals 2 damage to ${q.name}.`); });
      }
      return true;
    }
}

export function h_trek_randReveal(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('r', () => {
        const { hit, rest } = S_trek.revealUntil(P, c => S_trek.isType(c, 'Land'));
        if (hit) { S_trek.enter(g, hit, me, { tapped: true }); S_trek.log(g, `${P.name} puts ${S_trek.nm(hit)} onto the battlefield tapped.`); }
        S_trek.bottomRandom(g, P, rest);
        if (rest.length) S_trek.log(g, `${rest.length} card${rest.length > 1 ? 's' : ''} go on the bottom of ${P.name}'s library.`);
      });
      return true;
    }
}

export function h_trek_manifestCtl(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const t = S_trek.tCard(g, ctx, 0);
      const pid = t ? t.owner : me;
      const q = g.players[pid];
      once('m', () => { S_trek.manifestTop(g, q); });
      return true;
    }
}

export function h_trek_transwarp(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const milled = ctx.chosen.filter(c => S_trek.isType(c, 'Artifact'));
      if (!milled.length) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: milled, min: 0, max: Math.min(2, milled.length), zone: 'graveyard', text: `${srcName}: you may put up to two artifact cards milled this way into your hand.` });
      once('t', () => {
        for (const u of a) {
          const c = P.graveyard.find(x => x.uid === u);
          if (c) { P.graveyard = P.graveyard.filter(x => x !== c); P.hand.push(c); S_trek.log(g, `${P.name} puts ${S_trek.nm(c)} into their hand.`); }
        }
      });
      return true;
    }
}

export function h_trek_farragut(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const cands = P.hand.filter(c => S_trek.isType(c, 'Creature'));
      if (!cands.length) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'hand', text: `${srcName}: you may put a creature card from your hand onto the battlefield. It gains haste, and at the next end step it's put on the bottom of your library and you draw a card.` });
      const c = cands.find(x => x.uid === a[0]); if (!c) return true;
      once('p', () => {
        P.hand = P.hand.filter(x => x !== c);
        S_trek.enter(g, c, me, {});
        (c.kw ??= []).push('haste');
        (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: `put ${S_trek.nm(c)} on the bottom of its owner's library, then draw a card`, effects: [{ op: 'script', kind: 'farragutEnd', n: c.uid }] });
        S_trek.log(g, `${S_trek.nm(c)} enters with haste and will go to the bottom of the library at the next end step.`);
      });
      return true;
    }
}

export function h_trek_farragutEnd(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const u = e.n as number;
      const c = S_trek.findCard(g, u);
      if (c) {
        once('b', () => { S_trek.moveCard(g, c, 'bottom'); S_trek.log(g, `${S_trek.nm(c)} is put on the bottom of its owner's library.`); });
        S_trek.draw(g, me, 1);
      }
      return true;
    }
}

export function h_trek_unificationI(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const t = S_trek.tCard(g, ctx, 0); if (!t) return true;
      const owner = t.owner;
      S_trek.draw(g, owner, 2);
      once('s', () => { S_trek.moveCard(g, t, 'top'); S_trek.shuffle(g, g.players[owner].library); S_trek.log(g, `${S_trek.nm(t)} is shuffled into ${g.players[owner].name}'s library.`); });
      return true;
    }
}

export function h_trek_unificationII(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const cands = [...P.hand, ...P.graveyard].filter(c => S_trek.isTypeOrSub(S_trek.def(c), 'Spacecraft'));
      if (!cands.length) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'any', text: `${srcName}: you may put a Spacecraft card from your hand or graveyard onto the battlefield.` });
      const c = cands.find(x => x.uid === a[0]); if (!c) return true;
      once('p', () => {
        P.hand = P.hand.filter(x => x !== c);
        P.graveyard = P.graveyard.filter(x => x !== c);
        S_trek.enter(g, c, me, {});
        S_trek.log(g, `${P.name} puts ${S_trek.nm(c)} onto the battlefield.`);
      });
      return true;
    }
}

export function h_trek_hideaway(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const n = S_trek.def(src ?? { id: '' })?.hideaway ?? 4;
      const k = Math.min(n, P.library.length);
      if (!k || !src) return true;
      const top = P.library.slice(-k).reverse();
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: top, min: 1, max: 1, zone: 'library', text: `Hideaway ${n}: exile one card face down, then put the rest on the bottom in a random order.` });
      once('h', () => {
        const c = top.find(x => x.uid === a[0]) ?? top[0];
        P.library = P.library.filter(x => !top.includes(x));
        P.exile.push(c); c.exBy = src.uid; c.faceDown = true; c.fdSeen = [me];
        const rest = top.filter(x => x !== c);
        S_trek.bottomRandom(g, P, rest);
        S_trek.log(g, `${P.name} exiles a card face down with ${S_trek.nm(src)} (hideaway).`);
      });
      return true;
    }
}

export function h_soc_advReconMain(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      once('mill', () => {
        const cs = P.library.splice(Math.max(0, P.library.length - S_soc.millCount(g, me, 1)), S_soc.millCount(g, me, 1));
        for (const c of cs) S_soc.putInGy(g, c, 'library');
        if (cs.length) S_soc.log(g, `${P.name} mills ${S_soc.nm(cs[0])}.`);
      });
      if (!P.graveyard.length) return true;
      once('ex', () => {
        const i = Math.floor(((g.seed = (g.seed * 1103515245 + 12345) >>> 0) / 0x100000000) * P.graveyard.length);
        const c = P.graveyard[i];
        S_soc.moveCard(g, c, 'exile');
        c.mayPlay = me; c.playBy = me;
        S_soc.log(g, `${P.name} exiles ${S_soc.nm(c)} at random. They may play it this turn.`);
      });
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "veil": h_b3_run_veil,
  "valakutAwake": h_b3_run_valakutAwake,
  "gsz": h_b3_run_gsz,
  "wishclaw": h_b3_run_wishclaw,
  "ripples": h_b3_run_ripples,
  "archdruidSearch": h_b3_run_archdruidSearch,
  "archdruidFight": h_b3_run_archdruidFight,
  "altar": h_b3_run_altar,
  "noMaxHand": h_b3_run_noMaxHand,
  "midnight": h_b3_run_midnight,
  "terra": h_b3_run_terra,
  "spelunking": h_b3_run_spelunking,
  "eldritch": h_b3_run_eldritch,
  "urza": h_b3_run_urza,
  "kodama": h_b3_run_kodama,
  "taintedPact": h_b3_run_taintedPact,
  "hearthHome": h_b3_run_hearthHome,
  "consultation": h_b3_run_consultation,
  "fieldOfRuin": h_b3_run_fieldOfRuin,
  "lastMarch": h_b3_run_lastMarch,
});
registerHandlers('b4-run', {
  "smugMill": h_b4_run_smugMill,
  "caseSolve": h_b4_run_caseSolve,
  "scrollRack": h_b4_run_scrollRack,
  "puzzleBox": h_b4_run_puzzleBox,
  "deflectingPalm": h_b4_run_deflectingPalm,
  "shuffleSelf": h_b4_run_shuffleSelf,
  "eldraziShuffle": h_b4_run_eldraziShuffle,
  "waterCrystalMill": h_b4_run_waterCrystalMill,
  "balefulAlt": h_b4_run_balefulAlt,
});
registerHandlers('b4d-run', {
  "krosanVerge": h_b4d_run_krosanVerge,
  "bauble": h_b4d_run_bauble,
  "recruiter": h_b4d_run_recruiter,
  "twilight": h_b4d_run_twilight,
  "confidant": h_b4d_run_confidant,
  "scapeshift": h_b4d_run_scapeshift,
  "exploreVastlands": h_b4d_run_exploreVastlands,
  "genesisWave": h_b4d_run_genesisWave,
  "teachings": h_b4d_run_teachings_fauna_counsel_moonsilver,
  "fauna": h_b4d_run_teachings_fauna_counsel_moonsilver,
  "counsel": h_b4d_run_teachings_fauna_counsel_moonsilver,
  "moonsilver": h_b4d_run_teachings_fauna_counsel_moonsilver,
  "salvage": h_b4d_run_salvage_shigeki,
  "shigeki": h_b4d_run_salvage_shigeki,
  "oracle": h_b4d_run_oracle,
  "ikoria": h_b4d_run_ikoria,
  "planarGenesis": h_b4d_run_planarGenesis,
  "fomori": h_b4d_run_fomori,
  "aberration": h_b4d_run_aberration,
  "traverse": h_b4d_run_traverse,
  "circuitous": h_b4d_run_circuitous,
  "grasp": h_b4d_run_grasp_broodlord,
  "broodlord": h_b4d_run_grasp_broodlord,
  "zoological": h_b4d_run_zoological,
  "wildSurge": h_b4d_run_wildSurge,
  "thrasher": h_b4d_run_thrasher,
});
registerHandlers('b4f-run', {
  "archway": h_b4f_run_archway,
  "rumor": h_b4f_run_rumor,
  "tannuk": h_b4f_run_tannuk,
  "keeperSoldier": h_b4f_run_keeperSoldier,
  "keeperPlains": h_b4f_run_keeperPlains,
  "defense": h_b4f_run_defense,
  "haliya": h_b4f_run_haliya,
  "mesmeric": h_b4f_run_mesmeric,
  "peer": h_b4f_run_peer,
  "adNauseam": h_b4f_run_adNauseam,
  "finale": h_b4f_run_finale,
  "darkDeal": h_b4f_run_darkDeal,
  "well": h_b4f_run_well,
  "elixir": h_b4f_run_elixir,
});
registerHandlers('b4g-run', {
  "cultivator": h_b4g_run_cultivator,
  "cacophony": h_b4g_run_cacophony,
  "fable2": h_b4g_run_fable2,
  "charming": h_b4g_run_charming,
  "retExile": h_b4g_run_retExile,
  "bluesun": h_b4g_run_bluesun,
  "humble": h_b4g_run_humble,
  "winds": h_b4g_run_winds,
  "windsAll": h_b4g_run_windsAll,
  "nasty": h_b4g_run_nasty,
  "ulamog": h_b4g_run_ulamog,
  "fists": h_b4g_run_fists,
});
registerHandlers('p3c-run', {
  "gifts": h_p3c_run_gifts_intuition,
  "intuition": h_p3c_run_gifts_intuition,
  "realms": h_p3c_run_realms_teachings,
  "teachings": h_p3c_run_realms_teachings,
  "murmurs": h_p3c_run_murmurs,
  "burningRune": h_p3c_run_burningRune,
  "scheming": h_p3c_run_scheming,
  "palantir": h_p3c_run_palantir,
  "gix": h_p3c_run_gix,
  "gixAct": h_p3c_run_gixAct,
});
registerHandlers('ecc-run', {
  "selvalaDraw": h_ecc_run_selvalaDraw,
  "shatterSky": h_ecc_run_shatterSky,
  "slithermuse": h_ecc_run_slithermuse,
  "descendantsFury": h_ecc_run_descendantsFury,
  "creamCrop": h_ecc_run_creamCrop,
  "kindredSummons": h_ecc_run_kindredSummons,
  "risenReef": h_ecc_run_risenReef,
  "auntieOol": h_ecc_run_auntieOol,
  "massacreDraw": h_ecc_run_massacreDraw,
  "shuffleSelf": h_ecc_run_shuffleSelf,
  "burningCuriosity": h_ecc_run_burningCuriosity,
  "hoardersGreed": h_ecc_run_hoardersGreed,
});
registerHandlers('eoc-run', {
  "evendoExile": h_eoc_run_evendoExile,
  "gitrogSac": h_eoc_run_gitrogSac,
  "escapeWilds": h_eoc_run_escapeWilds,
  "braids": h_eoc_run_braids,
  "myriadLand": h_eoc_run_myriadLand,
  "bontuSac": h_eoc_run_bontuSac,
  "bontuLib": h_eoc_run_bontuLib,
  "alibou": h_eoc_run_alibou,
});
registerHandlers('fdc-run', {
  "clifftop": h_fdc_run_clifftop,
  "atlasDraw": h_fdc_run_atlasDraw,
  "lootExplore": h_fdc_run_lootExplore,
  "outpostChoose": h_fdc_run_outpostChoose,
  "parapet": h_fdc_run_parapet,
  "edwII": h_fdc_run_edwII,
  "thickest": h_fdc_run_thickest,
  "vanguardSurveil": h_fdc_run_vanguardSurveil,
  "outpostKhans": h_fdc_run_outpostKhans,
  "outpostDragons": h_fdc_run_outpostDragons,
});
registerHandlers('fic-run', {
  "caitSlots": h_fic_run_caitSlots,
  "coinFate": h_fic_run_coinFate,
  "combustible": h_fic_run_combustible,
  "demoField": h_fic_run_demoField,
  "explorerScope": h_fic_run_explorerScope,
  "furiousRise": h_fic_run_furiousRise,
  "keyDraw": h_fic_run_keyDraw,
  "lockeMug": h_fic_run_lockeMug,
  "hojoDraw": h_fic_run_hojoDraw,
  "rampantSearch": h_fic_run_rampantSearch,
  "scholarPlains": h_fic_run_scholarPlains,
  "snort": h_fic_run_snort,
  "kujataFire": h_fic_run_kujataFire,
  "yunaPilgrim": h_fic_run_yunaPilgrim,
  "yunaWhistle": h_fic_run_yunaWhistle,
});
registerHandlers('soc-leftovers-run', {
  "skyhunter": h_soc_leftovers_run_skyhunter,
  "songbirds": h_soc_leftovers_run_songbirds,
  "keenDuelist": h_soc_leftovers_run_keenDuelist,
  "warRoom": h_soc_leftovers_run_warRoom,
  "hatefulEidolon": h_soc_leftovers_run_hatefulEidolon,
  "creativeTech": h_soc_leftovers_run_creativeTech,
  "danceCalamity": h_soc_leftovers_run_danceCalamity,
  "priestFG": h_soc_leftovers_run_priestFG,
  "fatefulTempest": h_soc_leftovers_run_fatefulTempest,
  "claimJumper": h_soc_leftovers_run_claimJumper,
  "cmdInsight": h_soc_leftovers_run_cmdInsight,
  "animistAwake": h_soc_leftovers_run_animistAwake,
  "animistMastery": h_soc_leftovers_run_animistMastery,
  "lifeblood": h_soc_leftovers_run_lifeblood,
  "openWay": h_soc_leftovers_run_openWay,
  "quandrixShuffle": h_soc_leftovers_run_quandrixShuffle,
});
registerHandlers('frc', {
  "nissaLand": h_frc_nissaLand,
  "dack": h_frc_dack,
  "jhoira": h_frc_jhoira,
  "nivPay": h_frc_nivPay,
  "fact": h_frc_fact,
  "massPoly": h_frc_massPoly,
  "synth": h_frc_synth,
  "synthNow": h_frc_synthNow,
  "proteus": h_frc_proteus,
  "planTuck": h_frc_planTuck,
  "fateBounce": h_frc_fateBounce,
});
registerHandlers('trek', {
  "alexander": h_trek_alexander,
  "parley": h_trek_parley,
  "belanna": h_trek_belanna,
  "kirk": h_trek_kirk,
  "spock": h_trek_spock,
  "fevered": h_trek_fevered,
  "randReveal": h_trek_randReveal,
  "manifestCtl": h_trek_manifestCtl,
  "transwarp": h_trek_transwarp,
  "farragut": h_trek_farragut,
  "farragutEnd": h_trek_farragutEnd,
  "unificationI": h_trek_unificationI,
  "unificationII": h_trek_unificationII,
  "hideaway": h_trek_hideaway,
});
registerHandlers('soc', {
  "advReconMain": h_soc_advReconMain,
});
