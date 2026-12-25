/** Hand-written card scripts and runtime bodies grouped by mechanic: costs-casting (engine cleanup Phase 5a).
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
import * as D_p3c_scripts from './defs/p3c-scripts';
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
import * as S_soc from './support/soc';

export const SCRIPTS_COSTS_CASTING: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (46 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  "King Solomon's Frogs": { 'when ~ enters, if you cast it, for each opponent, exile up to one target permanent that player controls with mana value 3 or greater. for each permanent exiled this way, its controller draws a card': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('frogs')], { subj: 'self', ifc: { k: 'wasCast' }, label: 'exile up to one permanent (MV 3+) of each opponent', tslots: D_scripts.eachOpp({ mvGE: 3 }) })) },
  'The Fantasticar': { 'whenever you cast a noncreature spell, you may have ~ become an artifact creature until end of turn': d => D_scripts.trig(d, D_scripts.T('cast', [{ op: 'may', text: 'have it become an artifact creature until end of turn', sub: [{ op: 'becomes', who: 'self', ce: { addTypes: ['Artifact', 'Creature'] }, until: 'eot' }] }], { pl: 'you', filter: 'noncreature', label: 'become an artifact creature' } as Partial<D_scripts.TriggerDef>)) },
  'Baxter Building': { '{4}, {t}: add four mana in any combination of colors': d => { (d.abilities ??= []).push({ label: 'Add four mana in any combination of colors', mana: { generic: 4 }, tap: true, effects: [{ op: 'addMana', n: 4, mana: ['ANY'] }] }); } },
  'Avenge': {
    '~ costs {2} less to cast if a player attacked you during their last turn': d => { d.costLessIf = { n: 2, cond: { k: 'attackedLastTurn' } }; },
    'destroy all creatures. you gain 1 life for each creature destroyed this way': d => D_scripts.spell(d, [D_scripts.S('avenge')]),
  },
  'Heroic Return': {
    '~ costs {2} less to cast if a creature is attacking you': d => { d.costLessIf = { n: 2, cond: { k: 'atkMeGE', n: 1 } }; },
    'return target creature card from your graveyard to the battlefield. if a hero enters this way, it enters with two additional +1/+1 counters on it': d => D_scripts.spell(d, [D_scripts.S('retHero', { n: 2 })], [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'] } }]),
  },
  'Metalwork Colossus': { '~ costs {x} less to cast, where x is the total mana value of noncreature artifacts you control': d => { d.selfCostLess = { n: 1, per: { mvSum: { types: ['Artifact'], notTypes: ['Creature'] } } }; } },
  'West Coast Expansion': { 'draw x cards. if x is 5 or more, you may cast a hero spell from your hand without paying its mana cost': d => D_scripts.spell(d, [D_scripts.S('westCoast')]) },
  'Crystal, Inhuman Princess': { 'whenever you cast a noncreature spell, ~ deals x damage to each opponent, where x is the number of colors that spell is': d => D_scripts.trig(d, D_scripts.T('cast', [{ op: 'damage', pl: 'opps', n: { colorsOf: 'ev' } }], { pl: 'you', filter: 'noncreature', label: 'X damage to each opponent (colors of that spell)' } as Partial<D_scripts.TriggerDef>)) },
  'Glorious Purpose': { 'when the sixth plan counter is put on ~, sacrifice it. if you do, exile the top four cards of your library. you may cast any number of spells from among them without paying their mana costs. put the rest into your hand': d => D_scripts.trig(d, D_scripts.T('counterPut', [D_scripts.S('glorious')], { subj: 'self', ifc: { k: 'ctrCross', kind: 'plan', n: 6 }, label: 'sacrifice; cast spells from the top four free' })) },
  'Photon, Mighty Marvel': { "whenever ~ deals combat damage to a player, add that much mana of any one color. until end of turn, you don't lose this mana as steps and phases end": d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('photon')], { subj: 'self', label: 'add that much mana of one color' })) },
  'Quicksilver, Speedster': { 'as long as ~ is tapped, you may cast spells as though they had flash': d => { (d.statics ??= []).push({ k: 'flashIfTapped', who: 'self' }); } },
  'Captain Mar-Vell, Space-Born': { 'cosmic awareness — as long as an opponent has cast a spell this turn, you may cast spells as though they had flash': d => { (d.statics ??= []).push({ k: 'flashIfOppCast', who: 'self' }); } },
  'Hatut Zeraze Strike Force': { "when you cast ~, copy it for each time you've cast your commander from the command zone this game": d => D_scripts.trig(d, D_scripts.T('castSelf', [D_scripts.S('copySpellCmd')], { label: 'copy it per commander cast from the command zone' })) },
  'Cosmic Crucible': {
    'at the beginning of your first main phase, add four mana in any combination of colors': d => D_scripts.trig(d, D_scripts.T('firstMain', [D_scripts.S('crucibleMana')], { pl: 'you', label: 'add four mana in any combination of colors' })),
    'whenever you cast a noncreature spell, you may copy it. you may choose new targets for the copy. do this only once each turn': d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('copySpellOnce')], { pl: 'you', filter: 'noncreature', label: 'you may copy it (once each turn)' })),
  },
  'Vision, Synthezoid Avenger': { "whenever a player casts a spell, if it isn't that player's turn, choose one —\n• put a +1/+1 counter on ~.\n• ~ phases out": d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('vision')], { pl: 'any', label: "+1/+1 counter or phase out (spell cast on another player's turn)" })) },
  'Folk Hero': { 'commander creatures you own have "whenever you cast a spell that shares a creature type with ~, draw a card. this ability triggers only once each turn."': d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('folkHero')], { pl: 'you', label: 'commander creatures you own: draw a card if the spell shares a creature type (once each turn)' })) },
  'Scarlet Witch, Chaotic Avenger': { 'whenever ~ deals combat damage to a player, look at the top two cards of your library, then exile them face down. then you may cast a hero or noncreature spell from among cards exiled with ~ without paying its mana cost': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('witch')], { subj: 'self', label: 'exile the top two cards; you may cast a Hero or noncreature spell from among them free' })) },
  'Conduit of Worlds': {
    'you may play lands from your graveyard': d => { d.landsFromGy = true; },
    "{t}: choose target nonland permanent card in your graveyard. if you haven't cast a spell this turn, you may cast that card. if you do, you can't cast additional spells this turn. activate only as a sorcery": d => { (d.abilities ??= []).push({ label: 'Cast target nonland permanent card from your graveyard (if no spell cast this turn)', tap: true, sorcery: true, tslots: [{ who: 'card', zoneOwner: 'you', f: { notTypes: ['Land', 'Instant', 'Sorcery'] } }], effects: [D_scripts.S('conduit')] } as never); },
  },
  'Dragon Man, Reformed Robot': {
    "~'s power is equal to the greatest mana value among noncreature permanents you control and noncreature cards in your graveyard": d => { (d.statics ??= []).push({ k: 'pt', who: 'self', p: { mvMaxNC: true }, t: 0 }); },
    'you may cast ~ from your graveyard by discarding a card in addition to paying its other costs': d => { d.gyDiscard = true; },
  },
  'Power Pack': { 'whenever ~ deals combat damage to a player, exile target instant or sorcery card from your graveyard chosen at random. at the beginning of your next upkeep, you may cast that card without paying its mana cost. if that spell would be put into your graveyard, exile it instead': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('ppack')], { subj: 'self', label: 'exile a random instant or sorcery from your graveyard; cast it free next upkeep' })) },
  "Mind's Dilation": { "whenever an opponent casts their first spell each turn, that player exiles the top card of their library. if it's a nonland card, you may cast it without paying its mana cost": d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('dilation')], { pl: 'opp', nth: { k: 'n', n: 1 }, label: "that player exiles their top card; you may cast it free" })) },
  'Extract Power': { "look at the top card of each player's library, then exile those cards face down. you may play them without paying their mana costs for as long as they remain exiled": d => D_scripts.spell(d, [D_scripts.S('extract')]) },
  'Helmut Zemo, Mastermind': { "whenever ~ attacks, you may cast target instant or sorcery card with mana value less than or equal to ~'s power from your graveyard. if that spell would be put into your graveyard, exile it instead. if you cast a spell this way, put a +1/+1 counter on ~": d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('zemo')], { subj: 'self', label: 'you may cast an instant or sorcery (MV ≤ its power) from your graveyard', tslots: [{ who: 'card', zoneOwner: 'you', f: { anyType: ['Instant', 'Sorcery'], mvLEPow: true } as D_scripts.Filter }] })) },
  'Lady Loki, Agent of Chaos': { "whenever you cast your first instant, sorcery, or villain spell each turn, exile it, then exile cards from the top of your library until you exile a nonland card. ~ deals damage to each opponent equal to the difference between that spell's mana value and that nonland card's mana value. you may cast that card without paying its mana cost": d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('ladyLoki')], { pl: 'you', nth: { k: 'isv', n: 1 }, label: 'exile it; exile until a nonland card; damage = MV difference; cast it free' })) },
  "Progenitor's Icon": { '{t}: the next spell of the chosen type you cast this turn can be cast as though it had flash': d => { (d.abilities ??= []).push({ label: 'The next spell of the chosen type this turn has flash', tap: true, effects: [D_scripts.S('icon')] } as never); } },
  'Superior Foes of Spider-Man': { 'whenever you cast a spell with mana value 4 or greater, you may exile the top card of your library. if you do, you may play that card until you exile another card with ~': d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('sfoes')], { pl: 'you', f: { mvGE: 4 }, label: 'you may exile the top card of your library; you may play it' })) },
  'Dragonfire Blade': {
    'equipped creature gets +2/+2 and has hexproof from monocolored': d => { (d.statics ??= []).push({ k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['hexproof from monocolored'] }); },
    'equip {4}. this ability costs {1} less to activate for each color of the creature it targets': d => { d.equipColorLess = true; (d.abilities ??= []).push({ label: 'Equip {4}', mana: { generic: 4 }, sorcery: true, equip: true, tslots: [{ who: 'perm', f: D_scripts.YOUR_CREATURES }], effects: [{ op: 'attach', who: 'self', other: 't0' }] }); },
  },
  'Fire Nation Palace': { '{1}{r}, {t}: target creature you control gains firebending 4 until end of turn': d => { (d.abilities ??= []).push({ label: 'Target creature gains firebending 4', mana: { generic: 1, R: 1 }, tap: true, tslots: [{ who: 'perm', f: D_scripts.YOUR_CREATURES }], effects: [{ op: 'grant', who: 't0', kw: ['firebending 4'] }] }); } },
  'Mutavault': { "{1}: ~ becomes a 2/2 creature with all creature types until end of turn. it's still a land": d => { (d.abilities ??= []).push({ label: 'Become a 2/2 with all creature types', mana: { generic: 1 }, effects: [{ op: 'animate', n: 2, m: 2, kw: ['changeling'] }] }); } },
  'Opal Palace': { "{1}, {t}: add one mana of any color in your commander's color identity. if you spend this mana to cast your commander, it enters with a number of additional +1/+1 counters on it equal to the number of times it's been cast from the command zone this game": d => { (d.abilities ??= []).push({ label: "Add one mana in your commander's identity", mana: { generic: 1 }, tap: true, manaAb: true, effects: [{ op: 'addMana', mana: ['IDENTITY'], n: 1, kind: 'opal' }] }); } },
  'Redirect Lightning': {
    'as an additional cost to cast ~, pay 5 life or pay {2}': d => { d.costOrLife = { life: 5, pay: 2 }; },
    'change the target of target spell or ability with a single target': d => D_scripts.spell(d, [D_scripts.S('retarget')], [{ who: 'stack', single: true }]),
  },
  'Commandeer': {
    "you may exile two blue cards from your hand rather than pay ~'s mana cost": d => { d.exileAlt = { n: 2, color: 'U' }; },
    'gain control of target noncreature spell. you may choose new targets for it': d => D_scripts.spell(d, [D_scripts.S('commandeer')], [{ who: 'spell', f: { notTypes: ['Creature'] }, harm: true }]),
  },
  'Orysa, Tide Choreographer': { '~ costs {3} less to cast if creatures you control have total toughness 10 or greater': d => { d.costLessIf = { n: 3, cond: { k: 'toughSumGE', n: 10, f: { types: ['Creature'] } } }; } },
  'Thriving Bluff': {
    '~ enters tapped. as it enters, choose a color other than red': d => { d.etbTapped = true; d.asEnters = [D_scripts.S('thriving', { kind: 'R' })]; d.colorMana = 'R'; },
    '{t}: add {r} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Heath': {
    '~ enters tapped. as it enters, choose a color other than white': d => { d.etbTapped = true; d.asEnters = [D_scripts.S('thriving', { kind: 'W' })]; d.colorMana = 'W'; },
    '{t}: add {w} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Moor': {
    '~ enters tapped. as it enters, choose a color other than black': d => { d.etbTapped = true; d.asEnters = [D_scripts.S('thriving', { kind: 'B' })]; d.colorMana = 'B'; },
    '{t}: add {b} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Grove': {
    '~ enters tapped. as it enters, choose a color other than green': d => { d.etbTapped = true; d.asEnters = [D_scripts.S('thriving', { kind: 'G' })]; d.colorMana = 'G'; },
    '{t}: add {g} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  'Thriving Isle': {
    '~ enters tapped. as it enters, choose a color other than blue': d => { d.etbTapped = true; d.asEnters = [D_scripts.S('thriving', { kind: 'U' })]; d.colorMana = 'U'; },
    '{t}: add {u} or one mana of the chosen color': d => { /* mana is granted once the color is chosen */ },
  },
  "Vincent's Limit Break": {
    'tiered': d => { /* mode costs live on the spell built by the next line */ },
    'until end of turn, target creature you control gains "when ~ dies, return it to the battlefield tapped under its owner\'s control" and has the chosen base power and toughness.\n• galian beast — {0} — 3/2.\n• death gigas — {1} — 5/2.\n• hellmasker — {3} — 7/2': d => { const mode = (label: string, p: number, t: number) => ({ label, tslots: [{ who: 'perm' as const, f: D_scripts.YOUR_CREATURES }], effects: [{ op: 'becomes', who: 't0', until: 'eot' as const, n: p, m: t, ce: {} }, { op: 'watch', who: 't0', kind: 'dies', until: 'eot' as const, text: 'return it tapped', sub: [D_scripts.S('dieReturn')] }] }); d.tierCosts = [{ generic: 0 }, { generic: 1 }, { generic: 3 }]; d.spell = { effects: [], modes: { min: 1, max: 1, list: [mode('Galian Beast — 3/2', 3, 2), mode('Death Gigas — 5/2', 5, 2), mode('Hellmasker — 7/2', 7, 2)] } }; },
  },
  'Voice of Victory': { "your opponents can't cast spells during your turn": d => { (d.statics ??= []).push({ k: 'oppsCantCast', who: 'self' }); } },
  'White Lotus Tile': { '{t}: add x mana of any one color, where x is the greatest number of creatures you control that have a creature type in common': d => { (d.abilities ??= []).push({ label: 'Add X mana of any one color', tap: true, manaAb: true, effects: [D_scripts.S('lotus')] }); } },
  'Eirdu, Carrier of Dawn // Isilu, Carrier of Twilight': {
    'creature spells you cast have convoke': d => { (d.statics ??= []).push({ k: 'convokeSpells', who: 'self' }); },
    'at the beginning of your first main phase, you may pay {b}. if you do, transform ~': d => D_scripts.trig(d, D_scripts.T('firstMain', [{ op: 'may', text: 'pay {B}', ifPaid: { generic: 0, B: 1 }, sub: [{ op: 'transform', who: 'self' }] }], { pl: 'you', label: 'you may pay {B} to transform' })),
  },
  'The Ur-Sphinx': {
    'eminence — as long as ~ is in the command zone or on the battlefield, other sphinx spells you cast cost {1} less to cast': d => { d.eminence = { n: 1, f: { types: ['Sphinx'], other: true } }; },
    'whenever one or more sphinxes you control attack, each player mills that many cards. for each player, you may cast a card that player milled this way without paying its mana cost': d => D_scripts.trig(d, D_scripts.T('youAttack', [D_scripts.S('urAttack')], { pl: 'you', label: 'each player mills that many; you may cast one of those cards free' })),
  },
  'Shark Typhoon': {
    "whenever you cast a noncreature spell, create an x/x blue shark creature token with flying, where x is that spell's mana value": d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('shark', { text: 'cast' })], { pl: 'you', filter: 'noncreature', label: "create an X/X Shark, X = that spell's mana value" })),
    'when you cycle ~, create an x/x blue shark creature token with flying': d => D_scripts.trig(d, D_scripts.T('cycled', [D_scripts.S('shark', { text: 'cycle' })], { subj: 'self', label: 'create an X/X Shark, X = the cycling X' })),
  },
  'Grenzo, Havoc Raiser': { "whenever a creature you control deals combat damage to a player, choose one —\n• goad target creature that player controls.\n• exile the top card of that player's library. until end of turn, you may cast that card and you may spend mana as though it were mana of any color to cast that spell": d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('grenzo')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'goad or exile-cast' })) },
  'Etali, Primal Storm': { 'whenever ~ attacks, exile the top card of each player\'s library, then you may cast any number of spells from among those cards without paying their mana costs': d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('etali')], { subj: 'self', label: 'exile the top of each library and you may cast them' })) },
  };
  })(),
  // from trek-scripts (11 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  'Ambulatory Reactor': { 'artifact creatures you control have "{t}: add {c}. spend this mana only to cast an artifact spell or activate an ability of an artifact source."': d => D_trek_scripts.st(d, { k: 'grantMana', who: 'all', f: D_trek_scripts.ART_CREATURE, mana: [{ add: ['C'], tap: true, only: 'artifact' }] }) },
  'Cmdr. Troi, Outgoing Empath': { "{t}: target opponent whose turn it is may cast a spell from their hand without paying its mana cost. if they do, you copy that spell. you may choose new targets for the copy. if they don't, you draw a card": d => D_trek_scripts.abil(d, { label: 'Target opponent may cast a spell free; copy it or draw', tap: true, tslots: [{ who: 'opp', harm: false }], effects: [D_trek_scripts.S('troi')] }) },
  'Curzon Dax, Bound by Blood': { 'when ~ dies, you may put a creature card with mana value 3 or less from your hand onto the battlefield': d => D_trek_scripts.trig(d, D_trek_scripts.T('dies', [{ op: 'may', text: 'put a creature card with mana value 3 or less from your hand onto the battlefield', sub: [{ op: 'putLand', f: { types: ['Creature'], mvLE: 3 }, n: 1, text: 'a creature card with mana value 3 or less' }] }], { subj: 'self', label: 'Put a cheap creature from your hand onto the battlefield' })) },
  'Forsaken Monument': { 'whenever you tap a permanent for {c}, add an additional {c}': d => D_trek_scripts.trig(d, D_trek_scripts.T('tappedForMana', [D_trek_scripts.S('extraC')], { pl: 'you', label: 'Add {C}' })) },
  'Hugh, First of Many': { 'artifact spells you cast have replicate {2}{u}': d => { d.hughReplicate = true; } },
  'Lieutenant Nyota Uhura': { 'strange new worlds — {4}, {t}: target opponent exiles the top x cards of their library, where x is the number of differently named lands you control. you may cast an instant or sorcery spell from among them without paying its mana cost. then that player puts the rest on the bottom of their library in a random order': d => D_trek_scripts.abil(d, { label: 'Exile the top X of an opponent\'s library; maybe cast an instant or sorcery', mana: { generic: 4 }, tap: true, tslots: [{ who: 'opp', harm: true }], effects: [D_trek_scripts.S('uhura')] }) },
  'Mosswort Bridge': { '{g}, {t}: you may play the exiled card without paying its mana cost if creatures you control have total power 10 or greater': d => D_trek_scripts.abil(d, { label: 'Play the exiled card for free if total power 10+', mana: { generic: 0, G: 1 }, tap: true, effects: [D_trek_scripts.S('mosswort')] }) },
  "Qo'noS Quartermaster": { "whenever ~ attacks, add one mana of any color. until end of turn, you don't lose this mana as steps and phases end": d => D_trek_scripts.trig(d, D_trek_scripts.T('attacks', [D_trek_scripts.S('qonosMana')], { subj: 'self', label: 'Add mana that lasts the turn' })) },
  "Queen's Diamond": { '{t}: choose a color. add one mana of that color for each charge counter on ~. spend this mana only to cast your commander': d => D_trek_scripts.abil(d, { label: 'Add charge-counter mana of a color (commander only)', tap: true, manaAb: true, effects: [D_trek_scripts.S('queenDiamond')] }) },
  'Return to Dust': { 'exile target artifact or enchantment. if you cast ~ during your main phase, you may exile up to one other target artifact or enchantment': d => D_trek_scripts.spell(d, [{ op: 'exile', who: 't0' }, { op: 'if', cond: { k: 'yourMain' }, sub: [{ op: 'may', text: 'exile the other target artifact or enchantment', sub: [{ op: 'exile', who: 't1' }] }] }], [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true }, { who: 'perm', f: { anyType: ['Artifact', 'Enchantment'] }, harm: true, opt: true, distinct: true }]) },
  'Võx, Child of the Collective': { 'when võx enters and at the beginning of your first main phase, the next artifact creature spell and the next spacecraft spell you cast this turn have undaunted': d => { const fx = [D_trek_scripts.S('voxUndaunted')]; D_trek_scripts.trig(d, D_trek_scripts.T('etb', fx, { subj: 'self', label: 'Undaunted' }), D_trek_scripts.T('firstMain', fx, { pl: 'you', label: 'Undaunted' })); } },
  };
  })(),
  // from soc-scripts (2 cards)
  ...(() => {
  const { S, T, trig, YOUR_CREATURES, classN, CONTRACT, SOC_SCRIPTS } = D_soc_scripts;
  return {
  'Channel': {
    'until end of turn, any time you could activate a mana ability, you may pay 1 life. if you do, add {c}': d => { d.spell = { effects: [{ op: 'script', kind: 'channel' }] }; },
  },
  'Rootha, Mastering the Moment': {
    "at the beginning of combat on your turn, if you've cast an instant or sorcery spell this turn, create an x/x blue and red elemental creature token with flying and haste, where x is the greatest mana value among instant and sorcery spells you've cast this turn": d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('beginCombat', [D_soc_scripts.S('roothaElem')], { pl: 'you', label: 'create Elemental' })),
  },
  };
  })(),
  // from soc-leftovers (32 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Herald of Amity': {
    "when ~ enters, exile the top eight cards of your library. you may cast an aura spell from among them without paying its mana cost. then put the rest on the bottom of your library in a random order": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('heraldAmity')], { subj: 'self', label: 'exile 8, maybe cast an Aura' })),
  },
  'Pearl-Ear, Imperial Advisor': {
    'whenever you cast an aura spell that targets a modified permanent you control, draw a card': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('pearlEar')], { pl: 'you', f: { anyType: ['Aura'] }, label: 'draw a card' })),
  },
  'Sram, Senior Edificer': {
    'whenever you cast an aura, equipment, or vehicle spell, draw a card': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [{ op: 'draw', n: 1, pl: 'you' }], { pl: 'you', f: { anyType: ['Aura', 'Equipment', 'Vehicle'] }, label: 'draw a card' })),
  },
  "Raffine's Guidance": {
    'you may cast ~ from your graveyard by paying {2}{w} rather than paying its mana cost': d => { d.flashback = { generic: 2, W: 1 }; },
  },
  'Killian, Ink Duelist': {
    'spells you cast that target a creature cost {2} less to cast': d => D_soc_leftovers.st(d, { k: 'costLess', who: 'all', n: 2, tgtCreature: true }),
  },
  'Arcane Lighthouse': {
    "{1}, {t}: until end of turn, creatures your opponents control lose hexproof and shroud and can't have hexproof or shroud": d =>
      D_soc_leftovers.abil(d, { label: 'Opponents\' creatures lose hexproof and shroud', mana: { generic: 1 }, tap: true, effects: [D_soc_leftovers.S('arcaneLighthouse')] }),
  },
  'Study Hall': {
    "{1}, {t}: add one mana of any color. when you spend this mana to cast your commander, scry x, where x is the number of times it's been cast from the command zone this game": d => {
      (d.mana ??= []).push({ add: ['ANY'], tap: true, cost: { generic: 1 }, only: 'commander' });
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('studyHall')], { pl: 'you', f: { cmdr: 'own' }, label: 'scry X' }));
    },
  },
  'Abstract Performance': {
    'exile the top four cards of your library in a face-down pile, then exile the top four cards of your library in a face-up pile. an opponent chooses one of those piles. put that pile into your graveyard. look at the cards in the other pile. you may cast a spell from among them without paying its mana cost. put the rest into your hand': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('abstractPerf')]),
  },
  'Renegade Bull': {
    'whenever ~ attacks, exile up to one target instant or sorcery card from your graveyard and copy it. you may cast the copy without paying its mana cost': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('renegadeBull')], { subj: 'self', label: 'exile and copy', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { types: ['Instant', 'Sorcery'] } }] })),
  },
  'Thunderclap Drake': {
    '{2}{u}, sacrifice ~: when you next cast an instant or sorcery spell this turn, copy it for each time you\'ve cast your commander from the command zone this game. you may choose new targets for the copies': d =>
      D_soc_leftovers.abil(d, { label: 'Next I/S is copied per commander casts', mana: { generic: 2, U: 1 }, sac: true, effects: [D_soc_leftovers.S('thunderclap')] }),
  },
  'Manaform Hellkite': {
    'whenever you cast a noncreature spell, create an x/x red dragon illusion creature token with flying and haste, where x is the amount of mana spent to cast that spell. exile that token at the beginning of the next end step': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('manaform')], { pl: 'you', f: { notTypes: ['Creature'] }, label: 'create a Dragon Illusion' })),
  },
  'Plargg and Nassari': {
    'at the beginning of your upkeep, each player exiles cards from the top of their library until they exile a nonland card. an opponent chooses a nonland card exiled this way. you may cast up to two spells from among the other cards exiled this way without paying their mana costs': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [D_soc_leftovers.S('plargg')], { pl: 'you', label: 'exile until nonland' })),
  },
  'Rousing Refrain': {
    "add {r} for each card in target opponent's hand. until end of turn, you don't lose this mana as steps and phases end. exile ~ with three time counters on it": d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('rousingRefrain')], [{ who: 'opp' }]),
  },
  'Surge to Victory': {
    "exile target instant or sorcery card from your graveyard. creatures you control get +x/+0 until end of turn, where x is that card's mana value. whenever a creature you control deals combat damage to a player this turn, copy the exiled card. you may cast the copy without paying its mana cost": d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('surgeVictory')], [{ who: 'card', zoneOwner: 'you', f: { types: ['Instant', 'Sorcery'] } }]),
  },
  'Galazeth Prismari': {
    'artifacts you control have "{t}: add one mana of any color. spend this mana only to cast an instant or sorcery spell."': d =>
      D_soc_leftovers.st(d, { k: 'grantMana', who: 'all', f: { types: ['Artifact'], ctrl: 'you' }, mana: [{ add: ['ANY'], tap: true, only: 'is' }] }),
  },
  'Veyran, Voice of Duality': {
    'if you casting or copying an instant or sorcery spell causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.trigTwice = 'veyran'; },
  },
  'Volcanic Torrent': {
    "~ deals x damage to each creature and planeswalker your opponents control, where x is the number of spells you've cast this turn": d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('volcTorrent')]),
  },
  'Immoral Bargain': {
    'as an additional cost to cast ~, sacrifice x creatures': d => { d.extraCost = { sacX: true }; },
  },
  'Culling Ritual': {
    'destroy each nonland permanent with mana value 2 or less. add {b} or {g} for each permanent destroyed this way': d =>
      D_soc_leftovers.spell(d, [D_soc_leftovers.S('cullingRitual')]),
  },
  'Plumb the Forbidden': {
    'as an additional cost to cast ~, you may sacrifice one or more creatures. when you do, copy ~ for each creature sacrificed this way': d => { d.extraCost = { sacX: true }; D_soc_leftovers.spell(d, [D_soc_leftovers.S('plumbForbidden')]); },
  },
  'Haywire Mite': {
    '{g}, sacrifice ~: exile target noncreature artifact or noncreature enchantment': d =>
      D_soc_leftovers.abil(d, { label: 'Exile a noncreature artifact or enchantment', mana: { G: 1, generic: 0 }, sac: true, tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Enchantment'], notTypes: ['Creature'] }, harm: true }], effects: [{ op: 'exile', who: 't0' }] }),
  },
  'Vanguard of the Restless': {
    "spirits you control get +1/+1 for each time you've cast your commander from the command zone this game": d =>
      D_soc_leftovers.st(d, { k: 'pt', who: 'all', f: { anyType: ['Spirit'], ctrl: 'you' }, p: { cmdCasts: true }, t: { cmdCasts: true } }),
  },
  'Quintorius, Loremaster': {
    '{1}{r}{w}, {t}, sacrifice a spirit: choose target card exiled with ~. you may cast that card this turn without paying its mana cost. if that spell would be put into a graveyard, put it on the bottom of its owner\'s library instead': d =>
      D_soc_leftovers.abil(d, { label: 'Cast a card exiled with Quintorius', mana: { generic: 1, R: 1, W: 1 }, tap: true, sacF: { f: { anyType: ['Spirit'] }, n: 1 }, effects: [D_soc_leftovers.S('quintoCast')] }),
  },
  'Lattice Library': {
    'when ~ enters and whenever you cast your first spell with {x} in its mana cost each turn, create a 0/0 green and blue fractal creature token. put a number of +1/+1 counters on it equal to the number of study counters on ~': d => {
      const fx: D_soc_leftovers.Effect[] = [D_soc_leftovers.S('latticeFrac')];
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', fx, { subj: 'self', label: 'create a Fractal' }), D_soc_leftovers.T('cast', fx, { pl: 'you', f: { hasX: true }, nth: { k: 'x', n: 1 }, label: 'create a Fractal' }));
    },
  },
  'Nev, the Practical Dean': {
    'whenever you cast your first spell with {x} in its mana cost each turn, put x +1/+1 counters on nev': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('nevX')], { pl: 'you', f: { hasX: true }, nth: { k: 'x', n: 1 }, label: 'put X +1/+1 counters' })),
  },
  'Brass Infiniscope': {
    '{t}: add {c}{c}. when you next cast a spell with {x} in its mana cost this turn, you draw a card and gain half x life, rounded down': d =>
      D_soc_leftovers.abil(d, { label: 'Add {C}{C}, then next {X} spell', tap: true, manaAb: true, effects: [{ op: 'addMana', mana: ['C', 'C'] }, D_soc_leftovers.S('brassNext')] }),
  },
  'Unbound Flourishing': {
    'whenever you cast a permanent spell with a mana cost that contains {x}, double the value of x': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('unboundDbl')], { pl: 'you', f: { hasX: true }, label: 'double X' })),
    "whenever you cast an instant or sorcery spell or activate an ability, if that spell's mana cost or that ability's activation cost contains {x}, copy that spell or ability. you may choose new targets for the copy": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('unboundCopy')], { pl: 'you', f: { types: ['Instant', 'Sorcery'], hasX: true }, label: 'copy' })),
  },
  'Mana Bloom': {
    "at the beginning of your upkeep, if ~ has no charge counters on it, return it to its owner's hand": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('upkeep', [{ op: 'bounce', who: 'self' }], { pl: 'you', ifc: { k: 'ctrEq', kind: 'charge', n: 0 }, label: 'return to hand' })),
  },
  'Hydroid Krasis': {
    'when you cast ~, you gain half x life and draw half x cards. round down each time': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('castSelf', [D_soc_leftovers.S('hydroid')], { label: 'gain life and draw' })),
  },
  "Elementalist's Palette": {
    'whenever you cast a spell with {x} in its mana cost, put two charge counters on ~': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [{ op: 'addC', who: 'self', kind: 'charge', n: 2 }], { pl: 'you', f: { hasX: true }, label: 'two charge counters' })),
    '{t}: add {c} for each charge counter on ~. spend this mana only on costs that contain {x}': d => { (d.mana ??= []).push({ add: ['C'], n: { ctr: 'charge', who: 'self' }, tap: true, only: 'xCost' }); },
  },
  "Alchemist's Refuge": {
    '{g}{u}, {t}: you may cast spells this turn as though they had flash': d =>
      D_soc_leftovers.abil(d, { label: 'Spells you cast this turn have flash', mana: { G: 1, U: 1, generic: 0 }, tap: true, effects: [D_soc_leftovers.S('alchemistFlash')] }),
  },
  'Troyan, Gutsy Explorer': {
    '{t}: add {g}{u}. spend this mana only to cast spells with mana value 5 or greater or spells with {x} in their mana costs': d => { (d.mana ??= []).push({ add: ['G', 'U'], tap: true, only: 'mv5orX' }); },
  },
  };
  })(),
  // from fic-scripts (1 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, C, HERO, MOOGLE, REBEL, SOLDIER, TREASURE, ZOMBIE, EQ, parseModes, FIC_SCRIPTS } = D_fic_scripts;
  return {
  "Blue Mage's Cane": {
    'equipped creature gets +0/+2, is a wizard in addition to its other types, and has "whenever ~ attacks, exile up to one target instant or sorcery card from defending player\'s graveyard. if you do, copy it. you may cast the copy by paying {3} rather than paying its mana cost."': d => D_fic_scripts.st(d,
      { k: 'pt', who: 'attached', p: 0, t: 2 },
      { k: 'addSub', who: 'attached', kws: ['Wizard'] },
      { k: 'grantAbil', who: 'attached', grant: { triggers: [D_fic_scripts.T('attacks', [D_fic_scripts.S('blueMageCast')], { subj: 'self', label: 'exile and maybe cast a copy', tslots: [{ who: 'card', zoneOwner: 'opp', opt: true, f: { anyType: ['Instant', 'Sorcery'] } }] })] } },
    ),
  },
  };
  })(),
  // from fic-leftovers (23 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Conqueror's Flail": {
    "equipped creature gets +1/+1 for each color among permanents you control": d => D_fic_leftovers.st(d, { k: 'pt', who: 'attached', p: { ffColors: true }, t: { ffColors: true } }),
    "as long as ~ is attached to a creature, your opponents can't cast spells during your turn": d => D_fic_leftovers.st(d, { k: 'oppsCantCast', who: 'self', cond: { k: 'yourTurn' } }),
  },
  "Edgar, Master Machinist": {
    "once during each of your turns, you may cast an artifact spell from your graveyard. if you cast a spell this way, that artifact enters tapped": d => { (d as any).ficEdgar = true; },
    "tools — whenever ~ attacks, it gets +x/+0 until end of turn, where x is the greatest mana value among artifacts you control": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attacks', [D_fic_leftovers.S('edgarTools')], { subj: 'self', label: 'Tools' })),
  },
  "Emet-Selch of the Third Seat": {
    "spells you cast from your graveyard cost {2} less to cast": d => D_fic_leftovers.st(d, { k: 'costLess', who: 'all', n: 2, fromNotHand: true }),
    "whenever one or more opponents lose life, you may cast target instant or sorcery card from your graveyard. if that spell would be put into your graveyard, exile it instead. do this only once each turn": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('loseLife', [D_fic_leftovers.S('emetCast')], { pl: 'opp', batch: true, once: true, label: 'cast an instant or sorcery from your graveyard', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { anyType: ['Instant', 'Sorcery'] } }] })),
  },
  "Fight Rigging": {
    "at the beginning of combat on your turn, put a +1/+1 counter on target creature you control. then if you control a creature with power 7 or greater, you may play the exiled card without paying its mana cost": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('beginCombat', [{ op: 'addC', kind: '+1/+1', n: 1, who: 't0' }, D_fic_leftovers.S('fightRigging')], { pl: 'you', label: 'put a +1/+1 counter, maybe play the exiled card', tslots: [{ who: 'perm', f: D_fic_leftovers.C }] })),
  },
  "Helitrooper": {
    "equip abilities you activate that target ~ cost {2} less to activate": d => D_fic_leftovers.st(d, { k: 'taxAct', who: 'self', n: -2 }),
  },
  "Hildibrand Manderville // Gentleman's Rise": {
    "when ~ dies, you may cast it from your graveyard as an adventure until the end of your next turn": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('dies', [D_fic_leftovers.S('hildiAdventure')], { subj: 'self', label: 'you may cast it as an Adventure' })),
  },
  "Into the Story": {
    "~ costs {3} less to cast if an opponent has seven or more cards in their graveyard": d => D_fic_leftovers.st(d, { k: 'costLess', who: 'self', n: 3, cond: { k: 'oppGyGE', n: 7 } }),
  },
  "Kefka, Dancing Mad": {
    "at the beginning of your end step, exile a card at random from each opponent's graveyard. you may cast any number of spells from among cards exiled this way without paying their mana costs. then each player who owns a spell you cast this way loses life equal to its mana value": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('kefkaCast')], { pl: 'you', label: 'exile and maybe cast' })),
  },
  "Krile Baldesion": {
    "trace aether — whenever you cast a noncreature spell, you may return target creature card with mana value equal to that spell's mana value from your graveyard to your hand. do this only once each turn": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('cast', [D_fic_leftovers.S('krileTrace')], { pl: 'you', filter: 'noncreature', once: true, label: 'Trace Aether', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { types: ['Creature'] } }] })),
  },
  "Lifestream's Blessing": {
    "draw x cards, where x is the greatest power among creatures you controlled as you cast ~. if ~ was cast from exile, you gain twice x life": d => D_fic_leftovers.spell(d, [D_fic_leftovers.S('lifestream')]),
  },
  "Lyse Hext": {
    "as long as you've cast two or more noncreature spells this turn, ~ has double strike": d => D_fic_leftovers.st(d, { k: 'kw', who: 'self', kws: ['double strike'], cond: { k: 'castNoncThisTurn', n: 2 } }),
  },
  "Papalymo Totolymo": {
    "{4}, {t}, sacrifice ~: each opponent who lost life this turn sacrifices a creature with the greatest power among creatures they control": d => D_fic_leftovers.abil(d, { label: 'Papalymo', mana: { generic: 4 }, tap: true, sac: true, effects: [D_fic_leftovers.S('papalymo')] }),
  },
  "Incubation Druid": {
    "{t}: add one mana of any type that a land you control could produce. if ~ has a +1/+1 counter on it, add three mana of that type instead": d => { (d.mana ??= []).push({ add: ['ANY'], tap: true }); (d as any).ficIncubate = true; },
    "{3}{g}{g}: adapt 3": d => D_fic_leftovers.abil(d, { label: 'Adapt 3', mana: { generic: 3, G: 2 }, effects: [D_fic_leftovers.S('adaptN', { n: 3 })] }),
  },
  "Snuff Out": {
    "if you control a swamp, you may pay 4 life rather than pay ~'s mana cost": d => { d.costOrLife = { life: 4, pay: 0 }; (d as any).ficSwampLife = true; },
  },
  "Strago and Relm": {
    "sketch and lore — {2}{r}, {t}: target opponent exiles cards from the top of their library until they exile an instant, sorcery, or creature card. you may cast that card without paying its mana cost. if you cast a creature spell this way, it gains haste and \"at the beginning of the end step, sacrifice ~.\" activate only as a sorcery": d => D_fic_leftovers.abil(d, { label: 'Sketch and Lore', mana: { generic: 2, R: 1 }, tap: true, sorcery: true, tslots: [{ who: 'opp' }], effects: [D_fic_leftovers.S('stragoLore')] }),
  },
  "Summon: Esper Valigarmanda": {
    "i — exile an instant or sorcery card from each graveyard": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('valiExile')], { subj: 'self', ifc: { k: 'evAmt', n: 1 }, label: 'chapter I' })),
    "ii, iii, iv — add {r} for each lore counter on ~. you may cast an instant or sorcery card exiled with ~, and mana of any type can be spent to cast that spell": d => { for (const n of [2, 3, 4]) D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('valiCast')], { subj: 'self', ifc: { k: 'evAmt', n }, label: `chapter ${n}` })); },
  },
  "Summon: Valefor": {
    "i — sonic wings — each opponent chooses a creature with the greatest mana value among creatures they control. return those creatures to their owners' hands": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('chapter', [D_fic_leftovers.S('valeforWings')], { subj: 'self', ifc: { k: 'evAmt', n: 1 }, label: 'I — Sonic Wings' })),
  },
  "The Warring Triad": {
    "as long as there are fewer than eight cards in your graveyard, ~ isn't a creature": d => D_fic_leftovers.st(d, { k: 'devotionNotCreature', who: 'self', cond: { k: 'not', c: { k: 'gyGE', n: 8 } } }),
    "{t}, mill a card: target player adds one mana of any color": d => D_fic_leftovers.abil(d, { label: 'Mill for mana', tap: true, effects: [{ op: 'mill', n: 1, pl: 'you' }, D_fic_leftovers.S('triadMana')], tslots: [{ who: 'player' }] }),
  },
  "Torrential Gearhulk": {
    "when ~ enters, you may cast target instant card from your graveyard without paying its mana cost. if that spell would be put into your graveyard, exile it instead": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('torrential')], { subj: 'self', label: 'cast an instant from your graveyard', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { types: ['Instant'] } }] })),
  },
  "Transpose": {
    "draw a card, then discard a card. you lose 1 life. if ~ was cast from your hand, create a 0/1 black wizard creature token with \"whenever you cast a noncreature spell, ~ deals 1 damage to each opponent.\"": d => D_fic_leftovers.spell(d, [{ op: 'draw', n: 1, pl: 'you' }, { op: 'discard', n: 1, pl: 'you' }, { op: 'lose', n: 1, pl: 'you' }, D_fic_leftovers.S('transposeTok')]),
  },
  "Ultimate Magic: Holy": {
    "permanents you control gain indestructible until end of turn. if ~ was cast from exile, prevent all damage that would be dealt to you this turn": d => D_fic_leftovers.spell(d, [{ op: 'grant', who: { all: { ctrl: 'you' } }, kw: ['indestructible'] }, D_fic_leftovers.S('holyPrevent')]),
  },
  "Urianger Augurelt": {
    "whenever you play a land from exile or cast a spell from exile, you gain 2 life": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('cast', [{ op: 'gain', n: 2, pl: 'you' }], { pl: 'you', label: 'gain 2 life' })),
    "draw arcanum — {t}: look at the top card of your library. you may exile it face down": d => D_fic_leftovers.abil(d, { label: 'Draw Arcanum', tap: true, effects: [D_fic_leftovers.S('uriLook')] }),
    "play arcanum — {t}: until end of turn, you may play cards exiled with ~. spells you cast this way cost {2} less to cast": d => D_fic_leftovers.abil(d, { label: 'Play Arcanum', tap: true, effects: [D_fic_leftovers.S('uriPlay')] }),
  },
  "Summoning Materia": {
    "as long as ~ is attached to a creature, you may cast creature spells from the top of your library": d => D_fic_leftovers.st(d, { k: 'topCast', who: 'self', spellF: { types: ['Creature'] } }),
    "equipped creature gets +2/+2 and has vigilance and \"{t}: add {g}.\"": d => D_fic_leftovers.st(d, { k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['vigilance'] }, { k: 'grantMana', who: 'attached', mana: [{ add: ['G'], tap: true }] }),
  },
  };
  })(),
  // from ecc-scripts (6 cards)
  ...(() => {
  const { S, T, trig, spell, abil, ELF, SNAKE, ELEMENTAL_RG, ELEMENTAL_W, SAPROLING, RHINO, TREASURE, GY_CREATURE, GY_CREATURE_ANY, GY_CREATURE_OPP, CREATURE, ECC_SCRIPTS } = D_ecc_scripts;
  return {
  'Impulsivity': {
    'when ~ enters, you may cast target instant or sorcery card from a graveyard without paying its mana cost. if that spell would be put into a graveyard, exile it instead': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [D_ecc_scripts.S('impulsivity')], { subj: 'self', label: 'you may cast an instant or sorcery from a graveyard', tslots: [{ who: 'card', f: { anyType: ['Instant', 'Sorcery'] }, zoneOwner: 'any', opt: true }] })),
  },
  'Faeburrow Elder': {
    '{t}: for each color among permanents you control, add one mana of that color': d =>
      D_ecc_scripts.abil(d, { label: 'Add mana of each color among permanents you control', tap: true, manaAb: true, effects: [D_ecc_scripts.S('faeburrowMana')] }),
  },
  'Horde of Notions': {
    '{w}{u}{b}{r}{g}: you may play target elemental card from your graveyard without paying its mana cost': d =>
      D_ecc_scripts.abil(d, { label: 'Play an Elemental from your graveyard', mana: { generic: 0, W: 1, U: 1, B: 1, R: 1, G: 1 }, tslots: [{ who: 'card', f: { types: ['Elemental'] }, zoneOwner: 'you' }], effects: [D_ecc_scripts.S('hordePlay')] }),
  },
  'Jegantha, the Wellspring': {
    "companion — no card in your starting deck has more than one of the same mana symbol in its mana cost": d => { /* deckbuilding restriction; companion is not a face commander in this precon */ },
  },
  'Incandescent Soulstoke': {
    '{1}{r}, {t}: you may put an elemental creature card from your hand onto the battlefield. that creature gains haste until end of turn. sacrifice it at the beginning of the next end step': d =>
      D_ecc_scripts.abil(d, { label: 'Put an Elemental from your hand onto the battlefield', mana: { generic: 1, R: 1 }, tap: true, effects: [D_ecc_scripts.S('soulstoke')] }),
  },
  'Fertile Ground': {
    'whenever enchanted land is tapped for mana, its controller adds an additional one mana of any color': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('tappedForMana', [D_ecc_scripts.S('fertileGround')], { label: 'add one mana of any color' })),
  },
  };
  })(),
  // from eoc-scripts (4 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Exploration Broodship': {
    'once during each of your turns, you may cast a permanent spell from your graveyard by sacrificing a land in addition to paying its other costs': d => { d.broodship = true; },
  },
  'Solar Array': {
    '{t}: add one mana of any color. when you next cast an artifact spell this turn, that spell gains sunburst': d =>
      D_eoc_scripts.abil(d, { label: 'Add one mana of any color; next artifact spell gains sunburst', manaAb: true, tap: true, effects: [{ op: 'addMana', mana: ['ANY'], n: 1 }, D_eoc_scripts.S('solarGrant')] }),
  },
  'Crystalline Crawler': {
    'converge — ~ enters with a +1/+1 counter on it for each color of mana spent to cast it': d => { d.sunburst = true; },
  },
  'Lux Artillery': {
    'whenever you cast an artifact creature spell, it gains sunburst': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('cast', [D_eoc_scripts.S('grantSunburst')], { pl: 'you', f: { types: ['Artifact', 'Creature'] }, label: 'that spell gains sunburst' })),
    'at the beginning of your end step, if there are thirty or more counters among artifacts and creatures you control, ~ deals 10 damage to each opponent': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('endStep', [D_eoc_scripts.S('luxBoom')], { pl: 'you', label: 'deal 10 to each opponent' })),
  },
  };
  })(),
  // from fdc-scripts (24 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, ZOMBIE, ANGEL, SPIDER, BEAST, DRAGON, TREASURE, ANY, CREATURE, YOUR_CREATURE, OPP_CREATURE, NONLAND, ATTACKER, GY_CREATURE, YOUR_ART, eachOpp, FDC_SCRIPTS } = D_fdc_scripts;
  return {
  'Breaching Dragonstorm': {
    "when ~ enters, exile cards from the top of your library until you exile a nonland card. you may cast it without paying its mana cost if that spell's mana value is 8 or less. if you don't, put that card into your hand": d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('breachStorm')], { subj: 'self', label: 'impulse a nonland (MV 8 or less, free)' })),
  },
  'Carnelian Orb of Dragonkind': {
    '{t}: add {r}. if that mana is spent on a dragon creature spell, it gains haste until end of turn': d =>
      D_fdc_scripts.mana(d, { add: ['R'], only: 'dragonHaste' }),
  },
  'Firespitter Whelp': {
    'whenever you cast a noncreature or dragon spell, ~ deals 1 damage to each opponent': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('cast', [D_fdc_scripts.S('firespitter')], { pl: 'you', label: '1 damage to each opponent' })),
  },
  'Giada, Font of Hope': {
    'each other angel you control enters with an additional +1/+1 counter on it for each angel you already control': d =>
      D_fdc_scripts.st(d, { k: 'etbTypalCtr', who: 'self', f: { types: ['Angel'] }, kws: ['Angel'] }),
    '{t}: add {w}. spend this mana only to cast an angel spell': d => D_fdc_scripts.mana(d, { add: ['W'], only: 'angel' }),
  },
  'Goddric, Cloaked Reveler': {
    'celebration — as long as two or more nonland permanents entered the battlefield under your control this turn, ~ is a dragon with base power and toughness 4/4, flying, and "{r}: dragons you control get +1/+0 until end of turn."': d => {
      D_fdc_scripts.st(d, { k: 'basePT', who: 'self', p: 4, t: 4, cond: { k: 'celebration' } });
      D_fdc_scripts.st(d, { k: 'kw', who: 'self', kws: ['flying'], cond: { k: 'celebration' } });
      D_fdc_scripts.st(d, { k: 'addSub', who: 'self', kws: ['Dragon'], cond: { k: 'celebration' } });
      D_fdc_scripts.st(d, { k: 'grantAbil', who: 'self', cond: { k: 'celebration' }, grant: { abilities: [{ label: 'Dragons get +1/+0', mana: { generic: 0, R: 1 }, effects: [{ op: 'pump', who: { all: { types: ['Dragon'], ctrl: 'you' } }, n: 1, m: 0, until: 'eot' }] }] } });
    },
  },
  'Goreclaw, Terror of Qal Sisma': {
    'creature spells you cast with power 4 or greater cost {2} less to cast': d =>
      D_fdc_scripts.st(d, { k: 'costLess', who: 'self', n: 2, spellF: { types: ['Creature'], powGE: 4 } }),
  },
  'Haven of the Spirit Dragon': {
    '{t}: add one mana of any color. spend this mana only to cast a dragon creature spell': d =>
      D_fdc_scripts.mana(d, { add: ['ANY'], only: 'dragonCreature' }),
    '{2}, {t}, sacrifice ~: return target dragon creature card or ugin planeswalker card from your graveyard to your hand': d =>
      D_fdc_scripts.abil(d, { label: 'Return a Dragon or Ugin', mana: { generic: 2 }, tap: true, sac: true, tslots: [{ who: 'card', zoneOwner: 'you' }], effects: [D_fdc_scripts.S('havenRet')] }),
  },
  'Herald of War': {
    'angel spells and human spells you cast cost {1} less to cast for each +1/+1 counter on ~': d => {
      D_fdc_scripts.st(d, { k: 'costLess', who: 'self', p: { ctr: '+1/+1', who: 'self' }, spellF: { types: ['Angel'] } });
      D_fdc_scripts.st(d, { k: 'costLess', who: 'self', p: { ctr: '+1/+1', who: 'self' }, spellF: { types: ['Human'] } });
    },
  },
  'Leyline Tyrant': {
    "you don't lose unspent red mana as steps and phases end": d => D_fdc_scripts.st(d, { k: 'manaPersistColor', who: 'self', color: 'R' }),
    'when ~ dies, you may pay any amount of {r}. when you do, it deals that much damage to any target': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('dies', [D_fdc_scripts.S('leylineDie')], { subj: 'self', label: 'pay any amount of {R} for damage', tslots: [D_fdc_scripts.ANY] })),
  },
  'Master Transmuter': {
    "{u}, {t}, return an artifact you control to its owner's hand: you may put an artifact card from your hand onto the battlefield": d =>
      D_fdc_scripts.abil(d, { label: 'Transmute', mana: { generic: 0, U: 1 }, tap: true, tslots: [{ who: 'perm', f: D_fdc_scripts.YOUR_ART }], effects: [D_fdc_scripts.S('transmuter')] }),
  },
  'Monstrous Onslaught': {
    "~ deals x damage divided as you choose among any number of target creatures, where x is the greatest power among creatures you control as you cast ~": d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('monstrousOnslaught')]),
  },
  'Orb of Dragonkind': {
    '{1}, {t}: add two mana in any combination of colors. spend this mana only to cast dragon spells or activate abilities of dragons': d =>
      D_fdc_scripts.abil(d, { label: 'Dragon mana', mana: { generic: 1 }, tap: true, manaAb: true, effects: [D_fdc_scripts.S('orbDragonMana')] }),
  },
  'Padeem, Consul of Innovation': {
    'at the beginning of your upkeep, if you control the artifact with the greatest mana value or tied for the greatest mana value, draw a card': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('upkeep', [D_fdc_scripts.S('padeemDraw')], { pl: 'you', label: 'draw a card' })),
  },
  "Rishkar's Expertise": {
    'you may cast a spell with mana value 5 or less from your hand without paying its mana cost': d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('rishkarExp')]),
  },
  'Rishkar, Peema Renegade': {
    'each creature you control with a counter on it has "{t}: add {g}."': d =>
      D_fdc_scripts.st(d, { k: 'grantMana', who: 'all', f: { types: ['Creature'], ctrl: 'you', anyCtr: true }, mana: [{ add: ['G'] }] }),
  },
  "Sephara, Sky's Blade": {
    "you may pay {w} and tap four untapped creatures you control with flying rather than pay ~'s mana cost": d => { d.sepharaAlt = true; },
  },
  'Serra Avenger': {
    "you can't cast ~ during your first, second, or third turns of the game": d => { d.noCastTurns = 3; },
  },
  'Shimmer Myr': {
    'you may cast artifact spells as though they had flash': d => D_fdc_scripts.st(d, { k: 'flashSpell', who: 'self', spellF: { types: ['Artifact'] } }),
  },
  'Spinerock Knoll': {
    '{r}, {t}: you may play the exiled card without paying its mana cost if an opponent was dealt 7 or more damage this turn': d =>
      D_fdc_scripts.abil(d, { label: 'Play the exiled card', mana: { generic: 0, R: 1 }, tap: true, effects: [D_fdc_scripts.S('spinerock')] }),
  },
  "Tamiyo's Logbook": {
    '{5}{u}, {t}: draw a card. this ability costs {1} less to activate for each other artifact you control': d =>
      D_fdc_scripts.abil(d, { label: 'Draw a card', mana: { generic: 5, U: 1 }, tap: true, effects: [{ op: 'draw', n: 1, pl: 'you' }] }),
  },
  'Tangleweave Armor': {
    'equipped creature gets +x/+x, where x is the greatest mana value among your commanders': d =>
      D_fdc_scripts.st(d, { k: 'pt', who: 'attached', p: { mvMaxCmd: true }, t: { mvMaxCmd: true } }),
  },
  'Thundermane Dragon': {
    'you may cast creature spells with power 4 or greater from the top of your library. if you cast a creature spell this way, it gains haste until end of turn': d =>
      D_fdc_scripts.st(d, { k: 'topCast', who: 'self', spellF: { types: ['Creature'], powGE: 4 } }),
  },
  "Witch's Clinic": {
    '{2}, {t}: target commander gains lifelink until end of turn': d =>
      D_fdc_scripts.abil(d, { label: 'Commander lifelink', mana: { generic: 2 }, tap: true, tslots: [{ who: 'perm', f: { cmdr: 'any' } }], effects: [{ op: 'grant', who: 't0', kw: ['lifelink'], until: 'eot' }] }),
  },
  "Yeva, Nature's Herald": {
    'you may cast green creature spells as though they had flash': d =>
      D_fdc_scripts.st(d, { k: 'flashSpell', who: 'self', spellF: { types: ['Creature'], colors: ['G'] } }),
  },
  };
  })(),
  // from b3-scripts (30 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'Terror of the Peaks': {
    'spells your opponents cast that target ~ cost an additional 3 life to cast': d => D_b3_scripts.st(d, { k: 'terrorTax', who: 'self' }),
  },
  'Emergence Zone': {
    '{1}, {t}, sacrifice ~: you may cast spells this turn as though they had flash': d => D_b3_scripts.abil(d, { label: 'You may cast spells this turn as though they had flash', mana: D_b3_scripts.cost(1), tap: true, sac: true, effects: [D_b3_scripts.S('flashTurn')] }),
  },
  'Mindbreak Trap': {
    "if an opponent cast three or more spells this turn, you may pay {0} rather than pay ~'s mana cost": d => { d.altCost = { mana: D_b3_scripts.cost(0), cond: { k: 'oppCast3' } }; },
    'exile any number of target spells': d => D_b3_scripts.spell(d, [D_b3_scripts.S('exileStack')], D_b3_scripts.many({ who: 'spell' }, 40)),
  },
  'Talon Gates of Madara': {
    '{4}: put ~ from your hand onto the battlefield': d => D_b3_scripts.abil(d, { label: 'Put Talon Gates of Madara from your hand onto the battlefield', mana: D_b3_scripts.cost(4), zone: 'hand', keepInHand: true, effects: [D_b3_scripts.S('talonPut')] }),
  },
  'Goblin Anarchomancer': {
    "each spell you cast that's red or green costs {1} less to cast": d => D_b3_scripts.st(d, { k: 'costLess', who: 'all', n: 1, spellF: { colors: ['R', 'G'] } }),
  },
  "Tibalt's Trickery": {
    "counter target spell. choose 1, 2, or 3 at random. its controller mills that many cards, then exiles cards from the top of their library until they exile a nonland card with a different name than that spell. they may cast that card without paying its mana cost. then they put the exiled cards on the bottom of their library in a random order": d =>
      D_b3_scripts.spell(d, [D_b3_scripts.S('tibalt')], [{ who: 'spell', harm: true }]),
  },
  "Imp's Mischief": {
    "change the target of target spell with a single target. you lose life equal to that spell's mana value": d =>
      D_b3_scripts.spell(d, [{ op: 'retarget' }, D_b3_scripts.S('impsLife')], [{ who: 'spell', single: true }]),
  },
  'Borne Upon a Wind': {
    'you may cast spells this turn as though they had flash': d => D_b3_scripts.spell(d, [D_b3_scripts.S('flashTurn')]),
  },
  'Windbrisk Heights': {
    '{w}, {t}: you may play the exiled card without paying its mana cost if you attacked with three or more creatures this turn': d =>
      D_b3_scripts.abil(d, { label: 'Play the exiled card for free (attacked with three or more)', mana: D_b3_scripts.cost(0, { W: 1 }), tap: true, effects: [D_b3_scripts.S('windbrisk')] }),
  },
  'Castle Garenbrig': {
    '{2}{g}{g}, {t}: add six {g}. spend this mana only to cast creature spells or activate abilities of creatures': d => D_b3_scripts.mana(d, { add: ['G', 'G', 'G', 'G', 'G', 'G'], cost: D_b3_scripts.cost(2, { G: 2 }), tap: true, only: 'creatureOrCreatureAb' }),
  },
  "Lion's Eye Diamond": {
    'discard your hand, sacrifice ~: add three mana of any one color. activate only as an instant': d =>
      D_b3_scripts.abil(d, { label: 'Discard your hand, sacrifice: add three mana of any one color', sac: true, manaAb: true, effects: [D_b3_scripts.S('led')] }),
  },
  'Mockingbird': {
    "you may have ~ enter as a copy of any creature on the battlefield with mana value less than or equal to the amount of mana spent to cast ~, except it's a bird in addition to its other types and it has flying": d => { d.asEnters = [D_b3_scripts.S('mockingbird')]; },
  },
  'Flare of Fortitude': {
    "you may sacrifice a nontoken white creature rather than pay ~'s mana cost": d => { d.altCost = { sacF: { f: { types: ['Creature'], colors: ['W'], nontoken: true }, n: 1 } }; },
    "until end of turn, your life total can't change, and permanents you control gain hexproof and indestructible": d =>
      D_b3_scripts.spell(d, [D_b3_scripts.S('flare'), { op: 'grant', who: { all: { ctrl: 'you' } }, kw: ['hexproof', 'indestructible'] }]),
  },
  "Mirari's Wake": {
    'whenever you tap a land for mana, add one mana of any type that land produced': d => D_b3_scripts.st(d, { k: 'mirariWake', who: 'self' }),
  },
  'Isochron Scepter': {
    'imprint — when ~ enters, you may exile an instant card with mana value 2 or less from your hand': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('isochronEtb')], { subj: 'self', label: 'imprint an instant' })),
    '{2}, {t}: you may copy the exiled card. if you do, you may cast the copy without paying its mana cost': d =>
      D_b3_scripts.abil(d, { label: 'Copy the imprinted card and cast the copy', mana: D_b3_scripts.cost(2), tap: true, effects: [D_b3_scripts.S('isochronCast')] }),
  },
  'Drannith Magistrate': {
    "your opponents can't cast spells from anywhere other than their hands": d => D_b3_scripts.st(d, { k: 'oppCantCastNotHand', who: 'self' }),
  },
  'Buster Sword': {
    'whenever equipped creature deals combat damage to a player, draw a card, then you may cast a spell from your hand with mana value less than or equal to that damage without paying its mana cost': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('combatDamagePlayer', [{ op: 'draw', n: 1 }, D_b3_scripts.S('buster')], { subj: 'attached', label: 'draw; maybe cast a spell free' })),
  },
  'Ranger-Captain of Eos': {
    "sacrifice ~: your opponents can't cast noncreature spells this turn": d => D_b3_scripts.abil(d, { label: "Opponents can't cast noncreature spells this turn", sac: true, effects: [D_b3_scripts.S('rangerCaptain')] }),
  },
  'Etali, Primal Conqueror // Etali, Primal Sickness': {
    'when ~ enters, each player exiles cards from the top of their library until they exile a nonland card. you may cast any number of spells from among the nonland cards exiled this way without paying their mana costs': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('etali')], { subj: 'self', label: 'exile until nonland; cast free' })),
  },
  "Mizzix's Mastery": {
    'exile target card that\'s an instant or sorcery from your graveyard. for each card exiled this way, copy it, and you may cast the copy without paying its mana cost. exile ~': d =>
      D_b3_scripts.spell(d, [D_b3_scripts.S('mizzix')], [{ who: 'card', zoneOwner: 'you', f: { anyType: ['Instant', 'Sorcery'] } }]),
    'overload {5}{r}{r}{r} ': d => { d.overload = { cost: D_b3_scripts.cost(5, { R: 3 }), spell: { effects: [D_b3_scripts.S('mizzixAll')] } }; },
  },
  "Urza's Tower": { "{t}: add {c}. if you control an urza's mine and an urza's power-plant, add {c}{c}{c} instead": d => { d.mana = [{ add: ['TRON'], tap: true }]; } },
  "Urza's Mine": { "{t}: add {c}. if you control an urza's power-plant and an urza's tower, add {c}{c} instead": d => { d.mana = [{ add: ['TRON'], tap: true }]; } },
  "Urza's Power Plant": { "{t}: add {c}. if you control an urza's mine and an urza's tower, add {c}{c} instead": d => { d.mana = [{ add: ['TRON'], tap: true }]; } },
  'Beseech the Mirror': {
    "search your library for a card, exile it face down, then shuffle. if ~ was bargained, you may cast the exiled card without paying its mana cost if that spell's mana value is 4 or less. put the exiled card into your hand if it wasn't cast this way": d => D_b3_scripts.spell(d, [D_b3_scripts.S('beseech')]),
  },
  'Grim Hireling': {
    '{b}, sacrifice x treasures: target creature gets -x/-x until end of turn. activate only as a sorcery': d =>
      D_b3_scripts.abil(d, { label: 'Sacrifice X Treasures: target creature gets -X/-X', mana: D_b3_scripts.cost(0, { B: 1 }), sacF: { f: { types: ['Artifact'], sub: ['Treasure'] } as D_b3_scripts.Filter, n: 0 }, sacX: true, sorcery: true, tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: true }], effects: [D_b3_scripts.S('grim')] }),
  },
  'Throne of Eldraine': {
    '{t}: add four mana of the chosen color. spend this mana only to cast monocolored spells of that color': d => D_b3_scripts.mana(d, { add: ['CHOSEN', 'CHOSEN', 'CHOSEN', 'CHOSEN'], tap: true, only: 'monoChosen' }),
    '{3}, {t}: draw two cards. spend only mana of the chosen color to activate this ability': d => D_b3_scripts.abil(d, { label: 'Draw two cards (spend only mana of the chosen color)', mana: D_b3_scripts.cost(3), tap: true, spendChosen: true, effects: [{ op: 'draw', n: 2 }] }),
  },
  'Archway of Innovation': {
    '{u}, {t}: the next spell you cast this turn has improvise': d => D_b3_scripts.abil(d, { label: 'The next spell you cast this turn has improvise', mana: D_b3_scripts.cost(0, { U: 1 }), tap: true, effects: [D_b3_scripts.S('archway')] }),
  },
  'Approach of the Second Sun': {
    "if ~ was cast from your hand and you've cast another spell named ~ this game, you win the game. otherwise, put ~ into its owner's library seventh from the top and you gain 7 life": d => D_b3_scripts.spell(d, [D_b3_scripts.S('approach')]),
  },
  'Excalibur, Sword of Eden': {
    '~ costs {x} less to cast, where x is the total mana value of historic permanents you control': d => { d.selfCostLess = { n: 1, per: { mvSum: { historic: true } } }; },
  },
  'Restoration Magic': {
    'tiered\n• cure — {0} — target permanent gains hexproof and indestructible until end of turn.\n• cura — {1} — target permanent gains hexproof and indestructible until end of turn. you gain 3 life.\n• curaga — {3}{w} — permanents you control gain hexproof and indestructible until end of turn. you gain 6 life': d => {
      d.tierCosts = [D_b3_scripts.cost(0), D_b3_scripts.cost(1), D_b3_scripts.cost(3, { W: 1 })];
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Cure — {0}', tslots: [{ who: 'perm' }], effects: [{ op: 'grant', who: 't0', kw: ['hexproof', 'indestructible'] }] },
        { label: 'Cura — {1}', tslots: [{ who: 'perm' }], effects: [{ op: 'grant', who: 't0', kw: ['hexproof', 'indestructible'] }, { op: 'gainLife', n: 3, pl: 'you' }] },
        { label: 'Curaga — {3}{W}', effects: [{ op: 'grant', who: { all: { ctrl: 'you' } }, kw: ['hexproof', 'indestructible'] }, { op: 'gainLife', n: 6, pl: 'you' }] },
      ] } };
    },
  },
  };
  })(),
  // from b4-scripts (33 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  // ---- 4a: graveyard casting ----
  'Snapcaster Mage': {
    'when ~ enters, target instant or sorcery card in your graveyard gains flashback until end of turn. the flashback cost is equal to its mana cost': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [D_b4_scripts.S('grantFb')], { subj: 'self', tslots: [{ who: 'card', f: { anyType: ['Instant', 'Sorcery'] }, zoneOwner: 'you', harm: false }], label: 'target instant or sorcery card gains flashback' })),
  },
  'Flashback': {
    'target instant or sorcery card in your graveyard gains flashback until end of turn. the flashback cost is equal to its mana cost': d => {
      d.spell = { effects: [D_b4_scripts.S('grantFb')], tslots: [{ who: 'card', f: { anyType: ['Instant', 'Sorcery'] }, zoneOwner: 'you', harm: false }] };
    },
  },
  'Chainer, Nightmare Adept': {
    'discard a card: you may cast a creature spell from your graveyard this turn. activate only once each turn': d =>
      D_b4_scripts.abil(d, { label: 'Discard a card: you may cast a creature spell from your graveyard this turn (once each turn)', discard: 1, once: true, effects: [D_b4_scripts.S('chainer')] }),
    "whenever a nontoken creature you control enters, if you didn't cast it from your hand, it gains haste until your next turn": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [D_b4_scripts.S('chainerHaste')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', nontoken: true }, label: "if you didn't cast it from your hand, it gains haste until your next turn" })),
  },
  'Temple of Power': {
    '{2}{r}, {t}: transform ~. activate only if red sources you controlled dealt 4 or more noncombat damage this turn and only as a sorcery': d =>
      D_b4_scripts.abil(d, { label: 'Transform Temple of Power', mana: D_b4_scripts.cost(2, { R: 1 }), tap: true, sorcery: true, cond: { k: 'redNcGE', n: 4 }, effects: [{ op: 'transform', who: 'self' }] }),
  },
  'Valgavoth, Terror Eater': {
    "if a card you didn't control would be put into an opponent's graveyard from anywhere, exile it instead": d =>
      (d.replacements ??= []).push({ ev: 'toGy', pl: 'opp', withSrc: true, notCtlYou: true, instead: { k: 'exile' } }),
    'during your turn, you may play cards exiled with ~. if you cast a spell this way, pay life equal to its mana value rather than pay its mana cost': d => { d.valgavothPlay = true; },
  },
  // ---- 4c: mana ----
  'Nyxbloom Ancient': {
    'if you tap a permanent for mana, it produces three times as much of that mana instead': d => D_b4_scripts.st(d, { k: 'manaTimes', who: 'self', n: 3 }),
  },
  'Mana Reflection': {
    'if you tap a permanent for mana, it produces twice as much of that mana instead': d => D_b4_scripts.st(d, { k: 'manaTimes', who: 'self', n: 2 }),
  },
  'Kinnan, Bonder Prodigy': {
    'whenever you tap a nonland permanent for mana, add one mana of any type that permanent produced': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('tappedForMana', [D_b4_scripts.S('addProduced')], { pl: 'you', f: { notTypes: ['Land'] }, label: 'add one mana of any type that permanent produced' })),
    '{5}{g}{u}: look at the top five cards of your library. you may put a non-human creature card from among them onto the battlefield. put the rest on the bottom of your library in a random order': d =>
      D_b4_scripts.abil(d, { label: 'Look at the top five: put a non-Human creature onto the battlefield', mana: D_b4_scripts.cost(5, { G: 1, U: 1 }), effects: [{ op: 'look', n: 5, take: 1, f: { types: ['Creature'], notTypes: ['Human'] }, dest: 'battlefield', rest: 'bottom', random: true, text: 'non-Human creature card' }] }),
  },
  'Vorinclex, Voice of Hunger': {
    'whenever you tap a land for mana, add one mana of any type that land produced': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('tappedForMana', [D_b4_scripts.S('addProduced')], { pl: 'you', f: { types: ['Land'] }, label: 'add one mana of any type that land produced' })),
    "whenever an opponent taps a land for mana, that land doesn't untap during its controller's next untap step": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('tappedForMana', [D_b4_scripts.S('vorinclexLock')], { pl: 'opp', f: { types: ['Land'] }, label: "that land doesn't untap during its controller's next untap step" })),
  },
  'Extraplanar Lens': {
    'imprint — when ~ enters, you may exile target land you control': d => {
      d.imprint = true;
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [{ op: 'may', text: 'exile target land you control', sub: [{ op: 'exile', who: 't0', link: true } as D_b4_scripts.Effect] }], { subj: 'self', tslots: [{ who: 'perm', f: { types: ['Land'], ctrl: 'you' }, harm: false }], label: 'you may exile target land you control' }));
    },
    'whenever a land with the same name as the exiled card is tapped for mana, its controller adds one mana of any type that land produced': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('tappedForMana', [D_b4_scripts.S('lensAdd')], { f: { types: ['Land'] }, label: 'its controller adds one mana of any type that land produced' })),
  },
  'Vivi Ornitier': {
    "{0}: add x mana in any combination of {u} and/or {r}, where x is ~'s power. activate only during your turn and only once each turn": d =>
      D_b4_scripts.abil(d, { label: "Add X mana in any combination of {U} and/or {R} (X = power; your turn, once each turn)", manaAb: true, once: true, cond: { k: 'yourTurn' }, effects: [D_b4_scripts.S('viviMana')] }),
    'whenever you cast a noncreature spell, put a +1/+1 counter on ~ and it deals 1 damage to each opponent': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('cast', [{ op: 'addC', kind: '+1/+1', n: 1, who: 'self' }, { op: 'damage', n: 1, pl: 'opps' }], { pl: 'you', f: { notTypes: ['Creature'] }, label: '+1/+1 counter; 1 damage to each opponent' })),
  },
  'Cascading Cataracts': {
    '{5}, {t}: add five mana in any combination of colors': d =>
      D_b4_scripts.abil(d, { label: 'Add five mana in any combination of colors', mana: D_b4_scripts.cost(5), tap: true, manaAb: true, effects: [D_b4_scripts.S('comboMana', { n: 5 })] }),
  },
  'Relic of Sauron': {
    '{t}: add two mana in any combination of {u}, {b}, and/or {r}': d =>
      D_b4_scripts.abil(d, { label: 'Add two mana in any combination of {U}, {B}, and/or {R}', tap: true, manaAb: true, effects: [D_b4_scripts.S('comboMana', { n: 2, text: 'UBR' })] }),
  },
  'Gwenna, Eyes of Gaea': {
    '{t}: add two mana in any combination of colors. spend this mana only to cast creature spells or activate abilities of creature sources': d =>
      (d.mana ??= []).push({ add: ['ANY', 'ANY'], tap: true, only: 'creatureOrCreatureAb' }),
    'whenever you cast a creature spell with power 5 or greater, put a +1/+1 counter on ~ and untap it': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('cast', [{ op: 'addC', kind: '+1/+1', n: 1, who: 'self' }, { op: 'untap', who: 'self' }], { pl: 'you', f: { types: ['Creature'], powGE: 5 }, label: '+1/+1 counter and untap' })),
  },
  'Great Hall of the Citadel': {
    '{1}, {t}: add two mana in any combination of colors. spend this mana only to cast legendary spells': d =>
      (d.mana ??= []).push({ add: ['ANY', 'ANY'], tap: true, cost: D_b4_scripts.cost(1), only: 'legendary' }),
  },
  'Power Depot': {
    '{t}: add one mana of any color. spend this mana only to cast artifact spells or activate abilities of artifacts': d =>
      (d.mana ??= []).push({ add: ['ANY'], tap: true, only: 'artifactOrArtifactAb' }),
  },
  'Maelstrom of the Spirit Dragon': {
    '{t}: add one mana of any color. spend this mana only to cast a dragon spell or an omen spell': d =>
      (d.mana ??= []).push({ add: ['ANY'], tap: true, only: 'dragonOrOmen' }),
  },
  'Eldrazi Temple': {
    '{t}: add {c}{c}. spend this mana only to cast colorless eldrazi spells or activate abilities of colorless eldrazi': d =>
      (d.mana ??= []).push({ add: ['C', 'C'], tap: true, only: 'colorlessEldrazi' }),
  },
  'Shrine of the Forsaken Gods': {
    '{t}: add {c}{c}. spend this mana only to cast colorless spells. activate only if you control seven or more lands': d =>
      (d.mana ??= []).push({ add: ['C', 'C'], tap: true, only: 'colorlessSpell', cond: { k: 'control', f: { types: ['Land'] }, n: 7 } }),
  },
  'The Grey Havens': {
    '{t}: add one mana of any color among legendary creature cards in your graveyard': d =>
      D_b4_scripts.abil(d, { label: 'Add one mana of any color among legendary creature cards in your graveyard', tap: true, manaAb: true, effects: [D_b4_scripts.S('havensMana')] }),
  },
  'Codsworth, Handy Helper': {
    'commanders you control have ward {2}': d => D_b4_scripts.st(d, { k: 'wardN', who: 'all', f: { cmdr: 'own', ctrl: 'you' }, n: 2 }),
    '{t}: add {w}{w}. spend this mana only to cast aura and/or equipment spells': d =>
      (d.mana ??= []).push({ add: ['W', 'W'], tap: true, only: 'auraEquipSpell' }),
    '{t}: attach target aura or equipment you control to target creature you control. activate only as a sorcery': d =>
      D_b4_scripts.abil(d, { label: 'Attach target Aura or Equipment you control to target creature you control', tap: true, sorcery: true, tslots: [{ who: 'perm', f: { anyType: ['Aura', 'Equipment'], ctrl: 'you' }, harm: false }, { who: 'perm', f: { types: ['Creature'], ctrl: 'you' }, harm: false }], effects: [D_b4_scripts.S('codsworthAttach')] }),
  },
  'Carpet of Flowers': {
    "at the beginning of each of your main phases, if you haven't added mana with this ability this turn, you may add x mana of any one color, where x is the number of islands target opponent controls": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('mainPhase', [D_b4_scripts.S('carpet')], { pl: 'you', tslots: [{ who: 'opp', harm: false }], label: 'you may add X mana of any one color (Islands target opponent controls)' })),
  },
  'Chromatic Orrery': {
    'you may spend mana as though it were mana of any color': d => { (d as D_b4_scripts.CardDef & { anyColorSpend?: boolean }).anyColorSpend = true; },
    '{5}, {t}: draw a card for each color among permanents you control': d =>
      D_b4_scripts.abil(d, { label: 'Draw a card for each color among permanents you control', mana: D_b4_scripts.cost(5), tap: true, effects: [D_b4_scripts.S('orreryDraw')] }),
  },
  'Savage Ventmaw': {
    "whenever ~ attacks, add {r}{r}{r}{g}{g}{g}. until end of turn, you don't lose this mana as steps and phases end": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('attacks', [D_b4_scripts.S('ventmaw')], { subj: 'self', label: "add RRRGGG; this mana isn't lost as steps and phases end" })),
  },
  // ---- 4c: costs ----
  'Training Grounds': {
    "activated abilities of creatures you control cost {2} less to activate. this effect can't reduce the mana in that cost to less than one mana": d =>
      D_b4_scripts.st(d, { k: 'actLessFloor', who: 'all', f: { types: ['Creature'], ctrl: 'you' }, n: 2 }),
  },
  'Forensic Gadgeteer': {
    "activated abilities of artifacts you control cost {1} less to activate. this effect can't reduce the mana in that cost to less than one mana": d =>
      D_b4_scripts.st(d, { k: 'actLessFloor', who: 'all', f: { types: ['Artifact'], ctrl: 'you' }, n: 1 }),
  },
  'Nightscape Familiar': {
    'blue spells and red spells you cast cost {1} less to cast': d => {
      D_b4_scripts.st(d, { k: 'costLess', who: 'all', spellF: { colors: ['U', 'R'] }, n: 1 });
    },
  },
  'Forge Anew': {
    'during your turn, you may activate equip abilities any time you could cast an instant': d => D_b4_scripts.st(d, { k: 'equipInstant', who: 'self' }),
    'you may pay {0} rather than pay the equip cost of the first equip ability you activate during each of your turns': d => D_b4_scripts.st(d, { k: 'firstEquipFree', who: 'self' }),
  },
  'As Foretold': {
    'once each turn, you may pay {0} rather than pay the mana cost for a spell you cast with mana value x or less, where x is the number of time counters on ~': d => { d.altCost = { foretold: true }; },
  },
  'Morophon, the Boundless': {
    'spells of the chosen type you cast cost {w}{u}{b}{r}{g} less to cast. this effect reduces only the amount of colored mana you pay': d =>
      D_b4_scripts.st(d, { k: 'wubrgChosenLess', who: 'self' }),
  },
  'Defense Grid': {
    "each spell costs {3} more to cast except during its controller's turn": d => D_b4_scripts.st(d, { k: 'costMore', who: 'all', n: 3, spellF: {}, allSpells: true, notOwnTurn: true }),
  },
  'Aven Interrupter': {
    'when ~ enters, exile target spell. it becomes plotted': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('etb', [D_b4_scripts.S('avenPlot')], { subj: 'self', tslots: [{ who: 'spell', harm: true }], label: 'exile target spell; it becomes plotted' })),
    'spells your opponents cast from graveyards or from exile cost {2} more to cast': d => D_b4_scripts.st(d, { k: 'costMore', who: 'all', n: 2, spellF: {}, oppGyExile: true }),
  },
  'Void Winnower': {
    "your opponents can't cast spells with even mana values": d => D_b4_scripts.st(d, { k: 'oppNoEvenCast', who: 'self' }),
    "your opponents can't block with creatures with even mana values": d => D_b4_scripts.st(d, { k: 'oppNoEvenBlock', who: 'self' }),
  },
  };
  })(),
  // from b4e-scripts (6 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, TREASURE, diesReturn, grantEot, CD_PLAYER_DRAW, B4E_SCRIPTS } = D_b4e_scripts;
  return {
  'Mirror Entity': {
    '{x}: until end of turn, creatures you control have base power and toughness x/x and gain all creature types': d =>
      D_b4e_scripts.abil(d, { label: 'Creatures you control have base power and toughness X/X and gain all creature types until end of turn', mana: { generic: 0, x: 1 }, effects: [D_b4e_scripts.E('mirrorEntity')] }),
  },
  'Destiny Spinner': {
    "creature and enchantment spells you control can't be countered": d =>
      D_b4e_scripts.st(d, { k: 'spellsUncounterable', who: 'self', spellF: { types: ['Creature'] } }, { k: 'spellsUncounterable', who: 'self', spellF: { types: ['Enchantment'] } }),
    '{3}{g}: target land you control becomes an x/x elemental creature with trample and haste until end of turn, where x is the number of enchantments you control. it\'s still a land': d =>
      D_b4e_scripts.abil(d, { label: 'Target land you control becomes an X/X Elemental creature with trample and haste until end of turn', mana: { generic: 3, G: 1 }, effects: [D_b4e_scripts.E('destinySpinner')], tslots: [{ who: 'perm', f: { types: ['Land'], ctrl: 'you' } }] }),
  },
  'Allosaurus Shepherd': {
    "green spells you control can't be countered": d => D_b4e_scripts.st(d, { k: 'spellsUncounterable', who: 'self', spellF: { colors: ['G'] } as never }),
    '{4}{g}{g}: until end of turn, each elf creature you control has base power and toughness 5/5 and becomes a dinosaur in addition to its other creature types': d =>
      D_b4e_scripts.abil(d, { label: 'Each Elf creature you control has base power and toughness 5/5 and becomes a Dinosaur until end of turn', mana: { generic: 4, G: 2 },
        effects: [{ op: 'becomes', who: { all: { types: ['Creature', 'Elf'], ctrl: 'you' } }, until: 'eot', ce: { p: 5, t: 5, addSub: ['Dinosaur'] } }] }),
  },
  'Passionate Archaeologist': {
    'commander creatures you own have "whenever you cast a spell from exile, ~ deals damage equal to that spell\'s mana value to target opponent."': d =>
      D_b4e_scripts.st(d, { k: 'grantAbil', who: 'all', f: { types: ['Creature'], cmdr: 'own' }, grant: { triggers: [D_b4e_scripts.T('cast', [{ op: 'damage', pl: 't0', n: { mv: 'ev' } }], { pl: 'you', b4eFromExile: true, tslots: [{ who: 'opp' }], label: 'deal damage equal to that spell\'s mana value to target opponent' })] } } as unknown as D_b4e_scripts.Static),
  },
  'Inkmoth Nexus': {
    '{1}: ~ becomes a 1/1 phyrexian blinkmoth artifact creature with flying and infect until end of turn. it\'s still a land': d =>
      D_b4e_scripts.abil(d, { label: 'Becomes a 1/1 Phyrexian Blinkmoth artifact creature with flying and infect until end of turn', mana: { generic: 1 },
        effects: [{ op: 'becomes', who: 'self', until: 'eot', ce: { addTypes: ['Artifact', 'Creature'], addSub: ['Phyrexian', 'Blinkmoth'], p: 1, t: 1, addKw: ['flying', 'infect'] } }] }),
  },
  'Drana and Linvala': {
    "activated abilities of creatures your opponents control can't be activated": d => D_b4e_scripts.st(d, { k: 'oppCreaturesCantAct', who: 'self' } as unknown as D_b4e_scripts.Static),
    '~ has all activated abilities of all creatures your opponents control. you may spend mana as though it were mana of any color to activate those abilities': d => { (d as D_b4e_scripts.CardDef & { copyOppActs?: boolean }).copyOppActs = true; },
  },
  };
  })(),
  // from b4f-scripts (11 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, ANY, GY_CREATURE, B4F_SCRIPTS } = D_b4f_scripts;
  return {
  'Kodama of the East Tree': {
    "whenever another permanent you control enters, if it wasn't put onto the battlefield with this ability, you may put a permanent card with equal or lesser mana value from your hand onto the battlefield": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('etb', [D_b4f_scripts.E('kodama')], { subj: 'other', f: { ctrl: 'you' }, label: 'you may put a permanent card from your hand onto the battlefield' })),
  },
  'Summon: Bahamut': {
    'iv — mega flare — ~ deals damage equal to the total mana value of other permanents you control to each opponent': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('chapter', [D_b4f_scripts.E('bahamut4')], { subj: 'self', ifc: { k: 'evAmt', n: 4 }, label: 'IV — Mega Flare' })),
  },
  'Mount Doom': {
    '{5}{b}{r}, {t}, sacrifice ~ and a legendary artifact: choose up to two creatures, then destroy the rest. activate only as a sorcery': d =>
      D_b4f_scripts.abil(d, { label: 'Choose up to two creatures, then destroy the rest', mana: { generic: 5, B: 1, R: 1 }, tap: true, sac: true, sacF: { f: { types: ['Artifact'], legendary: true }, n: 1 }, sorcery: true, effects: [D_b4f_scripts.E('mountDoom')] }),
  },
  "Liberator, Urza's Battlethopter": {
    'you may cast colorless spells and artifact spells as though they had flash': d =>
      D_b4f_scripts.st(d, { k: 'flashSpell', who: 'self', spellF: { artOrColorless: true } }),
    "whenever you cast a spell, if the amount of mana spent to cast that spell is greater than ~'s power, put a +1/+1 counter on ~": d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('cast', [D_b4f_scripts.E('liberator')], { subj: 'any', pl: 'you', label: 'put a +1/+1 counter on Liberator' })),
  },
  'Vexing Bauble': {
    'whenever a player casts a spell, if no mana was spent to cast it, counter that spell': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('cast', [D_b4f_scripts.E('vexing')], { subj: 'any', pl: 'any', ifc: { k: 'spent0' }, label: 'counter that spell' })),
  },
  'Electrodominance': {
    '~ deals x damage to any target. you may cast a spell with mana value x or less from your hand without paying its mana cost': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('electro')], [D_b4f_scripts.ANY]),
  },
  'Ghostly Pilferer': {
    'whenever an opponent casts a spell from anywhere other than their hand, draw a card': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('cast', [D_b4f_scripts.E('ghostly')], { subj: 'any', pl: 'opp', label: 'draw a card' })),
  },
  'Spellskite': {
    '{u/p}: change a target of target spell or ability to ~': d =>
      D_b4f_scripts.abil(d, { label: 'Change a target of target spell or ability to Spellskite', mana: { generic: 0, phy: ['U'] }, effects: [D_b4f_scripts.E('spellskite')], tslots: [{ who: 'stack' }] }),
  },
  'Delayed Blast Fireball': {
    '~ deals 2 damage to each opponent and each creature they control. if ~ was cast from exile, it deals 5 damage to each opponent and each creature they control instead': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('blast')]),
  },
  'Stubborn Denial': {
    'ferocious — if you control a creature with power 4 or greater, counter that spell instead': d => {
      d.spell = { ...(d.spell ?? { effects: [] }), effects: [D_b4f_scripts.E('stubbornPick')] };
    },
  },
  'Kozilek, the Great Distortion': {
    'when you cast ~, if you have fewer than seven cards in hand, draw cards equal to the difference': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('castSelf', [D_b4f_scripts.E('kozilekCast')], { label: 'draw up to seven cards in hand' })),
    'discard a card with mana value x: counter target spell with mana value x': d =>
      D_b4f_scripts.abil(d, { label: 'Counter target spell with the same mana value as the discarded card', discard: 1, effects: [D_b4f_scripts.E('kozilekCounter')], tslots: [{ who: 'spell', harm: true }] }),
  },
  };
  })(),
  // from b4g-scripts (16 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Malcolm, Alluring Scoundrel": {
    "whenever ~ deals combat damage to a player, put a chorus counter on it. draw a card, then discard a card. if there are four or more chorus counters on ~, you may cast the discarded card without paying its mana cost": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('combatDamagePlayer', [D_b4g_scripts.E('malcolm')], { subj: 'self', pl: 'opp', label: 'put a chorus counter on it, loot' })),
  },
  "Ashling, Flame Dancer": {
    "magecraft — whenever you cast or copy an instant or sorcery spell, discard a card, then draw a card. if this is the second time this ability has resolved this turn, ~ deals 2 damage to each opponent and each creature they control. if it's the third time, add {r}{r}{r}{r}": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('cast', [D_b4g_scripts.E('ashling')], { subj: 'any', f: { anyType: ['Instant', 'Sorcery'] }, pl: 'you', label: 'magecraft' }), D_b4g_scripts.T('b4gCopy', [D_b4g_scripts.E('ashling')], { pl: 'you', label: 'magecraft (copy)' })),
  },
  "Wild-Magic Sorcerer": {
    "the first spell you cast from exile each turn has cascade": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('cast', [D_b4g_scripts.E('wildmagic')], { subj: 'any', pl: 'you', label: 'first spell from exile each turn has cascade' })),
  },
  "Blast Zone": {
    "{3}, {t}, sacrifice ~: destroy each nonland permanent with mana value equal to the number of charge counters on ~": d => D_b4g_scripts.abil(d, { label: 'Destroy each nonland permanent with mana value equal to the charge counters', mana: D_b4g_scripts.cost(3), tap: true, sac: true, effects: [D_b4g_scripts.E('blastzone')] }),
  },
  "Call Forth the Tempest": {
    "~ deals damage to each creature your opponents control equal to the total mana value of other spells you've cast this turn": d => { d.spell = { effects: [...(d.spell?.effects ?? []), D_b4g_scripts.E('callforth')], tslots: d.spell?.tslots }; },
  },
  "Anticausal Vestige": {
    "when ~ leaves the battlefield, draw a card, then you may put a permanent card with mana value less than or equal to the number of lands you control from your hand onto the battlefield tapped": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('ltb', [D_b4g_scripts.E('vestige')], { subj: 'self', label: 'draw, maybe put a permanent' })),
  },
  "Talion, the Kindly Lord": {
    "as ~ enters, choose a number between 1 and 10": d => { (d as D_b4g_scripts.CardDef & { b4gChooseNum?: boolean }).b4gChooseNum = true; },
    "whenever an opponent casts a spell with mana value, power, or toughness equal to the chosen number, that player loses 2 life and you draw a card": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('cast', [D_b4g_scripts.E('talion')], { subj: 'any', pl: 'opp', label: 'lose 2, you draw' })),
  },
  "Matzalantli, the Great Door // The Core": {
    "{4}, {t}: transform ~. activate only if there are four or more permanent types among cards in your graveyard": d => D_b4g_scripts.abil(d, { label: 'Transform Matzalantli', mana: D_b4g_scripts.cost(4), tap: true, cond: { k: 'b4gPermTypes4' } as never, effects: [D_b4g_scripts.E('matz')] }),
  },
  "Halo Fountain": {
    "{w}, {t}, untap a tapped creature you control: create a 1/1 green and white citizen creature token": d => D_b4g_scripts.abil(d, { label: 'Create a Citizen token', mana: D_b4g_scripts.cost(0, { W: 1 }), tap: true, untapF: { f: { types: ['Creature'] }, n: 1 }, effects: [D_b4g_scripts.E('halo1')] }),
    "{w}{w}, {t}, untap two tapped creatures you control: draw a card": d => D_b4g_scripts.abil(d, { label: 'Draw a card', mana: D_b4g_scripts.cost(0, { W: 2 }), tap: true, untapF: { f: { types: ['Creature'] }, n: 2 }, effects: [D_b4g_scripts.E('halo2')] }),
    "{w}{w}{w}{w}{w}, {t}, untap fifteen tapped creatures you control: you win the game": d => D_b4g_scripts.abil(d, { label: 'You win the game', mana: D_b4g_scripts.cost(0, { W: 5 }), tap: true, untapF: { f: { types: ['Creature'] }, n: 15 }, effects: [D_b4g_scripts.E('halo3')] }),
  },
  "Deafening Silence": {
    "each player can't cast more than one noncreature spell each turn": d => D_b4g_scripts.st(d, { k: 'b4gDeafening', who: 'self' } as never),
  },
  "Hostage Taker": {
    "when ~ enters, exile another target creature or artifact until ~ leaves the battlefield. you may cast that card for as long as it remains exiled, and mana of any type can be spent to cast that spell": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('hostage')], { subj: 'self', label: 'exile another target creature or artifact', tslots: [{ who: 'perm', f: { anyType: ['Creature', 'Artifact'], other: true }, harm: true }] })),
  },
  "Sunbird's Invocation": {
    "whenever you cast a spell from your hand, reveal the top x cards of your library, where x is that spell's mana value. you may cast a spell with mana value x or less from among cards revealed this way without paying its mana cost. put the rest on the bottom of your library in a random order": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('cast', [D_b4g_scripts.E('sunbird')], { subj: 'any', pl: 'you', label: 'reveal top X, maybe cast' })),
  },
  "Temur Sabertooth": {
    "{1}{g}: you may return another creature you control to its owner's hand. if you do, ~ gains indestructible until end of turn": d => D_b4g_scripts.abil(d, { label: 'Return another creature; gain indestructible', mana: D_b4g_scripts.cost(1, { G: 1 }), effects: [D_b4g_scripts.E('sabertooth')] }),
  },
  "Electro, Assaulting Battery": {
    "when ~ leaves the battlefield, you may pay {x}. when you do, ~ deals x damage to target player": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('ltb', [D_b4g_scripts.E('electro')], { subj: 'self', label: 'may pay X' })),
  },
  "Pollywog Prodigy": {
    "whenever an opponent casts a noncreature spell with mana value less than ~'s power, draw a card": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('cast', [D_b4g_scripts.E('pollywog')], { subj: 'any', pl: 'opp', label: 'draw a card' })),
  },
  "Gleaming Splendor": {
    "{2}{w}: two target players each draw a card": d => D_b4g_scripts.abil(d, { label: 'Two target players each draw a card', mana: D_b4g_scripts.cost(2, { W: 1 }), tslots: [{ ...D_b4g_scripts.PLAYER, grp: 5 }, { ...D_b4g_scripts.PLAYER, grp: 5 }], effects: [D_b4g_scripts.E('gleamTwo')] }),
  },
  };
  })(),
  // from p3c-scripts (3 cards)
  ...(() => {
  const { S, T, trig, spell, OPP, PLAYER, P3C_SCRIPTS } = D_p3c_scripts;
  return {
  'Soul Shatter': {
    "each opponent sacrifices a creature or planeswalker with the greatest mana value among creatures and planeswalkers they control": d => D_p3c_scripts.spell(d, [D_p3c_scripts.S('soulShatter')]),
  },
  'Flare of Malice': {
    "each opponent sacrifices a creature or planeswalker with the greatest mana value among creatures and planeswalkers they control": d => D_p3c_scripts.spell(d, [D_p3c_scripts.S('soulShatter')]),
  },
  'Painful Quandary': {
    "whenever an opponent casts a spell, that player loses 5 life unless they discard a card": d =>
      D_p3c_scripts.trig(d, D_p3c_scripts.T('cast', [D_p3c_scripts.S('painful')], { pl: 'opp', label: 'that player loses 5 life unless they discard a card' })),
  },
  };
  })(),
  // from p4b-scripts (2 cards)
  ...(() => {
  const { S, P4B_SCRIPTS, NL, airbendTrig, MORE, manyAir, ALLY, MORE2 } = D_p4b_scripts;
  return {
  "Avatar's Wrath": {
    'choose up to one target creature, then airbend all other creatures': d => {
      d.spell = { effects: [D_p4b_scripts.S('avatarsWrath')], tslots: [{ who: 'perm', f: { types: ['Creature'] }, opt: true }] };
    },
    "until your next turn, your opponents can't cast spells from anywhere other than their hands": () => { /* handled by the Avatar's Wrath script above */ },
  },
  'Urabrask // The Great Work': {
    "{r}: exile ~, then return it to the battlefield transformed under its owner's control. activate only as a sorcery and only if you've cast three or more instant and/or sorcery spells this turn": d => {
      (d.abilities ??= []).push({ label: "{R}: Exile Urabrask, then return it transformed", mana: { generic: 0, R: 1 }, sorcery: true, p4bMinIS: 3, effects: [D_p4b_scripts.S('urabraskTransform')] });
    },
    'back face: iii — until end of turn, you may cast instant and sorcery spells from any graveyard. if a spell cast this way would be put into a graveyard, exile it instead. exile ~, then return it to the battlefield': d => {
      const b = d.back as D_p4b_scripts.CardDef | undefined; if (!b) return;
      const t: D_p4b_scripts.TriggerDef = { on: 'x', ev: 'chapter', subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'III — cast instants and sorceries from any graveyard until end of turn', effects: [D_p4b_scripts.S('greatWork3')] };
      (b.triggers ??= []).push(t);
    },
  },
  };
  })(),
};

