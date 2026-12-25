/** Hand-written card scripts and runtime bodies grouped by mechanic: combat (engine cleanup Phase 5a).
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
import * as S_b4d_run from './support/b4d-run';
import * as S_b4e_run from './support/b4e-run';
import * as S_b4f_run from './support/b4f-run';
import * as S_b4g_run from './support/b4g-run';
import * as S_p3d_run from './support/p3d-run';
import * as S_ecc_run from './support/ecc-run';
import * as S_eoc_run from './support/eoc-run';
import * as S_fdc_run from './support/fdc-run';
import * as S_fic_run from './support/fic-run';
import * as S_soc_leftovers_run from './support/soc-leftovers-run';
import * as S_frc from './support/frc';
import * as S_trek from './support/trek';
import * as S_soc from './support/soc';

export const SCRIPTS_COMBAT: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (55 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  'Taunt from the Rampart': { "goad all creatures your opponents control. until your next turn, those creatures can't block": d => D_scripts.spell(d, [{ op: 'goad', who: { all: D_scripts.OPP_CREATURES } }, { op: 'grant', who: { all: D_scripts.OPP_CREATURES }, kw: ['_cantblock'], until: 'yourNext' }]) },
  'The Wasp, Winsome Avenger': { 'whenever ~ attacks, tap target creature defending player controls': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'tap', who: 't0' }], { subj: 'self', label: 'tap target creature defending player controls', tslots: [{ who: 'perm', f: { types: ['Creature'], defP: true }, harm: true }] })) },
  'Everett K. Ross, Hapless Attaché': { 'whenever an opponent attacks you with two or more creatures, draw a card': d => D_scripts.trig(d, D_scripts.T('youAttack', [{ op: 'draw', n: 1 }], { pl: 'notyou', ifc: { k: 'atkMeGE', n: 2 }, label: 'draw a card' })) },
  'Kang Dynasty': {
    'i, ii — for each opponent, tap up to one target creature that player controls. goad those creatures. until your next turn, whenever any of those creatures deals combat damage to a player, draw a card': d => D_scripts.chapter(d, [1, 2], [{ op: 'tap', who: 'tr:0-2' }, { op: 'goad', who: 'tr:0-2' }, { op: 'watch', who: 'tr:0-2', kind: 'combatDamagePlayer', until: 'yourNext', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], D_scripts.eachOpp({ types: ['Creature'] })),
    "iii — target creature you control gets +1/+1 until end of turn for each card in your hand and can't be blocked this turn": d => D_scripts.chapter(d, [3], [{ op: 'pump', who: 't0', n: { cards: 'hand', pl: 'you' }, m: { cards: 'hand', pl: 'you' } }, { op: 'grant', who: 't0', kw: ['_unblockable'] }], [{ who: 'perm', f: D_scripts.YOUR_CREATURES }]),
  },
  'Killmonger, Ruthless Usurper': { 'whenever ~ attacks, ~ gets +1/+0 until end of turn for each artifact defending player controls': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'pump', who: 'self', n: { count: { types: ['Artifact'] }, pl: 'def' }, m: 0 }], { subj: 'self', label: '+1/+0 per artifact defending player controls' })) },
  'Storm, Queen of Wakanda': { "whenever ~ attacks, until end of turn, another target attacking creature gains flying and gets +x/+0, where x is ~'s power": d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'grant', who: 't0', kw: ['flying'] }, { op: 'pump', who: 't0', n: { pow: 'self' }, m: 0 }], { subj: 'self', label: 'another attacker gains flying and +X/+0', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true, other: true } }] })) },
  'Shuri, the Black Panther': { 'whenever ~ attacks, draw a card if you control three or more artifacts. then if you control six or more artifacts, creatures you control get +2/+2 until end of turn': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'if', cond: { k: 'control', f: { types: ['Artifact'] }, n: 3 }, sub: [{ op: 'draw', n: 1 }] }, { op: 'if', cond: { k: 'control', f: { types: ['Artifact'] }, n: 6 }, sub: [{ op: 'pump', who: { all: D_scripts.YOUR_CREATURES }, n: 2, m: 2 }] }], { subj: 'self', label: 'draw / +2/+2 with artifacts' })) },
  'Vibranium Strike Gauntlets': { 'equipped creature gets +3/+0 and has trample and "whenever ~ deals combat damage to a player, draw a card."': d => { (d.statics ??= []).push({ k: 'pt', who: 'attached', p: 3, t: 0 }, { k: 'kw', who: 'attached', kws: ['trample'] }); D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [{ op: 'draw', n: 1 }], { subj: 'attached', label: 'draw a card' })); } },
  'Iron Man, Armored Avenger': { 'whenever ~ attacks, other attacking modified creatures gain flying until end of turn': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'grant', who: { all: { types: ['Creature'], attacking: true, modified: true, other: true } }, kw: ['flying'] }], { subj: 'self', label: 'other attacking modified creatures gain flying' })) },
  'War Machine, Avenging Arsenal': { 'whenever ~ attacks, attacking modified creatures you control gain double strike until end of turn': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'grant', who: { all: { types: ['Creature'], attacking: true, modified: true, ctrl: 'you' } }, kw: ['double strike'] }], { subj: 'self', label: 'attacking modified creatures gain double strike' })) },
  "M'Baku, Jabari Chieftain": {
    'at the beginning of your end step, if there is no monarch, target opponent becomes the monarch': d => D_scripts.trig(d, D_scripts.T('endStep', [{ op: 'monarch', pl: 't0' }], { pl: 'you', ifc: { k: 'noMonarch' }, label: 'target opponent becomes the monarch', tslots: [{ who: 'opp' }] })),
    'whenever a creature attacks one of your opponents, if that player is the monarch, that creature gets +1/+1 and gains trample until end of turn': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'pump', who: 'ev', n: 1, m: 1 }, { op: 'grant', who: 'ev', kw: ['trample'] }], { subj: 'any', f: { types: ['Creature'] }, ifc: { k: 'subjAtkMonarchOpp' }, label: '+1/+1 and trample (attacking the monarch)' })),
  },
  'Love on the Battlefield': { 'whenever you attack with exactly two creatures, those creatures gain first strike until end of turn, then draw a card. whenever either of those creatures deals combat damage to a player this combat, put a +1/+1 counter on it': d => D_scripts.trig(d, D_scripts.T('youAttack', [{ op: 'grant', who: { all: { types: ['Creature'], attacking: true, ctrl: 'you' } }, kw: ['first strike'] }, { op: 'draw', n: 1 }, { op: 'watch', who: { all: { types: ['Creature'], attacking: true, ctrl: 'you' } }, kind: 'combatDamagePlayer', until: 'combat' as never, text: 'put a +1/+1 counter on it', sub: [{ op: 'addC', who: 'ev', kind: '+1/+1', n: 1 }] }], { pl: 'you', ifc: { k: 'evAmt', n: 2, max: 2 }, label: 'first strike, draw a card' })) },
  'Lockjaw, Slobbering Teleporter': { "at the beginning of combat on your turn, if you've cast a noncreature spell this turn, put a +1/+1 counter on ~. when you do, ~ and up to one other target creature you control can't be blocked this turn": d => D_scripts.trig(d, D_scripts.T('beginCombat', [{ op: 'reflex', kind: 'always', sub: [{ op: 'addC', who: 'self', kind: '+1/+1', n: 1 }], rt: { label: "Lockjaw and up to one other creature can't be blocked", effects: [{ op: 'grant', who: 'self', kw: ['_unblockable'] }, { op: 'grant', who: 't0', kw: ['_unblockable'] }], tslots: [{ who: 'perm', f: { ...D_scripts.YOUR_CREATURES, other: true }, opt: true }] } }], { pl: 'you', ifc: { k: 'castNoncThisTurn' }, label: '+1/+1 counter' })) },
  'Invisible Woman': { "whenever you attack, you may pay {r}{g}{w}{u}. when you do, target creature gets +1/+0 until end of turn for each creature you control and can't be blocked this turn": d => D_scripts.trig(d, D_scripts.T('youAttack', [{ op: 'reflex', sub: [{ op: 'may', text: 'pay {R}{G}{W}{U}', ifPaid: { generic: 0, R: 1, G: 1, W: 1, U: 1 } }], rt: { label: "+1/+0 per creature you control and can't be blocked", effects: [{ op: 'pump', who: 't0', n: { count: D_scripts.YOUR_CREATURES }, m: 0 }, { op: 'grant', who: 't0', kw: ['_unblockable'] }], tslots: [{ who: 'perm', f: { types: ['Creature'] } }] } }], { pl: 'you', label: 'may pay {R}{G}{W}{U}' })) },
  'Speed, Young Avenger': { "whenever you cast a noncreature spell, you may pay {1}. when you do, target creature with haste can't be blocked this turn except by creatures with haste": d => D_scripts.trig(d, D_scripts.T('cast', [{ op: 'reflex', sub: [{ op: 'may', text: 'pay {1}', ifPaid: { generic: 1 } }], rt: { label: "can't be blocked except by creatures with haste", effects: [{ op: 'grant', who: 't0', kw: ['_hasteonly'] }], tslots: [{ who: 'perm', f: { types: ['Creature'], kw: 'haste' } }] } }], { pl: 'you', filter: 'noncreature', label: 'may pay {1}' } as Partial<D_scripts.TriggerDef>)) },
  'Okoye, Mighty and Adored': { 'at the beginning of combat on your turn, put a +1/+1 counter on target creature. whenever that creature attacks the monarch this turn, it gains double strike and trample until end of turn': d => D_scripts.trig(d, D_scripts.T('beginCombat', [{ op: 'addC', who: 't0', kind: '+1/+1', n: 1 }, { op: 'watch', who: 't0', kind: 'attacks', until: 'eot', text: 'double strike and trample (attacking the monarch)', sub: [{ op: 'if', cond: { k: 'evAtkMonarch' }, sub: [{ op: 'grant', who: 'ev', kw: ['double strike', 'trample'] }] }] }], { pl: 'you', label: '+1/+1 counter on target creature', tslots: [{ who: 'perm', f: { types: ['Creature'] } }] })) },
  "N'Yami-Class Mother Ship": { "whenever ~ deals combat damage to a player, look at the top card of your library. if it's a permanent card, you may put it onto the battlefield. if you don't put it onto the battlefield, put it into your hand": d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('nyami')], { subj: 'self', label: 'top card onto the battlefield or into your hand' })) },
  'Titan of Littjara': { 'whenever ~ enters or attacks, you may draw a card for each other creature you control that shares a creature type with it. if you do, discard a card': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('titan')], { subj: 'self', label: 'draw per creature sharing a type, then discard' }), D_scripts.T('attacks', [D_scripts.S('titan')], { subj: 'self', label: 'draw per creature sharing a type, then discard' })) },
  'Damocles Base, Sword of Kang': { 'whenever ~ deals combat damage to a player, that player faces a villainous choice — they sacrifice a nontoken creature, or they lose 2 life and you draw two cards': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('villain')], { subj: 'self', label: 'villainous choice' })) },
  'Winter Soldier, Reborn Avenger': { "whenever ~ attacks, return target creature card with mana value less than or equal to ~'s power from your graveyard to the battlefield. if a hero enters this way, it enters with an additional +1/+1 counter on it": d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('retHero', { n: 1 })], { subj: 'self', label: 'return a creature card with MV ≤ power', tslots: [{ who: 'card', zoneOwner: 'you', f: { types: ['Creature'], mvLEPow: true } }] })) },
  'Namor, Atlantean King': { 'whenever ~ attacks a player who has more life than you, other creatures you control attacking that player get +2/+0 until end of turn': d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('namor')], { subj: 'self', ifc: { k: 'atkMoreLife' }, label: 'others attacking that player get +2/+0' })) },
  'Fight for the Throne': { 'put a +1/+1 counter on target creature you control. then it fights target creature an opponent controls. when the creature an opponent controls dies this turn, if you control your commander, you become the monarch': d => D_scripts.spell(d, [{ op: 'addC', who: 't0', kind: '+1/+1', n: 1 }, { op: 'fight', who: 't0', other: 't1' }, { op: 'watch', who: 't1', kind: 'dies', until: 'eot', text: 'if you control your commander, you become the monarch', sub: [D_scripts.S('throne')] }], [{ who: 'perm', f: D_scripts.YOUR_CREATURES }, { who: 'perm', f: D_scripts.OPP_CREATURES, harm: true }]) },
  'Typhoid Mary, Fractured': { 'whenever ~ attacks, choose one at random. if you discarded a card this turn, you choose one instead.\n• mary — create a treasure token.\n• ~ — draw a card.\n• bloody mary — each opponent loses 2 life and you gain 2 life': d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('typhoid')], { subj: 'self', label: 'choose one at random (you choose if you discarded this turn)' })) },
  'Ant-Man, Elusive Avenger': { "~ can't be blocked by creatures with greater power": d => { (d.keywords ??= []).push('_noblockgtpow'); } },
  'She-Hulk, Wallbreaker': { 'whenever a hero you control becomes blocked, put a +1/+1 counter on that hero for each creature blocking it': d => D_scripts.trig(d, D_scripts.T('blocked', [D_scripts.S('sheHulk')], { subj: 'any', f: { types: ['Creature'], sub: ['Hero'], ctrl: 'you' } as D_scripts.Filter, label: '+1/+1 counter per blocker' })) },
  'Human Torch': { 'whenever ~ attacks, you may pay {r}{g}{w}{u}. if you do, until end of turn, whenever ~ deals combat damage to an opponent, ~ deals that much damage to each other opponent': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'may', text: 'pay {R}{G}{W}{U}', ifPaid: { generic: 0, R: 1, G: 1, W: 1, U: 1 }, sub: [{ op: 'watch', who: 'self', kind: 'combatDamagePlayer', until: 'eot', text: 'that much damage to each other opponent', sub: [D_scripts.S('torch')] }] }], { subj: 'self', label: 'pay {R}{G}{W}{U}: damage spreads to each other opponent' })) },
  'Jocasta, Automaton Avenger': { 'whenever you attack with your commander, if ~ is in your graveyard, you may return it to the battlefield tapped and attacking': d => D_scripts.trig(d, D_scripts.T('youAttack', [{ op: 'may', text: 'return it tapped and attacking', sub: [D_scripts.S('gySelf', { dest: 'battlefield' })] }], { pl: 'you', ifc: { k: 'cmdrAttacking' }, gy: true, label: 'return from graveyard tapped and attacking' })) },
  'Propaganda': { "creatures can't attack you unless their controller pays {2} for each creature they control that's attacking you": d => { (d.statics ??= []).push({ k: 'propaganda', who: 'self' }); } },
  'Queen Mother Ramonda': { "as long as you're the monarch, creatures with power 2 or less can't attack you": d => { (d.statics ??= []).push({ k: 'ramonda', who: 'self' }); } },
  'Willie Lumpkin, Postman': { "whenever ~ deals combat damage to an opponent, you draw a card and that player may draw a card. if they do, that player can't attack you or permanents you control during their next turn": d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('willie')], { subj: 'self', label: 'draw; that player may draw' })) },
  'Galactus, Devourer of Worlds': { "insatiable hunger — ~ attacks an opponent with the most life among your opponents each combat if able unless you control a creature named silver surfer, ~'s herald": d => { (d.statics ??= []).push({ k: 'atkMostLife', who: 'self' }); } },
  "Silver Surfer, Galactus's Herald": {
    "when ~ enters, you may search your library for a card named galactus, devourer of worlds, reveal it, put it into your hand, then shuffle": d => D_scripts.trig(d, D_scripts.T('etb', [{ op: 'search', n: 1, f: { name: 'Galactus, Devourer of Worlds' } as D_scripts.Filter, dest: 'hand', text: 'card named Galactus, Devourer of Worlds' }], { subj: 'self', label: 'search for Galactus' })),
    'whenever ~ deals combat damage to a player, until the end of your next turn, target creature attacks that player each combat if able': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('surfer')], { subj: 'self', label: 'target creature attacks that player each combat', tslots: [{ who: 'perm', f: { types: ['Creature'] } }] })),
  },
  'The Spear of Bashenga': { 'whenever equipped creature attacks the monarch, destroy target tapped nonland permanent that player controls': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'destroy', who: 't0' }], { subj: 'attached', ifc: { k: 'atkMonarch' }, label: 'destroy target tapped nonland permanent the monarch controls', tslots: [{ who: 'perm', f: { notTypes: ['Land'], tapped: true, defP: true }, harm: true }] })) },
  'Puppet Master, String Puller': { 'whenever one or more goaded creatures deal combat damage to one of your opponents, create a treasure token': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [{ op: 'token', n: 1, tok: { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } as D_scripts.TokenSpec }], { pl: 'opp', subj: 'any', f: { goaded: true } as D_scripts.Filter, batch: true, label: 'create a Treasure' })) },
  'Kang Prime': { "whenever ~ enters or attacks, exile cards from the top of your library until you exile a nonland card. put two time counters on that card. if it doesn't have suspend, it gains suspend": d => D_scripts.trig(d, ...['etb', 'attacks'].map(ev => D_scripts.T(ev, [D_scripts.S('kang')], { subj: 'self', label: 'exile until a nonland card; suspend it with two time counters' }))) },
  'Loki, the Deceiver': {
    "whenever ~ attacks, create a tapped and attacking token that's a copy of another target villain you control, except it isn't legendary and it's an illusion in addition to its other types. sacrifice that token at the beginning of the next end step": d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('loki')], { subj: 'self', label: 'tapped and attacking token copy of another target Villain you control', tslots: [{ who: 'perm', f: { types: ['Creature'], sub: ['Villain'], ctrl: 'you', other: true } as D_scripts.Filter }] })),
    'whenever one or more villains you control deal combat damage to a player, draw a card': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [{ op: 'draw', n: 1 }], { pl: 'any', subj: 'any', f: { sub: ['Villain'], ctrl: 'you' } as D_scripts.Filter, batch: true, label: 'draw a card' })),
  },
  'Archnemesis': {
    'enchant opponent': d => { d.asEnters = [...(d.asEnters ?? []), D_scripts.S('archEnter')]; },
    'whenever you attack enchanted player, that player loses 2 life. you draw a card and gain 2 life': d => D_scripts.trig(d, D_scripts.T('youAttack', [D_scripts.S('archAtk')], { pl: 'you', label: 'enchanted player loses 2 life; you draw a card and gain 2 life' })),
    'whenever a player attacks you, you may attach ~ to that player': d => D_scripts.trig(d, D_scripts.T('youAttack', [D_scripts.S('archMove')], { pl: 'any', label: 'you may attach it to the attacking player' })),
  },
  'Coveted Jewel': { "whenever one or more creatures an opponent controls attack you and aren't blocked, that player draws three cards and gains control of ~. untap it": d => { d.jewel = true; } },
  'The Thing': { 'whenever ~ attacks, you may pay {r}{g}{w}{u}. when you do, double the number of each kind of counter on any number of target permanents you control': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'may', text: 'pay {R}{G}{W}{U}', ifPaid: { generic: 0, R: 1, G: 1, W: 1, U: 1 }, sub: [D_scripts.S('thingDbl')] }], { subj: 'self', label: 'pay {R}{G}{W}{U}: double counters on your permanents' })) },
  'Stilt-Man, Towering Terror': { "whenever one or more villains you control deal combat damage to a player, gain control of target noncreature, nonland permanent that player controls until the end of your next turn. it gains \"~ can't be sacrificed\" until the end of your next turn": d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('stilt')], { pl: 'any', subj: 'any', f: { sub: ['Villain'], ctrl: 'you' } as D_scripts.Filter, batch: true, label: 'gain control of target noncreature, nonland permanent that player controls', tslots: [{ who: 'perm', f: { notTypes: ['Creature', 'Land'], ctrl: 'opp' } as D_scripts.Filter, harm: true }] })) },
  'Adeline, Resplendent Cathar': { "whenever you attack, for each opponent, create a 1/1 white human creature token that's tapped and attacking that player or a planeswalker they control": d => D_scripts.trig(d, D_scripts.T('youAttack', [D_scripts.S('perOppToken', { tok: { name: 'Human', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Human'] } })], { pl: 'you', label: 'for each opponent, a tapped and attacking 1/1 Human' })) },
  'All-Out Assault': { "when ~ enters, if it's your main phase, there is an additional combat phase after this phase followed by an additional main phase. when you next attack this turn, untap each creature you control": d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('assault')], { subj: 'self', ifc: { k: 'yourMain' }, label: 'additional combat; untap creatures the next time you attack' })) },
  'Gornog, the Red Reaper': {
    "cowards can't block warriors": d => { (d.statics ??= []).push({ k: 'cowardBlock', who: 'self' }); },
    'whenever one or more warriors you control attack a player, target creature that player controls becomes a coward': d => D_scripts.trig(d, D_scripts.T('attackPlayer', [D_scripts.S('gornog')], { f: { types: ['Warrior'], ctrl: 'you' }, label: 'target creature that player controls becomes a Coward' })),
    'attacking warriors you control get +x/+0, where x is the number of cowards your opponents control': d => { (d.statics ??= []).push({ k: 'pt', who: 'all', f: { types: ['Warrior'], ctrl: 'you', attacking: true }, p: { oppCowards: true }, t: 0 }); },
  },
  'Iroas, God of Victory': {
    "as long as your devotion to red and white is less than seven, ~ isn't a creature": d => { (d.statics ??= []).push({ k: 'devotionNotCreature', who: 'self', n: 7, colors: ['R', 'W'] }); },
    'prevent all damage that would be dealt to attacking creatures you control': d => { (d.statics ??= []).push({ k: 'preventAttackers', who: 'self' }); },
  },
  'Isshin, Two Heavens as One': { 'if a creature attacking causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time': d => { d.attackTrigTwice = true; } },
  'Mardu Siegebreaker': {
    'when ~ enters, exile up to one other target creature you control until ~ leaves the battlefield': d => D_scripts.trig(d, D_scripts.T('etb', [D_scripts.S('ring')], { subj: 'self', label: 'exile up to one other creature you control until this leaves', tslots: [{ who: 'perm', f: { ...D_scripts.YOUR_CREATURES, other: true }, opt: true }] })),
    "whenever ~ attacks, for each opponent, create a tapped token that's a copy of the exiled card attacking that opponent. at the beginning of your next end step, sacrifice those tokens": d => D_scripts.trig(d, D_scripts.T('attacks', [D_scripts.S('siegeAtk')], { subj: 'self', label: 'a tapped and attacking copy of the exiled card for each opponent' })),
  },
  'Secret Tunnel': { "{4}, {t}: two target creatures you control that share a creature type can't be blocked this turn": d => { (d.abilities ??= []).push({ label: "Two creatures that share a type can't be blocked", mana: { generic: 4 }, tap: true, tslots: [{ who: 'perm', f: D_scripts.YOUR_CREATURES, grp: 1 }, { who: 'perm', f: D_scripts.YOUR_CREATURES, grp: 1, shareType: 0 }], effects: [{ op: 'grant', who: 't0', kw: ['_unblockable'] }, { op: 'grant', who: 't1', kw: ['_unblockable'] }] }); } },
  'Stormbeacon Blade': { 'whenever equipped creature attacks, draw a card if you control three or more attacking creatures': d => D_scripts.trig(d, D_scripts.T('attacks', [{ op: 'if', cond: { k: 'control', f: { types: ['Creature'], attacking: true }, n: 3 }, sub: [{ op: 'draw', n: 1 }] }], { subj: 'attached', label: 'draw a card if three or more creatures are attacking' })) },
  'War Effort': { "whenever you attack, create a 1/1 red warrior creature token that's tapped and attacking. sacrifice it at the beginning of the next end step": d => D_scripts.trig(d, D_scripts.T('youAttack', [D_scripts.S('warToken')], { pl: 'you', label: 'a tapped and attacking Warrior, sacrificed at the next end step' })) },
  'Within Range': { 'whenever you attack, each opponent loses life equal to the number of creatures attacking them': d => D_scripts.trig(d, D_scripts.T('youAttack', [D_scripts.S('withinRange')], { pl: 'you', label: 'each opponent loses life equal to the creatures attacking them' })) },
  'Temple of Civilization': { '{2}{w}, {t}: transform ~. activate only if you attacked with three or more creatures this turn and only as a sorcery': d => { (d.abilities ??= []).push({ label: 'Transform', mana: { generic: 2, W: 1 }, tap: true, sorcery: true, cond: { k: 'atkGE', n: 3 }, effects: [{ op: 'transform', who: 'self' }] }); } },
  'Jace, Multiverse Architect': { "at the beginning of combat on each opponent's turn, they may pay {2}. if they don't, creatures they control can't attack jaces you control this turn": d => D_scripts.trig(d, D_scripts.T('beginCombat', [D_scripts.S('jaceCombat')], { pl: 'opp', label: "pay {2} or creatures can't attack your Jaces" })) },
  'Gogo, Mysterious Mime': { 'at the beginning of combat on your turn, you may have ~ become a copy of another target creature you control until end of turn, except its name is ~. if you do, ~ and that creature each get +2/+0 and gain haste until end of turn and attack this turn if able': d => D_scripts.trig(d, D_scripts.T('beginCombat', [D_scripts.S('gogo')], { pl: 'you', label: 'Gogo may become a copy', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true } }] })) },
  'Ragavan, Nimble Pilferer': { 'whenever ~ deals combat damage to a player, create a treasure token and exile the top card of that player\'s library. until end of turn, you may cast that card': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('ragavan')], { subj: 'self', label: 'Treasure and exile-cast' })) },
  'Kutzil, Malamet Exemplar': { 'whenever one or more creatures you control each with power greater than its base power deals combat damage to a player, draw a card': d => D_scripts.trig(d, D_scripts.T('combatDamagePlayer', [D_scripts.S('kutzil')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'draw a card' })) },
  };
  })(),
  // from trek-scripts (14 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  'Combat Celebrant': { "if ~ hasn't been exerted this turn, you may exert it as it attacks. when you do, untap all other creatures you control and after this phase, there is an additional combat phase": d => { d.celebrant = true; } },
  "Duelist's Heritage": { 'whenever one or more creatures attack, you may have target attacking creature gain double strike until end of turn': d => D_trek_scripts.trig(d, D_trek_scripts.T('youAttack', [{ op: 'may', text: 'target attacking creature gains double strike until end of turn', sub: [{ op: 'grant', who: 't0', kw: ['double strike'] }] }], { pl: 'any', label: 'Grant double strike', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true }, harm: false }] })) },
  'Extraction Integrant': { 'artifact creatures you control have menace and "whenever a creature blocks ~, that creature gets -1/-1 until end of turn."': d => D_trek_scripts.st(d, { k: 'kw', who: 'all', f: D_trek_scripts.ART_CREATURE, kws: ['menace'] }, { k: 'grantAbil', who: 'all', f: D_trek_scripts.ART_CREATURE, grant: { text: 'Whenever a creature blocks ~, that creature gets -1/-1 until end of turn.', triggers: [{ on: 'x', ev: 'blocks', subj: 'any', f: { types: ['Creature'], blockingSrc: true }, label: 'Blocked creature gets -1/-1', effects: [{ op: 'pump', who: 'ev', n: -1, m: -1 }] }] } }) },
  'Hive Mind Coprocessor': { 'artifact creatures you control have "whenever ~ deals combat damage to a player, you may pay 1 life. if you do, draw a card."': d => D_trek_scripts.st(d, { k: 'grantAbil', who: 'all', f: D_trek_scripts.ART_CREATURE, grant: { text: 'Whenever ~ deals combat damage to a player, you may pay 1 life. If you do, draw a card.', triggers: [{ on: 'x', ev: 'combatDamagePlayer', subj: 'self', label: 'Pay 1 life: draw', effects: [{ op: 'may', text: 'pay 1 life to draw a card', ifPaid: { generic: 0, life: 1 }, sub: [{ op: 'draw', n: 1, pl: 'you' }] }] }] } }) },
  'Kang, Suspicious Captain': {
    'when ~ enters, choose target creature an opponent controls. ~ and that creature are goaded for as long as you control ~': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('kangGoad')], { subj: 'self', label: 'Goad this and another creature', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }] })),
    'whenever one or more goaded creatures attack, put a +1/+1 counter on target creature you control': d => D_trek_scripts.trig(d, D_trek_scripts.T('youAttack', [{ op: 'addC', who: 't0', kind: '+1/+1', n: 1 }], { pl: 'any', label: 'Counter on a creature you control', tslots: [{ who: 'perm', f: D_trek_scripts.YOUR_CREATURES, harm: false }], ifc: { k: 'goadedAttack' } })),
  },
  'Koloth, Tribble Hunter': { 'all tribbles get +1/+0 and are goaded': d => { d.koloth = true; D_trek_scripts.st(d, { k: 'pt', who: 'all', f: { anyType: ['Tribble'] }, p: 1, t: 0 }); } },
  'Merciful Mandate': { "untap all creatures you control. if it's a combat phase, you may end the combat phase": d => D_trek_scripts.spell(d, [{ op: 'untap', who: { all: D_trek_scripts.YOUR_CREATURES } }, D_trek_scripts.S('endCombat')]) },
  'Shared Animosity': { 'whenever a creature you control attacks, it gets +1/+0 until end of turn for each other attacking creature that shares a creature type with it': d => D_trek_scripts.trig(d, D_trek_scripts.T('attacks', [D_trek_scripts.S('animosity')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you' }, label: 'Typal attack pump' })) },
  'Shuttlecraft Galileo': { 'whenever ~ attacks, up to seven target attacking creatures gain flying until end of turn': d => D_trek_scripts.trig(d, D_trek_scripts.T('attacks', [D_trek_scripts.S('galileo')], { subj: 'self', label: 'Up to seven attacking creatures gain flying', tslots: Array.from({ length: 7 }, () => ({ who: 'perm' as const, f: { types: ['Creature'], attacking: true }, opt: true, harm: false, grp: 1 })) })) },
  'Starfleet Communicator': { 'equipped creature has "whenever ~ attacks, draw x cards, then you may put up to x land cards from your hand onto the battlefield tapped, where x is the number of other creatures you control with a communicator attached to them."': d => D_trek_scripts.st(d, { k: 'grantAbil', who: 'attached', grant: { text: 'Whenever ~ attacks, draw X, then you may put lands.', triggers: [{ on: 'x', ev: 'attacks', subj: 'self', label: 'Draw X and put lands', effects: [D_trek_scripts.S('communicator')] }] } }) },
  "T'Pring, Never Parted": { 'kal-if-fee — when ~ enters, choose another target creature you control and target creature an opponent controls. you may have the chosen creatures fight each other. whenever a creature that fought this way dies this turn, you draw a card': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('tpring')], { subj: 'self', label: 'Kal-if-fee', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', other: true }, harm: false }, { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }] })) },
  'The Sword of Kahless': { 'equipped creature gets +2/+2 and has "whenever ~ attacks, look at the top five cards of your library. you may put a klingon or warrior creature card from among them onto the battlefield. put the rest on the bottom of your library in a random order."': d => D_trek_scripts.st(d, { k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'grantAbil', who: 'attached', grant: { text: 'Whenever ~ attacks, look at the top five.', triggers: [{ on: 'x', ev: 'attacks', subj: 'self', label: 'Find a Klingon or Warrior', effects: [{ op: 'look', n: 5, take: 1, f: { types: ['Creature'], anyType: ['Klingon', 'Warrior'] }, dest: 'battlefield', rest: 'bottom', text: 'Klingon or Warrior creature card' }] }] } }) },
  'Tuvok, Chief Tactical Officer': { 'when ~ enters during the declare attackers step, choose up to two target attacking creatures. for each of them, you may reselect which player or permanent that creature is attacking': d => D_trek_scripts.trig(d, D_trek_scripts.T('etb', [D_trek_scripts.S('tuvok')], { subj: 'self', ifc: { k: 'attackersStep' }, label: 'Reselect attackers', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true }, opt: true, harm: false, grp: 1 }, { who: 'perm', f: { types: ['Creature'], attacking: true }, opt: true, harm: false, grp: 1 }] })) },
  'U.S.S. Prometheus, Prototype': { '8+ | multivector assault mode — whenever ~ deals combat damage to an opponent, it deals that much damage to each other opponent': d => D_trek_scripts.trig(d, D_trek_scripts.T('combatDamagePlayer', [D_trek_scripts.S('prometheus')], { subj: 'self', pl: 'notyou', ifc: { k: 'ctrGE', kind: 'charge', n: 8 }, label: 'Damage each other opponent' })) },
  };
  })(),
  // from soc-scripts (4 cards)
  ...(() => {
  const { S, T, trig, YOUR_CREATURES, classN, CONTRACT, SOC_SCRIPTS } = D_soc_scripts;
  return {
  'Killian, Decisive Mentor': {
    'whenever one or more creatures that are enchanted by an aura you control attack, draw a card': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('youAttack', [D_soc_scripts.S('killianDraw')], { pl: 'you', label: 'draw a card' })),
  },
  'Scriv, the Obligator': {
    'whenever ~ enters or attacks, create a white aura enchantment token named contract attached to target creature an opponent controls. the token has enchant creature and "whenever enchanted creature attacks, it gets +2/+0 until end of turn if it\'s attacking one of your opponents. otherwise, its controller loses 2 life."': d => {
      const fx: D_soc_scripts.Effect[] = [D_soc_scripts.S('scrivContract')];
      const slots: D_soc_scripts.TSlot[] = [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }];
      D_soc_scripts.trig(d, D_soc_scripts.T('etb', fx, { subj: 'self', label: 'create Contract', tslots: slots }), D_soc_scripts.T('attacks', fx, { subj: 'self', label: 'create Contract', tslots: slots }));
    },
  },
  'Muddle, the Ever-Changing': {
    'whenever you cast an instant or sorcery spell, ~ becomes a copy of up to one target nonlegendary creature you control until end of turn, except it has myriad': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('cast', [D_soc_scripts.S('muddleCopy')], { pl: 'you', f: { types: ['Instant', 'Sorcery'] }, label: 'become a copy with myriad', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', nonlegendary: true }, opt: true }] })),
  },
  'Stensian Sanguinist // Exsanguinate': {
    'whenever you attack, target creature gains deathtouch until end of turn. whenever that creature deals combat damage to a player this combat, ~ becomes prepared': d =>
      D_soc_scripts.trig(d, D_soc_scripts.T('youAttack', [
        { op: 'grant', who: 't0', kw: ['deathtouch'] },
        { op: 'watch', kind: 'combatDamagePlayer', who: 't0', until: 'combat' as never, text: '~ becomes prepared', sub: [{ op: 'prep', who: 'self', n: 1 }] },
      ], { pl: 'you', label: 'deathtouch, then prepare', tslots: [{ who: 'perm', f: { types: ['Creature'] } }] })),
  },
  };
  })(),
  // from soc-leftovers (13 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Eldrazi Conscription': {
    'enchanted creature gets +10/+10 and has trample and annihilator 2': d => D_soc_leftovers.st(d,
      { k: 'pt', who: 'attached', p: 10, t: 10 },
      { k: 'kw', who: 'attached', kws: ['trample'] },
      { k: 'grantAbil', who: 'attached', grant: { triggers: [D_soc_leftovers.T('combatDamagePlayer', [D_soc_leftovers.S('annihilator', { n: 2 })], { subj: 'self', label: 'Annihilator 2' })] } },
    ),
  },
  'Combat Calligrapher': {
    "inklings can't attack you or planeswalkers you control": d => D_soc_leftovers.st(d, { k: 'cantAtkYou', who: 'all', f: { anyType: ['Inkling'] } }),
    'whenever a player attacks one of your opponents, that attacking player creates a tapped 2/1 white and black inkling creature token with flying that\'s attacking that opponent': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attackPlayer', [D_soc_leftovers.S('calligrapherInk')], { pl: 'any', ifc: { k: 'evVsOpp' }, label: 'create an attacking Inkling' })),
  },
  'Firemane Commando': {
    'whenever another player attacks with two or more creatures, they draw a card if none of those creatures attacked you': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('youAttack', [D_soc_leftovers.S('firemaneDraw')], { pl: 'notyou', ifc: { k: 'evAmtGE', n: 2 }, label: 'they draw if they didn\'t attack you' })),
  },
  'Mangara, the Diplomat': {
    'whenever an opponent attacks with creatures, if two or more of those creatures are attacking you and/or planeswalkers you control, draw a card': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attackPlayer', [{ op: 'draw', n: 1, pl: 'you' }], { pl: 'opp', ifc: { k: 'evVsYou' }, label: 'draw a card' })),
    // amount>=2: ev.amount is creatures attacking that player. evVsYou + need amount>=2.
  },
  'Eriette of the Charmed Apple': {
    "each creature that's enchanted by an aura you control can't attack you or planeswalkers you control": d =>
      D_soc_leftovers.st(d, { k: 'cantAtkYou', who: 'all', f: { types: ['Creature'] }, eriette: true }),
  },
  'Inkshield': {
    'prevent all combat damage that would be dealt to you this turn. for each 1 damage prevented this way, create a 2/1 white and black inkling creature token with flying': d => D_soc_leftovers.spell(d, [D_soc_leftovers.S('inkshield')]),
  },
  'Tomik, Wielder of Law': {
    'whenever an opponent attacks with creatures, if two or more of those creatures are attacking you and/or planeswalkers you control, that opponent loses 3 life and you draw a card': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attackPlayer', [{ op: 'lose', n: 3, pl: 'evp' }, { op: 'draw', n: 1, pl: 'you' }], { pl: 'opp', ifc: { k: 'evVsYou' }, label: 'lose 3, draw' })),
  },
  'Ghostly Prison': {
    "creatures can't attack you unless their controller pays {2} for each creature they control that's attacking you": d => D_soc_leftovers.st(d, { k: 'propaganda', who: 'self' }),
  },
  'Martial Impetus': {
    "whenever enchanted creature attacks, each other creature that's attacking one of your opponents gets +1/+1 until end of turn": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('martialImpetus')], { subj: 'attached', label: '+1/+1 to other attackers of opponents' })),
  },
  'Leitmotif Composer': {
    '{2}{u}: creatures named ~ can\'t be blocked this turn': d =>
      D_soc_leftovers.abil(d, { label: 'Creatures named this can\'t be blocked this turn', mana: { generic: 2, U: 1 }, effects: [D_soc_leftovers.S('leitmotif')] }),
  },
  'Blossoming Bogbeast': {
    'whenever ~ attacks, you gain 2 life. then creatures you control gain trample and get +x/+x until end of turn, where x is the amount of life you gained this turn': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [{ op: 'gain', n: 2, pl: 'you' }, D_soc_leftovers.S('bogbeast')], { subj: 'self', label: 'gain 2, then pump' })),
  },
  'Fractal Harness': {
    'whenever equipped creature attacks, double the number of +1/+1 counters on it': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('doubleP1', { who: 'attached' })], { subj: 'attached', label: 'double +1/+1 counters' })),
  },
  'Tanazir Quandrix': {
    'when ~ enters, double the number of +1/+1 counters on target creature you control': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('doubleP1', { who: 't0' })], { subj: 'self', label: 'double +1/+1 counters', tslots: [{ who: 'perm', f: D_soc_leftovers.YOUR_CREATURES }] })),
    "whenever ~ attacks, you may have the base power and toughness of other creatures you control become equal to ~'s power and toughness until end of turn": d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('attacks', [D_soc_leftovers.S('tanazir')], { subj: 'self', label: 'maybe set base P/T' })),
  },
  };
  })(),
  // from fic-scripts (4 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, C, HERO, MOOGLE, REBEL, SOLDIER, TREASURE, ZOMBIE, EQ, parseModes, FIC_SCRIPTS } = D_fic_scripts;
  return {
  // ----- Face commanders -----
  'Terra, Herald of Hope': {
    'whenever ~ deals combat damage to a player, you may pay {2}. when you do, return target creature card with power 3 or less from your graveyard to the battlefield tapped': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('combatDamagePlayer', [D_fic_scripts.S('terraReanim')], { subj: 'self', label: 'you may pay {2} to return a creature', tslots: [{ who: 'card', zoneOwner: 'you', opt: true, f: { types: ['Creature'], powLE: 3 } }] })),
  },
  'Cloud, Ex-SOLDIER': {
    'when ~ enters, attach up to one target equipment you control to it': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('etb', [{ op: 'attach', who: 't0', other: 'self' }], { subj: 'self', label: 'attach an Equipment', tslots: [{ who: 'perm', opt: true, f: D_fic_scripts.EQ }] })),
    'whenever ~ attacks, draw a card for each equipped attacking creature you control. then if ~ has power 7 or greater, create two treasure tokens': d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('attacks', [D_fic_scripts.S('cloudAtk')], { subj: 'self', label: 'draw, then Treasures if power 7+' })),
  },
  'Tifa, Martial Artist': {
    "whenever one or more creatures you control with power 7 or greater deal combat damage to a player, untap all creatures you control. if it's the first combat phase of your turn, there is an additional combat phase after this phase": d =>
      D_fic_scripts.trig(d, D_fic_scripts.T('combatDamagePlayer', [{ op: 'untap', who: { all: D_fic_scripts.C } }, D_fic_scripts.S('tifaCombat')], { subj: 'any', f: { types: ['Creature'], ctrl: 'you', powGE: 7 }, batch: true, label: 'untap, maybe an additional combat' })),
  },
  "Sage's Nouliths": {
    'equipped creature gets +1/+0, has "whenever ~ attacks, untap target attacking creature," and is a cleric in addition to its other types': d => D_fic_scripts.st(d,
      { k: 'pt', who: 'attached', p: 1, t: 0 },
      { k: 'addSub', who: 'attached', kws: ['Cleric'] },
      { k: 'grantAbil', who: 'attached', grant: { triggers: [D_fic_scripts.T('attacks', [{ op: 'untap', who: 't0' }], { subj: 'self', label: 'untap an attacker', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true } }] })] } },
    ),
  },
  };
  })(),
  // from fic-leftovers (17 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Armory Automaton": {
    "whenever ~ enters or attacks, you may attach any number of target equipment to it": d => { const fx = [D_fic_leftovers.S('armoryAttach')]; D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', fx, { subj: 'self', label: 'attach Equipment' }), D_fic_leftovers.T('attacks', fx, { subj: 'self', label: 'attach Equipment' })); },
  },
  "Auron, Venerated Guardian": {
    "shooting star — whenever ~ attacks, put a +1/+1 counter on it. when you do, exile target creature defending player controls with power less than ~'s power until ~ leaves the battlefield": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attacks', [{ op: 'addC', kind: '+1/+1', n: 1, who: 'self' }, { op: 'ring', who: 't0' }], { subj: 'self', label: 'Shooting Star', tslots: [{ who: 'perm', opt: true, f: { types: ['Creature'], defP: true, powLTSrc: true }, harm: true }] })),
  },
  "Banon, the Returners' Leader": {
    "pray — once during each of your turns, you may cast a creature spell from among cards in your graveyard that were put there from anywhere other than the battlefield this turn": d => { (d as any).ficPray = true; },
    "whenever you attack, you may pay {1} and discard a card. if you do, draw a card": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('youAttack', [D_fic_leftovers.S('banonLoot')], { pl: 'you', label: 'you may pay {1} and discard a card to draw' })),
  },
  "Barret Wallace": {
    "whenever ~ attacks, it deals damage equal to the number of equipped creatures you control to defending player": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attacks', [D_fic_leftovers.S('barretDmg')], { subj: 'self', label: 'damage defending player' })),
  },
  "Estinien Varlineau": {
    "at the beginning of your second main phase, you draw x cards and lose x life, where x is the number of your opponents who were dealt combat damage by ~ or a dragon this turn": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('secondMain', [D_fic_leftovers.S('estinienDraw')], { pl: 'you', label: 'draw X, lose X life' })),
  },
  "Eye of Nidhogg": {
    "enchanted creature is a black dragon with base power and toughness 4/2, has flying and deathtouch, and is goaded": d => D_fic_leftovers.st(d, { k: 'addSub', who: 'attached', kws: ['Dragon'] }, { k: 'basePT', who: 'attached', p: 4, t: 2 }, { k: 'kw', who: 'attached', kws: ['flying', 'deathtouch'] }, { k: 'goad', who: 'attached' }),
  },
  "Gau, Feral Youth": {
    "rage — whenever gau attacks, put a +1/+1 counter on it": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attacks', [{ op: 'addC', kind: '+1/+1', n: 1, who: 'self' }], { subj: 'self', label: 'Rage' })),
    "at the beginning of each end step, if a card left your graveyard this turn, gau deals damage equal to its power to each opponent": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('endStep', [D_fic_leftovers.S('gauRage')], { pl: 'any', ifc: { k: 'leftGyYou' }, label: 'damage each opponent' })),
  },
  "Hellkite Tyrant": {
    "whenever ~ deals combat damage to a player, gain control of all artifacts that player controls": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('combatDamagePlayer', [D_fic_leftovers.S('hellkiteSteal')], { subj: 'self', label: 'gain control of artifacts' })),
    "at the beginning of your upkeep, if you control twenty or more artifacts, you win the game": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('upkeep', [D_fic_leftovers.S('hellkiteWin')], { pl: 'you', label: 'you win the game' })),
  },
  "Hraesvelgr of the First Brood": {
    "shiva's aid — when ~ enters and whenever you cast a noncreature spell, target creature gets +1/+0 until end of turn and can't be blocked this turn": d => { const fx = [D_fic_leftovers.S('hraesvelgrAid')]; const slots: D_fic_leftovers.TSlot[] = [{ who: 'perm', f: { types: ['Creature'] } }]; D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', fx, { subj: 'self', label: "Shiva's Aid", tslots: slots }), D_fic_leftovers.T('cast', fx, { pl: 'you', filter: 'noncreature', label: "Shiva's Aid", tslots: slots } as any)); },
  },
  "Interceptor, Shadow's Hound": {
    "whenever you attack with one or more legendary creatures, you may pay {2}{b}. if you do, return ~ from your graveyard to the battlefield tapped and attacking": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('youAttack', [D_fic_leftovers.S('interceptorRet')], { pl: 'you', gy: true, label: 'you may pay {2}{B} to return it attacking' })),
  },
  "Lulu, Stern Guardian": {
    "whenever an opponent attacks you, choose target creature attacking you. put a stun counter on that creature": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('attackPlayer', [{ op: 'addC', kind: 'stun', n: 1, who: 't0' }], { pl: 'opp', label: 'stun an attacker', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true } }] })),
  },
  "Observed Stasis": {
    "when ~ enters, remove enchanted creature from combat. then draw a card for each tapped creature its controller controls": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('etb', [D_fic_leftovers.S('observedStasis')], { subj: 'self', label: 'remove from combat and draw' })),
    "enchanted creature loses all abilities and can't attack or block": d => D_fic_leftovers.st(d, { k: 'loseKw', who: 'attached', kws: ['*'] }, { k: 'cantAttack', who: 'attached' }, { k: 'cantBlock', who: 'attached' }),
  },
  "Shadow, Mysterious Assassin": {
    "throw — whenever ~ deals combat damage to a player, you may sacrifice another nonland permanent. if you do, draw two cards and each opponent loses life equal to the mana value of the sacrificed permanent": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('combatDamagePlayer', [D_fic_leftovers.S('shadowThrow')], { subj: 'self', label: 'Throw' })),
  },
  "Umaro, Raging Yeti": {
    "at the beginning of combat on your turn, choose one at random —\n• other creatures you control get +3/+0 and gain trample until end of turn.\n• discard your hand, then draw four cards.\n• ~ deals 5 damage to any target": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('beginCombat', [D_fic_leftovers.S('umaroRandom')], { pl: 'you', label: 'choose one at random', tslots: [{ who: 'any', opt: true, harm: true }] })),
  },
  "Vincent, Vengeful Atoner": {
    "chaos — whenever ~ deals combat damage to an opponent, it deals that much damage to each other opponent if ~'s power is 7 or greater": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('combatDamagePlayer', [D_fic_leftovers.S('vincentChaos')], { subj: 'self', label: 'Chaos' })),
  },
  "Wakka, Devoted Guardian": {
    "whenever ~ deals combat damage to a player, destroy up to one target artifact that player controls and put a +1/+1 counter on ~": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('combatDamagePlayer', [{ op: 'destroy', who: 't0' }, { op: 'addC', kind: '+1/+1', n: 1, who: 'self' }], { subj: 'self', label: 'destroy an artifact', tslots: [{ who: 'perm', opt: true, f: { types: ['Artifact'] }, harm: true }] })),
  },
  "Wrecking Ball Arm": {
    "equipped creature has base power and toughness 7/7 and can't be blocked by creatures with power 2 or less": d => D_fic_leftovers.st(d, { k: 'basePT', who: 'attached', p: 7, t: 7 }, { k: 'cantBeBlockedBy', who: 'attached', f: { types: ['Creature'], powLE: 2 } }),
  },
  };
  })(),
  // from ecc-scripts (1 cards)
  ...(() => {
  const { S, T, trig, spell, abil, ELF, SNAKE, ELEMENTAL_RG, ELEMENTAL_W, SAPROLING, RHINO, TREASURE, GY_CREATURE, GY_CREATURE_ANY, GY_CREATURE_OPP, CREATURE, ECC_SCRIPTS } = D_ecc_scripts;
  return {
  'Subterfuge': {
    'when ~ enters, target creature gains flying and "whenever ~ deals combat damage to a player, draw that many cards" until end of turn': d =>
      D_ecc_scripts.trig(d, D_ecc_scripts.T('etb', [{ op: 'grant', who: 't0', kw: ['flying'] }, D_ecc_scripts.S('subterfugeGrant')], { subj: 'self', label: 'grant flying and combat-draw', tslots: [D_ecc_scripts.CREATURE] })),
  },
  };
  })(),
  // from eoc-scripts (2 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Eumidian Wastewaker': {
    'whenever ~ attacks, you and defending player each discard a card or sacrifice a permanent. you draw a card for each land card put into a graveyard this way': d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('attacks', [D_eoc_scripts.S('wastewaker')], { subj: 'self', label: 'each discards or sacrifices' })),
  },
  'Moraug, Fury of Akoum': {
    'each creature you control gets +1/+0 for each time it has attacked this turn': d => {},
    "landfall — whenever a land you control enters, if it's your main phase, there's an additional combat phase after this phase. at the beginning of that combat, untap all creatures you control": d =>
      D_eoc_scripts.trig(d, D_eoc_scripts.T('etb', [{ op: 'extraCombat' }, D_eoc_scripts.S('moraugUntap')], { pl: 'you', subj: 'any', f: { types: ['Land'], ctrl: 'you' }, ifc: { k: 'yourMain' }, label: 'additional combat, then untap' })),
  },
  };
  })(),
  // from fdc-scripts (16 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, ZOMBIE, ANGEL, SPIDER, BEAST, DRAGON, TREASURE, ANY, CREATURE, YOUR_CREATURE, OPP_CREATURE, NONLAND, ATTACKER, GY_CREATURE, YOUR_ART, eachOpp, FDC_SCRIPTS } = D_fdc_scripts;
  return {
  'Arachnogenesis': {
    'create x 1/2 green spider creature tokens with reach, where x is the number of creatures attacking you. prevent all combat damage that would be dealt this turn by non-spider creatures': d =>
      D_fdc_scripts.spell(d, [D_fdc_scripts.S('arachnogenesis')]),
  },
  'Archangel of Tithes': {
    "as long as ~ is untapped, creatures can't attack you or planeswalkers you control unless their controller pays {1} for each of those creatures": d =>
      D_fdc_scripts.st(d, { k: 'propaganda', who: 'self', n: 1, cond: { k: 'untapped' } }),
    "as long as ~ is attacking, creatures can't block unless their controller pays {1} for each of those creatures": d =>
      D_fdc_scripts.st(d, { k: 'taxAct', who: 'self', n: 1, cond: { k: 'attacking' } }),
  },
  'Challenger Troll': {
    "each creature you control with power 4 or greater can't be blocked by more than one creature": d =>
      D_fdc_scripts.st(d, { k: 'blockMax1', who: 'all', f: { types: ['Creature'], ctrl: 'you', powGE: 4 } }),
  },
  "Dragonhawk, Fate's Tempest": {
    'whenever ~ enters or attacks, exile the top x cards of your library, where x is the number of creatures you control with power 4 or greater. you may play those cards until your next end step. at the beginning of your next end step, ~ deals 2 damage to each opponent for each of those cards that are still exiled': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('dragonhawk')], { subj: 'self', label: "Dragonhawk's tempest" }),
           D_fdc_scripts.T('attacks', [D_fdc_scripts.S('dragonhawk')], { subj: 'self', label: "Dragonhawk's tempest" })),
  },
  'Drakuseth, Maw of Flames': {
    'whenever ~ attacks, ~ deals 4 damage to any target and 3 damage to each of up to two other targets': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [{ op: 'damage', who: 't0', n: 4 }, { op: 'damage', who: 't1', n: 3 }, { op: 'damage', who: 't2', n: 3 }], {
        subj: 'self', label: '4 damage and 3 to up to two others',
        tslots: [D_fdc_scripts.ANY, { ...D_fdc_scripts.ANY, opt: true, distinct: true }, { ...D_fdc_scripts.ANY, opt: true, distinct: true }],
      })),
  },
  'Graaz, Unstoppable Juggernaut': {
    "juggernauts you control can't be blocked by walls": d =>
      D_fdc_scripts.st(d, { k: 'cantBeBlockedBy', who: 'all', f: { types: ['Juggernaut'], ctrl: 'you' }, spellF: { types: ['Wall'] } }),
    'other creatures you control have base power and toughness 5/3 and are juggernauts in addition to their other creature types': d => {
      D_fdc_scripts.st(d, { k: 'basePT', who: 'all', f: { types: ['Creature'], ctrl: 'you', other: true }, p: 5, t: 3 });
      D_fdc_scripts.st(d, { k: 'addSub', who: 'all', f: { types: ['Creature'], ctrl: 'you', other: true }, kws: ['Juggernaut'] });
    },
  },
  'Minion of the Mighty': {
    'pack tactics — whenever ~ attacks, if you attacked with creatures with total power 6 or greater this combat, you may put a dragon creature card from your hand onto the battlefield tapped and attacking': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [D_fdc_scripts.S('packTactics')], { subj: 'self', ifc: { k: 'atkGE', n: 6 }, label: 'pack tactics: put a Dragon onto the battlefield' })),
  },
  'Misleading Signpost': {
    'when ~ enters during the declare attackers step, you may reselect which player or permanent target attacking creature is attacking': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('etb', [D_fdc_scripts.S('signpost')], { subj: 'self', ifc: { k: 'attackersStep' }, label: 'reselect an attacker\'s defender', tslots: [{ ...D_fdc_scripts.ATTACKER, opt: true }] })),
  },
  'Myr Battlesphere': {
    "whenever ~ attacks, you may tap x untapped myr you control. if you do, ~ gets +x/+0 until end of turn and deals x damage to the player or planeswalker it's attacking": d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [D_fdc_scripts.S('myrSphere')], { subj: 'self', label: 'tap Myr for +X/+0 and damage' })),
  },
  'Nogi, Draco-Zealot': {
    'whenever ~ attacks, if you control three or more dragons, until end of turn, ~ becomes a dragon with base power and toughness 5/5 and gains flying': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [D_fdc_scripts.S('nogiAtk')], { subj: 'self', ifc: { k: 'control', f: { types: ['Dragon'] }, n: 3 }, label: 'become a 5/5 Dragon with flying' })),
  },
  'Scourge of the Throne': {
    'dethrone': d => { d.dethrone = true; },
    "whenever ~ attacks for the first time each turn, if it's attacking the player with the most life or tied for most life, untap all attacking creatures. after this phase, there is an additional combat phase": d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [D_fdc_scripts.S('scourgeXtra')], { subj: 'self', ifc: { k: 'atkMostLife' }, once: true, label: 'untap attackers, extra combat' })),
  },
  'Seraph of the Sword': {
    'prevent all combat damage that would be dealt to ~': d => D_fdc_scripts.st(d, { k: 'preventAttackers', who: 'self' }),
  },
  'Steel Hellkite': {
    '{x}: destroy each nonland permanent with mana value x whose controller was dealt combat damage by ~ this turn. activate only once each turn': d =>
      D_fdc_scripts.abil(d, { label: 'Destroy MV X', mana: { generic: 0, x: 1 }, xFromMana: true, once: true, effects: [D_fdc_scripts.S('hellkiteX')] }),
  },
  'Surrak, the Hunt Caller': {
    'formidable — at the beginning of combat on your turn, if creatures you control have total power 8 or greater, target creature you control gains haste until end of turn': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('beginCombat', [D_fdc_scripts.S('surrakForm')], { pl: 'you', label: 'formidable: haste', tslots: [D_fdc_scripts.YOUR_CREATURE] })),
  },
  "Tyrant's Familiar": {
    'lieutenant — as long as you control your commander, ~ gets +2/+2 and has "whenever ~ attacks, it deals 7 damage to target creature defending player controls."': d => {
      D_fdc_scripts.st(d, { k: 'pt', who: 'self', p: 2, t: 2, cond: { k: 'ctlCommander' } });
      D_fdc_scripts.trig(d, D_fdc_scripts.T('attacks', [{ op: 'damage', who: 't0', n: 7 }], { subj: 'self', ifc: { k: 'ctlCommander' }, label: 'lieutenant: 7 damage', tslots: [{ who: 'perm', f: { types: ['Creature'], defP: true }, harm: true }] }));
    },
  },
  'Unnatural Growth': {
    'at the beginning of each combat, double the power and toughness of each creature you control until end of turn': d =>
      D_fdc_scripts.trig(d, D_fdc_scripts.T('beginCombat', [D_fdc_scripts.S('unnatural')], { label: 'double PT of your creatures' })),
  },
  };
  })(),
  // from b3-scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'Sword of Feast and Famine': {
    'equipped creature gets +2/+2 and has protection from black and from green': d => D_b3_scripts.st(d, { k: 'pt', who: 'attached', p: 2, t: 2 }, { k: 'kw', who: 'attached', kws: ['protection from black', 'protection from green'] }),
    'whenever equipped creature deals combat damage to a player, that player discards a card and you untap all lands you control': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('combatDamagePlayer', [D_b3_scripts.S('feastFamine')], { subj: 'attached', label: 'that player discards; untap your lands' })),
  },
  'Maze of Ith': {
    '{t}: untap target attacking creature. prevent all combat damage that would be dealt to and dealt by that creature this turn': d =>
      D_b3_scripts.abil(d, { label: 'Untap target attacking creature; prevent its combat damage', tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true } }], effects: [D_b3_scripts.S('maze')] }),
  },
  'Brotherhood Regalia': {
    "equipped creature has ward {2}, is an assassin in addition to its other types, and can't be blocked": d =>
      D_b3_scripts.st(d, { k: 'wardN', who: 'attached', n: 2 }, { k: 'addSub', who: 'attached', add: ['Assassin'] } as D_b3_scripts.Static, { k: 'unblockable', who: 'attached' }),
  },
  'Champion of Lambholt': {
    "creatures with power less than ~'s power can't block creatures you control": d => D_b3_scripts.st(d, { k: 'lambholt', who: 'self' }),
  },
  'Sphere of Safety': {
    "creatures can't attack you or planeswalkers you control unless their controller pays {x} for each of those creatures, where x is the number of enchantments you control": d => D_b3_scripts.st(d, { k: 'sphereSafety', who: 'self' }),
  },
  'Aurelia, the Warleader': {
    'whenever ~ attacks for the first time each turn, untap all creatures you control. after this phase, there is an additional combat phase': d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('attacks', [{ op: 'untap', who: { all: D_b3_scripts.YOUR_CREATURES } }, { op: 'extraCombat' }], { subj: 'self', ifc: { k: 'srcAtkFirst' }, label: 'untap creatures; additional combat' })),
  },
  'Reconnaissance': {
    '{0}: remove target attacking creature you control from combat and untap it': d =>
      D_b3_scripts.abil(d, { label: 'Remove target attacking creature you control from combat and untap it', mana: D_b3_scripts.cost(0), tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', attacking: true } }], effects: [D_b3_scripts.S('recon')] }),
  },
  'Delney, Streetwise Lookout': {
    "creatures you control with power 2 or less can't be blocked by creatures with power 3 or greater": d => D_b3_scripts.st(d, { k: 'delneyBlock', who: 'self' }),
    'if a triggered ability of a creature you control with power 2 or less triggers, that ability triggers an additional time': d => D_b3_scripts.st(d, { k: 'delneyTwice', who: 'self' }),
  },
  'Kardur, Doomscourge': {
    'when ~ enters, until your next turn, creatures your opponents control attack each combat if able and attack a player other than you if able': d => D_b3_scripts.trig(d, D_b3_scripts.T('etb', [D_b3_scripts.S('kardur')], { subj: 'self', label: 'opponents attack each combat' })),
  },
  };
  })(),
  // from b4-scripts (22 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  // ---- 4a: spree / modal ----
  'Great Train Heist': {
    "+ {2}{r} — untap all creatures you control. if it's your combat phase, there is an additional combat phase after this phase": d =>
      D_b4_scripts.mode(d, 0, { effects: [{ op: 'untap', who: D_b4_scripts.YOUR_CREATURES }, D_b4_scripts.S('gthCombat')] }),
    '+ {r} — choose target opponent. whenever a creature you control deals combat damage to that player this turn, create a tapped treasure token': d =>
      D_b4_scripts.mode(d, 2, { tslots: [{ who: 'opp', harm: true }], effects: [D_b4_scripts.S('gthWatch')] }),
  },
  'Rankle, Master of Pranks': {
    'whenever ~ deals combat damage to a player, choose any number —\n• each player discards a card.\n• each player loses 1 life and draws a card.\n• each player sacrifices a creature': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('combatDamagePlayer', [], { subj: 'self', label: 'choose any number', modes: { min: 0, max: 3, list: [
        { label: 'Each player discards a card', effects: [{ op: 'discard', n: 1, pl: 'all', random: false }] },
        { label: 'Each player loses 1 life and draws a card', effects: [{ op: 'lose', n: 1, pl: 'all' }, { op: 'draw', n: 1, pl: 'all' }] },
        { label: 'Each player sacrifices a creature', effects: [{ op: 'sac', n: 1, pl: 'all', f: { types: ['Creature'] }, text: 'creature' }] },
      ] } })),
  },
  'Twenty-Toed Toad': {
    'your maximum hand size is twenty': d => { d.maxHand20 = true; },
    'whenever ~ attacks, you win the game if there are twenty or more counters on it or you have twenty or more cards in hand': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('attacks', [{ op: 'if', cond: { k: 'or', or: [{ k: 'selfCtrsGE', n: 20 }, { k: 'handGE', n: 20 }] }, sub: [{ op: 'winGame' }] } as D_b4_scripts.Effect], { subj: 'self', label: 'you win the game if it has twenty counters or you have twenty cards in hand' })),
  },
  'Dolmen Gate': {
    'prevent all combat damage that would be dealt to attacking creatures you control': d =>
      (d.replacements ??= []).push({ ev: 'damage', combat: true, f: { types: ['Creature'], ctrl: 'you', attacking: true }, instead: { k: 'prevent' } }),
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
    "when ~ dies, return it to the battlefield tapped and transformed under its owner's control": d => D_b4_scripts.trig(d, D_b4_scripts.T('dies', [{ op: 'script', kind: 'ojerDies' }], { subj: 'self', label: 'return tapped and transformed' })),
    "if a red source you control would deal an amount of noncombat damage less than ~'s power to an opponent, that source deals damage equal to ~'s power instead": d =>
      (d.replacements ??= []).push({ ev: 'damage', srcYou: true, colors: ['R'], combat: false, pl: 'opp', toPlayersOnly: true, ltSrcPow: true, instead: { k: 'raiseToSrcPow' } }),
  },
  'Losheel, Clockwork Scholar': {
    'prevent all combat damage that would be dealt to attacking artifact creatures you control': d =>
      (d.replacements ??= []).push({ ev: 'damage', combat: true, f: { types: ['Artifact', 'Creature'], ctrl: 'you', attacking: true }, instead: { k: 'prevent' } }),
  },
  'Crystal Barricade': {
    'prevent all noncombat damage that would be dealt to other creatures you control': d =>
      (d.replacements ??= []).push({ ev: 'damage', combat: false, f: { types: ['Creature'], ctrl: 'you' }, notSelf: true, instead: { k: 'prevent' } }),
  },
  'Neheb, the Eternal': {
    'at the beginning of each of your postcombat main phases, add {r} for each 1 life your opponents have lost this turn': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('main2', [D_b4_scripts.S('neheb')], { pl: 'you', label: 'add R for each life opponents lost this turn' })),
  },
  'Herald of Secret Streams': {
    "creatures you control with +1/+1 counters on them can't be blocked": d => D_b4_scripts.st(d, { k: 'unblockable', who: 'all', f: { ctrl: 'you', types: ['Creature'], ctr: '+1/+1' } }),
  },
  'Silent Arbiter': {
    'no more than one creature can attack each combat': d => D_b4_scripts.st(d, { k: 'atkMaxAll', who: 'self', n: 1 }),
    'no more than one creature can block each combat': d => D_b4_scripts.st(d, { k: 'blkMaxAll', who: 'self', n: 1 }),
  },
  'The Black Gate': {
    "{1}{b}, {t}: choose a player with the most life or tied for most life. target creature can't be blocked by creatures that player controls this turn": d =>
      D_b4_scripts.abil(d, { label: "Choose a player with the most life; target creature can't be blocked by creatures that player controls this turn", mana: { generic: 1, B: 1 }, tap: true, tslots: [{ who: 'perm', f: { types: ['Creature'] }, harm: false }], effects: [D_b4_scripts.S('blackGate')] }),
  },
  'Crawlspace': {
    'no more than two creatures can attack you each combat': d => D_b4_scripts.st(d, { k: 'atkMeMax', who: 'self', n: 2 }),
  },
  'Sting, the Glinting Dagger': {
    "equipped creature has first strike as long as it's blocking or blocked by a goblin or orc": d => D_b4_scripts.st(d, { k: 'stingFS', who: 'self' }),
  },
  'Tetsuko Umezawa, Fugitive': {
    "creatures you control with power or toughness 1 or less can't be blocked": d => D_b4_scripts.st(d, { k: 'unblockable', who: 'all', f: { ctrl: 'you', types: ['Creature'], ptOrLE: 1 } }),
  },
  'Gingerbrute': {
    "{1}: ~ can't be blocked this turn except by creatures with haste": d =>
      D_b4_scripts.abil(d, { label: "Can't be blocked this turn except by creatures with haste", mana: { generic: 1 }, effects: [{ op: 'grant', who: 'self', kw: ['_hasteonly'] }] }),
  },
  'Brave the Sands': {
    'each creature you control can block an additional creature each combat': d => D_b4_scripts.st(d, { k: 'extraBlockS', who: 'self', n: 1 }),
  },
  'Port Razer': {
    "~ can't attack a player it has already attacked this turn": d => { d.noReattack = true; },
  },
  'Sakashima of a Thousand Faces': {
    "you may have ~ enter as a copy of another creature you control, except it has ~'s other abilities": d => { (d.asEnters ??= []).push(D_b4_scripts.D('sakashima')); },
    'the "legend rule" doesn\'t apply to permanents you control': d => D_b4_scripts.st(d, { k: 'noLegendRuleAll', who: 'self' }),
  },
  "Phantasmal Image": {
    'you may have ~ enter as a copy of any creature on the battlefield, except it\'s an illusion in addition to its other types and it has "when ~ becomes the target of a spell or ability, sacrifice it."': d => { (d.asEnters ??= []).push(D_b4_scripts.D('phantasmal')); },
  },
  'Delina, Wild Mage': {
    'whenever ~ attacks, choose target creature you control, then roll a d20': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('attacks', [D_b4_scripts.D('delina')], { subj: 'self', label: 'choose target creature you control, then roll a d20', tslots: [D_b4_scripts.YOUR_CREATURE_T] })),
    '1—14 | create a tapped and attacking token that\'s a copy of that creature, except it\'s not legendary and it has "at end of combat, exile ~."': () => {},
    '15—20 | create one of those tokens. you may roll again': () => {},
  },
  'Auton Soldier': {
    "you may have ~ enter as a copy of any creature on the battlefield, except it isn't legendary, is an artifact in addition to its other types, and has myriad": d => { (d.asEnters ??= []).push(D_b4_scripts.D('auton')); },
  },
  };
  })(),
  // from b4e-scripts (3 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, TREASURE, diesReturn, grantEot, CD_PLAYER_DRAW, B4E_SCRIPTS } = D_b4e_scripts;
  return {
  'Herd Heirloom': {
    '{t}: until end of turn, target creature you control with power 4 or greater gains trample and "whenever ~ deals combat damage to a player, draw a card."': d =>
      D_b4e_scripts.abil(d, { label: 'Target creature you control with power 4 or greater gains trample and a combat-damage draw trigger', tap: true, effects: [{ op: 'grant', who: 't0', kw: ['trample'] }, D_b4e_scripts.grantEot({ grant: { triggers: [D_b4e_scripts.CD_PLAYER_DRAW] } })],
        tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', powGE: 4 } }] }),
  },
  'Odric, Lunarch Marshal': {
    'at the beginning of each combat, creatures you control gain first strike until end of turn if a creature you control has first strike. the same is true for flying, deathtouch, double strike, haste, hexproof, indestructible, lifelink, menace, reach, skulk, trample, and vigilance': d =>
      D_b4e_scripts.trig(d, D_b4e_scripts.T('beginCombat', [D_b4e_scripts.E('odric')], { pl: 'any', label: 'creatures you control gain each keyword a creature you control has' })),
  },
  'Kaldra Compleat': {
    'equipped creature gets +5/+5 and has first strike, trample, indestructible, haste, and "whenever ~ deals combat damage to a creature, exile that creature."': d => {
      D_b4e_scripts.st(d, { k: 'pt', who: 'attached', p: 5, t: 5 }, { k: 'kw', who: 'attached', kws: ['first strike', 'trample', 'indestructible', 'haste'] });
      D_b4e_scripts.trig(d, D_b4e_scripts.T('combatDamageCreature', [{ op: 'exile', who: 'ev' }], { subj: 'attached', label: 'exile that creature' }));
    },
  },
  };
  })(),
  // from b4f-scripts (12 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, CREATURE, YOUR_CREATURE, ANY, GY_CREATURE, B4F_SCRIPTS } = D_b4f_scripts;
  return {
  "Hunter's Insight": {
    'choose target creature you control. whenever that creature deals combat damage to a player or planeswalker this turn, draw that many cards': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('hunters')], [D_b4f_scripts.YOUR_CREATURE]),
  },
  'Skrelv, Defector Mite': {
    "{w/p}, {t}: choose a color. another target creature you control gains toxic 1 and hexproof from that color until end of turn. it can't be blocked by creatures of that color this turn": d =>
      D_b4f_scripts.abil(d, { label: 'Another target creature you control gains toxic 1 and hexproof from the chosen color', mana: { generic: 0, phy: ['W'] }, tap: true, effects: [D_b4f_scripts.E('skrelv')], tslots: [{ ...D_b4f_scripts.YOUR_CREATURE, f: { types: ['Creature'], ctrl: 'you', other: true } }] }),
  },
  'Anim Pakal, Thousandth Moon': {
    'whenever you attack with one or more non-gnome creatures, put a +1/+1 counter on ~, then create x 1/1 colorless gnome artifact creature tokens that are tapped and attacking, where x is the number of +1/+1 counters on ~': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('youAttack', [D_b4f_scripts.E('anim')], { pl: 'you', label: 'Gnome tokens tapped and attacking' })),
  },
  'Sephiroth, Fabled SOLDIER // Sephiroth, One-Winged Angel': {
    'whenever another creature dies, target opponent loses 1 life and you gain 1 life. if this is the fourth time this ability has resolved this turn, transform ~': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('dies', [D_b4f_scripts.E('sephDie')], { subj: 'other', f: { types: ['Creature'] }, label: 'target opponent loses 1 life and you gain 1 life' })),
    'back face: super nova — as ~ transforms into ~, you get an emblem with "whenever a creature dies, target opponent loses 1 life and you gain 1 life."': () => { /* the emblem is created by the transform in sephDie */ },
    'back face: whenever ~ attacks, you may sacrifice any number of other creatures. if you do, draw that many cards': d => {
      if (d.back) (d.back.triggers ??= []).push(D_b4f_scripts.T('attacks', [D_b4f_scripts.E('sephBackAtk')], { subj: 'self', label: 'you may sacrifice any number of other creatures' }));
    },
  },
  'Kediss, Emberclaw Familiar': {
    'whenever a commander you control deals combat damage to an opponent, it deals that much damage to each other opponent': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('combatDamagePlayer', [D_b4f_scripts.E('kediss')], { subj: 'any', f: { ctrl: 'you', cmdr: 'own' }, pl: 'opp', label: 'it deals that much damage to each other opponent' })),
  },
  'Zopandrel, Hunger Dominus': {
    'at the beginning of each combat, double the power and toughness of each creature you control until end of turn': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('beginCombat', [D_b4f_scripts.E('zopandrel')], { pl: 'any', label: 'double power and toughness' })),
  },
  'Full Throttle': {
    'after this main phase, there are two additional combat phases': d =>
      D_b4f_scripts.spell(d, [D_b4f_scripts.E('fullThrottle')]),
    'at the beginning of each combat this turn, untap all creatures that attacked this turn': () => { /* handled by the delayed combat trigger above */ },
  },
  'Balefire Dragon': {
    'whenever ~ deals combat damage to a player, it deals that much damage to each creature that player controls': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('combatDamagePlayer', [D_b4f_scripts.E('balefire')], { subj: 'self', label: 'damage to each creature that player controls' })),
  },
  'No Mercy': {
    'whenever a creature deals damage to you, destroy it': d => {
      D_b4f_scripts.trig(d, D_b4f_scripts.T('damagePlayer', [D_b4f_scripts.E('noMercy')], { subj: 'any', f: { types: ['Creature'] }, pl: 'you', label: 'destroy it' }));
      D_b4f_scripts.trig(d, D_b4f_scripts.T('combatDamagePlayer', [D_b4f_scripts.E('noMercy')], { subj: 'any', f: { types: ['Creature'] }, pl: 'you', label: 'destroy it' }));
    },
  },
  'Ancient Silver Dragon': {
    'whenever ~ deals combat damage to a player, roll a d20. draw cards equal to the result. you have no maximum hand size for the rest of the game': d =>
      D_b4f_scripts.trig(d, D_b4f_scripts.T('combatDamagePlayer', [D_b4f_scripts.E('silverDragon')], { subj: 'self', label: 'roll a d20' })),
  },
  'Sneak Attack': {
    '{r}: you may put a creature card from your hand onto the battlefield. that creature gains haste. sacrifice the creature at the beginning of the next end step': d =>
      D_b4f_scripts.abil(d, { label: 'Put a creature card from your hand onto the battlefield', mana: { generic: 0, R: 1 }, effects: [D_b4f_scripts.E('sneak')] }),
  },
  'Frostcliff Siege': {
    'as ~ enters, choose jeskai or temur.\n• jeskai — whenever one or more creatures you control deal combat damage to a player, draw a card.\n• temur — creatures you control get +1/+0 and have trample and haste': d => {
      d.asEnters = [...(d.asEnters ?? []), D_b4f_scripts.E('frostEnter')];
      D_b4f_scripts.trig(d, D_b4f_scripts.T('combatDamagePlayer', [D_b4f_scripts.E('frostDraw')], { subj: 'any', f: { ctrl: 'you', types: ['Creature'] }, pl: 'opp', batch: true, label: 'Jeskai — draw a card' }));
    },
  },
  };
  })(),
  // from b4g-scripts (9 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Uro, Titan of Nature's Wrath": {
    "when uro enters, sacrifice it unless it escaped": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('uroSac')], { subj: 'self', label: 'sacrifice it unless it escaped' })),
    "whenever uro enters or attacks, you gain 3 life and draw a card, then you may put a land card from your hand onto the battlefield": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('uroEtb')], { subj: 'self', label: 'gain 3, draw, may put a land' }), D_b4g_scripts.T('attacks', [D_b4g_scripts.E('uroEtb')], { subj: 'self', label: 'gain 3, draw, may put a land' })),
  },
  "Orim's Chant": {
    "target player can't cast spells this turn. if ~ was kicked, creatures can't attack this turn": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('orim')], [D_b4g_scripts.PLAYER]),
  },
  "Ghalta and Mavren": {
    "whenever you attack, choose one —\n• create a tapped and attacking x/x green dinosaur creature token with trample, where x is the greatest power among other attacking creatures.\n• create x 1/1 white vampire creature tokens with lifelink, where x is the number of other attacking creatures": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('youAttack', [D_b4g_scripts.E('ghalta')], { pl: 'you', label: 'choose one' })),
  },
  "Aurelia, the Law Above": {
    "whenever a player attacks with three or more creatures, you draw a card": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('youAttack', [D_b4g_scripts.E('aurelia3')], { pl: 'any', ifc: { k: 'evAmtGE', n: 3 }, label: 'draw a card' })),
    "whenever a player attacks with five or more creatures, ~ deals 3 damage to each of your opponents and you gain 3 life": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('youAttack', [D_b4g_scripts.E('aurelia5')], { pl: 'any', ifc: { k: 'evAmtGE', n: 5 }, label: 'deal 3 and gain 3' })),
  },
  "Chart a Course": {
    "draw two cards. then discard a card unless you attacked this turn": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('chart')]),
  },
  "Ainok Strike Leader": {
    "whenever you attack with ~ and/or your commander, for each opponent, create a 1/1 red goblin creature token that's tapped and attacking that player": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('youAttack', [D_b4g_scripts.E('ainok')], { pl: 'you', label: 'attacking Goblins' })),
  },
  "Generous Plunderer": {
    "whenever ~ attacks, it deals damage to defending player equal to the number of artifacts they control": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('attacks', [D_b4g_scripts.E('plunderer')], { subj: 'self', label: 'damage equal to artifacts' })),
  },
  "Dragon's Rage Channeler": {
    "delirium — as long as there are four or more card types among cards in your graveyard, ~ gets +2/+2, has flying, and attacks each combat if able": d => D_b4g_scripts.st(d, { k: 'pt', who: 'self', p: 2, t: 2, cond: { k: 'delirium' } }, { k: 'kw', who: 'self', kws: ['flying'], cond: { k: 'delirium' } }, { k: 'mustAttack', who: 'self', cond: { k: 'delirium' } }),
  },
  "The Last Agni Kai": {
    "target creature you control fights target creature an opponent controls. if the creature the opponent controls is dealt excess damage this way, add that much {r}": d => D_b4g_scripts.spell(d, [D_b4g_scripts.E('agni')], [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }, { who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }]),
    "until end of turn, you don't lose unspent red mana as steps and phases end": () => { /* handled with the fight */ },
  },
  };
  })(),
  // from p3d-scripts (9 cards)
  ...(() => {
  const { S, T, trig, stat, ATTACKED, boast, P3D_BOAST, P3D_SCRIPTS } = D_p3d_scripts;
  return {
  'Curse of Vitality': { [D_p3d_scripts.ATTACKED + 'you gain 2 life. each opponent attacking that player does the same']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('attackPlayer', 'vitality', 'attacked', 'you gain 2 life; each opponent attacking that player does the same')) },
  'Curse of Verbosity': { [D_p3d_scripts.ATTACKED + 'you draw a card. each opponent attacking that player does the same']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('attackPlayer', 'verbosity', 'attacked', 'you draw a card; each opponent attacking that player does the same')) },
  'Curse of Bounty': { [D_p3d_scripts.ATTACKED + 'untap all nonland permanents you control. each opponent attacking that player untaps all nonland permanents they control']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('attackPlayer', 'bounty', 'attacked', 'untap all nonland permanents; each opponent attacking that player does the same')) },
  'Curse of the Forsaken': { ['whenever a creature attacks enchanted player, its controller gains 1 life']: d => D_p3d_scripts.trig(d, D_p3d_scripts.T('attacks', 'forsaken', 'attacksIt', 'its controller gains 1 life', { subj: 'any' })) },
  'Curse of the Nightly Hunt': { ['creatures enchanted player controls attack each combat if able']: d => D_p3d_scripts.stat(d, { k: 'mustAttack', who: 'p3dEnc' } as D_p3d_scripts.Static) },
  'Ardenn, Intrepid Archaeologist': { 'at the beginning of combat on your turn, you may attach any number of auras and equipment you control to target permanent or player': d => D_p3d_scripts.trig(d,
      { on: 'x', ev: 'beginCombat', pl: 'you', label: 'you may attach any number of Auras and Equipment you control to target permanent or player', tslots: [{ who: 'p3dPermPlayer' }], effects: [D_p3d_scripts.S('ardenn')] }) },
  'Varragoth, Bloodsky Sire': { 'boast — {1}{b}: target player searches their library for a card, then shuffles and puts that card on top': D_p3d_scripts.boast('Boast — {1}{B}: Target player searches their library for a card, then shuffles and puts that card on top', 'varragoth', { mana: { generic: 1, B: 1 } as never, tslots: [{ who: 'player' }] }) },
  'Broadside Bombardiers': { 'boast — sacrifice another creature or artifact: ~ deals damage equal to 2 plus the sacrificed permanent\'s mana value to any target': D_p3d_scripts.boast('Boast — Sacrifice another creature or artifact: deals damage equal to 2 plus the sacrificed permanent\'s mana value to any target', 'broadside', { sacF: { f: { anyType: ['Creature', 'Artifact'] }, n: 1, other: true }, tslots: [{ who: 'any' }] }) },
  'Birgi, God of Storytelling // Harnfel, Horn of Bounty': { 'creatures you control can boast twice during each of your turns rather than once': d => { d.p3dBoastTwice = true; } },
  };
  })(),
  // from p4b-scripts (2 cards)
  ...(() => {
  const { S, P4B_SCRIPTS, NL, airbendTrig, MORE, manyAir, ALLY, MORE2 } = D_p4b_scripts;
  return {
  "Airbender's Reversal": {
    'choose one —\n• destroy target attacking creature.\n• airbend target creature you control': d => {
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Destroy target attacking creature', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
        { label: 'Airbend target creature you control', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }], effects: [D_p4b_scripts.S('airbendTargets')] },
      ] } };
    },
  },
  'Appa, Loyal Sky Bison': {
    'whenever ~ enters or attacks, choose one —\n• target creature you control gains flying until end of turn.\n• airbend another target nonland permanent you control': d => {
      const modes = { min: 1, max: 1, list: [
        { label: 'Target creature you control gains flying until end of turn', tslots: [{ who: 'perm' as const, f: { types: ['Creature'], ctrl: 'you' as const } }], effects: [{ op: 'grant', who: 't0', kw: ['flying'], until: 'eot' } as D_p4b_scripts.Effect] },
        { label: 'Airbend another target nonland permanent you control', tslots: [{ who: 'perm' as const, f: { notTypes: ['Land'], ctrl: 'you' as const, other: true } }], effects: [D_p4b_scripts.S('airbendTargets')] },
      ] };
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'choose one', modes, effects: [] });
      (d.triggers ??= []).push({ on: 'x', ev: 'attacks', subj: 'self', label: 'choose one', modes, effects: [] });
    },
  },
  };
  })(),
};

