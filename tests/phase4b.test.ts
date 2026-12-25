import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase4b.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  moveCard, abilitiesOf, flipFace, newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, checkState, activate, addCounters,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import { enter } from '../src/engine/rules/zones';
import { chooseTriggerTargets } from '../src/engine/engine';
import { canCast, castZone, costOf } from '../src/engine/engine';
import '../src/engine/ai';

const ALL = fixture as unknown as Record<string, ScryCard>;
let n = 0;
const official = (name: string): ScryCard => { const c = ALL[name]; if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p4b-${++n}-${cl.def.id}` };
  registerCards([d]);
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);
const nm = (c: Card) => def(c).name;

function setup(humans: number[] = [0]): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; p.exile = []; for (let k = 0; k < 30; k++) p.library.push(mk(g, p.id, card('Forest'))); }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); c.sick = false; return c; }
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
const pool = (g: Game, pid: number, s: string) => { for (const ch of s) g.players[pid].pool.push(ch as never); };

type Dec = { kind: string; pid: number; key: string; text: string; cards?: Card[] };
type Answer = (d: Dec) => unknown;
const run = (g: Game, ans: Answer = () => false, trig: () => object[] = () => [], max = 400) => {
  let i = 0;
  while (i++ < max) {
    flushTriggers(g); checkState(g);
    if (g.choice) { expect(chooseTriggerTargets(g, trig() as never)).toBe(true); continue; }
    if (g.decision) { const d = g.decision as unknown as Dec; answerDecision(g, ans(d) as never); continue; }
    if (g.awaiting === 'attack' || g.awaiting === 'block') break;
    if (!g.stack.length && !g.pending.length) break;
    if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
  }
};

describe('Phase 4b', () => {
  it('the three Phase 4b cards are fully supported', () => {
    for (const name of ['Urabrask // The Great Work', 'Aven Mindcensor', "Avatar's Wrath"]) expect(supported(name), name).toBe(true);
  });

  it('Urabrask transforms only after three instant/sorcery spells, then chapter III allows casting from any graveyard and exiles those spells', () => {
    const g = setup();
    const u = put(g, 0, card('Urabrask // The Great Work'));
    pool(g, 0, 'R');
    expect(activate(g, 0, u.uid, 0)).toBe(false);
    g.players[0].spells = { turn: g.turn, n: 3, nonc: 3, isv: 3, ins: 3 };
    expect(activate(g, 0, u.uid, 0)).toBe(true);
    run(g, () => false, () => [{ player: 1 }]);
    expect(nm(u)).toBe('The Great Work');
    // chapter III
    u.counters = { ...(u.counters ?? {}), lore: 2 };
    addCounters(g, u, 'lore', 1);
    run(g, () => false, () => [{ player: 1 }]);
    expect(g.players[0].p4bAnyGyT).toBe(g.turn);
    expect(def(u).types).toContain('Creature');
    expect(u.face).toBeUndefined();
    const oppBolt = gy(g, 1, card('Lightning Bolt'));
    expect(castZone(g, 0, oppBolt)).toBe('graveyard');
    pool(g, 0, 'R');
    expect(castSpell(g, 0, oppBolt.uid, { targets: [{ player: 1 }] } as never)).toBe(true);
    run(g, () => false, () => [{ player: 1 }]);
    expect(g.players[1].exile.map(c => c.uid)).toContain(oppBolt.uid);
    expect(g.players[1].graveyard.map(c => c.uid)).not.toContain(oppBolt.uid);
    // creature cards in graveyards can't be cast this way
    const bear = gy(g, 1, card('Grizzly Bears'));
    expect(castZone(g, 0, bear)).toBe(null);
  });

  it('Aven Mindcensor: an opponent searching finds only among the top four cards', () => {
    const g = setup([0, 1]);
    put(g, 0, card('Aven Mindcensor'));
    const tutor = hand(g, 1, card('Demonic Tutor'));
    const lib = g.players[1].library;
    const bolt = mk(g, 1, card('Lightning Bolt'));
    lib.unshift(bolt); // bottom of library, outside the top four
    pool(g, 1, 'BB');
    g.priority = 1; g.active = 1;
    expect(castSpell(g, 1, tutor.uid)).toBe(true);
    let offered: number[] | undefined;
    run(g, d => { if (d.kind === 'pick') { offered = (d.cards ?? []).map(c => c.uid); return []; } return false; });
    // AI opponent decides automatically, so check via direct pool if no decision
    expect(offered).toBeDefined();
    expect(offered!.length).toBeLessThanOrEqual(4);
    expect(offered).not.toContain(bolt.uid);
    expect(g.players[1].hand.map(c => c.uid)).not.toContain(bolt.uid);
  });

  it("Avatar's Wrath: airbends all other creatures, owner may cast for {2}, opponents cast only from hand", () => {
    const g = setup();
    const keep = put(g, 0, card('Grizzly Bears'));
    const mine = put(g, 0, card('Grizzly Bears'));
    const theirs = put(g, 1, card('Grizzly Bears'));
    const w = hand(g, 0, card("Avatar's Wrath"));
    pool(g, 0, 'WWWW');
    expect(castSpell(g, 0, w.uid, { targets: [{ card: keep.uid }] } as never)).toBe(true);
    run(g);
    expect(g.players[0].battlefield.map(c => c.uid)).toContain(keep.uid);
    expect(g.players[0].exile.map(c => c.uid)).toContain(mine.uid);
    expect(g.players[1].exile.map(c => c.uid)).toContain(theirs.uid);
    expect(mine.p4bAirbend).toBe(true);
    expect(theirs.p4bAirbend).toBe(true);
    expect(costOf(g, mine).generic).toBe(2);
    pool(g, 0, 'CC');
    expect(canCast(g, 0, mine)).toBe(true);
    // opponent's airbent creature: its owner may cast it, but not while the hands-only restriction lasts
    expect(canCast(g, 1, theirs)).toBe(false);
    const oppGy = gy(g, 1, card('Shock'));
    void oppGy;
    expect(g.players[0].exile.map(c => c.uid)).toContain(w.uid);
  });
});

describe('Phase 4b airbend cards', () => {
  it('airbend-only and airbend-plus-modelled cards are fully supported', () => {
    for (const name of ['Aang, the Last Airbender', 'Glider Staff', 'Whirlwind Technique', 'Airbender Ascension', 'Airbending Lesson', "Airbender's Reversal", 'Appa, Steadfast Guardian', 'Appa, Loyal Sky Bison', 'Aang, Airbending Master', 'Monk Gyatso', "Aang, Swift Savior // Aang and La, Ocean's Fury"]) expect(supported(name), name).toBe(true);
  });

  it('Airbending Lesson airbends a nonland permanent, then draws', () => {
    const g = setup();
    const bear = put(g, 1, card('Grizzly Bears'));
    const land = put(g, 1, card('Forest'));
    const spell = hand(g, 0, card('Airbending Lesson'));
    const before = g.players[0].hand.length;
    pool(g, 0, 'WWW');
    expect(castSpell(g, 0, spell.uid, { targets: [{ card: bear.uid }] } as never)).toBe(true);
    run(g);
    expect(g.players[1].exile.map(c => c.uid)).toContain(bear.uid);
    expect(bear.p4bAirbend).toBe(true);
    expect(g.players[1].battlefield.map(c => c.uid)).toContain(land.uid);
    expect(g.players[0].hand.length).toBe(before); // spell left hand, one card drawn
  });

  it('Whirlwind Technique keeps the target player, then airbends up to two creatures', () => {
    const g = setup();
    const a = put(g, 1, card('Grizzly Bears'));
    const b = put(g, 0, card('Grizzly Bears'));
    const spell = hand(g, 0, card('Whirlwind Technique'));
    pool(g, 0, 'UUUUUU');
    const oppHand = g.players[1].hand.length;
    expect(castSpell(g, 0, spell.uid, { targets: [{ player: 1 }, { card: a.uid }, { card: b.uid }] } as never)).toBe(true);
    run(g, d => d.kind === 'pick' ? (d.cards ?? []).slice(0, 1).map(c => c.uid) : false);
    expect(g.players[1].exile.map(c => c.uid)).toContain(a.uid);
    expect(g.players[0].exile.map(c => c.uid)).toContain(b.uid);
    expect(a.p4bAirbend).toBe(true);
    expect(g.players[1].hand.length).toBe(oppHand + 1); // drew two, discarded one
  });

  it("Airbender's Reversal can airbend a creature you control", () => {
    const g = setup();
    const mine = put(g, 0, card('Grizzly Bears'));
    const spell = hand(g, 0, card("Airbender's Reversal"));
    pool(g, 0, 'WW');
    expect(castSpell(g, 0, spell.uid, { modes: [1], targets: [undefined, { card: mine.uid }] } as never)).toBe(true);
    run(g);
    expect(g.players[0].exile.map(c => c.uid)).toContain(mine.uid);
    expect(mine.p4bAirbend).toBe(true);
  });

  it('Monk Gyatso may airbend another creature you control that becomes the target of a spell', () => {
    const g = setup();
    put(g, 0, card('Monk Gyatso'));
    const bear = put(g, 0, card('Grizzly Bears'));
    const bolt = hand(g, 0, card('Giant Growth'));
    pool(g, 0, 'G');
    expect(castSpell(g, 0, bolt.uid, { targets: [{ card: bear.uid }] } as never)).toBe(true);
    run(g, d => d.kind === 'may' ? true : false);
    expect(g.players[0].exile.map(c => c.uid)).toContain(bear.uid);
    expect(bear.p4bAirbend).toBe(true);
  });
});
