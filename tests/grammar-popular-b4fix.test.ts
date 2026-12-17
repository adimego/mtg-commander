import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  defenders, declareAttackers, declareBlockers, def, castSpell, dealDamage, addCounters, destroy, changeControl, discardCard, ctr, activate, abilitiesOf,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';
import officialB4b from './fixtures/popular-b4b.json';
import officialB4a from './fixtures/popular-b4a.json';
const official2 = (name: string) => { const c = (officialB4a as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4fo-${++n}` }; registerCards([d]); return d; };

let n = 0;
const mkDef = (name: string, extra: Partial<CardDef>): CardDef => ({ id: `b4f-${++n}`, name, types: [], cost: { generic: 0 }, colors: [], text: '', ...extra } as CardDef);
const BEAR = (nm = 'B4F Bear') => { const d = mkDef(nm, { types: ['Creature'], sub: ['Bear'], power: 2, toughness: 2, colors: ['G'] }); registerCards([d]); return d; };
const BOLT = () => { const d = mkDef('B4F Bolt', { types: ['Instant'], colors: ['R'] }); registerCards([d]); return d; };
function setup(): Game {
  const g = newGame({ seed: 7, humans: [], skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; p.graveyard = []; p.exile = []; p.pool = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => { const c: Card = { uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 }; offBfEff(c); return c; };
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
/** Advance the game; decisions of AI players are answered by the AI, human decisions stop the loop (unless answer given). */
function until(g: Game, pred: () => boolean, humanAnswer?: (d: NonNullable<Game['decision']>) => unknown, max = 200) {
  let i = 0;
  while (!pred() && i++ < max) {
    if (g.decision) {
      if (g.players[g.decision.pid].human) { if (!humanAnswer) break; answerDecision(g, humanAnswer(g.decision)); }
      else answerDecision(g, decide(g, g.decision));
    } else if (g.awaiting === 'block') {
      const left = defenders(g).filter(d => !g.blockersDone.includes(d));
      if (left.length) declareBlockers(g, left[0], []);
      else if (g.priority != null) pass(g, g.priority);
      else { flushTriggers(g); checkState(g); }
    } else if (g.awaiting === 'attack') declareAttackers(g, g.active, []);
    else if (g.priority != null) pass(g, g.priority);
    else { flushTriggers(g); checkState(g); }
  }
  return pred();
}
const settleAI = (g: Game) => until(g, () => !g.stack.length && !g.pending.length && !g.decision);
const official = (name: string) => { const c = (officialB4b as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4fo-${++n}` }; registerCards([d]); return d; };

