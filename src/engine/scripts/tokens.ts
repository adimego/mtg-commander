/** Hand-written card scripts and runtime bodies grouped by mechanic: tokens (engine cleanup Phase 5a).
 *
 * Pure regrouping of the former batch-named modules (frc, trek, soc, fic, ecc, eoc, fdc, b3, b4, b4d-b4g, p3c, p3d, p4b).
 * Card entries are keyed by card name + exact normalized leftover line, as before, and every runtime kind string is unchanged.
 * Each block destructures the helpers of the module its entries came from (scripts/defs/*), so entry text is unchanged. */
import * as D_scripts from './defs/scripts';
import * as D_trek_scripts from './defs/trek-scripts';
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
import * as S_b4e_run from './support/b4e-run';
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

export const SCRIPTS_TOKENS: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (20 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  'Royal Talon Fighter Jet': { 'whenever ~ enters or attacks, create a number of 1/1 white soldier creature tokens equal to the number of +1/+1 counters on it': d => { const fx: D_scripts.Effect[] = [{ op: 'token', n: { ctr: '+1/+1', who: 'self' }, tok: D_scripts.SOLDIER }]; D_scripts.trig(d, D_scripts.T('etb', fx, { subj: 'self', label: 'create Soldiers' }), D_scripts.T('attacks', fx, { subj: 'self', label: 'create Soldiers' })); } },
  'Divine Visitation': { 'if one or more creature tokens would be created under your control, that many 4/4 white angel creature tokens with flying and vigilance are created instead': d => { (d.statics ??= []).push({ k: 'angelTokens', who: 'self' }); } },
  'Black Market Connections': { 'at the beginning of your first main phase, choose one or more —\n• sell contraband — create a treasure token. you lose 1 life.\n• buy information — draw a card. you lose 2 life.\n• hire a mercenary — create a 3/2 colorless shapeshifter creature token with changeling. you lose 3 life': d => D_scripts.trig(d, D_scripts.T('firstMain', [], { pl: 'you', label: 'choose one or more', modes: { min: 1, max: 3, list: [
    { label: 'Sell Contraband — Treasure, lose 1 life', effects: [{ op: 'token', n: 1, tok: { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } as D_scripts.TokenSpec }, { op: 'loseLife', n: 1 }] },
    { label: 'Buy Information — draw, lose 2 life', effects: [{ op: 'draw', n: 1 }, { op: 'loseLife', n: 2 }] },
    { label: 'Hire a Mercenary — 3/2 Shapeshifter, lose 3 life', effects: [{ op: 'token', n: 1, tok: { name: 'Shapeshifter', p: 3, t: 2, colors: [], types: ['Creature'], sub: ['Shapeshifter'], kws: ['changeling'] } }, { op: 'loseLife', n: 3 }] }] } })) },
  'Kimoyo Beads': { "at the beginning of your end step, choose one that hasn't been chosen —\n• av bead — draw a card.\n• communication bead — create two 1/1 white soldier creature tokens.\n• prime bead — you gain 3 life. exile ~, then return it to the battlefield under its owner's control": d => D_scripts.trig(d, D_scripts.T('endStep', [D_scripts.S('kimoyo')], { pl: 'you', label: "choose one that hasn't been chosen" })) },
  'Living Laser': { "whenever ~ attacks, for each card you've discarded this turn, create a token that's a copy of ~, except the token isn't legendary. the tokens enter tapped and attacking. exile the tokens at the beginning of the next end step": d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('laser')], { subj: 'self', label: "a tapped and attacking token copy for each card you've discarded this turn" })) },
  'Infantry Shield': { 'equipped creature has menace and mobilize x, where x is its power': d => { (d.statics ??= []).push({ k: 'kw', who: 'attached', kws: ['menace'] }); const fx: D_scripts.Effect[] = [{ op: 'token', n: { pow: 'attached' }, tok: { name: 'Warrior', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Warrior'] }, tapped: true, attacking: true }, { op: 'delaySac', who: 'created' }]; D_scripts.trig(d, D_scripts.T('attacks', fx, { subj: 'attached', label: 'mobilize X' })); } },
  'Mirkwood Bats': { 'whenever you create or sacrifice a token, each opponent loses 1 life': d => D_scripts.trig(d, D_scripts.T('tokenCreated', [{ op: 'lose', n: 1, pl: 'opps' }], { pl: 'you', subj: 'any', label: 'each opponent loses 1 life' }), D_scripts.T('sacrificed', [{ op: 'lose', n: 1, pl: 'opps' }], { pl: 'you', subj: 'any', f: { token: true }, label: 'each opponent loses 1 life' })) },
  'Mirrormind Crown': { "as long as ~ is attached to a creature, the first time you would create one or more tokens each turn, you may instead create that many tokens that are copies of equipped creature": d => { d.crown = true; } },
  'Redoubled Stormsinger': { "whenever ~ attacks, for each creature token you control that entered this turn, create a tapped and attacking token that's a copy of that token. at the beginning of the next end step, sacrifice those tokens": d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('stormsinger')], { subj: 'self', label: 'copy each creature token that entered this turn, attacking' })) },
  'Deeproot Pilgrimage': { 'whenever one or more nontoken merfolk you control become tapped, create a 1/1 blue merfolk creature token with hexproof': d => D_scripts.trig(d, D_scripts.T('becomesTapped', [{ op: 'token', n: 1, tok: { name: 'Merfolk', p: 1, t: 1, colors: ['U'], types: ['Creature'], sub: ['Merfolk'], kws: ['hexproof'] } }], { subj: 'any', f: { types: ['Creature'], anyType: ['Merfolk'], nontoken: true, ctrl: 'you' }, batch: true, label: 'create a 1/1 Merfolk with hexproof' })) },
  'Zurgo Stormrender': { 'whenever a creature token you control leaves the battlefield, draw a card if it was attacking. otherwise, each opponent loses 1 life': d => D_scripts.trig(d, D_scripts.T('ltb', [D_scripts.S('stormrender')], { subj: 'any', f: { types: ['Creature'], token: true, ctrl: 'you' }, label: 'draw if it was attacking; otherwise each opponent loses 1' })) },
  "Zurgo, Thunder's Decree": { 'during your end step, warrior tokens you control have "~ can\'t be sacrificed."': d => { (d.statics ??= []).push({ k: 'noSacWarriors', who: 'self' }); } },
  'Ojer Taq, Deepest Foundation // Temple of Civilization': {
    'if one or more creature tokens would be created under your control, three times that many of those tokens are created instead': d => { (d.statics ??= []).push({ k: 'tokenTriple', who: 'self' }); },
    "when ~ dies, return it to the battlefield tapped and transformed under its owner's control": d => D_scripts.trig(d, D_scripts.T('dies', [D_scripts.S('ojerDies')], { subj: 'self', label: 'return tapped and transformed' })),
  },
  'Ginger, Queen of Sweets': { "at the beginning of each upkeep, if you're the monarch, create a gingerbrute token": d => D_scripts.trig(d, D_scripts.T('upkeep', [{ op: 'token', n: 1, tok: D_scripts.GINGER }], { pl: 'any', ifc: { k: 'monarch' }, label: 'create a Gingerbrute' })) },
  "Skrelv's Hive": { 'at the beginning of your upkeep, you lose 1 life and create a 1/1 colorless phyrexian mite artifact creature token with toxic 1 and "~ can\'t block."': d => D_scripts.trig(d, D_scripts.T('upkeep', [{ op: 'lose', n: 1, pl: 'you' }, { op: 'token', n: 1, tok: { name: 'Phyrexian Mite', p: 1, t: 1, colors: [], types: ['Artifact', 'Creature'], sub: ['Phyrexian', 'Mite'], kws: ['toxic 1', '_cantblock'] } }], { pl: 'you', label: "lose 1 life and create a Mite that can't block" })) },
  'Sunfall': { 'exile all creatures. incubate x, where x is the number of creatures exiled this way': d => D_scripts.spell(d, [D_scripts.S('sunfall')]) },
  "White Sun's Twilight": { 'you gain x life. create x 1/1 colorless phyrexian mite artifact creature tokens with toxic 1 and "~ can\'t block." if x is 5 or more, destroy all other creatures': d => D_scripts.spell(d, [D_scripts.S('whiteSun')]) },
  'Occult Epiphany': { 'draw x cards, then discard x cards. create a 1/1 white spirit creature token with flying for each card type among cards discarded this way': d => D_scripts.spell(d, [D_scripts.S('occult')]) },
  'Windcrag Siege': { 'as ~ enters, choose mardu or jeskai.\n• mardu — if a creature attacking causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.\n• jeskai — at the beginning of your upkeep, create a 1/1 red goblin creature token. it gains lifelink and haste until end of turn': d => { d.asEnters = [D_scripts.S('windcrag')]; D_scripts.trig(d, D_scripts.T('upkeep', [D_scripts.S('windUp')], { pl: 'you', label: 'Jeskai: create a Goblin with lifelink and haste' })); } },
  'Kher Keep': { '{1}{r}, {t}: create a 0/1 red kobold creature token named kobolds of ~': d => { (d.abilities ??= []).push({ label: 'Create a Kobolds of Kher Keep', mana: { generic: 1, R: 1 }, tap: true, effects: [{ op: 'token', n: 1, tok: { name: 'Kobolds of Kher Keep', p: 0, t: 1, colors: ['R'], types: ['Creature'], sub: ['Kobold'] } }] }); } },
  };
  })(),
  // from trek-scripts (5 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  'Borg Incursion': { 'create two 1/1 colorless borg artifact creature tokens, then artifact creatures you control gain protection from the color until end of turn': d => D_trek_scripts.spell(d, [{ op: 'token', n: 2, tok: D_trek_scripts.BORG }, D_trek_scripts.S('borgIncursion')]) },
  'Fractured Identity': { "exile target nonland permanent. each player other than its controller creates a token that's a copy of it": d => D_trek_scripts.spell(d, [D_trek_scripts.S('fractured')], [{ who: 'perm', f: { notTypes: ['Land'] }, harm: true }]) },
  'Grilka, Widowed Warrior': { 'when ~ enters, gain control of target creature an opponent controls until end of turn. untap it. until end of turn, it gains trample, haste, and "whenever ~ deals combat damage to a player, create that many tapped treasure tokens."': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [{ op: 'steal', who: 't0', until: 'eot' }, { op: 'untap', who: 't0' }, { op: 'grant', who: 't0', kw: ['trample', 'haste'] }, D_trek_scripts.S('grilkaGrant')], { subj: 'self', label: 'Steal a creature this turn', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }] })) },
  'Right of Vengeance': { 'until end of turn, whenever a creature deals combat damage to you, destroy that creature and create a 2/1 red klingon warrior creature token with haste': d => D_trek_scripts.spell(d, [D_trek_scripts.S('rightVengeance')]) },
  'Tribble Cluster': { 'when ~ dies, create x 1/1 white tribble creature tokens with "~ can\'t block," where x is ~\'s power': d => D_trek_scripts.trig(d, D_trek_scripts.T('dies', [D_trek_scripts.S('tribbleCluster')], { subj: 'self', label: 'Create Tribbles' })) },
  };
  })(),
  // from soc-leftovers (22 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Forum Filibuster': {
    'at the beginning of your upkeep, create a 2/1 white and black inkling creature token with flying. when you do, return up to one target aura or equipment card from your graveyard to the battlefield attached to that token': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [{ op: 'token', n: 1, tok: D_soc_leftovers.INKLING }, D_soc_leftovers.S('forumAttach')], { pl: 'you', label: 'create an Inkling', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { anyType: ['Aura', 'Equipment'] } }] })),
  },
  "Ajani's Chosen": {
    'whenever an enchantment you control enters, create a 2/2 white cat creature token. if that enchantment is an aura, you may attach it to the token': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [{ op: 'token', n: 1, tok: D_soc_leftovers.CAT }, D_soc_leftovers.S('ajaniAttach')], { subj: 'any', f: { types: ['Enchantment'], ctrl: 'you' }, label: 'create a Cat' })),
  },
  'Prismari Pianist': {
    "whenever you cast an instant or sorcery spell, create a 1/1 blue and red elemental creature token. if that spell's mana value is 5 or greater, create three of those tokens instead": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('pianist')], { pl: 'you', f: { types: ['Instant', 'Sorcery'] }, label: 'create Elementals' })),
  },
  'Determined Iteration': {
    'at the beginning of combat on your turn, populate. the token created this way gains haste. sacrifice it at the beginning of the next end step': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('beginCombat', [{ op: 'script', kind: 'populate' }, D_soc_leftovers.S('iterToken')], { pl: 'you', label: 'populate, haste, sac' })),
  },
  'Rite of Replication': {
    "create a token that's a copy of target creature. if ~ was kicked, create five of those tokens instead": d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('riteRep')], [{ who: 'perm', f: { types: ['Creature'] } }]),
  },
  'Goldspan Dragon': {
    'whenever ~ attacks or becomes the target of a spell, create a treasure token': d => {
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [{ op: 'token', n: 1, tok: D_soc_leftovers.TREASURE }], { subj: 'self', label: 'Treasure' }));
      D_soc_leftovers.trig(d, D_soc_leftovers.T('targeted', [{ op: 'token', n: 1, tok: D_soc_leftovers.TREASURE }], { subj: 'self', label: 'Treasure' }));
    },
  },
  'Rionya, Fire Dancer': {
    "at the beginning of combat on your turn, create x tokens that are copies of another target creature you control, where x is one plus the number of instant and sorcery spells you've cast this turn. they gain haste. exile them at the beginning of the next end step": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('beginCombat', [D_soc_leftovers.S('rionya')], { pl: 'you', label: 'copy a creature', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true } }] })),
  },
  'Twinflame': {
    'strive — ~ costs {2}{r} more to cast for each target beyond the first': d => { d.strive = true; },
    'choose any number of target creatures you control. for each of them, create a token that\'s a copy of that creature, except it has haste. exile those tokens at the beginning of the next end step': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('twinflame')], [{ who: 'perm', f: D_soc_leftovers.YOUR_CREATURES, opt: true }]),
  },
  'Brudiclad, Telchor Engineer': {
    'at the beginning of combat on your turn, create a 2/1 blue phyrexian myr artifact creature token. then you may choose a token you control. if you do, each other token you control becomes a copy of that token': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('beginCombat', [{ op: 'token', n: 1, tok: D_soc_leftovers.MYR }, D_soc_leftovers.S('brudiclad')], { pl: 'you', label: 'Myr, then copy a token' })),
  },
  'Magma Opus': {
    '~ deals 4 damage divided as you choose among any number of targets. tap two target permanents. create a 4/4 blue and red elemental creature token. draw two cards': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('magmaOpus')], [{ who: 'any', opt: true }, { who: 'any', opt: true, distinct: true }, { who: 'any', opt: true, distinct: true }, { who: 'any', opt: true, distinct: true }, { who: 'perm' }, { who: 'perm', distinct: true }]),
    '{u/r}{u/r}, discard ~: create a treasure token': d =>
      D_soc_leftovers.abil(d, { label: 'Discard: Treasure', zone: 'hand', mana: { hyb: ['U|R', 'U|R'], generic: 0 }, discard: 1, effects: [{ op: 'token', n: 1, tok: D_soc_leftovers.TREASURE }] }),
  },
  'Feral Appetite': {
    '{1}{g}: exile target card from a graveyard. if a creature card is exiled this way, create a 1/1 black and green pest creature token with "when ~ dies, you gain 1 life."': d =>
      D_soc_leftovers.abil(d, { label: 'Exile a card from a graveyard', mana: { generic: 1, G: 1 }, tslots: [{ who: 'card', zoneOwner: 'any' }], effects: [{ op: 'exile', who: 't0' }, D_soc_leftovers.S('feralPest')] }),
  },
  'Ribtruss Roaster': {
    'at the beginning of your end step, create a number of 1/1 black and green pest creature tokens equal to the number of +1/+1 counters on ~. they have "when ~ dies, you gain 1 life."': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('endStep', [D_soc_leftovers.S('ribtruss')], { pl: 'you', label: 'create Pests' })),
  },
  'Jadar, Ghoulcaller of Nephalia': {
    'at the beginning of your end step, if you control no creatures with decayed, create a 2/2 black zombie creature token with decayed': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('endStep', [D_soc_leftovers.S('jadar')], { pl: 'you', label: 'create a Zombie' })),
  },
  'Awakening Zone': {
    'at the beginning of your upkeep, you may create a 0/1 colorless eldrazi spawn creature token. it has "sacrifice ~: add {c}."': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [{ op: 'may', text: 'create an Eldrazi Spawn?', sub: [{ op: 'token', n: 1, tok: D_soc_leftovers.SPAWN }] }], { pl: 'you', label: 'maybe Spawn' })),
  },
  'Pest Infestation': {
    'destroy up to x target artifacts and/or enchantments. create twice x 1/1 black and green pest creature tokens with "when ~ dies, you gain 1 life."': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('pestInfest')], [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, opt: true, xIdx: 0 }, { who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, opt: true, xIdx: 1, distinct: true }, { who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, opt: true, xIdx: 2, distinct: true }, { who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, opt: true, xIdx: 3, distinct: true }]),
  },
  'Gyome, Master Chef': {
    'at the beginning of your end step, create a number of food tokens equal to the number of nontoken creatures you had enter the battlefield under your control this turn': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('endStep', [D_soc_leftovers.S('gyome')], { pl: 'you', label: 'create Foods' })),
  },
  'Pawn of Ulamog': {
    'whenever ~ or another nontoken creature you control dies, you may create a 0/1 colorless eldrazi spawn creature token. it has "sacrifice ~: add {c}."': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [{ op: 'may', text: 'create an Eldrazi Spawn?', sub: [{ op: 'token', n: 1, tok: D_soc_leftovers.SPAWN }] }], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', nontoken: true }, label: 'maybe Spawn' })),
  },
  'Ceaseless Conflict': {
    'destroy all creatures. then create a 3/2 red and white spirit creature token for each nontoken creature you controlled that was destroyed this way': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('ceaseless')]),
  },
  'Skyclave Apparition': {
    'when ~ enters, exile up to one target nonland, nontoken permanent you don\'t control with mana value 4 or less': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [{ op: 'exile', who: 't0' }, D_soc_leftovers.S('skyclaveLink')], { subj: 'self', label: 'exile a permanent', tslots: [{ who: 'perm', opt: true, f: { notTypes: ['Land'], nontoken: true, ctrl: 'opp', mvLE: 4 }, harm: true }] })),
    "when ~ leaves the battlefield, the exiled card's owner creates an x/x blue illusion creature token, where x is the mana value of the exiled card": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('ltb', [D_soc_leftovers.S('skyclaveLeave')], { subj: 'self', label: 'create an Illusion' })),
  },
  'Curse of the Swine': {
    'exile x target creatures. for each creature exiled this way, its controller creates a 2/2 green boar creature token': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('curseSwine')], [{ who: 'perm', f: { types: ['Creature'] }, harm: true, xIdx: 0 }, { who: 'perm', f: { types: ['Creature'] }, harm: true, xIdx: 1, distinct: true }, { who: 'perm', f: { types: ['Creature'] }, harm: true, xIdx: 2, distinct: true }, { who: 'perm', f: { types: ['Creature'] }, harm: true, xIdx: 3, distinct: true }]),
  },
  'Goldvein Hydra': {
    'when ~ dies, create a number of tapped treasure tokens equal to its power': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('dies', [D_soc_leftovers.S('goldvein')], { subj: 'self', label: 'Treasures equal to power' })),
  },
  'The Goose Mother': {
    'when ~ enters, create half x food tokens, rounded up': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('gooseFood')], { subj: 'self', label: 'create Foods' })),
  },
  };
  })(),
  // from fic-leftovers (8 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Barret, Avalanche Leader": {
    "avalanche! — whenever an equipment you control enters, create a 2/2 red rebel creature token": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [{ op: 'token', n: 1, tok: D_fic_leftovers.REBEL }], { subj: 'any', f: { anyType: ['Equipment'], ctrl: 'you' }, label: 'Avalanche!' })),
    "at the beginning of combat on your turn, attach up to one target equipment you control to target rebel you control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('beginCombat', [{ op: 'attach', who: 't0', other: 't1' }], { pl: 'you', label: 'attach an Equipment to a Rebel', tslots: [{ who: 'perm', opt: true, f: D_fic_leftovers.EQ }, { who: 'perm', opt: true, f: { types: ['Creature'], ctrl: 'you' } }] })),
  },
  "Espers to Magicite": {
    "exile each opponent's graveyard. when you do, choose up to one target creature card exiled this way. create a token that's a copy of that card, except it's an artifact and it loses all other card types": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('espersMagicite')], [{ who: 'card', zoneOwner: 'opp', opt: true, f: { types: ['Creature'] } }]),
  },
  "Heidegger, Shinra Executive": {
    "at the beginning of your end step, create a number of 1/1 white soldier creature tokens equal to the number of opponents who control more creatures than you": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('heideggerTok')], { pl: 'you', label: 'create Soldiers' })),
  },
  "Legions to Ashes": {
    "exile target nonland permanent an opponent controls and all tokens that player controls with the same name as that permanent": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('legionsAshes')], [{ who: 'perm', f: { notTypes: ['Land'], ctrl: 'opp' }, harm: true }]),
  },
  "Setzer, Wandering Gambler": {
    "when ~ enters, create the blackjack, a legendary 3/3 colorless vehicle artifact token with flying and crew 2": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [{ op: 'token', n: 1, tok: D_fic_leftovers.BLACKJACK }], { subj: 'self', label: 'create The Blackjack' })),
    "whenever a vehicle you control deals combat damage to a player, flip a coin": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('combatDamagePlayer', [D_fic_leftovers.S('setzerFlip')], { subj: 'any', f: { anyType: ['Vehicle'], ctrl: 'you' }, label: 'flip a coin' })),
    "whenever you win a coin flip, create two tapped treasure tokens": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('winFlip', [{ op: 'token', n: 2, tok: D_fic_leftovers.TREASURE, tapped: true }], { pl: 'you', label: 'create Treasures' })),
  },
  "Summon: Good King Mog XII": {
    "ii, iii — whenever you cast a noncreature spell this turn, create a token that's a copy of a non-saga token you control": d => { for (const n of [2, 3]) D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('mogCopyWatch')], { subj: 'self', ifc: { k: 'evAmt', n }, label: `chapter ${n}` })); },
  },
  "Summon: Yojimbo": {
    "i — exile target artifact, enchantment, or tapped creature an opponent controls": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [{ op: 'exile', who: 't0' }], { subj: 'self', ifc: { k: 'evAmt', n: 1 }, label: 'chapter I', tslots: [{ who: 'perm', f: { ctrl: 'opp' }, harm: true }] })),
    "ii, iii — until your next turn, creatures can't attack you unless their controller pays {2} for each of those creatures": d => { for (const n of [2, 3]) D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('yojimboTax')], { subj: 'self', ifc: { k: 'evAmt', n }, label: `chapter ${n}` })); },
    "iv — create x treasure tokens, where x is the number of opponents who control a creature with power 4 or greater": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('yojimboTreasure')], { subj: 'self', ifc: { k: 'evAmt', n: 4 }, label: 'chapter IV' })),
  },
  "Tataru Taru": {
    "scions' secretary — whenever an opponent draws a card, if it isn't that player's turn, create a tapped treasure token. this ability triggers only once each turn": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('drawCard', [{ op: 'token', n: 1, tok: D_fic_leftovers.TREASURE, tapped: true }], { pl: 'opp', ifc: { k: 'notYourTurn' }, once: true, label: "Scions' Secretary" })),
  },
  };
  })(),
  // from ecc-scripts (7 cards)
  ...(() => {
  const { S, T, trig, spell, abil, ELF, SNAKE, ELEMENTAL_RG, ELEMENTAL_W, SAPROLING, RHINO, TREASURE, GY_CREATURE, GY_CREATURE_ANY, GY_CREATURE_OPP, CREATURE, ECC_SCRIPTS } = D_ecc_scripts;
  return {
  'Ashling, the Limitless': {
    'whenever you sacrifice a nontoken elemental, create a token that\'s a copy of it. the token gains haste until end of turn. at the beginning of your next end step, sacrifice it unless you pay {w}{u}{b}{r}{g}': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('sacrificed', [D_ecc_scripts.S('ashlingCopy')], { pl: 'you', subj: 'any', f: { types: ['Elemental'], nontoken: true }, label: 'create a hasty token copy' })),
  },
  'Elemental Spectacle': {
    'vivid — create a number of 5/5 red and green elemental creature tokens equal to the number of colors among permanents you control. then you gain life equal to the number of creatures you control': d =>
      D_ecc_scripts.spell(d, [{ op: 'token', n: { permColors: true }, tok: D_ecc_scripts.ELEMENTAL_RG }, { op: 'gain', n: { count: { types: ['Creature'], ctrl: 'you' } }, pl: 'you' }]),
  },
  'Titan of Industry': {
    'when ~ enters, choose two —\n• destroy target artifact or enchantment.\n• target player gains 5 life.\n• create a 4/4 green rhino warrior creature token.\n• put a shield counter on a creature you control': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [], { subj: 'self', label: 'choose two', modes: { min: 2, max: 2, list: [
        { label: 'Destroy target artifact or enchantment', tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
        { label: 'Target player gains 5 life', tslots: [{ who: 'player' }], effects: [{ op: 'gain', n: 5, pl: 't0' }] },
        { label: 'Create a 4/4 green Rhino Warrior', effects: [{ op: 'token', n: 1, tok: D_ecc_scripts.RHINO }] },
        { label: 'Put a shield counter on a creature you control', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }], effects: [{ op: 'addC', kind: 'shield', n: 1, who: 't0' }] },
      ] } })),
  },
  'Hoofprints of the Stag': {
    '{2}{w}, remove four hoofprint counters from ~: create a 4/4 white elemental creature token with flying. activate only during your turn': d =>
      D_ecc_scripts.abil(d, { label: 'Create a 4/4 Elemental', mana: { generic: 2, W: 1 }, remC: { kind: 'hoofprint', n: 4 }, cond: { k: 'yourTurn' }, effects: [{ op: 'token', n: 1, tok: D_ecc_scripts.ELEMENTAL_W }] }),
  },
  'Village Pillagers': {
    'whenever a creature an opponent controls with a counter on it dies, you create a tapped treasure token': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('dies', [{ op: 'token', n: 1, tok: D_ecc_scripts.TREASURE, tapped: true }], { subj: 'any', f: { types: ['Creature'], ctrl: 'opp', anyCtr: true }, label: 'create a tapped Treasure' })),
  },
  'Ferrafor, Young Yew': {
    'when ~ enters, create a number of 1/1 green saproling creature tokens equal to the number of counters among creatures target player controls': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('ferrafor')], { subj: 'self', label: 'create Saprolings', tslots: [{ who: 'player' }] })),
  },
  'Hapatra, Vizier of Poisons': {
    'whenever you put one or more -1/-1 counters on a creature, create a 1/1 green snake creature token with deathtouch': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('counterPut', [D_ecc_scripts.S('hapatraSnake')], { subj: 'any', f: { types: ['Creature'] }, kindF: '-1/-1', label: 'create a Snake' })),
  },
  };
  })(),
  // from eoc-scripts (5 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Horizon Explorer': {
    'lands you control enter untapped': d => D_eoc_scripts.st(d, { k: 'landsUntapped', who: 'self' }),
    'whenever you attack a player, create a lander token': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('attackPlayer', [{ op: 'token', n: 1, pl: 'you', tok: D_eoc_scripts.LANDER }], { pl: 'you', label: 'create a Lander token' })),
  },
  'Eumidian Hatchery': {
    'when ~ is put into a graveyard from the battlefield, for each hatchling counter on it, create a 1/1 black insect creature token with flying': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('dies', [D_eoc_scripts.S('hatchery')], { subj: 'self', label: 'create Insects for each hatchling counter' })),
  },
  'Scouring Swarm': {
    "whenever you sacrifice a land, create a tapped token that's a copy of ~ if seven or more land cards are in your graveyard. otherwise, create a tapped 1/1 black insect creature token with flying": d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('sacrificed', [D_eoc_scripts.S('scouring')], { pl: 'you', subj: 'any', f: { types: ['Land'] }, label: 'create a Swarm or an Insect' })),
  },
  'Chrome Host Seedshark': {
    "whenever you cast a noncreature spell, incubate x, where x is that spell's mana value": d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('cast', [D_eoc_scripts.S('seedshark')], { pl: 'you', f: { notTypes: ['Creature'] }, label: 'incubate X' })),
  },
  'Threefold Thunderhulk': {
    'whenever ~ enters or attacks, create a number of 1/1 colorless gnome artifact creature tokens equal to its power': d => {
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [{ op: 'token', n: { pow: 'self' }, pl: 'you', tok: D_eoc_scripts.GNOME }], { subj: 'self', label: 'create Gnomes equal to its power' }));
      D_eoc_scripts.trig(d, D_eoc_scripts.T('attacks', [{ op: 'token', n: { pow: 'self' }, pl: 'you', tok: D_eoc_scripts.GNOME }], { subj: 'self', label: 'create Gnomes equal to its power' }));
    },
  },
  };
  })(),
  // from fdc-scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, ZOMBIE, ANGEL, SPIDER, BEAST, DRAGON, TREASURE, ANY, CREATURE, YOUR_CREATURE, OPP_CREATURE, NONLAND, ATTACKER, GY_CREATURE, YOUR_ART, eachOpp, FDC_SCRIPTS } = D_fdc_scripts;
  return {
  'Angelic Sleuth': {
    'whenever another permanent you control leaves the battlefield, if it had counters on it, investigate': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('ltb', [D_fdc_scripts.S('sleuthInv')], { subj: 'any', f: { ctrl: 'you', other: true }, label: 'investigate' })),
  },
  'Endless Ranks of the Dead': {
    'at the beginning of your upkeep, create x 2/2 black zombie creature tokens, where x is half the number of zombies you control, rounded down': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('upkeep', [D_fdc_scripts.S('endlessRanks')], { pl: 'you', label: 'create Zombies equal to half your Zombies' })),
  },
  "Ezuri's Predation": {
    'for each creature your opponents control, create a 4/4 green phyrexian beast creature token. each of those tokens fights a different one of those creatures': d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('ezuriPred')]),
  },
  'Fateful Absence': {
    'destroy target creature or planeswalker. its controller investigates': d =>
      D_fdc_scripts.spell(d, [{ op: 'destroy', who: 't0' }, D_fdc_scripts.S('fatefulInv')], [{ who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] }, harm: true }]),
  },
  'Hit the Mother Lode': {
    "discover 10. if the discovered card's mana value is less than 10, create a number of tapped treasure tokens equal to the difference": d =>
      D_fdc_scripts.spell(d, [{ op: 'discover', n: 10 }, D_fdc_scripts.S('motherLode')]),
  },
  'Kalitas, Traitor of Ghet': {
    'if a nontoken creature an opponent controls would die, instead exile that card and create a 2/2 black zombie creature token': d => { d.kalitas = true; },
  },
  'Speaker of the Heavens': {
    '{t}: create a 4/4 white angel creature token with flying. activate only if you have at least 7 life more than your starting life total and only as a sorcery': d =>
      D_fdc_scripts.abil(d, { label: 'Create an Angel', tap: true, sorcery: true, cond: { k: 'lifeGE', n: 47 }, effects: [{ op: 'token', n: 1, pl: 'you', tok: D_fdc_scripts.ANGEL }] }),
  },
  'Syphon Flesh': {
    'each other player sacrifices a creature. you create a 2/2 black zombie creature token for each creature sacrificed this way': d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('syphonFlesh')]),
  },
  'Wojek Investigator': {
    'at the beginning of your upkeep, investigate once for each opponent who has more cards in hand than you': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('upkeep', [D_fdc_scripts.S('wojek')], { pl: 'you', label: 'investigate for each opponent with a bigger hand' })),
  },
  };
  })(),
  // from b3-scripts (5 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'The Reaver Cleaver': {
    'equipped creature gets +1/+1 and has trample and "whenever ~ deals combat damage to a player or planeswalker, create that many treasure tokens."': d => {
      D_b3_scripts.st(d, { k: 'pt', who: 'attached', p: 1, t: 1 }, { k: 'kw', who: 'attached', kws: ['trample'] },
        { k: 'grantAbil', who: 'attached', grant: { triggers: [D_b3_scripts.T('combatDamagePlayerOrPw', [{ op: 'token', n: 'ev', tok: D_b3_scripts.TREASURE }], { subj: 'self', label: 'create that many Treasures' })] } });
    },
  },
  'Second Harvest': {
    "for each token you control, create a token that's a copy of that permanent": d => D_b3_scripts.spell(d, [D_b3_scripts.S('secondHarvest')]),
  },
  'Ancient Copper Dragon': {
    'whenever ~ deals combat damage to a player, roll a d20. you create a number of treasure tokens equal to the result': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('combatDamagePlayer', [D_b3_scripts.S('copperDragon')], { subj: 'self', label: 'roll a d20; create that many Treasures' })),
  },
  'Forbidden Orchard': {
    'whenever you tap ~ for mana, target opponent creates a 1/1 colorless spirit creature token': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('tappedForMana', [D_b3_scripts.S('orchard')], { subj: 'self', label: 'target opponent creates a Spirit', tslots: [{ who: 'opp' }] })),
  },
  'Monument to Endurance': {
    'whenever you discard a card, choose one that hasn\'t been chosen this turn —\n• draw a card.\n• create a treasure token.\n• each opponent loses 3 life': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('discard', [D_b3_scripts.S('monument')], { pl: 'you', label: 'choose one not chosen this turn' })),
  },
  };
  })(),
  // from b4-scripts (18 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  "Kozilek's Command": {
    'choose two —\n• target player creates x 0/1 colorless eldrazi spawn creature tokens with "sacrifice ~: add {c}."\n• target player scries x, then draws a card.\n• exile target creature with mana value x or less.\n• exile up to x target cards from graveyards': d =>
      D_b4_scripts.modal(d, { min: 2, max: 2, list: [
        { label: 'Target player creates X 0/1 Eldrazi Spawn tokens', tslots: [{ who: 'player', harm: false }], effects: [{ op: 'token', n: 'X', pl: 't0', tok: D_b4_scripts.SPAWN }] },
        { label: 'Target player scries X, then draws a card', tslots: [{ who: 'player', harm: false }], effects: [{ op: 'scry', n: 'X', pl: 't1' }, { op: 'draw', n: 1, pl: 't1' }] },
        { label: 'Exile target creature with mana value X or less', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true, mvLEX: true }], effects: [{ op: 'exile', who: 't2' }] },
        { label: 'Exile up to X target cards from graveyards', tslots: Array.from({ length: 60 }, (_, i): D_b4_scripts.TSlot => ({ who: 'card', f: {}, zoneOwner: 'any', harm: false, opt: true, grp: 3, xIdx: i, xAmt: 'X' })), effects: [{ op: 'exile', who: 'tr:3-62' }] },
      ] }),
  },
  'Warping Wail': {
    'choose one —\n• exile target creature with power or toughness 1 or less.\n• counter target sorcery spell.\n• create a 1/1 colorless eldrazi scion creature token. it has "sacrifice ~: add {c}."': d =>
      D_b4_scripts.modal(d, { min: 1, max: 1, list: [
        { label: 'Exile target creature with power or toughness 1 or less', tslots: [{ who: 'perm', f: { types: ['Creature'], ptOrLE: 1 }, harm: true }], effects: [{ op: 'exile', who: 't0' }] },
        { label: 'Counter target sorcery spell', tslots: [{ who: 'spell', f: { types: ['Sorcery'] }, harm: true }], effects: [{ op: 'counter', who: 't1' }] },
        { label: 'Create a 1/1 Eldrazi Scion token', effects: [{ op: 'token', n: 1, pl: 'you', tok: D_b4_scripts.SCION }] },
      ] }),
  },
  'Koma, Cosmos Serpent': {
    "at the beginning of each upkeep, create a 3/3 blue serpent creature token named ~'s coil": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('upkeep', [{ op: 'token', n: 1, pl: 'you', tok: D_b4_scripts.KOMA_COIL }], { pl: 'any', label: "create Koma's Coil" })),
    "sacrifice another serpent: choose one —\n• tap target permanent. its activated abilities can't be activated this turn.\n• ~ gains indestructible until end of turn": d =>
      D_b4_scripts.abil(d, { label: 'Sacrifice another Serpent: choose one', sacF: { f: { types: ['Serpent'] }, n: 1, other: true }, effects: [], modes: { min: 1, max: 1, list: [
        { label: "Tap target permanent; its activated abilities can't be activated this turn", tslots: [{ who: 'perm', f: { types: ['Permanent'] }, harm: true }], effects: [{ op: 'tap', who: 't0' }, { op: 'grant', who: 't0', kw: ['_cantactivate'] }] },
        { label: 'Koma gains indestructible until end of turn', effects: [{ op: 'grant', who: 'self', kw: ['indestructible'] }] },
      ] } }),
  },
  'Kambal, Profiteering Mayor': {
    'whenever one or more tokens your opponents control enter, for each of them, create a tapped token that\'s a copy of it. this ability triggers only once each turn': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [{ op: 'copyTok', n: 1, who: 'evAll', tapped: true }], { subj: 'any', f: { token: true, ctrl: 'opp' }, batch: true, once: true, label: 'copy those tokens (tapped)' })),
  },
  // ---- 4b: replacement effects and rules ----
  'Chatterfang, Squirrel General': {
    'if one or more tokens would be created under your control, those tokens plus that many 1/1 green squirrel creature tokens are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', pl: 'you', instead: { k: 'plusTokN', tok: D_b4_scripts.SQUIRREL, n: 1 } }),
    '{b}, sacrifice x squirrels: target creature gets +x/-x until end of turn': d =>
      D_b4_scripts.abil(d, { label: 'Sacrifice X Squirrels: target creature gets +X/-X until end of turn', mana: D_b4_scripts.cost(0, { B: 1 }), sacF: { f: { types: ['Squirrel'] }, n: 0 }, sacX: true, tslots: [{ who: 'perm', f: { types: ['Creature'] } }], effects: [D_b4_scripts.S('chatterfangPump')] }),
  },
  'Primal Vigor': {
    'if one or more tokens would be created, twice that many of those tokens are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', instead: { k: 'mul', n: 2 } }),
    'if one or more +1/+1 counters would be put on a creature, twice that many +1/+1 counters are put on that creature instead': d =>
      (d.replacements ??= []).push({ ev: 'counters', f: { types: ['Creature'] }, ctrKind: '+1/+1', instead: { k: 'mul', n: 2 } }),
  },
  'Stridehangar Automaton': {
    'if one or more artifact tokens would be created under your control, those tokens plus an additional 1/1 colorless thopter artifact creature token with flying are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', pl: 'you', tokenF: { types: ['Artifact'] }, instead: { k: 'plusTok1', tok: D_b4_scripts.THOPTER } }),
  },
  'Peregrin Took': {
    'if one or more tokens would be created under your control, those tokens plus an additional food token are created instead': d =>
      (d.replacements ??= []).push({ ev: 'token', pl: 'you', instead: { k: 'plusTok1', tok: D_b4_scripts.FOOD } }),
  },
  'Ominous Seas': {
    'remove eight foreshadow counters from ~: create an 8/8 blue kraken creature token': d =>
      D_b4_scripts.abil(d, { label: 'Remove eight foreshadow counters: create an 8/8 blue Kraken', remC: { kind: 'foreshadow', n: 8 }, effects: [{ op: 'token', n: 1, tok: D_b4_scripts.KRAKEN }] }),
  },
  'Twitching Doll': {
    '{t}, sacrifice ~: create a 2/2 green spider creature token with reach for each counter on ~. activate only as a sorcery': d =>
      D_b4_scripts.abil(d, { label: 'Sacrifice: create a 2/2 Spider with reach for each counter on it', tap: true, sac: true, sorcery: true, effects: [D_b4_scripts.S('twitchingDoll')] }),
  },
  'Cavern-Hoard Dragon': {
    '~ costs {x} less to cast, where x is the greatest number of artifacts an opponent controls': d => { d.selfCostLess = { n: 1, per: { maxOppArts: true } }; },
    'whenever ~ deals combat damage to a player, you create a treasure token for each artifact that player controls': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('combatDamagePlayer', [D_b4_scripts.S('cavernHoard')], { subj: 'self', label: 'create a Treasure for each artifact that player controls' })),
  },
  'Call the Coppercoats': {
    'strive — ~ costs {1}{w} more to cast for each target beyond the first': d => { d.strive = true; d.striveCost = { generic: 1, W: 1 }; },
    'choose any number of target opponents. create x 1/1 white human soldier creature tokens, where x is the number of creatures those opponents control': d => {
      d.spell = { effects: [D_b4_scripts.S('coppercoats')], tslots: Array.from({ length: 3 }, () => ({ who: 'opp' as const, opt: true, grp: 0, harm: false })) };
    },
  },
  'Kazuul, Tyrant of the Cliffs': {
    "whenever a creature an opponent controls attacks, if you're the defending player, create a 3/3 red ogre creature token unless that creature's controller pays {3}": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('attacks', [D_b4_scripts.S('kazuul')], { subj: 'any', f: { ctrl: 'opp', types: ['Creature'] }, label: "create a 3/3 Ogre unless that creature's controller pays {3}" })),
  },
  'Molten Duplication': {
    "create a token that's a copy of target artifact or creature you control, except it's an artifact in addition to its other types. it gains haste until end of turn. sacrifice it at the beginning of the next end step": d =>
      D_b4_scripts.spell(d, [D_b4_scripts.D('moltenDup')], [{ who: 'perm', f: { anyType: ['Artifact', 'Creature'], ctrl: 'you' }, harm: false }]),
  },
  'Jaxis, the Troublemaker': {
    '{r}, {t}, discard a card: create a token that\'s a copy of another target creature you control. it gains haste and "when ~ dies, draw a card." sacrifice it at the beginning of the next end step. activate only as a sorcery': d =>
      D_b4_scripts.abil(d, { label: 'Discard a card: create a token copy of another target creature you control', mana: D_b4_scripts.cost(0, { R: 1 }), tap: true, discard: 1, sorcery: true, tslots: [{ ...D_b4_scripts.YOUR_CREATURE_T, f: { types: ['Creature'], ctrl: 'you', other: true } }], effects: [D_b4_scripts.D('jaxis')] }),
  },
  'Vaultborn Tyrant': {
    "when ~ dies, if it's not a token, create a token that's a copy of it, except it's an artifact in addition to its other types": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('dies', [D_b4_scripts.D('vaultborn')], { subj: 'self', ifc: { k: 'not', c: { k: 'token' } } as never, label: "create an artifact token copy of it" })),
  },
  'For the Common Good': {
    'create x tokens that are copies of target token you control. then tokens you control gain indestructible until your next turn. you gain 1 life for each token you control': d =>
      D_b4_scripts.spell(d, [D_b4_scripts.D('commonGood')], [{ who: 'perm', f: { token: true, ctrl: 'you' }, harm: false }]),
  },
  'Bonehoard Dracosaur': {
    'at the beginning of your upkeep, exile the top two cards of your library. you may play them this turn. if you exiled a land card this way, create a 3/1 red dinosaur creature token. if you exiled a nonland card this way, create a treasure token': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('upkeep', [D_b4_scripts.D('dracosaur')], { pl: 'you', label: 'exile the top two cards; Dinosaur / Treasure' })),
  },
  };
  })(),
  // from b4e-scripts (2 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, TREASURE, diesReturn, grantEot, CD_PLAYER_DRAW, B4E_SCRIPTS } = D_b4e_scripts;
  return {
  'Fake Your Own Death': {
    'until end of turn, target creature gets +2/+0 and gains "when ~ dies, return it to the battlefield tapped under its owner\'s control and you create a treasure token."': d =>
      D_b4e_scripts.spell(d, [{ op: 'pump', who: 't0', n: 2, m: 0 }, D_b4e_scripts.grantEot(D_b4e_scripts.diesReturn('retTap', [{ op: 'token', tok: D_b4e_scripts.TREASURE, n: 1 } as D_b4e_scripts.Effect], 'return it tapped; you create a Treasure'))], [D_b4e_scripts.CREATURE]),
  },
  'Sticky Fingers': {
    'enchanted creature has menace and "whenever ~ deals combat damage to a player, create a treasure token."': d => {
      D_b4e_scripts.st(d, { k: 'kw', who: 'attached', kws: ['menace'] });
      D_b4e_scripts.trig(d, D_b4e_scripts.T('combatDamagePlayer', [{ op: 'token', tok: D_b4e_scripts.TREASURE, n: 1 } as D_b4e_scripts.Effect], { subj: 'attached', label: 'create a Treasure token' }));
    },
  },
  };
  })(),
  // from b4f-scripts (3 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, ANY, GY_CREATURE, B4F_SCRIPTS } = D_b4f_scripts;
  return {
  'Wurmcoil Engine': {
    'when ~ dies, create a 3/3 colorless phyrexian wurm artifact creature token with deathtouch and a 3/3 colorless phyrexian wurm artifact creature token with lifelink': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('dies', [D_b4f_scripts.E('wurmcoil')], { subj: 'self', label: 'create two Wurm tokens' })),
  },
  'Ocelot Pride': {
    "at the beginning of your end step, if you gained life this turn, create a 1/1 white cat creature token. then if you have the city's blessing, for each token you control that entered this turn, create a token that's a copy of it": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('endStep', [D_b4f_scripts.E('ocelot')], { pl: 'you', ifc: { k: 'lifeGainedThisTurn', n: 1 }, label: 'create a Cat; copy tokens' })),
  },
  'Terastodon': {
    'when ~ enters, you may destroy up to three target noncreature permanents. for each permanent put into a graveyard this way, its controller creates a 3/3 green elephant creature token': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('terastodon')], { subj: 'self', label: 'you may destroy up to three target noncreature permanents', tslots: Array.from({ length: 3 }, (_, i) => ({ who: 'perm' as const, f: { notTypes: ['Creature'] }, opt: true, harm: true, grp: 1, distinct: i > 0 })) })),
  },
  };
  })(),
  // from b4g-scripts (9 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Renewed Solidarity": {
    "at the beginning of your end step, for each token you control of the chosen type that entered this turn, create a token that's a copy of it": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('endStep', [D_b4g_scripts.E('renewed')], { pl: 'you', label: 'copy tokens of the chosen type that entered this turn' })),
  },
  "Smuggler's Share": {
    "at the beginning of each end step, draw a card for each opponent who drew two or more cards this turn, then create a treasure token for each opponent who had two or more lands enter the battlefield under their control this turn": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('endStep', [D_b4g_scripts.E('smuggler')], { pl: 'any', label: 'draw / Treasure for opponents who drew or played lands' })),
  },
  "Teval's Judgment": {
    "whenever one or more cards leave your graveyard, choose one that hasn't been chosen this turn —\n• draw a card.\n• create a treasure token.\n• create a 2/2 black zombie druid creature token": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('b4gGyLeave', [D_b4g_scripts.E('teval')], { pl: 'you', label: 'choose one that hasn\'t been chosen this turn' })),
  },
  "The Skullspore Nexus": {
    "whenever one or more nontoken creatures you control die, create a green fungus dinosaur creature token with base power and toughness each equal to the total power of those creatures": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('dies', [D_b4g_scripts.E('skullspore')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you', nontoken: true }, batch: true, label: 'Fungus Dinosaur token' })),
    "{2}, {t}: double target creature's power until end of turn": d => D_b4g_scripts.abil(d, { label: 'Double target creature power', mana: D_b4g_scripts.cost(2), tap: true, tslots: [D_b4g_scripts.CREATURE], effects: [D_b4g_scripts.E('dblPower')] }),
  },
  "Blood Money": {
    "destroy all creatures. for each nontoken creature destroyed this way, you create a tapped treasure token": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('bloodMoney')]),
  },
  "Overlord of the Hauntwoods": {
    "whenever ~ enters or attacks, create a tapped colorless land token named everywhere that is every basic land type": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('everywhere')], { subj: 'self', label: 'Everywhere token' }), D_b4g_scripts.T('attacks', [D_b4g_scripts.E('everywhere')], { subj: 'self', label: 'Everywhere token' })),
  },
  "Battle Angels of Tyr": {
    "whenever ~ deals combat damage to a player, draw a card if that player has more cards in hand than each other player. then you create a treasure token if that player controls more lands than each other player. then you gain 3 life if that player has more life than each other player": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('combatDamagePlayer', [D_b4g_scripts.E('battleAngels')], { subj: 'self', pl: 'opp', label: 'draw, Treasure, life' })),
  },
  "The Council of Four": {
    "whenever a player draws their second card during their turn, you draw a card": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('drawCard', [D_b4g_scripts.E('councilDraw')], { pl: 'any', nth: { k: 'draw', n: 2 }, label: 'draw a card' })),
    "whenever a player casts their second spell during their turn, you create a 2/2 white knight creature token": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('cast', [D_b4g_scripts.E('councilCast')], { subj: 'any', pl: 'any', nth: { k: 'n', n: 2 }, label: 'Knight token' })),
  },
  "Quartzwood Crasher": {
    "whenever one or more creatures you control with trample deal combat damage to a player, create an x/x green dinosaur beast creature token with trample, where x is the amount of damage those creatures dealt to that player": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('combatBatch', [D_b4g_scripts.E('quartz')], { pl: 'you', label: 'Dinosaur Beast token' })),
  },
  };
  })(),
  // from p3c-scripts (2 cards)
  ...(() => {
  const { S, T, trig, spell, OPP, PLAYER, P3C_SCRIPTS } = D_p3c_scripts;
  return {
  'Charismatic Conqueror': {
    "whenever an artifact or creature an opponent controls enters untapped, they may tap that permanent. if they don't, you create a 1/1 white vampire creature token with lifelink": d =>
      D_p3c_scripts.trig(d, D_p3c_scripts.T('etb', [D_p3c_scripts.S('charismatic')], { subj: 'any', f: { anyType: ['Artifact', 'Creature'], ctrl: 'opp' }, p3cUntapped: true, label: 'that opponent may tap it; otherwise create a Vampire' } as Partial<D_p3c_scripts.TriggerDef>)),
  },
  'Seize the Spotlight': {
    "each opponent chooses fame or fortune. for each player who chose fame, gain control of a creature that player controls until end of turn. untap those creatures and they gain haste until end of turn. for each player who chose fortune, you draw a card and create a treasure token": d =>
      D_p3c_scripts.spell(d, [D_p3c_scripts.S('seize')]),
  },
  };
  })(),
  // from p3d-scripts (4 cards)
  ...(() => {
  const { S, T, trig, stat, ATTACKED, boast, P3D_BOAST, P3D_SCRIPTS } = D_p3d_scripts;
  return {
  'Curse of Opulence': { [D_p3d_scripts.ATTACKED + 'create a gold token. each opponent attacking that player does the same']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('attackPlayer', 'opulence', 'attacked', 'create a Gold token; each opponent attacking that player does the same')) },
  'Curse of Disturbance': { [D_p3d_scripts.ATTACKED + 'create a 2/2 black zombie creature token. each opponent attacking that player does the same']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('attackPlayer', 'disturbance', 'attacked', 'create a Zombie token; each opponent attacking that player does the same')) },
  'Curse of the Restless Dead': { ['whenever a land enchanted player controls enters, you create a 2/2 black zombie creature token with decayed']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('etb', 'restlessDead', 'etbLandCtl', 'create a 2/2 black Zombie token with decayed', { subj: 'any', f: { types: ['Land'] } })) },
  'Springheart Nantuko': { "landfall — whenever a land you control enters, you may pay {1}{g} if ~ is attached to a creature you control. if you do, create a token that's a copy of that creature. if you didn't create a token this way, create a 1/1 green insect creature token": d => D_p3d_scripts.trig(d, D_p3d_scripts.T('etb', 'springheart', undefined, "you may pay {1}{G} to copy the enchanted creature; otherwise create an Insect", { subj: 'any', f: { types: ['Land'], ctrl: 'you' } })) },
  };
  })(),
  // from p4b-scripts (1 cards)
  ...(() => {
  const { S, P4B_SCRIPTS, NL, airbendTrig, MORE, manyAir, ALLY, MORE2 } = D_p4b_scripts;
  return {
  'Appa, Steadfast Guardian': {
    'when ~ enters, airbend any number of other target nonland permanents you control': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'airbend any number of other target nonland permanents you control', tslots: D_p4b_scripts.manyAir({ who: 'perm', f: { notTypes: ['Land'], ctrl: 'you', other: true } }), effects: [D_p4b_scripts.S('airbendTargets')] });
    },
    'whenever you cast a spell from exile, create a 1/1 white ally creature token': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'cast', subj: 'any', pl: 'you', b4eFromExile: true, label: 'create a 1/1 white Ally creature token', effects: [{ op: 'token', n: 1, tok: D_p4b_scripts.ALLY }] } as D_p4b_scripts.TriggerDef);
    },
  },
  };
  })(),
};