export function h_b3_run_feastFamine(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const pid = ctx.item.event?.player;
      if (pid !== undefined) { const q = g.players[pid]; const cs = S_b3_run.pickCards(api, '', pid, [...q.hand], 1, 1, 'hand', `${srcName}: discard a card.`); once('d', () => { if (cs[0] && q.hand.includes(cs[0])) S_b3_run.discardCard(g, cs[0]); }); }
      once('u', () => { for (const c of P.battlefield) if (S_b3_run.isType(c, 'Land')) c.tapped = false; S_b3_run.log(g, `${P.name} untaps all lands they control.`); });
      return true; }
}

export function h_b3_run_maze(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const c = S_b3_run.tgt(g, ctx); once('x', () => { if (!c || !S_b3_run.findCard(g, c.uid)) return; c.tapped = false; c.mazeT = g.turn; S_b3_run.log(g, `${S_b3_run.nm(c)} is untapped; combat damage to and from it is prevented this turn.`); }); return true; }
}

export function h_b3_run_recon(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{ const c = S_b3_run.tgt(g, ctx); once('x', () => { if (!c || !S_b3_run.findCard(g, c.uid)) return; delete c.attacking; delete c.blocking; delete c.blockedBy; delete c.atkPw; c.tapped = false; for (const b of S_b3_run.allBf(g)) if (b.blocking === c.uid) delete b.blocking; S_b3_run.log(g, `${S_b3_run.nm(c)} is removed from combat and untapped.`); }); return true; }
}

