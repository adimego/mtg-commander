/** Hand-written card scripts and runtime bodies grouped by mechanic: oneoff (engine cleanup Phase 5a).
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
import * as D_b4e_scripts from './defs/b4e-scripts';
import * as D_b4f_scripts from './defs/b4f-scripts';
import * as D_b4g_scripts from './defs/b4g-scripts';
import * as D_p3c_scripts from './defs/p3c-scripts';
import * as D_p3d_scripts from './defs/p3d-scripts';
import * as D_p4b_scripts from './defs/p4b-scripts';
import * as S_b3_run from './support/b3-run';
import * as S_b4_run from './support/b4-run';
import * as S_b4e_run from './support/b4e-run';
import * as S_b4f_run from './support/b4f-run';
import * as S_b4g_run from './support/b4g-run';
import * as S_p3c_run from './support/p3c-run';
import * as S_p4b_run from './support/p4b-run';
import * as S_ecc_run from './support/ecc-run';
import * as S_eoc_run from './support/eoc-run';
import * as S_fdc_run from './support/fdc-run';
import * as S_fic_run from './support/fic-run';
import * as S_soc_leftovers_run from './support/soc-leftovers-run';
import * as S_frc from './support/frc';
import * as S_trek from './support/trek';

export const SCRIPTS_ONEOFF: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (37 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  'Cut a Deal': { 'each opponent draws a card, then you draw a card for each opponent who drew a card this way': d => D_scripts.spell(d, [D_scripts.S('cutDeal')]) },
  'Overwhelming Stampede': { 'until end of turn, creatures you control gain trample and get +x/+x, where x is the greatest power among creatures you control': d => D_scripts.spell(d, [{ op: 'grant', who: { all: D_scripts.YOUR_CREATURES }, kw: ['trample'] }, { op: 'pump', who: { all: D_scripts.YOUR_CREATURES }, n: { maxPow: { types: ['Creature'] } }, m: { maxPow: { types: ['Creature'] } } }]) },
  'Scourglass': { '{t}, sacrifice ~: destroy all permanents except for artifacts and lands. activate only during your upkeep': d => { (d.abilities ??= []).push({ label: 'Destroy all permanents except artifacts and lands', tap: true, sac: true, cond: { k: 'yourUpkeep' }, effects: [{ op: 'destroy', who: { all: { notTypes: ['Artifact', 'Land'] } } }] }); } },
  'Hulkbuster Armor': { 'equipped creature has base power and toughness 9/9 and has flying': d => { (d.statics ??= []).push({ k: 'basePT', who: 'attached', p: 9, t: 9 }, { k: 'kw', who: 'attached', kws: ['flying'] }); } },
  'Dismantling Wave': {
    'for each opponent, destroy up to one target artifact or enchantment that player controls': d => D_scripts.spell(d, [{ op: 'destroy', who: 'tr:0-2' }], D_scripts.eachOpp({ anyType: ['Artifact', 'Enchantment'] })),
    'when you cycle ~, destroy all artifacts and enchantments': d => D_scripts.trig(d, D_scripts.T('cycled', [{ op: 'destroy', who: { all: { anyType: ['Artifact', 'Enchantment'] } } }], { subj: 'self', label: 'destroy all artifacts and enchantments' })),
  },
  'Tri-Sentinel, Act of Vengeance': { 'when ~ enters, for each opponent, ~ deals 3 damage to up to one target creature that player controls': d => D_scripts.trig(d, D_scripts.T('etb', [{ op: 'damage', who: 'tr:0-2', n: 3 }], { subj: 'self', label: '3 damage to up to one creature of each opponent', tslots: D_scripts.eachOpp({ types: ['Creature'] }) })) },
  'Hammer of Nazahn': { 'whenever ~ or another equipment you control enters, you may attach that equipment to target creature you control': d => D_scripts.trig(d, D_scripts.T('etb', [{ op: 'may', text: 'attach that Equipment', sub: [{ op: 'attach', who: 'ev', other: 't0' }] }], { subj: 'any', f: { types: ['Artifact'], anyType: ['Equipment'], ctrl: 'you' }, label: 'attach that Equipment', tslots: [{ who: 'perm', f: D_scripts.YOUR_CREATURES }] })) },
  'Baron Strucker, HYDRA Overlord': { 'whenever another villain you control enters, you may have it connive. do this only once each turn': d => D_scripts.trig(d, D_scripts.T('etb', [{ op: 'may', text: 'have it connive', sub: [{ op: 'connive', who: 'ev' }] }], { subj: 'other', f: { anyType: ['Villain'], ctrl: 'you' }, once: true, label: 'connive' } as Partial<D_scripts.TriggerDef>)) },
  "Loki's Scepter": { 'when ~ enters, gain control of target creature until end of turn. untap that creature. until end of turn, it becomes a villain in addition to its other types and gains haste': d => D_scripts.trig(d, D_scripts.T('etb', [{ op: 'steal', who: 't0', until: 'eot' }, { op: 'untap', who: 't0' }, { op: 'becomes', who: 't0', ce: { addSub: ['Villain'] }, until: 'eot' }, { op: 'grant', who: 't0', kw: ['haste'] }], { subj: 'self', label: 'gain control of target creature until end of turn', tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }] })) },
  'Alicia Masters, Skilled Sculptor': { 'sense the good — at the beginning of your end step, each player gains control of all creatures they own': d => D_scripts.trig(d, D_scripts.T('endStep', [D_scripts.S('alicia')], { pl: 'you', label: 'each player gains control of creatures they own' })) },
  'Council of Reeds': { 'the "legend rule" doesn\'t apply to creatures you control': d => { (d.statics ??= []).push({ k: 'noLegendRule', who: 'self' }); } },
  'Tragic Arrogance': { 'for each player, you choose from among the permanents that player controls an artifact, a creature, an enchantment, and a planeswalker. then each player sacrifices all other nonland permanents they control': d => D_scripts.spell(d, [D_scripts.S('tragic')]) },
  'Palace Jailer': { 'when ~ enters, exile target creature an opponent controls until an opponent becomes the monarch': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('jail')], { subj: 'self', label: 'exile target creature until an opponent becomes the monarch', tslots: [{ who: 'perm', f: D_scripts.OPP_CREATURES, harm: true }] })) },
  'Doctor Doom, King of Latveria': { 'whenever you discard one or more land cards, each opponent loses 2 life': d => D_scripts.trig(d, D_scripts.T('discard', [{ op: 'lose', n: 2, pl: 'opps' }], { pl: 'you', subj: 'any', f: { types: ['Land'] }, batch: true, label: 'each opponent loses 2 life' })) },
  'Clever Concealment': { 'any number of target nonland permanents you control phase out': d => D_scripts.spell(d, [D_scripts.S('phaseT')], Array.from({ length: 10 }, () => ({ who: 'perm' as const, f: { notTypes: ['Land'], ctrl: 'you' } as D_scripts.Filter, opt: true, grp: 1 }))) },
  'Molecule Man': { 'nonland cards in your hand have miracle {0}': d => { d.miracle0 = true; } },
  'Negative Zone Portal': { "at the beginning of your upkeep, if there are four or more creature cards exiled with ~, flip a coin. if you lose the flip, sacrifice ~ and return a card exiled with it at random to its owner's hand": d => { const a = d.abilities?.[0]; if (a) a.effects.splice(1, a.effects.length - 1, D_scripts.S('nzpTag')); D_scripts.trig(d, D_scripts.T('upkeep', [D_scripts.S('nzpFlip')], { pl: 'you', label: 'if four or more creature cards are exiled with it, flip a coin' })); } },
  'Annie Joins Up': { 'if a triggered ability of a legendary creature you control triggers, that ability triggers an additional time': d => { d.legendTrigTwice = true; } },
  'Black Bolt, Inhuman King': { 'lethal voice — whenever ~ becomes the target of a spell or ability an opponent controls, destroy target nonland permanent that player controls': d => D_scripts.trig(d, D_scripts.T('targeted', [D_scripts.S('blackBolt')], { subj: 'self', label: 'destroy target nonland permanent that player controls' })) },
  'Captain America, Living Legend': { "whenever a creature you control becomes tapped during your turn, if it's the first time that creature has become tapped this turn, untap it": d => { (d.keywords ??= []).push('_capUntap'); } },
  'Gift of Immortality': { "when enchanted creature dies, return that card to the battlefield under its owner's control. return ~ to the battlefield attached to that creature at the beginning of the next end step": d => D_scripts.trig(d, D_scripts.T('dies', [D_scripts.S('gift')], { subj: 'attached', label: 'return that creature; return this at the next end step attached to it' })) },
  'Lethal Scheme': { 'destroy target creature or planeswalker. each creature that convoked ~ connives': d => D_scripts.spell(d, [{ op: 'destroy', who: 't0' }, D_scripts.S('scheme')], [{ who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] } as D_scripts.Filter, harm: true }]) },
  'Command Bridge': { 'when ~ enters, sacrifice it unless you tap an untapped permanent you control': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('bridgeUnless')], { subj: 'self', label: 'sacrifice it unless you tap a permanent' })) },
  'Crackling Doom': { '~ deals 2 damage to each opponent. each opponent sacrifices a creature with the greatest power among creatures that player controls': d => D_scripts.spell(d, [D_scripts.S('crackling')]) },
  'Desperate Measures': { 'target creature gets +1/-1 until end of turn. when it dies under your control this turn, draw two cards': d => D_scripts.spell(d, [{ op: 'pump', who: 't0', n: 1, m: -1 }, { op: 'watch', who: 't0', kind: 'dies', until: 'eot', text: 'draw two cards', sub: [D_scripts.S('diesDraw', { n: 2 })] }], [{ who: 'perm', f: { types: ['Creature'] } }]) },
  'Enter the Avatar State': { 'until end of turn, target creature you control becomes an avatar in addition to its other types and gains flying, first strike, lifelink, and hexproof': d => D_scripts.spell(d, [{ op: 'becomes', who: 't0', until: 'eot', ce: { addSub: ['Avatar'], addKw: ['flying', 'first strike', 'lifelink', 'hexproof'] } }], [{ who: 'perm', f: D_scripts.YOUR_CREATURES }]) },
  'Hexing Squelcher': {
    'ward—pay 2 life': d => { d.wardLife = 2; },
    "spells you control can't be countered": d => { (d.statics ??= []).push({ k: 'spellsUncounterable', who: 'self' }); },
    'other creatures you control have "ward—pay 2 life."': d => { (d.statics ??= []).push({ k: 'wardLifeN', who: 'others', f: { types: ['Creature'], ctrl: 'you' }, n: 2 }); },
  },
  'Kinbinding': { 'creatures you control get +x/+x, where x is the number of creatures that entered the battlefield under your control this turn': d => { (d.statics ??= []).push({ k: 'pt', who: 'all', f: { types: ['Creature'], ctrl: 'you' }, p: { etbN: true }, t: { etbN: true } }); } },
  "Morningtide's Light": {
    "exile any number of target creatures. at the beginning of the next end step, return those cards to the battlefield tapped under their owners' control": d => D_scripts.spell(d, [D_scripts.S('morningtide')], Array.from({ length: 12 }, () => ({ who: 'perm' as const, f: { types: ['Creature'] }, opt: true, grp: 1 }))),
    'until your next turn, prevent all damage that would be dealt to you': d => D_scripts.spell(d, []),
  },
  'Roaming Throne': { 'if a triggered ability of another creature you control of the chosen type triggers, it triggers an additional time': d => { d.typeTrigTwice = true; } },
  'Static Snare': { 'when ~ enters, exile target artifact or creature an opponent controls until ~ leaves the battlefield': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('ring')], { subj: 'self', label: 'exile target artifact or creature an opponent controls until this leaves', tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Creature'], ctrl: 'opp' }, harm: true }] })) },
  "Teferi's Protection": { "until your next turn, your life total can't change and you gain protection from everything. all permanents you control phase out": d => D_scripts.spell(d, [D_scripts.S('teferi')]) },
  'Isilu, Carrier of Twilight': {
    'each other nontoken creature you control has persist': d => { (d.statics ??= []).push({ k: 'kw', who: 'others', f: { types: ['Creature'], nontoken: true }, kws: ['persist'] }); },
    'at the beginning of your first main phase, you may pay {w}. if you do, transform ~': d => D_scripts.trig(d, D_scripts.T('firstMain', [{ op: 'may', text: 'pay {W}', ifPaid: { generic: 0, W: 1 }, sub: [{ op: 'transform', who: 'self' }] }], { pl: 'you', label: 'you may pay {W} to transform' })),
  },
  'Ob Nixilis, the Ascended': { 'when ~ enters, destroy all tapped creatures your opponents control. you gain 1 life for each creature destroyed this way': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('obNix')], { subj: 'self', label: 'destroy tapped creatures opponents control; gain 1 life for each' })) },
  "Teferi's Reproach": { "choose target opponent. until that player's next turn, they gain protection from everything and their life total can't change. all nonland permanents they control phase out": d => D_scripts.spell(d, [D_scripts.S('reproach')], [{ who: 'opp' }]) },
  "Serra's Emissary": {
    'as ~ enters, choose a card type': d => { d.asEnters = [...(d.asEnters ?? []), D_scripts.S('serra')]; },
    'you and creatures you control have protection from the chosen card type': d => { /* protection is protType, checked while this is on the battlefield */ },
  },
  'Marvin, Murderous Mimic': { "~ has all activated abilities of creatures you control that don't have the same name as ~": d => { d.copyActs = true; } },
  };
  })(),
  // from trek-scripts (8 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  'Concerted Effort': { 'at the beginning of each upkeep, creatures you control gain flying until end of turn if a creature you control has flying. the same is true for fear, first strike, double strike, landwalk, protection, trample, and vigilance': d => D_trek_scripts.trig(d, D_trek_scripts.T('upkeep', [D_trek_scripts.S('concerted')], { pl: 'any', label: 'Share keywords' })) },
  "K'Vort-Class Raider": { 'during your turn, ~ and creatures you control have hexproof': d => D_trek_scripts.st(d, { k: 'kw', who: 'all', f: { anyType: ['Creature'], ctrl: 'you' }, kws: ['hexproof'], cond: { k: 'yourTurn' } }, { k: 'kw', who: 'self', kws: ['hexproof'], cond: { k: 'yourTurn' } }) },
  'Lieutenant Hikaru Sulu': { 'whenever lieutenant sulu becomes tapped, ~ explores': d => D_trek_scripts.trig(d, D_trek_scripts.T('becomesTapped', [{ op: 'explore', who: 'self' }], { subj: 'self', label: 'Explore' })) },
  'Malfunctioning Holodeck': { 'when ~ enters, exile target nonland permanent an opponent controls until ~ leaves the battlefield': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('ring')], { subj: 'self', label: 'Exile a nonland permanent', tslots: [{ who: 'perm', f: { notTypes: ['Land'], ctrl: 'opp' }, harm: true }] })) },
  'One, Borg Evolved': { 'artifact creatures you control have flying, double strike, vigilance, menace, lifelink, and ward {2}': d => D_trek_scripts.st(d, { k: 'kw', who: 'all', f: D_trek_scripts.ART_CREATURE, kws: ['flying', 'double strike', 'vigilance', 'menace', 'lifelink'] }, { k: 'wardN', who: 'all', f: D_trek_scripts.ART_CREATURE, n: 2 }) },
  'Sword of Light and Shadow': { 'equipped creature gets +2/+2 and has protection from white and from black': d => D_trek_scripts.st(d, { k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['protection from white', 'protection from black'] }) },
  'Temporal Tribulation': { "exile two target permanents you control. return those cards to the battlefield under their owner's control at the beginning of the next end step": d => D_trek_scripts.spell(d, [{ op: 'flicker', who: 't0', ret: 'eot' }, { op: 'flicker', who: 't1', ret: 'eot' }], [{ who: 'perm', f: { ctrl: 'you' }, harm: false, grp: 1 }, { who: 'perm', f: { ctrl: 'you' }, harm: false, grp: 1 }]) },
  'U.S.S. Defiant, Mirror Migrant': { 'when ~ enters, it and up to one target creature you control phase out': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('phaseT'), { op: 'script', kind: 'phaseSelf' }], { subj: 'self', label: 'Phase out', tslots: [{ who: 'perm', f: D_trek_scripts.YOUR_CREATURES, opt: true, harm: false }] })) },
  };
  })(),
  // from soc-leftovers (13 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Eidolon of Countless Battles': {
    '~ and enchanted creature each get +1/+1 for each creature you control and +1/+1 for each aura you control': d => {
      const per = { plus: 0, of: { count: { types: ['Creature'], ctrl: 'you' } } };
      // p/t = creatures + auras you control
      D_soc_leftovers.st(d,
        { k: 'pt', who: 'self', p: { plus: 0, of: { count: { types: ['Creature'], ctrl: 'you' } } }, t: { plus: 0, of: { count: { types: ['Creature'], ctrl: 'you' } } } },
        { k: 'pt', who: 'self', p: { plus: 0, of: { count: { anyType: ['Aura'], ctrl: 'you' } } }, t: { plus: 0, of: { count: { anyType: ['Aura'], ctrl: 'you' } } } },
        { k: 'pt', who: 'attached', p: { plus: 0, of: { count: { types: ['Creature'], ctrl: 'you' } } }, t: { plus: 0, of: { count: { types: ['Creature'], ctrl: 'you' } } } },
        { k: 'pt', who: 'attached', p: { plus: 0, of: { count: { anyType: ['Aura'], ctrl: 'you' } } }, t: { plus: 0, of: { count: { anyType: ['Aura'], ctrl: 'you' } } } },
      );
    },
  },
  'Flickering Ward': {
    "enchanted creature has protection from the chosen color. this effect doesn't remove ~": d => D_soc_leftovers.st(d, { k: 'kw', who: 'attached', kws: ['protection from chosen'] } as D_soc_leftovers.Static),
  },
  'Fallen Ideal': {
    'enchanted creature has flying and "sacrifice a creature: ~ gets +2/+1 until end of turn."': d => D_soc_leftovers.st(d,
      { k: 'kw', who: 'attached', kws: ['flying'] },
      { k: 'grantAbil', who: 'attached', grant: { abilities: [{ label: 'Sacrifice a creature: +2/+1', sacF: { f: { types: ['Creature'] }, n: 1 }, effects: [{ op: 'pump', n: 2, m: 1, who: 'self' }] }] } },
    ),
  },
  'Darksteel Mutation': {
    'enchanted creature is an insect artifact creature with base power and toughness 0/1 and has indestructible, and it loses all other abilities, card types, and creature types': d => D_soc_leftovers.st(d,
      { k: 'darksteel', who: 'attached' }
    ),
  },
  'Spirit Mantle': {
    'enchanted creature gets +1/+1 and has protection from creatures': d => D_soc_leftovers.st(d, { k: 'pt', who: 'attached', p: 1, t: 1 }, { k: 'kw', who: 'attached', kws: ['protection from creatures'] }),
  },
  'Harmonic Prodigy': {
    'if a triggered ability of a shaman or another wizard you control triggers, that ability triggers an additional time': d => { d.trigTwice = 'shamanWizard'; },
  },
  'Aether Gale': {
    'return six target nonland permanents to their owners\' hands': d => D_soc_leftovers.spell(d, [
      { op: 'bounce', who: 't0' }, { op: 'bounce', who: 't1' }, { op: 'bounce', who: 't2' },
      { op: 'bounce', who: 't3' }, { op: 'bounce', who: 't4' }, { op: 'bounce', who: 't5' },
    ], Array.from({ length: 6 }, (_, i) => ({ who: 'perm' as const, f: { notTypes: ['Land'] }, harm: true, grp: 0, distinct: i > 0 }))),
  },
  'Moonshaker Cavalry': {
    'when ~ enters, creatures you control gain flying and get +x/+x until end of turn, where x is the number of creatures you control': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [{ op: 'grant', who: { all: D_soc_leftovers.YOUR_CREATURES }, kw: ['flying'] }, { op: 'pump', who: { all: D_soc_leftovers.YOUR_CREATURES }, n: { count: D_soc_leftovers.YOUR_CREATURES }, m: { count: D_soc_leftovers.YOUR_CREATURES } }], { subj: 'self', label: 'flying and +X/+X' })),
  },
  'Wave of Reckoning': {
    'each creature deals damage to itself equal to its power': d => D_soc_leftovers.spell(d, [D_soc_leftovers.S('waveReckon')]),
  },
  "Archaeomancer's Map": {
    'whenever a land an opponent controls enters, if that player controls more lands than you, you may put a land card from your hand onto the battlefield': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('archMap')], { subj: 'any', f: { types: ['Land'], ctrl: 'opp' }, label: 'maybe put a land' })),
  },
  'Drumbellower': {
    "untap all creatures you control during each other player's untap step": d => D_soc_leftovers.st(d, { k: 'oppUntapCreatures', who: 'self' }),
  },
  'Guardian of Faith': {
    'when ~ enters, any number of other target creatures you control phase out': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('guardianPhase')], { subj: 'self', label: 'phase out creatures' })),
  },
  'Biomass Mutation': {
    'creatures you control have base power and toughness x/x until end of turn': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('biomass')]),
  },
  };
  })(),
  // from fic-scripts (2 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, C, HERO, MOOGLE, REBEL, SOLDIER, TREASURE, ZOMBIE, EQ, parseModes, FIC_SCRIPTS } = D_fic_scripts;
  return {
  // ----- Job select leftovers -----
  "Dancer's Chakrams": {
    'equipped creature gets +2/+2, has lifelink and "other commanders you control get +2/+2 and have lifelink," and is a performer in addition to its other types': d => D_fic_scripts.st(d,
      { k: 'pt', who: 'attached', p: 2, t: 2 },
      { k: 'kw', who: 'attached', kws: ['lifelink'] },
      { k: 'addSub', who: 'attached', kws: ['Performer'] },
      { k: 'grantAbil', who: 'attached', grant: { statics: [
        { k: 'pt', who: 'all', f: { cmdr: 'own', other: true }, p: 2, t: 2 },
        { k: 'kw', who: 'all', f: { cmdr: 'own', other: true }, kws: ['lifelink'] },
      ] } },
    ),
  },
  // ----- Tifa already done; Yuffie ETB -----
  'Yuffie, Materia Hunter': {
    'when ~ enters, gain control of target noncreature artifact for as long as you control ~. then you may attach an equipment you control to ~': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('etb', [D_fic_scripts.S('yuffieSteal')], { subj: 'self', label: 'gain control of an artifact, maybe attach', tslots: [{ who: 'perm', f: { types: ['Artifact'], notTypes: ['Creature'] }, harm: true }] })),
  },
  };
  })(),
  // from fic-leftovers (10 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Archfiend of Depravity": {
    "at the beginning of each opponent's end step, that player chooses up to two creatures they control, then sacrifices the rest": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('archfiendSac')], { pl: 'opp', label: 'that player sacrifices all but two creatures' })),
  },
  "Avalanche of Sector 7": {
    "whenever an opponent activates an ability of an artifact they control, ~ deals 1 damage to that player": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('activate', [{ op: 'damage', n: 1, pl: 'evp' }], { pl: 'opp', f: { types: ['Artifact'] }, label: '1 damage' })),
  },
  "Champion's Helm": {
    "as long as equipped creature is legendary, it has hexproof": d => D_fic_leftovers.st(d, { k: 'kw', who: 'attached', f: { legendary: true }, kws: ['hexproof'] }),
  },
  "Cid, Freeflier Pilot": {
    "jump — during your turn, cid has flying": d => D_fic_leftovers.st(d, { k: 'kw', who: 'self', kws: ['flying'], cond: { k: 'yourTurn' } }),
  },
  "Decimate": {
    "destroy target artifact, target creature, target enchantment, and target land": d => D_fic_leftovers.spell(d, [{ op: 'destroy', who: 't0' }, { op: 'destroy', who: 't1' }, { op: 'destroy', who: 't2' }, { op: 'destroy', who: 't3' }], [{ who: 'perm', f: { types: ['Artifact'] }, harm: true }, { who: 'perm', f: { types: ['Creature'] }, harm: true }, { who: 'perm', f: { types: ['Enchantment'] }, harm: true }, { who: 'perm', f: { types: ['Land'] }, harm: true }]),
  },
  "Hero's Heirloom": {
    "as long as equipped creature is legendary, it has trample and haste": d => D_fic_leftovers.st(d, { k: 'kw', who: 'attached', f: { legendary: true }, kws: ['trample', 'haste'] }),
  },
  "Puresteel Paladin": {
    "metalcraft — equipment you control have equip {0} as long as you control three or more artifacts": d => D_fic_leftovers.st(d, { k: 'equip0Metalcraft', who: 'all', f: { anyType: ['Equipment'], ctrl: 'you' } }),
  },
  "Red XIII, Proud Warrior": {
    "other modified creatures you control have vigilance and trample": d => D_fic_leftovers.st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you', modified: true, other: true }, kws: ['vigilance', 'trample'] }),
  },
  "Thancred Waters": {
    "royal guard — when ~ enters, another target legendary permanent you control gains indestructible for as long as you control ~": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('thancredGuard')], { subj: 'self', label: 'Royal Guard', tslots: [{ who: 'perm', f: { legendary: true, ctrl: 'you', other: true } }] })),
  },
  "Trailblazer's Boots": {
    "equipped creature has nonbasic landwalk": d => D_fic_leftovers.st(d, { k: 'kw', who: 'attached', kws: ['nonbasic landwalk'] }),
  },
  };
  })(),
  // from ecc-scripts (4 cards)
  ...(() => {
  const { S, T, trig, spell, abil, ELF, SNAKE, ELEMENTAL_RG, ELEMENTAL_W, SAPROLING, RHINO, TREASURE, GY_CREATURE, GY_CREATURE_ANY, GY_CREATURE_OPP, CREATURE, ECC_SCRIPTS } = D_ecc_scripts;
  return {
  'Fury': {
    'when ~ enters, it deals 4 damage divided as you choose among any number of target creatures and/or planeswalkers': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('divideDmg', { n: 4 })], { subj: 'self', label: '4 damage divided', tslots: Array.from({ length: 4 }, () => ({ who: 'perm' as const, f: { anyType: ['Creature', 'Planeswalker'] }, opt: true, harm: true, grp: 1 })) })),
  },
  'Shriekmaw': {
    'when ~ enters, destroy target nonartifact, nonblack creature': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [{ op: 'destroy', who: 't0' }], { subj: 'self', label: 'destroy a nonartifact, nonblack creature', tslots: [{ who: 'perm', f: { types: ['Creature'], notTypes: ['Artifact'], notColors: ['B'] }, harm: true }] })),
  },
  'Tree of Perdition': {
    "{t}: exchange target opponent's life total with ~'s toughness": d =>
      D_ecc_scripts.abil(d, { label: "Exchange toughness with an opponent's life", tap: true, tslots: [{ who: 'opp' }], effects: [D_ecc_scripts.S('treePerdition')] }),
  },
  'Fire Covenant': {
    '~ deals x damage divided as you choose among any number of target creatures': d =>
      D_ecc_scripts.spell(d, [D_ecc_scripts.S('divideDmg', { n: 'X' })], Array.from({ length: 8 }, (_, i) => ({ who: 'perm' as const, f: { types: ['Creature'] }, opt: true, harm: true, grp: 1, xIdx: i, xAmt: 'X' as const }))),
  },
  };
  })(),
  // from eoc-scripts (6 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Pentad Prism': {
    'sunburst': d => { d.sunburst = true; },
  },
  'Dakmor Salvage': {
    'dredge 2': d => { d.dredge = 2; },
  },
  'Mayhem Devil': {
    'whenever a player sacrifices a permanent, ~ deals 1 damage to any target': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('sacrificed', [{ op: 'dmg', n: 1, who: 't0' }], { pl: 'any', subj: 'any', label: 'deals 1 damage to any target', tslots: [D_eoc_scripts.ANY] })),
  },
  'Planetary Annihilation': {
    'each player chooses six lands they control, then sacrifices the rest. ~ deals 6 damage to each creature': d =>
      D_eoc_scripts.spell(d, [D_eoc_scripts.S('planetary'), { op: 'dmg', n: 6, who: { all: { types: ['Creature'] } } }]),
  },
  'Cloud Key': {
    'as ~ enters, choose artifact, creature, enchantment, instant, or sorcery': d => { d.asEnters = [...(d.asEnters ?? []), D_eoc_scripts.S('cloudKey')]; },
  },
  'Depthshaker Titan': {
    'when ~ enters, any number of target noncreature artifacts you control become 3/3 artifact creatures. sacrifice them at the beginning of the next end step': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [D_eoc_scripts.S('depthshaker')], { subj: 'self', label: 'animate any number of noncreature artifacts' })),
    'each artifact creature you control has melee, trample, and haste': d =>
      D_eoc_scripts.st(d, { k: 'kw', who: 'others', f: { types: ['Artifact', 'Creature'], ctrl: 'you' }, kws: ['melee', 'trample', 'haste'] }),
  },
  };
  })(),
  // from fdc-scripts (16 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, ZOMBIE, ANGEL, SPIDER, BEAST, DRAGON, TREASURE, ANY, CREATURE, YOUR_CREATURE, OPP_CREATURE, NONLAND, ATTACKER, GY_CREATURE, YOUR_ART, eachOpp, FDC_SCRIPTS } = D_fdc_scripts;
  return {
  'All Is Dust': {
    'each player sacrifices all permanents they control that are one or more colors': d => D_fdc_scripts.spell(d, [D_fdc_scripts.S('allIsDust')]),
  },
  'Angelic Field Marshal': {
    'lieutenant — as long as you control your commander, ~ gets +2/+2 and creatures you control have vigilance': d => {
      D_fdc_scripts.st(d, { k: 'pt', who: 'self', p: 2, t: 2, cond: { k: 'ctlCommander' } });
      D_fdc_scripts.st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you' }, kws: ['vigilance'], cond: { k: 'ctlCommander' } });
    },
  },
  "Chandra's Ignition": {
    'target creature you control deals damage equal to its power to each other creature and each opponent': d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('chandrasIgnition')], [D_fdc_scripts.YOUR_CREATURE]),
  },
  'Collective Resistance': {
    'escalate {g}': d => { d.escalateCost = { generic: 0, G: 1 }; if (d.spell?.modes) d.spell.modes.escalateCost = d.escalateCost; },
  },
  'Death Baron': {
    'skeletons you control and other zombies you control get +1/+1 and have deathtouch': d => {
      D_fdc_scripts.st(d, { k: 'pt', who: 'all', f: { types: ['Skeleton'], ctrl: 'you' }, p: 1, t: 1 });
      D_fdc_scripts.st(d, { k: 'kw', who: 'all', f: { types: ['Skeleton'], ctrl: 'you' }, kws: ['deathtouch'] });
      D_fdc_scripts.st(d, { k: 'pt', who: 'all', f: { types: ['Zombie'], ctrl: 'you', other: true }, p: 1, t: 1 });
      D_fdc_scripts.st(d, { k: 'kw', who: 'all', f: { types: ['Zombie'], ctrl: 'you', other: true }, kws: ['deathtouch'] });
    },
  },
  'Duplicant': {
    'as long as a card exiled with ~ is a creature card, ~ has the power, toughness, and creature types of the last creature card exiled with it. it\'s still a shapeshifter': d => { d.imprint = true; },
  },
  'Fall from Favor': {
    "enchanted creature doesn't untap during its controller's untap step unless that player is the monarch": d =>
      D_fdc_scripts.st(d, { k: 'doesntUntap', who: 'attached', cond: { k: 'not', c: { k: 'monarch' } } }),
  },
  'Grasp of Fate': {
    'when ~ enters, for each opponent, exile up to one target nonland permanent that player controls until ~ leaves the battlefield': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('rings')], { subj: 'self', label: 'exile up to one nonland of each opponent until this leaves', tslots: D_fdc_scripts.eachOpp({ notTypes: ['Land'] }) })),
  },
  "Kenrith's Transformation": {
    'enchanted creature loses all abilities and is a green elk creature with base power and toughness 3/3': d =>
      D_fdc_scripts.st(d, { k: 'basePT', who: 'attached', p: 3, t: 3, kws: ['Elk'], colors: ['G'] } as D_fdc_scripts.Static),
  },
  'Linvala, the Preserver': {
    'when ~ enters, if an opponent has more life than you, you gain 5 life': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('linvalaLife')], { subj: 'self', label: 'if an opponent has more life, gain 5' })),
  },
  'Metropolis Reformer': {
    'whenever ~ is dealt damage, you gain that much life': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('dealtDamage', [D_fdc_scripts.S('metroLife')], { subj: 'self', label: 'gain that much life' })),
  },
  'Paradise Druid': {
    "~ has hexproof as long as it's untapped": d => D_fdc_scripts.st(d, { k: 'kw', who: 'self', kws: ['hexproof'], cond: { k: 'untapped' } }),
  },
  'Ram Through': {
    "target creature you control deals damage equal to its power to target creature you don't control. if the creature you control has trample, excess damage is dealt to that creature's controller instead": d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('ramThrough')], [D_fdc_scripts.YOUR_CREATURE, { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }]),
  },
  'Righteous Valkyrie': {
    'as long as you have at least 7 life more than your starting life total, creatures you control get +2/+2': d =>
      D_fdc_scripts.st(d, { k: 'pt', who: 'all', f: { types: ['Creature'], ctrl: 'you' }, p: 2, t: 2, cond: { k: 'lifeGE', n: 47 } }),
  },
  'Scrapshooter': {
    'gift a card': d => { d.gift = 'card'; },
    'when ~ enters, if the gift was promised, destroy target artifact or enchantment an opponent controls': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [{ op: 'destroy', who: 't0' }], { subj: 'self', ifc: { k: 'giftPromised' }, label: 'destroy an artifact or enchantment', tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'], ctrl: 'opp' }, opt: true, harm: true }] })),
  },
  'Thunderbreak Regent': {
    'whenever a dragon you control becomes the target of a spell or ability an opponent controls, ~ deals 3 damage to that player': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('targeted', [D_fdc_scripts.S('thunderbreak')], { subj: 'any', f: { types: ['Dragon'], ctrl: 'you' }, label: '3 damage to that player' })),
  },
  };
  })(),
  // from b3-scripts (14 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'Gitaxian Probe': {
    "look at target player's hand": d => D_b3_scripts.spell(d, [D_b3_scripts.S('probe')], [{ who: 'player' }]),
  },
  'Grave Pact': {
    'whenever a creature you control dies, each other player sacrifices a creature': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('dies', [D_b3_scripts.S('gravePact')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'each other player sacrifices a creature' })),
  },
  'Hydroelectric Specimen // Hydroelectric Laboratory': {
    'when ~ enters, you may change the target of target instant or sorcery spell with a single target to ~': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('hydro')], { subj: 'self', label: 'you may change a spell\'s target to this creature', tslots: [{ who: 'spell', f: { anyType: ['Instant', 'Sorcery'] }, single: true, opt: true }] })),
  },
  'Torment of Hailfire': {
    'repeat the following process x times. each opponent loses 3 life unless that player sacrifices a nonland permanent or discards a card': d => D_b3_scripts.spell(d, [D_b3_scripts.S('torment')]),
  },
  'Plaguecrafter': {
    "when ~ enters, each player sacrifices a creature or planeswalker. each player who can't discards a card": d => D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('plaguecrafter')], { subj: 'self', label: 'each player sacrifices or discards' })),
  },
  'Into the Flood Maw': {
    'gift a tapped fish': d => { d.gift = 'fish'; },
    "return target creature an opponent controls to its owner's hand. if the gift was promised, instead return target nonland permanent an opponent controls to its owner's hand": d => {
      D_b3_scripts.spell(d, [D_b3_scripts.S('floodMaw')], [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }]); d.giftTslots = [{ who: 'perm', f: { notTypes: ['Land'], ctrl: 'opp' }, harm: true }]; },
  },
  'Imprisoned in the Moon': {
    'enchant creature, land, or planeswalker': d => { d.aura = { who: 'perm', f: { anyType: ['Creature', 'Land', 'Planeswalker'] } }; },
    'enchanted permanent is a colorless land with "{t}: add {c}" and loses all other card types and abilities': d => D_b3_scripts.st(d, { k: 'moonLand', who: 'attached' }),
  },
  'Ashaya, Soul of the Wild': {
    'nontoken creatures you control are forest lands in addition to their other types': d => D_b3_scripts.st(d, { k: 'ashaya', who: 'self' }),
  },
  'Thousand-Year Elixir': {
    'you may activate abilities of creatures you control as though those creatures had haste': d => D_b3_scripts.st(d, { k: 'creatureAbilityHaste', who: 'self' }),
  },
  'Bloodletter of Aclazotz': {
    'if an opponent would lose life during your turn, they lose twice that much life instead': d => D_b3_scripts.st(d, { k: 'bloodletter', who: 'self' }),
  },
  'Burgeoning': {
    'whenever an opponent plays a land, you may put a land card from your hand onto the battlefield': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('landPlayed', [D_b3_scripts.S('burgeon')], { pl: 'opp', label: 'you may put a land onto the battlefield' })),
  },
  'Tragic Slip': {
    'morbid — that creature gets -13/-13 until end of turn instead if a creature died this turn': d =>
      { d.spell = { effects: [{ op: 'if', cond: { k: 'creatureDiedThisTurn' }, sub: [{ op: 'pump', who: 't0', n: -13, m: -13 }], else: [{ op: 'pump', who: 't0', n: -1, m: -1 }] } as D_b3_scripts.Effect], tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }] }; },
  },
  'Coat of Arms': {
    'each creature gets +1/+1 for each other creature on the battlefield that shares at least one creature type with it': d => D_b3_scripts.st(d, { k: 'coatOfArms', who: 'self' }),
  },
  'Eerie Interlude': {
    "exile any number of target creatures you control. return those cards to the battlefield under their owner's control at the beginning of the next end step": d =>
      D_b3_scripts.spell(d, [D_b3_scripts.S('eerie')], D_b3_scripts.many({ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, 40)),
  },
  };
  })(),
  // from b4-scripts (15 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  "Heliod's Intervention": {
    'choose one —\n• destroy x target artifacts and/or enchantments.\n• target player gains twice x life': d =>
      D_b4_scripts.modal(d, { min: 1, max: 1, list: [
        { label: 'Destroy X target artifacts and/or enchantments', tslots: Array.from({ length: 40 }, (_, i): D_b4_scripts.TSlot => ({ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true, opt: true, exactX: true, grp: 0, xIdx: i, xAmt: 'X' })), effects: [{ op: 'destroy', who: 'tr:0-11' }] },
        { label: 'Target player gains twice X life', tslots: [{ who: 'player', harm: false }], effects: [D_b4_scripts.S('gainTwiceX', { pl: 't40' })] },
      ] }),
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
  'Gisela, Blade of Goldnight': {
    'if a source would deal damage to an opponent or a permanent an opponent controls, that source deals double that damage to that player or permanent instead': d =>
      (d.replacements ??= []).push({ ev: 'damage', pl: 'opp', instead: { k: 'mul', n: 2 } }),
    'if a source would deal damage to you or a permanent you control, prevent half that damage, rounded up': d =>
      (d.replacements ??= []).push({ ev: 'damage', pl: 'you', instead: { k: 'halfPrevent' } }),
  },
  'Caduceus, Staff of Hermes': {
    'as long as you have 30 or more life, equipped creature gets +5/+5 and has indestructible and "prevent all damage that would be dealt to ~."': d => {
      D_b4_scripts.st(d, { k: 'pt', who: 'attached', p: 5, t: 5, cond: { k: 'lifeGE', n: 30 } }, { k: 'kw', who: 'attached', kws: ['indestructible'], cond: { k: 'lifeGE', n: 30 } });
      (d.replacements ??= []).push({ ev: 'damage', attachedOnly: true, cond: { k: 'lifeGE', n: 30 }, instead: { k: 'prevent' } });
    },
  },
  'Obscuring Haze': {
    'prevent all damage that would be dealt this turn by creatures your opponents control': d =>
      D_b4_scripts.spell(d, [D_b4_scripts.S('obscuringHaze')]),
  },
  'Gratuitous Violence': {
    'if a creature you control would deal damage to a permanent or player, it deals double that damage instead': d =>
      (d.replacements ??= []).push({ ev: 'damage', srcYou: true, srcF: { types: ['Creature'] }, instead: { k: 'mul', n: 2 } }),
  },
  'Notion Thief': {
    'if an opponent would draw a card except the first one they draw in each of their draw steps, instead that player skips that draw and you draw a card': d =>
      (d.replacements ??= []).push({ ev: 'draw', pl: 'opp', notFirstDrawStep: true, instead: { k: 'stealDraw' } }),
  },
  "Tergrid's Lantern": {
    '{t}: target player loses 3 life unless they sacrifice a nonland permanent or discard a card': d =>
      D_b4_scripts.abil(d, { label: 'Target player loses 3 life unless they sacrifice a nonland permanent or discard a card', tap: true, tslots: [{ who: 'player', harm: true }], effects: [D_b4_scripts.S('lantern')] }),
  },
  'Razorkin Needlehead': {
    // audit: the compiled trigger dealt 1 damage to Razorkin itself instead of to the opponent who drew
    '~ has first strike during your turn': d => D_b4_scripts.st(d, { k: 'kw', who: 'self', kws: ['first strike'], cond: { k: 'yourTurn' } }),
  },
  'Archetype of Imagination': {
    "creatures your opponents control lose flying and can't have or gain flying": d => D_b4_scripts.st(d, { k: 'cantGainKw', who: 'all', f: { ctrl: 'opp', types: ['Creature'] }, kws: ['flying'] }),
  },
  };
  })(),
  // from b4e-scripts (14 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, TREASURE, diesReturn, grantEot, CD_PLAYER_DRAW, B4E_SCRIPTS } = D_b4e_scripts;
  return {
  'Triumph of the Hordes': {
    'until end of turn, creatures you control get +1/+1 and gain trample and infect': d =>
      D_b4e_scripts.spell(d, [{ op: 'pump', who: { all: { types: ['Creature'], ctrl: 'you' } }, n: 1, m: 1 }, { op: 'grant', who: { all: { types: ['Creature'], ctrl: 'you' } }, kw: ['trample', 'infect'] }]),
  },
  "Akroma's Memorial": {
    'creatures you control have flying, first strike, vigilance, trample, haste, and protection from black and from red': d =>
      D_b4e_scripts.st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you' }, kws: ['flying', 'first strike', 'vigilance', 'trample', 'haste', 'protection from black', 'protection from red'] }),
  },
  'Supernatural Stamina': {
    'until end of turn, target creature gets +2/+0 and gains "when ~ dies, return it to the battlefield tapped under its owner\'s control."': d =>
      D_b4e_scripts.spell(d, [{ op: 'pump', who: 't0', n: 2, m: 0 }, D_b4e_scripts.grantEot(D_b4e_scripts.diesReturn('retTap'))], [D_b4e_scripts.CREATURE]),
  },
  'Mikaeus, the Unhallowed': {
    'whenever a human deals damage to you, destroy it': d =>
      D_b4e_scripts.trig(d, D_b4e_scripts.T('damagePlayer', [D_b4e_scripts.E('mikaeusDestroy')], { subj: 'any', f: { types: ['Human'] }, pl: 'you', label: 'destroy that Human' })),
    'other non-human creatures you control get +1/+1 and have undying': d => {
      const f = { types: ['Creature'], ctrl: 'you' as const, notTypes: ['Human'] };
      D_b4e_scripts.st(d, { k: 'pt', who: 'others', f, p: 1, t: 1 }, { k: 'grantAbil', who: 'others', f, grant: { triggers: [D_b4e_scripts.T('dies', [{ op: 'undying' }], { subj: 'self', ifc: { k: 'noP1P1' }, label: 'Undying' })] } } as unknown as D_b4e_scripts.Static);
    },
  },
  "Legolas's Quick Reflexes": {
    'untap target creature. until end of turn, it gains reach, hexproof, and "whenever ~ becomes tapped, it deals damage equal to its power to up to one target creature."': d =>
      D_b4e_scripts.spell(d, [{ op: 'untap', who: 't0' }, { op: 'grant', who: 't0', kw: ['reach', 'hexproof'] },
        D_b4e_scripts.grantEot({ grant: { triggers: [D_b4e_scripts.T('becomesTapped', [{ op: 'damage', who: 't0', n: { pow: 'self' } }], { subj: 'self', tslots: [{ ...D_b4e_scripts.CREATURE, opt: true }], label: 'deal damage equal to its power to up to one target creature' })] } })], [D_b4e_scripts.CREATURE]),
  },
  'Blood Moon': {
    'nonbasic lands are mountains': d => D_b4e_scripts.st(d, { k: 'areMountain', who: 'all' } as unknown as D_b4e_scripts.Static),
  },
  'Mirror Box': {
    'the "legend rule" doesn\'t apply to permanents you control': d => D_b4e_scripts.st(d, { k: 'noLegendRuleAll', who: 'self' }),
    'each nontoken creature you control gets +1/+1 for each other creature you control with the same name as that creature': d => D_b4e_scripts.st(d, { k: 'mirrorNames', who: 'self' } as unknown as D_b4e_scripts.Static),
  },
  'Leyline of the Guildpact': {
    'each nonland permanent you control is all colors': d => D_b4e_scripts.st(d, { k: 'allColors', who: 'self' } as unknown as D_b4e_scripts.Static),
  },
  'Song of the Dryads': {
    'enchanted permanent is a colorless forest land': d => D_b4e_scripts.st(d, { k: 'songDryads', who: 'attached' } as unknown as D_b4e_scripts.Static),
  },
  "Valgavoth's Lair": {
    "~ enters tapped. as it enters, choose a color": d => { d.etbTapped = true; d.chooseColor = true; },
  },
  'Multiversal Passage': {
    'as ~ enters, choose a basic land type. then you may pay 2 life. if you don\'t, it enters tapped': d => { (d as D_b4e_scripts.CardDef & { chooseLandType?: boolean }).chooseLandType = true; d.shock = 2; },
    '~ is the chosen type': d => D_b4e_scripts.st(d, { k: 'chosenLandSelf', who: 'self' } as unknown as D_b4e_scripts.Static),
  },
  'Witness Protection': {
    'enchanted creature loses all abilities and is a green and white citizen creature with base power and toughness 1/1 named legitimate businessperson': d => D_b4e_scripts.st(d, { k: 'witnessProt', who: 'attached' } as unknown as D_b4e_scripts.Static),
  },
  'Maha, Its Feathers Night': {
    'creatures your opponents control have base toughness 1': d => D_b4e_scripts.st(d, { k: 'baseTough1', who: 'all', f: { types: ['Creature'], ctrl: 'opp' } } as unknown as D_b4e_scripts.Static),
  },
  'Deadeye Navigator': {
    'as long as ~ is paired with another creature, each of those creatures has "{1}{u}: exile ~, then return it to the battlefield under your control."': d => D_b4e_scripts.st(d, { k: 'deadeyePair', who: 'self' } as unknown as D_b4e_scripts.Static),
  },
  };
  })(),
  // from b4f-scripts (24 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, ANY, GY_CREATURE, B4F_SCRIPTS } = D_b4f_scripts;
  return {
  'City of Traitors': {
    'when you play another land, sacrifice ~': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('landPlayed', [D_b4f_scripts.E('cityLand')], { subj: 'other', pl: 'you', label: 'sacrifice City of Traitors' })),
  },
  'Shalai, Voice of Plenty': {
    'you, planeswalkers you control, and other creatures you control have hexproof': d => {
      D_b4f_scripts.st(d, { k: 'playerHexproof', who: 'self' });
      D_b4f_scripts.st(d, { k: 'kw', who: 'all', f: { ctrl: 'you', anyType: ['Creature', 'Planeswalker'], other: true }, kws: ['hexproof'] });
    },
  },
  'Crackle with Power': {
    '~ deals five times x damage to each of up to x targets': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('crackle')], Array.from({ length: 20 }, (_, i) => ({ ...D_b4f_scripts.ANY, opt: true, grp: 1, xIdx: i, distinct: i > 0 }))),
  },
  'Suture Priest': {
    'whenever a creature an opponent controls enters, you may have that player lose 1 life': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('suture')], { subj: 'any', f: { types: ['Creature'], ctrl: 'opp' }, label: 'you may have that player lose 1 life' })),
  },
  'Nezahal, Primal Tide': {
    "discard three cards: exile ~. return it to the battlefield tapped under its owner's control at the beginning of the next end step": d =>
      D_b4f_scripts.abil(d, { label: 'Exile Nezahal; return it tapped at the beginning of the next end step', discard: 3, effects: [D_b4f_scripts.E('nezahal')] }),
  },
  'Homeward Path': {
    '{t}: each player gains control of all creatures they own': d =>
      D_b4f_scripts.abil(d, { label: 'Each player gains control of all creatures they own', tap: true, effects: [D_b4f_scripts.E('homeward')] }),
  },
  'Amulet of Vigor': {
    'whenever a permanent you control enters tapped, untap it': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('amulets')], { subj: 'any', f: { ctrl: 'you' }, label: 'untap it' })),
  },
  'Valakut, the Molten Pinnacle': {
    'whenever a mountain you control enters, if you control at least five other mountains, you may have ~ deal 3 damage to any target': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('valakut')], { subj: 'any', f: { ctrl: 'you', sub: ['Mountain'] } as never, label: 'you may have Valakut deal 3 damage to any target', tslots: [{ ...D_b4f_scripts.ANY, opt: true }] })),
  },
  'Staff of Compleation': {
    '{t}, pay 1 life: destroy target permanent you own': d =>
      D_b4f_scripts.abil(d, { label: 'Destroy target permanent you own', tap: true, life: 1, effects: [D_b4f_scripts.E('staff')], tslots: [{ who: 'perm', f: { ownerYou: true }, harm: true }] }),
  },
  'Bulk Up': { "double target creature's power until end of turn": d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('doublePow')], [D_b4f_scripts.CREATURE]) },
  'Unleash Fury': { 'double the power of target creature until end of turn': d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('doublePow')], [D_b4f_scripts.CREATURE]) },
  'Legion Leadership // Legion Stronghold': {
    "until end of turn, double target creature's power and it gains first strike": d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('legionLead')], [D_b4f_scripts.CREATURE]),
  },
  'Giver of Runes': {
    '{t}: another target creature you control gains protection from colorless or from the color until end of turn': d =>
      D_b4f_scripts.abil(d, { label: 'Another target creature you control gains protection from colorless or from the chosen color', tap: true, effects: [D_b4f_scripts.E('giver')], tslots: [{ ...D_b4f_scripts.YOUR_CREATURE, f: { types: ['Creature'], ctrl: 'you', other: true } }] }),
  },
  'Misdirection': {
    'change the target of target spell with a single target': d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('misdirect')], [{ who: 'spell', single: true, harm: false }]),
  },
  'Shatterskull Smashing // Shatterskull, the Hammer Pass': {
    '~ deals x damage divided as you choose among up to two target creatures and/or planeswalkers. if x is 6 or more, ~ deals twice x damage divided as you choose among them instead': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('shatterskull')], [{ who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] }, harm: true, opt: true }, { who: 'perm', f: { anyType: ['Creature', 'Planeswalker'] }, harm: true, opt: true, grp: 1, distinct: true }]),
  },
  'Eldrazi Monument': {
    "at the beginning of your upkeep, sacrifice a creature. if you can't, sacrifice ~": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('upkeep', [D_b4f_scripts.E('monument')], { pl: 'you', label: 'sacrifice a creature, or this artifact' })),
  },
  'Triskaidekaphile': {
    'at the beginning of your upkeep, if you have exactly thirteen cards in your hand, you win the game': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('upkeep', [D_b4f_scripts.E('triska')], { pl: 'you', label: 'you win the game if you have thirteen cards' })),
  },
  'Thalia, Heretic Cathar': {
    'creatures and nonbasic lands your opponents control enter tapped': d =>
      D_b4f_scripts.st(d, { k: 'etbTappedOpp', who: 'self', spellF: { anyType: ['Creature'] } }, { k: 'etbTappedOpp', who: 'self', spellF: { types: ['Land'], nonbasic: true } }),
  },
  'Temur Battle Rage': {
    'ferocious — that creature also gains trample until end of turn if you control a creature with power 4 or greater': d =>
      d.spell = { ...(d.spell ?? { effects: [] }), effects: [...(d.spell?.effects ?? []), D_b4f_scripts.E('temurRage')] },
  },
  'Rites of Flourishing': {
    'each player may play an additional land on each of their turns': d => D_b4f_scripts.st(d, { k: 'extraLandAll', who: 'self' }),
  },
  'Decree of Pain': {
    'when you cycle ~, all creatures get -2/-2 until end of turn': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('cycled', [D_b4f_scripts.E('decreeCycle')], { subj: 'self', label: 'all creatures get -2/-2' })),
  },
  "In Garruk's Wake": {
    "destroy all creatures you don't control and all planeswalkers you don't control": d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('inGarruk')]),
  },
  'Fell the Mighty': {
    "destroy all creatures with power greater than target creature's power": d => D_b4f_scripts.spell(d, [D_b4f_scripts.E('fell')], [D_b4f_scripts.CREATURE]),
  },
  'Creeping Bloodsucker': {
    'at the beginning of your upkeep, ~ deals 1 damage to each opponent. you gain life equal to the damage dealt this way': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('upkeep', [D_b4f_scripts.E('bloodsucker')], { pl: 'you', label: 'deal 1 damage to each opponent' })),
  },
  };
  })(),
  // from b4g-scripts (16 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Galadriel's Dismissal": {
    "target creature phases out. if ~ was kicked, each creature target player controls phases out instead": d => { D_b4g_scripts.spell(d, [D_b4g_scripts.E('galadriel')], [D_b4g_scripts.CREATURE]); d.kickerTslots = [{ who: 'player' }]; },
  },
  "Desynchronization": {
    "return each nonland permanent that's not historic to its owner's hand": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('desync')]),
  },
  "Urza's Ruinous Blast": {
    "exile all nonland permanents that aren't legendary": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('urza')]),
  },
  "Run Away Together": {
    "choose two target creatures controlled by different players. return those creatures to their owners' hands": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('runaway')], [{ ...D_b4g_scripts.CREATURE, grp: 0 }, { ...D_b4g_scripts.CREATURE, grp: 0, diffCtl: true }]),
  },
  "Thran Power Suit": {
    "equipped creature gets +1/+1 for each aura and equipment attached to it and has ward {2}": () => { /* applied in applyB4gLayers */ },
  },
  "Knuckles the Echidna": {
    "treasure hunter — at the beginning of your upkeep, if you control thirty or more artifacts, you win the game": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('upkeep', [D_b4g_scripts.E('knuckles')], { pl: 'you', label: 'win with thirty artifacts' })),
  },
  "Daxos, Blessed by the Sun": {
    "whenever another creature you control enters or dies, you gain 1 life": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('daxos')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'gain 1 life' }), D_b4g_scripts.T('dies', [D_b4g_scripts.E('daxos')], { subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'gain 1 life' })),
  },
  "Massacre Girl": {
    "when ~ enters, each other creature gets -1/-1 until end of turn. whenever a creature dies this turn, each creature other than ~ gets -1/-1 until end of turn": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('massacre')], { subj: 'self', label: '-1/-1 until end of turn' })),
  },
  "Summon: Titan": {
    "iii — until end of turn, another target creature you control gains trample and gets +x/+x, where x is the number of lands you control": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('chapter', [D_b4g_scripts.E('titan3')], { subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'III — trample and +X/+X', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true } }] })),
  },
  "Angel's Grace": {
    "you can't lose the game this turn and your opponents can't win the game this turn. until end of turn, damage that would reduce your life total to less than 1 reduces it to 1 instead": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('angelGrace')]),
  },
  "Hellkite Courser": {
    "when ~ enters, you may put a commander you own from the command zone onto the battlefield. it gains haste. return it to the command zone at the beginning of the next end step": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('hellkite')], { subj: 'self', label: 'put a commander onto the battlefield' })),
  },
  "Wound Reflection": {
    "at the beginning of each end step, each opponent loses life equal to the life they lost this turn": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('endStep', [D_b4g_scripts.E('wound')], { pl: 'any', label: 'opponents lose life lost this turn' })),
  },
  "Jin-Gitaxias, Core Augur": {
    "each opponent's maximum hand size is reduced by seven": () => { /* applied in applyB4gLayers */ },
  },
  "Intruder Alarm": {
    "creatures don't untap during their controllers' untap steps": d => D_b4g_scripts.st(d, { k: 'doesntUntap', who: 'all', f: { types: ['Creature'] } }),
  },
  "Sword of Fire and Ice": {
    "equipped creature gets +2/+2 and has protection from red and from blue": D_b4g_scripts.sword('red', 'blue'),
  },
  "Sword of Forge and Frontier": {
    "equipped creature gets +2/+2 and has protection from red and from green": D_b4g_scripts.sword('red', 'green'),
  },
  };
  })(),
  // from p3c-scripts (1 cards)
  ...(() => {
  const { S, T, trig, spell, OPP, PLAYER, P3C_SCRIPTS } = D_p3c_scripts;
  return {
  'Phyrexian Obliterator': {
    "whenever a source deals damage to ~, that source's controller sacrifices that many permanents": d =>
      D_p3c_scripts.trig(d, D_p3c_scripts.T('dealtDamage', [D_p3c_scripts.S('obliterator')], { subj: 'self', label: "that source's controller sacrifices that many permanents" })),
  },
  };
  })(),
  // from p3d-scripts (2 cards)
  ...(() => {
  const { S, T, trig, stat, ATTACKED, boast, P3D_BOAST, P3D_SCRIPTS } = D_p3d_scripts;
  return {
  "Trespasser's Curse": { ['whenever a creature enchanted player controls enters, that player loses 1 life and you gain 1 life']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('etb', 'trespasser', 'etbCtl', 'that player loses 1 life and you gain 1 life', { subj: 'any', f: { types: ['Creature'] } })) },
  "Curse of Death's Hold": { ['creatures enchanted player controls get -1/-1']: d => D_p3d_scripts.stat(d, { k: 'pt', who: 'p3dEnc', p: -1, t: -1 } as D_p3d_scripts.Static) },
  };
  })(),
  // from p4b-scripts (4 cards)
  ...(() => {
  const { S, P4B_SCRIPTS, NL, airbendTrig, MORE, manyAir, ALLY, MORE2 } = D_p4b_scripts;
  return {
  'Aang, the Last Airbender': { 'when ~ enters, airbend up to one other target nonland permanent': D_p4b_scripts.airbendTrig([{ who: 'perm', f: { ...D_p4b_scripts.NL, other: true }, opt: true }], 'airbend up to one other target nonland permanent') },
  'Glider Staff': { 'when ~ enters, airbend up to one target creature': D_p4b_scripts.airbendTrig([{ who: 'perm', f: { types: ['Creature'] }, opt: true }], 'airbend up to one target creature') },
  'Airbender Ascension': { 'when ~ enters, airbend up to one target creature': D_p4b_scripts.airbendTrig([{ who: 'perm', f: { types: ['Creature'] }, opt: true }], 'airbend up to one target creature') },
  'Monk Gyatso': {
    'whenever another creature you control becomes the target of a spell or ability, you may airbend that creature': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'targeted', subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'you may airbend that creature', effects: [D_p4b_scripts.S('gyatso')] });
    },
  },
  };
  })(),
};