export function h_b3_run_secondHarvest(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { const toks = P.battlefield.filter(c => c.token); for (const t of toks) S_b3_run.tokenCopy(g, me, t); S_b3_run.log(g, `${srcName} copies ${toks.length} token${toks.length === 1 ? '' : 's'}.`); }); return true;
}

export function h_b3_run_copperDragon(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const rk = 'roll'; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(S_b3_run.rand(g) * 20);
      once('x', () => { const n = ctx.ans[rk] as number; for (let i = 0; i < n; i++) S_b3_run.createToken(g, me, S_b3_run.TREASURE); S_b3_run.log(g, `${srcName} rolls ${n}: ${P.name} creates ${n} Treasure tokens.`); });
      return true; }
}

export function h_b3_run_orchard(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const pid = ctx.item.targets?.[0]?.player; once('x', () => { if (pid !== undefined && !g.players[pid].lost) S_b3_run.createToken(g, pid, S_b3_run.SPIRIT); }); return true; }
}

export function h_b3_run_monument(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); if (!src) return true;
      if (src.monT !== g.turn) { src.monT = g.turn; src.monUsed = []; }
      const opts = ['Draw a card', 'Create a Treasure token', 'Each opponent loses 3 life'].filter(o => !(src.monUsed ?? []).includes(o));
      if (!opts.length) return true;
      const ch = opts.length === 1 && !P.human ? opts[0] : api.ask<string>(key, { pid: me, kind: 'color', options: opts, text: `${srcName}: choose one that hasn't been chosen this turn.` });
      once('x', () => {
        (src.monUsed ??= []).push(ch);
        if (ch === 'Draw a card') S_b3_run.draw(g, me, 1);
        else if (ch === 'Create a Treasure token') S_b3_run.createToken(g, me, S_b3_run.TREASURE);
        else for (const o of S_b3_run.opponents(g, me)) S_b3_run.loseLife(g, o.id, 3);
      });
      return true; }
}