export function h_b3_run_kardur(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx);
      once('x', () => { for (const o of S_b3_run.opponents(g, me)) for (const c of o.battlefield) if (S_b3_run.isType(c, 'Creature')) c.kardurBy = me; S_b3_run.log(g, `Until ${P.name}'s next turn, creatures opponents control attack each combat if able and attack a player other than ${P.name} if able.`); void src; });
      return true; }
}

export // ---- 4a: spree / modal ----
function h_b4_run_gthCombat(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { if (g.active === me && S_b4_run.COMBAT_STEPS.includes(g.step)) { g.extraAfterCombat = (g.extraAfterCombat ?? 0) + 1; S_b4_run.log(g, `${P.name} will get an additional combat phase after this combat.`); } }); return true;
}

export function h_b4_run_gthWatch(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const opp = S_b4_run.playerTarget(api); if (opp === undefined) return;
      g.turnWatch = [...(g.turnWatch ?? []).filter(w => w.turn === g.turn), { turn: g.turn, ev: 'combatDamagePlayer', toPlayer: opp, subjCtl: me, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'create a tapped Treasure', effects: [{ op: 'token', n: 1, pl: 'you', tok: S_b4_run.TREASURE, tapped: true }] }];
      S_b4_run.log(g, `${srcName}: whenever a creature ${P.name} controls deals combat damage to ${g.players[opp].name} this turn, ${P.name} creates a tapped Treasure.`);
    }); return true;
}

