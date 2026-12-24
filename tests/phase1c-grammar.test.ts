import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase1c.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { def, newGame, declareBlockers, startGame, Game, Card, registerCards, pass, answerDecision, castSpell, layer, abilitiesOf, activate, canActivate, chooseTriggerTargets, declareAttackers, tapForMana, restrOk, power, toughness } from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import { enter } from '../src/engine/rules/zones';
import '../src/engine/ai';

const ALL = Object.values(fixture) as unknown as ScryCard[];
let n = 0;
const official = (name: string): ScryCard => { const c = ALL.find(x => x.name === name); if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p1c-${++n}-${cl.def.id}` };
  registerCards([d]);
  if (d.back) registerCards([d.back]);
  return d;
}
const support = (name: string) => classify(official(name)).support;
const supported = (name: string) => ['auto', 'builtin'].includes(support(name));
const D = (name: string) => compileScry(official(name)).def as CardDef & { back?: CardDef };

function setup(): Game {
  const g = newGame({ seed: 7, humans: [], skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g);
  for (let i = 0; i < 80 && !(g.step === 'main1' && !g.stack.length && g.active === 0); i++) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); layer(g); return c; }
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const mana = (g: Game, pid: number, s: string) => { for (const ch of s) g.players[pid].pool.push(ch as never); };
const onBf = (g: Game, c: Card) => g.players.some(p => p.battlefield.some(x => x.uid === c.uid));
const life = (g: Game, pid: number) => g.players[pid].life;
const tokens = (g: Game, pid: number, name: string) => g.players[pid].battlefield.filter(c => def(c).name === name);

interface Opt { may?: boolean; pick?: (cards: Card[], text: string) => number[]; targets?: (Card | number)[]; log?: string[] }
function run(g: Game, o: Opt = {}) {
  for (const p of g.players) p.human = true;
  for (let i = 0; i < 600; i++) {
    if (g.choice) {
      const ts = (o.targets ?? []).map(t => typeof t === 'number' ? { player: t } : { card: t.uid });
      if (!chooseTriggerTargets(g, ts as never)) chooseTriggerTargets(g, [] as never);
      continue;
    }
    if (g.decision) {
      const d = g.decision as { kind: string; cards?: Card[]; text?: string };
      o.log?.push(`${d.kind}:${d.text ?? ''}`);
      if (d.kind === 'pick') answerDecision(g, (o.pick ? o.pick(d.cards ?? [], d.text ?? '') : (d.cards ?? []).slice(0, 1).map(c => c.uid)) as never);
      else if (d.kind === 'may') answerDecision(g, (!!o.may) as never);
      else answerDecision(g, false as never);
      continue;
    }
    if (g.stack.length || g.pending.length) { pass(g, g.priority!); continue; }
    break;
  }
}
function cast(g: Game, pid: number, d: CardDef, targets: (Card | number)[] = [], o: Opt & { extra?: object } = {}) {
  const c = hand(g, pid, d); g.priority = pid;
  const ts = targets.map(t => typeof t === 'number' ? { player: t } : { card: t.uid });
  expect(castSpell(g, pid, c.uid, { targets: ts, ...(o.extra ?? {}) } as never), 'cast ' + d.name).toBe(true);
  run(g, { ...o, targets: o.targets ?? targets });
  return c;
}
function castPermanent(g: Game, pid: number, d: CardDef, o: Opt = {}) {
  const c = hand(g, pid, d); g.priority = pid;
  expect(castSpell(g, pid, c.uid, {} as never), 'cast ' + d.name).toBe(true);
  run(g, o);
  return c;
}
/** Activate the i-th ability (from abilitiesOf) of c, choosing targets. */
function act(g: Game, pid: number, c: Card, i: number, targets: (Card | number)[] = [], o: Opt = {}) {
  for (const p of g.players) p.human = true;
  g.priority = pid;
  const ts = targets.map(t => typeof t === 'number' ? { player: t } : { card: t.uid });
  expect(activate(g, pid, c.uid, i, ts.length ? { targets: ts } as never : undefined), 'activate ' + def(c).name).toBe(true);
  run(g, { ...o, targets: o.targets ?? targets });
}
const abIdx = (g: Game, c: Card, re: RegExp) => abilitiesOf(g, c).findIndex(a => re.test(a.label ?? ''));

describe('Phase 1c: classification', () => {
  it('newly supported cards classify as supported', () => {
    const names = ['Frost Breath', 'Snow Day', 'Kor Hookmaster', 'Labyrinth Minotaur', 'Breaching Leviathan', "Kiora Bests the Sea God", 'Reduce // Rubble', "Barl's Cage",
      'Incubator Drone', 'Dance with Devils', 'Sparkspitter', 'Cloudseeder', 'Triskelavus', 'Llanowar Mentor',
      'Commanding Presence', 'Staggering Insight', "Cathar's Call", "Medic's Kitesail", 'Esika, God of the Tree // The Prismatic Bridge', 'Battery Bearer', 'Criminal Past', 'Cloudsteel Kirin',
      "Mishra's Workshop", 'Omen Hawker', 'Pillar of the Paruns', 'Somberwald Sage', 'Sliver Hive', "Gideon's Memorial", 'Geosurge', 'Fíli and Kíli, Joyous', 'Master of Dark Rites', 'Untaidake, the Cloud Keeper', 'Vedalken Engineer', 'Guidelight Optimizer', 'Purple Dragon Punks',
      'Brazen Collector', 'Sakura-Tribe Springcaller', 'Kessig Naturalist // Lord of the Ulvenwald', 'Burst Lightning', 'Shivan Fire', 'Roil Eruption', 'Saproling Migration', "Conqueror's Pledge"];
    for (const nm of names) expect(supported(nm), nm).toBe(true);
  });
  it('shapes that cannot be modelled exactly stay unsupported', () => {
    for (const nm of ['Send to Sleep', 'Icy Blast', 'Sound the Call', 'Drudge Spell']) expect(supported(nm), nm).toBe(false);
  });
});

describe('Phase 1c: freeze ("doesn\'t untap during its controller\'s next untap step")', () => {
  it('Frost Breath taps and freezes up to two target creatures', () => {
    const g = setup(); const bears = card('Grizzly Bears');
    const a = put(g, 1, bears), b = put(g, 1, bears);
    mana(g, 0, 'UUU'); cast(g, 0, card('Frost Breath'), [a, b]);
    for (const c of [a, b]) { expect(c.tapped).toBe(true); expect(c.freeze).toBe(1); }
  });
  it("Barl's Cage freezes a target creature without tapping it", () => {
    const g = setup(); const b = put(g, 1, card('Grizzly Bears'));
    const cage = put(g, 0, card("Barl's Cage"));
    mana(g, 0, 'CCC'); act(g, 0, cage, abIdx(g, cage, /untap/), [b]);
    expect(b.tapped).toBe(false); expect(b.freeze).toBe(1);
  });
  it("Kor Hookmaster's enters trigger taps and freezes the target", () => {
    const g = setup(); const b = put(g, 1, card('Grizzly Bears'));
    mana(g, 0, 'WWW'); castPermanent(g, 0, card('Kor Hookmaster'), { targets: [b] });
    expect(b.tapped).toBe(true); expect(b.freeze).toBe(1);
  });
  it("Chandra's Revolution freezes the land (second target), not the damaged creature", () => {
    const g = setup(); const b = put(g, 1, card('Grizzly Bears')); const l = put(g, 1, card('Forest'));
    mana(g, 0, 'RRRR'); cast(g, 0, card("Chandra's Revolution"), [b, l]);
    expect(l.freeze).toBe(1); expect(b.freeze).toBeUndefined();
  });
});

describe('Phase 1c: token abilities given by the following sentence', () => {
  it('Incubator Drone makes an Eldrazi Scion whose sacrifice adds {C}', () => {
    const g = setup(); mana(g, 0, 'UUUU'); castPermanent(g, 0, card('Incubator Drone'));
    const [sc] = tokens(g, 0, 'Eldrazi Scion'); expect(sc).toBeTruthy();
    const i = abIdx(g, sc, /sacrifice/i); expect(i).toBeGreaterThanOrEqual(0);
    act(g, 0, sc, i);
    expect(onBf(g, sc)).toBe(false);
    expect(g.players[0].pool.length).toBe(1);
  });
  it('Dance with Devils makes Devils that deal 1 damage when they die', () => {
    const g = setup(); mana(g, 0, 'RRRR'); cast(g, 0, card('Dance with Devils'));
    expect(tokens(g, 0, 'Devil').length).toBe(2);
    const dv = tokens(g, 0, 'Devil')[0]; const l1 = life(g, 1);
    mana(g, 0, 'R'); cast(g, 0, card('Shock'), [dv], { targets: [1] });
    expect(l1 - life(g, 1)).toBe(1);
  });
  it('Sparkspitter makes a Spark Elemental with trample, haste and the end-step sacrifice trigger', () => {
    const d = D('Sparkspitter');
    const tok = d.abilities![0].effects[0].tok!;
    expect(tok.name).toBe('Spark Elemental');
    expect(tok.kws).toEqual(expect.arrayContaining(['trample', 'haste']));
    expect(tok.ext?.triggers?.[0].effects[0].op).toBe('sacThis');
  });
  it('Llanowar Mentor makes a Llanowar Elves token that taps for {G}', () => {
    const tok = D('Llanowar Mentor').abilities![0].effects[0].tok!;
    expect(tok.name).toBe('Llanowar Elves');
    expect(tok.ext?.mana?.[0].add).toEqual(['G']);
  });
});

describe('Phase 1c: keyword plus quoted granted ability', () => {
  it("Staggering Insight grants lifelink and the combat-damage draw trigger", () => {
    const st = D('Staggering Insight').statics!;
    expect(st.some(s => s.k === 'kw' && s.kws?.includes('lifelink'))).toBe(true);
    const gr = st.find(s => s.k === 'grantAbil');
    expect(gr?.grant?.triggers?.[0].ev).toBe('combatDamagePlayer');
  });
  it('The Reaver Cleaver keeps its "player or planeswalker" trigger', () => {
    const gr = D('The Reaver Cleaver').statics!.find(s => s.k === 'grantAbil');
    expect(gr?.grant?.triggers?.[0].ev).toBe('combatDamagePlayerOrPw');
  });
  it('Battery Bearer grants restricted colorless mana to creatures you control', () => {
    const g = setup(); put(g, 0, card('Battery Bearer')); const b = put(g, 0, card('Grizzly Bears'));
    layer(g);
    expect(def(b).mana?.some(m => m.only === 'artifact')).toBe(true);
  });
});

describe('Phase 1c: mana spend restrictions', () => {
  it("Mishra's Workshop adds three restricted colorless mana usable for artifact spells only", () => {
    const g = setup(); const w = put(g, 0, card("Mishra's Workshop"));
    expect(tapForMana(g, 0, w.uid, 0)).toBe(true);
    expect(g.players[0].pool).toEqual(['C@artifactSpell:', 'C@artifactSpell:', 'C@artifactSpell:']);
    const sol = card('Sol Ring'), bears = card('Grizzly Bears');
    expect(restrOk('artifactSpell:', { spell: sol } as never)).toBe(true);
    expect(restrOk('artifactSpell:', { spell: bears } as never)).toBe(false);
    expect(restrOk('artifactSpell:', { act: sol } as never)).toBe(false);
  });
  it("Omen Hawker's mana can be spent only to activate abilities", () => {
    expect(restrOk('actOnly:', { act: card('Sol Ring') } as never)).toBe(true);
    expect(restrOk('actOnly:', { spell: card('Shock') } as never)).toBe(false);
    expect(D('Omen Hawker').mana![0].only).toBe('actOnly');
  });
  it("Pillar of the Paruns: multicolored spells only", () => {
    expect(D('Pillar of the Paruns').mana![0].only).toBe('multicolorSpell');
    expect(restrOk('multicolorSpell:', { spell: card('Terminate') } as never)).toBe(true);
    expect(restrOk('multicolorSpell:', { spell: card('Shock') } as never)).toBe(false);
  });
  it('type lists: Sliver, Aura/Equipment, Dwarf/Equipment/Saga spells', () => {
    expect(D('Sliver Hive').mana![1].only).toBe('typeSpell:Sliver');
    expect(D('Codsworth, Handy Helper').mana![0].only).toBe('typeSpell:Aura+Equipment');
    expect(D('Fíli and Kíli, Joyous').mana![0].only).toBe('typeSpell:Dwarf+Equipment+Saga');
    expect(restrOk('typeSpell:Aura+Equipment', { spell: card('Pacifism') } as never)).toBe(true);
    expect(restrOk('typeSpell:Aura+Equipment', { spell: card('Sol Ring') } as never)).toBe(false);
  });
  it('artifact spell or any ability / artifact spell or artifact ability', () => {
    expect(D('Purple Dragon Punks').mana![0].only).toBe('artifactSpellOrAb');
    expect(restrOk('artifactSpellOrAb:', { act: card('Grizzly Bears') } as never)).toBe(true);
    expect(restrOk('artifactSpellOrAb:', { spell: card('Shock') } as never)).toBe(false);
    expect(D('Cargo Ship').mana![0].only).toBe('artifactOrArtifactAb');
    expect(restrOk('artifactOrArtifactAb:', { act: card('Grizzly Bears') } as never)).toBe(false);
    expect(restrOk('artifactOrArtifactAb:', { act: card('Sol Ring') } as never)).toBe(true);
  });
  it("Gideon's Memorial: planeswalker spells only", () => {
    expect(D("Gideon's Memorial").mana![0].only).toBe('pwSpell');
  });
  it('Geosurge adds restricted mana usable for artifact or creature spells', () => {
    const g = setup(); mana(g, 0, 'RRRR'); cast(g, 0, card('Geosurge'));
    expect(g.players[0].pool.filter(s => s === 'R@artifactOrCreatureSpell').length).toBe(7);
    expect(restrOk('artifactOrCreatureSpell:', { spell: card('Grizzly Bears') } as never)).toBe(true);
    expect(restrOk('artifactOrCreatureSpell:', { spell: card('Shock') } as never)).toBe(false);
  });
  it('costs on restricted mana abilities are kept (life, sacrifice, mana)', () => {
    const un = D('Untaidake, the Cloud Keeper').abilities![0];
    expect(un.life).toBe(2); expect(un.effects[0].kind).toBe('legendary');
    const md = D('Master of Dark Rites').abilities![0];
    expect(md.sacF?.other).toBe(true); expect(md.effects[0].kind).toBe('typeSpell:Vampire+Cleric+Demon');
    const gs = D('Generator Servant').abilities![0];
    expect(gs.sac).toBe(true); expect(gs.tap).toBe(true);
  });
  it('Untaidake pays 2 life and adds two mana usable for legendary spells only', () => {
    const g = setup(); const u = put(g, 0, card('Untaidake, the Cloud Keeper')); u.tapped = false;
    const l0 = life(g, 0);
    const i = abIdx(g, u, /pay 2 life/i); expect(i).toBeGreaterThanOrEqual(0);
    act(g, 0, u, i);
    expect(l0 - life(g, 0)).toBe(2);
    expect(g.players[0].pool).toEqual(['C@legendary', 'C@legendary']);
  });
});

describe('Phase 1c: mana retention ("you don\'t lose this mana as steps and phases end")', () => {
  it('Brazen Collector adds {R} that is kept until end of turn', () => {
    const d = D('Brazen Collector');
    expect(d.triggers![0].effects[0]).toMatchObject({ op: 'addMana', kind: 'keep' });
    expect(D('Savage Ventmaw').triggers![0].effects[0]).toMatchObject({ op: 'addMana', kind: 'keep' });
  });
  it('Savage Ventmaw: the mana stays in the pool after the current step ends', () => {
    const g = setup(); const p = g.players[0];
    p.pool.push('R@keep' as never); p.keepT = g.turn;
    // advance through the rest of the turn's steps without leaving the turn
    for (let i = 0; i < 6 && g.turn === 1; i++) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority ?? g.active); if (g.step !== 'main1') break; }
    expect(g.players[0].pool.some(s => String(s).startsWith('R'))).toBe(true);
  });
});

describe('Phase 1c: kicked "instead" tails', () => {
  it('Burst Lightning deals 2, or 4 if kicked', () => {
    const g = setup(); mana(g, 0, 'R'); const l1 = life(g, 1);
    cast(g, 0, card('Burst Lightning'), [1]);
    expect(l1 - life(g, 1)).toBe(2);
    const g2 = setup(); mana(g2, 0, 'RRRRR'); const l2 = life(g2, 1);
    cast(g2, 0, card('Burst Lightning'), [1], { extra: { kicked: true } });
    expect(l2 - life(g2, 1)).toBe(4);
  });
  it('Saproling Migration makes two Saprolings, or four if kicked', () => {
    const g = setup(); mana(g, 0, 'GGG'); cast(g, 0, card('Saproling Migration'));
    expect(tokens(g, 0, 'Saproling').length).toBe(2);
    const g2 = setup(); mana(g2, 0, 'GGGGGGG'); cast(g2, 0, card('Saproling Migration'), [], { extra: { kicked: true } });
    expect(tokens(g2, 0, 'Saproling').length).toBe(4);
  });
});

describe('Phase 1c: exactness fixes on previously supported cards', () => {
  it('"It/They can\'t be regenerated" now marks the destroy as noRegen', () => {
    expect(D('Terminate').spell!.effects[0]).toMatchObject({ op: 'destroy', kind: 'noRegen' });
    expect(D('Wrath of God').spell!.effects[0]).toMatchObject({ op: 'destroy', kind: 'noRegen' });
    const ps = D('Plague Spores').spell!.effects;
    expect(ps[0]).toMatchObject({ op: 'destroy', kind: 'noRegen' });
    expect(ps[1]).toMatchObject({ op: 'destroy', kind: 'noRegen' });
  });
  it('group pronouns bind to the group, not the source', () => {
    const js = D('Join Shields').spell!.effects;
    expect(js[1].who).toEqual({ all: { ctrl: 'you', types: ['Creature'] } });
  });
  it('"player or planeswalker" combat damage triggers fire for planeswalkers too', () => {
    expect(D('Dreadhorde Butcher').triggers![0].ev).toBe('combatDamagePlayerOrPw');
  });
});
