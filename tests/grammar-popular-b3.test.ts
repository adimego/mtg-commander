import { describe, it, expect } from 'vitest';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, answerDecision,
  offBfEff, flushTriggers, enter, checkState, declareAttackers, declareBlockers, defenders, def,
  activate, canCast, castSpell, power, toughness, tapForMana, playLand, addCounters, ctr, moveCard,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import officialB3 from './fixtures/popular-b3.json';

let n = 0;
function card(name: string, type_line: string, mana_cost: string, oracle_text: string, o: Partial<ScryCard> = {}): CardDef {
  const cl = compileScry({ name, type_line, mana_cost, oracle_text, colors: [], color_identity: [], keywords: [], ...o });
  const d = { ...cl.def, id: `b3-${++n}-${cl.def.id}` };
  registerCards([d]);
  return d;
}
function setup(): Game {
  const g = newGame({ seed: 7, humans: [], skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; p.graveyard = []; p.exile = []; p.pool = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => { const c: Card = { uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 }; offBfEff(c); return c; };
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
function until(g: Game, pred: () => boolean, max = 200) {
  for (const p of g.players) p.human = false;
  let i = 0;
  while (!pred() && i++ < max) {
    if (g.decision) answerDecision(g, false);
    else if (g.awaiting === 'block') {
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
const FOREST = () => card('B3 Forest', 'Basic Land — Forest', '', '{T}: Add {G}.');
const BEAR = () => card('B3 Bear', 'Creature — Bear', '{1}{G}', '', { power: '2', toughness: '2', colors: ['G'] });
const official = (name: string) => { const c = (officialB3 as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b3o-${++n}` }; registerCards([d]); return d; };

const DEFERRED = ['Birgi, God of Storytelling // Harnfel, Horn of Bounty', 'Boromir, Warden of the Tower', 'Caged Sun', 'Curse of Opulence', 'Opposition Agent', 'Peregrin Took', 'Springheart Nantuko', 'Tempt with Discovery'];

describe('popular batch 3: compile', () => {
  it('classifies every remaining top-1,000 card as auto except the eight deferred cards', () => {
    const raw = officialB3 as ScryCard[];
    expect(raw.length).toBe(114);
    const limited: string[] = [];
    for (const c of raw) if (!/^(auto|builtin)$/.test(classify(c).support)) limited.push(c.name);
    expect(limited.sort()).toEqual([...DEFERRED].sort());
  });
});

describe('popular batch 3: behavior', () => {
  it('Rite of Flame adds RR plus R for each Rite of Flame in graveyards', () => {
    const d = official('Rite of Flame');
    const g = setup();
    g.players[1].graveyard.push(mk(g, 1, d));
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('R');
    expect(castSpell(g, 0, c.uid)).toBe(true);
    until(g, () => !g.stack.length);
    expect(g.players[0].pool.filter(m => m.startsWith('R')).length).toBe(3);
  });

  it('Borne Upon a Wind lets you cast spells as though they had flash this turn', () => {
    const d = official('Borne Upon a Wind');
    const g = setup();
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('U', 'U');
    const before = g.players[0].hand.length;
    expect(castSpell(g, 0, c.uid)).toBe(true);
    until(g, () => !g.stack.length);
    expect(g.players[0].flashAll).toBe(g.turn);
    expect(g.players[0].hand.length).toBe(before);
  });

  it('Tragic Slip gives -13/-13 if a creature died this turn, otherwise -1/-1', () => {
    const d = official('Tragic Slip');
    const g = setup();
    const bear = put(g, 1, BEAR());
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('B');
    g.died = 1;
    expect(castSpell(g, 0, c.uid, { targets: [{ card: bear.uid }] })).toBe(true);
    until(g, () => !g.stack.length);
    expect(g.players[1].battlefield.includes(bear)).toBe(false);
  });

  it('Krenko, Tin Street Kingpin gets a counter then makes Goblins equal to its power', () => {
    const d = official('Krenko, Tin Street Kingpin');
    const g = setup();
    const k = put(g, 0, d); k.sick = false;
    let i = 0; while (g.awaiting !== 'attack' && i++ < 40) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
    expect(declareAttackers(g, 0, [{ uid: k.uid, defender: 1 }])).toBe(true);
    until(g, () => !g.stack.length && !g.pending.length && g.step !== 'attackers');
    const goblins = g.players[0].battlefield.filter(x => def(x).name === 'Goblin');
    expect(power(g, k)).toBe(2); // 1/2 plus one +1/+1 counter
    expect(goblins.length).toBe(2);
  });

  it('Mossborn Hydra doubles its +1/+1 counters on landfall', () => {
    const d = official('Mossborn Hydra');
    const g = setup();
    const h = put(g, 0, d);
    expect(ctr(h, '+1/+1')).toBe(1);
    addCounters(g, h, '+1/+1', 2);
    const f = mk(g, 0, FOREST()); g.players[0].hand.push(f);
    expect(playLand(g, 0, f.uid)).toBe(true);
    until(g, () => !g.stack.length && !g.pending.length);
    expect(ctr(h, '+1/+1')).toBe(6);
  });

  it('Urza lands add extra mana when the other two are controlled', () => {
    const tower = official("Urza's Tower"), mine = official("Urza's Mine"), plant = official("Urza's Power Plant");
    const g = setup();
    const t = put(g, 0, tower);
    tapForMana(g, 0, t.uid);
    expect(g.players[0].pool.length).toBe(1);
    put(g, 0, mine); put(g, 0, plant);
    t.tapped = false;
    tapForMana(g, 0, t.uid);
    expect(g.players[0].pool.length).toBe(4);
  });

  it('Veil of Summer makes your spells uncounterable and grants hexproof from blue and black', () => {
    const d = official('Veil of Summer');
    const g = setup();
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('G');
    expect(castSpell(g, 0, c.uid)).toBe(true);
    until(g, () => !g.stack.length);
    expect(g.players[0].uncSpellsT).toBe(g.turn);
    expect(g.players[0].hexUB).toBe(g.turn);
  });

  it('Green Sun\'s Zenith puts a green creature onto the battlefield and shuffles itself back', () => {
    const d = official("Green Sun's Zenith");
    const bear = BEAR();
    const g = setup();
    g.players[0].library.push(mk(g, 0, bear));
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('G', 'G', 'G');
    expect(castSpell(g, 0, c.uid, { x: 2 })).toBe(true);
    until(g, () => !g.stack.length);
    expect(g.players[0].battlefield.some(x => def(x).name === 'B3 Bear')).toBe(true);
    expect(g.players[0].library.some(x => x.uid === c.uid)).toBe(true);
    expect(g.players[0].graveyard.some(x => x.uid === c.uid)).toBe(false);
  });

  it('Approach of the Second Sun wins on the second cast from hand', () => {
    const d = official('Approach of the Second Sun');
    const g = setup();
    const cast = () => { const c = mk(g, 0, d); g.players[0].hand.push(c); for (let i = 0; i < 7; i++) g.players[0].pool.push('W'); expect(castSpell(g, 0, c.uid)).toBe(true); until(g, () => !g.stack.length); return c; };
    const first = cast();
    expect(g.winner).toBe(null);
    expect(g.players[0].life).toBe(47);
    expect(g.players[0].library.some(x => x.uid === first.uid)).toBe(true);
    cast();
    expect(g.players[0].lost).toBe(false);
    expect(g.players.slice(1).every(p => p.lost)).toBe(true);
  });

  it('Sea Gate Restoration draws hand size plus one and removes maximum hand size', () => {
    const d = official('Sea Gate Restoration // Sea Gate, Reborn');
    const g = setup();
    for (let i = 0; i < 3; i++) g.players[0].hand.push(mk(g, 0, BEAR()));
    for (let i = 0; i < 10; i++) g.players[0].library.push(mk(g, 0, BEAR()));
    const c = mk(g, 0, d); g.players[0].hand.push(c); for (let i = 0; i < 7; i++) g.players[0].pool.push('U');
    expect(castSpell(g, 0, c.uid)).toBe(true);
    until(g, () => !g.stack.length);
    expect(g.players[0].hand.length).toBe(3 + 4);
    expect(g.players[0].noMaxHandP).toBe(true);
  });

  it('Coat of Arms pumps creatures by shared types', () => {
    const d = official('Coat of Arms');
    const g = setup();
    put(g, 0, d);
    const a = put(g, 0, BEAR()), b = put(g, 1, BEAR());
    checkState(g);
    expect(power(g, a)).toBe(3);
    expect(toughness(g, b)).toBe(3);
  });

  it('Lion\'s Eye Diamond discards the hand and adds three mana of one color', () => {
    const d = official("Lion's Eye Diamond");
    const g = setup();
    const led = put(g, 0, d);
    g.players[0].hand.push(mk(g, 0, BEAR()), mk(g, 0, BEAR()));
    const i = (def(led).abilities ?? []).findIndex(a => a.manaAb);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, led.uid, i)).toBe(true);
    until(g, () => !g.stack.length && !g.decision);
    expect(g.players[0].hand.length).toBe(0);
    expect(g.players[0].pool.length).toBe(3);
    expect(new Set(g.players[0].pool).size).toBe(1);
  });
});
void card; void canCast; void moveCard;

describe('popular batch 3: Agadeem target legality', () => {
  it("Agadeem's Awakening only targets creature cards with mana value X or less and distinct mana values", () => {
    const d = official("Agadeem's Awakening // Agadeem, the Undercrypt");
    const two = card('B3 Two', 'Creature — Bear', '{1}{G}', '', { power: '2', toughness: '2' });
    const twoB = card('B3 Two B', 'Creature — Ox', '{2}', '', { power: '2', toughness: '2' });
    const four = card('B3 Four', 'Creature — Elk', '{3}{G}', '', { power: '4', toughness: '4' });
    const g = setup();
    const a = mk(g, 0, two), b = mk(g, 0, twoB), f = mk(g, 0, four);
    g.players[0].graveyard.push(a, b, f);
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('B', 'B', 'B', 'B', 'B', 'B', 'B');
    const T = (u: number) => ({ card: u });
    expect(castSpell(g, 0, c.uid, { x: 2, targets: [T(a.uid), T(b.uid)] })).toBe(false); // same mana value
    expect(castSpell(g, 0, c.uid, { x: 2, targets: [T(f.uid)] })).toBe(false); // mana value 4 > X
    expect(g.players[0].hand.includes(c)).toBe(true);
    expect(castSpell(g, 0, c.uid, { x: 4, targets: [T(a.uid), T(f.uid)] })).toBe(true);
    until(g, () => !g.stack.length);
    expect(g.players[0].battlefield.filter(x => x.uid === a.uid || x.uid === f.uid).length).toBe(2);
  });
});