export function h_b3_run_probe(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const pid = ctx.item.targets?.[0]?.player ?? ctx.item.target?.player; once('x', () => { if (pid === undefined) return; S_b3_run.log(g, `${P.name} looks at ${g.players[pid].name}'s hand: ${g.players[pid].hand.map(S_b3_run.nm).join(', ') || '(empty)'}.`); }); return true; }
}

export function h_b3_run_gravePact(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      for (const q of g.players) if (q.id !== me && !q.lost) {
        const cs = q.battlefield.filter(c => S_b3_run.isType(c, 'Creature'));
        const pick = S_b3_run.pickCards(api, `:${q.id}`, q.id, cs, 1, 1, 'battlefield', `${srcName}: sacrifice a creature.`);
        once(`s${q.id}`, () => { if (pick[0] && S_b3_run.findCard(g, pick[0].uid)) S_b3_run.sacrifice(g, pick[0]); });
      }
      return true; }
}

export function h_b3_run_hydro(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); const sid = ctx.item.targets?.[0]?.stack; const it = g.stack.find(s => s.id === sid);
      if (!src || !it) return true;
      if (!S_b3_run.yes(api, '', me, `${srcName}: change the target of ${it.label} to ${S_b3_run.nm(src)}?`)) return true;
      once('x', () => {
        const ts = it.targets ?? [];
        const i0 = ts.findIndex(Boolean); if (i0 < 0) return;
        const slot = it.tslots?.[i0]; if (!slot) return;
        if (!(slot.who === 'perm' || slot.who === 'any' || slot.who === 'spellOrPerm')) { S_b3_run.log(g, `${S_b3_run.nm(src)} isn't a legal target for ${it.label}.`); return; }
        const legal = S_b3_run.validSlot(g, it.controller, slot, { card: src.uid }, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((t, i) => i === i0 ? undefined : t), takenSlots: it.tslots });
        if (!legal) { S_b3_run.log(g, `${S_b3_run.nm(src)} isn't a legal target for ${it.label}.`); return; }
        ts[i0] = { card: src.uid }; it.target = ts.find(Boolean);
        S_b3_run.log(g, `${it.label} now targets ${S_b3_run.nm(src)}.`);
      });
      return true; }
}

