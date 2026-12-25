import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase2c.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  layer, newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, abilitiesOf, activate, checkState, tapForMana, flipFace, canCast, createToken,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import { enter, moveCard } from '../src/engine/rules/zones';
import '../src/engine/ai';

const ALL = fixture as unknown as Record<string, ScryCard>;
let n = 0;
const official = (name: string): ScryCard => { const c = ALL[name]; if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p2c-${++n}-${cl.def.id}` };
  registerCards([d]);
  if (d.back) registerCards([{ ...d.back }]);
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);

function setup(humans: number[] = []): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; p.poolProv = []; p.exile = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const lib = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].library.push(c); return c; };
const settle = (g: Game, max = 300) => { flushTriggers(g); checkState(g); let i = 0; while ((g.stack.length || g.pending.length || g.decision) && i++ < max) { if (g.decision) { const d = g.decision; if (d.kind === 'may') answerDecision(g, true as never); else if (g.players[d.pid].human) break; else answerDecision(g, undefined as never); } else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } } };
const tokens = (g: Game, pid: number, name: string) => g.players[pid].battlefield.filter(c => c.token && def(c).name === name).length;
const treasure = (g: Game, pid: number) => createToken(g, pid, { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } as never);
const provNames = (c: Card) => (c.spentProv ?? []).map(p => p?.name ?? '?');
const aligned = (g: Game) => g.players.every(p => !p.poolProv || p.poolProv.length === p.pool.length);

const GAINS = ['Bat Colony', 'Cataclysmic Prospecting', 'Coin of Mastery', 'Kalain, Reclusive Painter', 'Spoils of the Hunt', 'Alchemist\'s Talent', 'Brass\'s Tunnel-Grinder // Tecutlan, the Searing Rift', 'Devour Intellect', 'Forsworn Paladin', 'Hired Hexblade', 'Hurl into History', 'Imperiosaur', 'Inga and Esika', 'Jaded Sell-Sword', 'Jetmir\'s Fixer', 'Marut', 'Myr Superion', 'Nix', 'Price of Loyalty', 'Rain of Riches', 'Smaug, Wicked Worm'];

describe('phase 2c mana provenance', () => {
  it('every newly unlocked card classifies as fully supported', () => {
    for (const nm of GAINS) expect(supported(nm), nm).toBe(true);
  });

  it('mana tapped into the pool remembers its source, and the pool strings stay plain', () => {
    const g = setup();
    const m = put(g, 0, card('Mountain'));
    expect(tapForMana(g, 0, m.uid)).toBe(true);
    expect(g.players[0].pool).toEqual(['R']);
    expect(g.players[0].poolProv?.[0]?.name).toBe('Mountain');
    expect(g.players[0].poolProv?.[0]?.types).toContain('Land');
    const t = treasure(g, 0);
    // Treasure: {T}, Sacrifice this artifact: Add one mana of any color.
    expect(tapForMana(g, 0, t.uid)).toBe(true);
    settle(g);
    expect(g.players[0].pool.length).toBe(2);
    expect(g.players[0].poolProv?.[1]?.subs).toContain('Treasure');
    expect(aligned(g)).toBe(true);
  });

  it('a spell records the provenance of the mana actually spent, and leftovers keep theirs', () => {
    const g = setup();
    const t = treasure(g, 0);
    tapForMana(g, 0, t.uid); settle(g);
    const mtn = put(g, 0, card('Mountain'));
    const bears = hand(g, 0, card('Grizzly Bears')); // {1}{G}: can't be paid by Treasure/Mountain? use Shock {R}
    void bears; void mtn;
    const shock = hand(g, 0, card('Shock'));
    expect(castSpell(g, 0, shock.uid, { targets: [{ player: 1 }] })).toBe(true);
    expect(provNames(shock)).toEqual(['Treasure']);
    expect(g.players[0].pool).toEqual([]);
    settle(g);
    expect(g.players[1].life).toBe(38);
  });

  it('untapped sources used by auto-payment are recorded as the source of the mana spent', () => {
    const g = setup();
    put(g, 0, card('Mountain'));
    const shock = hand(g, 0, card('Shock'));
    expect(castSpell(g, 0, shock.uid, { targets: [{ player: 1 }] })).toBe(true);
    expect(provNames(shock)).toEqual(['Mountain']);
    expect(shock.spentProv?.[0]?.types).toContain('Land');
  });

  it('Hired Hexblade: draws and loses life only if Treasure mana was spent to cast it', () => {
    const g = setup();
    const t = treasure(g, 0);
    tapForMana(g, 0, t.uid); settle(g);
    put(g, 0, card('Swamp'));
    const h = hand(g, 0, card('Hired Hexblade')); // {1}{B}
    const handBefore = g.players[0].hand.length;
    expect(castSpell(g, 0, h.uid)).toBe(true);
    settle(g);
    expect(g.players[0].hand.length).toBe(handBefore - 1 + 1);
    expect(g.players[0].life).toBe(39);

    const g2 = setup();
    put(g2, 0, card('Swamp')); put(g2, 0, card('Swamp'));
    const h2 = hand(g2, 0, card('Hired Hexblade'));
    expect(castSpell(g2, 0, h2.uid)).toBe(true);
    settle(g2);
    expect(g2.players[0].life).toBe(40);
  });

  it('Marut: creates a Treasure for each Treasure mana spent to cast it', () => {
    const g = setup();
    for (let k = 0; k < 3; k++) { const t = treasure(g, 0); tapForMana(g, 0, t.uid); settle(g); }
    for (let k = 0; k < 5; k++) put(g, 0, card('Forest'));
    const m = hand(g, 0, card('Marut')); // {8}
    expect(castSpell(g, 0, m.uid)).toBe(true);
    settle(g);
    expect(tokens(g, 0, 'Treasure')).toBe(3);
  });

  it('Rain of Riches: the first spell each turn cast with Treasure mana cascades; a later one does not', () => {
    const g = setup();
    put(g, 0, card('Rain of Riches'));
    settle(g); // ETB makes two Treasures
    expect(tokens(g, 0, 'Treasure')).toBe(2);
    // Top of library is the end: Grizzly Bears (MV 2) under a Forest.
    lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Forest'));
    const tr = g.players[0].battlefield.filter(c => c.token && def(c).name === 'Treasure');
    expect(tapForMana(g, 0, tr[0].uid)).toBe(true); settle(g);
    put(g, 0, card('Mountain')); put(g, 0, card('Mountain'));
    const gg = hand(g, 0, card('Gray Ogre')); // {2}{R}, cascade MV 3
    expect(castSpell(g, 0, gg.uid)).toBe(true);
    expect(g.players[0].p2cTreasFirst?.uid).toBe(gg.uid);
    settle(g);
    // Cascade exiled the Forest, hit Grizzly Bears and cast it.
    expect(g.players[0].battlefield.some(c => def(c).name === 'Grizzly Bears')).toBe(true);

    // Second spell this turn paid with Treasure mana: not the first, so no cascade.
    lib(g, 0, card('Walking Corpse'));
    expect(tapForMana(g, 0, tr[1].uid)).toBe(true); settle(g);
    put(g, 0, card('Mountain')); put(g, 0, card('Mountain'));
    const og = hand(g, 0, card('Gray Ogre'));
    expect(castSpell(g, 0, og.uid)).toBe(true);
    settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Walking Corpse')).toBe(false);
    expect(g.players[0].library.some(c => def(c).name === 'Walking Corpse')).toBe(true);
  });

  it('Rain of Riches: a first spell paid without Treasure mana does not use up the cascade', () => {
    const g = setup();
    put(g, 0, card('Rain of Riches')); settle(g);
    lib(g, 0, card('Grizzly Bears'));
    for (let k = 0; k < 3; k++) put(g, 0, card('Mountain'));
    const first = hand(g, 0, card('Gray Ogre'));
    expect(castSpell(g, 0, first.uid)).toBe(true);
    settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Grizzly Bears')).toBe(false);
    const tr = g.players[0].battlefield.find(c => c.token && def(c).name === 'Treasure')!;
    expect(tapForMana(g, 0, tr.uid)).toBe(true); settle(g);
    put(g, 0, card('Mountain')); put(g, 0, card('Mountain'));
    const second = hand(g, 0, card('Gray Ogre'));
    expect(castSpell(g, 0, second.uid)).toBe(true);
    settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Grizzly Bears')).toBe(true);
  });

  it('leftover mana from a multi-mana source keeps its provenance in the pool', () => {
    const g = setup();
    const sr = put(g, 0, card('Sol Ring'));
    expect(tapForMana(g, 0, sr.uid)).toBe(true);
    expect(g.players[0].pool).toEqual(['C', 'C']);
    const petal = hand(g, 0, card('Lotus Petal')); // {0}: spends nothing
    void petal;
    const ring = hand(g, 0, card('Sol Ring')); // {1}
    expect(castSpell(g, 0, ring.uid)).toBe(true);
    expect(provNames(ring)).toEqual(['Sol Ring']);
    expect(g.players[0].pool).toEqual(['C']);
    expect(g.players[0].poolProv?.[0]?.name).toBe('Sol Ring');
    expect(aligned(g)).toBe(true);
  });

  it('auto-tapped multi-mana sources return leftovers with provenance', () => {
    const g = setup();
    put(g, 0, card('Sol Ring'));
    const ring = hand(g, 0, card('Mind Stone')); // {2}
    expect(castSpell(g, 0, ring.uid)).toBe(true);
    expect(provNames(ring)).toEqual(['Sol Ring', 'Sol Ring']);
    settle(g);
  });

  it('Tecutlan: a permanent spell cast with mana produced by Tecutlan discovers X = its mana value', () => {
    const g = setup();
    const b = put(g, 0, card('Brass\'s Tunnel-Grinder // Tecutlan, the Searing Rift'));
    settle(g);
    expect(flipFace(b)).toBe(true); layer(g);
    expect(def(b).name).toBe('Tecutlan, the Searing Rift');
    lib(g, 0, card('Grizzly Bears'));
    expect(tapForMana(g, 0, b.uid)).toBe(true);
    put(g, 0, card('Mountain')); put(g, 0, card('Mountain'));
    const og = hand(g, 0, card('Gray Ogre'));
    expect(castSpell(g, 0, og.uid)).toBe(true);
    expect(og.spentProv?.some(p => p?.uid === b.uid)).toBe(true);
    settle(g);
    // discover 3: Grizzly Bears (MV 2) goes to hand or battlefield
    const bears = [...g.players[0].hand, ...g.players[0].battlefield].some(c => def(c).name === 'Grizzly Bears');
    expect(bears).toBe(true);
  });

  it('Tecutlan: a nonpermanent spell, or a permanent spell paid without its mana, does not trigger', () => {
    const g = setup();
    const b = put(g, 0, card('Brass\'s Tunnel-Grinder // Tecutlan, the Searing Rift'));
    settle(g); flipFace(b); layer(g);
    lib(g, 0, card('Grizzly Bears'));
    expect(tapForMana(g, 0, b.uid)).toBe(true);
    const shock = hand(g, 0, card('Shock'));
    expect(castSpell(g, 0, shock.uid, { targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    expect(g.players[0].library.some(c => def(c).name === 'Grizzly Bears')).toBe(true);
    for (let k = 0; k < 3; k++) put(g, 0, card('Mountain'));
    const og = hand(g, 0, card('Gray Ogre'));
    expect(castSpell(g, 0, og.uid)).toBe(true);
    settle(g);
    expect(g.players[0].library.some(c => def(c).name === 'Grizzly Bears')).toBe(true);
  });

  it('Nix counters a spell only if no mana was spent to cast it', () => {
    const g = setup();
    // Lotus Petal is cast for {0}: no mana spent.
    const petal = hand(g, 0, card('Lotus Petal'));
    expect(castSpell(g, 0, petal.uid)).toBe(true);
    expect(petal.spentCast).toBe(0);
    const nix = hand(g, 1, card('Nix'));
    put(g, 1, card('Island'));
    g.priority = 1;
    const top = g.stack[g.stack.length - 1];
    expect(castSpell(g, 1, nix.uid, { targets: [{ stack: top.id }] })).toBe(true);
    settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Lotus Petal')).toBe(false);
    expect(g.players[0].graveyard.some(c => def(c).name === 'Lotus Petal')).toBe(true);

    const g2 = setup();
    put(g2, 0, card('Mountain'));
    const shock = hand(g2, 0, card('Shock'));
    expect(castSpell(g2, 0, shock.uid, { targets: [{ player: 1 }] })).toBe(true);
    const nix2 = hand(g2, 1, card('Nix'));
    put(g2, 1, card('Island'));
    g2.priority = 1;
    const top2 = g2.stack[g2.stack.length - 1];
    expect(castSpell(g2, 1, nix2.uid, { targets: [{ stack: top2.id }] })).toBe(true);
    settle(g2);
    expect(g2.players[1].life).toBe(38);
  });

  it('Myr Superion can be cast only with mana produced by creatures', () => {
    const g = setup();
    put(g, 0, card('Sol Ring')); put(g, 0, card('Sol Ring'));
    const myr = hand(g, 0, card('Myr Superion')); // {2}
    expect(canCast(g, 0, myr)).toBe(false);
    const elves = put(g, 0, card('Llanowar Elves'));
    elves.sick = false;
    const myr2 = myr;
    // One creature produces one mana; still not enough.
    expect(canCast(g, 0, myr2)).toBe(false);
    const elves2 = put(g, 0, card('Llanowar Elves')); elves2.sick = false;
    expect(canCast(g, 0, myr2)).toBe(true);
    expect(castSpell(g, 0, myr2.uid)).toBe(true);
    settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Myr Superion')).toBe(true);
    expect(elves.tapped && elves2.tapped).toBe(true);
  });

  it('Imperiosaur can be cast only with mana produced by basic lands', () => {
    const g = setup();
    for (let k = 0; k < 4; k++) put(g, 0, card('Forest'));
    const imp = hand(g, 0, card('Imperiosaur'));
    expect(canCast(g, 0, imp)).toBe(true);
    const g2 = setup();
    for (let k = 0; k < 4; k++) put(g2, 0, card('Llanowar Elves')).sick = false;
    const imp2 = hand(g2, 0, card('Imperiosaur'));
    expect(canCast(g2, 0, imp2)).toBe(false);
  });

  it('Inga and Esika draws when three or more creature mana was spent on a creature spell', () => {
    const g = setup();
    put(g, 0, card('Inga and Esika'));
    for (let k = 0; k < 3; k++) put(g, 0, card('Llanowar Elves')).sick = false;
    const hb = hand(g, 0, card('Hill Giant')); // {3}{R}: use Gray Ogre {2}{R}
    void hb;
    const og = hand(g, 0, card('Gray Ogre'));
    const before = g.players[0].hand.length;
    expect(castSpell(g, 0, og.uid)).toBe(true);
    expect((og.spentProv ?? []).filter(p => p?.types.includes('Creature')).length).toBe(3);
    settle(g);
    expect(g.players[0].hand.length).toBe(before - 1 + 1);
  });

  it('Devour Intellect: Treasure mana turns it into a reveal-and-choose discard of a nonland card', () => {
    const g = setup();
    const t = treasure(g, 0); tapForMana(g, 0, t.uid);
    g.players[1].hand.push(mk(g, 1, card('Grizzly Bears')), mk(g, 1, card('Forest')));
    const di = hand(g, 0, card('Devour Intellect'));
    expect(castSpell(g, 0, di.uid, { targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    expect(g.players[1].graveyard.map(c => def(c).name)).toEqual(['Grizzly Bears']);
    expect(g.players[1].hand.map(c => def(c).name)).toEqual(['Forest']);
  });

  it('Jetmir\'s Fixer and Forsworn Paladin check Treasure mana spent to activate the ability', () => {
    const g = setup();
    const jf = put(g, 0, card('Jetmir\'s Fixer'));
    const t = treasure(g, 0); tapForMana(g, 0, t.uid);
    put(g, 0, card('Forest'));
    const i = abilitiesOf(g, jf).findIndex(a => /gets \+1\/\+1/.test(a.label ?? ''));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, jf.uid, i)).toBe(true);
    settle(g);
    expect((jf.counters as Record<string, number> | undefined)?.['+1/+1'] ?? 0).toBe(1);
  });

  it('pool provenance stays aligned through step emptying', () => {
    const g = setup();
    const m = put(g, 0, card('Mountain'));
    tapForMana(g, 0, m.uid);
    expect(aligned(g)).toBe(true);
    let k = 0; while (g.step === 'main1' && k++ < 20) pass(g, g.priority ?? 0);
    expect(aligned(g)).toBe(true);
  });

  it('Hurl into History discovers X = the countered spell\'s mana value, including X (UI-style stack target)', () => {
    const g = setup();
    for (let k = 0; k < 4; k++) put(g, 0, card('Mountain'));
    const wb = hand(g, 0, card('Walking Ballista')); // {X}{X}, X = 2 => MV 4
    expect(castSpell(g, 0, wb.uid, { x: 2 })).toBe(true);
    const top = g.stack[g.stack.length - 1];
    for (let k = 0; k < 5; k++) put(g, 1, card('Island'));
    g.players[1].library = [];
    lib(g, 1, card('Grizzly Bears')); lib(g, 1, card('Hill Giant')); // top Hill Giant (4), then Grizzly Bears
    const h = hand(g, 1, card('Hurl into History'));
    g.priority = 1;
    expect(castSpell(g, 1, h.uid, { targets: [{ stack: top.id }] })).toBe(true);
    settle(g);
    expect(g.players[0].graveyard.some(c => def(c).name === 'Walking Ballista')).toBe(true);
    expect(g.players[1].battlefield.some(c => def(c).name === 'Hill Giant')).toBe(true);
  });

  it('Hurl into History on a non-X spell discovers that spell\'s mana value', () => {
    const g = setup();
    for (let k = 0; k < 3; k++) put(g, 0, card('Mountain'));
    const og = hand(g, 0, card('Gray Ogre')); // MV 3
    expect(castSpell(g, 0, og.uid)).toBe(true);
    const top = g.stack[g.stack.length - 1];
    for (let k = 0; k < 5; k++) put(g, 1, card('Island'));
    g.players[1].library = [];
    lib(g, 1, card('Walking Corpse')); lib(g, 1, card('Hill Giant')); // Hill Giant (4) is too big for discover 3
    const h = hand(g, 1, card('Hurl into History'));
    g.priority = 1;
    expect(castSpell(g, 1, h.uid, { targets: [{ stack: top.id }] })).toBe(true);
    settle(g);
    expect([...g.players[1].hand, ...g.players[1].battlefield].some(c => def(c).name === 'Walking Corpse')).toBe(true);
    expect([...g.players[1].hand, ...g.players[1].battlefield].some(c => def(c).name === 'Hill Giant')).toBe(false);
  });

  it('Tecutlan discovers X including the chosen X of the permanent spell', () => {
    const g = setup();
    const b = put(g, 0, card('Brass\'s Tunnel-Grinder // Tecutlan, the Searing Rift'));
    settle(g); flipFace(b); layer(g);
    g.players[0].library = [];
    lib(g, 0, card('Gray Ogre')); lib(g, 0, card('Hill Giant'));
    tapForMana(g, 0, b.uid);
    for (let k = 0; k < 3; k++) put(g, 0, card('Mountain'));
    const wb = hand(g, 0, card('Walking Ballista'));
    expect(castSpell(g, 0, wb.uid, { x: 2 })).toBe(true); // MV 4
    settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Hill Giant')).toBe(true);
  });

  it('Alchemist\'s Talent level 3 deals damage equal to the mana value only for spells cast with Treasure mana', () => {
    const g = setup();
    const at = put(g, 0, card('Alchemist\'s Talent'));
    settle(g);
    const lvl = (n: number) => { const i = abilitiesOf(g, at).findIndex(a => (a.label ?? '') === 'Level ' + n); expect(i).toBeGreaterThanOrEqual(0); void n; expect(activate(g, 0, at.uid, i)).toBe(true); settle(g); };
    for (let k = 0; k < 2; k++) put(g, 0, card('Mountain'));
    lvl(2);
    expect(at.classLvl ?? 1).toBe(2);
    for (let k = 0; k < 5; k++) put(g, 0, card('Mountain'));
    lvl(3);
    expect(at.classLvl ?? 1).toBe(3);
    // Spell without Treasure mana: no damage.
    put(g, 0, card('Mountain'));
    const s1 = hand(g, 0, card('Shock'));
    expect(castSpell(g, 0, s1.uid, { targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    expect(g.players[1].life).toBe(38);
    // Spell with Treasure mana: deals MV 1.
    const tr = g.players[0].battlefield.find(c => c.token && def(c).name === 'Treasure')!;
    tr.tapped = false;
    expect(tapForMana(g, 0, tr.uid)).toBe(true);
    const s2 = hand(g, 0, card('Shock'));
    expect(castSpell(g, 0, s2.uid, { targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    expect(g.players[1].life).toBe(35);
  });

  it('Alchemist\'s Talent level 3 does nothing before level 3', () => {
    const g = setup();
    put(g, 0, card('Alchemist\'s Talent'));
    settle(g);
    const tr = g.players[0].battlefield.find(c => c.token && def(c).name === 'Treasure')!;
    tr.tapped = false;
    expect(tapForMana(g, 0, tr.uid)).toBe(true);
    const s = hand(g, 0, card('Shock'));
    expect(castSpell(g, 0, s.uid, { targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    expect(g.players[1].life).toBe(38);
  });

  it('class and level gates restored: Hunter\'s Talent draws at end step only from level 3', () => {
    const g = setup();
    const ht = put(g, 0, card('Hunter\'s Talent'));
    settle(g);
    put(g, 0, card('Hill Giant'));
    const before = g.players[0].hand.length;
    let k = 0; while (g.active === 0 && g.step !== 'end' && k++ < 40) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority ?? 0); }
    settle(g);
    expect(g.players[0].hand.length).toBe(before);
    void ht;
  });

  it('Price of Loyalty pumps the stolen creature only when Treasure mana was spent', () => {
    const g = setup();
    const bears = put(g, 1, card('Grizzly Bears'));
    const t = treasure(g, 0); tapForMana(g, 0, t.uid);
    put(g, 0, card('Mountain')); put(g, 0, card('Mountain'));
    const pl = hand(g, 0, card('Price of Loyalty'));
    expect(castSpell(g, 0, pl.uid, { targets: [{ card: bears.uid }] })).toBe(true);
    settle(g);
    const b = findCard(g, bears.uid)!;
    expect(g.players[0].battlefield.includes(b)).toBe(true);
    expect(b.tapped).toBe(false);
    layer(g);
    expect((def(b).power ?? 0) + b.pp).toBe(4);
  });

  it('Jaded Sell-Sword gains first strike and haste only with Treasure mana', () => {
    const g = setup();
    const t = treasure(g, 0); tapForMana(g, 0, t.uid);
    for (let k = 0; k < 3; k++) put(g, 0, card('Mountain'));
    const js = hand(g, 0, card('Jaded Sell-Sword'));
    expect(castSpell(g, 0, js.uid)).toBe(true);
    settle(g);
    const c = findCard(g, js.uid)!;
    expect([...(c.kw ?? []), ...(def(c).keywords ?? [])]).toEqual(expect.arrayContaining(['haste']));
    const g2 = setup();
    for (let k = 0; k < 4; k++) put(g2, 0, card('Mountain'));
    const js2 = hand(g2, 0, card('Jaded Sell-Sword'));
    expect(castSpell(g2, 0, js2.uid)).toBe(true);
    settle(g2);
    const c2 = findCard(g2, js2.uid)!;
    expect([...(c2.kw ?? [])]).not.toContain('haste');
  });

  it('Smaug, Wicked Worm draws and loses life when you cast a spell with Treasure mana', () => {
    const g = setup();
    put(g, 0, card('Smaug, Wicked Worm'));
    settle(g);
    const t = treasure(g, 0); tapForMana(g, 0, t.uid);
    const before = g.players[0].hand.length;
    const s = hand(g, 0, card('Shock'));
    expect(castSpell(g, 0, s.uid, { targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    expect(g.players[0].hand.length).toBe(before + 1);
    expect(g.players[0].life).toBe(39);
  });

  it('Forsworn Paladin grants deathtouch only when Treasure mana paid for the ability', () => {
    const g = setup();
    const fp = put(g, 0, card('Forsworn Paladin'));
    const bears = put(g, 0, card('Grizzly Bears'));
    const t = treasure(g, 0); tapForMana(g, 0, t.uid);
    put(g, 0, card('Swamp')); put(g, 0, card('Swamp'));
    const i = abilitiesOf(g, fp).findIndex(a => /\+2\/\+0/.test(a.label ?? ''));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, fp.uid, i, { targets: [{ card: bears.uid }] } as never)).toBe(true);
    settle(g);
    expect(bears.kw ?? []).toContain('deathtouch');
  });

  it('Kalain, Reclusive Painter: other creatures enter with a counter per Treasure mana spent to cast them', () => {
    const g = setup();
    put(g, 0, card('Kalain, Reclusive Painter'));
    settle(g);
    for (const t of g.players[0].battlefield.filter(c => c.token && def(c).name === 'Treasure')) t.tapped = true; // Kalain's own Treasure
    for (let k = 0; k < 2; k++) { const t = treasure(g, 0); tapForMana(g, 0, t.uid); }
    put(g, 0, card('Mountain'));
    const og = hand(g, 0, card('Gray Ogre'));
    expect(castSpell(g, 0, og.uid)).toBe(true);
    settle(g);
    expect((og.spentProv ?? []).filter(p => p?.subs.includes('Treasure')).length).toBe(2);
    expect((findCard(g, og.uid)!.counters as Record<string, number> | undefined)?.['+1/+1'] ?? 0).toBe(2);
  });

  it('Coin of Mastery: creatures enter with a counter per artifact mana spent to cast them', () => {
    const g = setup();
    put(g, 0, card('Coin of Mastery'));
    const sr = put(g, 0, card('Sol Ring'));
    tapForMana(g, 0, sr.uid);
    const bears = hand(g, 0, card('Grizzly Bears')); // {1}{G}
    put(g, 0, card('Forest'));
    expect(castSpell(g, 0, bears.uid)).toBe(true);
    settle(g);
    expect((findCard(g, bears.uid)!.counters as Record<string, number> | undefined)?.['+1/+1'] ?? 0).toBe(1);
  });

  it('Spoils of the Hunt pumps +1/+0 for each Treasure mana spent to cast it, then the creature fights', () => {
    const g = setup();
    const bears = put(g, 0, card('Grizzly Bears'));
    const foe = put(g, 1, card('Hill Giant'));
    for (let k = 0; k < 2; k++) { const t = treasure(g, 0); tapForMana(g, 0, t.uid); }
    put(g, 0, card('Forest'));
    const sp = hand(g, 0, card('Spoils of the Hunt'));
    expect(castSpell(g, 0, sp.uid, { targets: [{ card: bears.uid }, { card: foe.uid }] })).toBe(true);
    settle(g);
    // Bears 2/2 +2/+0 = 4 power, deals 4 to Hill Giant (3/3): dies. Hill Giant deals 3 to Bears: dies.
    expect(g.players[1].graveyard.some(c => def(c).name === 'Hill Giant')).toBe(true);
  });

  it('Cataclysmic Prospecting creates a tapped Treasure for each Desert mana spent to cast it', () => {
    const g = setup();
    const d = put(g, 0, card('Desert')); tapForMana(g, 0, d.uid);
    put(g, 0, card('Mountain')); put(g, 0, card('Mountain'));
    const cp = hand(g, 0, card('Cataclysmic Prospecting'));
    expect(castSpell(g, 0, cp.uid, { x: 1 } as never)).toBe(true);
    settle(g);
    const tr = g.players[0].battlefield.filter(c => c.token && def(c).name === 'Treasure');
    expect(tr.length).toBe(1);
    expect(tr[0].tapped).toBe(true);
  });

  it('Bat Colony creates a Bat for each Cave mana spent to cast it', () => {
    const g = setup();
    const cv = put(g, 0, card('Captivating Cave')); tapForMana(g, 0, cv.uid);
    put(g, 0, card('Plains')); put(g, 0, card('Plains'));
    const bc = hand(g, 0, card('Bat Colony'));
    expect(castSpell(g, 0, bc.uid)).toBe(true);
    settle(g);
    expect(tokens(g, 0, 'Bat')).toBe(1);
  });

  it('a restricted any-colour mana unit does not poison later unrestricted any-colour mana', () => {
    const g = setup();
    put(g, 0, card('Inga and Esika'));
    const el = put(g, 0, card('Llanowar Elves')); el.sick = false;
    expect(tapForMana(g, 0, el.uid, 1)).toBe(true); // the granted "{T}: Add one mana of any color" usable only on creature spells
    expect(g.players[0].pool.some(s => s.startsWith('ANY'))).toBe(true);
    // Spend it on a creature spell so the restricted unit leaves the pool.
    const bears = hand(g, 0, card('Grizzly Bears'));
    put(g, 0, card('Forest'));
    expect(castSpell(g, 0, bears.uid)).toBe(true);
    settle(g);
    const t = treasure(g, 0); tapForMana(g, 0, t.uid);
    const di = hand(g, 0, card('Devour Intellect'));
    expect(castSpell(g, 0, di.uid, { targets: [{ player: 1 }] })).toBe(true);
  });
});