export // ---- 4b: replacement effects and rules ----
function h_b4_run_chatterfangPump(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const c = S_b4_run.tgt(g, ctx); const x = ctx.item.x ?? 0; if (!c || !S_b4_run.findCard(g, c.uid) || !x) return; c.pp += x; c.pt -= x; S_b4_run.log(g, `${S_b4_run.nm(c)} gets +${x}/-${x} until end of turn.`); }); return true;
}

export function h_b4_run_twitchingDoll(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const src = g.players.flatMap(p => [...p.graveyard, ...p.exile]).find(c => c.uid === ctx.item.sourceUid) ?? S_b4_run.findCard(g, ctx.item.sourceUid);
      const n = Object.values(src?.lastCtrs ?? {}).reduce((x, y) => x + Math.max(0, y), 0);
      for (let i = 0; i < n; i++) S_b4_run.createToken(g, me, S_b4_run.SPIDER);
      S_b4_run.log(g, `${srcName}: ${n} Spider token${n === 1 ? '' : 's'} (${n} counter${n === 1 ? '' : 's'} on it).`);
    }); return true;
}

export function h_b4_run_cavernHoard(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const pid = ctx.item.event?.player; if (pid === undefined) return; const n = g.players[pid].battlefield.filter(c => S_b4_run.isType(c, 'Artifact')).length; for (let i = 0; i < n; i++) S_b4_run.createToken(g, me, S_b4_run.TREASURE); S_b4_run.log(g, `${srcName}: ${P.name} creates ${n} Treasure token${n === 1 ? '' : 's'}.`); }); return true;
}

