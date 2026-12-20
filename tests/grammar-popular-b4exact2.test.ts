import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, enter, declareAttackers, def, castSpell, activate, abilitiesOf, canCast,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import fx from './fixtures/popular-b4exact2.json';

let n = 0;
const official = (name: string) => { const c = (fx as ScryCard[]).find(x => x.name === name)!; const d = { ...classify(c).def, id: `b4x-${++n}` }; registerCards([d]); return d; };
const mkDef = (name: string, extra: Partial<CardDef>): CardDef => ({ id: `b4x-${++n}`, name, types: [], cost: { generic: 0 }, colors: [], text: '', ...extra } as CardDef);
const BEAR = (nm = 'B4X Bear') => { const d = mkDef(nm, { types: ['Creature'], sub: ['Bear'], power: 2, toughness: 2, colors: ['G'] }); registerCards([d]); return d; };
const RELIC = (nm = 'B4X Relic') => { const d = mkDef(nm, { types: ['Artifact'] }); registerCards([d]); return d; };
function setup(humans: number[] = []): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; p.graveyard = []; p.exile = []; p.pool = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 });
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); c.sick = false; return c; }
function settle(g: Game) { let i = 0; while ((g.stack.length || g.decision || g.choice) && i++ < 60) { if (g.decision) answerDecision(g, false); else if (g.priority != null) pass(g, g.priority); else break; } }
const mana = (g: Game, pid: number, s: string) => { for (const ch of s) g.players[pid].pool.push(ch as never); };

describe('exact X targets', () => {
  it("'X target artifacts' (By Force) needs exactly X targets when that many are legal, and affects all of them", () => {
    const g = setup();
    const arts = [1, 2, 3].map(() => put(g, 1, RELIC()));
    const cast = (k: number, x: number) => { const c = mk(g, 0, official('By Force')); g.players[0].hand.push(c); mana(g, 0, 'RCCC'); return castSpell(g, 0, c.uid, { x, targets: arts.slice(0, k).map(a => ({ card: a.uid })) }); };
    expect(cast(1, 2)).toBe(false);
    expect(cast(3, 2)).toBe(false);
    expect(cast(2, 2)).toBe(true);
    settle(g);
    expect(g.players[1].battlefield.filter(c => def(c).name === 'B4X Relic').length).toBe(1);
  });
  it("'X target' may be fewer than X when fewer legal targets exist", () => {
    const g = setup();
    const a = put(g, 1, RELIC());
    const c = mk(g, 0, official('By Force')); g.players[0].hand.push(c); mana(g, 0, 'RCCC');
    expect(castSpell(g, 0, c.uid, { x: 3, targets: [{ card: a.uid }] })).toBe(true);
  });
  it("'up to X target' (Pest Infestation) still allows fewer than X", () => {
    const g = setup();
    const arts = [1, 2, 3].map(() => put(g, 1, RELIC()));
    const c = mk(g, 0, official('Pest Infestation')); g.players[0].hand.push(c); mana(g, 0, 'GGCCC');
    expect(castSpell(g, 0, c.uid, { x: 2, targets: [{ card: arts[0].uid }] })).toBe(true);
  });
  it('Curse of the Swine (hand-scripted X slots) is castable and needs exactly X targets', () => {
    const g = setup();
    const bs = [1, 2, 3].map(() => put(g, 1, BEAR()));
    const cur = official('Curse of the Swine');
    const probe = mk(g, 0, cur); g.players[0].hand.push(probe); mana(g, 0, 'UUCCCCCCCC');
    expect(canCast(g, 0, probe)).toBe(true);
    g.players[0].hand = [];
    const cast = (k: number, x: number) => { const c = mk(g, 0, cur); g.players[0].hand.push(c); mana(g, 0, 'UUCCCCCCCC'); return castSpell(g, 0, c.uid, { x, targets: bs.slice(0, k).map(b => ({ card: b.uid })) }); };
    expect(cast(1, 2)).toBe(false);
    expect(cast(2, 2)).toBe(true);
    settle(g);
    expect(g.players[1].exile.filter(c => def(c).name === 'B4X Bear').length).toBe(2);
    expect(g.players[1].battlefield.filter(c => c.token).length).toBe(2);
  });
  it('Curse of the Swine can choose more than 4 targets when X is larger', () => {
    const g = setup();
    const bs = [1, 2, 3, 4, 5].map(() => put(g, 1, BEAR()));
    const c = mk(g, 0, official('Curse of the Swine')); g.players[0].hand.push(c); mana(g, 0, 'UUCCCCCCCCCC');
    expect(castSpell(g, 0, c.uid, { x: 5, targets: bs.map(b => ({ card: b.uid })) })).toBe(true);
    settle(g);
    expect(g.players[1].exile.filter(c => def(c).name === 'B4X Bear').length).toBe(5);
  });
  it("ability 'Untap X target lands' (Candelabra of Tawnos) needs exactly X targets", () => {
    const g = setup();
    const cd = put(g, 0, official('Candelabra of Tawnos'));
    const ls = [1, 2, 3].map(() => put(g, 0, official('Forest'))); ls.forEach(l => l.tapped = true);
    const ix = abilitiesOf(g, cd).findIndex(a => (a.tslots ?? []).some(s => s.xIdx !== undefined));
    mana(g, 0, 'CCC');
    expect(activate(g, 0, cd.uid, ix, { x: 2, targets: [{ card: ls[0].uid }] })).toBe(false);
    expect(activate(g, 0, cd.uid, ix, { x: 2, targets: ls.slice(0, 2).map(l => ({ card: l.uid })) })).toBe(true);
    settle(g);
    expect(ls.map(l => l.tapped)).toEqual([false, false, true]);
  });
  it("Heliod's Intervention still needs exactly X and affects more than 8 targets", () => {
    const g = setup();
    const arts = Array.from({ length: 10 }, () => put(g, 1, RELIC()));
    const c = mk(g, 0, official("Heliod's Intervention")); g.players[0].hand.push(c); mana(g, 0, 'WWCCCCCCCCCC');
    const ts: unknown[] = []; arts.forEach((a, i) => { ts[i] = { card: a.uid }; });
    expect(castSpell(g, 0, c.uid, { x: 10, modes: [0], targets: ts as never })).toBe(true);
    settle(g);
    expect(g.players[1].battlefield.filter(c => def(c).name === 'B4X Relic').length).toBe(0);
  });
});

