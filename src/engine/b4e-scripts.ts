/** Popular Batch 4e: hand-written rules for granted abilities and type changes.
 * Keys are the exact normalized unparsed lines ("~" = the card's name, lowercase, no trailing period). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Static, CEFx } from './types';

type Patch = (d: CardDef) => void;
const E = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'b4e:' + kind, ...extra });
const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const abil = (d: CardDef, a: ActAbility) => { (d.abilities ??= []).push(a); };
const st = (d: CardDef, ...s: Static[]) => { (d.statics ??= []).push(...s); };
const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };

const CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'] } };
const YOUR_CREATURE: TSlot = { who: 'perm', f: { types: ['Creature'], ctrl: 'you' } };
const TREASURE = { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' };

/** "When this creature dies, return it to the battlefield tapped under its owner's control …" */
const diesReturn = (kind: string, extra: Effect[] = [], label = 'return it to the battlefield tapped under its owner\'s control'): CEFx =>
  ({ grant: { triggers: [T('dies', [E(kind), ...extra], { subj: 'self', label })] } });
const grantEot = (ce: CEFx, who = 't0'): Effect => ({ op: 'becomes', who, until: 'eot', ce });

const CD_PLAYER_DRAW: TriggerDef = T('combatDamagePlayer', [{ op: 'draw', n: 1 }], { subj: 'self', label: 'draw a card' });