export function h_b3_run_torment(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const x = ctx.item.x ?? 0;
      for (let i = 0; i < x; i++) for (const q of S_b3_run.opponents(g, me)) {
        if (q.lost) continue;
        const perms = q.battlefield.filter(c => !S_b3_run.isType(c, 'Land'));
        const opts = ['Lose 3 life', ...(perms.length ? ['Sacrifice a nonland permanent'] : []), ...(q.hand.length ? ['Discard a card'] : [])];
        const ch = opts.length === 1 ? opts[0] : api.ask<string>(`${key}:${i}:${q.id}`, { pid: q.id, kind: 'color', options: opts, text: `${srcName} (${i + 1}/${x}): lose 3 life, sacrifice a nonland permanent, or discard a card?` });
        if (ch === 'Sacrifice a nonland permanent') { const pick = S_b3_run.pickCards(api, `:s${i}:${q.id}`, q.id, perms, 1, 1, 'battlefield', `${srcName}: sacrifice a nonland permanent.`); once(`s${i}:${q.id}`, () => { if (pick[0] && S_b3_run.findCard(g, pick[0].uid)) S_b3_run.sacrifice(g, pick[0]); }); }
        else if (ch === 'Discard a card') { const pick = S_b3_run.pickCards(api, `:d${i}:${q.id}`, q.id, [...q.hand], 1, 1, 'hand', `${srcName}: discard a card.`); once(`d${i}:${q.id}`, () => { if (pick[0] && q.hand.includes(pick[0])) S_b3_run.discardCard(g, pick[0]); }); }
        else once(`l${i}:${q.id}`, () => S_b3_run.loseLife(g, q.id, 3));
      }
      return true; }
}