export // ---- 4c: costs and combat ----
function h_b4_run_coppercoats(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const tg = (ctx.item.targets ?? []).filter((t): t is { player: number } => !!t && t.player !== undefined).map(t => t.player);
      const n = [...new Set(tg)].reduce((s, pid) => s + g.players[pid].battlefield.filter(c => S_b4_run.isType(c, 'Creature')).length, 0);
      for (let i = 0; i < n; i++) S_b4_run.createToken(g, me, S_b4_run.SOLDIER);
      S_b4_run.log(g, `${srcName}: ${P.name} creates ${n} 1/1 white Human Soldier token${n === 1 ? '' : 's'}.`);
    }); return true;
}

export function h_b4_run_kazuul(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const defPid = ctx.item.event?.player; if (defPid !== me) return;
      const atk = ctx.item.evCard; const by = atk ? S_b4_run.ctl(atk) : undefined; if (by === undefined || by === me) return;
      const cost = { generic: 3 }; const can = !!S_b4_run.planPayment(g.players[by], cost);
      const pays = can && S_b4_run.yes(api, ':pay', by, `${srcName}: pay {3}? If you don't, ${P.name} creates a 3/3 red Ogre creature token.`);
      if (pays && S_b4_run.pay(g, g.players[by], cost)) { S_b4_run.log(g, `${g.players[by].name} pays {3} (${srcName}).`); return; }
      S_b4_run.createToken(g, me, S_b4_run.OGRE); S_b4_run.log(g, `${srcName}: ${P.name} creates a 3/3 red Ogre creature token.`);
    }); return true;
}