export function h_b4_run_neheb(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => { const n = S_b4_run.opponents(g, me).reduce((t, o) => t + ((o.lostLife ?? 0)), 0); for (let i = 0; i < n; i++) S_b4_run.poolAdd(P, 'R', S_b4_run.findCard(g, ctx.item.sourceUid)); S_b4_run.log(g, `${P.name} adds ${n} {R} (${srcName}).`); }); return true;
}

export function h_b4_run_blackGate(api: S_b4_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  void key;
  void S_b4_run.createToken;
once('x', () => {
      const c = S_b4_run.tgt(g, ctx); if (!c) return;
      const alive = g.players.filter(q => !q.lost); const m = Math.max(...alive.map(q => q.life));
      const cands = alive.filter(q => q.life === m).map(q => q.id);
      const pid = cands.length === 1 ? cands[0] : api.ask<number>(key + ':p', { pid: me, kind: 'player', players: cands, text: `${srcName}: choose a player with the most life or tied for most life.` });
      c.noBlockByP = { pid, t: g.turn }; S_b4_run.log(g, `${S_b4_run.nm(c)} can't be blocked by creatures ${g.players[pid].name} controls this turn.`);
    }); return true;
}

export // ================= copy effects =================
function h_b4d_run_sakashima_phantasmal_auton(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const s = ctx.item.card; if (!s || s.origId) return true;
      const cands = (kind === 'sakashima' ? P.battlefield : S_b4d_run.allBf(g)).filter(c => c !== s && S_b4d_run.isType(c, 'Creature'));
      if (!cands.length) return true;
      const [t] = S_b4d_run.pickCards(api, ':cp', me, cands, 0, 1, 'battlefield', `${srcName}: you may have it enter as a copy of ${kind === 'sakashima' ? 'another creature you control' : 'any creature on the battlefield'}.`);
      if (!t) return true;
      once('x', () => {
        if (kind === 'sakashima') {
          S_b4d_run.becomeCopy(g, s, t, {});
          const d = { ...S_b4d_run.CARDS[s.id] }; d.statics = [...(d.statics ?? []), { k: 'noLegendRuleAll', who: 'self' } as never]; d.keywords = [...new Set([...(d.keywords ?? []), 'partner'])]; (d as S_b4d_run.CardDef & { partnerKind?: string }).partnerKind = 'partner';
          S_b4d_run.CARDS[s.id] = d;
        } else if (kind === 'phantasmal') {
          S_b4d_run.becomeCopy(g, s, t, { addSub: ['Illusion'] });
          const d = { ...S_b4d_run.CARDS[s.id] }; d.triggers = [...(d.triggers ?? []), { on: 'x', ev: 'targeted', subj: 'self', label: 'When this creature becomes the target of a spell or ability, sacrifice it.', effects: [{ op: 'sacUid', who: 'self' }] } as S_b4d_run.TriggerDef];
          S_b4d_run.CARDS[s.id] = d;
        } else {
          S_b4d_run.becomeCopy(g, s, t, { nonlegendary: true, addTypes: ['Artifact'] });
          const d = { ...S_b4d_run.CARDS[s.id] }; d.triggers = [...(d.triggers ?? []), { on: 'x', ev: 'attacks', subj: 'self', label: 'Myriad', effects: [{ op: 'script', kind: 'b4d:myriad' }] } as S_b4d_run.TriggerDef];
          S_b4d_run.CARDS[s.id] = d;
        }
        S_b4d_run.layer(g);
      });
      return true;
    }
}