export function h_b3_run_flashTurn(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { P.flashAll = g.turn; S_b3_run.log(g, `${P.name} may cast spells this turn as though they had flash.`); }); return true;
}

export function h_b3_run_exileStack(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const ids = (ctx.item.targets ?? []).flatMap(t => t?.stack !== undefined ? [t.stack] : []);
      once('x', () => { for (const id of ids) { const it = g.stack.find(s => s.id === id); if (!it || it.kind !== 'spell' || !it.card) continue; g.stack = g.stack.filter(s => s !== it); if (!it.card.isCopy) { const own = g.players[it.card.owner]; own.exile.push(it.card); } S_b3_run.log(g, `${srcName} exiles ${it.label}.`); } });
      return true; }
}

export function h_b3_run_talonPut(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const c = ctx.item.card ?? S_b3_run.locate(g, ctx.item.sourceUid)?.c; once('x', () => { if (c && S_b3_run.locate(g, c.uid)?.zone === 'hand') { P.hand = P.hand.filter(x => x !== c); S_b3_run.enter(g, c, me, {}); } }); return true; }
}

export function h_b3_run_tibalt(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const sid = ctx.item.targets?.[0]?.stack; const it = g.stack.find(s => s.id === sid && s.kind === 'spell');
      if (!it || !it.card) return true;
      const owner = it.controller; const q = g.players[owner]; const spellName = S_b3_run.nm(it.card);
      once('c', () => { g.stack = g.stack.filter(s => s !== it); if (!it.card!.isCopy) S_b3_run.putInGy(g, it.card!, 'stack', it.controller); S_b3_run.log(g, `${srcName} counters ${spellName}.`); });
      const rk = 'roll'; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(S_b3_run.rand(g) * 3);
      once('m', () => { S_b3_run.milled(g, owner, ctx.ans[rk] as number); });
      const ek = 'exiled';
      if (!(ek in ctx.ans)) {
        const ex: S_b3_run.Card[] = []; let found: S_b3_run.Card | undefined;
        while (q.library.length) { const c = q.library.pop()!; q.exile.push(c); ex.push(c); if (S_b3_run.isNonland(c) && S_b3_run.nm(c) !== spellName) { found = c; break; } }
        ctx.ans[ek] = ex.map(c => c.uid); ctx.ans['found'] = found?.uid ?? -1;
      }
      const found = (ctx.ans['found'] as number) >= 0 ? S_b3_run.locate(g, ctx.ans['found'] as number)?.c : undefined;
      let cast = false;
      if (found && S_b3_run.locate(g, found.uid)?.zone === 'exile') cast = S_b3_run.castNowStep(g, ctx, key + ':cast', owner, found, true);
      once('b', () => {
        const ex = (ctx.ans[ek] as number[]).map(u => S_b3_run.locate(g, u)).filter(l => l?.zone === 'exile').map(l => l!.c);
        for (const c of ex) { q.exile = q.exile.filter(x => x !== c); q.library.unshift(c); }
        S_b3_run.shuffle(g, ex);
        S_b3_run.log(g, `${q.name} puts ${ex.length} exiled card${ex.length === 1 ? '' : 's'} on the bottom in a random order.`);
      });
      void cast;
      return true; }
}