export const B4E_SCRIPTS: Record<string, Record<string, Patch>> = {
  'Mirror Entity': {
    '{x}: until end of turn, creatures you control have base power and toughness x/x and gain all creature types': d =>
      abil(d, { label: 'Creatures you control have base power and toughness X/X and gain all creature types until end of turn', mana: { generic: 0, x: 1 }, effects: [E('mirrorEntity')] }),
  },
  'Herd Heirloom': {
    '{t}: until end of turn, target creature you control with power 4 or greater gains trample and "whenever ~ deals combat damage to a player, draw a card."': d =>
      abil(d, { label: 'Target creature you control with power 4 or greater gains trample and a combat-damage draw trigger', tap: true, effects: [{ op: 'grant', who: 't0', kw: ['trample'] }, grantEot({ grant: { triggers: [CD_PLAYER_DRAW] } })],
        tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you', powGE: 4 } }] }),
  },
  'Destiny Spinner': {
    "creature and enchantment spells you control can't be countered": d =>
      st(d, { k: 'spellsUncounterable', who: 'self', spellF: { types: ['Creature'] } }, { k: 'spellsUncounterable', who: 'self', spellF: { types: ['Enchantment'] } }),
    '{3}{g}: target land you control becomes an x/x elemental creature with trample and haste until end of turn, where x is the number of enchantments you control. it\'s still a land': d =>
      abil(d, { label: 'Target land you control becomes an X/X Elemental creature with trample and haste until end of turn', mana: { generic: 3, G: 1 }, effects: [E('destinySpinner')], tslots: [{ who: 'perm', f: { types: ['Land'], ctrl: 'you' } }] }),
  },
  'Triumph of the Hordes': {
    'until end of turn, creatures you control get +1/+1 and gain trample and infect': d =>
      spell(d, [{ op: 'pump', who: { all: { types: ['Creature'], ctrl: 'you' } }, n: 1, m: 1 }, { op: 'grant', who: { all: { types: ['Creature'], ctrl: 'you' } }, kw: ['trample', 'infect'] }]),
  },
  "Akroma's Memorial": {
    'creatures you control have flying, first strike, vigilance, trample, haste, and protection from black and from red': d =>
      st(d, { k: 'kw', who: 'all', f: { types: ['Creature'], ctrl: 'you' }, kws: ['flying', 'first strike', 'vigilance', 'trample', 'haste', 'protection from black', 'protection from red'] }),
  },
  'Undying Malice': {
    'until end of turn, target creature gains "when ~ dies, return it to the battlefield tapped under its owner\'s control with a +1/+1 counter on it."': d =>
      spell(d, [grantEot(diesReturn('retTapP1', [], 'return it tapped with a +1/+1 counter'))], [CREATURE]),
  },
  'Feign Death': {
    'until end of turn, target creature gains "when ~ dies, return it to the battlefield tapped under its owner\'s control with a +1/+1 counter on it."': d =>
      spell(d, [grantEot(diesReturn('retTapP1', [], 'return it tapped with a +1/+1 counter'))], [CREATURE]),
  },
  'Fake Your Own Death': {
    'until end of turn, target creature gets +2/+0 and gains "when ~ dies, return it to the battlefield tapped under its owner\'s control and you create a treasure token."': d =>
      spell(d, [{ op: 'pump', who: 't0', n: 2, m: 0 }, grantEot(diesReturn('retTap', [{ op: 'token', tok: TREASURE, n: 1 } as Effect], 'return it tapped; you create a Treasure'))], [CREATURE]),
  },
  'Supernatural Stamina': {
    'until end of turn, target creature gets +2/+0 and gains "when ~ dies, return it to the battlefield tapped under its owner\'s control."': d =>
      spell(d, [{ op: 'pump', who: 't0', n: 2, m: 0 }, grantEot(diesReturn('retTap'))], [CREATURE]),
  },
  'Mikaeus, the Unhallowed': {
    'whenever a human deals damage to you, destroy it': d =>
      trig(d, T('damagePlayer', [E('mikaeusDestroy')], { subj: 'any', f: { types: ['Human'] }, pl: 'you', label: 'destroy that Human' })),
    'other non-human creatures you control get +1/+1 and have undying': d => {
      const f = { types: ['Creature'], ctrl: 'you' as const, notTypes: ['Human'] };
      st(d, { k: 'pt', who: 'others', f, p: 1, t: 1 }, { k: 'grantAbil', who: 'others', f, grant: { triggers: [T('dies', [{ op: 'undying' }], { subj: 'self', ifc: { k: 'noP1P1' }, label: 'Undying' })] } } as unknown as Static);
    },
  },
  "Legolas's Quick Reflexes": {
    'untap target creature. until end of turn, it gains reach, hexproof, and "whenever ~ becomes tapped, it deals damage equal to its power to up to one target creature."': d =>
      spell(d, [{ op: 'untap', who: 't0' }, { op: 'grant', who: 't0', kw: ['reach', 'hexproof'] },
        grantEot({ grant: { triggers: [T('becomesTapped', [{ op: 'damage', who: 't0', n: { pow: 'self' } }], { subj: 'self', tslots: [{ ...CREATURE, opt: true }], label: 'deal damage equal to its power to up to one target creature' })] } })], [CREATURE]),
  },
  'Odric, Lunarch Marshal': {
    'at the beginning of each combat, creatures you control gain first strike until end of turn if a creature you control has first strike. the same is true for flying, deathtouch, double strike, haste, hexproof, indestructible, lifelink, menace, reach, skulk, trample, and vigilance': d =>
      trig(d, T('beginCombat', [E('odric')], { pl: 'any', label: 'creatures you control gain each keyword a creature you control has' })),
  },
  'Ophidian Eye': {
    'whenever enchanted creature deals damage to an opponent, you may draw a card': d =>
      trig(d, T('damagePlayer', [{ op: 'may', text: 'draw a card', sub: [{ op: 'draw', n: 1 }] }], { subj: 'attached', pl: 'notyou', label: 'you may draw a card' })),
  },
  'Blood Moon': {
    'nonbasic lands are mountains': d => st(d, { k: 'areMountain', who: 'all' } as unknown as Static),
  },
  'Allosaurus Shepherd': {
    "green spells you control can't be countered": d => st(d, { k: 'spellsUncounterable', who: 'self', spellF: { colors: ['G'] } as never }),
    '{4}{g}{g}: until end of turn, each elf creature you control has base power and toughness 5/5 and becomes a dinosaur in addition to its other creature types': d =>
      abil(d, { label: 'Each Elf creature you control has base power and toughness 5/5 and becomes a Dinosaur until end of turn', mana: { generic: 4, G: 2 },
        effects: [{ op: 'becomes', who: { all: { types: ['Creature', 'Elf'], ctrl: 'you' } }, until: 'eot', ce: { p: 5, t: 5, addSub: ['Dinosaur'] } }] }),
  },
  'Mirror Box': {
    'the "legend rule" doesn\'t apply to permanents you control': d => st(d, { k: 'noLegendRuleAll', who: 'self' }),
    'each nontoken creature you control gets +1/+1 for each other creature you control with the same name as that creature': d => st(d, { k: 'mirrorNames', who: 'self' } as unknown as Static),
  },
  'Leyline of the Guildpact': {
    'each nonland permanent you control is all colors': d => st(d, { k: 'allColors', who: 'self' } as unknown as Static),
  },
  'Kaldra Compleat': {
    'equipped creature gets +5/+5 and has first strike, trample, indestructible, haste, and "whenever ~ deals combat damage to a creature, exile that creature."': d => {
      st(d, { k: 'pt', who: 'attached', p: 5, t: 5 }, { k: 'kw', who: 'attached', kws: ['first strike', 'trample', 'indestructible', 'haste'] });
      trig(d, T('combatDamageCreature', [{ op: 'exile', who: 'ev' }], { subj: 'attached', label: 'exile that creature' }));
    },
  },
  'Song of the Dryads': {
    'enchanted permanent is a colorless forest land': d => st(d, { k: 'songDryads', who: 'attached' } as unknown as Static),
  },
  'Power Fist': {
    'equipped creature has trample and "whenever ~ deals combat damage to a player, put that many +1/+1 counters on it."': d => {
      st(d, { k: 'kw', who: 'attached', kws: ['trample'] });
      trig(d, T('combatDamagePlayer', [{ op: 'addC', who: 'attached', kind: '+1/+1', n: 'ev' }], { subj: 'attached', label: 'put that many +1/+1 counters on it' }));
    },
  },
  'Passionate Archaeologist': {
    'commander creatures you own have "whenever you cast a spell from exile, ~ deals damage equal to that spell\'s mana value to target opponent."': d =>
      st(d, { k: 'grantAbil', who: 'all', f: { types: ['Creature'], cmdr: 'own' }, grant: { triggers: [T('cast', [{ op: 'damage', pl: 't0', n: { mv: 'ev' } }], { pl: 'you', b4eFromExile: true, tslots: [{ who: 'opp' }], label: 'deal damage equal to that spell\'s mana value to target opponent' })] } } as unknown as Static),
  },
  "Valgavoth's Lair": {
    "~ enters tapped. as it enters, choose a color": d => { d.etbTapped = true; d.chooseColor = true; },
  },
  'Sticky Fingers': {
    'enchanted creature has menace and "whenever ~ deals combat damage to a player, create a treasure token."': d => {
      st(d, { k: 'kw', who: 'attached', kws: ['menace'] });
      trig(d, T('combatDamagePlayer', [{ op: 'token', tok: TREASURE, n: 1 } as Effect], { subj: 'attached', label: 'create a Treasure token' }));
    },
  },
  'Multiversal Passage': {
    'as ~ enters, choose a basic land type. then you may pay 2 life. if you don\'t, it enters tapped': d => { (d as CardDef & { chooseLandType?: boolean }).chooseLandType = true; d.shock = 2; },
    '~ is the chosen type': d => st(d, { k: 'chosenLandSelf', who: 'self' } as unknown as Static),
  },
  'Inkmoth Nexus': {
    '{1}: ~ becomes a 1/1 phyrexian blinkmoth artifact creature with flying and infect until end of turn. it\'s still a land': d =>
      abil(d, { label: 'Becomes a 1/1 Phyrexian Blinkmoth artifact creature with flying and infect until end of turn', mana: { generic: 1 },
        effects: [{ op: 'becomes', who: 'self', until: 'eot', ce: { addTypes: ['Artifact', 'Creature'], addSub: ['Phyrexian', 'Blinkmoth'], p: 1, t: 1, addKw: ['flying', 'infect'] } }] }),
  },
  'Witness Protection': {
    'enchanted creature loses all abilities and is a green and white citizen creature with base power and toughness 1/1 named legitimate businessperson': d => st(d, { k: 'witnessProt', who: 'attached' } as unknown as Static),
  },
  'Maha, Its Feathers Night': {
    'creatures your opponents control have base toughness 1': d => st(d, { k: 'baseTough1', who: 'all', f: { types: ['Creature'], ctrl: 'opp' } } as unknown as Static),
  },
  'Deadeye Navigator': {
    'as long as ~ is paired with another creature, each of those creatures has "{1}{u}: exile ~, then return it to the battlefield under your control."': d => st(d, { k: 'deadeyePair', who: 'self' } as unknown as Static),
  },
  'Drana and Linvala': {
    "activated abilities of creatures your opponents control can't be activated": d => st(d, { k: 'oppCreaturesCantAct', who: 'self' } as unknown as Static),
    '~ has all activated abilities of all creatures your opponents control. you may spend mana as though it were mana of any color to activate those abilities': d => { (d as CardDef & { copyOppActs?: boolean }).copyOppActs = true; },
  },
};
void YOUR_CREATURE;
