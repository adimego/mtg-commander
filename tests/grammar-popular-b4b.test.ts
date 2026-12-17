import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  declareAttackers, declareBlockers, defenders, def, activate, castSpell, moveCard, createToken, dealDamage, addCounters,
  sacrifice, discardCard, draw, destroy, putInGy, millCount, abilitiesOf, castZone, canPlayLand, maxHandSize,
} from '../src/engine/engine';
import type { CardDef, TokenSpec } from '../src/engine/types';
import '../src/engine/ai';
import officialB4b from './fixtures/popular-b4b.json';

let n = 0;
const mkDef = (name: string, extra: Partial<CardDef>): CardDef => ({ id: `b4b-${++n}`, name, types: [], cost: { generic: 0 }, colors: [], text: '', ...extra } as CardDef);
const FOREST = () => { const d = mkDef('B4B Forest', { types: ['Land'], sub: ['Forest'], basic: true }); registerCards([d]); return d; };
const BEAR = (nm = 'B4B Bear') => { const d = mkDef(nm, { types: ['Creature'], sub: ['Bear'], power: 2, toughness: 2, colors: ['G'] }); registerCards([d]); return d; };
const BOLT = () => { const d = mkDef('B4B Bolt', { types: ['Instant'], colors: ['R'] }); registerCards([d]); return d; };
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
const settle = (g: Game) => until(g, () => !g.stack.length && !g.pending.length && !g.decision);
const official = (name: string) => { const c = (officialB4b as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4bo-${++n}` }; registerCards([d]); return d; };
const SOLDIER: TokenSpec = { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] };
const TREASURE: TokenSpec = { name: 'Treasure', colors: [], types: ['Artifact'], sub: ['Treasure'], preset: 'Treasure' };
const count = (g: Game, pid: number, name: string) => g.players[pid].battlefield.filter(c => def(c).name === name).length;
const flush = (g: Game) => { checkState(g); settle(g); };

describe('popular batch 4b: compile', () => {
  it('classifies every 4b card as supported', () => {
    const raw = officialB4b as ScryCard[];
    expect(raw.length).toBe(38);
    const limited: string[] = [];
    for (const c of raw) if (!/^(auto|builtin)$/.test(classify(c).support)) limited.push(c.name);
    expect(limited).toEqual([]);
  });
});

describe('popular batch 4b: token replacements', () => {
  it('Chatterfang adds that many Squirrels; Peregrin Took adds one Food per event', () => {
    const g = setup(); put(g, 0, official('Chatterfang, Squirrel General')); put(g, 0, official('Peregrin Took'));
    createToken(g, 0, SOLDIER); createToken(g, 0, SOLDIER);
    flush(g);
    expect(count(g, 0, 'Soldier')).toBe(2);
    expect(count(g, 0, 'Squirrel')).toBe(2);
    expect(count(g, 0, 'Food')).toBe(1);
  });
  it("Peregrin Took doesn't change opponents' tokens; Primal Vigor doubles anyone's tokens", () => {
    const g = setup(); put(g, 0, official('Peregrin Took')); put(g, 0, official('Primal Vigor'));
    createToken(g, 1, SOLDIER); flush(g);
    expect(count(g, 1, 'Soldier')).toBe(2); expect(count(g, 1, 'Food')).toBe(0);
    createToken(g, 0, SOLDIER); flush(g);
    expect(count(g, 0, 'Soldier')).toBe(2); expect(count(g, 0, 'Food')).toBe(2); // the extra Food is doubled by Primal Vigor
  });
  it('Stridehangar Automaton adds one Thopter for artifact tokens only', () => {
    const g = setup(); put(g, 0, official('Stridehangar Automaton'));
    createToken(g, 0, TREASURE); flush(g);
    expect(count(g, 0, 'Thopter')).toBe(1);
    createToken(g, 0, SOLDIER); flush(g);
    expect(count(g, 0, 'Thopter')).toBe(1);
  });
});

describe('popular batch 4b: counters', () => {
  it('Vorinclex doubles your counters and halves opponents\' counters, on permanents and players', () => {
    const g = setup(); put(g, 0, official('Vorinclex, Monstrous Raider'));
    const mine = put(g, 0, BEAR()); const theirs = put(g, 1, BEAR('B4B Foe'));
    addCounters(g, mine, '+1/+1', 2, 0); addCounters(g, theirs, '+1/+1', 3, 1);
    expect(mine.counters?.['+1/+1']).toBe(4); expect(theirs.counters?.['+1/+1']).toBe(1);
  });
  it("Corpsejack Menace and Lae'zel modify +1/+1 counters you put; entering counters count too", () => {
    const g = setup(); put(g, 0, official('Corpsejack Menace')); put(g, 0, official("Lae'zel, Vlaakith's Champion"));
    const mine = put(g, 0, BEAR());
    addCounters(g, mine, '+1/+1', 1, 0);
    expect(mine.counters?.['+1/+1']).toBe(4);
    const depths = put(g, 0, official('Dark Depths'));
    expect(depths.counters?.ice).toBe(10);
  });
  it('Arwen gives other creatures entering extra +1/+1 counters equal to her toughness', () => {
    const g = setup(); const arwen = put(g, 0, official('Arwen, Weaver of Hope'));
    const t = def(arwen).toughness ?? 0;
    const bear = put(g, 0, BEAR());
    expect(bear.counters?.['+1/+1'] ?? 0).toBe(t);
    expect(arwen.counters?.['+1/+1'] ?? 0).toBe(0);
  });
  it('Dark Depths makes Marit Lage when it has no ice counters', () => {
    const g = setup(); const depths = put(g, 0, official('Dark Depths'));
    depths.counters!.ice = 0;
    flushTriggers(g); settle(g);
    expect(count(g, 0, 'Marit Lage')).toBe(1);
    expect(g.players[0].battlefield.includes(depths)).toBe(false);
  });
  it('Kalonian Hydra doubles +1/+1 counters on your creatures when it attacks', () => {
    const g = setup(); const hydra = put(g, 0, official('Kalonian Hydra')); const bear = put(g, 0, BEAR());
    addCounters(g, bear, '+1/+1', 2, 1);
    hydra.sick = false;
    let i = 0; while (g.awaiting !== 'attack' && i++ < 50) pass(g, g.priority!);
    declareAttackers(g, 0, [{ uid: hydra.uid, defender: 1 }]);
    settle(g);
    expect(bear.counters?.['+1/+1']).toBe(4);
    expect(hydra.counters?.['+1/+1']).toBe(8);
  });
});

describe('popular batch 4b: damage', () => {
  it('Gisela doubles damage to opponents and prevents half rounded up to you', () => {
    const g = setup(); put(g, 0, official('Gisela, Blade of Goldnight'));
    const src = put(g, 0, BEAR());
    const l1 = g.players[1].life; dealDamage(g, src.id, src, { player: 1 }, 3);
    expect(l1 - g.players[1].life).toBe(6);
    const l0 = g.players[0].life; dealDamage(g, src.id, src, { player: 0 }, 3);
    expect(l0 - g.players[0].life).toBe(1);
  });
  it('Vigor prevents damage to your other creatures and gives them that many +1/+1 counters', () => {
    const g = setup(); put(g, 0, official('Vigor')); const bear = put(g, 0, BEAR()); const foe = put(g, 1, BEAR('B4B Foe'));
    dealDamage(g, foe.id, foe, { card: bear }, 3);
    expect(bear.damage).toBe(0); expect(bear.counters?.['+1/+1']).toBe(3);
  });
  it('Gratuitous Violence doubles damage dealt by your creatures; Crystal Barricade prevents noncombat damage to your other creatures', () => {
    const g = setup(); put(g, 0, official('Gratuitous Violence'));
    const src = put(g, 0, BEAR()); const l1 = g.players[1].life;
    dealDamage(g, src.id, src, { player: 1 }, 2);
    expect(l1 - g.players[1].life).toBe(4);
    const g2 = setup(); const bar = put(g2, 0, official('Crystal Barricade')); const bear = put(g2, 0, BEAR()); const foe = put(g2, 1, BEAR('B4B Foe'));
    dealDamage(g2, foe.id, foe, { card: bear }, 1);
    expect(bear.damage).toBe(0);
    dealDamage(g2, foe.id, foe, { card: bar }, 1);
    expect(bar.damage).toBe(1);
  });
  it('Obscuring Haze prevents damage from opposing creatures this turn', () => {
    const g = setup(); const haze = official('Obscuring Haze'); const c = mk(g, 0, haze); g.players[0].hand.push(c);
    g.players[0].pool.push('G', 'C', 'C');
    expect(castSpell(g, 0, c.uid)).toBe(true); settle(g);
    const foe = put(g, 1, BEAR('B4B Foe')); const l0 = g.players[0].life;
    dealDamage(g, foe.id, foe, { player: 0 }, 2, true);
    expect(g.players[0].life).toBe(l0);
  });
});

describe('popular batch 4b: zones', () => {
  it('Kozilek shuffles its owner\'s graveyard into the library when put into a graveyard', () => {
    const g = setup(); const koz = put(g, 0, official('Kozilek, Butcher of Truth'));
    g.players[0].graveyard.push(mk(g, 0, BEAR()));
    destroy(g, koz); settle(g);
    expect(g.players[0].graveyard.length).toBe(0);
  });
  it("Valgavoth exiles opponents' cards headed to their graveyard, including discarded ones, and lets you play them for life", () => {
    const g = setup(); const val = put(g, 0, official('Valgavoth, Terror Eater'));
    const foe = put(g, 1, BEAR('B4B Foe')); destroy(g, foe); settle(g);
    expect(g.players[1].graveyard.length).toBe(0);
    const inExile = [...g.players[0].exile, ...g.players[1].exile].find(c => c.uid === foe.uid);
    expect(inExile?.exBy).toBe(val.uid);
    const bolt = mk(g, 1, BOLT()); g.players[1].hand.push(bolt); discardCard(g, bolt);
    expect(g.players[1].graveyard.includes(bolt)).toBe(false);
    expect(castZone(g, 0, inExile!)).toBe('exile');
  });
  it('Notion Thief steals opponent draws except the first draw of their draw step', () => {
    const g = setup(); put(g, 0, official('Notion Thief'));
    for (let i = 0; i < 3; i++) { g.players[1].library.push(mk(g, 1, BEAR())); g.players[0].library.push(mk(g, 0, BEAR())); }
    const h0 = g.players[0].hand.length;
    draw(g, 1, 2);
    expect(g.players[1].hand.length).toBe(0); expect(g.players[0].hand.length).toBe(h0 + 2);
  });
  it('The Water Crystal makes opponents mill four extra cards', () => {
    const g = setup(); put(g, 0, official('The Water Crystal'));
    expect(millCount(g, 1, 2)).toBe(6); expect(millCount(g, 0, 2)).toBe(2);
  });
  it("The Darkness Crystal exiles an opponent's dying creature and gains 2 life", () => {
    const g = setup(); const dc = put(g, 0, official('The Darkness Crystal'));
    const foe = put(g, 1, BEAR('B4B Foe')); const l0 = g.players[0].life;
    destroy(g, foe); settle(g);
    expect(g.players[1].graveyard.length).toBe(0);
    expect(g.players.flatMap(p => p.exile).some(c => c.uid === foe.uid && c.exBy === dc.uid)).toBe(true);
    expect(g.players[0].life).toBe(l0 + 2);
  });
  it('Meren gains experience counters and Twenty-Toed Toad sets max hand size to twenty', () => {
    const g = setup(); put(g, 0, official('Meren of Clan Nel Toth')); put(g, 0, official('Twenty-Toed Toad'));
    const bear = put(g, 0, BEAR()); destroy(g, bear); settle(g);
    expect(g.players[0].experience).toBe(1);
    expect(maxHandSize(g.players[0])).toBe(20);
  });
  it('It That Betrays takes permanents opponents sacrifice', () => {
    const g = setup(); put(g, 0, official('It That Betrays'));
    const foe = put(g, 1, BEAR('B4B Foe')); sacrifice(g, foe); settle(g);
    expect(g.players[0].battlefield.some(c => c.uid === foe.uid)).toBe(true);
  });
});
void putInGy; void activate; void moveCard; void abilitiesOf; void canPlayLand; void declareBlockers;

describe('popular batch 4b: more behavior', () => {
  it('Deflecting Palm prevents the next damage from the chosen source and deals it to that source\'s controller', () => {
    const g = setup(); const palm = official('Deflecting Palm'); const c = mk(g, 0, palm); g.players[0].hand.push(c);
    const foe = put(g, 1, BEAR('B4B Foe'));
    g.players[0].pool.push('R', 'W');
    expect(castSpell(g, 0, c.uid)).toBe(true); settle(g);
    const l0 = g.players[0].life, l1 = g.players[1].life;
    dealDamage(g, foe.id, foe, { player: 0 }, 2);
    expect(g.players[0].life).toBe(l0); expect(l1 - g.players[1].life).toBe(2);
    dealDamage(g, foe.id, foe, { player: 0 }, 2);
    expect(l0 - g.players[0].life).toBe(2);
  });
  it("Vigor is shuffled into its owner's library from the graveyard", () => {
    const g = setup(); const v = put(g, 0, official('Vigor'));
    destroy(g, v); settle(g);
    expect(g.players[0].graveyard.some(x => x.uid === v.uid)).toBe(false);
    expect(g.players[0].library.some(x => x.uid === v.uid)).toBe(true);
  });
  it('All Will Be One deals damage equal to counters you put', () => {
    const g = setup(); put(g, 0, official('All Will Be One')); const bear = put(g, 0, BEAR());
    const l1 = g.players[1].life;
    addCounters(g, bear, '+1/+1', 2, 0); settle(g);
    expect(l1 - g.players[1].life).toBe(2);
  });
  it('Twitching Doll makes a Spider for each counter on it', () => {
    const g = setup(); const doll = put(g, 0, official('Twitching Doll')); doll.sick = false;
    addCounters(g, doll, 'nest', 3, 1);
    const ab = abilitiesOf(g, doll).findIndex(a => /Spider/.test(a.label));
    expect(ab).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, doll.uid, ab)).toBe(true); settle(g);
    expect(count(g, 0, 'Spider')).toBe(3);
  });
  it('Tergrid may take a permanent an opponent sacrificed', () => {
    const g = setup(); put(g, 0, official("Tergrid, God of Fright // Tergrid's Lantern"));
    const foe = put(g, 1, BEAR('B4B Foe')); sacrifice(g, foe);
    for (const p of g.players) p.human = true;
    flushTriggers(g);
    let i = 0; while ((g.stack.length || g.pending.length || g.decision) && i++ < 50) { if (g.decision) answerDecision(g, true); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    expect(g.players[0].battlefield.some(x => x.uid === foe.uid)).toBe(true);
  });
  it('Ojer Axonil raises small noncombat red damage to opponents to its power', () => {
    const g = setup(); const ojer = put(g, 0, official('Ojer Axonil, Deepest Might // Temple of Power'));
    const bolt = mk(g, 0, BOLT()); g.players[0].battlefield.push(bolt); // a red source you control
    const pw = (ojer && (def(ojer).power ?? 0));
    const l1 = g.players[1].life; dealDamage(g, bolt.id, bolt, { player: 1 }, 1);
    expect(l1 - g.players[1].life).toBe(pw);
    g.players[0].battlefield = g.players[0].battlefield.filter(x => x !== bolt);
  });
});
