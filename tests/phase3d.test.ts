import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase3d.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  power, toughness, isType, moveCard, canCast, canActivate, abilitiesOf,
  newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, checkState, declareAttackers, declareBlockers, defenders, activate, dealDamage, playLand,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import { enter } from '../src/engine/rules/zones';
import { subtypes } from '../src/engine/engine';
import { chooseTriggerTargets } from '../src/engine/engine';
import '../src/engine/ai';

const ALL = fixture as unknown as Record<string, ScryCard>;
let n = 0;
const official = (name: string): ScryCard => { const c = ALL[name]; if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p3d-${++n}-${cl.def.id}` };
  registerCards([d]);
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);
const nm = (c: Card) => def(c).name;

function setup(humans: number[] = [0]): Game {
  const g = newGame({ seed: 7, humans: [...new Set([0, ...humans])], skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; p.exile = []; for (let k = 0; k < 30; k++) p.library.push(mk(g, p.id, card('Forest'))); }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
const clearLib = (g: Game) => { for (const p of g.players) p.library = []; };
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const lib = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].library.push(c); return c; };
const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
const pool = (g: Game, pid: number, s: string) => { for (const ch of s) g.players[pid].pool.push(ch as never); };
type Dec = { kind: string; pid: number; key: string; text: string; cards?: Card[]; options?: string[]; zone?: string };
type Answer = (d: Dec) => unknown;
const seen: Dec[] = [];
/** Run until the stack and pending triggers are empty, answering human decisions with `ans`. */
const run = (g: Game, ans: Answer = () => false, max = 400) => {
  let i = 0;
  while (i++ < max) {
    flushTriggers(g); checkState(g);
    if (g.choice) { chooseTriggerTargets(g, [{ player: 1 }]); continue; }
    if (g.decision) { const d = g.decision as unknown as Dec; seen.push({ ...d }); answerDecision(g, ans(d) as never); continue; }
    if (g.awaiting === 'attack' || g.awaiting === 'block') break;
    if (!g.stack.length && !g.pending.length) break;
    if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
  }
};
const toStep = (g: Game, step: string, max = 600) => {
  let i = 0;
  while (g.step !== step && i++ < max) {
    if (g.decision) { const d = g.decision as { kind: string }; answerDecision(g, (d.kind === 'order' ? [] : false) as never); }
    else if (g.awaiting === 'attack') declareAttackers(g, g.active, []);
    else if (g.awaiting === 'block') { const left = defenders(g).filter(d => !g.blockersDone.includes(d)); if (left.length) declareBlockers(g, left[0], []); else if (g.priority != null) pass(g, g.priority); }
    else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
  }
};
const byName = (cs: Card[], ...names: string[]) => names.map(x => cs.find(c => nm(c) === x)!.uid);
const inZone = (g: Game, pid: number, z: 'hand' | 'graveyard' | 'battlefield' | 'library' | 'exile') => g.players[pid][z].map(nm).sort();

const until = (g: Game, cond: () => boolean, ans: Answer = () => false, max = 600) => {
  let i = 0;
  while (!cond() && i++ < max) {
    flushTriggers(g); checkState(g);
    if (cond()) break;
    if (g.choice) { chooseTriggerTargets(g, [{ player: 1 }]); continue; }
    if (g.decision) { const d = g.decision as unknown as Dec; seen.push({ ...d }); answerDecision(g, ans(d) as never); continue; }
    if (g.awaiting === 'attack') { declareAttackers(g, g.active, []); continue; }
    if (g.awaiting === 'block') { const left = defenders(g).filter(d => !g.blockersDone.includes(d)); if (left.length) declareBlockers(g, left[0], []); else if (g.priority != null) pass(g, g.priority); continue; }
    if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
  }
};
const GAINS = ['Curse of Opulence', 'Curse of Disturbance', 'Curse of Vitality', 'Curse of Verbosity', 'Curse of Bounty', "Trespasser's Curse", 'Curse of the Bloody Tome', 'Curse of Predation', 'Curse of Stalked Prey', 'Curse of the Forsaken', 'Curse of the Restless Dead', "Curse of Death's Hold", 'Curse of the Nightly Hunt', 'Varragoth, Bloodsky Sire', 'Broadside Bombardiers', 'Birgi, God of Storytelling // Harnfel, Horn of Bounty', 'Springheart Nantuko', 'Necromancy', 'Ardenn, Intrepid Archaeologist', 'Timely Ward', 'Rout', 'Ghitu Fire', 'Flash Photography', 'Mystical Tether', 'Harbinger of the Tides'];

describe('phase 3d coverage', () => {
  it('small-mechanics cards classify as fully supported', () => {
    for (const x of GAINS) expect(supported(x), x).toBe(true);
  });
});

describe('Curses (enchant player)', () => {
  it('Curse of Opulence attaches to the chosen player and makes Gold when that player is attacked', () => {
    const g = setup();
    const curse = hand(g, 0, card('Curse of Opulence'));
    pool(g, 0, 'RR');
    expect(castSpell(g, 0, curse.uid, { targets: [{ player: 1 }] })).toBe(true);
    run(g);
    const c = g.players[0].battlefield.find(x => x.uid === curse.uid)!;
    expect(c).toBeTruthy();
    expect(c.encP).toBe(1);
    const bears = put(g, 0, card('Grizzly Bears')); bears.sick = false;
    until(g, () => g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: bears.uid, defender: 1 } as never]);
    run(g);
    expect(g.players[0].battlefield.filter(x => nm(x) === 'Gold').length).toBe(1);
  });

  it("Curse of Death's Hold gives -1/-1 only to creatures the enchanted player controls", () => {
    const g = setup();
    const curse = put(g, 0, card("Curse of Death's Hold")); curse.encP = 1;
    const mine = put(g, 0, card('Grizzly Bears'));
    const theirs = put(g, 1, card('Grizzly Bears'));
    const other = put(g, 2, card('Grizzly Bears'));
    checkState(g);
    expect(power(g, theirs)).toBe(1); expect(toughness(g, theirs)).toBe(1);
    expect(power(g, mine)).toBe(2); expect(power(g, other)).toBe(2);
  });

  it("Trespasser's Curse drains the enchanted player when their creature enters", () => {
    const g = setup();
    const curse = put(g, 0, card("Trespasser's Curse")); curse.encP = 1;
    const l1 = g.players[1].life, l0 = g.players[0].life;
    put(g, 1, card('Grizzly Bears'));
    run(g);
    expect(g.players[1].life).toBe(l1 - 1); expect(g.players[0].life).toBe(l0 + 1);
    put(g, 2, card('Grizzly Bears'));
    run(g);
    expect(g.players[1].life).toBe(l1 - 1);
  });

  it('a Curse goes to the graveyard when the enchanted player loses', () => {
    const g = setup();
    const curse = put(g, 0, card('Curse of Opulence')); curse.encP = 1;
    checkState(g);
    expect(g.players[0].battlefield.some(x => x.uid === curse.uid)).toBe(true);
    g.players[1].lost = true; checkState(g);
    expect(g.players[0].battlefield.some(x => x.uid === curse.uid)).toBe(false);
  });
});

describe('Boast', () => {
  const boastIdx = (g: Game, c: Card) => abilitiesOf(g, findCard(g, c.uid)!).findIndex(a => a.p3dBoast);
  it('Varragoth can boast only after attacking, and only once each turn', () => {
    const g = setup();
    const v = put(g, 0, card('Varragoth, Bloodsky Sire')); v.sick = false;
    const idx = boastIdx(g, v);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(canActivate(g, 0, v, idx)).toBe(false);
    until(g, () => g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: v.uid, defender: 1 }]);
    run(g);
    g.priority = 0; pool(g, 0, 'BBBB');
    expect(canActivate(g, 0, v, idx)).toBe(true);
    expect(activate(g, 0, v.uid, idx, { targets: [{ player: 0 }] })).toBe(true);
    run(g, d => (d.cards?.length ? [d.cards[0].uid] : false));
    pool(g, 0, 'BB');
    expect(canActivate(g, 0, v, idx)).toBe(false);
  });

  it('Birgi lets a creature boast twice during your turn', () => {
    const g = setup();
    put(g, 0, card('Birgi, God of Storytelling // Harnfel, Horn of Bounty'));
    const v = put(g, 0, card('Varragoth, Bloodsky Sire')); v.sick = false;
    const idx = boastIdx(g, v);
    until(g, () => g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: v.uid, defender: 1 }]);
    run(g);
    g.priority = 0; pool(g, 0, 'BBBB');
    expect(activate(g, 0, v.uid, idx, { targets: [{ player: 0 }] })).toBe(true);
    run(g, d => (d.cards?.length ? [d.cards[0].uid] : false));
    g.priority = 0;
    expect(canActivate(g, 0, v, idx)).toBe(true);
    expect(activate(g, 0, v.uid, idx, { targets: [{ player: 0 }] })).toBe(true);
    run(g, d => (d.cards?.length ? [d.cards[0].uid] : false));
    g.priority = 0;
    expect(canActivate(g, 0, v, idx)).toBe(false);
  });
});

describe('Bestow', () => {
  it('Springheart Nantuko bestowed enters as an Aura attached to a creature, and becomes a creature again if that creature leaves', () => {
    const g = setup();
    const bears = put(g, 0, card('Grizzly Bears'));
    const sp = hand(g, 0, card('Springheart Nantuko'));
    pool(g, 0, 'GG');
    expect(canCast(g, 0, sp, { bestow: true })).toBe(true);
    expect(castSpell(g, 0, sp.uid, { bestow: true, targets: [{ card: bears.uid }] })).toBe(true);
    run(g);
    const s = g.players[0].battlefield.find(x => x.uid === sp.uid)!;
    expect(s.attachedTo).toBe(bears.uid);
    expect(s.p3dBestowed).toBe(true);
    expect(isType(s, 'Creature')).toBe(false);
    expect(power(g, bears)).toBe(3);
    moveCard(g, bears, 'graveyard', {});
    checkState(g);
    const s2 = g.players[0].battlefield.find(x => x.uid === sp.uid);
    expect(s2).toBeTruthy();
    expect(s2!.p3dBestowed).toBeFalsy();
    expect(isType(s2!, 'Creature')).toBe(true);
  });

  it('Springheart Nantuko cast normally is a creature', () => {
    const g = setup();
    const sp = hand(g, 0, card('Springheart Nantuko'));
    pool(g, 0, 'GG');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    run(g);
    const s = g.players[0].battlefield.find(x => x.uid === sp.uid)!;
    expect(isType(s, 'Creature')).toBe(true);
    expect(s.attachedTo).toBeUndefined();
  });

  it('a bestowed spell whose target is illegal resolves as a creature spell (CR 702.103e)', () => {
    const g = setup();
    const bears = put(g, 1, card('Grizzly Bears'));
    const sp = hand(g, 0, card('Springheart Nantuko'));
    pool(g, 0, 'GG');
    expect(castSpell(g, 0, sp.uid, { bestow: true, targets: [{ card: bears.uid }] })).toBe(true);
    moveCard(g, bears, 'graveyard', {});
    run(g);
    const s = g.players[0].battlefield.find(x => x.uid === sp.uid);
    expect(s).toBeTruthy();
    expect(isType(s!, 'Creature')).toBe(true);
  });
});

describe('Conditional flash', () => {
  const oppTurn = (g: Game) => until(g, () => g.active === 1 && g.step === 'main1');
  it('Rout can be cast at instant speed only by paying {2} more', () => {
    const g = setup();
    const rout = hand(g, 0, card('Rout'));
    oppTurn(g); g.priority = 0;
    pool(g, 0, 'WWWWWWW');
    expect(canCast(g, 0, rout, {})).toBe(false);
    expect(canCast(g, 0, rout, { p3dFlashPay: true })).toBe(true);
    expect(castSpell(g, 0, rout.uid, { p3dFlashPay: true })).toBe(true);
    expect(g.players[0].pool.length).toBe(0);
  });

  it('Rout cast at sorcery speed does not pay the extra {2}', () => {
    const g = setup();
    const rout = hand(g, 0, card('Rout'));
    pool(g, 0, 'WWWWW');
    expect(canCast(g, 0, rout, {})).toBe(true);
    expect(castSpell(g, 0, rout.uid, {})).toBe(true);
    expect(g.players[0].pool.length).toBe(0);
  });

  it('Timely Ward has flash only if it targets a commander', () => {
    const g = setup();
    const bears = put(g, 0, card('Grizzly Bears'));
    const tw = hand(g, 0, card('Timely Ward'));
    oppTurn(g); g.priority = 0;
    pool(g, 0, 'WWW');
    expect(castSpell(g, 0, tw.uid, { targets: [{ card: bears.uid }] })).toBe(false);
    expect(g.players[0].hand.some(x => x.uid === tw.uid)).toBe(true);
  });
});

describe('Necromancy', () => {
  it('returns a creature from a graveyard and sacrifices it when Necromancy leaves', () => {
    const g = setup();
    const dead = gy(g, 1, card('Grizzly Bears'));
    const nec = hand(g, 0, card('Necromancy'));
    pool(g, 0, 'BBB');
    expect(castSpell(g, 0, nec.uid, {})).toBe(true);
    run(g, d => (d.cards?.some(c => c.uid === dead.uid) ? [dead.uid] : false));
    if (g.choice) { chooseTriggerTargets(g, [{ card: dead.uid }]); run(g); }
    const n = g.players[0].battlefield.find(x => x.uid === nec.uid)!;
    expect(n).toBeTruthy();
    const b = g.players[0].battlefield.find(x => x.uid === dead.uid);
    expect(b).toBeTruthy();
    expect(n.attachedTo).toBe(dead.uid);
    moveCard(g, n, 'graveyard', {});
    run(g);
    expect(g.players[0].battlefield.some(x => x.uid === dead.uid)).toBe(false);
  });

  it('cast at instant speed, Necromancy is sacrificed at the next cleanup step', () => {
    const g = setup();
    gy(g, 1, card('Grizzly Bears'));
    const nec = hand(g, 0, card('Necromancy'));
    until(g, () => g.active === 1 && g.step === 'main1'); g.priority = 0;
    pool(g, 0, 'BBB');
    expect(castSpell(g, 0, nec.uid, {})).toBe(true);
    run(g, d => (d.cards?.length ? [d.cards[0].uid] : false));
    if (g.choice) { chooseTriggerTargets(g, [{ card: g.players[1].graveyard[0]?.uid }]); run(g); }
    expect(g.players[0].battlefield.some(x => x.uid === nec.uid)).toBe(true);
    until(g, () => g.active === 1 && g.step === 'cleanup', d => (d.cards?.length ? [d.cards[0].uid] : false));
    until(g, () => !(g.active === 1 && g.step === 'cleanup'));
    expect(g.players[0].battlefield.some(x => x.uid === nec.uid)).toBe(false);
  });
});

describe('Ardenn, Intrepid Archaeologist', () => {
  it('attaches any number of Equipment you control to the target permanent at the beginning of combat', () => {
    const g = setup();
    const ard = put(g, 0, card('Ardenn, Intrepid Archaeologist'));
    const bones = put(g, 0, card('Bonesplitter'));
    const greaves = put(g, 0, card('Lightning Greaves'));
    const bears = put(g, 0, card('Grizzly Bears'));
    let i = 0;
    while (!(g.step === 'beginCombat' && !g.stack.length && !g.choice && !g.pending.length && !g.decision) && i++ < 600) {
      if (g.choice) { chooseTriggerTargets(g, [{ card: bears.uid }]); continue; }
      if (g.decision) { const d = g.decision as unknown as Dec; answerDecision(g, (d.cards?.length ? d.cards.map(c => c.uid) : false) as never); continue; }
      if (g.awaiting === 'attack') break;
      if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
    }
    void ard;
    run(g, d => (d.cards?.length ? d.cards.map(c => c.uid) : false));
    expect(bones.attachedTo).toBe(bears.uid);
    expect(greaves.attachedTo).toBe(bears.uid);
  });
});
