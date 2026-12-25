/** Engine cleanup Phase 3d: card scripts for small mechanics (runtime kinds prefixed 'p3d:'). */
import type { CardDef, Effect, TriggerDef, Static, ActAbility } from './types';

type Patch = (d: CardDef) => void;
const S = (kind: string): Effect => ({ op: 'script', kind: 'p3d:' + kind });
const T = (ev: string, kind: string, p3dEnc: TriggerDef['p3dEnc'], label: string, extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label, effects: [S(kind)], p3dEnc, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const stat = (d: CardDef, ...ss: Static[]) => { (d.statics ??= []).push(...ss); };

const ATTACKED = 'whenever enchanted player is attacked, ';
const boast = (label: string, kind: string, extra: Partial<ActAbility> = {}) => (d: CardDef) => { (d.abilities ??= []).push({ label, p3dBoast: true, effects: [S(kind)], ...extra }); };
const P3D_BOAST: Record<string, Record<string, Patch>> = {
  'Varragoth, Bloodsky Sire': { 'boast — {1}{b}: target player searches their library for a card, then shuffles and puts that card on top': boast('Boast — {1}{B}: Target player searches their library for a card, then shuffles and puts that card on top', 'varragoth', { mana: { generic: 1, B: 1 } as never, tslots: [{ who: 'player' }] }) },
  'Broadside Bombardiers': { 'boast — sacrifice another creature or artifact: ~ deals damage equal to 2 plus the sacrificed permanent\'s mana value to any target': boast('Boast — Sacrifice another creature or artifact: deals damage equal to 2 plus the sacrificed permanent\'s mana value to any target', 'broadside', { sacF: { f: { anyType: ['Creature', 'Artifact'] }, n: 1, other: true }, tslots: [{ who: 'any' }] }) },
  'Birgi, God of Storytelling // Harnfel, Horn of Bounty': { 'creatures you control can boast twice during each of your turns rather than once': d => { d.p3dBoastTwice = true; } },
};
export const P3D_SCRIPTS: Record<string, Record<string, Patch>> = {
  'Curse of Opulence': { [ATTACKED + 'create a gold token. each opponent attacking that player does the same']: d => trig(d, T('attackPlayer', 'opulence', 'attacked', 'create a Gold token; each opponent attacking that player does the same')) },
  'Curse of Disturbance': { [ATTACKED + 'create a 2/2 black zombie creature token. each opponent attacking that player does the same']: d => trig(d, T('attackPlayer', 'disturbance', 'attacked', 'create a Zombie token; each opponent attacking that player does the same')) },
  'Curse of Vitality': { [ATTACKED + 'you gain 2 life. each opponent attacking that player does the same']: d => trig(d, T('attackPlayer', 'vitality', 'attacked', 'you gain 2 life; each opponent attacking that player does the same')) },
  'Curse of Verbosity': { [ATTACKED + 'you draw a card. each opponent attacking that player does the same']: d => trig(d, T('attackPlayer', 'verbosity', 'attacked', 'you draw a card; each opponent attacking that player does the same')) },
  'Curse of Bounty': { [ATTACKED + 'untap all nonland permanents you control. each opponent attacking that player untaps all nonland permanents they control']: d => trig(d, T('attackPlayer', 'bounty', 'attacked', 'untap all nonland permanents; each opponent attacking that player does the same')) },
  "Trespasser's Curse": { ['whenever a creature enchanted player controls enters, that player loses 1 life and you gain 1 life']: d => trig(d, T('etb', 'trespasser', 'etbCtl', 'that player loses 1 life and you gain 1 life', { subj: 'any', f: { types: ['Creature'] } })) },
  'Curse of the Bloody Tome': { ["at the beginning of enchanted player's upkeep, that player mills two cards"]: d => trig(d, T('upkeep', 'bloodyTome', 'upkeep', 'that player mills two cards')) },
  'Curse of Predation': { ['whenever a creature attacks enchanted player, put a +1/+1 counter on it']: d => trig(d, T('attacks', 'predation', 'attacksIt', 'put a +1/+1 counter on it', { subj: 'any' })) },
  'Curse of Stalked Prey': { ['whenever a creature deals combat damage to enchanted player, put a +1/+1 counter on that creature']: d => trig(d, T('combatDamagePlayer', 'stalkedPrey', 'combatDmgTo', 'put a +1/+1 counter on that creature', { subj: 'any' })) },
  'Curse of the Forsaken': { ['whenever a creature attacks enchanted player, its controller gains 1 life']: d => trig(d, T('attacks', 'forsaken', 'attacksIt', 'its controller gains 1 life', { subj: 'any' })) },
  'Curse of the Restless Dead': { ['whenever a land enchanted player controls enters, you create a 2/2 black zombie creature token with decayed']: d => trig(d, T('etb', 'restlessDead', 'etbLandCtl', 'create a 2/2 black Zombie token with decayed', { subj: 'any', f: { types: ['Land'] } })) },
  "Curse of Death's Hold": { ['creatures enchanted player controls get -1/-1']: d => stat(d, { k: 'pt', who: 'p3dEnc', p: -1, t: -1 } as Static) },
  'Curse of the Nightly Hunt': { ['creatures enchanted player controls attack each combat if able']: d => stat(d, { k: 'mustAttack', who: 'p3dEnc' } as Static) },
  ...P3D_BOAST,
  'Springheart Nantuko': { "landfall — whenever a land you control enters, you may pay {1}{g} if ~ is attached to a creature you control. if you do, create a token that's a copy of that creature. if you didn't create a token this way, create a 1/1 green insect creature token": d => trig(d, T('etb', 'springheart', undefined, "you may pay {1}{G} to copy the enchanted creature; otherwise create an Insect", { subj: 'any', f: { types: ['Land'], ctrl: 'you' } })) },
  'Necromancy': {
    "you may cast ~ as though it had flash. if you cast it any time a sorcery couldn't have been cast, the controller of the permanent it becomes sacrifices it at the beginning of the next cleanup step": d => { d.keywords = [...new Set([...(d.keywords ?? []), 'flash'])]; },
    'when ~ enters, if it\'s on the battlefield, it becomes an aura with "enchant creature put onto the battlefield with ~." put target creature card from a graveyard onto the battlefield under your control and attach ~ to it. when ~ leaves the battlefield, that creature\'s controller sacrifices it': d => trig(d,
      { on: 'x', ev: 'etb', subj: 'self', label: "becomes an Aura; put target creature card from a graveyard onto the battlefield under your control and attach Necromancy to it", tslots: [{ who: 'card', f: { types: ['Creature'] } }], effects: [S('necroEtb')] },
      { on: 'x', ev: 'ltb', subj: 'self', label: "that creature's controller sacrifices it", effects: [S('necroLtb')] }),
  },
  'Ardenn, Intrepid Archaeologist': { 'at the beginning of combat on your turn, you may attach any number of auras and equipment you control to target permanent or player': d => trig(d,
      { on: 'x', ev: 'beginCombat', pl: 'you', label: 'you may attach any number of Auras and Equipment you control to target permanent or player', tslots: [{ who: 'p3dPermPlayer' }], effects: [S('ardenn')] }) },
};