export function h_b3_run_impsLife(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const sid = ctx.item.targets?.[0]?.stack; const it = g.stack.find(s => s.id === sid); const mv = it?.card ? S_b3_run.cmc(S_b3_run.def(it.card)) : (ctx.ans['mv'] as number | undefined); once('x', () => { if (mv) S_b3_run.loseLife(g, me, mv); }); return true; }
}

export function h_b3_run_windbrisk(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); if (!src) return true;
      if ((P.atkN ?? 0) < 3) { S_b3_run.log(g, `${srcName}: you haven't attacked with three or more creatures this turn.`); return true; }
      const ex = g.players.flatMap(q => q.exile).find(c => c.exBy === src.uid);
      if (!ex) return true;
      S_b3_run.castNowStep(g, ctx, key + ':cast', me, ex, true);
      return true; }
}

export function h_b3_run_mockingbird(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const s = ctx.item.card; if (!s) return true;
      const spent = s.spentCast ?? 0;
      const cands = S_b3_run.allBf(g).filter(c => c !== s && S_b3_run.isType(c, 'Creature') && !c.faceDown && S_b3_run.cmc(S_b3_run.def(c)) <= spent);
      const pick = S_b3_run.pickCards(api, '', me, cands, 0, 1, 'battlefield', `${srcName}: you may have it enter as a copy of a creature with mana value ${spent} or less.`);
      once('x', () => { if (pick[0]) S_b3_run.becomeCopy(g, s, pick[0], { addSub: ['Bird'], kw: ['flying'] }); });
      return true; }
}