export function h_b4d_run_delina(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const t = S_b4d_run.tgt(g, ctx); const dsrc = src;
      let i = 0;
      for (;;) {
        const rk = `roll${i}`; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(S_b4d_run.rand(g) * 20);
        const r = ctx.ans[rk] as number;
        const again = r >= 15 ? S_b4d_run.yes(api, `:again${i}`, me, `${srcName} rolled ${r}. Roll again?`) : false;
        once(`mk${i}`, () => {
          S_b4d_run.log(g, `${srcName} rolls a ${r}.`);
          if (!t || !S_b4d_run.findCard(g, t.uid)) return;
          const foes = S_b4d_run.opponents(g, me);
          const pws = foes.flatMap(o => o.battlefield.filter(c => S_b4d_run.isType(c, 'Planeswalker')));
          let atkLike: S_b4d_run.Card | undefined = dsrc && dsrc.attacking !== undefined ? dsrc : undefined;
          if (foes.length + pws.length > 1) {
            const opts = [...foes.map(o => o.name), ...pws.map(w => `${S_b4d_run.nm(w)} (${g.players[S_b4d_run.ctl(w)].name})`)];
            const pick = api.ask<string>(key + `:vs${i}`, { pid: me, kind: 'color', options: opts, text: `${srcName}: the token enters tapped and attacking. Choose what it attacks.` });
            const oi = opts.indexOf(pick);
            if (oi >= 0 && oi < foes.length) atkLike = { ...(dsrc ?? t), attacking: foes[oi].id, atkPw: undefined } as S_b4d_run.Card;
            else if (oi >= foes.length) { const w = pws[oi - foes.length]; atkLike = { ...(dsrc ?? t), attacking: S_b4d_run.ctl(w), atkPw: w.uid } as S_b4d_run.Card; }
          } else if (!atkLike && foes.length) atkLike = { ...(dsrc ?? t), attacking: foes[0].id } as S_b4d_run.Card;
          const c = S_b4d_run.tokenCopyOf(g, me, t, { nl: true, triggers: [{ on: 'x', ev: 'endCombat', label: 'At end of combat, exile this token.', effects: [{ op: 'exile', who: 'self' }] } as S_b4d_run.TriggerDef] }, { tapped: true, attackingLike: atkLike });
          if (atkLike?.attacking !== undefined) { c.attacking = atkLike.attacking; if (atkLike.atkPw !== undefined) c.atkPw = atkLike.atkPw; c.atkT = g.turn; c.blockedBy = []; }
        });
        if (!again) break;
        i++; if (i > 50) break;
      }
      return true;
    }
}

export function h_b4d_run_myriad(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      if (!src || src.attacking === undefined) return true;
      const others = g.players.filter(o => o.id !== me && !o.lost && o.id !== src.attacking);
      for (const o of others) {
        if (!S_b4d_run.yes(api, `:my${o.id}`, me, `Myriad: create a token copy of ${S_b4d_run.nm(src)} tapped and attacking ${o.name} or a planeswalker they control?`)) continue;
        const pws = o.battlefield.filter(c => S_b4d_run.isType(c, 'Planeswalker') && S_b4d_run.canBeAttackedPw(g, c));
        let pw: S_b4d_run.Card | undefined;
        if (pws.length) {
          const opts = [o.name, ...pws.map(S_b4d_run.nm)];
          const pick = api.ask<string>(key + `:pw${o.id}`, { pid: me, kind: 'color', options: opts, text: `Myriad: the token attacks ${o.name} or a planeswalker they control.` });
          pw = pws.find(w => S_b4d_run.nm(w) === pick);
        }
        once(`my${o.id}`, () => {
          const base = S_b4d_run.CARDS[src.origId ?? src.id] ?? S_b4d_run.def(src);
          const d: S_b4d_run.CardDef = { ...base, id: `${base.id}#myriad${g.nextUid}`, legendary: false };
          d.typeLine = d.typeLine?.replace(/^Legendary /, '');
          S_b4d_run.CARDS[d.id] = d;
          const tok = S_b4d_run.createToken(g, me, d.id, { tapped: true, attackingLike: { ...src, attacking: o.id } as S_b4d_run.Card });
          tok.attacking = o.id; tok.atkT = g.turn; tok.blockedBy = []; if (pw) tok.atkPw = pw.uid;
          S_b4d_run.log(g, `Myriad: a token copy of ${S_b4d_run.nm(src)} attacks ${pw ? `${S_b4d_run.nm(pw)} (${o.name})` : o.name}.`);
          S_b4d_run.delayed(g, ctx, 'endCombat', g.turn - 1, `exile ${S_b4d_run.nm(tok)} (myriad)`, [{ op: 'exile', who: `uid:${tok.uid}` } as S_b4d_run.Effect]);
        });
      }
      return true;
    }
}

export function h_b4e_run_odric(api: S_b4e_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
once('x', () => {
      const kws = ['first strike', 'flying', 'deathtouch', 'double strike', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'skulk', 'trample', 'vigilance'];
      const mine = P.battlefield.filter(c => S_b4e_run.isType(c, 'Creature'));
      const gained = kws.filter(k => mine.some(c => S_b4e_run.hasKw(c, k)));
      for (const c of mine) c.kw = [...(c.kw ?? []), ...gained.filter(k => !(c.kw ?? []).includes(k))];
      if (gained.length) S_b4e_run.log(g, `Creatures ${P.name} control${P.name === 'You' ? '' : 's'} gain ${gained.join(', ')} until end of turn.`);
    }); return true;
}

export function h_b4f_run_zopandrel(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { for (const c of S_b4f_run.creaturesOf(g, me)) S_b4f_run.doublePower(g, c, true); S_b4f_run.log(g, 'Zopandrel doubles power and toughness of each creature you control until end of turn.'); }); return true;
}

export // ---------------- combat ----------------
function h_b4f_run_anim(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const atk = S_b4f_run.bf(g, me).filter(c => c.attacking !== undefined);
      if (!atk.some(c => !S_b4f_run.isTypeOrSub(S_b4f_run.def(c), 'Gnome'))) return true;
      const s = S_b4f_run.findCard(g, item.sourceUid);
      once('c', () => { if (s) S_b4f_run.addCounters(g, s, '+1/+1', 1); });
      const x = s ? S_b4f_run.ctr(s, '+1/+1') : 0;
      for (let i = 0; i < x; i++) {
        const dk = `once:${api.key}:g${i}`;
        if (ctx.ans[dk]) continue;
        const tok = S_b4f_run.createToken(g, me, S_b4f_run.GNOME, { tapped: true });
        ctx.ans[`tok:${i}`] = tok.uid;
        ctx.ans[dk] = true;
      }
      for (let i = 0; i < x; i++) { const tok = S_b4f_run.findCard(g, ctx.ans[`tok:${i}`] as number); if (tok && tok.attacking === undefined) S_b4f_run.chooseDefender(api, `:d${i}`, tok); }
      return true;
    }
}

export function h_b4f_run_kediss(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const c = S_b4f_run.ev(api); const v = item.event?.player; const n = item.event?.amount ?? 0;
      if (!c || v === undefined || !n) return true;
      once('x', () => { for (const o of S_b4f_run.opponents(g, me)) if (o.id !== v) S_b4f_run.dealDamage(g, c.id, c, { player: o.id }, n); });
      return true;
    }
}

export function h_b4f_run_balefire(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const v = item.event?.player; const n = item.event?.amount ?? 0; const s = S_b4f_run.ev(api) ?? S_b4f_run.findCard(g, item.sourceUid);
      if (v === undefined || !n) return true;
      once('x', () => { for (const c of S_b4f_run.creaturesOf(g, v)) S_b4f_run.dealDamage(g, item.sourceId, s, { card: c }, n); });
      return true;
    }
}

export function h_b4f_run_hunters(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ // watch the chosen creature
      const c = S_b4f_run.tgtCard(api); if (!c) return true;
      once('x', () => { for (const e of ['combatDamagePlayer', 'combatDamagePw']) (g.watch ??= []).push({ uid: c.uid, ev: e, controller: me, sourceId: item.sourceId, sourceUid: item.sourceUid, label: "Hunter's Insight: draw that many cards", effects: [{ op: 'drawEventAmount' }], until: 'eot', by: me }); });
      return true;
    }
}

export function h_b4f_run_silverDragon(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const rk = 'roll'; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(S_b4f_run.rand(g) * 20);
      once('x', () => { const n = ctx.ans[rk] as number; S_b4f_run.log(g, `Ancient Silver Dragon rolls ${n}.`); S_b4f_run.draw(g, me, n); P.noMaxHandP = true; });
      return true;
    }
}

export function h_b4f_run_frostEnter(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const s = item.card ?? S_b4f_run.src(api); if (!s) return true;
      const m = S_b4f_run.choose(api, ':m', me, ['Jeskai', 'Temur'], 'Frostcliff Siege: choose Jeskai or Temur.');
      once('x', () => { s.siegeMode = m === 'Temur' ? 'temur' : 'jeskai'; S_b4f_run.log(g, `Frostcliff Siege: ${m} chosen.`); S_b4f_run.layer(g); });
      return true;
    }
}

export function h_b4f_run_frostDraw(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
once('x', () => { const s = S_b4f_run.findCard(g, item.sourceUid); if (s?.siegeMode === 'jeskai') S_b4f_run.draw(g, me, 1); }); return true;
}

export function h_b4f_run_fullThrottle(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      once('x', () => {
        g.extraCombats = (g.extraCombats ?? 0) + 2; g.ftTurn = g.turn;
        S_b4f_run.log(g, 'After this main phase, there are two additional combat phases.');
      });
      return true;
    }
}

export // ---------------- abilities ----------------
function h_b4f_run_skrelv(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const c = S_b4f_run.tgtCard(api);
      const col = S_b4f_run.choose(api, ':c', me, ['W', 'U', 'B', 'R', 'G'], 'Skrelv: choose a color.');
      once('x', () => { if (!c) return; c.kw = [...(c.kw ?? []), 'toxic 1', `hexproof from ${S_b4f_run.CW[col]}`]; c.noBlockColorT = { color: col, t: g.turn }; S_b4f_run.log(g, `${S_b4f_run.nm(c)} gains toxic 1 and hexproof from ${S_b4f_run.CW[col]} until end of turn and can't be blocked by ${S_b4f_run.CW[col]} creatures this turn.`); });
      return true;
    }
}

export function h_b4f_run_sneak(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const opts = P.hand.filter(c => S_b4f_run.isType(c, 'Creature'));
      if (!opts.length) return true;
      if (!S_b4f_run.yes(api, ':m', me, 'Sneak Attack: put a creature card from your hand onto the battlefield?')) return true;
      const c = S_b4f_run.pick(api, ':c', me, opts, 1, 1, 'hand', 'Sneak Attack: choose a creature card.')[0];
      if (!c) return true;
      once('x', () => { P.hand = P.hand.filter(x => x !== c); S_b4f_run.moveCard(g, c, 'battlefield', { ctl: me }); c.kw = [...(c.kw ?? []), 'haste']; S_b4f_run.delayed(g, api, `sacrifice ${S_b4f_run.nm(c)} (Sneak Attack)`, [S_b4f_run.S('sneakSac', { n: c.uid })]); });
      return true;
    }
}

export function h_b4f_run_sneakSac(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const u = (api.e as { n?: number }).n; once('x', () => { const c = u !== undefined ? S_b4f_run.findCard(g, u) : undefined; if (c) S_b4f_run.sacrifice(g, c); }); return true; }
}

export // ---------------- damage-to-you ----------------
function h_b4f_run_noMercy(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{ const c = S_b4f_run.ev(api); once('x', () => { const b = c ? S_b4f_run.findCard(g, c.uid) : undefined; if (b && S_b4f_run.isType(b, 'Creature')) S_b4f_run.destroy(g, b); }); return true; }
}

export // ---------------- Sephiroth ----------------
function h_b4f_run_sephDie(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const s = S_b4f_run.findCard(g, item.sourceUid);
      const opps = S_b4f_run.opponents(g, me);
      if (!opps.length) return true;
      const v = opps.length === 1 ? opps[0].id : api.ask<number>(api.key + ':p', { pid: me, kind: 'player', players: opps.map(o => o.id), text: 'Sephiroth: target opponent loses 1 life.' });
      const st = s as (S_b4f_run.Card & { sephT?: number; sephN?: number }) | undefined;
      once('x', () => { S_b4f_run.loseLife(g, v, 1); S_b4f_run.gainLife(g, me, 1); if (st) { const n = st.sephT === g.turn ? (st.sephN ?? 0) + 1 : 1; st.sephT = g.turn; st.sephN = n; if (n === 4 && !st.face) { const was = S_b4f_run.nm(st); S_b4f_run.flip(st); S_b4f_run.layer(g); S_b4f_run.log(g, `${was} transforms into ${S_b4f_run.nm(st)}.`); S_b4f_run.emblem(g, me); } } });
      return true;
    }
}

export function h_b4f_run_sephBackAtk(api: S_b4f_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, once } = api;
  S_b4f_run.G.__b4fGame = g;
  const item = ctx.item;
{
      const cs = S_b4f_run.creaturesOf(g, me).filter(c => c.uid !== item.sourceUid);
      if (!cs.length) return true;
      if (!S_b4f_run.yes(api, ':m', me, 'Sephiroth: sacrifice any number of other creatures?')) return true;
      const sac = S_b4f_run.pick(api, ':s', me, cs, 1, cs.length, 'battlefield', 'Sacrifice any number of other creatures.');
      once('x', () => { for (const c of sac) if (S_b4f_run.findCard(g, c.uid)) S_b4f_run.sacrifice(g, c); if (sac.length) S_b4f_run.draw(g, me, sac.length); });
      return true;
    }
}