export function h_b3_run_plaguecrafter(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      for (const q of g.players) {
        if (q.lost) continue;
        const cs = q.battlefield.filter(c => S_b3_run.isType(c, 'Creature') || S_b3_run.isType(c, 'Planeswalker'));
        if (cs.length) { const pick = S_b3_run.pickCards(api, `:${q.id}`, q.id, cs, 1, 1, 'battlefield', `${srcName}: sacrifice a creature or planeswalker.`); once(`s${q.id}`, () => { if (pick[0] && S_b3_run.findCard(g, pick[0].uid)) S_b3_run.sacrifice(g, pick[0]); }); }
        else { const pick = S_b3_run.pickCards(api, `:d${q.id}`, q.id, [...q.hand], 1, 1, 'hand', `${srcName}: discard a card.`); once(`d${q.id}`, () => { if (pick[0] && q.hand.includes(pick[0])) S_b3_run.discardCard(g, pick[0]); }); }
      }
      return true; }
}

export function h_b3_run_floodMaw(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const gift = !!ctx.item.card?.giftPromised;
      void gift;
      const c = S_b3_run.tgt(g, ctx); once('x', () => { if (c && S_b3_run.findCard(g, c.uid)) { S_b3_run.moveCard(g, c, 'hand'); S_b3_run.log(g, `${S_b3_run.nm(c)} returns to its owner's hand.`); } });
      return true; }
}