export function h_b3_run_flare(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { P.lifeLockT = g.turn; S_b3_run.log(g, `${P.name}'s life total can't change this turn.`); }); return true;
}

export function h_b3_run_isochronEtb(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); if (!src) return true;
      const cands = P.hand.filter(c => S_b3_run.isType(c, 'Instant') && S_b3_run.cmc(S_b3_run.def(c)) <= 2);
      const pick = S_b3_run.pickCards(api, '', me, cands, 0, 1, 'hand', `${srcName}: you may exile an instant card with mana value 2 or less from your hand (imprint).`);
      once('x', () => { const c = pick[0]; if (c && P.hand.includes(c)) { P.hand = P.hand.filter(x => x !== c); P.exile.push(c); c.exBy = src.uid; S_b3_run.log(g, `${S_b3_run.nm(src)} imprints ${S_b3_run.nm(c)}.`); } });
      return true; }
}

export function h_b3_run_isochronCast(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); if (!src) return true;
      const c = g.players.flatMap(q => q.exile).find(x => x.exBy === src.uid); if (!c) return true;
      if (!S_b3_run.yes(api, '', me, `${srcName}: copy ${S_b3_run.nm(c)}?`)) return true;
      S_b3_run.castCardCopy(api, 'iso', me, c, true);
      return true; }
}