describe('attack taxes ask the attacking player', () => {
  for (const tax of ['Propaganda', 'Ghostly Prison', 'Sphere of Safety']) {
    it(`${tax}: a human attacker chooses per creature whether to pay; unpaid creatures don't attack`, () => {
      const g = setup([0]);
      put(g, 1, official(tax));
      const a = put(g, 0, BEAR('B4X A')), b = put(g, 0, BEAR('B4X B'));
      for (let i = 0; i < 6; i++) put(g, 0, official('Forest'));
      g.step = 'attackers'; g.awaiting = 'attack';
      expect(declareAttackers(g, 0, [{ uid: a.uid, defender: 1 }, { uid: b.uid, defender: 1 }])).toBe(true);
      expect(g.decision?.key).toBe(`atkTax:${a.uid}`);
      expect(a.attacking).toBeUndefined();
      answerDecision(g, true);
      expect(g.decision?.key).toBe(`atkTax:${b.uid}`);
      answerDecision(g, false);
      expect(g.decision).toBeFalsy();
      expect(a.attacking).toBe(1);
      expect(b.attacking).toBeUndefined();
      expect(b.tapped).toBe(false);
      expect(g.awaiting).toBeNull();
    });
  }
  it('Propaganda: declining for every creature means none of them attack and no mana is paid', () => {
    const g = setup([0]);
    put(g, 1, official('Propaganda'));
    const a = put(g, 0, BEAR('B4X A'));
    const lands = [1, 2, 3].map(() => put(g, 0, official('Forest')));
    g.step = 'attackers'; g.awaiting = 'attack';
    declareAttackers(g, 0, [{ uid: a.uid, defender: 1 }]);
    expect(g.decision?.key).toBe(`atkTax:${a.uid}`);
    answerDecision(g, false);
    expect(a.attacking).toBeUndefined();
    expect(lands.some(l => l.tapped)).toBe(false);
  });
  it('Propaganda: an AI attacker still pays automatically when it can', () => {
    const g = setup([]);
    put(g, 1, official('Propaganda'));
    const a = put(g, 0, BEAR('B4X A'));
    for (let i = 0; i < 3; i++) put(g, 0, official('Forest'));
    g.step = 'attackers'; g.awaiting = 'attack';
    declareAttackers(g, 0, [{ uid: a.uid, defender: 1 }]);
    expect(g.decision).toBeFalsy();
    expect(a.attacking).toBe(1);
  });
});