export function h_b4d_run_feldon_moltenDup_jaxis(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const t = S_b4d_run.tgt(g, ctx); if (!t) return true;
      if (kind === 'feldon' && S_b4d_run.locate(g, t.uid)?.zone !== 'graveyard') return true;
      if (kind !== 'feldon' && !S_b4d_run.findCard(g, t.uid)) return true;
      once('x', () => {
        const o: S_b4d_run.CopyOpts = kind === 'jaxis' ? { kw: ['haste'], triggers: [{ on: 'x', ev: 'dies', subj: 'self', label: 'When this token dies, draw a card.', effects: [{ op: 'draw', n: 1, pl: 'you' }] } as S_b4d_run.TriggerDef] } : { addTypes: ['Artifact'], kw: ['haste'] };
        // Molten Duplication: "It gains haste until end of turn" is a temporary grant, not a copiable value.
        const c = S_b4d_run.tokenCopyOf(g, me, t, kind === 'moltenDup' ? { addTypes: ['Artifact'] } : o);
        if (kind === 'moltenDup') c.kw = [...(c.kw ?? []), 'haste'];
        S_b4d_run.nextEndStepSac(g, ctx, c);
      });
      return true;
    }
}

export function h_b4d_run_vaultborn(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const me0 = ctx.item.evCard; if (!me0) return true;
      once('x', () => { S_b4d_run.tokenCopyOf(g, me, me0, { addTypes: ['Artifact'] }); });
      return true;
    }
}

export function h_b4d_run_commonGood(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const t = S_b4d_run.tgt(g, ctx); const x = ctx.item.x ?? 0;
      once('x', () => {
        if (t && S_b4d_run.findCard(g, t.uid) && t.token) for (let i = 0; i < x; i++) S_b4d_run.tokenCopyOf(g, me, t);
        for (const c of P.battlefield.filter(c => c.token)) (c.nx ??= { by: me, p: 0, t: 0, kw: [] }).kw.push('indestructible');
        if (P.battlefield.some(c => c.token)) S_b4d_run.log(g, `Tokens ${P.name} controls gain indestructible until ${P.name}'s next turn.`);
        const n = P.battlefield.filter(c => c.token).length; S_b4d_run.gainLife(g, me, n); if (n) S_b4d_run.log(g, `${P.name} gains ${n} life.`);
      });
      return true;
    }
}

export function h_b4d_run_dracosaur(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const kk = `ex:${key}`;
      if (!(kk in ctx.ans)) { const cs = P.library.splice(Math.max(0, P.library.length - 2), 2).reverse(); for (const c of cs) { P.exile.push(c); c.mayPlay = g.turn; } ctx.ans[kk] = cs.map(c => c.uid); S_b4d_run.log(g, `${P.name} exiles ${cs.map(S_b4d_run.nm).join(', ') || 'nothing'} (may play them this turn).`); }
      once('x', () => {
        const cs = (ctx.ans[kk] as number[]).map(u => S_b4d_run.locate(g, u)?.c).filter((c): c is S_b4d_run.Card => !!c);
        if (cs.some(c => S_b4d_run.isType(c, 'Land'))) { S_b4d_run.createToken(g, me, S_b4d_run.DINO); S_b4d_run.log(g, `${P.name} creates a 3/1 red Dinosaur token.`); }
        if (cs.some(c => !S_b4d_run.isType(c, 'Land'))) { S_b4d_run.createToken(g, me, S_b4d_run.TREASURE); S_b4d_run.log(g, `${P.name} creates a Treasure token.`); }
      });
      return true;
    }
}

export function h_b4e_run_blink(api: S_b4e_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
once('x', () => {
      const c = S_b4e_run.findCard(g, ctx.item.sourceUid); if (!c) return;
      S_b4e_run.exileCard(g, c);
      if (c.token) return;
      const l = S_b4e_run.locate(g, c.uid); if (!l || l.zone !== 'exile') return;
      S_b4e_run.moveCard(g, c, 'battlefield', { ctl: me });
      S_b4e_run.log(g, `${S_b4e_run.nm(c)} returns to the battlefield under ${P.name === 'You' ? 'your' : `${P.name}'s`} control.`);
    }); return true;
}

export function h_b4f_run_wurmcoil(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { S_b4f_run.createToken(g, me, S_b4f_run.WURM_DT); S_b4f_run.createToken(g, me, S_b4f_run.WURM_LL); S_b4f_run.log(g, 'Wurmcoil Engine: two 3/3 Phyrexian Wurm tokens.'); }); return true;
}

export function h_b4f_run_terastodon(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const ts = (item.targets ?? []).map(t => t?.card !== undefined ? S_b4f_run.findCard(g, t.card) : undefined).filter((c): c is S_b4f_run.Card => !!c);
      once('x', () => {
        const done: { ctl: number }[] = [];
        for (const c of ts) { const who = S_b4f_run.ctl(c); const ok = S_b4f_run.destroy(g, c); const l = S_b4f_run.locate(g, c.uid); if (ok && (!l || l.zone === 'graveyard') && !c.token) done.push({ ctl: who }); else if (ok && c.token && l?.zone !== 'exile') done.push({ ctl: who }); }
        for (const d of done) S_b4f_run.createToken(g, d.ctl, S_b4f_run.ELEPHANT);
      });
      return true;
    }
}

export function h_b4f_run_ocelot(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      once('x', () => {
        S_b4f_run.createToken(g, me, S_b4f_run.CAT);
        if (!P.blessing) return;
        const toks = S_b4f_run.bf(g, me).filter(c => c.token && c.enteredTurn === g.turn);
        for (const t of toks) S_b4f_run.copyToken(g, me, t);
        S_b4f_run.log(g, `Ocelot Pride: ${toks.length} token cop${toks.length === 1 ? 'y' : 'ies'}.`);
      });
      return true;
    }
}

export // Renewed Solidarity
function h_b4g_run_renewed(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); const ty = s?.chosenType; if (!ty) return true;
      once('x', () => { const toks = S_b4g_run.bf(g, me).filter(c => c.token && S_b4g_run.isType(c, 'Creature') && S_b4g_run.isTypeOrSub(S_b4g_run.def(c), ty) && c.enteredTurn === g.turn); for (const t of toks) S_b4g_run.copyToken(g, me, t); if (toks.length) S_b4g_run.log(g, `${srcName} creates ${toks.length} token cop${toks.length === 1 ? 'y' : 'ies'}.`); });
      return true;
    }
}

export // Smuggler's Share
function h_b4g_run_smuggler(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => {
        const opps = S_b4g_run.opponents(g, me);
        const dn = opps.filter(o => S_b4g_run.drawnThis(g, o.id) >= 2).length; if (dn) S_b4g_run.draw(g, me, dn);
        const ln = opps.filter(o => { const L = g.b4g?.landsIn[o.id]; return !!L && L.turn === g.turn && L.n >= 2; }).length;
        for (let i = 0; i < ln; i++) S_b4g_run.createToken(g, me, S_b4g_run.TREASURE);
        if (ln) S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} creates ${ln} Treasure token${ln === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export // Teval's Judgment
function h_b4g_run_teval(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); if (!s) return true;
      const ss = s as S_b4g_run.Card & { tvT?: number; tvU?: string[] };
      if (ss.tvT !== g.turn) { ss.tvT = g.turn; ss.tvU = []; }
      const L = ['Draw a card', 'Create a Treasure token', 'Create a 2/2 black Zombie Druid creature token'];
      const opts = L.filter(o => !ss.tvU!.includes(o)); if (!opts.length) return true;
      const ch = opts.length === 1 && !P.human ? opts[0] : S_b4g_run.choose(api, ':m', me, opts, `${srcName}: choose one that hasn't been chosen this turn.`);
      once('x', () => { ss.tvU!.push(ch); if (ch === L[0]) S_b4g_run.draw(g, me, 1); else if (ch === L[1]) S_b4g_run.createToken(g, me, S_b4g_run.TREASURE); else S_b4g_run.createToken(g, me, { name: 'Zombie Druid', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie', 'Druid'] }); });
      return true;
    }
}

export // The Skullspore Nexus
function h_b4g_run_skullspore(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const dead = ((item as { evCards?: S_b4g_run.Card[] }).evCards ?? (item.evCard ? [item.evCard] : []));
      once('x', () => {
        const tot = dead.reduce((a, c) => a + (c.lki?.p ?? S_b4g_run.def(c).power ?? 0), 0); const n = Math.max(0, tot);
        S_b4g_run.createToken(g, me, { name: 'Fungus Dinosaur', p: n, t: n, colors: ['G'], types: ['Creature'], sub: ['Fungus', 'Dinosaur'] });
        S_b4g_run.log(g, `${srcName} creates a ${n}/${n} Fungus Dinosaur token.`);
      });
      return true;
    }
}

export function h_b4g_run_dblPower(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { const c = S_b4g_run.tgtCard(api); if (c && S_b4g_run.findCard(g, c.uid)) { const p = S_b4g_run.power(g, c); c.pp += p; S_b4g_run.log(g, `${S_b4g_run.nm(c)}'s power is doubled.`); } }); return true; }
}

export // Blood Money
function h_b4g_run_bloodMoney(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => {
        const cs = S_b4g_run.allCreatures(g); let n = 0;
        for (const c of cs) { if (!S_b4g_run.findCard(g, c.uid)) continue; const tok = !!c.token; if (S_b4g_run.destroy(g, c) !== false && !S_b4g_run.findCard(g, c.uid) && !tok) n++; }
        S_b4g_run.checkState(g);
        // destroyed creatures are those no longer on the battlefield
        n = cs.filter(c => !c.token && !S_b4g_run.findCard(g, c.uid) && ((c as S_b4g_run.Card & { leftTo?: string }).leftTo === 'graveyard' || c.token)).length;
        for (let i = 0; i < n; i++) S_b4g_run.createToken(g, me, S_b4g_run.TREASURE, { tapped: true });
        if (n) S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} creates ${n} tapped Treasure token${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export // Overlord of the Hauntwoods
function h_b4g_run_everywhere(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { S_b4g_run.createToken(g, me, S_b4g_run.EVERYWHERE, { tapped: true }); S_b4g_run.log(g, `${srcName} creates a tapped Everywhere token.`); }); return true; }
}

export // Battle Angels of Tyr
function h_b4g_run_battleAngels(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const v = item.event?.player; if (v === undefined) return true;
      once('x', () => {
        const others = g.players.filter(q => q.id !== v && !q.lost);
        if (others.every(q => g.players[v].hand.length > q.hand.length)) S_b4g_run.draw(g, me, 1);
        if (others.every(q => S_b4g_run.landsOf(g, v).length > S_b4g_run.landsOf(g, q.id).length)) S_b4g_run.createToken(g, me, S_b4g_run.TREASURE);
        if (others.every(q => g.players[v].life > q.life)) S_b4g_run.gainLife(g, me, 3);
      });
      return true;
    }
}