export function h_b3_run_buster(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const n = ctx.item.event?.amount ?? 0;
      const cands = P.hand.filter(c => !S_b3_run.isType(c, 'Land') && S_b3_run.cmc(S_b3_run.def(c)) <= n);
      if (!cands.length) return true;
      const pick = S_b3_run.pickCards(api, '', me, cands, 0, 1, 'hand', `${srcName}: you may cast a spell with mana value ${n} or less from your hand without paying its mana cost.`);
      if (pick[0]) S_b3_run.castNowStep(g, ctx, key + ':cast', me, pick[0], true);
      return true; }
}

export function h_b3_run_rangerCaptain(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { for (const o of S_b3_run.opponents(g, me)) o.ncLockT = g.turn; S_b3_run.log(g, `Opponents can't cast noncreature spells this turn.`); }); return true;
}

export function h_b3_run_etali(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const ek = 'ex';
      if (!(ek in ctx.ans)) {
        const found: number[] = [];
        for (const q of g.players) { if (q.lost) continue; while (q.library.length) { const c = q.library.pop()!; q.exile.push(c); if (S_b3_run.isNonland(c)) { found.push(c.uid); break; } } }
        ctx.ans[ek] = found;
      }
      const found = (ctx.ans[ek] as number[]).map(u => S_b3_run.locate(g, u)).filter(l => l?.zone === 'exile').map(l => l!.c);
      if (!found.length) return true;
      const pick = S_b3_run.pickCards(api, ':o', me, found, 0, found.length, 'exile', `${srcName}: choose spells to cast without paying their mana costs (cast one at a time).`);
      const order = ctx.ans['order'] as number[] | undefined ?? (ctx.ans['order'] = pick.map(c => c.uid)) as number[];
      for (const u of order) { const c = S_b3_run.locate(g, u); if (c?.zone === 'exile') S_b3_run.castNowStep(g, ctx, `${key}:cast:${u}`, me, c.c, true); }
      return true; }
}

export function h_b3_run_mizzix(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const c = S_b3_run.tgt(g, ctx);
      if (c && S_b3_run.locate(g, c.uid)?.zone === 'graveyard') { once('e', () => { S_b3_run.moveCard(g, c, 'exile'); }); S_b3_run.castCardCopy(api, 'm0', me, c, true); }
      S_b3_run.exileSelf(api);
      return true; }
}

export function h_b3_run_mizzixAll(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const ek = 'all';
      if (!(ek in ctx.ans)) { const cs = P.graveyard.filter(c => S_b3_run.isType(c, 'Instant') || S_b3_run.isType(c, 'Sorcery')); for (const c of cs) S_b3_run.moveCard(g, c, 'exile'); ctx.ans[ek] = cs.map(c => c.uid); }
      for (const u of ctx.ans[ek] as number[]) { const c = S_b3_run.locate(g, u)?.c; if (c) S_b3_run.castCardCopy(api, `m${u}`, me, c, true); }
      S_b3_run.exileSelf(api);
      return true; }
}

export function h_b3_run_beseech(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const ck = 'found';
      if (!(ck in ctx.ans)) { const cs = S_b3_run.searchLib(api, '', me, () => true, 1, `${srcName}: search for a card and exile it face down.`); S_b3_run.shuffle(g, P.library); if (cs[0]) P.exile.push(cs[0]); ctx.ans[ck] = cs[0]?.uid ?? -1; }
      const c = (ctx.ans[ck] as number) >= 0 ? S_b3_run.locate(g, ctx.ans[ck] as number)?.c : undefined;
      if (!c || S_b3_run.locate(g, c.uid)?.zone !== 'exile') return true;
      let cast = false;
      const bargained = !!ctx.item.card?.bargained;
      if (bargained && !S_b3_run.isType(c, 'Land') && S_b3_run.cmc(S_b3_run.def(c)) <= 4) cast = S_b3_run.castNowStep(g, ctx, key + ':cast', me, c, true);
      once('h', () => { if (!cast && S_b3_run.locate(g, c.uid)?.zone === 'exile') { S_b3_run.moveCard(g, c, 'hand'); S_b3_run.log(g, `${P.name} puts ${S_b3_run.nm(c)} into their hand.`); } });
      return true; }
}

export function h_b3_run_grim(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const c = S_b3_run.tgt(g, ctx); const x = ctx.item.x ?? 0; once('x', () => { if (c && S_b3_run.findCard(g, c.uid) && x > 0) { c.pp -= x; c.pt -= x; S_b3_run.log(g, `${S_b3_run.nm(c)} gets -${x}/-${x} until end of turn.`); } }); return true; }
}

export function h_b3_run_archway(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
once('x', () => { P.nextImproviseT = g.turn; S_b3_run.log(g, `The next spell ${P.name} casts this turn has improvise.`); }); return true;
}

export function h_b3_run_approach(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const self = ctx.item.card;
      once('x', () => {
        const prior = (P.approachCasts ?? 0) >= 2;
        if (self && self.castFrom === 'hand' && prior && (P.approachCasts ?? 0) > 1) { S_b3_run.winGame(g, me); return; }
        ctx.item.awayTo = 'seventh';
        S_b3_run.gainLife(g, me, 7);
      });
      return true; }
}

export function h_b3_run_led(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      once('d', () => { for (const c of [...P.hand]) S_b3_run.discardCard(g, c); });
      const col = api.ask<string>(key, { pid: me, kind: 'color', options: ['W', 'U', 'B', 'R', 'G'], text: `${srcName}: add three mana of any one color.` });
      once('m', () => { for (let i = 0; i < 3; i++) S_b3_run.poolAdd(P, col, S_b3_run.findCard(g, ctx.item.sourceUid) ?? ctx.item.card); });
      return true; }
}

export // ---- 4a: graveyard casting ----
function h_b4_run_grantFb(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const c = S_b4_run.tgt(g, ctx); if (!c || !P.graveyard.includes(c)) return; c.fbT = g.turn; S_b4_run.log(g, `${S_b4_run.nm(c)} gains flashback until end of turn (its mana cost).`); }); return true;
}

export function h_b4_run_chainer(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { P.chainer = { turn: g.turn, n: (P.chainer?.turn === g.turn ? P.chainer.n : 0) + 1 }; S_b4_run.log(g, `${P.name} may cast a creature spell from their graveyard this turn.`); }); return true;
}

export function h_b4_run_chainerHaste(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const c = ctx.item.evCard && S_b4_run.findCard(g, ctx.item.evCard.uid); if (!c || (c.wasCast && c.castFrom === 'hand')) return; (c.nx ??= { by: me, p: 0, t: 0, kw: [] }).kw.push('haste'); S_b4_run.log(g, `${S_b4_run.nm(c)} gains haste until ${P.name}'s next turn.`); }); return true;
}

export // ---- 4c: mana ----
function h_b4_run_addProduced_lensAdd(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const ev = ctx.item.evCard; if (!ev) return;
      const lens = kind === 'lensAdd' ? S_b4_run.findCard(g, ctx.item.sourceUid) : undefined;
      if (kind === 'lensAdd') {
        if (!lens) return;
        const ex = g.players.flatMap(q => q.exile).find(x => x.exBy === lens.uid);
        if (!ex || S_b4_run.def(ex).name !== S_b4_run.def(ev).name) return;
      }
      const who = S_b4_run.ctl(ev);
      const types = new Set<string>();
      for (const m of (ctx.item.event?.mana ?? []) as string[]) { const s = m.split('@')[0]; if (s === 'ANY') for (const k of S_b4_run.COLORS) types.add(k); else if (s.includes('|')) for (const k of s.split('|')) types.add(k); else types.add(s); }
      if (!types.size) return;
      const list = [...types];
      const add = list.length === 1 ? list[0] : list.length >= 6 ? 'ANY' : list.join('|');
      S_b4_run.poolAdd(g.players[who], add, ev);
      S_b4_run.log(g, `${srcName}: ${g.players[who].name} adds one mana of any type ${S_b4_run.nm(ev)} produced.`);
    }); return true;
}

export function h_b4_run_vorinclexLock(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const ev = ctx.item.evCard; if (!ev || !S_b4_run.findCard(g, ev.uid)) return; ev.skipUntap = S_b4_run.ctl(ev); S_b4_run.log(g, `${S_b4_run.nm(ev)} doesn't untap during its controller's next untap step (${srcName}).`); }); return true;
}

export function h_b4_run_viviMana(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const src = S_b4_run.findCard(g, ctx.item.sourceUid); const x = Math.max(0, src ? S_b4_run.power(g, src) : 0);
      for (let i = 0; i < x; i++) S_b4_run.poolAdd(P, 'U|R', src);
      S_b4_run.log(g, `${P.name} adds ${x} mana in any combination of {U} and/or {R} (${srcName}).`);
    }); return true;
}

export function h_b4_run_comboMana(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const k = typeof e.n === 'number' ? e.n : 0; const sym = e.text === 'UBR' ? 'U|B|R' : 'ANY';
      const mi = P.battlefield.find(c => c.uid === ctx.item.sourceUid);
      const tag = mi && e.text !== 'UBR' && e.n === 2 ? '@legendary:' : '';
      void tag;
      for (let i = 0; i < k; i++) S_b4_run.poolAdd(P, sym, mi);
      S_b4_run.log(g, `${P.name} adds ${k} mana in any combination of ${sym === 'ANY' ? 'colors' : '{U}, {B}, and/or {R}'}.`);
    }); return true;
}

export function h_b4_run_havensMana(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const cols = S_b4_run.COLORS.filter(k => P.graveyard.some(c => S_b4_run.def(c).legendary && S_b4_run.isType(c, 'Creature') && S_b4_run.def(c).colors.includes(k)));
      if (!cols.length) { S_b4_run.log(g, `${srcName}: no legendary creature cards in the graveyard, so no mana is added.`); return; }
      S_b4_run.poolAdd(P, cols.length >= 5 ? 'ANY' : cols.join('|'), S_b4_run.findCard(g, ctx.item.sourceUid));
      S_b4_run.log(g, `${P.name} adds one mana of any color among legendary creature cards in their graveyard (${cols.join('')}).`);
    }); return true;
}

export function h_b4_run_codsworthAttach(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const ts = (ctx.item.targets ?? []).filter(Boolean); const a = ts[0]?.card !== undefined ? S_b4_run.findCard(g, ts[0]!.card!) : undefined; const h = ts[1]?.card !== undefined ? S_b4_run.findCard(g, ts[1]!.card!) : undefined;
      if (!a || !h) return; a.attachedTo = h.uid; S_b4_run.log(g, `${P.name} attaches ${S_b4_run.nm(a)} to ${S_b4_run.nm(h)} (${srcName}).`); S_b4_run.layer(g);
    }); return true;
}

export function h_b4_run_carpet(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
{
      const src = S_b4_run.findCard(g, ctx.item.sourceUid); if (!src || src.carpetT === g.turn) return true;
      const opp = S_b4_run.playerTarget(api); if (opp === undefined) return true;
      const x = g.players[opp].battlefield.filter(c => S_b4_run.isType(c, 'Land') && S_b4_run.subtypes(S_b4_run.def(c)).includes('Island')).length;
      if (x <= 0) return true;
      if (!S_b4_run.yes(api, ':may', me, `${srcName}: add ${x} mana of any one color?`)) return true;
      const col = api.ask<string>(key + ':col', { pid: me, kind: 'color', options: [...S_b4_run.COLORS], text: `${srcName}: choose a color.` });
      once('x', () => { src.carpetT = g.turn; for (let i = 0; i < x; i++) S_b4_run.poolAdd(P, col, src); S_b4_run.log(g, `${P.name} adds ${x} {${col}} (${srcName}).`); });
      return true;
    }
}

export function h_b4_run_orreryDraw(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const cols = S_b4_run.COLORS.filter(k => P.battlefield.some(c => S_b4_run.def(c).colors.includes(k))).length; for (let i = 0; i < cols; i++) S_b4_run.draw(g, me, 1); S_b4_run.log(g, `${srcName}: ${P.name} draws ${cols} card${cols === 1 ? '' : 's'}.`); }); return true;
}

export function h_b4_run_ventmaw(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { for (const s of ['R', 'R', 'R', 'G', 'G', 'G']) S_b4_run.poolAdd(P, s, S_b4_run.findCard(g, ctx.item.sourceUid)); for (let vi = P.pool.length - 6; vi < P.pool.length; vi++) P.pool[vi] = P.pool[vi] + '@eot'; P.ventEot = g.turn; S_b4_run.log(g, `${P.name} adds {R}{R}{R}{G}{G}{G}; this mana isn't lost as steps and phases end (${srcName}).`); }); return true;
}

export function h_b4_run_avenPlot(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const t = (ctx.item.targets ?? [])[0]; const it = t?.stack !== undefined ? g.stack.find(x => x.id === t.stack) : undefined;
      const c = it?.card; if (!it || !c) return;
      g.stack = g.stack.filter(x => x !== it);
      if (c.isCopy) { S_b4_run.log(g, `${srcName} exiles ${S_b4_run.nm(c)} (a copy; it ceases to exist).`); return; }
      S_b4_run.frontFaceSafe(c); g.players[c.owner].exile.push(c); c.plotted = g.turn;
      S_b4_run.log(g, `${srcName} exiles ${S_b4_run.nm(c)}; it becomes plotted.`);
    }); return true;
}

export function h_b4e_run_mirrorEntity(api: S_b4e_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
once('x', () => {
      const x = ctx.item.x ?? 0;
      for (const c of P.battlefield) if (S_b4e_run.isType(c, 'Creature')) (g.ces ??= []).push({ ts: S_b4e_run.nextTs(g), uid: c.uid, until: 'eot', by: me, p: x, t: x, allCTypes: true });
      S_b4e_run.layer(g); S_b4e_run.log(g, `Until end of turn, creatures ${P.name} control${P.name === 'You' ? '' : 's'} have base power and toughness ${x}/${x} and gain all creature types.`);
    }); return true;
}

export function h_b4e_run_destinySpinner(api: S_b4e_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
once('x', () => {
      const t = ctx.item.targets?.[0] ?? ctx.item.target; const c = t?.card !== undefined ? S_b4e_run.findCard(g, t.card) : undefined; if (!c) return;
      const x = P.battlefield.filter(y => S_b4e_run.isType(y, 'Enchantment')).length;
      (g.ces ??= []).push({ ts: S_b4e_run.nextTs(g), uid: c.uid, until: 'eot', by: me, addTypes: ['Creature'], addSub: ['Elemental'], p: x, t: x, addKw: ['trample', 'haste'] } as S_b4e_run.CE);
      c.sick = c.sick; S_b4e_run.layer(g); S_b4e_run.log(g, `${S_b4e_run.nm(c)} becomes a ${x}/${x} Elemental creature with trample and haste until end of turn. It's still a land.`);
    }); return true;
}

export function h_b4f_run_kozilekCast(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { const n = 7 - P.hand.length; if (n > 0) S_b4f_run.draw(g, me, n); }); return true;
}

export function h_b4f_run_kodama(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // you may put a permanent card with equal or lesser mana value from your hand onto the battlefield
      const e = S_b4f_run.ev(api); if (!e || e.kodamaBy === item.sourceUid) return true;
      const mv = S_b4f_run.cmc(S_b4f_run.def(e));
      const opts = P.hand.filter(c => S_b4f_run.isPerm(c) && S_b4f_run.cmc(S_b4f_run.def(c)) <= mv);
      if (!opts.length) return true;
      if (!S_b4f_run.yes(api, ':m', me, `Kodama of the East Tree: put a permanent card with mana value ${mv} or less from your hand onto the battlefield?`)) return true;
      const c = S_b4f_run.pick(api, ':p', me, opts, 1, 1, 'hand', `Kodama of the East Tree: choose a permanent card with mana value ${mv} or less.`)[0];
      if (!c) return true;
      once('x', () => { P.hand = P.hand.filter(x => x !== c); c.kodamaBy = item.sourceUid; S_b4f_run.moveCard(g, c, 'battlefield', { ctl: me }); S_b4f_run.log(g, `Kodama of the East Tree puts ${S_b4f_run.nm(c)} onto the battlefield.`); });
      return true;
    }
}

export function h_b4f_run_bahamut4(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { const s = S_b4f_run.findCard(g, item.sourceUid); const n = S_b4f_run.bf(g, me).filter(c => c.uid !== item.sourceUid).reduce((a, c) => a + S_b4f_run.cmc(S_b4f_run.def(c)), 0); for (const o of S_b4f_run.opponents(g, me)) S_b4f_run.dealDamage(g, item.sourceId, s, { player: o.id }, n); }); return true;
}

export function h_b4f_run_liberator(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const sp = S_b4f_run.ev(api); const spent = item.event?.spent ?? 0; const s = S_b4f_run.findCard(g, item.sourceUid);
      once('x', () => { if (s && spent > S_b4f_run.power(g, s)) S_b4f_run.addCounters(g, s, '+1/+1', 1); });
      void sp; return true;
    }
}

export function h_b4f_run_vexing(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const spent = item.event?.spent; const sp = S_b4f_run.ev(api);
      if (spent !== 0 || !sp) return true;
      once('x', () => { const it = g.stack.find(x => x.sourceUid === sp.uid && x.kind === 'spell'); if (!it) return; if (it.uncounterable) return; g.stack = g.stack.filter(x => x !== it); S_b4f_run.log(g, `${it.label} is countered (Vexing Bauble).`); S_b4f_run.spellToGy(g, it); });
      return true;
    }
}

export function h_b4f_run_stubbornPick(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const t = S_b4f_run.tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      if (S_b4f_run.ferocious(g, me)) { once('x', () => S_b4f_run.counterItem(g, it, me)); return true; }
      const payer = it.controller; const q = g.players[payer];
      const can = !q.lost && !!S_b4f_run.planPayment(q, { generic: 1 });
      const pays = can && S_b4f_run.yes(api, ':pay', payer, `Stubborn Denial: pay {1}? If you don't, ${it.label} is countered.`);
      once('x', () => { if (pays && S_b4f_run.pay(g, q, { generic: 1 })) { S_b4f_run.log(g, `${q.name} pays {1}.`); return; } S_b4f_run.counterItem(g, it, me); });
      return true;
    }
}

export function h_b4f_run_blast(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const five = item.card?.castFrom === 'exile'; const n = five ? 5 : 2;
      once('x', () => { for (const o of S_b4f_run.opponents(g, me)) { S_b4f_run.dealDamage(g, item.sourceId, item.card, { player: o.id }, n); for (const c of S_b4f_run.creaturesOf(g, o.id)) S_b4f_run.dealDamage(g, item.sourceId, item.card, { card: c }, n); } });
      return true;
    }
}

export function h_b4f_run_electro(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const x = item.x ?? 0; const t = S_b4f_run.tgt(api);
      once('d', () => { if (!t) return; if (t.card !== undefined) { const c = S_b4f_run.findCard(g, t.card); if (c) S_b4f_run.dealDamage(g, item.sourceId, item.card, { card: c }, x); } else if (t.player !== undefined) S_b4f_run.dealDamage(g, item.sourceId, item.card, { player: t.player }, x); });
      const opts = P.hand.filter(c => !S_b4f_run.isType(c, 'Land') && S_b4f_run.cmc(S_b4f_run.def(c)) <= x);
      if (!opts.length) return true;
      if (!S_b4f_run.yes(api, ':m', me, `Electrodominance: cast a spell with mana value ${x} or less from your hand without paying its mana cost?`)) return true;
      const c = S_b4f_run.pick(api, ':c', me, opts, 1, 1, 'hand', 'Choose a spell to cast.')[0];
      if (c) S_b4f_run.castNowStep(g, ctx, api.key + ':cast', me, c, true);
      return true;
    }
}

export function h_b4f_run_spellskite(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
return S_b4f_run.retargetTo(api, true);
}

export function h_b4f_run_mountDoom(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const cs = S_b4f_run.all(g).filter(c => S_b4f_run.isType(c, 'Creature'));
      const keep = S_b4f_run.pick(api, ':k', me, cs, 0, Math.min(2, cs.length), 'battlefield', 'Mount Doom: choose up to two creatures. Destroy the rest.');
      once('x', () => { for (const c of cs) if (!keep.includes(c) && S_b4f_run.findCard(g, c.uid)) S_b4f_run.destroy(g, c); });
      return true;
    }
}

export function h_b4f_run_kozilekCounter(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const t = S_b4f_run.tgt(api); const it = g.stack.find(s => s.id === t?.stack); if (!it) return true;
      // the discarded card's mana value must equal the spell's mana value
      const dc = (item as { costDiscards?: S_b4f_run.Card[] }).costDiscards?.[0];
      once('x', () => { if (dc && it.card && S_b4f_run.cmc(S_b4f_run.def(dc)) !== S_b4f_run.cmc(S_b4f_run.def(it.card))) { S_b4f_run.log(g, 'Kozilek: mana values differ, the spell is not countered.'); return; } S_b4f_run.counterItem(g, it, me); });
      return true;
    }
}

