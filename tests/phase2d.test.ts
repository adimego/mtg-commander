import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase2d.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  layer, newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, checkState, power, toughness, hasKw, chooseTriggerTargets,
  declareAttackers, declareBlockers, defenders, emit, p2dAvailModes, destroy,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import { enter, moveCard } from '../src/engine/rules/zones';
import { layerEffects, CR_LAYER_ORDER } from '../src/engine/rules/layer-registry';
import '../src/engine/ai';

const ALL = fixture as unknown as Record<string, ScryCard>;
let n = 0;
const official = (name: string): ScryCard => { const c = ALL[name]; if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p2d-${++n}-${cl.def.id}` };
  registerCards([d]);
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);

function setup(humans: number[] = []): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; p.exile = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
const tokens = (g: Game, pid: number, name: string) => g.players[pid].battlefield.filter(c => c.token && def(c).name === name).length;

type Opt = { auto?: boolean; may?: boolean; modes?: number[]; tgt?: (g: Game) => unknown[]; pick?: (u: number[]) => number[] };
/** Drive the game: answer decisions, choose trigger modes/targets, pass priority. Stops at combat declarations. */
const run = (g: Game, o: Opt = {}, max = 400) => {
  let i = 0;
  while (i++ < max) {
    flushTriggers(g); checkState(g);
    if (g.choice && !o.auto) break;
    if (g.choice) {
      const ch = g.choice as { needModes?: boolean; trig: { modes?: { list: unknown[] } } };
      if (ch.needModes) { const modes = o.modes ?? [0]; const ts = (o.tgt ? o.tgt(g) : []) as never[]; expect(chooseTriggerTargets(g, ts, modes)).toBe(true); }
      else { const ts = (o.tgt ? o.tgt(g) : []) as never[]; expect(chooseTriggerTargets(g, ts)).toBe(true); }
      continue;
    }
    if (g.decision) {
      const d = g.decision as { kind: string; pid: number; cards?: Card[] };
      if (d.kind === 'may') answerDecision(g, (o.may ?? true) as never);
      else if (d.kind === 'pick') { const ids = (d.cards ?? []).map(c => c.uid); answerDecision(g, (o.pick ? o.pick(ids) : ids.slice(0, 1)) as never); }
      else if (g.players[d.pid].human && d.kind === 'pick') break;
      else if (d.kind === 'order') answerDecision(g, ((d as unknown as { items?: unknown[] }).items ?? []).map((_, i) => i) as never);
      continue;
    }
    if (g.awaiting === 'attack' || g.awaiting === 'block') break;
    if (!g.stack.length && !g.pending.length) break;
    if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
  }
};

const GAINS = ['Labyrinth Adversary', 'Skyrider Patrol', 'Cyclops Superconductor', 'Ancestral Katana', 'Breeches, Eager Pillager', 'Sparktongue Dragon', 'Go-Shintai of Boundless Vigor', 'Demonic Pact', 'Kobayashi Maru Scenario', 'Spined Tyrranax', 'The Vision', 'Ty Lee, Artful Acrobat', 'Silent Hallcreeper', 'Tolarian Kraken', 'Slinza, the Spiked Stampede', 'Shameless Charlatan', 'Snaremaster Sprite', 'Thousand Moons Crackshot', 'Riddle Gate Gargoyle', 'Go-Shintai of Ancient Wars', 'Gandalf the Grey', 'Anointer of Valor', 'Passenger Ferry', 'Halana, Kessig Ranger', 'Go-Shintai of Lost Wisdom', 'Itzquinth, Firstborn of Gishath', 'Galadriel, Light of Valinor', 'Rodolf Duskbringer'];

describe('phase 2d coverage', () => {
  it('every newly unlocked card classifies as fully supported', () => {
    for (const nm of GAINS) expect(supported(nm), nm).toBe(true);
  });
  it('Electro, Assaulting Battery keeps its script (X payment is a choice)', () => {
    expect(JSON.stringify(classify(official('Electro, Assaulting Battery')).def)).not.toContain('"reflex"');
  });
});

describe('phase 2d continuous-effect layer registry', () => {
  it('registers the moved layer patches with their CR layers', () => {
    const names = layerEffects().map(e => e.name);
    for (const nm of ['Wonder (graveyard)', 'Coat of Arms', 'Mirror Box', 'Frostcliff Siege (Temur)', 'Moraug / Gavel of the Righteous / Multani', 'Duplicant', 'Batch 4g layer hook']) expect(names).toContain(nm);
    for (const e of layerEffects()) expect(CR_LAYER_ORDER).toContain(e.layer);
  });
  it('Wonder: creatures you control have flying while Wonder is in your graveyard and you control an Island', () => {
    const g = setup(); const b = put(g, 0, card('Grizzly Bears')); const w = gy(g, 0, card('Wonder'));
    layer(g); expect(hasKw(b, 'flying')).toBe(false);
    put(g, 0, card('Island')); layer(g); expect(hasKw(b, 'flying')).toBe(true);
    moveCard(g, w, 'exile'); layer(g); expect(hasKw(b, 'flying')).toBe(false);
  });
  it('Coat of Arms: +1/+1 for each other creature sharing a creature type', () => {
    const g = setup(); const a = put(g, 0, card('Grizzly Bears')); put(g, 1, card('Runeclaw Bear')); put(g, 0, card('Hill Giant'));
    layer(g); expect(power(g, a)).toBe(2);
    put(g, 0, card('Coat of Arms')); layer(g); expect([power(g, a), toughness(g, a)]).toEqual([3, 3]);
  });
  it('Mirror Box: +1/+1 for each other creature you control with the same name', () => {
    const g = setup(); const a = put(g, 0, card('Grizzly Bears')); put(g, 0, card('Grizzly Bears')); put(g, 1, card('Grizzly Bears'));
    put(g, 0, card('Mirror Box')); layer(g); expect(power(g, a)).toBe(3);
  });
  it('Frostcliff Siege (Temur): creatures you control get +1/+0 and have trample and haste', () => {
    const g = setup(); const a = put(g, 0, card('Grizzly Bears')); const o = put(g, 1, card('Grizzly Bears'));
    const f = put(g, 0, card('Frostcliff Siege')); f.siegeMode = 'temur'; layer(g);
    expect(power(g, a)).toBe(3); expect(hasKw(a, 'trample')).toBe(true); expect(hasKw(a, 'haste')).toBe(true); expect(power(g, o)).toBe(2);
  });
  it('Moraug: +1/+0 for each time a creature attacked this turn', () => {
    const g = setup(); const a = put(g, 0, card('Grizzly Bears')); put(g, 0, card('Moraug, Fury of Akoum'));
    a.atkTimes = 2; layer(g); expect([power(g, a), toughness(g, a)]).toEqual([4, 2]);
  });
  it('Gavel of the Righteous: equipped creature gets +1/+1 per counter, double strike at four', () => {
    const g = setup(); const a = put(g, 0, card('Grizzly Bears')); const gv = put(g, 0, card('Gavel of the Righteous'));
    gv.attachedTo = a.uid; gv.counters = { charge: 4 }; layer(g);
    expect([power(g, a), toughness(g, a)]).toEqual([6, 6]); expect(hasKw(a, 'double strike')).toBe(true);
  });
  it("Multani: +1/+1 for each land you control and each land card in your graveyard", () => {
    const g = setup(); const m = put(g, 0, card("Multani, Yavimaya's Avatar")); put(g, 0, card('Forest')); gy(g, 0, card('Forest'));
    layer(g); expect([power(g, m), toughness(g, m)]).toEqual([2, 2]);
  });
  it('Duplicant: takes the power, toughness and creature types of the imprinted creature', () => {
    const g = setup(); const d = put(g, 0, card('Duplicant')); const h = gy(g, 0, card('Hill Giant'));
    moveCard(g, h, 'exile'); h.exBy = d.uid; layer(g);
    expect([power(g, d), toughness(g, d)]).toEqual([3, 3]); expect(d.addSub).toContain('Giant');
  });
});

describe('phase 2d stack-time "choose one that hasn\'t been chosen"', () => {
  it('Silent Hallcreeper: mode (and its target) chosen as the trigger goes on the stack; no mode repeats', () => {
    const g = setup([0]);
    const s = put(g, 0, card('Silent Hallcreeper')); const bear = put(g, 0, card('Grizzly Bears'));
    for (const p of g.players) p.human = p.id === 0;
    emit(g, 'combatDamagePlayer', { player: 0 }, s); flushTriggers(g);
    expect(g.choice?.needModes).toBe(true);
    expect(p2dAvailModes(g, g.choice!)).toEqual([true, true, true]);
    expect(g.stack.length).toBe(0);
    // counters mode first (the copy mode is chosen last below, since a copy loses this ability)
    expect(chooseTriggerTargets(g, [], [0])).toBe(true);
    expect(g.stack.length).toBe(1);
    run(g); layer(g); expect(s.counters?.['+1/+1']).toBe(2);
    emit(g, 'combatDamagePlayer', { player: 0 }, s); flushTriggers(g);
    expect(chooseTriggerTargets(g, [], [0])).toBe(false); // already chosen
    const h0 = g.players[0].hand.length;
    expect(chooseTriggerTargets(g, [], [1])).toBe(true); run(g);
    expect(g.players[0].hand.length).toBe(h0 + 1);
    emit(g, 'combatDamagePlayer', { player: 0 }, s); flushTriggers(g);
    expect(p2dAvailModes(g, g.choice!)).toEqual([false, false, true]);
    // copy mode: its target is chosen now, as the trigger is put on the stack
    expect(chooseTriggerTargets(g, [{ card: s.uid }] as never, [2])).toBe(false); // "another" creature
    expect(chooseTriggerTargets(g, [{ card: bear.uid }] as never, [2])).toBe(true);
    run(g); layer(g); expect(def(findCard(g, s.uid)!).name).toBe('Grizzly Bears');
  });
  it('Silent Hallcreeper copy mode copies the targeted creature', () => {
    const g = setup([0]);
    const s = put(g, 0, card('Silent Hallcreeper')); const giant = put(g, 0, card('Hill Giant'));
    emit(g, 'combatDamagePlayer', { player: 0 }, s); flushTriggers(g);
    expect(chooseTriggerTargets(g, [{ card: giant.uid }] as never, [2])).toBe(true); run(g);
    layer(g); const s2 = findCard(g, s.uid)!; expect([power(g, s2), toughness(g, s2)]).toEqual([3, 3]);
  });
  it('leaving the battlefield resets the chosen modes', () => {
    const g = setup([0]);
    const s = put(g, 0, card('Silent Hallcreeper'));
    emit(g, 'combatDamagePlayer', { player: 0 }, s); flushTriggers(g);
    expect(chooseTriggerTargets(g, [], [0])).toBe(true); run(g);
    expect(s.p2dModes).toEqual([0]);
    moveCard(g, s, 'hand'); expect(s.p2dModes).toBeUndefined();
  });
  it('"this turn" modes reset on a later turn (Gala Greeters)', () => {
    const g = setup([0]);
    const gg = put(g, 0, card('Gala Greeters'));
    const b1 = put(g, 0, card('Grizzly Bears'));
    flushTriggers(g); expect(g.choice?.needModes).toBe(true);
    expect(chooseTriggerTargets(g, [], [2])).toBe(true); run(g);
    put(g, 0, card('Runeclaw Bear')); flushTriggers(g);
    expect(p2dAvailModes(g, g.choice!)).toEqual([true, true, false]);
    expect(chooseTriggerTargets(g, [], [2])).toBe(false);
    chooseTriggerTargets(g, [], [0]); run(g);
    g.turn += 1;
    put(g, 0, card('Hill Giant')); flushTriggers(g);
    expect(p2dAvailModes(g, g.choice!)).toEqual([true, true, true]);
    void b1; void gg;
  });
});

describe('phase 2d reflexive "you may pay … When you do"', () => {
  it('paying creates a reflexive trigger whose target is chosen as it goes on the stack', () => {
    const g = setup([0]);
    const sp = put(g, 0, card('Sparktongue Dragon')); const foe = put(g, 1, card('Hill Giant'));
    g.players[0].pool.push('R', 'C', 'C');
    emit(g, 'etb', { player: 0 }, sp); flushTriggers(g); run(g, { may: true });
    // reflexive trigger waits for its target
    expect(g.choice).toBeTruthy(); expect(g.choice?.needModes).toBeFalsy();
    expect(g.players[0].pool.length).toBe(0);
    expect(chooseTriggerTargets(g, [{ card: foe.uid }] as never)).toBe(true);
    run(g);
    expect(findCard(g, foe.uid)).toBeFalsy();
  });
  it('declining the payment creates no reflexive trigger', () => {
    const g = setup([0]);
    const sp = put(g, 0, card('Sparktongue Dragon')); const foe = put(g, 1, card('Hill Giant'));
    g.players[0].pool.push('R', 'C', 'C');
    emit(g, 'etb', { player: 0 }, sp); flushTriggers(g); run(g, { may: false });
    expect(g.choice).toBeFalsy(); expect(g.players[0].pool.length).toBe(3); expect(findCard(g, foe.uid)).toBeTruthy();
  });
  it('being unable to pay creates no reflexive trigger', () => {
    const g = setup([0]);
    const sp = put(g, 0, card('Sparktongue Dragon'));
    emit(g, 'etb', { player: 0 }, sp); flushTriggers(g); run(g, { may: true });
    expect(g.choice).toBeFalsy(); expect(g.stack.length).toBe(0);
  });
  it('Anointer of Valor: "that creature" is the creature that attacked', () => {
    const g = setup([0]);
    put(g, 0, card('Anointer of Valor')); const atk = put(g, 1, card('Grizzly Bears')); const other = put(g, 1, card('Hill Giant'));
    g.players[0].pool.push('C', 'C', 'C');
    emit(g, 'attacks', { player: 1 }, atk); flushTriggers(g); run(g, { may: true });
    expect((atk.counters?.['+1/+1'] ?? 0)).toBe(1); expect(other.counters?.['+1/+1'] ?? 0).toBe(0);
  });
  it('Rodolf Duskbringer: mana value X or less uses life gained this turn', () => {
    const g = setup([0]);
    put(g, 0, card('Rodolf Duskbringer'));
    const small = gy(g, 0, card('Grizzly Bears')); const big = gy(g, 0, card('Colossal Dreadmaw'));
    g.players[0].pool.push('W', 'C'); g.players[0].gained = 2;
    emit(g, 'endStep', { player: 0 }); flushTriggers(g); run(g, { may: true });
    expect(g.choice).toBeTruthy();
    expect(chooseTriggerTargets(g, [{ card: big.uid }] as never)).toBe(false); // mana value 6 > 2
    expect(chooseTriggerTargets(g, [{ card: small.uid }] as never)).toBe(true); run(g);
    expect(findCard(g, small.uid)).toBeTruthy(); expect(g.players[0].graveyard.includes(small)).toBe(false);
  });
  it('Terra, Herald of Hope: pays first, then the reflexive trigger targets', () => {
    const g = setup([0]);
    const t = put(g, 0, card('Terra, Herald of Hope')); const bear = gy(g, 0, card('Grizzly Bears'));
    g.players[0].pool.push('C', 'C');
    emit(g, 'combatDamagePlayer', { player: 0 }, t); flushTriggers(g); run(g, { may: true });
    expect(g.players[0].pool.length).toBe(0);
    expect(g.choice).toBeTruthy();
    expect(chooseTriggerTargets(g, [{ card: bear.uid }] as never)).toBe(true); run(g);
    const b = findCard(g, bear.uid)!; expect(g.players[0].battlefield.includes(b)).toBe(true); expect(b.tapped).toBe(true);
  });

  it('Cyclops Superconductor: dies, pays {E}{E}{E}, deals damage equal to its last known power', () => {
    const g = setup([0]);
    const cy = put(g, 0, card('Cyclops Superconductor')); const foe = put(g, 1, card('Hill Giant'));
    run(g); expect(g.players[0].energy).toBe(3); // enters with three energy
    destroy(g, cy, 'dies'); flushTriggers(g); run(g, { may: true });
    expect(g.players[0].energy).toBe(0);
    expect(g.choice).toBeTruthy();
    expect(chooseTriggerTargets(g, [{ card: foe.uid }] as never)).toBe(true); run(g);
    // Cyclops Superconductor is 2/2: its last known power is 2, so the Hill Giant takes 2.
    expect(findCard(g, foe.uid)?.damage).toBe(2);
  });
  it('Celestine and Moseo use life gained this turn as X', () => {
    for (const nm of ['Celestine, the Living Saint', "Moseo, Vein's New Dean"]) {
      const d = classify(official(nm)).def;
      expect(JSON.stringify(d), nm).toContain('"p2dLifeGained":true');
    }
  });
});
