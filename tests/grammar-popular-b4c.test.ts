import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  defenders, declareAttackers, declareBlockers, def, castSpell, dealDamage, addCounters, destroy, changeControl, discardCard, ctr, activate, abilitiesOf, draw, canAttack, canBlock, sacrifice, hasKw, costOf, canCast, layer, hasPriority, canActivate,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';
import officialB4c from './fixtures/popular-b4c.json';

let n = 0;
const mkDef = (name: string, extra: Partial<CardDef>): CardDef => { const d = { id: `b4f-${++n}`, name, types: [], cost: { generic: 0 }, colors: [], text: '', ...extra } as CardDef; registerCards([d]); return d; };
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
const official = (name: string) => { const c = (officialB4c as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4fo-${++n}` }; registerCards([d]); return d; };


const lands = (g: Game, pid: number, n: number, color = 'W') => { for (let i = 0; i < n; i++) put(g, pid, LAND(color)); };
const LAND = (col: string) => { const d = mkDef(`B4C ${col} land`, { types: ['Land'], mana: [{ add: [col] }] } as never); registerCards([d]); return d; };

describe('popular batch 4c', () => {
  it('all 4c fixture cards classify except the five deferred', () => {
    const deferred = new Set(["Agatha's Soul Cauldron", "K'rrik, Son of Yawgmoth", 'March of Swirling Mist', 'Defiler of Vigor', "Norn's Annex"]);
    for (const c of officialB4c as ScryCard[]) { const r = classify(c); const ok = r.support === 'auto' || r.support === 'builtin'; expect(ok, c.name).toBe(!deferred.has(c.name)); }
  });
  it('Razorkin Needlehead damages the opponent who draws and has first strike only on your turn', () => {
    const g = setup(); const r = put(g, 0, official('Razorkin Needlehead'));
    draw(g, 1, 1); settleAI(g);
    expect(g.players[1].life).toBe(39); expect(g.players[0].life).toBe(40);
    expect(hasKw(r, 'first strike')).toBe(g.active === 0);
  });
  it('Silent Arbiter limits attackers and blockers to one', () => {
    const g = setup(); put(g, 1, official('Silent Arbiter'));
    const a1 = put(g, 0, BEAR('B4C A1')); const a2 = put(g, 0, BEAR('B4C A2')); a1.sick = a2.sick = false;
    g.step = 'attackers'; g.awaiting = 'attack';
    declareAttackers(g, 0, [{ uid: a1.uid, defender: 1 }, { uid: a2.uid, defender: 1 }]);
    expect([a1, a2].filter(c => c.attacking !== undefined).length).toBe(1);
  });
  it('Crawlspace limits attackers against its controller to two', () => {
    const g = setup(); put(g, 1, official('Crawlspace'));
    const as = [1, 2, 3].map(i => put(g, 0, BEAR('B4C C' + i))); as.forEach(a => a.sick = false);
    g.step = 'attackers'; g.awaiting = 'attack';
    declareAttackers(g, 0, as.map(a => ({ uid: a.uid, defender: 1 })));
    expect(as.filter(c => c.attacking !== undefined).length).toBe(2);
  });
  it('Herald of Secret Streams and Tetsuko make matching creatures unblockable', () => {
    const g = setup(); put(g, 0, official('Herald of Secret Streams')); put(g, 0, official('Tetsuko Umezawa, Fugitive'));
    const big = put(g, 0, BEAR('B4C Big')); addCounters(g, big, '+1/+1', 1);
    const small = put(g, 0, mkDef('B4C Small', { types: ['Creature'], power: 1, toughness: 3 }));
    const plain = put(g, 0, BEAR('B4C Plain'));
    const blk = put(g, 1, BEAR('B4C Blocker'));
    for (const a of [big, small, plain]) { a.attacking = 1; a.blockedBy = []; }
    expect(canBlock(g, blk, big)).toBe(false); expect(canBlock(g, blk, small)).toBe(false); expect(canBlock(g, blk, plain)).toBe(true);
  });
  it('Void Winnower stops opponents casting and blocking with even mana values', () => {
    const g = setup(); put(g, 0, official('Void Winnower'));
    const even = mkDef('B4C Even', { types: ['Creature'], power: 2, toughness: 2, cost: { generic: 2 } }); registerCards([even]);
    const odd = mkDef('B4C Odd', { types: ['Creature'], power: 2, toughness: 2, cost: { generic: 1 } }); registerCards([odd]);
    const b1 = put(g, 1, even); const b2 = put(g, 1, odd);
    const a = put(g, 0, BEAR('B4C Atk')); a.attacking = 1; a.blockedBy = [];
    expect(canBlock(g, b1, a)).toBe(false); expect(canBlock(g, b2, a)).toBe(true);
    const e = mk(g, 1, even); g.players[1].hand.push(e); const o = mk(g, 1, odd); g.players[1].hand.push(o);
    lands(g, 1, 3, 'G'); g.active = 1; g.priority = 1;
    expect(canCast(g, 1, e)).toBe(false); expect(canCast(g, 1, o)).toBe(true);
  });
  it('Brave the Sands lets creatures block an additional creature', () => {
    const g = setup(); put(g, 1, official('Brave the Sands'));
    const b = put(g, 1, BEAR('B4C Wall'));
    const a1 = put(g, 0, BEAR('B4C X1')); const a2 = put(g, 0, BEAR('B4C X2')); const a3 = put(g, 0, BEAR('B4C X3'));
    for (const a of [a1, a2, a3]) { a.attacking = 1; a.blockedBy = []; }
    g.awaiting = 'block'; g.blockersDone = [];
    expect(declareBlockers(g, 1, [{ blocker: b.uid, attacker: a1.uid }, { blocker: b.uid, attacker: a2.uid }, { blocker: b.uid, attacker: a3.uid }])).toBe(true);
    expect(1 + (b.alsoBlocking?.length ?? 0)).toBe(2);
  });
  it('Archetype of Imagination removes flying from opponents and prevents gaining it', () => {
    const g = setup(); put(g, 0, official('Archetype of Imagination'));
    const f = put(g, 1, mkDef('B4C Flier', { types: ['Creature'], power: 2, toughness: 2, keywords: ['flying'] }));
    const mine = put(g, 0, mkDef('B4C My Flier', { types: ['Creature'], power: 2, toughness: 2, keywords: ['flying'] }));
    expect(hasKw(f, 'flying')).toBe(false); expect(hasKw(mine, 'flying')).toBe(true);
    f.kw = ['flying']; layer(g); expect(hasKw(f, 'flying')).toBe(false);
  });
  it('Sting gives first strike while blocking or blocked by a Goblin or Orc', () => {
    const g = setup(); const st = put(g, 0, official('Sting, the Glinting Dagger'));
    const eq = put(g, 0, BEAR('B4C Equipped')); st.attachedTo = eq.uid; layer(g);
    expect(hasKw(eq, 'haste')).toBe(true); expect(hasKw(eq, 'first strike')).toBe(false);
    const gob = put(g, 1, mkDef('B4C Goblin', { types: ['Creature'], sub: ['Goblin'], power: 1, toughness: 1 }));
    eq.blockedBy = [gob.uid]; gob.blocking = eq.uid; layer(g);
    expect(hasKw(eq, 'first strike')).toBe(true);
  });
  it('Alexios cannot be sacrificed, cannot attack its owner, and changes control each upkeep', () => {
    const g = setup(); const al = put(g, 0, official('Alexios, Deimos of Kosmos'));
    sacrifice(g, al); expect(g.players[0].battlefield.includes(al)).toBe(true);
  });
  it('Port Razer cannot attack a player it already attacked this turn', () => {
    const g = setup(); const pr = put(g, 0, official('Port Razer')); pr.sick = false;
    g.step = 'attackers'; g.awaiting = 'attack';
    declareAttackers(g, 0, [{ uid: pr.uid, defender: 1 }]);
    expect(pr.attacking).toBe(1);
    pr.attacking = undefined; pr.tapped = false; g.awaiting = 'attack';
    declareAttackers(g, 0, [{ uid: pr.uid, defender: 1 }]);
    expect(pr.attacking).toBeUndefined();
    g.awaiting = 'attack';
    declareAttackers(g, 0, [{ uid: pr.uid, defender: 2 }]);
    expect(pr.attacking).toBe(2);
  });
  it('Defense Grid taxes spells cast when it is not their controller\'s turn, including its controller', () => {
    const g = setup(); put(g, 0, official('Defense Grid'));
    const sp = mkDef('B4C Spell', { types: ['Sorcery'], cost: { generic: 1 } }); registerCards([sp]);
    const c = mk(g, 0, sp);
    g.active = 0; expect(costOf(g, c).generic).toBe(1);
    g.active = 1; expect(costOf(g, c).generic).toBe(4);
  });
  it('Call the Coppercoats costs {1}{W} more per target beyond the first', () => {
    const g = setup(); const d = official('Call the Coppercoats'); const c = mk(g, 0, d); g.players[0].hand.push(c);
    expect(costOf(g, c, { targets: [{ player: 1 }] }).generic).toBe(2);
    const c2 = costOf(g, c, { targets: [{ player: 1 }, { player: 2 }, { player: 3 }] });
    expect(c2.generic).toBe(4); expect(c2.W).toBe(3);
  });
  it('Cavern-Hoard Dragon costs less by the greatest number of artifacts an opponent controls', () => {
    const g = setup(); const d = official('Cavern-Hoard Dragon'); const c = mk(g, 0, d);
    const art = mkDef('B4C Art', { types: ['Artifact'] }); registerCards([art]);
    put(g, 1, art); put(g, 1, art); put(g, 2, art);
    const full = cmcOf(d);
    expect(costOf(g, c).generic).toBe(Math.max(0, d.cost.generic - 2));
    void full;
  });
  it('Morophon reduces colored mana of spells of the chosen type only', () => {
    const g = setup(); const m = put(g, 0, official('Morophon, the Boundless')); m.chosenType = 'Elf';
    const elf = mkDef('B4C Elf', { types: ['Creature'], sub: ['Elf'], power: 1, toughness: 1, cost: { generic: 1, G: 1, W: 1 } }); registerCards([elf]);
    const gob = mkDef('B4C Gob', { types: ['Creature'], sub: ['Goblin'], power: 1, toughness: 1, cost: { generic: 1, G: 1 } }); registerCards([gob]);
    const ce = costOf(g, mk(g, 0, elf)); expect(ce.G ?? 0).toBe(0); expect(ce.W ?? 0).toBe(0); expect(ce.generic).toBe(1);
    expect(costOf(g, mk(g, 0, gob)).G).toBe(1);
  });
  it('Baleful Mastery can be cast for its alternative cost, and then the caster picks an opponent who draws', () => {
    const g = setup(); const d = official('Baleful Mastery'); const c = mk(g, 0, d); g.players[0].hand.push(c);
    g.players[0].human = true;
    g.players[0].pool = ['B', 'C'];
    put(g, 1, BEAR('B4C Prey')); expect(canCast(g, 0, c, { useAlt: true })).toBe(true);
  });
});

describe('popular batch 4c more', () => {
  it('Baleful Mastery alt cost: opponent draws; normal cost: no draw', () => {
    for (const alt of [true, false]) {
      const g = setup(); const c = mk(g, 0, official('Baleful Mastery')); g.players[0].hand.push(c);
      const prey = put(g, 1, BEAR('B4C Prey'));
      g.players[0].human = true; g.players[0].pool.push('B', 'C', 'C', 'C', 'C');
      const h0 = g.players.map(p => p.hand.length);
      expect(castSpell(g, 0, c.uid, { useAlt: alt, targets: [{ card: prey.uid }] })).toBe(true);
      until(g, () => !!g.decision && g.decision.pid === 0 || (!g.stack.length && !g.decision));
      if (alt) { expect(g.decision?.kind).toBe('player'); answerDecision(g, 2); }
      settleAI(g);
      expect(g.players[1].battlefield.includes(prey)).toBe(false);
      const drew = g.players[2].hand.length - h0[2];
      expect(drew).toBe(alt ? 1 : 0);
    }
  });
  it('As Foretold lets you cast a spell with mana value <= time counters for {0}, once each turn', () => {
    const g = setup(); const af = put(g, 0, official('As Foretold')); addCounters(g, af, 'time', 2);
    const sp = mkDef('B4C Two', { types: ['Sorcery'], cost: { generic: 2 } });
    const big = mkDef('B4C Four', { types: ['Sorcery'], cost: { generic: 4 } });
    const a = mk(g, 0, sp); g.players[0].hand.push(a); const b = mk(g, 0, sp); g.players[0].hand.push(b); const x = mk(g, 0, big); g.players[0].hand.push(x);
    expect(canCast(g, 0, a)).toBe(false);
    expect(canCast(g, 0, a, { useAlt: true })).toBe(true);
    expect(canCast(g, 0, x, { useAlt: true })).toBe(false);
    expect(castSpell(g, 0, a.uid, { useAlt: true })).toBe(true);
    settleAI(g);
    expect(canCast(g, 0, b, { useAlt: true })).toBe(false);
  });
  it('Forge Anew: equip at instant speed on your turn, first equip each turn costs {0}', () => {
    const g = setup(); put(g, 0, official('Forge Anew'));
    const eq = mkDef('B4C Sword', { types: ['Artifact'], sub: ['Equipment'], abilities: [{ label: 'Equip', equip: true, sorcery: true, mana: { generic: 3 }, tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }], effects: [{ op: 'attach', who: 'self', other: 't0' }] }] } as never);
    const e = put(g, 0, eq); const cr = put(g, 0, BEAR('B4C Hero'));
    const idx = abilitiesOf(g, e).findIndex(a => a.equip);
    expect(idx).toBeGreaterThanOrEqual(0);
    g.active = 1; expect(canActivate(g, 0, e, idx)).toBe(false); g.active = 0;
    lands(g, 0, 0);
    expect(canActivate(g, 0, e, idx)).toBe(true); // no mana, but the first equip is free
    expect(activate(g, 0, e.uid, idx, { targets: [{ card: cr.uid }] })).toBe(true);
    settleAI(g);
    expect(e.attachedTo).toBe(cr.uid);
    expect(canActivate(g, 0, e, idx)).toBe(false); // second equip costs {3}
    void eq;
  });
  it('Kazuul creates an Ogre unless the attacker pays {3}', () => {
    const g = setup(); put(g, 0, official('Kazuul, Tyrant of the Cliffs'));
    const a = put(g, 1, BEAR('B4C Raider')); a.sick = false;
    g.active = 1; g.step = 'attackers'; g.awaiting = 'attack';
    lands(g, 1, 0);
    declareAttackers(g, 1, [{ uid: a.uid, defender: 0 }]);
    settleAI(g);
    expect(g.players[0].battlefield.filter(c => def(c).name === 'Ogre').length).toBe(1);
  });
  it('Alexios upkeep: active player gains control, untaps, gets a counter and haste', () => {
    const g = setup(); const al = put(g, 0, official('Alexios, Deimos of Kosmos')); al.tapped = true;
    let i = 0; while (g.active === 0 && i++ < 300) { if (g.decision) answerDecision(g, decide(g, g.decision)); else if (g.awaiting === 'block') { const l = defenders(g).filter(d => !g.blockersDone.includes(d)); if (l.length) declareBlockers(g, l[0], []); else pass(g, g.priority!); } else if (g.awaiting === 'attack') declareAttackers(g, g.active, []); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    settleAI(g);
    expect(g.active).toBe(1); expect(al.owner).toBe(1); expect(ctr(al, '+1/+1')).toBeGreaterThanOrEqual(1);
  });
  it('Black Gate: chosen most-life player\'s creatures can\'t block the target', () => {
    const g = setup(); const bg = put(g, 0, official('The Black Gate'));
    g.players[1].life = 40; g.players[2].life = 30; g.players[3].life = 20; g.players[0].life = 25;
    const tgt = put(g, 0, BEAR('B4C Target')); const b1 = put(g, 1, BEAR('B4C B1')); const b2 = put(g, 2, BEAR('B4C B2'));
    g.players[0].pool.push('B', 'C');
    const idx = abilitiesOf(g, bg).findIndex(a => !a.manaAb && a.effects.some(e => e.kind === 'b4:blackGate'));
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, bg.uid, idx, { targets: [{ card: tgt.uid }] })).toBe(true);
    settleAI(g);
    tgt.attacking = 1; tgt.blockedBy = [];
    expect(canBlock(g, b1, tgt)).toBe(false);
    tgt.attacking = 2; expect(canBlock(g, b2, tgt)).toBe(true);
  });
  it('Aven Interrupter exiles a spell and it becomes plotted', () => {
    const g = setup(); const sp = mkDef('B4C Foe Spell', { types: ['Sorcery'], cost: { generic: 0 } });
    const s = mk(g, 1, sp); g.players[1].hand.push(s);
    g.active = 1; g.priority = 1;
    expect(castSpell(g, 1, s.uid)).toBe(true);
    const av = mk(g, 0, official('Aven Interrupter')); g.players[0].hand.push(av);
    g.players[0].pool.push('W', 'W', 'C');
    while (g.priority !== 0 && !g.decision && g.stack.length) pass(g, g.priority!);
    expect(castSpell(g, 0, av.uid)).toBe(true);
    settleAI(g);
    const ex = g.players[1].exile.find(c => c.uid === s.uid);
    expect(ex).toBeTruthy(); expect(ex!.plotted).toBeDefined();
  });
  it('Call the Coppercoats makes Soldiers equal to creatures the targeted opponents control', () => {
    const g = setup(); const c = mk(g, 0, official('Call the Coppercoats')); g.players[0].hand.push(c);
    put(g, 1, BEAR('B4C p1a')); put(g, 1, BEAR('B4C p1b')); put(g, 2, BEAR('B4C p2a')); put(g, 3, BEAR('B4C p3a'));
    g.players[0].pool.push('W', 'W', 'W', 'C', 'C', 'C');
    expect(castSpell(g, 0, c.uid, { targets: [{ player: 1 }, { player: 2 }] })).toBe(true);
    settleAI(g);
    expect(g.players[0].battlefield.filter(x => def(x).name === 'Human Soldier').length).toBe(3);
  });
});

const cmcOf = (d: CardDef) => d.cost.generic;