export function h_b3_run_burgeon(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const lands = P.hand.filter(S_b3_run.isLandCard);
      const pick = S_b3_run.pickCards(api, '', me, lands, 0, 1, 'hand', `${srcName}: you may put a land card from your hand onto the battlefield.`);
      once('x', () => { const c = pick[0]; if (c && P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); S_b3_run.enter(g, c, me, {}); } });
      return true; }
}

export function h_b3_run_eerie(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const ids: number[] = [];
      once('x', () => { for (const c of S_b3_run.tgtCards(g, ctx)) if (S_b3_run.findCard(g, c.uid)) { S_b3_run.exileCard(g, c); if (S_b3_run.locate(g, c.uid)?.zone === 'exile') ids.push(c.uid); } if (ids.length) S_b3_run.addDelayed(g, ctx, { at: 'endStep', label: 'return the exiled creatures', effects: ids.map(u => ({ op: 'ret', who: `uid:${u}`, dest: 'battlefield' as const, zone: 'exile' as const })) }); });
      return true; }
}

export function h_b4_run_gainTwiceX(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const n = 2 * (ctx.item.x ?? 0); for (const pid of S_b4_run.refPlayers(g, ctx, e.pl)) { S_b4_run.gainLife(g, pid, n); S_b4_run.log(g, `${g.players[pid].name} gains ${n} life.`); } }); return true;
}