export // The Council of Four
function h_b4g_run_councilDraw(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const who = item.event?.player; if (who === undefined || g.active !== who) return true; once('x', () => S_b4g_run.draw(g, me, 1)); return true; }
}

export function h_b4g_run_councilCast(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const who = item.event?.player; if (who === undefined || g.active !== who) return true; once('x', () => { S_b4g_run.createToken(g, me, { name: 'Knight', p: 2, t: 2, colors: ['W'], types: ['Creature'], sub: ['Knight'] }); }); return true; }
}

export // Quartzwood Crasher
function h_b4g_run_quartz(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => {
        const hits = (g as S_b4g_run.Game & { b4gHits?: { src: number; ctl: number; player: number; amt: number; trample: boolean }[] }).b4gHits ?? [];
        const to = (item.event as { b4gTo?: number } | undefined)?.b4gTo;
        const players = to !== undefined ? [to] : [...new Set(hits.filter(h => h.ctl === me && h.trample).map(h => h.player))];
        for (const pl of players) { const x = hits.filter(h => h.ctl === me && h.trample && h.player === pl).reduce((a, h) => a + h.amt, 0); if (x > 0) S_b4g_run.createToken(g, me, { name: 'Dinosaur Beast', p: x, t: x, colors: ['G'], types: ['Creature'], sub: ['Dinosaur', 'Beast'], kws: ['trample'] }); }
      });
      return true;
    }
}

export // Gleaming Splendor: second card each turn / two players draw
function h_b4g_run_gleamDraw(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => S_b4g_run.createToken(g, me, S_b4g_run.TREASURE)); return true; }
}

export // Charismatic Conqueror: the opponent may tap the permanent that entered; otherwise you create a Vampire.
function h_p3c_run_charismatic(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        const ev = ctx.item.evCard; const c = ev ? S_p3c_run.findCard(g, ev.uid) : undefined;
        let tapped = false;
        if (c && !c.tapped) {
          const them = S_p3c_run.ctl(c);
          tapped = S_p3c_run.askPlayer<boolean>(api, ':tap', { pid: them, kind: 'may', text: `${srcName}: tap ${S_p3c_run.nm(c)}? If you don't, ${P.name} creates a 1/1 white Vampire creature token with lifelink.` },
            () => !(S_p3c_run.isType(c, 'Creature') && !S_p3c_run.def(c).mana?.length));
          if (tapped && S_p3c_run.findCard(g, c.uid) && !c.tapped) { c.tapped = true; S_p3c_run.log(g, `${g.players[them].name} taps ${S_p3c_run.nm(c)}.`); } else tapped = false;
        }
        if (!tapped) { S_p3c_run.createToken(g, me, S_p3c_run.VAMPIRE); S_p3c_run.log(g, `${P.name} creates a 1/1 white Vampire creature token with lifelink.`); }
      });
      return true;
    }
}