export function h_b4f_run_ghostly(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const sp = S_b4f_run.ev(api); if (!sp || sp.castFrom === 'hand' || sp.castFrom === undefined) return true; once('x', () => S_b4f_run.draw(g, me, 1)); return true; }
}

export // Malcolm, Alluring Scoundrel
function h_b4g_run_malcolm(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api);
      once('c', () => { if (s) S_b4g_run.addCounters(g, s, 'chorus', 1); });
      S_b4g_run.draw(g, me, 1);
      const hand = [...P.hand];
      const d = hand.length ? S_b4g_run.pick(api, ':d', me, hand, 1, 1, 'hand', `${srcName}: discard a card.`)[0] : undefined;
      if (!d) return true;
      const dk = 'disc'; if (!(dk in ctx.ans)) { ctx.ans[dk] = d.uid; once('dd', () => S_b4g_run.discardCard(g, d)); }
      const disc = P.graveyard.find(c => c.uid === ctx.ans[dk]);
      const s2 = S_b4g_run.src(api);
      if (disc && s2 && S_b4g_run.ctr(s2, 'chorus') >= 4 && !S_b4g_run.isType(disc, 'Land')) {
        const ck = 'cast'; if (!(ck in ctx.ans)) { const ok = S_b4g_run.canCastNowOk(g, me, disc); ctx.ans[ck] = ok ? null : false; }
        if (ctx.ans[ck] !== false && P.graveyard.includes(disc)) {
          ctx.ans[ck] = true;
          // cast from graveyard for free: allow it temporarily
          const old = disc.mayPlay; const oldFree = disc.playFree; disc.mayPlay = g.turn; disc.playFree = true; disc.playBy = me;
          const gy = P.graveyard; P.graveyard = gy.filter(x => x !== disc); P.exile.push(disc);
          const cast = S_b4g_run.castNowStep(g, ctx, api.key + ':cast', me, disc, true);
          if (!cast && P.exile.includes(disc)) { P.exile = P.exile.filter(x => x !== disc); P.graveyard.push(disc); }
          disc.mayPlay = old; disc.playFree = oldFree; if (disc.playBy === me) delete disc.playBy;
        }
      }
      return true;
    }
}

export // Ashling, Flame Dancer
function h_b4g_run_ashling(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); if (!s) return true;
      if (P.hand.length) { const d = S_b4g_run.pick(api, ':d', me, [...P.hand], 1, 1, 'hand', `${srcName}: discard a card.`)[0]; if (d) once('dd', () => S_b4g_run.discardCard(g, d)); }
      once('dr', () => S_b4g_run.draw(g, me, 1));
      once('n', () => { const n = ((s as S_b4g_run.Card & { ashT?: number }).ashT === g.turn ? ((s as S_b4g_run.Card & { ashN?: number }).ashN ?? 0) : 0) + 1; (s as S_b4g_run.Card & { ashT?: number }).ashT = g.turn; (s as S_b4g_run.Card & { ashN?: number }).ashN = n; ctx.ans.ashN = n; });
      const n = ctx.ans.ashN as number;
      if (n === 2) once('d2', () => { for (const o of S_b4g_run.opponents(g, me)) { S_b4g_run.dealDamage(g, s.id, s, { player: o.id }, 2); for (const c of S_b4g_run.creaturesOf(g, o.id)) S_b4g_run.dealDamage(g, s.id, s, { card: c }, 2); } });
      if (n === 3) once('m3', () => { S_b4g_run.poolAdd(P, ['R', 'R', 'R', 'R'], s); S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} adds {R}{R}{R}{R}.`); });
      return true;
    }
}

export // Wild-Magic Sorcerer
function h_b4g_run_wildmagic(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const c = S_b4g_run.ev(api); if (!c || c.castFrom !== 'exile') return true;
      const k = 'first'; if (!(k in ctx.ans)) { const key = `wm:${me}`; const W = (g as S_b4g_run.Game & { b4gWm?: Record<number, number> }); W.b4gWm ??= {}; ctx.ans[k] = W.b4gWm[me] !== g.turn; W.b4gWm[me] = g.turn; }
      if (!ctx.ans[k]) return true;
      const n = S_b4g_run.cmc(S_b4g_run.def(c));
      const ck = 'dv'; if (!(ck in ctx.ans)) { const seen: S_b4g_run.Card[] = []; let hit: S_b4g_run.Card | undefined;
        while (P.library.length) { const x = P.library.pop()!; if (!S_b4g_run.isType(x, 'Land') && S_b4g_run.cmc(S_b4g_run.def(x)) < n) { hit = x; P.exile.push(x); break; } seen.push(x); }
        S_b4g_run.shuffle(g, seen); P.library.unshift(...seen); S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} cascades: hits ${hit ? S_b4g_run.nm(hit) : 'nothing'}.`); ctx.ans[ck] = hit ? hit.uid : -1; }
      const hit = P.exile.find(x => x.uid === ctx.ans[ck]);
      const cast = !!hit && S_b4g_run.castNowStep(g, ctx, api.key + ':cast', me, hit, true);
      if (hit && !cast && P.exile.includes(hit)) { P.exile = P.exile.filter(x => x !== hit); P.library.unshift(hit); }
      return true;
    }
}

export // Blast Zone
function h_b4g_run_blastzone(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.locate(g, item.sourceUid)?.c; const n = s ? S_b4g_run.ctr(s, 'charge') : 0;
      once('x', () => { for (const c of S_b4g_run.all(g)) if (!S_b4g_run.isType(c, 'Land') && S_b4g_run.cmc(S_b4g_run.def(c)) === n) S_b4g_run.destroy(g, c); });
      return true;
    }
}

export function h_b4g_run_steamkinMana(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { S_b4g_run.poolAdd(P, ['R', 'R', 'R'], S_b4g_run.src(api)); S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} adds {R}{R}{R}.`); }); return true; }
}

export // Call Forth the Tempest
function h_b4g_run_callforth(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => {
        const sp = (P as typeof P & { b4gMv?: { turn: number; list: { uid: number; mv: number }[] } }).b4gMv;
        const list = sp && sp.turn === g.turn ? sp.list : [];
        const self = item.card?.uid;
        const tot = list.filter(x => x.uid !== self).reduce((a, x) => a + x.mv, 0);
        if (tot <= 0) return;
        for (const o of S_b4g_run.opponents(g, me)) for (const c of S_b4g_run.creaturesOf(g, o.id)) S_b4g_run.dealDamage(g, item.sourceId, item.card, { card: c }, tot);
        S_b4g_run.log(g, `${srcName} deals ${tot} damage to each creature opponents control.`);
      });
      return true;
    }
}

export // Anticausal Vestige
function h_b4g_run_vestige(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('d', () => S_b4g_run.draw(g, me, 1));
      const n = S_b4g_run.landsOf(g, me).length;
      const opts = P.hand.filter(c => S_b4g_run.isPermanentCard(S_b4g_run.def(c)) && S_b4g_run.cmc(S_b4g_run.def(c)) <= n);
      if (!opts.length) return true;
      if (!S_b4g_run.yes(api, ':may', me, `${srcName}: put a permanent card with mana value ${n} or less from your hand onto the battlefield tapped?`)) return true;
      const c = S_b4g_run.pick(api, ':c', me, opts, 1, 1, 'hand', `${srcName}: choose a permanent card.`)[0];
      if (c) once('p', () => S_b4g_run.putFromHand(g, me, c, true));
      return true;
    }
}

export // Hostage Taker
function h_b4g_run_hostage(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const t = S_b4g_run.tgtCard(api); if (!t || !S_b4g_run.findCard(g, t.uid)) return true;
      once('x', () => { S_b4g_run.exileCard(g, t); const l = S_b4g_run.locate(g, t.uid); if (l?.zone === 'exile') { (g.oRing ??= []).push({ uid: t.uid, src: item.sourceUid }); l.c.mayPlay = 1e9; l.c.playBy = me; l.c.anyMana = true; S_b4g_run.log(g, `${S_b4g_run.nm(t)} is exiled until ${srcName} leaves the battlefield.`); } });
      return true;
    }
}

export // Sunbird's Invocation
function h_b4g_run_sunbird(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const c = S_b4g_run.ev(api); if (!c || c.castFrom !== 'hand') return true;
      const x = S_b4g_run.cmc(S_b4g_run.def(c));
      const k = 'top'; if (!(k in ctx.ans)) { const top = P.library.splice(Math.max(0, P.library.length - x), x).reverse(); ctx.ans[k] = top.map(t => t.uid); (ctx.ans as Record<string, unknown>).topCards = top; S_b4g_run.log(g, `${srcName} reveals ${top.map(S_b4g_run.nm).join(', ') || 'nothing'}.`); P.exile.push(...top); }
      const top = P.exile.filter(t => (ctx.ans[k] as number[]).includes(t.uid));
      const opts = top.filter(t => !S_b4g_run.isType(t, 'Land') && S_b4g_run.cmc(S_b4g_run.def(t)) <= x);
      let chosen: S_b4g_run.Card | undefined;
      if (opts.length) { const cs = S_b4g_run.pick(api, ':c', me, opts, 0, 1, 'exile', `${srcName}: you may cast a spell with mana value ${x} or less without paying its mana cost.`); chosen = cs[0]; }
      let cast = false;
      if (chosen) cast = S_b4g_run.castNowStep(g, ctx, api.key + ':cast', me, chosen, true);
      once('rest', () => { const rest = top.filter(t => P.exile.includes(t) && !(cast && t === chosen)); for (const r of rest) P.exile = P.exile.filter(y => y !== r); S_b4g_run.shuffle(g, rest); P.library.unshift(...rest); });
      return true;
    }
}

export // Temur Sabertooth
function h_b4g_run_sabertooth(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const cs = S_b4g_run.creaturesOf(g, me).filter(c => c.uid !== item.sourceUid); if (!cs.length) return true;
      if (!S_b4g_run.yes(api, ':may', me, `${srcName}: return another creature you control to its owner's hand?`)) return true;
      const c = cs.length === 1 ? cs[0] : S_b4g_run.pick(api, ':c', me, cs, 1, 1, 'battlefield', `${srcName}: choose a creature to return.`)[0];
      once('x', () => { if (c && S_b4g_run.findCard(g, c.uid)) { S_b4g_run.moveCard(g, c, 'hand'); const s = S_b4g_run.src(api); if (s) { s.kw = [...new Set([...(s.kw ?? []), 'indestructible'])]; S_b4g_run.layer(g); } } });
      return true;
    }
}

export // Electro
function h_b4g_run_electro(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      let paid = 0;
      for (let x = 20; x >= 1; x--) { if (!S_b4g_run.planPayment(P, { generic: x })) continue; if (!S_b4g_run.yes(api, `:x${x}`, me, `${srcName}: pay {${x}}?`)) continue; paid = x; break; }
      if (!paid) return true;
      const pk = 'paid'; if (!(pk in ctx.ans)) { ctx.ans[pk] = S_b4g_run.pay(g, P, { generic: paid }); }
      if (!ctx.ans[pk]) return true;
      const dk = 'dl'; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; g.pending.push({ controller: me, sourceId: item.sourceId, sourceUid: item.sourceUid, trig: { on: 'x', label: `${srcName} deals ${paid} damage to target player`, effects: [S_b4g_run.S('electroDmg', { n: paid })], tslots: [{ who: 'player', harm: true }] }, event: { player: me } }); }
      return true;
    }
}

export function h_b4g_run_electroDmg(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { const pid = S_b4g_run.tgtPlayer(api); const n = (api.e as { n?: number }).n ?? 0; if (pid !== undefined && n > 0) S_b4g_run.dealDamage(g, item.sourceId, S_b4g_run.locate(g, item.sourceUid)?.c, { player: pid }, n); }); return true; }
}

export // Pollywog Prodigy
function h_b4g_run_pollywog(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const s = S_b4g_run.src(api); const c = S_b4g_run.ev(api); if (!s || !c) return true; if (S_b4g_run.isType(c, 'Creature')) return true; if (S_b4g_run.cmc(S_b4g_run.def(c)) >= S_b4g_run.power(g, s)) return true; once('x', () => S_b4g_run.draw(g, me, 1)); return true; }
}

export function h_b4g_run_gleamTwo(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { const ps = new Set<number>(); for (const i of [0, 1]) { const t = S_b4g_run.tgt(api, i); if (t?.player !== undefined) ps.add(t.player); } for (const pid of ps) S_b4g_run.draw(g, pid, 1); }); return true; }
}

export // Matzalantli
function h_b4g_run_matz(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { const s = S_b4g_run.src(api); if (s && !s.face) { S_b4g_run.flip(s); S_b4g_run.layer(g); S_b4g_run.log(g, `${srcName} transforms into ${S_b4g_run.nm(s)}.`); } }); return true; }
}

export // Halo Fountain
function h_b4g_run_halo1(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => S_b4g_run.createToken(g, me, { name: 'Citizen', p: 1, t: 1, colors: ['G', 'W'], types: ['Creature'], sub: ['Citizen'] })); return true; }
}

export function h_b4g_run_halo2(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => S_b4g_run.draw(g, me, 1)); return true; }
}

export function h_b4g_run_halo3(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => S_b4g_run.winGame(g, me)); return true; }
}

export // Talion
function h_b4g_run_talion(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); const c = S_b4g_run.ev(api); if (!s || !c || !s.chosenType) return true;
      const n = +s.chosenType; const d = S_b4g_run.def(c);
      const hit = S_b4g_run.cmc(d) === n || (d.types.includes('Creature') && ((d.power ?? -1) === n || (d.toughness ?? -1) === n));
      if (!hit) return true;
      once('x', () => { const who = item.event?.player; if (who !== undefined) S_b4g_run.loseLife(g, who, 2); S_b4g_run.draw(g, me, 1); });
      return true;
    }
}

export // Phase 2c (Rain of Riches): the first spell you cast each turn that mana from a Treasure was spent to cast has cascade.
function h_b4g_run_rainCascade(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const c = S_b4g_run.ev(api); if (!c) return true;
      const f = P.p2cTreasFirst; if (!f || f.turn !== g.turn || f.uid !== c.uid) return true;
      const si = g.stack.find(x => x.kind === 'spell' && x.card?.uid === c.uid);
      const n = S_b4g_run.cmc(S_b4g_run.def(c)) + (S_b4g_run.def(c).cost.x ? (si?.x ?? c.x ?? 0) * (typeof S_b4g_run.def(c).cost.x === 'number' ? (S_b4g_run.def(c).cost.x as number) : 1) : 0);
      const ck = 'dv'; if (!(ck in ctx.ans)) { const seen: S_b4g_run.Card[] = []; let hit: S_b4g_run.Card | undefined;
        while (P.library.length) { const x = P.library.pop()!; if (!S_b4g_run.isType(x, 'Land') && S_b4g_run.cmc(S_b4g_run.def(x)) < n) { hit = x; P.exile.push(x); break; } seen.push(x); }
        S_b4g_run.shuffle(g, seen); P.library.unshift(...seen); S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} cascades (Rain of Riches): hits ${hit ? S_b4g_run.nm(hit) : 'nothing'}.`); ctx.ans[ck] = hit ? hit.uid : -1; }
      const hit = P.exile.find(x => x.uid === ctx.ans[ck]);
      const cast = !!hit && S_b4g_run.castNowStep(g, ctx, api.key + ':cast', me, hit, true);
      if (hit && !cast && P.exile.includes(hit)) { P.exile = P.exile.filter(x => x !== hit); P.library.unshift(hit); }
      return true;
    }
}

export // Soul Shatter / Flare of Malice: each opponent sacrifices a creature or planeswalker with the greatest mana value among them.
function h_p3c_run_soulShatter(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        for (const q of S_p3c_run.apnap(g, S_p3c_run.opponents(g, me).map(o => o.id))) {
          const p = g.players[q]; const dk = `p3cDone:${q}`; if (ctx.ans[dk]) continue;
          const cs = p.battlefield.filter(c => S_p3c_run.isType(c, 'Creature') || S_p3c_run.isType(c, 'Planeswalker'));
          if (!cs.length) continue;
          const mv = Math.max(...cs.map(c => S_p3c_run.cmc(S_p3c_run.def(c))));
          const top = cs.filter(c => S_p3c_run.cmc(S_p3c_run.def(c)) === mv);
          let pick = top[0];
          if (top.length > 1) {
            const a = S_p3c_run.askPlayer<number[]>(api, `:s${q}`, { pid: q, kind: 'pick', cards: [...top], min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a creature or planeswalker with the greatest mana value (${mv}) you control.` }, () => S_p3c_run.worst(top, 1).map(c => c.uid));
            pick = top.find(c => c.uid === a[0]) ?? top[0];
          }
          S_p3c_run.log(g, `${p.name} sacrifices ${S_p3c_run.nm(pick)}.`); S_p3c_run.sacrifice(g, pick); ctx.ans[dk] = true;
        }
      });
      return true;
    }
}

export // Painful Quandary: that player loses 5 life unless they discard a card.
function h_p3c_run_painful(api: S_p3c_run.FrcApi, kind: string): boolean {
  const { g, ctx, key, me, P, srcName, once } = api;
{
      once('x', () => {
        const them = ctx.item.event?.player; if (them === undefined) return;
        const p = g.players[them];
        let discarded = false;
        if (p.hand.length) {
          const yes = S_p3c_run.askPlayer<boolean>(api, ':d', { pid: them, kind: 'may', text: `${srcName}: discard a card? If you don't, you lose 5 life.` }, () => p.life <= 10 || S_p3c_run.val(S_p3c_run.worst(p.hand, 1)[0]) <= 2, true);
          if (yes && p.hand.length) {
            let c = S_p3c_run.worst(p.hand, 1)[0];
            if (p.hand.length > 1) {
              const a = S_p3c_run.askPlayer<number[]>(api, ':c', { pid: them, kind: 'pick', cards: [...p.hand], min: 1, max: 1, zone: 'hand', text: `${srcName}: discard a card.` }, () => S_p3c_run.worst(p.hand, 1).map(x => x.uid), true);
              c = p.hand.find(x => x.uid === a[0]) ?? c;
            }
            S_p3c_run.discardCard(g, c); discarded = true;
          }
        }
        if (!discarded) { S_p3c_run.loseLife(g, them, 5); S_p3c_run.log(g, `${p.name} loses 5 life (${srcName}).`); }
      });
      return true;
    }
}

export function h_p4b_run_avatarsWrath(api: S_p4b_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
{
      once('x', () => {
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(x => x?.card !== undefined);
        const keep = t?.card;
        for (const c of S_p4b_run.creaturesOnBf(g)) { if (c.uid === keep) continue; S_p4b_run.p4bAirbend(g, c); }
        ctx.item.awayTo = 'exile';
        (g.p4bHandsOnly ??= []).push(me);
        S_p4b_run.log(g, `Until ${P.name}'s next turn, their opponents can't cast spells from anywhere other than their hands.`);
      });
      return true;
    }
}

export function h_p4b_run_urabraskTransform(api: S_p4b_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
{
      once('x', () => {
        const c = S_p4b_run.findCard(g, ctx.item.sourceUid);
        if (!c || !g.players.some(q => q.battlefield.includes(c))) return;
        const owner = c.owner;
        S_p4b_run.exileCard(g, c);
        const x = g.players[owner].exile.find(y => y.uid === c.uid);
        if (x) S_p4b_run.moveCard(g, x, 'battlefield', { ctl: owner, transformed: !!S_p4b_run.CARDS[x.id]?.back });
      });
      return true;
    }
}

export function h_p4b_run_greatWork3(api: S_p4b_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
{
      once('x', () => {
        P.p4bAnyGyT = g.turn;
        S_p4b_run.log(g, `${P.name} may cast instant and sorcery spells from any graveyard this turn; if a spell cast this way would be put into a graveyard, exile it instead.`);
        const c = S_p4b_run.findCard(g, ctx.item.sourceUid);
        if (!c || !g.players.some(q => q.battlefield.includes(c))) return;
        const owner = c.owner;
        S_p4b_run.exileCard(g, c);
        const x = g.players[owner].exile.find(y => y.uid === c.uid);
        if (x) { S_p4b_run.frontFace(x); S_p4b_run.moveCard(g, x, 'battlefield', { ctl: owner }); }
      });
      return true;
    }
}

export function h_ecc_run_impulsivity(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_ecc_run.tgt(g, ctx);
      if (!c || S_ecc_run.locate(g, c.uid)?.zone !== 'graveyard') return true;
      c.exileAfter = true;
      const cast = S_ecc_run.castNowStep(g, ctx, `${key}:cast`, me, c, true);
      if (!cast) delete c.exileAfter;
      return true;
    }
}

export function h_ecc_run_faeburrowMana(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cols = new Set(P.battlefield.flatMap(c => S_ecc_run.def(c).colors));
      once('m', () => { for (const k of ['W', 'U', 'B', 'R', 'G'] as const) if (cols.has(k)) S_ecc_run.poolAdd(P, k, S_ecc_run.srcOf(g, ctx)); S_ecc_run.log(g, `${P.name} adds ${[...cols].map(k => `{${k}}`).join('') || 'no mana'} (Faeburrow Elder).`); g.lastMana = [...cols]; });
      return true;
    }
}

export function h_ecc_run_hordePlay(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_ecc_run.tgt(g, ctx);
      if (!c || S_ecc_run.locate(g, c.uid)?.zone !== 'graveyard') return true;
      c.mayPlay = g.turn;
      const cast = S_ecc_run.castNowStep(g, ctx, `${key}:cast`, me, c, true);
      if (!cast) delete c.mayPlay;
      return true;
    }
}