export function h_b4_run_obscuringHaze(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { S_b4_run.addTempRepl(g, { ev: 'damage', byOppCreatures: true, until: 'eot', instead: { k: 'prevent' }, text: srcName }, me, ctx.item.sourceUid); S_b4_run.log(g, `${srcName}: damage that would be dealt this turn by creatures ${P.name}'s opponents control is prevented.`); }); return true;
}

export function h_b4_run_lantern(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const pid = S_b4_run.playerTarget(api); if (pid === undefined) return true; const q = g.players[pid];
      const nl = q.battlefield.filter(c => !S_b4_run.isType(c, 'Land'));
      let mode = 'life';
      if (nl.length && S_b4_run.yes(api, ':s', pid, `${srcName}: sacrifice a nonland permanent instead of losing 3 life?`)) mode = 'sac';
      else if (q.hand.length && S_b4_run.yes(api, ':d', pid, `${srcName}: discard a card instead of losing 3 life?`)) mode = 'discard';
      if (mode === 'sac') { const pick = S_b4_run.pickCards(api, ':sp', pid, nl, 1, 1, 'battlefield', `${srcName}: sacrifice a nonland permanent.`); once('x', () => { const c = pick[0]; if (c && S_b4_run.findCard(g, c.uid)) S_b4_run.sacrifice(g, c); else S_b4_run.loseLife(g, pid, 3); }); }
      else if (mode === 'discard') { const pick = S_b4_run.pickCards(api, ':dp', pid, q.hand, 1, 1, 'hand', `${srcName}: discard a card.`); once('x', () => { const c = pick[0]; if (c && q.hand.includes(c)) S_b4_run.discardCard(g, c); else S_b4_run.loseLife(g, pid, 3); }); }
      else once('x', () => S_b4_run.loseLife(g, pid, 3));
      return true;
    }
}

export function h_b4e_run_mikaeusDestroy(api: S_b4e_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
once('x', () => {
      const h = ctx.item.evCard; const c = h ? S_b4e_run.findCard(g, h.uid) : undefined;
      if (c && S_b4e_run.isType(c, 'Creature')) S_b4e_run.destroy(g, c);
    }); return true;
}

export function h_b4f_run_amulets(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // Whenever a permanent you control enters tapped, untap it.
      const c = S_b4f_run.ev(api); if (!c) return true; const b = S_b4f_run.findCard(g, c.uid);
      once('x', () => { if (b && b.etbWasTapped && b.tapped && S_b4f_run.ctl(b) === me) { b.tapped = false; S_b4f_run.log(g, `Amulet of Vigor untaps ${S_b4f_run.nm(b)}.`); } });
      return true;
    }
}

export function h_b4f_run_cityLand(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { const c = S_b4f_run.findCard(g, item.sourceUid); if (c && S_b4f_run.ev(api)?.uid !== c.uid) { S_b4f_run.log(g, `${S_b4f_run.pname(g, me)} sacrifices City of Traitors.`); S_b4f_run.sacrifice(g, c); } }); return true;
}

export function h_b4f_run_valakut(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // may deal 3 to any target; target chosen on the stack (optional)
      const m = S_b4f_run.ev(api); if (!m || !S_b4f_run.isTypeOrSub(S_b4f_run.def(m), 'Mountain')) return true;
      if (S_b4f_run.bf(g, me).filter(c => c.uid !== m.uid && S_b4f_run.isTypeOrSub(S_b4f_run.def(c), 'Mountain')).length < 5) return true;
      const t = S_b4f_run.tgt(api); if (!t) return true;
      if (!S_b4f_run.yes(api, ':m', me, 'Valakut, the Molten Pinnacle: deal 3 damage to the target?')) return true;
      once('x', () => { const s = S_b4f_run.findCard(g, item.sourceUid); if (t.card !== undefined) { const c = S_b4f_run.findCard(g, t.card); if (c) S_b4f_run.dealDamage(g, item.sourceId, s, { card: c }, 3); } else if (t.player !== undefined) S_b4f_run.dealDamage(g, item.sourceId, s, { player: t.player }, 3); });
      return true;
    }
}

export function h_b4f_run_triska(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { if (P.hand.length === 13) { g.winner = me; S_b4f_run.log(g, `${S_b4f_run.pname(g, me)} wins the game (Triskaidekaphile).`); } }); return true;
}

export function h_b4f_run_monument(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const cs = S_b4f_run.creaturesOf(g, me);
      once('x', () => {
        if (cs.length) { const c = cs.length === 1 ? cs[0] : S_b4f_run.pick(api, ':s', me, cs, 1, 1, 'battlefield', 'Eldrazi Monument: sacrifice a creature.')[0]; if (c) S_b4f_run.sacrifice(g, c); }
        else { const s = S_b4f_run.findCard(g, item.sourceUid); if (s) S_b4f_run.sacrifice(g, s); }
      });
      return true;
    }
}

export function h_b4f_run_bloodsucker(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { const s = S_b4f_run.findCard(g, item.sourceUid); let n = 0; for (const o of S_b4f_run.opponents(g, me)) n += S_b4f_run.dealDamage(g, item.sourceId, s, { player: o.id }, 1) || 0; if (n > 0) S_b4f_run.gainLife(g, me, n); }); return true;
}

export function h_b4f_run_fullUntap(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { for (const c of S_b4f_run.creaturesOf(g, me)) if ((c.atkTimes ?? 0) > 0 && c.tapped) { c.tapped = false; } }); return true;
}

export // ---------------- spells ----------------
function h_b4f_run_crackle(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const x = item.x ?? 0; once('x', () => { for (const t of item.targets ?? []) { if (!t) continue; if (t.card !== undefined) { const c = S_b4f_run.findCard(g, t.card); if (c) S_b4f_run.dealDamage(g, item.sourceId, item.card, { card: c }, 5 * x); } else if (t.player !== undefined) S_b4f_run.dealDamage(g, item.sourceId, item.card, { player: t.player }, 5 * x); } }); return true; }
}

export function h_b4f_run_doublePow(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.tgtCard(api); once('x', () => { if (c) S_b4f_run.doublePower(g, c); }); return true; }
}

export function h_b4f_run_legionLead(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.tgtCard(api); once('x', () => { if (c) { S_b4f_run.doublePower(g, c); c.kw = [...(c.kw ?? []), 'first strike']; } }); return true; }
}

export function h_b4f_run_temurRage(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.tgtCard(api); once('x', () => { if (c && S_b4f_run.ferocious(g, me)) c.kw = [...(c.kw ?? []), 'trample']; }); return true; }
}

export function h_b4f_run_stubborn(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const t = S_b4f_run.tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      once('x', () => { S_b4f_run.counterItem(g, it, me); });
      return true;
    }
}

export function h_b4f_run_inGarruk(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { for (const p of g.players) if (p.id !== me) for (const c of [...p.battlefield]) if (S_b4f_run.isType(c, 'Creature') || S_b4f_run.isType(c, 'Planeswalker')) S_b4f_run.destroy(g, c); }); return true;
}

export function h_b4f_run_fell(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.tgtCard(api); once('x', () => { if (!c) return; const pw = S_b4f_run.power(g, c); for (const x of S_b4f_run.all(g)) if (S_b4f_run.isType(x, 'Creature') && S_b4f_run.power(g, x) > pw) S_b4f_run.destroy(g, x); }); return true; }
}

export function h_b4f_run_shatterskull(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const x = item.x ?? 0; const n = x >= 6 ? 2 * x : x;
      const cs = (item.targets ?? []).map(t => t?.card !== undefined ? S_b4f_run.findCard(g, t.card) : undefined).filter((c): c is S_b4f_run.Card => !!c);
      if (!cs.length || n <= 0) return true;
      let first = n;
      if (cs.length > 1) { const opts = Array.from({ length: n - 1 }, (_, i) => String(i + 1)); first = +S_b4f_run.choose(api, ':d', me, opts, `Shatterskull Smashing: damage to assign to ${S_b4f_run.nm(cs[0])} (total ${n}; the rest goes to ${S_b4f_run.nm(cs[1])}).`); }
      once('x', () => { S_b4f_run.dealDamage(g, item.sourceId, item.card, { card: cs[0] }, first); if (cs[1]) S_b4f_run.dealDamage(g, item.sourceId, item.card, { card: cs[1] }, n - first); });
      return true;
    }
}

export function h_b4f_run_misdirect(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
return S_b4f_run.retargetTo(api, false);
}

export function h_b4f_run_giver(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const c = S_b4f_run.tgtCard(api);
      const col = S_b4f_run.choose(api, ':c', me, ['colorless', 'W', 'U', 'B', 'R', 'G'], 'Giver of Runes: protection from colorless, or choose a color.');
      once('x', () => { if (!c) return; if (col === 'colorless') c.kw = [...(c.kw ?? []), 'protection from colorless']; else { c.chosenColor = col as never; c.chosenProtT = g.turn; c.kw = [...(c.kw ?? []), 'protection from chosen']; } S_b4f_run.log(g, `${S_b4f_run.nm(c)} gains protection from ${col === 'colorless' ? 'colorless' : S_b4f_run.CW[col]} until end of turn.`); });
      return true;
    }
}

export function h_b4f_run_nezahal(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const c = S_b4f_run.findCard(g, item.sourceUid); if (!c) return true;
      once('x', () => { S_b4f_run.exileCard(g, c); });
      if (!ctx.ans.nezDelayed) { ctx.ans.nezDelayed = true; S_b4f_run.delayed(g, api, 'Nezahal returns tapped', [S_b4f_run.S('nezRet', { n: c.uid })]); }
      return true;
    }
}

export function h_b4f_run_nezRet(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const u = (api.e as { n?: number }).n; once('x', () => { const l = u !== undefined ? S_b4f_run.locate(g, u) : undefined; if (!l || l.zone !== 'exile') return; S_b4f_run.moveCard(g, l.c, 'battlefield', { tapped: true, ctl: S_b4f_run.ownerOf(l.c) }); });
      return true;
    }
}

export function h_b4f_run_homeward(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { for (const c of S_b4f_run.all(g)) if (S_b4f_run.isType(c, 'Creature')) { const o = S_b4f_run.ownerOf(c); if (S_b4f_run.ctl(c) !== o) S_b4f_run.changeControl(g, c, o); } }); return true;
}

export function h_b4f_run_staff(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.tgtCard(api); once('x', () => { if (c) S_b4f_run.destroy(g, c); }); return true; }
}