export // Seize the Spotlight: each opponent chooses fame or fortune.
function h_p3c_run_seize(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        const fame: number[] = []; let fortune = 0;
        for (const q of S_p3c_run.apnap(g, S_p3c_run.opponents(g, me).map(o => o.id))) {
          const lk = `p3cLog:${q}`;
          const pick = S_p3c_run.askPlayer<string>(api, `:c${q}`, { pid: q, kind: 'color', options: ['Fame', 'Fortune'], text: `${srcName}: choose fame or fortune. Fame: ${P.name} gains control of a creature you control until end of turn (untapped, with haste). Fortune: ${P.name} draws a card and creates a Treasure token.` },
            () => { const cs = g.players[q].battlefield.filter(c => S_p3c_run.isType(c, 'Creature')); return cs.length && Math.max(...cs.map(S_p3c_run.val)) >= 6 ? 'Fortune' : 'Fame'; });
          if (!ctx.ans[lk]) { ctx.ans[lk] = true; S_p3c_run.log(g, `${g.players[q].name} chooses ${pick.toLowerCase()}.`); }
          if (pick === 'Fame') fame.push(q); else fortune++;
        }
        for (const q of fame) {
          const fk = `p3cFame:${q}`; if (ctx.ans[fk]) continue;
          const cs = g.players[q].battlefield.filter(c => S_p3c_run.isType(c, 'Creature'));
          if (!cs.length) continue;
          let c = S_p3c_run.best(cs, 1)[0];
          if (cs.length > 1) {
            const a = S_p3c_run.askPlayer<number[]>(api, `:g${q}`, { pid: me, kind: 'pick', cards: [...cs], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: gain control of a creature ${g.players[q].name} controls until end of turn.` }, () => [c.uid]);
            c = cs.find(x => x.uid === a[0]) ?? c;
          }
          const back = S_p3c_run.ctl(c);
          if (back !== me) { S_p3c_run.changeControl(g, c, me); (g.steals ??= []).push({ uid: c.uid, back }); }
          c.tapped = false; c.kw = [...(c.kw ?? []), 'haste'];
          S_p3c_run.log(g, `${S_p3c_run.nm(c)} is untapped and gains haste until end of turn.`); ctx.ans[fk] = true;
        }
        for (let i = 0; i < fortune; i++) { const ok = `p3cFort:${i}`; if (ctx.ans[ok]) continue; S_p3c_run.draw(g, me, 1); S_p3c_run.createToken(g, me, S_p3c_run.TREASURE); ctx.ans[ok] = true; }
      });
      return true;
    }
}

export function h_ecc_run_ashlingCopy(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_ecc_run.evC(ctx);
      if (!ev || ev.token || !S_ecc_run.isTypeOrSub(S_ecc_run.def(ev), 'Elemental')) return true;
      once('c', () => {
        const tok: S_ecc_run.Card = { uid: g.nextUid++, id: ev.id, owner: me, tapped: false, sick: true, damage: 0, pp: 0, pt: 0, token: true };
        S_ecc_run.enter(g, tok, me, {});
        (tok.kw ??= []).push('haste');
        S_ecc_run.log(g, `${srcName} creates a token copy of ${S_ecc_run.nm(ev)} with haste.`);
        S_ecc_run.addDelayed(g, ctx, {
          at: 'endStep', pid: me, label: `sacrifice ${S_ecc_run.nm(tok)} unless you pay {W}{U}{B}{R}{G}`,
          effects: [{ op: 'script', kind: 'ashlingSacUnless', n: tok.uid }],
        });
      });
      return true;
    }
}

export function h_ecc_run_ashlingSacUnless(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const uid = e.n as number;
      const c = S_ecc_run.findCard(g, uid);
      if (!c) return true;
      const cost = { generic: 0, W: 1, U: 1, B: 1, R: 1, G: 1 };
      const payIt = ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: pay {W}{U}{B}{R}{G} to keep ${S_ecc_run.nm(c)}?` });
      if (payIt) {
        if (!S_ecc_run.pay(g, P, cost)) { S_ecc_run.sacrifice(g, c); S_ecc_run.log(g, `${P.name} can't pay and sacrifices ${S_ecc_run.nm(c)}.`); }
        else S_ecc_run.log(g, `${P.name} pays {W}{U}{B}{R}{G} to keep ${S_ecc_run.nm(c)}.`);
      } else { S_ecc_run.sacrifice(g, c); S_ecc_run.log(g, `${P.name} sacrifices ${S_ecc_run.nm(c)}.`); }
      return true;
    }
}

export function h_ecc_run_ferrafor(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const pid = S_ecc_run.tgtPl(ctx); if (pid === undefined) return true;
      const n = g.players[pid].battlefield.filter(c => S_ecc_run.isType(c, 'Creature')).reduce((s, c) => s + S_ecc_run.totalCtrs(c), 0);
      if (n <= 0) return true;
      once('f', () => {
        for (let i = 0; i < n; i++) S_ecc_run.createToken(g, me, { name: 'Saproling', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Saproling'] });
        S_ecc_run.log(g, `${P.name} creates ${n} Saproling token${n > 1 ? 's' : ''}.`);
      });
      return true;
    }
}

export function h_ecc_run_hapatraSnake(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      if (ctx.item.event?.by !== me) return true;
      once('h', () => { S_ecc_run.createToken(g, me, { name: 'Snake', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Snake'], kws: ['deathtouch'] }); S_ecc_run.log(g, `${P.name} creates a Snake token.`); });
      return true;
    }
}

export function h_eoc_run_hatchery(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_eoc_run.evC(ctx);
      const n = ev ? (ev.lastCtrs?.hatchling ?? ev.counters?.hatchling ?? 0) : 0;
      if (n <= 0) return true;
      once('t', () => {
        const tok = { name: 'Insect', p: 1, t: 1, colors: ['B' as S_eoc_run.Color], types: ['Creature'], sub: ['Insect'], kws: ['flying'] };
        for (let i = 0; i < n; i++) S_eoc_run.createToken(g, me, tok);
        S_eoc_run.log(g, `${srcName} creates ${n} Insect token${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_eoc_run_scouring(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const lands = P.graveyard.filter(c => S_eoc_run.isType(c, 'Land')).length;
      once('t', () => {
        if (lands >= 7) {
          const src = S_eoc_run.srcOf(g, ctx); if (!src) return;
          const id = src.id;
          S_eoc_run.createToken(g, me, id, { tapped: true });
          S_eoc_run.log(g, `${srcName} creates a tapped token copy of itself.`);
        } else {
          S_eoc_run.createToken(g, me, { name: 'Insect', p: 1, t: 1, colors: ['B' as S_eoc_run.Color], types: ['Creature'], sub: ['Insect'], kws: ['flying'] }, { tapped: true });
          S_eoc_run.log(g, `${srcName} creates a tapped Insect token.`);
        }
      });
      return true;
    }
}

export function h_eoc_run_seedshark(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_eoc_run.evC(ctx) ?? g.stack.filter(s => s.kind === 'spell' && s.controller === me).slice(-1)[0]?.card;
      const x = ev ? S_eoc_run.cmc(S_eoc_run.def(ev)) : (ctx.item.event?.mv ?? 0);
      if (x <= 0) return true;
      once('i', () => {
        const tok = S_eoc_run.createToken(g, me, { name: 'Incubator', colors: [] as S_eoc_run.Color[], types: ['Artifact'], sub: ['Incubator'] });
        // Prefer the FRC incubator if registered
        S_eoc_run.addCounters(g, tok, '+1/+1', x);
        S_eoc_run.log(g, `${srcName} incubates ${x}.`);
      });
      return true;
    }
}

export function h_fdc_run_endlessRanks(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const z = P.battlefield.filter(c => S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Zombie')).length;
        const n = Math.floor(z / 2);
        for (let i = 0; i < n; i++) ctx.created.push(S_fdc_run.createToken(g, me, S_fdc_run.ZOMBIE));
        if (n) S_fdc_run.log(g, `${srcName} creates ${n} Zombie token${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_fdc_run_ezuriPred(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const foes = S_fdc_run.opponents(g, me).flatMap(o => o.battlefield.filter(c => S_fdc_run.isType(c, 'Creature')));
        const made: S_fdc_run.Card[] = [];
        for (const _ of foes) made.push(S_fdc_run.createToken(g, me, S_fdc_run.BEAST));
        for (let i = 0; i < Math.min(made.length, foes.length); i++) {
          // fight: each token fights a different creature
          S_fdc_run.dealDamage(g, made[i].id, made[i], { card: foes[i] }, S_fdc_run.power(g, made[i]));
          S_fdc_run.dealDamage(g, foes[i].id, foes[i], { card: made[i] }, S_fdc_run.power(g, foes[i]));
        }
        if (foes.length) S_fdc_run.log(g, `${srcName} creates ${foes.length} Phyrexian Beast${foes.length === 1 ? '' : 's'} and they fight.`);
      });
      return true;
    }
}

export function h_fdc_run_fatefulInv(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_fdc_run.tgt(g, ctx);
      const pid = c ? S_fdc_run.ctl(c) : undefined;
      if (pid === undefined) return true;
      once('x', () => {
        S_fdc_run.createToken(g, pid, { name: 'Clue', colors: [], types: ['Artifact'], preset: 'Clue' });
        S_fdc_run.log(g, `${g.players[pid].name} investigates.`);
      });
      return true;
    }
}

export function h_fdc_run_motherLode(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const hit = ctx.chosen[0];
        const mv = hit ? S_fdc_run.cmc(S_fdc_run.def(hit)) : 10;
        const n = Math.max(0, 10 - mv);
        for (let i = 0; i < n; i++) S_fdc_run.createToken(g, me, S_fdc_run.TREASURE, { tapped: true });
        if (n) S_fdc_run.log(g, `${srcName} creates ${n} tapped Treasure token${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_fdc_run_syphonFlesh(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        let n = 0;
        for (const o of S_fdc_run.opponents(g, me)) {
          const cs = o.battlefield.filter(c => S_fdc_run.isType(c, 'Creature'));
          if (!cs.length) continue;
          const pick = cs.sort((a, b) => S_fdc_run.power(g, a) - S_fdc_run.power(g, b))[0];
          S_fdc_run.sacrifice(g, pick);
          n++;
        }
        for (let i = 0; i < n; i++) S_fdc_run.createToken(g, me, S_fdc_run.ZOMBIE);
        if (n) S_fdc_run.log(g, `${srcName}: ${n} creature${n === 1 ? '' : 's'} sacrificed; ${P.name} creates ${n} Zombie${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_fdc_run_wojek(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const n = S_fdc_run.opponents(g, me).filter(o => o.hand.length > P.hand.length).length;
        for (let i = 0; i < n; i++) S_fdc_run.createToken(g, me, { name: 'Clue', colors: [], types: ['Artifact'], preset: 'Clue' });
        if (n) S_fdc_run.log(g, `${srcName}: ${P.name} investigates ${n} time${n === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_fdc_run_sleuthInv(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = ctx.item.evCard;
      const had = ev && ev.lastCtrs && Object.values(ev.lastCtrs).some(n => n > 0);
      if (!had) return true;
      once('x', () => { S_fdc_run.createToken(g, me, { name: 'Clue', colors: [], types: ['Artifact'], preset: 'Clue' }); S_fdc_run.log(g, `${srcName}: ${P.name} investigates.`); });
      return true;
    }
}

export function h_fic_run_espersMagicite(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('es', () => {
        const exiled: S_fic_run.Card[] = [];
        for (const o of S_fic_run.opponents(g, me)) { exiled.push(...o.graveyard); for (const c of [...o.graveyard]) S_fic_run.exileCard(g, c); }
        const creatures = exiled.filter(c => S_fic_run.isType(c, 'Creature'));
        const pick = creatures.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: creatures, min: 0, max: 1, zone: 'exile', text: 'Create a token copy of one exiled creature card (it becomes an artifact and loses other types)?' }) : [];
        const c = creatures.find(x => pick.includes(x.uid));
        if (c) {
          const tok = S_fic_run.createToken(g, me, c.id);
          tok.addSub = [...(tok.addSub ?? [])];
          // mark as artifact-only types approximately
          S_fic_run.log(g, `${P.name} creates a token copy of ${S_fic_run.nm(c)} as an artifact.`);
        }
      });
      return true;
    }
}

export function h_fic_run_heideggerTok(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('ht', () => {
        const nOpp = S_fic_run.opponents(g, me).filter(o => o.battlefield.filter(c => S_fic_run.isType(c, 'Creature')).length > P.battlefield.filter(c => S_fic_run.isType(c, 'Creature')).length).length;
        for (let i = 0; i < nOpp; i++) S_fic_run.createToken(g, me, S_fic_run.SOLDIER);
        if (nOpp) S_fic_run.log(g, `${P.name} creates ${nOpp} Soldier${nOpp > 1 ? 's' : ''}.`);
      });
      return true;
    }
}

export function h_fic_run_legionsAshes(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t) return true;
      once('la', () => {
        const ctl = t.owner; const name = S_fic_run.def(t).name;
        S_fic_run.exileCard(g, t);
        for (const c of [...g.players[ctl].battlefield].filter(x => x.token && S_fic_run.def(x).name === name)) S_fic_run.exileCard(g, c);
      });
      return true;
    }
}

export function h_fic_run_setzerFlip(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('sf', () => {
        const won = Math.random() < 0.5;
        S_fic_run.log(g, `${P.name} flips a coin and ${won ? 'wins' : 'loses'}.`);
        if (won) {
          // fire winFlip
          const { emit } = { emit: (_g: S_fic_run.Game, ev: string) => { /* deferred to engine hook */ } };
          (g as S_fic_run.Game & { pendingFlip?: number }).pendingFlip = me;
        }
      });
      return true;
    }
}

export function h_fic_run_mogCopyWatch(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('mw', () => {
        (P as { mogCopyT?: number }).mogCopyT = g.turn;
        S_fic_run.log(g, `Whenever ${P.name} casts a noncreature spell this turn, they create a token that's a copy of a non-Saga token they control.`);
      });
      return true;
    }
}

export function h_fic_run_yojimboTax(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('yt', () => { (g as S_fic_run.Game & { yojimboTaxUntil?: number }).yojimboTaxUntil = g.turn + S_fic_run.alive(g).length; S_fic_run.log(g, 'Until your next turn, creatures can\'t attack you unless their controller pays {2} for each.'); });
      return true;
    }
}

export function h_fic_run_yojimboTreasure(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('yj', () => {
        const nT = S_fic_run.opponents(g, me).filter(o => o.battlefield.some(c => S_fic_run.isType(c, 'Creature') && S_fic_run.power(g, c) >= 4)).length;
        for (let i = 0; i < nT; i++) S_fic_run.createToken(g, me, S_fic_run.TREASURE);
      });
      return true;
    }
}

export function h_soc_leftovers_run_forumAttach(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const created = ctx.created[0]; const card = S_soc_leftovers_run.tgt(g, ctx);
      if (created && card && S_soc_leftovers_run.locate(g, card.uid)?.zone === 'graveyard') once('fa', () => {
        S_soc_leftovers_run.moveCard(g, card, 'battlefield', { ctl: me }); card.attachedTo = created.uid;
        S_soc_leftovers_run.log(g, `${P.name} returns ${S_soc_leftovers_run.nm(card)} attached to ${S_soc_leftovers_run.nm(created)}.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_ajaniAttach(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); const tok = ctx.created[0];
      if (ev && tok && S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(ev)).includes('Aura')) {
        const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Attach ${S_soc_leftovers_run.nm(ev)} to the Cat?` });
        if (yes) once('aa', () => { ev.attachedTo = tok.uid; S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(ev)} is attached to ${S_soc_leftovers_run.nm(tok)}.`); });
      }
      return true;
    }
}

export function h_soc_leftovers_run_pianist(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); const n = ev && S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(ev)) >= 5 ? 3 : 1;
      once('pi', () => { for (let i = 0; i < n; i++) S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.ELEM_UR(1, 1)); S_soc_leftovers_run.log(g, `${P.name} creates ${n} Elemental(s).`); });
      return true;
    }
}

export function h_soc_leftovers_run_iterToken(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const tok = ctx.created[ctx.created.length - 1];
      if (tok) once('it', () => { (tok.skw ??= []).push('haste'); S_soc_leftovers_run.delayExileCreated(g, ctx, me, []); (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.turn - 1, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: `sacrifice ${S_soc_leftovers_run.nm(tok)}`, effects: [{ op: 'sacUid', who: `uid:${tok.uid}` } as S_soc_leftovers_run.Effect] }); });
      return true;
    }
}

export function h_soc_leftovers_run_riteRep(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const t = S_soc_leftovers_run.tgt(g, ctx); if (!t) return true;
      const n = ctx.item.kicked ? 5 : 1;
      once('rr', () => { for (let i = 0; i < n; i++) S_soc_leftovers_run.createToken(g, me, t.id); S_soc_leftovers_run.log(g, `${P.name} creates ${n} token cop${n > 1 ? 'ies' : 'y'} of ${S_soc_leftovers_run.nm(t)}.`); });
      return true;
    }
}

export function h_soc_leftovers_run_rionya(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const t = S_soc_leftovers_run.tgt(g, ctx); if (!t) return true;
      const n = 1 + (P.spells?.turn === g.turn ? (P.spells.ins ?? 0) : 0);
      once('ry', () => {
        const cs: S_soc_leftovers_run.Card[] = [];
        for (let i = 0; i < n; i++) { const tok = S_soc_leftovers_run.createToken(g, me, t.id); (tok.skw ??= []).push('haste'); cs.push(tok); }
        S_soc_leftovers_run.delayExileCreated(g, ctx, me, cs);
        S_soc_leftovers_run.log(g, `${P.name} creates ${n} hasty cop${n > 1 ? 'ies' : 'y'} of ${S_soc_leftovers_run.nm(t)}.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_twinflame(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ts = (ctx.item.targets ?? []).map(t => t?.card !== undefined ? S_soc_leftovers_run.findCard(g, t.card) : undefined).filter((c): c is S_soc_leftovers_run.Card => !!c);
      once('tf', () => {
        const cs: S_soc_leftovers_run.Card[] = [];
        for (const t of ts) { const tok = S_soc_leftovers_run.createToken(g, me, t.id); (tok.skw ??= []).push('haste'); cs.push(tok); }
        S_soc_leftovers_run.delayExileCreated(g, ctx, me, cs);
      });
      return true;
    }
}

export function h_soc_leftovers_run_brudiclad(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('bd', () => {
        const toks = P.battlefield.filter(c => !!c.token);
        if (toks.length < 2) return;
        const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: toks, min: 0, max: 1, zone: 'battlefield', text: 'Choose a token. Each other token you control becomes a copy of it.' });
        const t = toks.find(c => a.includes(c.uid));
        if (!t) return;
        for (const o of toks) if (o !== t) S_soc_leftovers_run.becomeCopy(g, o, t);
      });
      return true;
    }
}

export function h_soc_leftovers_run_magmaOpus(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('mo', () => {
        let left = 4;
        for (let i = 0; i < 4 && left > 0; i++) {
          const t = ctx.item.targets?.[i];
          if (!t) continue;
          const n = i === 3 || !ctx.item.targets?.[i + 1] ? left : 1;
          if (t.card !== undefined) { const c = S_soc_leftovers_run.findCard(g, t.card); if (c) S_soc_leftovers_run.dealDamage(g, ctx.item.sourceId, src, { card: c }, n); }
          else if (t.player !== undefined) S_soc_leftovers_run.dealDamage(g, ctx.item.sourceId, src, { player: t.player }, n);
          left -= n;
        }
        for (const i of [4, 5]) { const t = ctx.item.targets?.[i]; if (t?.card !== undefined) { const c = S_soc_leftovers_run.findCard(g, t.card); if (c) c.tapped = true; } }
        S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.ELEM_UR(4, 4));
        S_soc_leftovers_run.draw(g, me, 2);
      });
      return true;
    }
}

export function h_soc_leftovers_run_feralPest(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const c = S_soc_leftovers_run.tgt(g, ctx);
      if (c && S_soc_leftovers_run.isType(c, 'Creature')) once('fp', () => { S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.PEST); });
      return true;
    }
}

export function h_soc_leftovers_run_ribtruss(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const n = src ? S_soc_leftovers_run.ctr(src, '+1/+1') : 0;
      once('rt', () => { for (let i = 0; i < n; i++) S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.PEST); S_soc_leftovers_run.log(g, `${P.name} creates ${n} Pest(s).`); });
      return true;
    }
}