export // Uro
function h_b4g_run_uroSac(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ const s = S_b4g_run.src(api); if (!s) return true; if (s.escaped) { S_b4g_run.log(g, `${S_b4g_run.nm(s)} escaped.`); return true; } once('x', () => { if (S_b4g_run.findCard(g, s.uid)) { S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} sacrifices ${S_b4g_run.nm(s)}.`); S_b4g_run.sacrifice(g, s); } }); return true; }
}

export function h_b4g_run_uroEtb(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { S_b4g_run.gainLife(g, me, 3); S_b4g_run.draw(g, me, 1); });
      const lands = P.hand.filter(c => S_b4g_run.isType(c, 'Land'));
      if (!lands.length) return true;
      if (!S_b4g_run.yes(api, ':may', me, `${srcName}: put a land card from your hand onto the battlefield?`)) return true;
      const l = S_b4g_run.pick(api, ':l', me, lands, 1, 1, 'hand', `${srcName}: choose a land card.`)[0];
      if (l) once('l', () => S_b4g_run.putFromHand(g, me, l));
      return true;
    }
}

export // Orim's Chant
function h_b4g_run_orim(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { const pid = S_b4g_run.tgtPlayer(api); if (pid !== undefined) { g.players[pid].b4gCantCastT = g.turn; S_b4g_run.log(g, `${S_b4g_run.pname(g, pid)} can't cast spells this turn.`); } if (item.kicked) { for (const q of g.players) q.b4gNoAtkT = g.turn; S_b4g_run.log(g, `Creatures can't attack this turn.`); } });
      return true;
    }
}

export // Ghalta and Mavren
function h_b4g_run_ghalta(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const L = ['Create a tapped and attacking Dinosaur', 'Create Vampire tokens'];
      const ch = S_b4g_run.choose(api, ':m', me, L, `${srcName}: choose one.`);
      const others = S_b4g_run.creaturesOf(g, me).filter(c => c.attacking !== undefined && c.uid !== item.sourceUid);
      once('x', () => {
        if (ch === L[0]) {
          const x = Math.max(0, ...others.map(c => S_b4g_run.power(g, c)));
          const tok = S_b4g_run.createToken(g, me, { name: 'Dinosaur', p: x, t: x, colors: ['G'], types: ['Creature'], sub: ['Dinosaur'], kws: ['trample'] }, { tapped: true });
          const like = others[0] ?? S_b4g_run.findCard(g, item.sourceUid);
          if (like?.attacking !== undefined) { tok.attacking = like.attacking; if (like.atkPw !== undefined) tok.atkPw = like.atkPw; }
          S_b4g_run.log(g, `${srcName} creates a tapped and attacking ${x}/${x} Dinosaur.`);
        } else { for (let i = 0; i < others.length; i++) S_b4g_run.createToken(g, me, { name: 'Vampire', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Vampire'], kws: ['lifelink'] }); }
      });
      return true;
    }
}

export // Aurelia
function h_b4g_run_aurelia3(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => S_b4g_run.draw(g, me, 1)); return true; }
}

export function h_b4g_run_aurelia5(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('x', () => { const s = S_b4g_run.src(api); for (const o of S_b4g_run.opponents(g, me)) S_b4g_run.dealDamage(g, item.sourceId, s, { player: o.id }, 3); S_b4g_run.gainLife(g, me, 3); }); return true; }
}

export // Chart a Course
function h_b4g_run_chart(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{ once('d', () => S_b4g_run.draw(g, me, 2)); if ((P.atkN ?? 0) > 0 && P.atkDefs?.turn === g.turn + 0 ? false : false) return true; if (S_b4g_run.attackedThisTurn(g, me)) return true; if (P.hand.length) { const d = S_b4g_run.pick(api, ':d', me, [...P.hand], 1, 1, 'hand', `${srcName}: discard a card.`)[0]; if (d) once('dd', () => S_b4g_run.discardCard(g, d)); } return true; }
}

export // Ainok Strike Leader
function h_b4g_run_ainok(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const A = (P as typeof P & { b4gAtk?: { turn: number; uids: number[] } }).b4gAtk;
      const atk = A && A.turn === g.turn ? A.uids : [];
      const ok = atk.some(u => { const c = S_b4g_run.locate(g, u)?.c; return u === item.sourceUid || (!!c && (S_b4g_run.isCommander(g, c) || (c.origId !== undefined && g.players[S_b4g_run.ownerOf(c)].commanderIds.includes(c.origId)))); });
      if (!ok) return true;
      once('x', () => { for (const o of S_b4g_run.opponents(g, me)) { const tok = S_b4g_run.createToken(g, me, { name: 'Goblin', p: 1, t: 1, colors: ['R'], types: ['Creature'], sub: ['Goblin'] }, { tapped: true }); tok.attacking = o.id; } });
      return true;
    }
}

export // Generous Plunderer
function h_b4g_run_plunderer(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => { const s = S_b4g_run.src(api); const v = s?.attacking; if (!s || v === undefined) return; const n = S_b4g_run.bf(g, v).filter(c => S_b4g_run.isType(c, 'Artifact')).length; if (n > 0) S_b4g_run.dealDamage(g, s.id, s, { player: v }, n); });
      return true;
    }
}

export // The Last Agni Kai
function h_b4g_run_agni(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => {
        const a = S_b4g_run.tgtCard(api, 0), b = S_b4g_run.tgtCard(api, 1);
        if (a && b && S_b4g_run.findCard(g, a.uid) && S_b4g_run.findCard(g, b.uid)) {
          const pa = S_b4g_run.power(g, a), pb = S_b4g_run.power(g, b);
          const before = b.damage; S_b4g_run.dealDamage(g, a.id, a, { card: b }, pa); S_b4g_run.dealDamage(g, b.id, b, { card: a }, pb);
          const lethal = Math.max(0, S_b4g_run.toughness(g, b) - before); const excess = Math.max(0, pa - lethal);
          if (excess > 0) { for (let i = 0; i < excess; i++) S_b4g_run.poolAdd(P, 'R', S_b4g_run.src(api)); S_b4g_run.log(g, `${S_b4g_run.pname(g, me)} adds ${excess} {R}.`); }
        }
        P.b4gPersistRT = g.turn;
      });
      return true;
    }
}

export // Ardenn, Intrepid Archaeologist: "At the beginning of combat on your turn, you may attach any number of Auras and Equipment you control to target permanent or player."
function h_p3d_run_ardenn(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => {
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(Boolean);
        if (!t) return;
        const host = t.card !== undefined ? S_p3d_run.findCard(g, t.card) : undefined;
        const tp = t.player;
        if (t.card !== undefined && !host) return;
        if (tp !== undefined && g.players[tp]?.lost) return;
        const legal = (x: S_p3d_run.Card): boolean => {
          const dx = S_p3d_run.def(x); const subs = S_p3d_run.subtypes(dx);
          if (subs.includes('Aura')) {
            if (x.p3dBestowed) { if (!host || !S_p3d_run.isType(host, 'Creature')) return false; return !S_p3d_run.protFromSrc(g, host, x.id); }
            if (dx.p3dPlayer) return tp !== undefined;
            if (x.p3dNecro) return !!host && host.uid === x.p3dNecroUid;
            if (!host || host.uid === x.uid || !dx.aura) return false;
            if (dx.aura.who === 'player') return false;
            return S_p3d_run.validSlot(g, S_p3d_run.ctl(x), { ...dx.aura, f: { ...dx.aura.f, ctrl: undefined } }, { card: host.uid }, { srcId: x.id, srcUid: x.uid });
          }
          if (subs.includes('Equipment')) {
            if (!host || !S_p3d_run.isType(host, 'Creature') || host.uid === x.uid) return false;
            if (S_p3d_run.protFromSrc(g, host, x.id)) return false;
            const eq = (dx.abilities ?? []).find(ab => ab.equip);
            const slot = eq?.tslots?.[0];
            if (slot && !S_p3d_run.validSlot(g, S_p3d_run.ctl(x), slot, { card: host.uid }, { srcId: x.id, srcUid: x.uid })) return false;
            return true;
          }
          return false;
        };
        const cands = g.players[me].battlefield.filter(x => legal(x) && (tp !== undefined ? x.encP !== tp : x.attachedTo !== host!.uid));
        if (!cands.length) return;
        const where = tp !== undefined ? g.players[tp].name : S_p3d_run.nm(host!);
        const pick = S_p3d_run.askPlayer<number[]>(api, ':a', { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'battlefield', text: `${srcName}: you may attach any number of Auras and Equipment you control to ${where}.` }, () => cands.map(x => x.uid));
        for (const uid of pick) {
          const x = cands.find(y => y.uid === uid); if (!x || !S_p3d_run.findCard(g, x.uid)) continue;
          if (tp !== undefined) { delete x.attachedTo; x.encP = tp; }
          else { delete x.encP; x.attachedTo = host!.uid; }
          S_p3d_run.log(g, `${S_p3d_run.nm(x)} is attached to ${where}.`);
        }
      });
      return true;
    }
}

export // "Whenever enchanted player is attacked, <you do X>. Each opponent attacking that player does the same."
function h_p3d_run_opulence_disturbance_vitality_verbosity_bounty(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => {
        if (ep === undefined) return;
        const who = [me, ...S_p3d_run.attackingOpponents(g, me, ep)];
        for (const pid of who) {
          const p = g.players[pid]; if (p.lost) continue;
          if (kind === 'opulence') { S_p3d_run.createToken(g, pid, S_p3d_run.GOLD); S_p3d_run.log(g, `${p.name} creates a Gold token (${srcName}).`); }
          else if (kind === 'disturbance') { S_p3d_run.createToken(g, pid, S_p3d_run.ZOMBIE); S_p3d_run.log(g, `${p.name} creates a 2/2 black Zombie creature token (${srcName}).`); }
          else if (kind === 'vitality') { S_p3d_run.gainLife(g, pid, 2); S_p3d_run.log(g, `${p.name} gains 2 life (${srcName}).`); }
          else if (kind === 'verbosity') { S_p3d_run.draw(g, pid, 1); }
          else { for (const c of p.battlefield) if (!S_p3d_run.isType(c, 'Land') && c.tapped) c.tapped = false; S_p3d_run.log(g, `${p.name} untaps all nonland permanents they control (${srcName}).`); }
        }
      });
      return true;
    }
}

export // Trespasser's Curse: whenever a creature enchanted player controls enters, that player loses 1 life and you gain 1 life.
function h_p3d_run_trespasser(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => { if (ep === undefined || g.players[ep].lost) return; S_p3d_run.loseLife(g, ep, 1); S_p3d_run.log(g, `${g.players[ep].name} loses 1 life (${srcName}).`); S_p3d_run.gainLife(g, me, 1); });
      return true;
    }
}

export // Curse of the Bloody Tome: enchanted player's upkeep, that player mills two cards.
function h_p3d_run_bloodyTome(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{ once('x', () => { if (ep !== undefined && !g.players[ep].lost) S_p3d_run.mill(g, ep, 2); }); return true; }
}

export // Curse of Predation: whenever a creature attacks enchanted player, put a +1/+1 counter on it.
function h_p3d_run_predation(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => { const c = ctx.item.evCard ? S_p3d_run.findCard(g, ctx.item.evCard.uid) : undefined; if (c) { S_p3d_run.addCounters(g, c, '+1/+1', 1); S_p3d_run.log(g, `${S_p3d_run.nm(c)} gets a +1/+1 counter (${srcName}).`); } });
      return true;
    }
}

export // Curse of Stalked Prey: whenever a creature deals combat damage to enchanted player, put a +1/+1 counter on that creature.
function h_p3d_run_stalkedPrey(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => { const c = ctx.item.evCard ? S_p3d_run.findCard(g, ctx.item.evCard.uid) : undefined; if (c) { S_p3d_run.addCounters(g, c, '+1/+1', 1); S_p3d_run.log(g, `${S_p3d_run.nm(c)} gets a +1/+1 counter (${srcName}).`); } });
      return true;
    }
}

export // Curse of the Forsaken: whenever a creature attacks enchanted player, its controller gains 1 life.
function h_p3d_run_forsaken(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => { const c = ctx.item.evCard; if (!c) return; const live = S_p3d_run.findCard(g, c.uid); const pid = live ? S_p3d_run.ctl(live) : c.owner; S_p3d_run.gainLife(g, pid, 1); });
      return true;
    }
}

export // Curse of the Restless Dead: whenever a land enchanted player controls enters, you create a 2/2 black Zombie with decayed.
function h_p3d_run_restlessDead(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{ once('x', () => { S_p3d_run.createToken(g, me, S_p3d_run.ZOMBIE); S_p3d_run.log(g, `${P.name} creates a 2/2 black Zombie creature token with decayed (${srcName}).`); }); return true; }
}

export // Varragoth, Bloodsky Sire: target player searches their library for a card, then shuffles and puts that card on top.
function h_p3d_run_varragoth(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => {
        const tp = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).map(t => t?.player).find(x => x !== undefined);
        if (tp === undefined || g.players[tp].lost) return;
        const p = g.players[tp];
        if (S_p3d_run.hasPStatic(g, S_p3d_run.opponents(g, tp).map(o => o.id), 'noSearch')) { S_p3d_run.log(g, `${p.name} can't search their library.`); return; }
        S_p3d_run.emit(g, 'searchLib', { player: tp });
        let c: S_p3d_run.Card | undefined;
        if (p.library.length) {
          const best = [...S_p3d_run.p4bSearchPool(g, tp, tp, p.library, ctx.ans, api.key)].sort((a, b) => S_p3d_run.cmc(S_p3d_run.def(b)) - S_p3d_run.cmc(S_p3d_run.def(a)))[0];
          const a = S_p3d_run.askPlayer<number[]>(api, ':s', { pid: tp, kind: 'pick', cards: S_p3d_run.p4bSearchPool(g, tp, tp, [...p.library], ctx.ans, api.key), min: 0, max: 1, zone: 'library', text: `${srcName}: search your library for a card to put on top.` }, () => [best.uid], true);
          c = p.library.find(x => x.uid === a[0]);
        }
        S_p3d_run.shuffle(g, p.library);
        if (c) { p.library = p.library.filter(x => x !== c); p.library.push(c); }
        S_p3d_run.log(g, `${p.name} searches their library, shuffles, and puts a card on top.`);
      });
      return true;
    }
}

export // Broadside Bombardiers: deals damage equal to 2 plus the sacrificed permanent's mana value to any target.
function h_p3d_run_broadside(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => {
        const sac = ctx.item.evCard; const n = 2 + (sac ? S_p3d_run.cmc(S_p3d_run.def(sac)) : 0);
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(Boolean);
        if (!t) return;
        const srcCard = src ?? ({ id: ctx.item.sourceId, uid: ctx.item.sourceUid, owner: me } as S_p3d_run.Card);
        if (t.player !== undefined) { if (!g.players[t.player].lost) { S_p3d_run.dealDamage(g, srcCard.id, srcCard, { player: t.player }, n); S_p3d_run.log(g, `${srcName} deals ${n} damage to ${g.players[t.player].name}.`); } return; }
        const tc = t.card !== undefined ? S_p3d_run.findCard(g, t.card) : undefined;
        if (tc) { S_p3d_run.dealDamage(g, srcCard.id, srcCard, { card: tc }, n); S_p3d_run.log(g, `${srcName} deals ${n} damage to ${S_p3d_run.nm(tc)}.`); }
      });
      return true;
    }
}

export // Springheart Nantuko landfall: you may pay {1}{G} if attached to a creature you control; if you do, copy that creature; otherwise create a 1/1 green Insect.
function h_p3d_run_springheart(api: S_p3d_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = S_p3d_run.findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
{
      once('x', () => {
        const host = src?.attachedTo !== undefined ? S_p3d_run.findCard(g, src.attachedTo) : undefined;
        let made = false;
        if (src && host && S_p3d_run.isType(host, 'Creature') && S_p3d_run.ctl(host) === me && S_p3d_run.ctl(src) === me && S_p3d_run.planPayment(P, { generic: 1, G: 1 })) {
          const yes = S_p3d_run.askPlayer<boolean>(api, ':pay', { pid: me, kind: 'may', text: `${srcName}: pay {1}{G}? If you do, create a token that's a copy of ${S_p3d_run.nm(host)}.` }, () => true);
          if (yes && S_p3d_run.findCard(g, host.uid) && S_p3d_run.pay(g, P, { generic: 1, G: 1 })) {
            const tok = S_p3d_run.createToken(g, me, host.id);
            S_p3d_run.becomeCopy(g, tok, host, {});
            S_p3d_run.log(g, `${P.name} creates a token that's a copy of ${S_p3d_run.nm(host)}.`);
            made = true;
          }
        }
        if (!made) { S_p3d_run.createToken(g, me, S_p3d_run.INSECT); S_p3d_run.log(g, `${P.name} creates a 1/1 green Insect creature token.`); }
      });
      return true;
    }
}

export function h_ecc_run_subterfugeGrant(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const c = S_ecc_run.tgt(g, ctx);
      if (!c) return true;
      once('g', () => {
        (g.watch ??= []).push({ ev: 'combatDamagePlayer', uid: c.uid, controller: me, until: 'eot', effects: [{ op: 'script', kind: 'subterfugeHit' }] } as never);
      });
      return true;
    }
}

export function h_ecc_run_subterfugeHit(api: S_ecc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const n = ctx.item.event?.amount ?? 0;
      if (n > 0) { S_ecc_run.draw(g, me, n); S_ecc_run.log(g, `${P.name} draws ${n} (Subterfuge).`); }
      return true;
    }
}

export function h_eoc_run_wastewaker(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const defP = S_eoc_run.evC(ctx)?.attacking ?? S_eoc_run.opponents(g, me)[0]?.id;
      const pids = [me, defP].filter((x): x is number => x !== undefined);
      let lands = 0;
      for (const pid of pids) {
        const q = g.players[pid];
        const perms = q.battlefield.slice();
        const doSac = !q.hand.length || ask<boolean>(`${key}:s${pid}`, { pid, kind: 'may', text: `${srcName}: sacrifice a permanent? (Otherwise discard a card.)` });
        if (doSac && perms.length) {
          const u = perms.length === 1 ? perms[0].uid : ask<number[]>(`${key}:p${pid}`, { pid, kind: 'pick', cards: perms, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: sacrifice a permanent.` })[0];
          const c = perms.find(x => x.uid === u) ?? perms[0];
          const wasLand = S_eoc_run.isType(c, 'Land');
          S_eoc_run.sacrifice(g, c);
          if (wasLand) lands++;
        } else if (q.hand.length) {
          const u = q.hand.length === 1 ? q.hand[0].uid : ask<number[]>(`${key}:d${pid}`, { pid, kind: 'pick', cards: q.hand, min: 1, max: 1, zone: 'hand', text: `${srcName}: discard a card.` })[0];
          const c = q.hand.find(x => x.uid === u) ?? q.hand[0];
          const wasLand = S_eoc_run.isType(c, 'Land');
          q.hand = q.hand.filter(x => x !== c); S_eoc_run.putInGy(g, c, 'hand'); c.fromBfT = undefined;
          S_eoc_run.log(g, `${q.name} discards ${S_eoc_run.nm(c)}.`);
          if (wasLand) lands++;
        }
      }
      if (lands) { S_eoc_run.draw(g, me, lands); S_eoc_run.log(g, `${P.name} draws ${lands} (land cards put into a graveyard).`); }
      return true;
    }
}

export function h_eoc_run_moraugUntap(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('u', () => { S_eoc_run.addDelayed(g, ctx, { at: 'beginCombat', pid: me, label: 'Untap all creatures you control', effects: [{ op: 'untap', who: { all: { types: ['Creature'], ctrl: 'you' } } }] }); });
      return true;
    }
}

export function h_fdc_run_arachnogenesis(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const n = S_fdc_run.allBf(g).filter(c => c.attacking === me && S_fdc_run.isType(c, 'Creature')).length;
        for (let i = 0; i < n; i++) ctx.created.push(S_fdc_run.createToken(g, me, S_fdc_run.SPIDER));
        (g as S_fdc_run.Game & { noNonSpiderDmg?: number }).noNonSpiderDmg = g.turn;
        S_fdc_run.log(g, `${srcName} creates ${n} Spider token${n === 1 ? '' : 's'} and prevents non-Spider combat damage this turn.`);
      });
      return true;
    }
}

export function h_fdc_run_dragonhawk(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src) return true;
      once('x', () => {
        const n = P.battlefield.filter(c => S_fdc_run.isType(c, 'Creature') && S_fdc_run.power(g, c) >= 4).length;
        const taken = S_fdc_run.popTop(P, n);
        for (const c of taken) { P.exile.push(c); c.exBy = src.uid; c.mayPlay = g.turn; c.playFree = true; }
        if (taken.length) S_fdc_run.log(g, `${srcName} exiles ${taken.map(S_fdc_run.nm).join(', ')}; ${P.name} may play them until their next end step.`);
        S_fdc_run.addDelayed(g, ctx, { at: 'endStep', pid: me, label: `${srcName} leftover damage`, effects: [{ op: 'script', kind: 'dragonhawkEnd', n: src.uid } as never] });
      });
      return true;
    }
}

export function h_fdc_run_dragonhawkEnd(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const srcUid = e.n as number;
      once('x', () => {
        const left = P.exile.filter(c => c.exBy === srcUid);
        const n = left.length;
        for (const c of left) { delete c.mayPlay; delete c.playFree; }
        if (!n) return;
        const src = S_fdc_run.findCard(g, srcUid) ?? { id: ctx.item.sourceId } as S_fdc_run.Card;
        for (const o of S_fdc_run.opponents(g, me)) S_fdc_run.dealDamage(g, ctx.item.sourceId, S_fdc_run.findCard(g, srcUid), { player: o.id }, 2 * n);
        S_fdc_run.log(g, `${srcName} deals ${2 * n} damage to each opponent for ${n} unplayed card${n === 1 ? '' : 's'}.`);
        void src;
      });
      return true;
    }
}

export function h_fdc_run_packTactics(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const dragons = P.hand.filter(c => S_fdc_run.isType(c, 'Creature') && S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Dragon'));
      if (!dragons.length) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: put a Dragon card from your hand onto the battlefield tapped and attacking?` })) return true;
      const a = dragons.length === 1 ? [dragons[0].uid] : ask<number[]>(key + ':d', { pid: me, kind: 'pick', cards: dragons, min: 1, max: 1, zone: 'hand', text: `${srcName}: choose a Dragon.` });
      const hit = dragons.find(c => c.uid === a[0]);
      const src = S_fdc_run.srcOf(g, ctx);
      if (hit && src) once('x', () => {
        S_fdc_run.enter(g, hit, me, { tapped: true });
        hit.attacking = src.attacking;
        hit.atkT = g.turn;
        hit.blockedBy = [];
        S_fdc_run.log(g, `${srcName} puts ${S_fdc_run.nm(hit)} onto the battlefield tapped and attacking.`);
      });
      return true;
    }
}