export function h_b4f_run_decreeCycle(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { for (const c of S_b4f_run.all(g)) if (S_b4f_run.isType(c, 'Creature')) { c.pp -= 2; c.pt -= 2; } S_b4f_run.log(g, 'All creatures get -2/-2 until end of turn.'); S_b4f_run.checkState(g); }); return true;
}

export function h_b4f_run_suture(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const v = S_b4f_run.ev(api) ? S_b4f_run.ctl(S_b4f_run.ev(api)!) : undefined; if (v === undefined) return true; if (!S_b4f_run.yes(api, ':m', me, `Suture Priest: ${S_b4f_run.pname(g, v)} loses 1 life?`)) return true; once('x', () => S_b4f_run.loseLife(g, v, 1)); return true; }
}

export function h_b4f_run_emblemDie(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const opps = S_b4f_run.opponents(g, me); if (!opps.length) return true;
      const v = opps.length === 1 ? opps[0].id : api.ask<number>(api.key + ':p', { pid: me, kind: 'player', players: opps.map(o => o.id), text: 'Emblem: target opponent loses 1 life.' });
      once('x', () => { S_b4f_run.loseLife(g, v, 1); S_b4f_run.gainLife(g, me, 1); });
      return true;
    }
}

export // Galadriel's Dismissal
function h_b4g_run_galadriel(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => {
        if (item.kicked) { const pid = S_b4g_run.tgtPlayer(api); if (pid === undefined) return; for (const c of S_b4g_run.creaturesOf(g, pid)) S_b4g_run.phaseOut(g, c); }
        else { const c = S_b4g_run.tgtCard(api); if (c && S_b4g_run.findCard(g, c.uid)) S_b4g_run.phaseOut(g, c); }
      });
      return true;
    }
}

export // Desynchronization
function h_b4g_run_desync(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { for (const c of S_b4g_run.all(g)) if (!S_b4g_run.isType(c, 'Land') && !S_b4g_run.isHistoric(c)) { S_b4g_run.moveCard(g, c, 'hand'); S_b4g_run.log(g, `${S_b4g_run.nm(c)} returns to its owner's hand.`); } }); return true; }
}

export // Urza's Ruinous Blast
function h_b4g_run_urza(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { for (const c of S_b4g_run.all(g)) if (!S_b4g_run.isType(c, 'Land') && !S_b4g_run.def(c).legendary) S_b4g_run.exileCard(g, c); }); return true; }
}

export // Run Away Together
function h_b4g_run_runaway(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { for (const i of [0, 1]) { const c = S_b4g_run.tgtCard(api, i); if (c && S_b4g_run.findCard(g, c.uid)) { S_b4g_run.moveCard(g, c, 'hand'); S_b4g_run.log(g, `${S_b4g_run.nm(c)} returns to its owner's hand.`); } } }); return true; }
}

export // Knuckles
function h_b4g_run_knuckles(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { if (S_b4g_run.bf(g, me).filter(c => S_b4g_run.isType(c, 'Artifact')).length >= 30) S_b4g_run.winGame(g, me); }); return true; }
}

export // Daxos
function h_b4g_run_daxos(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => S_b4g_run.gainLife(g, me, 1)); return true; }
}

export // Angel's Grace
function h_b4g_run_angelGrace(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { P.b4gGraceT = g.turn; S_b4g_run.addTempRepl(g, { ev: 'damage', pl: 'you', instead: { k: 'floorLife', n: 1 }, until: 'eot', text: "Angel's Grace" } as never, me, item.sourceUid); S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} can't lose the game this turn and opponents can't win.`); });
      return true;
    }
}

export // Hellkite Courser
function h_b4g_run_hellkite(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const cmds = P.command.filter(c => S_b4g_run.isCommander(g, c));
      if (!cmds.length) return true;
      if (!S_b4g_run.yes(api, ':may', me, `${srcName}: put a commander you own from the command zone onto the battlefield?`)) return true;
      const c = cmds.length === 1 ? cmds[0] : S_b4g_run.pick(api, ':c', me, cmds, 1, 1, 'command', `${srcName}: choose a commander.`)[0];
      if (!c) return true;
      once('x', () => { P.command = P.command.filter(x => x !== c); S_b4g_run.moveCard(g, c, 'battlefield', { ctl: me }); const b = S_b4g_run.findCard(g, c.uid); if (b) b.kw = [...new Set([...(b.kw ?? []), 'haste'])]; });
      const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; S_b4g_run.nextEnd(g, api, `${S_b4g_run.nm(c)} returns to the command zone`, [S_b4g_run.S('cmdBack', { n: c.uid })]); }
      return true;
    }
}

export function h_b4g_run_cmdBack(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const u = (api.e as { n?: number }).n; once('x', () => { const c = u !== undefined ? S_b4g_run.findCard(g, u) : undefined; if (c) { const o = S_b4g_run.ownerOf(c); S_b4g_run.moveCard(g, c, 'exile'); const q = g.players[o]; q.exile = q.exile.filter(x => x !== c); q.command.push(c); S_b4g_run.log(g, `${S_b4g_run.nm(c)} returns to the command zone.`); } }); return true; }
}

export // Wound Reflection
function h_b4g_run_wound(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { for (const o of S_b4g_run.opponents(g, me)) { const n = o.lostLife ?? 0; if (n > 0) S_b4g_run.loseLife(g, o.id, n); } }); return true; }
}

export // Intruder Alarm
function h_b4g_run_intruder(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { for (const c of S_b4g_run.allCreatures(g)) if (c.tapped) { c.tapped = false; } }); return true; }
}

export // Summon: Titan III
function h_b4g_run_titan3(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { const c = S_b4g_run.tgtCard(api); if (!c || !S_b4g_run.findCard(g, c.uid)) return; const x = S_b4g_run.landsOf(g, me).length; c.pp += x; c.pt += x; c.kw = [...new Set([...(c.kw ?? []), 'trample'])]; S_b4g_run.layer(g); });
      return true;
    }
}

export // Massacre Girl
function h_b4g_run_massacre(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { S_b4g_run.massacreHit(g, me, item.sourceUid); });
      const dk = 'w'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; (g.watch ??= []).push({ uid: undefined, ev: 'dies', controller: me, sourceId: item.sourceId, sourceUid: item.sourceUid, label: 'each creature other than Massacre Girl gets -1/-1 until end of turn', effects: [S_b4g_run.S('massacreAgain')], until: 'eot', b4gAny: true } as never); }
      return true;
    }
}

export function h_b4g_run_massacreAgain(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => S_b4g_run.massacreHit(g, me, item.sourceUid)); return true; }
}

export // Phyrexian Obliterator: that source's controller sacrifices that many permanents of their choice.
function h_p3c_run_obliterator(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        const them = ctx.item.event?.p3cSrcCtl; const n = ctx.item.event?.amount ?? 0;
        if (them === undefined || n <= 0) return;
        const p = g.players[them];
        const isPerm = (c: S_p3c_run.Card) => ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle'].some(t => S_p3c_run.isType(c, t));
        for (let i = 0; i < n; i++) {
          const ok = `p3cSac:${i}`; if (ctx.ans[ok]) continue;
          const cs = p.battlefield.filter(isPerm); if (!cs.length) break;
          let c = S_p3c_run.worst(cs, 1)[0];
          if (cs.length > 1) {
            const a = S_p3c_run.askPlayer<number[]>(api, `:s${i}`, { pid: them, kind: 'pick', cards: [...cs], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a permanent of your choice (${i + 1} of ${n}).` }, () => [c.uid]);
            c = cs.find(x => x.uid === a[0]) ?? c;
          }
          S_p3c_run.log(g, `${p.name} sacrifices ${S_p3c_run.nm(c)}.`); S_p3c_run.sacrifice(g, c); ctx.ans[ok] = true;
        }
      });
      return true;
    }
}

export function h_p4b_run_gyatso(api: S_p4b_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
{
      const c = ctx.item.evCard ? (S_p4b_run.locate(g, ctx.item.evCard.uid)?.c ?? ctx.item.evCard) : undefined;
      if (!c || !g.players.some(q => q.battlefield.includes(c))) return true;
      const yes = api.ask<boolean>(api.key + ':may', { pid: me, kind: 'may', text: `Airbend ${S_p4b_run.def(c).name}?` });
      once('x', () => { if (yes && g.players.some(q => q.battlefield.includes(c))) S_p4b_run.p4bAirbend(g, c); });
      return true;
    }
}

export function h_ecc_run_divideDmg(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const n = S_ecc_run.amt(g, ctx, e.n ?? 0);
      const cs = (ctx.item.targets ?? []).map((t, i) => S_ecc_run.tgt(g, ctx, i)).filter((c): c is S_ecc_run.Card => !!c && (S_ecc_run.isType(c, 'Creature') || S_ecc_run.isType(c, 'Planeswalker')));
      if (n <= 0 || !cs.length) return true;
      const src = S_ecc_run.srcOf(g, ctx);
      let left = n;
      for (let i = 0; i < cs.length; i++) {
        const share = i === cs.length - 1 ? left : Math.max(1, Math.floor(left / (cs.length - i)));
        if (share <= 0) break;
        S_ecc_run.dealDamage(g, ctx.item.sourceId, src, { card: cs[i] }, share);
        left -= share;
      }
      return true;
    }
}

export function h_ecc_run_treePerdition(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const pid = S_ecc_run.tgtPl(ctx); const src = S_ecc_run.srcOf(g, ctx);
      if (pid === undefined || !src) return true;
      const q = g.players[pid];
      const t = S_ecc_run.toughness(g, src);
      const life = q.life;
      once('t', () => {
        if (t < q.life) q.lostLife += q.life - t;
        q.life = t;
        src.anim = { p: S_ecc_run.power(g, src), t: life, perm: true, ts: (src.ts ?? 0) + 1 };
        S_ecc_run.layer(g);
        S_ecc_run.log(g, `${q.name}'s life total becomes ${t}. ${S_ecc_run.nm(src)}'s toughness becomes ${life}.`);
      });
      return true;
    }
}

export function h_eoc_run_planetary(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('p', () => {
        for (const q of g.players) {
          const lands = q.battlefield.filter(c => S_eoc_run.isType(c, 'Land'));
          if (lands.length <= 6) continue;
          const keep = q.human
            ? ask<number[]>(`${key}:${q.id}`, { pid: q.id, kind: 'pick', cards: lands, min: 6, max: 6, zone: 'battlefield', text: `${srcName}: choose six lands to keep.` })
            : lands.slice(0, 6).map(c => c.uid);
          for (const c of lands) if (!keep.includes(c.uid)) S_eoc_run.sacrifice(g, c);
        }
      });
      return true;
    }
}

export function h_eoc_run_cloudKey(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const s = ctx.item.card ?? S_eoc_run.srcOf(g, ctx); if (!s) return true;
      const ty = ask<string>(key, { pid: me, kind: 'ctype', options: ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Sorcery'], text: `${srcName}: choose artifact, creature, enchantment, instant, or sorcery.` });
      s.chosenType = ty;
      S_eoc_run.log(g, `${srcName}: the chosen type is ${ty}.`);
      return true;
    }
}

export function h_eoc_run_depthshaker(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cands = P.battlefield.filter(c => S_eoc_run.isType(c, 'Artifact') && !S_eoc_run.isType(c, 'Creature'));
      if (!cands.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'battlefield', text: `${srcName}: any number of noncreature artifacts become 3/3 creatures until end of turn, then are sacrificed.` });
      for (const u of pick) {
        const c = cands.find(x => x.uid === u); if (!c) continue;
        c.anim = { p: 3, t: 3, perm: false, ts: g.turn };
        S_eoc_run.addDelayed(g, ctx, { at: 'endStep', pid: me, label: `Sacrifice ${S_eoc_run.nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` } as never] });
        S_eoc_run.log(g, `${S_eoc_run.nm(c)} becomes a 3/3 artifact creature.`);
      }
      S_eoc_run.layer(g);
      return true;
    }
}

export function h_fdc_run_allIsDust(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        for (const q of g.players) for (const c of [...q.battlefield]) if (S_fdc_run.coloredPerm(c)) S_fdc_run.sacrifice(g, c);
        S_fdc_run.log(g, `${srcName}: each player sacrifices their colored permanents.`);
      });
      return true;
    }
}

export function h_fdc_run_chandrasIgnition(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_fdc_run.tgt(g, ctx);
      if (!c) return true;
      once('x', () => {
        const n = S_fdc_run.power(g, c);
        for (const x of S_fdc_run.allBf(g)) if (x !== c && S_fdc_run.isType(x, 'Creature')) S_fdc_run.dealDamage(g, c.id, c, { card: x }, n);
        for (const o of S_fdc_run.opponents(g, S_fdc_run.ctl(c))) S_fdc_run.dealDamage(g, c.id, c, { player: o.id }, n);
      });
      return true;
    }
}