describe('batch 4 exactness fixes', () => {
  it('Deflecting Palm asks the human player to choose the source', () => {
    const g = setup(); const palm = official('Deflecting Palm'); const c = mk(g, 0, palm); g.players[0].hand.push(c);
    const foeA = put(g, 1, BEAR('B4F Foe A')); const foeB = put(g, 2, BEAR('B4F Foe B'));
    g.players[0].human = true;
    g.players[0].pool.push('R', 'W');
    expect(castSpell(g, 0, c.uid)).toBe(true);
    until(g, () => !!g.decision);
    expect(g.decision?.kind).toBe('pick'); expect(g.decision?.pid).toBe(0); expect(g.decision?.text).toMatch(/choose a source/);
    expect(g.decision?.kind === 'pick' && g.decision.cards.map(x => x.uid)).toEqual(expect.arrayContaining([foeA.uid, foeB.uid]));
    answerDecision(g, [foeB.uid]);
    until(g, () => !g.stack.length && !g.decision);
    const l0 = g.players[0].life;
    dealDamage(g, foeA.id, foeA, { player: 0 }, 2);
    expect(l0 - g.players[0].life).toBe(2); // not the chosen source
    const l2 = g.players[2].life;
    dealDamage(g, foeB.id, foeB, { player: 0 }, 3);
    expect(g.players[0].life).toBe(l0 - 2); expect(l2 - g.players[2].life).toBe(3);
  });

  it("Deflecting Palm reflects to the chosen source's controller, not its owner, when control changed", () => {
    const g = setup(); const palm = official('Deflecting Palm'); const c = mk(g, 0, palm); g.players[0].hand.push(c);
    const foe = put(g, 1, BEAR('B4F Stolen'));
    changeControl(g, foe, 2);
    expect(g.players[2].battlefield.includes(foe)).toBe(true);
    g.players[0].pool.push('R', 'W');
    expect(castSpell(g, 0, c.uid)).toBe(true);
    settleAI(g);
    const tr = (g.tempRepls ?? []).find(t => t.r.instead.k === 'reflect')!;
    expect(tr).toBeTruthy(); tr.r.srcUid = foe.uid;
    const l0 = g.players[0].life, l1 = g.players[1].life, l2 = g.players[2].life;
    dealDamage(g, foe.id, foe, { player: 0 }, 3);
    expect(g.players[0].life).toBe(l0);
    expect(l2 - g.players[2].life).toBe(3); expect(g.players[1].life).toBe(l1);
  });

  const castProlif = (g: Game) => {
    const m = mk(g, 0, official('Mutational Advantage')); g.players[0].hand.push(m);
    g.players[0].pool.push('G', 'U', 'C');
    expect(castSpell(g, 0, m.uid)).toBe(true);
  };

  it('Proliferate lets the human controller choose any permanents and players, including their own poison and experience', () => {
    const g = setup();
    const mine = put(g, 0, BEAR('B4F Mine')); addCounters(g, mine, '+1/+1', 1);
    const theirs = put(g, 1, BEAR('B4F Theirs')); addCounters(g, theirs, '+1/+1', 1);
    const plain = put(g, 0, BEAR('B4F Plain'));
    g.players[0].poison = 2; g.players[0].experience = 1; g.players[1].poison = 1;
    g.players[0].human = true;
    castProlif(g);
    until(g, () => !!g.decision);
    const d = g.decision!;
    expect(d.kind).toBe('pick'); expect(d.pid).toBe(0); expect(d.text).toMatch(/^Proliferate:/);
    if (d.kind !== 'pick') throw new Error('pick');
    expect(d.min).toBe(0);
    expect(d.cards.map(x => x.uid)).toEqual(expect.arrayContaining([mine.uid, theirs.uid]));
    expect(d.cards.map(x => x.uid)).not.toContain(plain.uid);
    expect(d.players).toEqual(expect.arrayContaining([0, 1]));
    // choose own creature and self (poison + experience), skip the opponent's creature and the opponent
    answerDecision(g, [mine.uid, -(0 + 1)]);
    until(g, () => !!g.decision);
    expect(ctr(mine, '+1/+1')).toBe(2); expect(ctr(theirs, '+1/+1')).toBe(1);
    expect(g.players[0].poison).toBe(3); expect(g.players[0].experience).toBe(2); expect(g.players[1].poison).toBe(1);
  });

  it('AI proliferate adds to its own good counters and opponents\' poison, not its own poison', () => {
    const g = setup();
    const mine = put(g, 0, BEAR('B4F Mine')); addCounters(g, mine, '+1/+1', 1);
    const bad = put(g, 0, BEAR('B4F Bad')); addCounters(g, bad, '-1/-1', 1);
    g.players[0].poison = 2; g.players[1].poison = 1;
    castProlif(g);
    settleAI(g);
    expect(ctr(mine, '+1/+1')).toBe(2); expect(ctr(bad, '-1/-1')).toBe(1);
    expect(g.players[0].poison).toBe(2); expect(g.players[1].poison).toBe(2);
  });

  it("Valgavoth judges 'a card you didn't control' by controller, not owner", () => {
    const g = setup(); put(g, 0, official('Valgavoth, Terror Eater'));
    // opponent's creature stolen by Valgavoth's controller dies: you controlled it, so it goes to its owner's graveyard
    const stolen = put(g, 1, BEAR('B4F Stolen')); changeControl(g, stolen, 0);
    destroy(g, stolen); settleAI(g);
    expect(g.players[1].graveyard.some(x => x.uid === stolen.uid)).toBe(true);
    // your creature stolen by an opponent dies: you didn't control it, and it goes to your (Valgavoth's) graveyard? No: owner's graveyard is yours, not an opponent's
    const lent = put(g, 0, BEAR('B4F Lent')); changeControl(g, lent, 1);
    destroy(g, lent); settleAI(g);
    expect(g.players[0].graveyard.some(x => x.uid === lent.uid)).toBe(true);
    // an opponent's creature an opponent controls dies: exiled
    const foe = put(g, 1, BEAR('B4F Foe')); destroy(g, foe); settleAI(g);
    expect(g.players[1].graveyard.some(x => x.uid === foe.uid)).toBe(false);
  });

  it("Valgavoth: an opponent's card you control that an opponent discards... discarded cards are controlled by their owner", () => {
    const g = setup(); put(g, 0, official('Valgavoth, Terror Eater'));
    const bolt = mk(g, 1, BOLT()); g.players[1].hand.push(bolt); discardCard(g, bolt); settleAI(g);
    expect(g.players[1].graveyard.includes(bolt)).toBe(false);
    const own = mk(g, 0, BOLT()); g.players[0].hand.push(own); discardCard(g, own); settleAI(g);
    expect(g.players[0].graveyard.includes(own)).toBe(true);
  });
});

describe('batch 4a audit: X targets', () => {
  it("Heliod's Intervention 'destroy X target artifacts and/or enchantments' needs exactly X targets when that many are legal", () => {
    const g = setup();
    const ART = () => { const d = mkDef('B4F Relic', { types: ['Artifact'] }); registerCards([d]); return d; };
    const a1 = put(g, 1, ART()), a2 = put(g, 1, ART()), a3 = put(g, 1, ART());
    const cast = (uids: number[], x: number) => { const c = mk(g, 0, official2("Heliod's Intervention")); g.players[0].hand.push(c); g.players[0].pool.push('W', 'W', 'C', 'C', 'C', 'C'); const ts: unknown[] = []; uids.forEach((u, i) => { ts[i] = { card: u }; }); return castSpell(g, 0, c.uid, { x, modes: [0], targets: ts as never }); };
    expect(cast([a1.uid], 2)).toBe(false);
    expect(cast([a1.uid, a2.uid, a3.uid], 2)).toBe(false);
    expect(cast([a1.uid, a2.uid], 2)).toBe(true);
    settleAI(g);
    expect(g.players[1].battlefield.filter(c => def(c).name === 'B4F Relic').length).toBe(1);
  });
  it("Heliod's Intervention may target fewer than X when fewer legal targets exist", () => {
    const g = setup();
    const d = mkDef('B4F Relic2', { types: ['Artifact'] }); registerCards([d]);
    const a1 = put(g, 1, d);
    const c = mk(g, 0, official2("Heliod's Intervention")); g.players[0].hand.push(c); g.players[0].pool.push('W', 'W', 'C', 'C', 'C', 'C');
    const ts: unknown[] = [{ card: a1.uid }];
    expect(castSpell(g, 0, c.uid, { x: 3, modes: [0], targets: ts as never })).toBe(true);
  });
});