export function h_fdc_run_signpost(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const atk = S_fdc_run.tgt(g, ctx) ?? S_fdc_run.allBf(g).filter(c => c.attacking !== undefined)[0];
      if (!atk || atk.attacking === undefined) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: reselect who ${S_fdc_run.nm(atk)} is attacking?` })) return true;
      const opps = S_fdc_run.opponents(g, S_fdc_run.ctl(atk)).map(p => p.id);
      const pws = S_fdc_run.opponents(g, S_fdc_run.ctl(atk)).flatMap(p => p.battlefield.filter(c => S_fdc_run.isType(c, 'Planeswalker')));
      const options = [...opps.map(id => `Player:${id}`), ...pws.map(c => `PW:${c.uid}`)];
      if (!options.length) return true;
      const pick = ask<string>(key + ':t', { pid: me, kind: 'color', options, text: `${srcName}: choose a new attack target.` });
      once('x', () => {
        if (pick.startsWith('Player:')) atk.attacking = +pick.slice(7);
        else if (pick.startsWith('PW:')) {
          const pw = S_fdc_run.findCard(g, +pick.slice(3));
          if (pw) atk.attacking = S_fdc_run.ctl(pw); // best-effort: attack that player (planeswalker attack not always modeled)
        }
        S_fdc_run.log(g, `${srcName} reselects ${S_fdc_run.nm(atk)}'s attack.`);
      });
      return true;
    }
}

export function h_fdc_run_myrSphere(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src) return true;
      const myr = P.battlefield.filter(c => c !== src && !c.tapped && S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Myr'));
      if (!myr.length) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: tap any number of untapped Myr you control?` })) return true;
      const a = ask<number[]>(key + ':m', { pid: me, kind: 'pick', cards: myr, min: 0, max: myr.length, zone: 'battlefield', text: `${srcName}: tap Myr.` });
      const picked = myr.filter(c => a.includes(c.uid));
      once('x', () => {
        for (const c of picked) c.tapped = true;
        const x = picked.length;
        if (!x) return;
        src.pp = (src.pp ?? 0) + x;
        const defn = src.attacking;
        if (defn !== undefined) S_fdc_run.dealDamage(g, src.id, src, { player: defn }, x);
        S_fdc_run.log(g, `${srcName} taps ${x} Myr, gets +${x}/+0, and deals ${x} damage.`);
      });
      return true;
    }
}

export function h_fdc_run_nogiAtk(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src || P.battlefield.filter(c => S_fdc_run.isTypeOrSub(S_fdc_run.def(c), 'Dragon')).length < 3) return true;
      once('x', () => {
        src.addSub = [...(src.addSub ?? []), 'Dragon']; src.pp = 5 - (S_fdc_run.def(src).power ?? 0); src.pt = 5 - (S_fdc_run.def(src).toughness ?? 0); src.kw = [...(src.kw ?? []), 'flying'];
        S_fdc_run.log(g, `${S_fdc_run.nm(src)} becomes a 5/5 Dragon with flying until end of turn.`);
      });
      return true;
    }
}

export function h_fdc_run_scourgeXtra(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      if (!src || src.attacking === undefined) return true;
      if (g.players[src.attacking]?.life !== S_fdc_run.maxLife(g)) return true;
      // first time each turn: skip if already used
      if (src.scourgeT === g.turn) return true;
      once('x', () => {
        src.scourgeT = g.turn;
        for (const c of S_fdc_run.allBf(g)) if (c.attacking !== undefined) c.tapped = false;
        g.extraAfterCombat = (g.extraAfterCombat ?? 0) + 1;
        S_fdc_run.log(g, `${srcName} untaps all attacking creatures. After this phase, there is an additional combat phase.`);
      });
      return true;
    }
}

export function h_fdc_run_hellkiteX(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const src = S_fdc_run.srcOf(g, ctx);
      const x = ctx.item.card?.x ?? (e.n as number) ?? 0;
      if (!src) return true;
      once('x', () => {
        for (const c of [...S_fdc_run.allBf(g)]) {
          if (S_fdc_run.isType(c, 'Land')) continue;
          if (S_fdc_run.cmc(S_fdc_run.def(c)) !== x) continue;
          const ctrlr = g.players[S_fdc_run.ctl(c)];
          if (ctrlr && (src.dmgBy && false)) { /* no */ }
          // "whose controller was dealt combat damage by ~ this turn"
          if (src.hitVs === S_fdc_run.ctl(c) || (ctrlr && (c as S_fdc_run.Card))) {
            // hitVs is last combat player; also allow dmgThisTurn flag on player from this source
            const hit = src.hitVs === S_fdc_run.ctl(c);
            if (hit) { S_fdc_run.destroy(g, c); }
          }
        }
      });
      return true;
    }
}

export function h_fdc_run_unnatural(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        for (const c of P.battlefield.filter(x => S_fdc_run.isType(x, 'Creature'))) {
          const p = S_fdc_run.power(g, c), t = S_fdc_run.toughness(g, c);
          c.pp = (c.pp ?? 0) + p;
          c.pt = (c.pt ?? 0) + t;
        }
        S_fdc_run.log(g, `${srcName} doubles the power and toughness of each creature ${P.name} controls until end of turn.`);
      });
      return true;
    }
}

export function h_fdc_run_surrakForm(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const sum = P.battlefield.filter(c => S_fdc_run.isType(c, 'Creature')).reduce((s, c) => s + S_fdc_run.power(g, c), 0);
      if (sum < 8) return true;
      const c = S_fdc_run.tgt(g, ctx);
      if (!c) return true;
      once('x', () => { c.kw = [...(c.kw ?? []), 'haste']; S_fdc_run.log(g, `${S_fdc_run.nm(c)} gains haste until end of turn.`); });
      return true;
    }
}

export function h_fic_run_terraReanim(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const c = S_fic_run.tgt(g, ctx);
      if (!c) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Pay {2} to return ${S_fic_run.nm(c)} tapped?` });
      if (yes && S_fic_run.pay(g, P, { generic: 2 })) once('t', () => { S_fic_run.moveCard(g, c, 'battlefield', { ctl: me, tapped: true }); S_fic_run.log(g, `${P.name} returns ${S_fic_run.nm(c)} tapped.`); });
      return true;
    }
}

export function h_fic_run_cloudAtk(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('cl', () => {
        const nEq = P.battlefield.filter(c => S_fic_run.isType(c, 'Creature') && c.attacking !== undefined && S_fic_run.equipped(g, c)).length;
        if (nEq) S_fic_run.draw(g, me, nEq);
        if (src && S_fic_run.power(g, src) >= 7) { for (let i = 0; i < 2; i++) S_fic_run.createToken(g, me, S_fic_run.TREASURE); S_fic_run.log(g, `${P.name} creates two Treasures.`); }
      });
      return true;
    }
}

export function h_fic_run_tifaCombat(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if ((g.combatsThisTurn ?? 1) === 1) {
        once('tf', () => { g.extraAfterCombat = (g.extraAfterCombat ?? 0) + 1; S_fic_run.log(g, 'There is an additional combat phase after this phase.'); });
      }
      return true;
    }
}

export function h_fic_run_armoryAttach(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src) return true;
      const eqs = S_fic_run.bf(g).filter(c => (S_fic_run.def(c).sub ?? []).includes('Equipment'));
      if (!eqs.length) return true;
      const pick = ask<number[]>(key, { pid: me, kind: 'pick', cards: eqs, min: 0, max: eqs.length, zone: 'battlefield', text: `Attach any number of Equipment to ${srcName}?` });
      once('aa', () => { for (const c of eqs.filter(x => pick.includes(x.uid))) { c.attachedTo = src.uid; S_fic_run.log(g, `${S_fic_run.nm(c)} is attached to ${srcName}.`); } });
      return true;
    }
}

export function h_fic_run_banonLoot(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const yes = P.hand.length && ask<boolean>(key, { pid: me, kind: 'may', text: 'Pay {1} and discard a card to draw a card?' });
      if (yes && S_fic_run.pay(g, P, { generic: 1 })) {
        const pick = ask<number[]>(key + ':d', { pid: me, kind: 'pick', cards: P.hand, min: 1, max: 1, zone: 'hand', text: 'Discard a card.' });
        once('bl', () => { const c = P.hand.find(x => pick.includes(x.uid)); if (c) { P.hand = P.hand.filter(x => x !== c); S_fic_run.putInGy(g, c, 'hand'); } S_fic_run.draw(g, me, 1); });
      }
      return true;
    }
}

export function h_fic_run_barretDmg(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('bd', () => {
        const nEq = P.battlefield.filter(c => S_fic_run.isType(c, 'Creature') && S_fic_run.equipped(g, c)).length;
        const defId = src?.attacking; if (nEq && defId !== undefined) { S_fic_run.dealDamage(g, (src!)?.id ?? ctx.item.sourceId, src!, { player: defId }, nEq); S_fic_run.log(g, `${srcName} deals ${nEq} damage.`); }
      });
      return true;
    }
}

export function h_fic_run_estinienDraw(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      once('ev', () => {
        let x = 0;
        for (const o of S_fic_run.opponents(g, me)) {
          if ((o as { cdFrom?: number }).cdFrom === src?.uid) { x++; continue; }
          // tracked: combat damage this turn from src or a Dragon
          if ((o as { combatDmgT?: number }).combatDmgT === g.turn) x++;
        }
        // Use common field: players remember who damaged them
        x = S_fic_run.opponents(g, me).filter(o => (o as unknown as { damagedBy?: number[] }).damagedBy?.includes(src?.uid ?? -1) || (o as { cDmgT?: number }).cDmgT === g.turn).length;
        // fallback: if src dealt combat damage this turn, count opponents flagged
        const dealt = (src as S_fic_run.Card & { hitPl?: number[] })?.hitPl ?? [];
        const dragons = P.battlefield.filter(c => (S_fic_run.def(c).sub ?? []).includes('Dragon') || S_fic_run.def(c).types.includes('Dragon'));
        const nX = new Set<number>([...dealt, ...S_fic_run.opponents(g, me).filter(o => o.life < 40).map(o => o.id).slice(0, 0)]).size;
        // simpler honest fallback: count opponents who lost life this combat/turn if we have a field; else 0+if src attacking faced them
        let n = 0;
        for (const o of S_fic_run.opponents(g, me)) {
          if (S_fic_run.lifeLostThisTurn(o, g) && (src?.atkT === g.turn || dragons.some(d => d.atkT === g.turn))) n++;
        }
        if (n) { S_fic_run.draw(g, me, n); S_fic_run.loseLife(g, me, n); S_fic_run.log(g, `${P.name} draws ${n} and loses ${n} life.`); }
      });
      return true;
    }
}

export function h_fic_run_gauRage(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src) return true;
      once('gr', () => { for (const o of S_fic_run.opponents(g, me)) S_fic_run.dealDamage(g, src.id, src, { player: o.id }, S_fic_run.power(g, src)); S_fic_run.log(g, `${srcName} deals ${S_fic_run.power(g, src)} damage to each opponent.`); });
      return true;
    }
}

export function h_fic_run_hellkiteSteal(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const pid = S_fic_run.evPl(ctx); if (pid === undefined) return true;
      once('hs', () => { for (const c of [...g.players[pid].battlefield].filter(x => S_fic_run.isType(x, 'Artifact'))) { S_fic_run.changeControl(g, c, me); S_fic_run.log(g, `${P.name} gains control of ${S_fic_run.nm(c)}.`); } });
      return true;
    }
}

export function h_fic_run_hellkiteWin(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (P.battlefield.filter(c => S_fic_run.isType(c, 'Artifact')).length >= 20) once('hw', () => { g.winner = me; g.priority = null; S_fic_run.log(g, `${P.name} wins the game!`); });
      return true;
    }
}

export function h_fic_run_hraesvelgrAid(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx); if (!t) return true;
      once('hr', () => { t.pp = (t.pp ?? 0) + 1; (t as S_fic_run.Card & { pkw?: string[] }).pkw = [...((t as S_fic_run.Card & { pkw?: string[] }).pkw ?? []), "can't be blocked"]; S_fic_run.log(g, `${S_fic_run.nm(t)} gets +1/+0 and can't be blocked this turn.`); });
      return true;
    }
}

export function h_fic_run_interceptorRet(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src || S_fic_run.locate(g, src.uid)?.zone !== 'graveyard') return true;
      const legAtk = P.battlefield.some(c => S_fic_run.isType(c, 'Creature') && c.attacking !== undefined && S_fic_run.def(c).legendary);
      if (!legAtk) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `Pay {2}{B} to return ${srcName} tapped and attacking?` });
      if (yes && S_fic_run.pay(g, P, { generic: 2, B: 1 })) once('ir', () => {
        const vs = P.battlefield.find(c => c.attacking !== undefined)?.attacking;
        S_fic_run.moveCard(g, src, 'battlefield', { ctl: me, tapped: true });
        if (vs !== undefined) { src.attacking = vs; src.atkT = g.turn; }
        S_fic_run.log(g, `${srcName} returns tapped and attacking.`);
      });
      return true;
    }
}

export function h_fic_run_observedStasis(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const host = src && S_fic_run.bf(g).find(c => src.attachedTo === c.uid);
      once('os', () => {
        if (host) { delete host.attacking; delete host.blocking; }
        const ctl = host?.owner ?? me;
        const nTap = g.players[ctl].battlefield.filter(c => S_fic_run.isType(c, 'Creature') && c.tapped).length;
        if (nTap) S_fic_run.draw(g, me, nTap);
      });
      return true;
    }
}

export function h_fic_run_shadowThrow(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const perms = P.battlefield.filter(c => c !== src && !S_fic_run.isType(c, 'Land'));
      if (!perms.length) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Sacrifice another nonland permanent?' });
      if (!yes) return true;
      const pick = ask<number[]>(key + ':s', { pid: me, kind: 'pick', cards: perms, min: 1, max: 1, zone: 'battlefield', text: 'Sacrifice a nonland permanent.' });
      const c = perms.find(x => pick.includes(x.uid)); if (!c) return true;
      once('st', () => { const mv = S_fic_run.cmc(S_fic_run.def(c)); S_fic_run.sacrifice(g, c); S_fic_run.draw(g, me, 2); for (const o of S_fic_run.opponents(g, me)) S_fic_run.loseLife(g, o.id, mv); });
      return true;
    }
}

export function h_fic_run_umaroRandom(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const mode = Math.floor(Math.random() * 3);
      once('um', () => {
        if (mode === 0) { for (const c of P.battlefield.filter(x => S_fic_run.isType(x, 'Creature') && x !== src)) { c.pp = (c.pp ?? 0) + 3; (c as S_fic_run.Card & { pkw?: string[] }).pkw = [...((c as S_fic_run.Card & { pkw?: string[] }).pkw ?? []), 'trample']; } S_fic_run.log(g, 'Other creatures get +3/+0 and trample.'); }
        else if (mode === 1) { for (const c of [...P.hand]) { P.hand = P.hand.filter(x => x !== c); S_fic_run.putInGy(g, c, 'hand'); } S_fic_run.draw(g, me, 4); S_fic_run.log(g, `${P.name} discards their hand and draws four.`); }
        else { const t = S_fic_run.tgt(g, ctx); if (t) S_fic_run.dealDamage(g, (src ?? t)?.id ?? ctx.item.sourceId, src ?? t, { card: S_fic_run.findCard(g, t.uid) ?? S_fic_run.locate(g, t.uid)?.c }, 5); else { const pid = S_fic_run.tgtPl(ctx) ?? S_fic_run.opponents(g, me)[0]?.id; if (pid !== undefined && src) S_fic_run.dealDamage(g, (src)?.id ?? ctx.item.sourceId, src, { player: pid }, 5); } }
      });
      return true;
    }
}

export function h_fic_run_vincentChaos(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      if (!src || S_fic_run.power(g, src) < 7) return true;
      const amt = S_fic_run.evX(ctx) || (ctx.item.event?.amount ?? S_fic_run.power(g, src));
      const hit = S_fic_run.evPl(ctx);
      once('vc2', () => { for (const o of S_fic_run.opponents(g, me)) if (o.id !== hit) S_fic_run.dealDamage(g, (src)?.id ?? ctx.item.sourceId, src, { player: o.id }, amt); });
      return true;
    }
}

export function h_soc_leftovers_run_calligrapherInk(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const atk = ctx.item.event?.player; const vs = ctx.item.event?.vs;
      if (atk === undefined || vs === undefined) return true;
      once('ci', () => {
        const tok = S_soc_leftovers_run.createToken(g, atk, S_soc_leftovers_run.INKLING, { tapped: true });
        tok.attacking = vs; tok.atkT = g.turn;
        S_soc_leftovers_run.log(g, `${g.players[atk].name} creates an Inkling attacking ${g.players[vs].name}.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_firemaneDraw(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const atk = ctx.item.event?.player ?? ctx.item.controller;
      const noneAtYou = !g.players[atk].battlefield.some(c => c.attacking === me || (c.atkPw !== undefined && S_soc_leftovers_run.findCard(g, c.atkPw)?.owner === me));
      if (noneAtYou) once('fm', () => { S_soc_leftovers_run.draw(g, atk, 1); S_soc_leftovers_run.log(g, `${g.players[atk].name} draws a card (Firemane Commando).`); });
      return true;
    }
}

export function h_soc_leftovers_run_inkshield(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('is', () => { P.inkPrev = g.turn; P.inkN = 0; S_soc_leftovers_run.log(g, `${P.name} prevents combat damage this turn (Inkshield).`); });
      return true;
    }
}

export function h_soc_leftovers_run_martialImpetus(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const host = src?.attachedTo !== undefined ? S_soc_leftovers_run.findCard(g, src.attachedTo) : undefined;
      once('mi', () => {
        for (const q of g.players) for (const c of q.battlefield) {
          if (!S_soc_leftovers_run.isType(c, 'Creature') || c.attacking === undefined || c === host) continue;
          if (c.attacking !== me && c.attacking !== c.owner) { c.pp += 1; c.pt += 1; }
        }
        S_soc_leftovers_run.log(g, `Other creatures attacking opponents get +1/+1.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_leitmotif(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      once('lm', () => {
        const name = src ? S_soc_leftovers_run.def(src).name : '';
        for (const c of P.battlefield) if (S_soc_leftovers_run.def(c).name === name) (c.skw ??= []).push('_unblockable');
        S_soc_leftovers_run.log(g, `Creatures named ${name} can't be blocked this turn.`);
      });
      return true;
    }
}

export function h_soc_leftovers_run_bogbeast(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const x = P.gained ?? 0;
      once('bb', () => { for (const c of P.battlefield) if (S_soc_leftovers_run.isType(c, 'Creature')) { c.pp += x; c.pt += x; (c.skw ??= []).push('trample'); } S_soc_leftovers_run.log(g, `Creatures you control get +${x}/+${x} and trample.`); });
      return true;
    }
}

export function h_soc_leftovers_run_doubleP1(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const who = (e.who === 'attached' && src?.attachedTo !== undefined) ? S_soc_leftovers_run.findCard(g, src.attachedTo)
        : e.who === 't0' ? S_soc_leftovers_run.tgt(g, ctx) : e.who === 'self' ? src : S_soc_leftovers_run.tgt(g, ctx) ?? src;
      if (who) once('d1', () => S_soc_leftovers_run.doubleP1(g, who));
      return true;
    }
}

export function h_soc_leftovers_run_tanazir(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      if (!src) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: "Have other creatures' base P/T become equal to Tanazir's until end of turn?" });
      if (yes) once('tz', () => {
        const p = S_soc_leftovers_run.power(g, src), t = S_soc_leftovers_run.toughness(g, src);
        for (const c of P.battlefield) if (S_soc_leftovers_run.isType(c, 'Creature') && c !== src) c.anim = { p, t, ts: g.turn };
      });
      return true;
    }
}