export function h_ecc_run_soulstoke(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const cands = P.hand.filter(c => S_ecc_run.isType(c, 'Creature') && S_ecc_run.isTypeOrSub(S_ecc_run.def(c), 'Elemental'));
      if (!cands.length) return true;
      const yes = ask<boolean>(`${key}:may`, { pid: me, kind: 'may', text: `${srcName}: put an Elemental creature card from your hand onto the battlefield?` });
      if (!yes) return true;
      const uid = cands.length === 1 ? cands[0].uid : ask<number[]>(`${key}:c`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'hand', text: `${srcName}: choose an Elemental.` })[0];
      const c = cands.find(x => x.uid === uid);
      if (!c) return true;
      once('s', () => {
        P.hand = P.hand.filter(x => x !== c);
        S_ecc_run.enter(g, c, me, {});
        (c.kw ??= []).push('haste');
        S_ecc_run.addDelayed(g, ctx, { at: 'endStep', label: `sacrifice ${S_ecc_run.nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] });
        S_ecc_run.log(g, `${P.name} puts ${S_ecc_run.nm(c)} onto the battlefield with haste.`);
      });
      return true;
    }
}

export function h_ecc_run_fertileGround(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_ecc_run.srcOf(g, ctx); const ev = S_ecc_run.evC(ctx);
      if (!src || !ev || src.attachedTo !== ev.uid) return true;
      const pid = ev.owner;
      once('f', () => { S_ecc_run.poolAdd(g.players[pid], 'ANY', src); S_ecc_run.log(g, `${g.players[pid].name} adds one mana of any color (Fertile Ground).`); });
      return true;
    }
}

export function h_eoc_run_solarGrant(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('g', () => { P.solarGrantT = g.turn; S_eoc_run.log(g, `${srcName}: the next artifact spell you cast this turn gains sunburst.`); });
      return true;
    }
}

export function h_eoc_run_grantSunburst(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = S_eoc_run.evC(ctx) ?? g.stack.filter(s => s.kind === 'spell' && s.controller === me).slice(-1)[0]?.card;
      if (ev) { ev.gainedSunburst = true; S_eoc_run.log(g, `${S_eoc_run.nm(ev)} gains sunburst.`); }
      return true;
    }
}

export function h_eoc_run_luxBoom(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const n = P.battlefield.filter(c => S_eoc_run.isType(c, 'Artifact') || S_eoc_run.isType(c, 'Creature')).reduce((s, c) => s + S_eoc_run.totalCtrs(c), 0);
      if (n < 30) return true;
      once('d', () => { for (const o of S_eoc_run.opponents(g, me)) S_eoc_run.dealDamage(g, ctx.item.sourceId, S_eoc_run.srcOf(g, ctx), { player: o.id }, 10); S_eoc_run.log(g, `${srcName} deals 10 damage to each opponent.`); });
      return true;
    }
}

export function h_fdc_run_firespitter(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const ev = ctx.item.evCard;
      if (!ev) return true;
      const d = S_fdc_run.def(ev);
      if (d.types.includes('Creature') && !S_fdc_run.isTypeOrSub(d, 'Dragon')) return true;
      once('x', () => { for (const o of S_fdc_run.opponents(g, me)) S_fdc_run.dealDamage(g, ctx.item.sourceId, S_fdc_run.srcOf(g, ctx), { player: o.id }, 1); });
      return true;
    }
}

export function h_fdc_run_havenRet(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_fdc_run.tgt(g, ctx);
      if (!c) return true;
      const ok = S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Dragon') || /ugin/i.test(S_fdc_run.def(c).name);
      if (!ok) return true;
      once('x', () => { S_fdc_run.moveCard(g, c, 'hand'); S_fdc_run.log(g, `${srcName} returns ${S_fdc_run.nm(c)} to ${P.name}'s hand.`); });
      return true;
    }
}

export function h_fdc_run_leylineDie(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const t = ctx.item.targets?.[0];
      once('x', () => {
        let n = 0;
        while (S_fdc_run.pay(g, P, { generic: 0, R: 1 })) n++;
        if (!n) return;
        if (t?.card !== undefined) { const c = S_fdc_run.findCard(g, t.card); if (c) S_fdc_run.dealDamage(g, ctx.item.sourceId, S_fdc_run.srcOf(g, ctx) ?? S_fdc_run.locate(g, ctx.item.sourceUid)?.c, { card: c }, n); }
        else if (t?.player !== undefined) S_fdc_run.dealDamage(g, ctx.item.sourceId, S_fdc_run.srcOf(g, ctx) ?? S_fdc_run.locate(g, ctx.item.sourceUid)?.c, { player: t.player }, n);
        S_fdc_run.log(g, `${srcName} pays {R}×${n} and deals ${n} damage.`);
      });
      return true;
    }
}

export function h_fdc_run_transmuter(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const bounce = S_fdc_run.tgt(g, ctx);
      if (bounce) once('b', () => { S_fdc_run.moveCard(g, bounce, 'hand'); S_fdc_run.log(g, `${P.name} returns ${S_fdc_run.nm(bounce)} to their hand.`); });
      const arts = P.hand.filter(c => S_fdc_run.isType(c, 'Artifact'));
      if (!arts.length) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put an artifact card from your hand onto the battlefield?` })) return true;
      const a = arts.length === 1 ? [arts[0].uid] : ask<number[]>(key + ':a', { pid: me, kind: 'pick', cards: arts, min: 1, max: 1, zone: 'hand', text: `${srcName}: choose an artifact card.` });
      const hit = arts.find(c => c.uid === a[0]);
      if (hit) once('e', () => { S_fdc_run.enter(g, hit, me, {}); S_fdc_run.log(g, `${srcName} puts ${S_fdc_run.nm(hit)} onto the battlefield.`); });
      return true;
    }
}

export function h_fdc_run_monstrousOnslaught(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const x = Math.max(0, ...P.battlefield.filter(c => S_fdc_run.isType(c, 'Creature')).map(c => S_fdc_run.power(g, c)));
        const tgts = (ctx.item.targets ?? []).map(t => t?.card !== undefined ? S_fdc_run.findCard(g, t.card) : undefined).filter((c): c is S_fdc_run.Card => !!c);
        if (!tgts.length || !x) {
          // no pre-chosen targets: deal all to one creature if any, else no-op
          return;
        }
        let left = x;
        for (let i = 0; i < tgts.length; i++) {
          const share = i === tgts.length - 1 ? left : Math.floor(left / (tgts.length - i));
          if (share > 0) S_fdc_run.dealDamage(g, ctx.item.sourceId, undefined, { card: tgts[i] }, share);
          left -= share;
        }
        S_fdc_run.log(g, `${srcName} deals ${x} damage divided among ${tgts.length} creature${tgts.length === 1 ? '' : 's'}.`);
      });
      return true;
    }
}

export function h_fdc_run_orbDragonMana(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const a = ask<string>(key + ':a', { pid: me, kind: 'color', options: ['W', 'U', 'B', 'R', 'G'], text: `${srcName}: first mana.` });
        const b = ask<string>(key + ':b', { pid: me, kind: 'color', options: ['W', 'U', 'B', 'R', 'G'], text: `${srcName}: second mana.` });
        const ca = (a && a.length === 1) ? a : 'R';
        const cb = (b && b.length === 1) ? b : 'R';
        S_fdc_run.poolAdd(P, [ca + '@dragon', cb + '@dragon'], S_fdc_run.srcOf(g, ctx));
        g.lastMana = [ca, cb];
        S_fdc_run.log(g, `${srcName} adds {${ca}}{${cb}} (Dragon only).`);
      });
      return true;
    }
}

export function h_fdc_run_padeemDraw(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const arts = S_fdc_run.allBf(g).filter(c => S_fdc_run.isType(c, 'Artifact'));
      if (!arts.length) return true;
      const mx = Math.max(...arts.map(c => S_fdc_run.cmc(S_fdc_run.def(c))));
      if (!P.battlefield.some(c => S_fdc_run.isType(c, 'Artifact') && S_fdc_run.cmc(S_fdc_run.def(c)) === mx)) return true;
      once('x', () => { S_fdc_run.draw(g, me, 1); });
      return true;
    }
}

export function h_fdc_run_rishkarExp(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const opts = P.hand.filter(c => S_fdc_run.cmc(S_fdc_run.def(c)) <= 5 && !S_fdc_run.isType(c, 'Land') && S_fdc_run.canCast(g, me, c, { omni: true } as never));
      if (!opts.length) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: cast a spell with mana value 5 or less from your hand without paying its mana cost?` })) return true;
      const a = opts.length === 1 ? [opts[0].uid] : ask<number[]>(key + ':c', { pid: me, kind: 'pick', cards: opts, min: 1, max: 1, zone: 'hand', text: `${srcName}: choose a spell.` });
      const hit = opts.find(c => c.uid === a[0]);
      if (hit) { g.castNow = { pid: me, uid: hit.uid, free: true }; }
      return true;
    }
}

export function h_fdc_run_spinerock(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src) return true;
      const dealt = S_fdc_run.opponents(g, me).some(o => o.lostLife >= 7 || (o as { dmgTLife?: number }).dmgTLife === g.turn);
      // fallback: any opponent lost at least 7 life this turn
      const hit7 = S_fdc_run.opponents(g, me).some(o => (o.lostLife ?? 0) >= 7);
      // also check cmd damage / combat: use lostLife as a stand-in; plus a per-turn damage bucket if present
      const ok = hit7 || S_fdc_run.opponents(g, me).some(o => (o as { dmgThisTurn?: number }).dmgThisTurn !== undefined && ((o as { dmgThisTurn?: number }).dmgThisTurn ?? 0) >= 7);
      if (!ok && !dealt) { S_fdc_run.log(g, `${srcName}: no opponent was dealt 7 or more damage this turn.`); return true; }
      const ex = g.players.flatMap(q => q.exile.filter(c => c.exBy === src.uid));
      // hideaway cards may be tagged differently; take face-down exiles linked to this
      const cards = g.players.flatMap(q => q.exile.filter(c => c.exBy === src.uid));
      const c = cards[0] ?? ex[0];
      if (!c) return true;
      c.mayPlay = g.turn; c.playFree = true;
      S_fdc_run.log(g, `${srcName}: ${P.name} may play ${S_fdc_run.nm(c)} without paying its mana cost.`);
      void ok;
      return true;
    }
}

export function h_fic_run_blueMageCast(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = S_fic_run.tgt(g, ctx); if (!c) return true;
      once('bm', () => {
        const loc = S_fic_run.locate(g, c.uid); if (!loc || loc.zone !== 'graveyard') return;
        S_fic_run.exileCard(g, c);
        c.mayFree = g.turn; c.mayPlay = g.turn; (c as S_fic_run.Card & { altCost?: { generic: number } }).altCost = { generic: 3 };
        S_fic_run.log(g, `${P.name} exiles ${S_fic_run.nm(c)} and may cast a copy by paying {3}.`);
        // simpler: allow playing the exiled card itself for {3} this turn (approx of 'cast the copy')
      });
      return true;
    }
}

export function h_fic_run_edgarTools(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('et', () => {
        const mv = Math.max(0, ...P.battlefield.filter(c => S_fic_run.isType(c, 'Artifact')).map(c => S_fic_run.cmc(S_fic_run.def(c))), 0);
        if (src && mv) { src.pp = (src.pp ?? 0) + mv; S_fic_run.log(g, `${srcName} gets +${mv}/+0 until end of turn.`); }
      });
      return true;
    }
}

export function h_fic_run_emetCast(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = S_fic_run.tgt(g, ctx); if (!c) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Cast ${S_fic_run.nm(c)} from your graveyard?` });
      if (yes) once('em', () => { c.mayFree = g.turn; c.mayPlay = g.turn;  S_fic_run.log(g, `${P.name} may cast ${S_fic_run.nm(c)}. If it would go to the graveyard, exile it instead.`); });
      return true;
    }
}

export function h_fic_run_fightRigging(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx);
      const big = P.battlefield.some(c => S_fic_run.isType(c, 'Creature') && S_fic_run.power(g, c) >= 7);
      if (big && src) {
        const ex = g.players.flatMap(p => p.exile.filter(c => c.exBy === src.uid));
        const c = ex[0];
        if (c) {
          const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Play ${S_fic_run.nm(c)} without paying its mana cost?` });
          if (yes) once('fr', () => { c.mayFree = g.turn; c.mayPlay = g.turn; delete c.faceDown; S_fic_run.log(g, `${P.name} may play ${S_fic_run.nm(c)} without paying its mana cost.`); });
        }
      }
      return true;
    }
}

export function h_fic_run_hildiAdventure(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('hi', () => { if (src) { (src as S_fic_run.Card & { advUntil?: number }).advUntil = g.turn + 1; src.mayPlay = g.turn + 1; S_fic_run.log(g, `${P.name} may cast ${srcName} as an Adventure until the end of their next turn.`); } });
      return true;
    }
}

export function h_fic_run_kefkaCast(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('kf', () => {
        const got: S_fic_run.Card[] = [];
        for (const o of S_fic_run.opponents(g, me)) if (o.graveyard.length) {
          const c = o.graveyard[Math.floor(Math.random() * o.graveyard.length)];
          S_fic_run.exileCard(g, c); c.exBy = src?.uid; got.push(c);
        }
        for (const c of got) { c.mayFree = g.turn; c.mayPlay = g.turn; }
        if (got.length) S_fic_run.log(g, `${P.name} may cast ${got.map(S_fic_run.nm).join(', ')} without paying their mana costs.`);
      });
      return true;
    }
}

export function h_fic_run_krileTrace(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = S_fic_run.tgt(g, ctx); const ev = S_fic_run.evC(ctx);
      if (!c || !ev || S_fic_run.cmc(S_fic_run.def(c)) !== S_fic_run.cmc(S_fic_run.def(ev))) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Return ${S_fic_run.nm(c)} to your hand?` });
      if (yes) once('kt', () => { S_fic_run.moveCard(g, c, 'hand'); });
      return true;
    }
}

export function h_fic_run_lifestream(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('ls', () => {
        const x = Math.max(0, ...P.battlefield.filter(c => S_fic_run.isType(c, 'Creature')).map(c => S_fic_run.power(g, c)), 0);
        // "as you cast" — lki would be better; current BF is close
        if (x) S_fic_run.draw(g, me, x);
        const fromExile = ctx.item.card?.castFrom === 'exile';
        if (fromExile && x) { /* gain 2x */ const { gain } = { gain: (n: number) => { P.life += n; S_fic_run.log(g, `${P.name} gains ${n} life.`); } }; gain(2 * x); }
      });
      return true;
    }
}

export function h_fic_run_papalymo(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('pa', () => {
        for (const o of S_fic_run.opponents(g, me)) if (S_fic_run.lifeLostThisTurn(o, g)) {
          const cr = o.battlefield.filter(c => S_fic_run.isType(c, 'Creature'));
          if (!cr.length) continue;
          const mx = Math.max(...cr.map(c => S_fic_run.power(g, c)));
          const cands = cr.filter(c => S_fic_run.power(g, c) === mx);
          const pick = cands.length === 1 ? [cands[0].uid] : ask<number[]>(key + ':' + o.id, { pid: o.id, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a creature with the greatest power.' });
          const c = cands.find(x => pick.includes(x.uid)); if (c) S_fic_run.sacrifice(g, c);
        }
      });
      return true;
    }
}

export function h_fic_run_adaptN(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src) return true;
      const k = n || 3;
      if (!(src.counters?.['+1/+1'])) once('ad', () => S_fic_run.addCounters(g, src, '+1/+1', k));
      return true;
    }
}

export function h_fic_run_stragoLore(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const pid = S_fic_run.tgtPl(ctx) ?? S_fic_run.opponents(g, me)[0]?.id; if (pid === undefined) return true;
      once('sl', () => {
        const o = g.players[pid]; const ex: S_fic_run.Card[] = [];
        while (o.library.length) { const c = o.library.pop()!; o.exile.push(c); ex.push(c); if (S_fic_run.isType(c, 'Instant') || S_fic_run.isType(c, 'Sorcery') || S_fic_run.isType(c, 'Creature')) break; }
        const last = ex[ex.length - 1];
        if (last && (S_fic_run.isType(last, 'Instant') || S_fic_run.isType(last, 'Sorcery') || S_fic_run.isType(last, 'Creature'))) {
          last.mayFree = g.turn; last.mayPlay = g.turn;
          if (S_fic_run.isType(last, 'Creature')) (last as S_fic_run.Card & { stragoHaste?: boolean }).stragoHaste = true;
          S_fic_run.log(g, `${P.name} may cast ${S_fic_run.nm(last)} without paying its mana cost.`);
        }
      });
      return true;
    }
}

export function h_fic_run_valiExile(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('ve', () => {
        for (const p of g.players) if (!p.lost) {
          const cs = p.graveyard.filter(c => S_fic_run.isType(c, 'Instant') || S_fic_run.isType(c, 'Sorcery'));
          if (!cs.length) continue;
          const pick = ask<number[]>(key + ':' + p.id, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'graveyard', text: `Exile an instant or sorcery from ${p.name}'s graveyard.` });
          const c = cs.find(x => pick.includes(x.uid)); if (c) { S_fic_run.exileCard(g, c); c.exBy = src?.uid; }
        }
      });
      return true;
    }
}

export function h_fic_run_valiCast(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (src) once('vc', () => {
        const nLore = S_fic_run.ctr(src, 'lore');
        (P as { ficManaR?: number }).ficManaR = ((P as { ficManaR?: number }).ficManaR ?? 0) + nLore;
        const ex = g.players.flatMap(p => p.exile.filter(c => c.exBy === src.uid && (S_fic_run.isType(c, 'Instant') || S_fic_run.isType(c, 'Sorcery'))));
        if (ex.length) {
          const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: ex, min: 0, max: 1, zone: 'exile', text: 'Cast an exiled instant or sorcery? Mana of any type can be spent.' });
          const c = ex.find(x => pick.includes(x.uid)); if (c) { c.mayPlay = g.turn; (c as S_fic_run.Card & { anyMana?: boolean }).anyMana = true; }
        }
        S_fic_run.log(g, `${P.name} adds {R} for each lore counter (${nLore}).`);
      });
      return true;
    }
}

export function h_fic_run_valeforWings(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('vw', () => {
        for (const o of S_fic_run.opponents(g, me)) {
          const cr = o.battlefield.filter(c => S_fic_run.isType(c, 'Creature')); if (!cr.length) continue;
          const mx = Math.max(...cr.map(c => S_fic_run.cmc(S_fic_run.def(c))));
          const cands = cr.filter(c => S_fic_run.cmc(S_fic_run.def(c)) === mx);
          const pick = cands.length === 1 ? [cands[0].uid] : ask<number[]>(key + ':' + o.id, { pid: o.id, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: 'Choose a creature with the greatest mana value to return to your hand.' });
          const c = cands.find(x => pick.includes(x.uid)); if (c) S_fic_run.moveCard(g, c, 'hand');
        }
      });
      return true;
    }
}

export function h_fic_run_triadMana(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const pid = S_fic_run.tgtPl(ctx); if (pid === undefined) return true;
      once('tr', () => { (g.players[pid] as { ficManaAny?: number }).ficManaAny = ((g.players[pid] as { ficManaAny?: number }).ficManaAny ?? 0) + 1; S_fic_run.log(g, `${g.players[pid].name} adds one mana of any color.`); });
      return true;
    }
}

export function h_fic_run_torrential(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = S_fic_run.tgt(g, ctx); if (!c) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Cast ${S_fic_run.nm(c)} without paying its mana cost?` });
      if (yes) once('to', () => { c.mayFree = g.turn; c.mayPlay = g.turn; S_fic_run.log(g, `${P.name} may cast ${S_fic_run.nm(c)}. If it would go to the graveyard, exile it instead.`); });
      return true;
    }
}

export function h_fic_run_transposeTok(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const fromHand = ctx.item.card?.castFrom === 'hand' || !ctx.item.card?.castFrom;
      if (fromHand) once('tp', () => S_fic_run.createToken(g, me, S_fic_run.WIZARD));
      return true;
    }
}

export function h_fic_run_holyPrevent(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const fromExile = ctx.item.card?.castFrom === 'exile';
      if (fromExile) once('hp', () => { (P as { dmgShield?: boolean }).dmgShield = true; S_fic_run.log(g, `Prevent all damage that would be dealt to ${P.name} this turn.`); });
      return true;
    }
}

export function h_fic_run_uriLook(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = P.library[P.library.length - 1]; if (!c) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Exile ${S_fic_run.nm(c)} face down?` });
      if (yes) once('ul', () => { P.library.pop(); P.exile.push(c); c.faceDown = true; c.exBy = src?.uid; c.fdSeen = [me]; });
      return true;
    }
}

export function h_fic_run_uriPlay(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('up', () => {
        for (const c of P.exile.filter(x => x.exBy === src?.uid)) { c.mayPlay = g.turn; c.faceDown = false; }
        (P as { uriLess?: number }).uriLess = g.turn;
        S_fic_run.log(g, `${P.name} may play cards exiled with ${srcName} this turn. Those spells cost {2} less.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_heraldAmity(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('ha', () => {
        const top = S_soc_leftovers_run.popTop(P, 8); const auras = top.filter(c => S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(c)).includes('Aura') && (S_soc_leftovers_run.def(c).types.includes('Enchantment') || S_soc_leftovers_run.def(c).types.includes('Instant') || true));
        const pick = auras.length ? ask<number[]>(key, { pid: me, kind: 'pick', cards: auras, min: 0, max: 1, zone: 'library', text: 'Cast an Aura from among the exiled cards without paying its mana cost?' }) : [];
        const chosen = auras.find(c => pick.includes(c.uid));
        const rest = top.filter(c => c !== chosen);
        for (const c of top) P.exile.push(c);
        if (chosen) { chosen.mayFree = g.turn; chosen.mayPlay = g.turn; S_soc_leftovers_run.log(g, `${P.name} may cast ${S_soc_leftovers_run.nm(chosen)} without paying its mana cost.`); }
        P.exile = P.exile.filter(c => !rest.includes(c));
        S_soc_leftovers_run.bottomRandom(P, rest);
      });
      return true;
    }
}

export function h_soc_leftovers_run_pearlEar(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); if (!ev) return true;
      const ts = (g.stack.find(s => s.card?.uid === ev.uid)?.targets ?? []).map(t => t?.card !== undefined ? S_soc_leftovers_run.findCard(g, t.card) : undefined);
      if (ts.some(c => c && c.owner === me && (Object.values(c.counters ?? {}).some(n => n > 0) || g.players.some(q => q.battlefield.some(x => x.attachedTo === c.uid && (S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(x)).includes('Equipment') || (S_soc_leftovers_run.subtypes(S_soc_leftovers_run.def(x)).includes('Aura') && x.owner === me)))))))
        once('pe', () => { S_soc_leftovers_run.draw(g, me, 1); S_soc_leftovers_run.log(g, `${P.name} draws a card (Pearl-Ear).`); });
      return true;
    }
}

export function h_soc_leftovers_run_arcaneLighthouse(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('al', () => {
        (P as S_soc_leftovers_run.Player & { lighthouseT?: number }).lighthouseT = g.turn;
        for (const q of S_soc_leftovers_run.opponents(g, me)) for (const c of q.battlefield) if (S_soc_leftovers_run.isType(c, 'Creature')) {
          c.skw = (c.skw ?? []).filter(k => k !== 'hexproof' && k !== 'shroud');
          (c as S_soc_leftovers_run.Card & { noHexShroud?: number }).noHexShroud = g.turn;
        }
        S_soc_leftovers_run.log(g, `Creatures opponents control lose hexproof and shroud until end of turn.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_studyHall(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); if (!ev) return true;
      const n = P.casts[ev.id] ?? 0;
      once('sh', () => { /* scry n is handled loosely: look n */ S_soc_leftovers_run.log(g, `${P.name} scries ${n} (Study Hall).`); });
      return true;
    }
}

export function h_soc_leftovers_run_abstractPerf(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('ap', () => {
        const a = S_soc_leftovers_run.popTop(P, 4); const b = S_soc_leftovers_run.popTop(P, 4);
        for (const c of a) { c.faceDown = true; c.fdSeen = []; P.exile.push(c); }
        for (const c of b) P.exile.push(c);
        const opp = S_soc_leftovers_run.opponents(g, me)[0];
        const pile = opp ? ask<boolean>(key, { pid: opp.id, kind: 'may', text: 'Choose the face-up pile for the graveyard? (No = face-down pile.)' }) : true;
        const gy = pile ? b : a; const other = pile ? a : b;
        for (const c of other) c.fdSeen = [...new Set([...(c.fdSeen ?? []), me])]; // 'look at the cards in the other pile'
        for (const c of gy) { P.exile = P.exile.filter(x => x !== c); delete c.faceDown; S_soc_leftovers_run.putInGy(g, c, 'exile'); }
        const spells = other.filter(c => !S_soc_leftovers_run.isType(c, 'Land'));
        const pick = spells.length ? ask<number[]>(key + ':cast', { pid: me, kind: 'pick', cards: spells, min: 0, max: 1, zone: 'exile', text: 'Cast a spell from the other pile without paying its mana cost?' }) : [];
        const chosen = spells.find(c => pick.includes(c.uid));
        for (const c of other) { P.exile = P.exile.filter(x => x !== c); delete c.faceDown; if (c === chosen) { c.mayFree = g.turn; c.mayPlay = g.turn; P.exile.push(c); } else P.hand.push(c); }
      });
      return true;
    }
}

export function h_soc_leftovers_run_renegadeBull(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const c = S_soc_leftovers_run.tgt(g, ctx); if (!c || S_soc_leftovers_run.locate(g, c.uid)?.zone !== 'graveyard') return true;
      once('rb', () => {
        S_soc_leftovers_run.moveCard(g, c, 'exile');
        c.mayFree = g.turn; c.mayPlay = g.turn;
        S_soc_leftovers_run.log(g, `${P.name} exiles ${S_soc_leftovers_run.nm(c)} and may cast a copy without paying its mana cost.`);
        // Represent the copy as may-cast the exiled card free this turn (close).
      });
      return true;
    }
}

export function h_soc_leftovers_run_thunderclap(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const n = P.commanderCasts || 0;
      once('tc', () => { for (let i = 0; i < n; i++) (g.nextIS ??= []).push({ pid: me, turn: g.turn, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid }); S_soc_leftovers_run.log(g, `The next instant or sorcery ${P.name} casts this turn is copied ${n} time(s).`); });
      return true;
    }
}