export function h_soc_leftovers_run_jadar(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      if (P.battlefield.some(c => S_soc_leftovers_run.hasDecayed(c))) return true;
      once('jd', () => { S_soc_leftovers_run.createToken(g, me, { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'], kws: ['decayed'] }); });
      return true;
    }
}

export function h_soc_leftovers_run_pestInfest(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('pi2', () => {
        for (const t of ctx.item.targets ?? []) { if (t?.card === undefined) continue; const c = S_soc_leftovers_run.findCard(g, t.card); if (c) { S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(c)} is destroyed.`); S_soc_leftovers_run.moveCard(g, c, 'graveyard'); } }
        const x = S_soc_leftovers_run.evX(ctx); for (let i = 0; i < x * 2; i++) S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.PEST);
      });
      return true;
    }
}

export function h_soc_leftovers_run_gyome(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const n = P.etbT === g.turn ? (P.etbN ?? 0) : 0;
      once('gy', () => { for (let i = 0; i < n; i++) S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.FOOD); S_soc_leftovers_run.log(g, `${P.name} creates ${n} Food token(s).`); });
      return true;
    }
}

export function h_soc_leftovers_run_ceaseless(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('cc', () => {
        let n = 0;
        const yours = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') && !c.token);
        for (const q of g.players) for (const c of [...q.battlefield]) if (S_soc_leftovers_run.isType(c, 'Creature')) {
          if (yours.includes(c)) n++;
          S_soc_leftovers_run.moveCard(g, c, 'graveyard');
        }
        for (let i = 0; i < n; i++) S_soc_leftovers_run.createToken(g, me, { name: 'Spirit', p: 3, t: 2, colors: ['R', 'W'], types: ['Creature'], sub: ['Spirit'] });
      });
      return true;
    }
}

export function h_soc_leftovers_run_skyclaveLink(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const t = S_soc_leftovers_run.tgt(g, ctx); if (t && src) once('skl', () => { t.exBy = src.uid; });
      return true;
    }
}

export function h_soc_leftovers_run_skyclaveLeave(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('skv', () => {
        for (const q of g.players) {
          const c = q.exile.find(x => x.exBy === ctx.item.sourceUid);
          if (c) { const x = S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)); S_soc_leftovers_run.createToken(g, c.owner, { name: 'Illusion', p: x, t: x, colors: ['U'], types: ['Creature'], sub: ['Illusion'] }); }
        }
      });
      return true;
    }
}

export function h_soc_leftovers_run_curseSwine(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('cs', () => {
        for (const t of ctx.item.targets ?? []) {
          if (t?.card === undefined) continue;
          const c = S_soc_leftovers_run.findCard(g, t.card); if (!c) continue;
          const owner = c.owner; S_soc_leftovers_run.exileCard(g, c);
          S_soc_leftovers_run.createToken(g, owner, { name: 'Boar', p: 2, t: 2, colors: ['G'], types: ['Creature'], sub: ['Boar'] });
        }
      });
      return true;
    }
}

export function h_soc_leftovers_run_goldvein(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx) ?? src; const n = ev?.lki?.p ?? (ev ? (S_soc_leftovers_run.def(ev).power ?? 0) : 0);
      once('gv', () => { for (let i = 0; i < n; i++) S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.TREASURE, { tapped: true }); });
      return true;
    }
}

export function h_soc_leftovers_run_gooseFood(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const x = S_soc_leftovers_run.evX(ctx); const n = Math.ceil(x / 2);
      once('gf', () => { for (let i = 0; i < n; i++) S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.FOOD); });
      return true;
    }
}

export function h_frc_sunfall(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const pack = S_frc.held(g, key, () => { const n = g.players.flatMap(p => p.battlefield).filter(c => S_frc.isType(c, 'Creature')).length; for (const c of g.players.flatMap(p => [...p.battlefield])) if (S_frc.isType(c, 'Creature')) S_frc.exileCard(g, c); return Array.from({ length: n }, () => ({ uid: -1 } as S_frc.Card)); });
      once('t', () => { if (!pack.length) return; const tok = S_frc.createToken(g, me, S_frc.ensureIncubator()); S_frc.addCounters(g, tok, '+1/+1', pack.length); S_frc.log(g, `${P.name} incubates ${pack.length}.`); });
      return true;
    }
}

export function h_frc_whiteSun(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const x = ctx.item.x ?? 0;
      once('w', () => {
        if (x) { S_frc.gainLife(g, me, x); S_frc.log(g, `${P.name} gains ${x} life.`); }
        const made: S_frc.Card[] = []; for (let i = 0; i < x; i++) made.push(S_frc.createToken(g, me, S_frc.MITE));
        if (x >= 5) for (const c of g.players.flatMap(p => [...p.battlefield])) if (S_frc.isType(c, 'Creature') && !made.includes(c)) S_frc.destroy(g, c);
        if (x) S_frc.log(g, `${P.name} creates ${x} Phyrexian Mite token${x === 1 ? '' : 's'}${x >= 5 ? ' and destroys every other creature' : ''}.`);
      });
      return true;
    }
}

export function h_frc_occult(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const x = ctx.item.x ?? 0;
      once('d', () => { if (x) { S_frc.draw(g, me, x); S_frc.log(g, `${P.name} draws ${x}.`); } });
      const n = Math.min(x, P.hand.length);
      const u = n ? ask<number[]>(key, { pid: me, kind: 'pick', cards: [...P.hand], min: n, max: n, zone: 'hand', text: `${srcName}: discard ${n} card${n === 1 ? '' : 's'}.` }) : [];
      once('s', () => {
        const cs = u.map(id => P.hand.find(c => c.uid === id)).filter((c): c is S_frc.Card => !!c);
        const kinds = new Set<string>(); for (const c of cs) { S_frc.discardCard(g, c); for (const t of S_frc.typesOf(c)) kinds.add(t); }
        for (let i = 0; i < kinds.size; i++) S_frc.createToken(g, me, S_frc.SPIRIT);
        if (kinds.size) S_frc.log(g, `${P.name} creates ${kinds.size} Spirit token${kinds.size === 1 ? '' : 's'} (${[...kinds].join(', ')}).`);
      });
      return true;
    }
}

export function h_frc_windcrag(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const s = ctx.item.card; if (!s) return true;
      const mode = ask<string>(key, { pid: me, kind: 'color', options: ['Mardu', 'Jeskai'], text: `${srcName}: choose Mardu or Jeskai.` });
      once('m', () => { s.siege = mode === 'Mardu' ? 'mardu' : 'jeskai'; s.atkTwice = s.siege === 'mardu' || undefined; S_frc.log(g, `${P.name} chooses ${mode}.`); });
      return true;
    }
}

export function h_frc_windUp(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const s = S_frc.findCard(g, ctx.item.sourceUid); if (!s || s.siege !== 'jeskai') return true;
      once('g', () => { const c = S_frc.createToken(g, me, { ...S_frc.GOBLIN, kws: ['lifelink', 'haste'] }); S_frc.log(g, `${P.name} creates a Goblin with lifelink and haste.`); void c; });
      return true;
    }
}

export function h_trek_borgIncursion(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const col = S_trek.asColor(ask<string>(key, { pid: me, kind: 'color', options: S_trek.COLORS, text: 'Choose a color. Artifact creatures you control gain protection from that color until end of turn.' }));
      once('g', () => {
        for (const c of P.battlefield) if (S_trek.isType(c, 'Artifact') && S_trek.isType(c, 'Creature')) {
          (c.kw ??= []).push(`protection from ${{ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' }[col]}`);
          (c as S_trek.Card & { protEot?: number }).protEot = g.turn;
        }
        S_trek.log(g, `Artifact creatures ${P.name} controls gain protection from ${col} until end of turn.`);
      });
      return true;
    }
}

export function h_trek_fractured(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const t = S_trek.tCard(g, ctx, 0); if (!t) return true;
      const ownerCtl = /* controller before exile */ (t as S_trek.Card);
      const ctlId = ((): number => {
        for (const p of g.players) if (p.battlefield.includes(t)) return p.id;
        return t.owner;
      })();
      once('x', () => {
        const base = t;
        S_trek.exileCard(g, t);
        for (const p of g.players) if (!p.lost && p.id !== ctlId) {
          S_trek.createToken(g, p.id, base.id);
        }
        S_trek.log(g, `${S_trek.nm(base)} is exiled. Each other player creates a token copy of it.`);
      });
      return true;
    }
}

export function h_trek_grilkaGrant(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const t = S_trek.tCard(g, ctx, 0); if (!t) return true;
      once('g', () => {
        t.grilkaT = g.turn;
        S_trek.log(g, `${S_trek.nm(t)} gains "whenever this deals combat damage to a player, create that many tapped Treasure tokens" until end of turn.`);
      });
      return true;
    }
}

export function h_trek_tribbleCluster(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const ev = ctx.item.evCard ?? src;
      const lki = ev?.lki ?? (ev ? { p: S_trek.def(ev).power ?? 0, t: S_trek.def(ev).toughness ?? 0 } : { p: 0, t: 0 });
      const x = Math.max(0, ev && S_trek.findCard(g, ev.uid) ? S_trek.power(g, ev) : lki.p);
      once('t', () => {
        for (let i = 0; i < x; i++) {
          const c = S_trek.createToken(g, me, { ...S_trek.TRIBBLE, kws: ["_cantblock"] });
        }
        if (x) S_trek.log(g, `${P.name} creates ${x} Tribble token${x === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_trek_rightVengeance(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('w', () => {
        (g.watch ??= []).push({ ev: 'combatDamagePlayer', controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'Destroy that creature and create a Klingon', effects: [{ op: 'destroy', who: 'ev' }, { op: 'token', n: 1, tok: S_trek.KLINGON }], until: 'eot', by: me, vsYou: true } as never);
        S_trek.log(g, `Until end of turn, whenever a creature deals combat damage to ${P.name}, destroy that creature and create a Klingon Warrior.`);
      });
      return true;
    }
}

export function h_trek_squad(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const n = (ctx.item.card?.squadN ?? src?.squadN ?? 0) as number;
      const base = ctx.item.evCard ?? src;
      if (!base || n <= 0) return true;
      once('s', () => {
        for (let i = 0; i < n; i++) S_trek.createToken(g, me, base.id);
        S_trek.log(g, `${P.name} creates ${n} token${n === 1 ? '' : 's'} that are copies of ${S_trek.nm(base)} (squad).`);
      });
      return true;
    }
}

export function h_soc_populate(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const toks = P.battlefield.filter(c => c.token && S_soc.isType(c, 'Creature'));
      if (!toks.length) return true;
      const a = toks.length === 1 ? [toks[0].uid] : ask<number[]>(key, { pid: me, kind: 'pick', cards: toks, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: populate — choose a creature token to copy.` });
      const t = toks.find(c => c.uid === a[0]);
      if (!t) return true;
      once('pop', () => {
        const base = S_soc.CARDS[t.origId ?? t.id] ?? S_soc.def(t);
        const d: S_soc.CardDef = { ...base, id: `${base.id}#pop${g.nextUid}` };
        S_soc.CARDS[d.id] = d;
        S_soc.createToken(g, me, d.id);
        S_soc.log(g, `${P.name} populates ${S_soc.nm(t)}.`);
      });
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "secondHarvest": h_b3_run_secondHarvest,
  "copperDragon": h_b3_run_copperDragon,
  "orchard": h_b3_run_orchard,
  "monument": h_b3_run_monument,
});
registerHandlers('b4-run', {
  "chatterfangPump": h_b4_run_chatterfangPump,
  "twitchingDoll": h_b4_run_twitchingDoll,
  "cavernHoard": h_b4_run_cavernHoard,
  "coppercoats": h_b4_run_coppercoats,
  "kazuul": h_b4_run_kazuul,
});
registerHandlers('b4d-run', {
  "feldon": h_b4d_run_feldon_moltenDup_jaxis,
  "moltenDup": h_b4d_run_feldon_moltenDup_jaxis,
  "jaxis": h_b4d_run_feldon_moltenDup_jaxis,
  "vaultborn": h_b4d_run_vaultborn,
  "commonGood": h_b4d_run_commonGood,
  "dracosaur": h_b4d_run_dracosaur,
});
registerHandlers('b4e-run', {
  "blink": h_b4e_run_blink,
});
registerHandlers('b4f-run', {
  "wurmcoil": h_b4f_run_wurmcoil,
  "terastodon": h_b4f_run_terastodon,
  "ocelot": h_b4f_run_ocelot,
});
registerHandlers('b4g-run', {
  "renewed": h_b4g_run_renewed,
  "smuggler": h_b4g_run_smuggler,
  "teval": h_b4g_run_teval,
  "skullspore": h_b4g_run_skullspore,
  "dblPower": h_b4g_run_dblPower,
  "bloodMoney": h_b4g_run_bloodMoney,
  "everywhere": h_b4g_run_everywhere,
  "battleAngels": h_b4g_run_battleAngels,
  "councilDraw": h_b4g_run_councilDraw,
  "councilCast": h_b4g_run_councilCast,
  "quartz": h_b4g_run_quartz,
  "gleamDraw": h_b4g_run_gleamDraw,
});
registerHandlers('p3c-run', {
  "charismatic": h_p3c_run_charismatic,
  "seize": h_p3c_run_seize,
});
registerHandlers('ecc-run', {
  "ashlingCopy": h_ecc_run_ashlingCopy,
  "ashlingSacUnless": h_ecc_run_ashlingSacUnless,
  "ferrafor": h_ecc_run_ferrafor,
  "hapatraSnake": h_ecc_run_hapatraSnake,
});
registerHandlers('eoc-run', {
  "hatchery": h_eoc_run_hatchery,
  "scouring": h_eoc_run_scouring,
  "seedshark": h_eoc_run_seedshark,
});
registerHandlers('fdc-run', {
  "endlessRanks": h_fdc_run_endlessRanks,
  "ezuriPred": h_fdc_run_ezuriPred,
  "fatefulInv": h_fdc_run_fatefulInv,
  "motherLode": h_fdc_run_motherLode,
  "syphonFlesh": h_fdc_run_syphonFlesh,
  "wojek": h_fdc_run_wojek,
  "sleuthInv": h_fdc_run_sleuthInv,
});
registerHandlers('fic-run', {
  "espersMagicite": h_fic_run_espersMagicite,
  "heideggerTok": h_fic_run_heideggerTok,
  "legionsAshes": h_fic_run_legionsAshes,
  "setzerFlip": h_fic_run_setzerFlip,
  "mogCopyWatch": h_fic_run_mogCopyWatch,
  "yojimboTax": h_fic_run_yojimboTax,
  "yojimboTreasure": h_fic_run_yojimboTreasure,
});
registerHandlers('soc-leftovers-run', {
  "forumAttach": h_soc_leftovers_run_forumAttach,
  "ajaniAttach": h_soc_leftovers_run_ajaniAttach,
  "pianist": h_soc_leftovers_run_pianist,
  "iterToken": h_soc_leftovers_run_iterToken,
  "riteRep": h_soc_leftovers_run_riteRep,
  "rionya": h_soc_leftovers_run_rionya,
  "twinflame": h_soc_leftovers_run_twinflame,
  "brudiclad": h_soc_leftovers_run_brudiclad,
  "magmaOpus": h_soc_leftovers_run_magmaOpus,
  "feralPest": h_soc_leftovers_run_feralPest,
  "ribtruss": h_soc_leftovers_run_ribtruss,
  "jadar": h_soc_leftovers_run_jadar,
  "pestInfest": h_soc_leftovers_run_pestInfest,
  "gyome": h_soc_leftovers_run_gyome,
  "ceaseless": h_soc_leftovers_run_ceaseless,
  "skyclaveLink": h_soc_leftovers_run_skyclaveLink,
  "skyclaveLeave": h_soc_leftovers_run_skyclaveLeave,
  "curseSwine": h_soc_leftovers_run_curseSwine,
  "goldvein": h_soc_leftovers_run_goldvein,
  "gooseFood": h_soc_leftovers_run_gooseFood,
});
registerHandlers('frc', {
  "sunfall": h_frc_sunfall,
  "whiteSun": h_frc_whiteSun,
  "occult": h_frc_occult,
  "windcrag": h_frc_windcrag,
  "windUp": h_frc_windUp,
});
registerHandlers('trek', {
  "borgIncursion": h_trek_borgIncursion,
  "fractured": h_trek_fractured,
  "grilkaGrant": h_trek_grilkaGrant,
  "tribbleCluster": h_trek_tribbleCluster,
  "rightVengeance": h_trek_rightVengeance,
  "squad": h_trek_squad,
});
registerHandlers('soc', {
  "populate": h_soc_populate,
});