export function h_frc_jaceCombat(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const foe = g.active; const q = g.players[foe]; if (!q || q.lost || foe === me) return true;
      const cost: S_frc.Cost = { generic: 2 };
      const yes = !!S_frc.planPayment(q, cost) && ask<boolean>(key, { pid: foe, kind: 'may', text: `${srcName}: pay {2}? If you don't, creatures you control can't attack Jaces controlled by ${P.name} this turn.` });
      if (yes && S_frc.pay(g, q, cost)) { S_frc.log(g, `${q.name} pays {2}.`); return true; }
      once('n', () => { (q.noAtkJace ??= []).push({ by: me, turn: g.turn }); S_frc.log(g, `Creatures ${q.name} controls can't attack Jaces ${P.name} controls this turn.`); });
      return true;
    }
}

export function h_trek_kangGoad(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const t = S_trek.tCard(g, ctx, 0);
      once('g', () => {
        if (src) { src.goad = { by: me, turn: g.turn, untilSrc: src.uid }; S_trek.log(g, `${S_trek.nm(src)} is goaded for as long as you control it.`); }
        if (t) { t.goad = { by: me, turn: g.turn, untilSrc: src?.uid }; S_trek.log(g, `${S_trek.nm(t)} is goaded for as long as ${P.name} controls ${srcName}.`); }
      });
      return true;
    }
}

export function h_trek_endCombat(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const inCombat = ['beginCombat', 'attackers', 'blockers', 'firstStrike', 'damage', 'endCombat'].includes(g.step);
      if (!inCombat) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: end the combat phase?` });
      if (yes) once('e', () => { g.endCombatNow = true; S_trek.log(g, `${P.name} ends the combat phase.`); });
      return true;
    }
}

export function h_trek_animosity(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const ev = ctx.item.evCard; if (!ev || ev.attacking === undefined) return true;
      const subs = new Set((S_trek.def(ev).sub ?? []).filter(s => !['Aura', 'Equipment', 'Fortification', 'Background'].includes(s)));
      // also creature types from type line; subtypes include races/classes
      let n = 0;
      for (const c of P.battlefield) {
        if (c === ev || c.attacking === undefined || !S_trek.isType(c, 'Creature')) continue;
        if ((S_trek.def(c).sub ?? []).some(s => subs.has(s))) n++;
      }
      if (n) once('p', () => { ev.pp += n; S_trek.log(g, `${S_trek.nm(ev)} gets +${n}/+0 until end of turn.`); });
      return true;
    }
}

export function h_trek_galileo(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const ts = (ctx.item.targets ?? []).map((t, i) => S_trek.tCard(g, ctx, i)).filter((c): c is S_trek.Card => !!c);
      const uniq = [...new Map(ts.map(c => [c.uid, c])).values()].slice(0, 7);
      once('g', () => { for (const c of uniq) { (c.kw ??= []).push('flying'); } if (uniq.length) S_trek.log(g, `${uniq.map(S_trek.nm).join(', ')} gain flying until end of turn.`); });
      return true;
    }
}

export function h_trek_communicator(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const ev = ctx.item.evCard;
      const others = P.battlefield.filter(c => c !== ev && S_trek.isType(c, 'Creature') && P.battlefield.some(eq => S_trek.def(eq).sub?.includes('Communicator') && eq.attachedTo === c.uid)).length;
      const x = others;
      if (x > 0) S_trek.draw(g, me, x);
      const lands = P.hand.filter(c => S_trek.isType(c, 'Land'));
      if (!lands.length || x <= 0) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: lands, min: 0, max: Math.min(x, lands.length), zone: 'hand', text: `${srcName}: you may put up to ${x} land card${x > 1 ? 's' : ''} from your hand onto the battlefield tapped.` });
      once('l', () => {
        for (const u of a) {
          const c = P.hand.find(x => x.uid === u);
          if (c) { P.hand = P.hand.filter(x => x !== c); S_trek.enter(g, c, me, { tapped: true }); }
        }
      });
      return true;
    }
}

export function h_trek_tpring(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const a = S_trek.tCard(g, ctx, 0); const b = S_trek.tCard(g, ctx, 1);
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: have ${a ? S_trek.nm(a) : 'your creature'} and ${b ? S_trek.nm(b) : "an opponent's creature"} fight?` });
      if (!yes || !a || !b) return true;
      once('f', () => {
        
        S_trek.dealDamage(g, a.id, a, { card: b }, S_trek.power(g, a));
        S_trek.dealDamage(g, b.id, b, { card: a }, S_trek.power(g, b));
        a.fightT = g.turn; b.fightT = g.turn;
        S_trek.log(g, `${S_trek.nm(a)} fights ${S_trek.nm(b)}.`);
      });
      // Delayed: whenever a creature that fought this way dies this turn, draw
      once('w', () => { (g.watch ??= []).push({ ev: 'dies', controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'Draw a card', effects: [{ op: 'draw', n: 1, pl: 'you' }], until: 'eot', by: me, fightT: g.turn } as never); });
      return true;
    }
}

export function h_trek_tuvok(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const cs = [S_trek.tCard(g, ctx, 0), S_trek.tCard(g, ctx, 1)].filter((c): c is S_trek.Card => !!c && c.attacking !== undefined);
      for (const c of cs) {
        const yes = ask<boolean>(`${key}:${c.uid}`, { pid: me, kind: 'may', text: `${srcName}: reselect who ${S_trek.nm(c)} is attacking?` });
        if (!yes) continue;
        const defs = g.players.filter(p => !p.lost && p.id !== me);
        const pws = defs.flatMap(p => p.battlefield.filter(x => S_trek.isType(x, 'Planeswalker') || S_trek.isTypeOrSub(S_trek.def(x), 'Battle')));
        const labels = [...defs.map(p => p.name), ...pws.map(S_trek.nm)];
        if (!labels.length) continue;
        const pick = ask<string>(`${key}:to:${c.uid}`, { pid: me, kind: 'color', options: labels, text: `${srcName}: ${S_trek.nm(c)} attacks whom?` });
        once(`r${c.uid}`, () => {
          const pw = pws.find(x => S_trek.nm(x) === pick);
          const pl = defs.find(p => p.name === pick);
          if (pw) { c.attacking = pw.owner; c.atkPw = pw.uid; }
          else if (pl) { c.attacking = pl.id; delete c.atkPw; }
          S_trek.log(g, `${S_trek.nm(c)} is now attacking ${pick}.`);
        });
      }
      return true;
    }
}

export function h_trek_prometheus(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const n = ctx.item.event?.amount ?? 0;
      const vs = ctx.item.event?.player;
      if (n <= 0) return true;
      once('d', () => {
        
        for (const o of S_trek.opponents(g, me)) if (o.id !== vs) {
          S_trek.dealDamage(g, ctx.item.sourceId, src, { player: o.id }, n);
          S_trek.log(g, `${srcName} deals ${n} damage to ${o.name}.`);
        }
      });
      return true;
    }
}

export function h_trek_celebrant(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const c = ctx.item.evCard ?? src;
      if (!c || c.exertedTurn === g.turn) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: exert it? When you do, untap all other creatures you control and after this phase there is an additional combat phase.` });
      if (!yes) return true;
      once('x', () => {
        c.exertedTurn = g.turn;
        c.tapped = true;
        for (const x of P.battlefield) if (x !== c && S_trek.isType(x, 'Creature')) x.tapped = false;
        g.extraCombats = (g.extraCombats ?? 0) + 1;
        S_trek.log(g, `${P.name} exerts ${S_trek.nm(c)}, untaps their other creatures, and will get an additional combat phase.`);
      });
      return true;
    }
}

export function h_soc_annihilator(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const n = (typeof e.n === 'number' ? e.n : 1);
      const defId = ctx.item.event?.player;
      if (defId === undefined) return true;
      const q = g.players[defId];
      const cands = [...q.battlefield];
      const m = Math.min(n, cands.length);
      if (!m) return true;
      const pick = m === cands.length ? cands : (() => {
        const a = ask<number[]>(key, { pid: defId, kind: 'pick', cards: cands, min: m, max: m, zone: 'battlefield', text: `Annihilator ${n}: sacrifice ${m} permanent${m > 1 ? 's' : ''}.` });
        return a.map(u => cands.find(c => c.uid === u)).filter((c): c is S_soc.Card => !!c).slice(0, m);
      })();
      once('ann', () => { for (const c of pick) { S_soc.log(g, `${q.name} sacrifices ${S_soc.nm(c)} (annihilator).`); S_soc.sacrifice(g, c); } });
      return true;
    }
}

export function h_soc_myriad(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      if (!src || src.attacking === undefined) return true;
      const others = g.players.filter(o => o.id !== me && !o.lost && o.id !== src.attacking);
      for (const o of others) {
        if (!ask<boolean>(`${key}:my${o.id}`, { pid: me, kind: 'may', text: `Myriad: create a token copy of ${S_soc.nm(src)} tapped and attacking ${o.name} or a planeswalker they control?` })) continue;
        const pws = o.battlefield.filter(c => S_soc.isType(c, 'Planeswalker') && S_soc.canBeAttackedPw(g, c));
        let pw: S_soc.Card | undefined;
        if (pws.length) {
          const opts = [o.name, ...pws.map(S_soc.nm)];
          const pick = !g.players[me].human ? o.name : ask<string>(`${key}:pw${o.id}`, { pid: me, kind: 'color', options: opts, text: `Myriad: the token attacks ${o.name} or a planeswalker they control.` });
          pw = pws.find(w => S_soc.nm(w) === pick);
        }
        once(`my${o.id}`, () => {
          const base = S_soc.CARDS[src.origId ?? src.id] ?? S_soc.def(src);
          const d: S_soc.CardDef = { ...base, id: `${base.id}#myriad${g.nextUid}`, legendary: false };
          d.typeLine = d.typeLine?.replace(/^Legendary /, '');
          S_soc.CARDS[d.id] = d;
          const tok = S_soc.createToken(g, me, d.id, { tapped: true, attackingLike: { ...src, attacking: o.id } as S_soc.Card });
          tok.attacking = o.id; tok.atkT = g.turn; tok.blockedBy = []; if (pw) tok.atkPw = pw.uid; else delete tok.atkPw;
          S_soc.log(g, `Myriad: a token copy of ${S_soc.nm(src)} attacks ${pw ? `${S_soc.nm(pw)} (${o.name})` : o.name}.`);
          (g.delayed ??= []).push({ at: 'endCombat', turnAfter: g.turn - 1, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: `exile ${S_soc.nm(tok)} (myriad)`, effects: [{ op: 'exile', who: `uid:${tok.uid}` } as S_soc.Effect] });
        });
      }
      return true;
    }
}

export function h_soc_killianDraw(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const atk = g.players.flatMap(q => q.battlefield.filter(c => c.attacking !== undefined));
      const hit = atk.some(c => g.players.some(q => q.battlefield.some(a => a.attachedTo === c.uid && S_soc.isType(a, 'Enchantment') && (S_soc.def(a).sub ?? []).includes('Aura') && a.owner === me)));
      if (hit) once('kd', () => { S_soc.draw(g, me, 1); });
      return true;
    }
}

export function h_soc_scrivContract(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const host = ctx.item.targets?.[0]?.card !== undefined ? S_soc.findCard(g, ctx.item.targets[0].card!) : undefined;
      if (!host) return true;
      once('sc', () => {
        const tok = S_soc.createToken(g, me, { name: 'Contract', colors: ['W'], types: ['Enchantment'], sub: ['Aura'], ext: { text: 'Whenever enchanted creature attacks, it gets +2/+0 until end of turn if it\'s attacking one of your opponents. Otherwise, its controller loses 2 life.', triggers: [{ on: 'x', ev: 'attacks', subj: 'attached', label: 'Contract', effects: [{ op: 'script', kind: 'contractAtk' }] }] } });
        tok.attachedTo = host.uid;
        S_soc.log(g, `${P.name} creates Contract attached to ${S_soc.nm(host)}.`);
      });
      return true;
    }
}

export function h_soc_contractAtk(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const aura = src;
      const cr = aura?.attachedTo !== undefined ? S_soc.findCard(g, aura.attachedTo) : undefined;
      if (!cr || cr.attacking === undefined) return true;
      const vsOpp = cr.attacking !== cr.owner && cr.attacking !== me;
      once('ca', () => {
        if (vsOpp) { cr.pp += 2; S_soc.log(g, `${S_soc.nm(cr)} gets +2/+0 until end of turn.`); }
        else { S_soc.loseLife(g, cr.owner, 2); S_soc.log(g, `${g.players[cr.owner].name} loses 2 life.`); }
      });
      return true;
    }
}

export function h_soc_muddleCopy(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const t = ctx.item.targets?.[0]?.card !== undefined ? S_soc.findCard(g, ctx.item.targets[0].card!) : undefined;
      if (!t || !src) return true;
      once('mc', () => {
        S_soc.becomeCopy(g, src, t, { eot: true });
        (src.kw ??= []); if (!src.kw.includes('myriad')) src.kw.push('myriad');
        // Myriad as a granted keyword this turn: add a one-shot attack trigger via delayed if it attacks.
        S_soc.log(g, `${S_soc.nm(src)} becomes a copy of ${S_soc.nm(t)} until end of turn and has myriad.`);
      });
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "feastFamine": h_b3_run_feastFamine,
  "maze": h_b3_run_maze,
  "recon": h_b3_run_recon,
  "kardur": h_b3_run_kardur,
});
registerHandlers('b4-run', {
  "gthCombat": h_b4_run_gthCombat,
  "gthWatch": h_b4_run_gthWatch,
  "neheb": h_b4_run_neheb,
  "blackGate": h_b4_run_blackGate,
});
registerHandlers('b4d-run', {
  "sakashima": h_b4d_run_sakashima_phantasmal_auton,
  "phantasmal": h_b4d_run_sakashima_phantasmal_auton,
  "auton": h_b4d_run_sakashima_phantasmal_auton,
  "delina": h_b4d_run_delina,
  "myriad": h_b4d_run_myriad,
});
registerHandlers('b4e-run', {
  "odric": h_b4e_run_odric,
});
registerHandlers('b4f-run', {
  "zopandrel": h_b4f_run_zopandrel,
  "anim": h_b4f_run_anim,
  "kediss": h_b4f_run_kediss,
  "balefire": h_b4f_run_balefire,
  "hunters": h_b4f_run_hunters,
  "silverDragon": h_b4f_run_silverDragon,
  "frostEnter": h_b4f_run_frostEnter,
  "frostDraw": h_b4f_run_frostDraw,
  "fullThrottle": h_b4f_run_fullThrottle,
  "skrelv": h_b4f_run_skrelv,
  "sneak": h_b4f_run_sneak,
  "sneakSac": h_b4f_run_sneakSac,
  "noMercy": h_b4f_run_noMercy,
  "sephDie": h_b4f_run_sephDie,
  "sephBackAtk": h_b4f_run_sephBackAtk,
});
registerHandlers('b4g-run', {
  "uroSac": h_b4g_run_uroSac,
  "uroEtb": h_b4g_run_uroEtb,
  "orim": h_b4g_run_orim,
  "ghalta": h_b4g_run_ghalta,
  "aurelia3": h_b4g_run_aurelia3,
  "aurelia5": h_b4g_run_aurelia5,
  "chart": h_b4g_run_chart,
  "ainok": h_b4g_run_ainok,
  "plunderer": h_b4g_run_plunderer,
  "agni": h_b4g_run_agni,
});
registerHandlers('p3d-run', {
  "ardenn": h_p3d_run_ardenn,
  "opulence": h_p3d_run_opulence_disturbance_vitality_verbosity_bounty,
  "disturbance": h_p3d_run_opulence_disturbance_vitality_verbosity_bounty,
  "vitality": h_p3d_run_opulence_disturbance_vitality_verbosity_bounty,
  "verbosity": h_p3d_run_opulence_disturbance_vitality_verbosity_bounty,
  "bounty": h_p3d_run_opulence_disturbance_vitality_verbosity_bounty,
  "trespasser": h_p3d_run_trespasser,
  "bloodyTome": h_p3d_run_bloodyTome,
  "predation": h_p3d_run_predation,
  "stalkedPrey": h_p3d_run_stalkedPrey,
  "forsaken": h_p3d_run_forsaken,
  "restlessDead": h_p3d_run_restlessDead,
  "varragoth": h_p3d_run_varragoth,
  "broadside": h_p3d_run_broadside,
  "springheart": h_p3d_run_springheart,
});
registerHandlers('ecc-run', {
  "subterfugeGrant": h_ecc_run_subterfugeGrant,
  "subterfugeHit": h_ecc_run_subterfugeHit,
});
registerHandlers('eoc-run', {
  "wastewaker": h_eoc_run_wastewaker,
  "moraugUntap": h_eoc_run_moraugUntap,
});
registerHandlers('fdc-run', {
  "arachnogenesis": h_fdc_run_arachnogenesis,
  "dragonhawk": h_fdc_run_dragonhawk,
  "dragonhawkEnd": h_fdc_run_dragonhawkEnd,
  "packTactics": h_fdc_run_packTactics,
  "signpost": h_fdc_run_signpost,
  "myrSphere": h_fdc_run_myrSphere,
  "nogiAtk": h_fdc_run_nogiAtk,
  "scourgeXtra": h_fdc_run_scourgeXtra,
  "hellkiteX": h_fdc_run_hellkiteX,
  "unnatural": h_fdc_run_unnatural,
  "surrakForm": h_fdc_run_surrakForm,
});
registerHandlers('fic-run', {
  "terraReanim": h_fic_run_terraReanim,
  "cloudAtk": h_fic_run_cloudAtk,
  "tifaCombat": h_fic_run_tifaCombat,
  "armoryAttach": h_fic_run_armoryAttach,
  "banonLoot": h_fic_run_banonLoot,
  "barretDmg": h_fic_run_barretDmg,
  "estinienDraw": h_fic_run_estinienDraw,
  "gauRage": h_fic_run_gauRage,
  "hellkiteSteal": h_fic_run_hellkiteSteal,
  "hellkiteWin": h_fic_run_hellkiteWin,
  "hraesvelgrAid": h_fic_run_hraesvelgrAid,
  "interceptorRet": h_fic_run_interceptorRet,
  "observedStasis": h_fic_run_observedStasis,
  "shadowThrow": h_fic_run_shadowThrow,
  "umaroRandom": h_fic_run_umaroRandom,
  "vincentChaos": h_fic_run_vincentChaos,
});
registerHandlers('soc-leftovers-run', {
  "calligrapherInk": h_soc_leftovers_run_calligrapherInk,
  "firemaneDraw": h_soc_leftovers_run_firemaneDraw,
  "inkshield": h_soc_leftovers_run_inkshield,
  "martialImpetus": h_soc_leftovers_run_martialImpetus,
  "leitmotif": h_soc_leftovers_run_leitmotif,
  "bogbeast": h_soc_leftovers_run_bogbeast,
  "doubleP1": h_soc_leftovers_run_doubleP1,
  "tanazir": h_soc_leftovers_run_tanazir,
});
registerHandlers('frc', {
  "jaceCombat": h_frc_jaceCombat,
});
registerHandlers('trek', {
  "kangGoad": h_trek_kangGoad,
  "endCombat": h_trek_endCombat,
  "animosity": h_trek_animosity,
  "galileo": h_trek_galileo,
  "communicator": h_trek_communicator,
  "tpring": h_trek_tpring,
  "tuvok": h_trek_tuvok,
  "prometheus": h_trek_prometheus,
  "celebrant": h_trek_celebrant,
});
registerHandlers('soc', {
  "annihilator": h_soc_annihilator,
  "myriad": h_soc_myriad,
  "killianDraw": h_soc_killianDraw,
  "scrivContract": h_soc_scrivContract,
  "contractAtk": h_soc_contractAtk,
  "muddleCopy": h_soc_muddleCopy,
});