export function h_soc_leftovers_run_manaform(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const x = ctx.item.event?.spent ?? S_soc_leftovers_run.evC(ctx)?.x ?? 1;
      once('mf', () => {
        const tok = S_soc_leftovers_run.createToken(g, me, { name: 'Dragon Illusion', p: x, t: x, colors: ['R'], types: ['Creature'], sub: ['Dragon', 'Illusion'], kws: ['flying', 'haste'] });
        S_soc_leftovers_run.delayExileCreated(g, ctx, me, [tok]);
        S_soc_leftovers_run.log(g, `${P.name} creates a ${x}/${x} Dragon Illusion.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_plargg(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('pl', () => {
        const found: S_soc_leftovers_run.Card[] = [];
        for (const q of S_soc_leftovers_run.alive(g)) {
          while (q.library.length) { const c = q.library.pop()!; q.exile.push(c); if (!S_soc_leftovers_run.isType(c, 'Land')) { found.push(c); break; } }
        }
        const opp = S_soc_leftovers_run.opponents(g, me)[0];
        let taken: S_soc_leftovers_run.Card | undefined;
        if (opp && found.length) {
          const a = ask<number[]>(key, { pid: opp.id, kind: 'pick', cards: found, min: 1, max: 1, zone: 'exile', text: 'Choose a nonland card exiled this way.' });
          taken = found.find(c => a.includes(c.uid));
        }
        const rest = found.filter(c => c !== taken);
        for (const c of rest.slice(0, 2)) { c.mayFree = g.turn; c.mayPlay = g.turn; }
        S_soc_leftovers_run.log(g, `${P.name} may cast up to two of the other exiled cards.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_rousingRefrain(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const opp = ctx.item.targets?.[0]?.player; if (opp === undefined) return true;
      once('rrf', () => {
        const n = g.players[opp].hand.length;
        for (let i = 0; i < n; i++) S_soc_leftovers_run.poolAdd(P, 'R', ctx.item.card ?? src); (P as S_soc_leftovers_run.Player & { manaPersist?: number }).manaPersist = g.turn;
        const c = ctx.item.card ?? src;
        if (c) { const loc = S_soc_leftovers_run.locate(g, c.uid); if (loc) { S_soc_leftovers_run.moveCard(g, c, 'exile'); S_soc_leftovers_run.addCounters(g, c, 'time', 3); } }
        S_soc_leftovers_run.log(g, `${P.name} adds ${n} {R}. Rousing Refrain is exiled with three time counters.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_surgeVictory(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const c = S_soc_leftovers_run.tgt(g, ctx); if (!c) return true;
      once('sv', () => {
        if (S_soc_leftovers_run.locate(g, c.uid)?.zone === 'graveyard') S_soc_leftovers_run.moveCard(g, c, 'exile');
        const x = S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c));
        for (const cr of P.battlefield) if (S_soc_leftovers_run.isType(cr, 'Creature')) cr.pp += x;
        S_soc_leftovers_run.log(g, `Creatures ${P.name} controls get +${x}/+0.`);
        (g.watch ??= []).push({ ev: 'combatDamagePlayer', pl: me, turn: g.turn, until: 'eot', by: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, effects: [{ op: 'script', kind: 'surgeCopy', n: c.uid } as S_soc_leftovers_run.Effect], label: 'copy the exiled card' } as never);
      });
      return true;
    }
}

export function h_soc_leftovers_run_surgeCopy(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const uid = typeof e.n === 'number' ? e.n : 0;
      const c = S_soc_leftovers_run.locate(g, uid)?.c; if (c) { c.mayFree = g.turn; c.mayPlay = g.turn; S_soc_leftovers_run.log(g, `${P.name} may cast a copy of ${S_soc_leftovers_run.nm(c)} without paying its mana cost.`); }
      return true;
    }
}

export function h_soc_leftovers_run_volcTorrent(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const x = P.spells?.turn === g.turn ? P.spells.n : 0;
      once('vt', () => {
        for (const o of S_soc_leftovers_run.opponents(g, me)) for (const c of [...o.battlefield]) if (S_soc_leftovers_run.isType(c, 'Creature') || S_soc_leftovers_run.isType(c, 'Planeswalker')) S_soc_leftovers_run.dealDamage(g, ctx.item.sourceId, src, { card: c }, x);
        S_soc_leftovers_run.log(g, `Volcanic Torrent deals ${x} damage to each creature and planeswalker opponents control.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_cullingRitual(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('cr', () => {
        let n = 0;
        for (const q of g.players) for (const c of [...q.battlefield]) if (!S_soc_leftovers_run.isType(c, 'Land') && S_soc_leftovers_run.cmc(S_soc_leftovers_run.def(c)) <= 2) { S_soc_leftovers_run.moveCard(g, c, 'graveyard'); n++; }
        const col = ask<string>(key, { pid: me, kind: 'color', options: ['B', 'G'], text: `Add ${n} mana of {B} or {G}.` });
        for (let i = 0; i < n; i++) S_soc_leftovers_run.poolAdd(P, col === 'G' ? 'G' : 'B', ctx.item.card ?? src);
      });
      return true;
    }
}

export function h_soc_leftovers_run_plumbForbidden(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const n = S_soc_leftovers_run.evX(ctx);
      const spell = ctx.item.card;
      if (spell && n > 0) { once('pfb', () => { for (let i = 0; i < n; i++) S_soc_leftovers_run.copySpell(g, api, spell.uid, me, false); }); S_soc_leftovers_run.twinPlus(g, api.ctx, spell.uid, me); }
      return true;
    }
}

export function h_soc_leftovers_run_quintoCast(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('qc', () => {
        const ex = g.players.flatMap(q => q.exile.filter(c => c.exBy === ctx.item.sourceUid));
        if (!ex.length) return;
        const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: ex, min: 0, max: 1, zone: 'exile', text: 'You may cast a card exiled with Quintorius without paying its mana cost this turn.' });
        const c = ex.find(x => a.includes(x.uid));
        if (c) { c.mayFree = g.turn; c.mayPlay = g.turn; }
      });
      return true;
    }
}

export function h_soc_leftovers_run_latticeFrac(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const n = src ? S_soc_leftovers_run.ctr(src, 'study') : 0;
      once('lf', () => { const tok = S_soc_leftovers_run.createToken(g, me, S_soc_leftovers_run.FRACTAL); if (n) S_soc_leftovers_run.addCounters(g, tok, '+1/+1', n); });
      return true;
    }
}

export function h_soc_leftovers_run_nevX(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const x = S_soc_leftovers_run.evC(ctx)?.x ?? S_soc_leftovers_run.evX(ctx);
      if (src && x) once('nv', () => { S_soc_leftovers_run.addCounters(g, src, '+1/+1', x); });
      return true;
    }
}

export function h_soc_leftovers_run_brassNext(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('bn', () => { (g.nextIS ??= []).push({ pid: me, turn: g.turn, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid }); (P as S_soc_leftovers_run.Player & { brassX?: number }).brassX = g.turn; S_soc_leftovers_run.log(g, `When you next cast a spell with {X} this turn, draw a card and gain half X life.`); });
      return true;
    }
}

export function h_soc_leftovers_run_unboundDbl(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx);
      if (ev && (ev.x ?? 0) > 0 && S_soc_leftovers_run.isPermanentCard(S_soc_leftovers_run.def(ev))) once('ud', () => { ev.x = (ev.x ?? 0) * 2; const it = g.stack.find(s => s.card?.uid === ev.uid); if (it) it.x = ev.x; S_soc_leftovers_run.log(g, `Unbound Flourishing doubles X to ${ev.x}.`); });
      return true;
    }
}

export function h_soc_leftovers_run_unboundCopy(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); if (ev) { S_soc_leftovers_run.copySpell(g, api, ev.uid, me); S_soc_leftovers_run.twinPlus(g, api.ctx, ev.uid, me); }
      return true;
    }
}

export function h_soc_leftovers_run_hydroid(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const x = S_soc_leftovers_run.evX(ctx) || (ctx.item.card?.x ?? 0);
      const life = Math.floor(x / 2); const cards = Math.floor(x / 2);
      once('hk', () => { P.life += life; P.gained += life; if (cards) S_soc_leftovers_run.draw(g, me, cards); S_soc_leftovers_run.log(g, `${P.name} gains ${life} life and draws ${cards} cards.`); });
      return true;
    }
}

export function h_soc_leftovers_run_alchemistFlash(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('af', () => { P.flashAll = g.turn; S_soc_leftovers_run.log(g, `${P.name} may cast spells as though they had flash this turn.`); });
      return true;
    }
}

export function h_frc_filterMana(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const opts = (e.text ?? '').split('|').map(s => s.toUpperCase());
      const pick = opts.length === 1 ? opts[0] : ask<string>(key, { pid: me, kind: 'color', options: opts, text: `${srcName}: add one — ${opts.join(', ')}.` });
      once('m', () => { for (const s of [...pick.matchAll(/\{([WUBRG])\}/g)].map(m => m[1])) S_frc.poolAdd(P, s, S_frc.locate(g, ctx.item.sourceUid)?.c); S_frc.log(g, `${P.name} adds ${pick}.`); });
      return true;
    }
}

export function h_frc_urAttack(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const n = P.battlefield.filter(c => c.attacking !== undefined && S_frc.isTypeOrSub(S_frc.def(c), 'Sphinx')).length; if (!n) return true;
      const piles = S_frc.held(g, key, () => g.players.filter(q => !q.lost).map(q => { const k = Math.min(S_frc.millCount(g, q.id, n), q.library.length); const cards = q.library.splice(q.library.length - k, k); for (const c of cards) S_frc.putInGy(g, c, 'library'); S_frc.log(g, `${q.name} mills ${cards.map(c => S_frc.def(c).name).join(', ') || 'nothing'}.`); return cards; }));
      g.players.filter(q => !q.lost).forEach((q, i) => {
        const cards = (piles[i] ?? []).filter(c => q.graveyard.includes(c) && !S_frc.isType(c, 'Land')); if (!cards.length) return;
        const u = cards.length === 1 && !P.human ? [cards[0].uid] : ask<number[]>(`${key}:p${q.id}`, { pid: me, kind: 'pick', cards, min: 0, max: 1, zone: 'graveyard', text: `${srcName}: you may cast a card ${q.name} milled this way without paying its mana cost.` });
        const c = cards.find(x => x.uid === u[0]); if (!c) return;
        c.mayPlay = g.turn; S_frc.castNowStep(g, ctx, `${key}:c${q.id}`, me, c, true);
      });
      return true;
    }
}

export function h_frc_shark(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const x = e.text === 'cycle' ? (ctx.item.event?.amount ?? ctx.item.evCard?.x ?? 0) : (ctx.item.evCard ? S_frc.spellMv(ctx.item.evCard) : 0);
      once('s', () => { S_frc.createToken(g, me, S_frc.SHARK(x)); S_frc.log(g, `${P.name} creates a ${x}/${x} Shark token.`); });
      return true;
    }
}

export function h_trek_troi(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const oppId = S_trek.tPlayer(g, ctx, 0);
      if (oppId === undefined || g.active !== oppId) return true;
      const o = g.players[oppId];
      const cands = o.hand.filter(c => !S_trek.isType(c, 'Land') && (S_trek.canCast(g, oppId, c, { free: true }) || (g.castNow, false) || true));
      // Offer any nonland they could theoretically try; castNowStep checks canCast.
      const spells = o.hand.filter(c => !S_trek.isType(c, 'Land'));
      if (!spells.length) { S_trek.draw(g, me, 1); return true; }
      const a = ask<number[]>(key, { pid: oppId, kind: 'pick', cards: spells, min: 0, max: 1, zone: 'hand', text: `${srcName}: you may cast a spell from your hand without paying its mana cost.` });
      const c = spells.find(x => x.uid === a[0]);
      if (!c) { S_trek.draw(g, me, 1); return true; }
      const cast = S_trek.castNowStep(g, ctx, key + ':cast', oppId, c, true);
      if (cast) S_trek.copyStackSpell(g, ctx, api, c.uid);
      else S_trek.draw(g, me, 1);
      return true;
    }
}

export function h_trek_extraC(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const mana = ctx.item.event?.mana ?? g.lastMana ?? [];
      if (mana.some(s => s.split('@')[0] === 'C')) {
        once('c', () => { S_trek.poolAdd(P, 'C', src); S_trek.log(g, `${P.name} adds {C} (Forsaken Monument).`); });
      }
      return true;
    }
}

export function h_trek_uhura(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const oppId = S_trek.tPlayer(g, ctx, 0); if (oppId === undefined) return true;
      const o = g.players[oppId];
      const x = S_trek.uniqLands(g, me);
      const n = Math.min(x, o.library.length);
      const exiled: S_trek.Card[] = [];
      once('e', () => {
        for (let i = 0; i < n; i++) { const c = o.library.pop(); if (c) { o.exile.push(c); c.exBy = ctx.item.sourceUid; exiled.push(c); } }
        ctx.ans[`${key}:ids`] = exiled.map(c => c.uid);
        if (exiled.length) S_trek.log(g, `${o.name} exiles ${exiled.map(S_trek.nm).join(', ')}.`);
      });
      const ids = (ctx.ans[`${key}:ids`] as number[]) ?? [];
      const inst = ids.map(u => o.exile.find(c => c.uid === u)).filter((c): c is S_trek.Card => !!c && (S_trek.isType(c, 'Instant') || S_trek.isType(c, 'Sorcery')));
      if (inst.length) {
        const a = ask<number[]>(key + ':cast', { pid: me, kind: 'pick', cards: inst, min: 0, max: 1, zone: 'exile', text: `${srcName}: you may cast an instant or sorcery spell from among the exiled cards without paying its mana cost.` });
        const c = inst.find(x => x.uid === a[0]);
        if (c) S_trek.castNowStep(g, ctx, key + ':now', me, c, true);
      }
      once('b', () => {
        const rest = ids.map(u => o.exile.find(c => c.uid === u)).filter((c): c is S_trek.Card => !!c);
        for (const c of rest) { o.exile = o.exile.filter(x => x !== c); delete c.exBy; }
        S_trek.bottomRandom(g, o, rest);
      });
      return true;
    }
}

export function h_trek_mosswort(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const total = P.battlefield.filter(c => S_trek.isType(c, 'Creature')).reduce((s, c) => s + S_trek.power(g, c), 0);
      if (total < 10) { S_trek.log(g, `Creatures ${P.name} controls have total power ${total} (need 10).`); return true; }
      const c = P.exile.find(x => x.exBy === ctx.item.sourceUid);
      if (!c) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: play ${S_trek.nm(c)} without paying its mana cost?` });
      if (!yes) return true;
      if (S_trek.isType(c, 'Land')) {
        once('l', () => { P.exile = P.exile.filter(x => x !== c); delete c.exBy; S_trek.enter(g, c, me, {}); });
      } else {
        c.playFree = true; c.mayPlay = g.turn; c.playBy = me;
        const cast = S_trek.castNowStep(g, ctx, key + ':cast', me, c, true);
        if (!cast) { delete c.playFree; delete c.mayPlay; delete c.playBy; }
      }
      return true;
    }
}

export function h_trek_qonosMana(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const col = S_trek.asColor(ask<string>(key, { pid: me, kind: 'color', options: S_trek.COLORS, text: 'Add one mana of any color. It lasts until end of turn.' }));
      once('m', () => { S_trek.poolAdd(P, `${col}@keep`, src); P.keepT = g.turn; S_trek.log(g, `${P.name} adds {${col}} (doesn't empty as steps and phases end).`); });
      return true;
    }
}

export function h_trek_queenDiamond(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const n = src ? (src.counters?.charge ?? 0) : 0;
      const col = S_trek.asColor(ask<string>(key, { pid: me, kind: 'color', options: S_trek.COLORS, text: `Choose a color. Add ${n} mana of that color, usable only to cast your commander.` }));
      once('m', () => { for (let i = 0; i < n; i++) S_trek.poolAdd(P, `${col}@commander:`, src); if (n) S_trek.log(g, `${P.name} adds ${n} {${col}} (spend only to cast your commander).`); });
      return true;
    }
}

export function h_trek_voxUndaunted(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      once('v', () => { P.voxUndaunted = g.turn; S_trek.log(g, `The next artifact creature spell and the next spacecraft spell ${P.name} casts this turn have undaunted.`); });
      return true;
    }
}

export function h_soc_echo(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const cost = src ? S_soc.def(src).echo : undefined;
      if (!src || !cost) return true;
      const can = !!S_soc.planPayment(P, cost);
      const payIt = can && ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: pay its echo cost? If you don't, sacrifice it.` });
      once('echo', () => {
        if (payIt && S_soc.pay(g, P, cost)) S_soc.log(g, `${P.name} pays the echo cost of ${S_soc.nm(src)}.`);
        else { S_soc.log(g, `${P.name} doesn't pay echo and sacrifices ${S_soc.nm(src)}.`); S_soc.sacrifice(g, src); }
      });
      return true;
    }
}

export function h_soc_channel(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      once('ch', () => { P.channel = g.turn; S_soc.log(g, `${P.name} may pay 1 life to add {C} any time they could activate a mana ability this turn.`); });
      return true;
    }
}

export function h_soc_roothaElem(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const x = P.isMaxMv ?? 0;
      if (x <= 0) return true;
      once('re', () => { S_soc.createToken(g, me, { name: 'Elemental', p: x, t: x, colors: ['U', 'R'], types: ['Creature'], sub: ['Elemental'], kws: ['flying', 'haste'] }); S_soc.log(g, `${P.name} creates a ${x}/${x} Elemental.`); });
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "flashTurn": h_b3_run_flashTurn,
  "exileStack": h_b3_run_exileStack,
  "talonPut": h_b3_run_talonPut,
  "tibalt": h_b3_run_tibalt,
  "impsLife": h_b3_run_impsLife,
  "windbrisk": h_b3_run_windbrisk,
  "mockingbird": h_b3_run_mockingbird,
  "flare": h_b3_run_flare,
  "isochronEtb": h_b3_run_isochronEtb,
  "isochronCast": h_b3_run_isochronCast,
  "buster": h_b3_run_buster,
  "rangerCaptain": h_b3_run_rangerCaptain,
  "etali": h_b3_run_etali,
  "mizzix": h_b3_run_mizzix,
  "mizzixAll": h_b3_run_mizzixAll,
  "beseech": h_b3_run_beseech,
  "grim": h_b3_run_grim,
  "archway": h_b3_run_archway,
  "approach": h_b3_run_approach,
  "led": h_b3_run_led,
});
registerHandlers('b4-run', {
  "grantFb": h_b4_run_grantFb,
  "chainer": h_b4_run_chainer,
  "chainerHaste": h_b4_run_chainerHaste,
  "addProduced": h_b4_run_addProduced_lensAdd,
  "lensAdd": h_b4_run_addProduced_lensAdd,
  "vorinclexLock": h_b4_run_vorinclexLock,
  "viviMana": h_b4_run_viviMana,
  "comboMana": h_b4_run_comboMana,
  "havensMana": h_b4_run_havensMana,
  "codsworthAttach": h_b4_run_codsworthAttach,
  "carpet": h_b4_run_carpet,
  "orreryDraw": h_b4_run_orreryDraw,
  "ventmaw": h_b4_run_ventmaw,
  "avenPlot": h_b4_run_avenPlot,
});
registerHandlers('b4e-run', {
  "mirrorEntity": h_b4e_run_mirrorEntity,
  "destinySpinner": h_b4e_run_destinySpinner,
});
registerHandlers('b4f-run', {
  "kozilekCast": h_b4f_run_kozilekCast,
  "kodama": h_b4f_run_kodama,
  "bahamut4": h_b4f_run_bahamut4,
  "liberator": h_b4f_run_liberator,
  "vexing": h_b4f_run_vexing,
  "stubbornPick": h_b4f_run_stubbornPick,
  "blast": h_b4f_run_blast,
  "electro": h_b4f_run_electro,
  "spellskite": h_b4f_run_spellskite,
  "mountDoom": h_b4f_run_mountDoom,
  "kozilekCounter": h_b4f_run_kozilekCounter,
  "ghostly": h_b4f_run_ghostly,
});
registerHandlers('b4g-run', {
  "malcolm": h_b4g_run_malcolm,
  "ashling": h_b4g_run_ashling,
  "wildmagic": h_b4g_run_wildmagic,
  "blastzone": h_b4g_run_blastzone,
  "steamkinMana": h_b4g_run_steamkinMana,
  "callforth": h_b4g_run_callforth,
  "vestige": h_b4g_run_vestige,
  "hostage": h_b4g_run_hostage,
  "sunbird": h_b4g_run_sunbird,
  "sabertooth": h_b4g_run_sabertooth,
  "electro": h_b4g_run_electro,
  "electroDmg": h_b4g_run_electroDmg,
  "pollywog": h_b4g_run_pollywog,
  "gleamTwo": h_b4g_run_gleamTwo,
  "matz": h_b4g_run_matz,
  "halo1": h_b4g_run_halo1,
  "halo2": h_b4g_run_halo2,
  "halo3": h_b4g_run_halo3,
  "talion": h_b4g_run_talion,
  "rainCascade": h_b4g_run_rainCascade,
});
registerHandlers('p3c-run', {
  "soulShatter": h_p3c_run_soulShatter,
  "painful": h_p3c_run_painful,
});
registerHandlers('p4b-run', {
  "avatarsWrath": h_p4b_run_avatarsWrath,
  "urabraskTransform": h_p4b_run_urabraskTransform,
  "greatWork3": h_p4b_run_greatWork3,
});
registerHandlers('ecc-run', {
  "impulsivity": h_ecc_run_impulsivity,
  "faeburrowMana": h_ecc_run_faeburrowMana,
  "hordePlay": h_ecc_run_hordePlay,
  "soulstoke": h_ecc_run_soulstoke,
  "fertileGround": h_ecc_run_fertileGround,
});
registerHandlers('eoc-run', {
  "solarGrant": h_eoc_run_solarGrant,
  "grantSunburst": h_eoc_run_grantSunburst,
  "luxBoom": h_eoc_run_luxBoom,
});
registerHandlers('fdc-run', {
  "firespitter": h_fdc_run_firespitter,
  "havenRet": h_fdc_run_havenRet,
  "leylineDie": h_fdc_run_leylineDie,
  "transmuter": h_fdc_run_transmuter,
  "monstrousOnslaught": h_fdc_run_monstrousOnslaught,
  "orbDragonMana": h_fdc_run_orbDragonMana,
  "padeemDraw": h_fdc_run_padeemDraw,
  "rishkarExp": h_fdc_run_rishkarExp,
  "spinerock": h_fdc_run_spinerock,
});
registerHandlers('fic-run', {
  "blueMageCast": h_fic_run_blueMageCast,
  "edgarTools": h_fic_run_edgarTools,
  "emetCast": h_fic_run_emetCast,
  "fightRigging": h_fic_run_fightRigging,
  "hildiAdventure": h_fic_run_hildiAdventure,
  "kefkaCast": h_fic_run_kefkaCast,
  "krileTrace": h_fic_run_krileTrace,
  "lifestream": h_fic_run_lifestream,
  "papalymo": h_fic_run_papalymo,
  "adaptN": h_fic_run_adaptN,
  "stragoLore": h_fic_run_stragoLore,
  "valiExile": h_fic_run_valiExile,
  "valiCast": h_fic_run_valiCast,
  "valeforWings": h_fic_run_valeforWings,
  "triadMana": h_fic_run_triadMana,
  "torrential": h_fic_run_torrential,
  "transposeTok": h_fic_run_transposeTok,
  "holyPrevent": h_fic_run_holyPrevent,
  "uriLook": h_fic_run_uriLook,
  "uriPlay": h_fic_run_uriPlay,
});
registerHandlers('soc-leftovers-run', {
  "heraldAmity": h_soc_leftovers_run_heraldAmity,
  "pearlEar": h_soc_leftovers_run_pearlEar,
  "arcaneLighthouse": h_soc_leftovers_run_arcaneLighthouse,
  "studyHall": h_soc_leftovers_run_studyHall,
  "abstractPerf": h_soc_leftovers_run_abstractPerf,
  "renegadeBull": h_soc_leftovers_run_renegadeBull,
  "thunderclap": h_soc_leftovers_run_thunderclap,
  "manaform": h_soc_leftovers_run_manaform,
  "plargg": h_soc_leftovers_run_plargg,
  "rousingRefrain": h_soc_leftovers_run_rousingRefrain,
  "surgeVictory": h_soc_leftovers_run_surgeVictory,
  "surgeCopy": h_soc_leftovers_run_surgeCopy,
  "volcTorrent": h_soc_leftovers_run_volcTorrent,
  "cullingRitual": h_soc_leftovers_run_cullingRitual,
  "plumbForbidden": h_soc_leftovers_run_plumbForbidden,
  "quintoCast": h_soc_leftovers_run_quintoCast,
  "latticeFrac": h_soc_leftovers_run_latticeFrac,
  "nevX": h_soc_leftovers_run_nevX,
  "brassNext": h_soc_leftovers_run_brassNext,
  "unboundDbl": h_soc_leftovers_run_unboundDbl,
  "unboundCopy": h_soc_leftovers_run_unboundCopy,
  "hydroid": h_soc_leftovers_run_hydroid,
  "alchemistFlash": h_soc_leftovers_run_alchemistFlash,
});
registerHandlers('frc', {
  "filterMana": h_frc_filterMana,
  "urAttack": h_frc_urAttack,
  "shark": h_frc_shark,
});
registerHandlers('trek', {
  "troi": h_trek_troi,
  "extraC": h_trek_extraC,
  "uhura": h_trek_uhura,
  "mosswort": h_trek_mosswort,
  "qonosMana": h_trek_qonosMana,
  "queenDiamond": h_trek_queenDiamond,
  "voxUndaunted": h_trek_voxUndaunted,
});
registerHandlers('soc', {
  "echo": h_soc_echo,
  "channel": h_soc_channel,
  "roothaElem": h_soc_roothaElem,
});