export function h_fdc_run_linvalaLife(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      if (!S_fdc_run.opponents(g, me).some(o => o.life > P.life)) return true;
      once('x', () => { P.life += 5; P.gained += 5; S_fdc_run.log(g, `${P.name} gains 5 life (${srcName}).`); });
      return true;
    }
}

export function h_fdc_run_metroLife(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const n = ctx.item.event?.amount ?? 0;
      if (n > 0) once('x', () => { P.life += n; P.gained += n; S_fdc_run.log(g, `${P.name} gains ${n} life (${srcName}).`); });
      return true;
    }
}

export function h_fdc_run_ramThrough(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const a = S_fdc_run.tgt(g, ctx, 0); const b = S_fdc_run.tgt(g, ctx, 1);
      if (!a || !b) return true;
      once('x', () => {
        const n = S_fdc_run.power(g, a);
        const lethal = Math.max(0, S_fdc_run.toughness(g, b) - b.damage);
        S_fdc_run.dealDamage(g, a.id, a, { card: b }, n);
        if (S_fdc_run.hasKw(a, 'trample') && n > lethal) S_fdc_run.dealDamage(g, a.id, a, { player: S_fdc_run.ctl(b) }, n - lethal);
      });
      return true;
    }
}

export function h_fdc_run_thunderbreak(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const evp = ctx.item.event?.by ?? ctx.item.event?.player;
      // opponent who targeted
      const who = evp !== undefined && evp !== me ? evp : undefined;
      if (who === undefined) return true;
      once('x', () => { S_fdc_run.dealDamage(g, ctx.item.sourceId, S_fdc_run.srcOf(g, ctx), { player: who }, 3); });
      return true;
    }
}

export function h_fic_run_yuffieSteal(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const art = S_fic_run.tgt(g, ctx);
      if (art && src) once('ysf', () => {
        const back = art.owner; S_fic_run.changeControl(g, art, me);
        (g.steals ??= []).push({ uid: art.uid, back, src: src.uid } as { uid: number; back: number; src?: number });
        S_fic_run.log(g, `${P.name} gains control of ${S_fic_run.nm(art)} for as long as they control ${srcName}.`);
        const eqs = P.battlefield.filter(c => (S_fic_run.def(c).sub ?? []).includes('Equipment'));
        if (eqs.length) {
          const pick = ask<number[]>(key + ':eq', { pid: me, kind: 'pick', cards: eqs, min: 0, max: 1, zone: 'battlefield', text: `Attach an Equipment to ${srcName}?` });
          const eq = eqs.find(x => pick.includes(x.uid));
          if (eq) { eq.attachedTo = src.uid; S_fic_run.log(g, `${S_fic_run.nm(eq)} is attached to ${srcName}.`); }
        }
      });
      return true;
    }
}

export // ----- leftover kinds (reprints & set cards) -----
function h_fic_run_archfiendSac(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const pid = S_fic_run.evPl(ctx) ?? (ctx.item.event?.player); if (pid === undefined) return true;
      const q = g.players[pid]; const cr = q.battlefield.filter(c => S_fic_run.isType(c, 'Creature'));
      if (cr.length <= 2) return true;
      const keep = ask<number[]>(key, { pid, kind: 'pick', cards: cr, min: 0, max: 2, zone: 'battlefield', text: 'Choose up to two creatures to keep; sacrifice the rest.' });
      once('af', () => { for (const c of cr.filter(x => !keep.includes(x.uid))) S_fic_run.sacrifice(g, c); });
      return true;
    }
}

export function h_fic_run_thancredGuard(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t || !src) return true;
      once('tg', () => { (t as S_fic_run.Card & { indUntilSrc?: number }).indUntilSrc = src.uid; (t as S_fic_run.Card & { pkw?: string[] }).pkw = [...((t as S_fic_run.Card & { pkw?: string[] }).pkw ?? []), 'indestructible']; S_fic_run.log(g, `${S_fic_run.nm(t)} has indestructible for as long as ${P.name} controls ${srcName}.`); });
      return true;
    }
}

export function h_soc_leftovers_run_waveReckon(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('wv', () => {
        for (const q of g.players) for (const c of [...q.battlefield]) if (S_soc_leftovers_run.isType(c, 'Creature')) S_soc_leftovers_run.dealDamage(g, c.id, c, { card: c }, S_soc_leftovers_run.power(g, c));
      });
      return true;
    }
}

export function h_soc_leftovers_run_archMap(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const evp = S_soc_leftovers_run.evC(ctx)?.owner;
      if (evp === undefined) return true;
      const their = g.players[evp].battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Land')).length;
      const yours = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Land')).length;
      if (their <= yours) return true;
      const lands = P.hand.filter(c => S_soc_leftovers_run.isType(c, 'Land'));
      if (!lands.length) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Put a land card from your hand onto the battlefield?' });
      if (yes) once('am', () => {
        const a = lands.length === 1 ? [lands[0].uid] : ask<number[]>(key + ':l', { pid: me, kind: 'pick', cards: lands, min: 1, max: 1, zone: 'hand', text: 'Choose a land.' });
        const c = lands.find(x => a.includes(x.uid)); if (c) { P.hand = P.hand.filter(x => x !== c); S_soc_leftovers_run.enter(g, c, me); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_guardianPhase(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('gp', () => {
        const others = P.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') && c.uid !== src?.uid);
        const a = others.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: others, min: 0, max: others.length, zone: 'battlefield', text: 'Any number of other creatures you control phase out.' }) : [];
        for (const c of others.filter(x => a.includes(x.uid))) {
          P.battlefield = P.battlefield.filter(x => x !== c);
          (P.phased ??= []).push(c);
          S_soc_leftovers_run.log(g, `${S_soc_leftovers_run.nm(c)} phases out.`);
        }
      });
      return true;
    }
}

export function h_soc_leftovers_run_biomass(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const x = S_soc_leftovers_run.evX(ctx);
      once('bm', () => { for (const c of P.battlefield) if (S_soc_leftovers_run.isType(c, 'Creature')) c.anim = { p: x, t: x, ts: g.turn }; S_soc_leftovers_run.log(g, `Creatures you control have base power and toughness ${x}/${x} until end of turn.`); });
      return true;
    }
}

export function h_frc_obNix(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      once('x', () => { let n = 0; for (const o of S_frc.opponents(g, me)) for (const c of [...o.battlefield]) if (S_frc.isType(c, 'Creature') && c.tapped) { S_frc.destroy(g, c); if (!S_frc.findCard(g, c.uid)) n++; } if (n) { S_frc.gainLife(g, me, n); S_frc.log(g, `${P.name} gains ${n} life.`); } });
      return true;
    }
}

export function h_frc_reproach(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const pid = tgt()?.player; if (pid === undefined) return true; const q = g.players[pid];
      once('p', () => { q.teferi = true; for (const c of [...q.battlefield]) if (!S_frc.isType(c, 'Land')) S_frc.phaseOut(g, c); S_frc.log(g, `Until ${q.name}'s next turn, their life total can't change, they have protection from everything, and their nonland permanents phase out.`); });
      return true;
    }
}

export function h_frc_serra(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const s = ctx.item.card; if (!s) return true;
      const ty = ask<string>(key, { pid: me, kind: 'color', options: S_frc.CARD_TYPES, text: `${srcName}: choose a card type. You and creatures you control have protection from it.` });
      once('t', () => { s.protType = ty; S_frc.log(g, `${P.name} chooses ${ty}.`); });
      return true;
    }
}

export function h_trek_concerted(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const kws = ['flying', 'fear', 'first strike', 'double strike', 'trample', 'vigilance'] as const;
      const have = new Set<string>();
      const cr = P.battlefield.filter(c => S_trek.isType(c, 'Creature'));
      for (const c of cr) {
        const ks = [...(S_trek.def(c).keywords ?? []), ...(c.kw ?? []), ...(c.skw ?? []), ...(c.pkw ?? [])].map(k => k.toLowerCase());
        for (const k of kws) if (ks.includes(k)) have.add(k);
        for (const k of ks) {
          if (k.startsWith('protection') || k.endsWith('walk') || k.includes('walk')) have.add(k);
        }
      }
      once('g', () => {
        for (const c of cr) {
          for (const k of have) if (!(c.kw ?? []).includes(k)) (c.kw ??= []).push(k);
        }
        if (have.size) S_trek.log(g, `Creatures ${P.name} controls gain ${[...have].join(', ')} until end of turn.`);
      });
      return true;
    }
}

export function h_trek_phaseSelf(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('s', () => { if (src) S_trek.phaseOut(g, src); });
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "probe": h_b3_run_probe,
  "gravePact": h_b3_run_gravePact,
  "hydro": h_b3_run_hydro,
  "torment": h_b3_run_torment,
  "plaguecrafter": h_b3_run_plaguecrafter,
  "floodMaw": h_b3_run_floodMaw,
  "burgeon": h_b3_run_burgeon,
  "eerie": h_b3_run_eerie,
});
registerHandlers('b4-run', {
  "gainTwiceX": h_b4_run_gainTwiceX,
  "obscuringHaze": h_b4_run_obscuringHaze,
  "lantern": h_b4_run_lantern,
});
registerHandlers('b4e-run', {
  "mikaeusDestroy": h_b4e_run_mikaeusDestroy,
});
registerHandlers('b4f-run', {
  "amulets": h_b4f_run_amulets,
  "cityLand": h_b4f_run_cityLand,
  "valakut": h_b4f_run_valakut,
  "triska": h_b4f_run_triska,
  "monument": h_b4f_run_monument,
  "bloodsucker": h_b4f_run_bloodsucker,
  "fullUntap": h_b4f_run_fullUntap,
  "crackle": h_b4f_run_crackle,
  "doublePow": h_b4f_run_doublePow,
  "legionLead": h_b4f_run_legionLead,
  "temurRage": h_b4f_run_temurRage,
  "stubborn": h_b4f_run_stubborn,
  "inGarruk": h_b4f_run_inGarruk,
  "fell": h_b4f_run_fell,
  "shatterskull": h_b4f_run_shatterskull,
  "misdirect": h_b4f_run_misdirect,
  "giver": h_b4f_run_giver,
  "nezahal": h_b4f_run_nezahal,
  "nezRet": h_b4f_run_nezRet,
  "homeward": h_b4f_run_homeward,
  "staff": h_b4f_run_staff,
  "decreeCycle": h_b4f_run_decreeCycle,
  "suture": h_b4f_run_suture,
  "emblemDie": h_b4f_run_emblemDie,
});
registerHandlers('b4g-run', {
  "galadriel": h_b4g_run_galadriel,
  "desync": h_b4g_run_desync,
  "urza": h_b4g_run_urza,
  "runaway": h_b4g_run_runaway,
  "knuckles": h_b4g_run_knuckles,
  "daxos": h_b4g_run_daxos,
  "angelGrace": h_b4g_run_angelGrace,
  "hellkite": h_b4g_run_hellkite,
  "cmdBack": h_b4g_run_cmdBack,
  "wound": h_b4g_run_wound,
  "intruder": h_b4g_run_intruder,
  "titan3": h_b4g_run_titan3,
  "massacre": h_b4g_run_massacre,
  "massacreAgain": h_b4g_run_massacreAgain,
});
registerHandlers('p3c-run', {
  "obliterator": h_p3c_run_obliterator,
});
registerHandlers('p4b-run', {
  "gyatso": h_p4b_run_gyatso,
});
registerHandlers('ecc-run', {
  "divideDmg": h_ecc_run_divideDmg,
  "treePerdition": h_ecc_run_treePerdition,
});
registerHandlers('eoc-run', {
  "planetary": h_eoc_run_planetary,
  "cloudKey": h_eoc_run_cloudKey,
  "depthshaker": h_eoc_run_depthshaker,
});
registerHandlers('fdc-run', {
  "allIsDust": h_fdc_run_allIsDust,
  "chandrasIgnition": h_fdc_run_chandrasIgnition,
  "linvalaLife": h_fdc_run_linvalaLife,
  "metroLife": h_fdc_run_metroLife,
  "ramThrough": h_fdc_run_ramThrough,
  "thunderbreak": h_fdc_run_thunderbreak,
});
registerHandlers('fic-run', {
  "yuffieSteal": h_fic_run_yuffieSteal,
  "archfiendSac": h_fic_run_archfiendSac,
  "thancredGuard": h_fic_run_thancredGuard,
});
registerHandlers('soc-leftovers-run', {
  "waveReckon": h_soc_leftovers_run_waveReckon,
  "archMap": h_soc_leftovers_run_archMap,
  "guardianPhase": h_soc_leftovers_run_guardianPhase,
  "biomass": h_soc_leftovers_run_biomass,
});
registerHandlers('frc', {
  "obNix": h_frc_obNix,
  "reproach": h_frc_reproach,
  "serra": h_frc_serra,
});
registerHandlers('trek', {
  "concerted": h_trek_concerted,
  "phaseSelf": h_trek_phaseSelf,
});
