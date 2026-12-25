import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase3c.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, checkState, declareAttackers, declareBlockers, defenders, activate, dealDamage, playLand,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import { enter } from '../src/engine/rules/zones';
import { chooseTriggerTargets } from '../src/engine/engine';
import '../src/engine/ai';

const ALL = fixture as unknown as Record<string, ScryCard>;
let n = 0;
const official = (name: string): ScryCard => { const c = ALL[name]; if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p3c-${++n}-${cl.def.id}` };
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

const GAINS = ['Gifts Ungiven', 'Intuition', 'Scheming Symmetry', 'Charismatic Conqueror', 'Soul Shatter', 'Flare of Malice', 'Painful Quandary', "Patriarch's Bidding", 'Rise of the Witch-king', 'Palantír of Orthanc', 'Seize the Spotlight', 'Gix, Yawgmoth Praetor', 'Phyrexian Obliterator', 'Realms Uncharted', 'Elemental Teachings', 'Murmurs from Beyond', 'Burning-Rune Demon'];

describe('phase 3c coverage', () => {
  it('opponent-choice cards classify as fully supported', () => {
    for (const x of GAINS) expect(supported(x), x).toBe(true);
  });
});


/** Answer helper: search picks by name in order, one per prompt. */
function searcher(names: string[], log: Dec[] = []) {
  let i = 0;
  return (d: Dec) => {
    log.push(d);
    if (d.kind === 'pick' && d.cards && names.length) {
      const want = names[Math.min(i, names.length - 1)];
      const c = d.cards.find(x => nm(x) === want);
      if (c && d.cards.some(x => nm(x) === names[0]) ) { i++; return [c.uid]; }
    }
    return d.kind === 'pick' ? [] : d.kind === 'may' ? false : undefined;
  };
}

describe('phase 3c Gifts Ungiven / Intuition', () => {
  it('Gifts Ungiven: the target opponent chooses two revealed cards for the graveyard; the rest go to hand', () => {
    const g = setup([0, 1]);
    clearLib(g);
    const sp = hand(g, 0, card('Gifts Ungiven'));
    lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Hill Giant')); lib(g, 0, card('Shock')); lib(g, 0, card('Murder')); lib(g, 0, card('Forest'));
    pool(g, 0, 'UCCC');
    expect(castSpell(g, 0, sp.uid, { targets: [{ player: 1 }] })).toBe(true);
    const log: Dec[] = [];
    const want = ['Grizzly Bears', 'Hill Giant', 'Shock', 'Murder']; let i = 0;
    run(g, d => {
      log.push(d);
      if (d.pid === 0 && d.kind === 'pick') { const c = d.cards!.find(x => nm(x) === want[i]); if (c) { i++; return [c.uid]; } return []; }
      if (d.pid === 1 && d.kind === 'pick') return byName(d.cards!, 'Shock', 'Murder');
      return d.kind === 'pick' ? [] : false;
    });
    const opp = log.filter(d => d.pid === 1);
    expect(opp.length).toBe(1);
    expect(opp[0].cards!.map(nm).sort()).toEqual(['Grizzly Bears', 'Hill Giant', 'Murder', 'Shock']);
    expect((opp[0] as Dec & { p3cHidden?: boolean }).p3cHidden).toBeFalsy(); // revealed cards are public
    expect(inZone(g, 0, 'graveyard')).toEqual(['Gifts Ungiven', 'Murder', 'Shock']);
    expect(inZone(g, 0, 'hand')).toEqual(['Grizzly Bears', 'Hill Giant']);
  });
  it('Gifts Ungiven: search offers only cards with different names', () => {
    const g = setup([0]);
    clearLib(g);
    const sp = hand(g, 0, card('Gifts Ungiven'));
    lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Shock'));
    pool(g, 0, 'UCCC');
    castSpell(g, 0, sp.uid, { targets: [{ player: 1 }] });
    let second: string[] | undefined; let k = 0;
    run(g, d => {
      if (d.pid === 0 && d.kind === 'pick') { k++; if (k === 1) return [d.cards!.find(x => nm(x) === 'Grizzly Bears')!.uid]; if (k === 2) second = d.cards!.map(nm); return []; }
      return d.kind === 'pick' ? d.cards!.slice(0, 2).map(c => c.uid) : false;
    });
    expect(second).toEqual(['Shock']);
  });
  it('Intuition: the target opponent chooses one revealed card for your hand; the rest go to the graveyard', () => {
    const g = setup([0, 1]);
    clearLib(g);
    const sp = hand(g, 0, card('Intuition'));
    lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Hill Giant')); lib(g, 0, card('Shock'));
    pool(g, 0, 'UUC');
    expect(castSpell(g, 0, sp.uid, { targets: [{ player: 1 }] })).toBe(true);
    run(g, d => {
      if (d.pid === 0 && d.kind === 'pick') return d.cards!.map(c => c.uid).slice(0, 3);
      if (d.pid === 1 && d.kind === 'pick') return byName(d.cards!, 'Hill Giant');
      return false;
    });
    expect(inZone(g, 0, 'hand')).toEqual(['Hill Giant']);
    expect(inZone(g, 0, 'graveyard')).toEqual(['Grizzly Bears', 'Intuition', 'Shock']);
  });
  it('AI opponent chooses for Gifts Ungiven without a prompt', () => {
    const g = setup([0]);
    clearLib(g);
    const sp = hand(g, 0, card('Gifts Ungiven'));
    lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Hill Giant')); lib(g, 0, card('Shock'));
    pool(g, 0, 'UCCC');
    castSpell(g, 0, sp.uid, { targets: [{ player: 1 }] });
    run(g, d => d.kind === 'pick' ? d.cards!.map(c => c.uid) : false);
    expect(g.players[0].hand.length + g.players[0].graveyard.length).toBe(4);
    expect(g.players[0].graveyard.length).toBe(3);
  });
});

describe('phase 3c Scheming Symmetry', () => {
  it('each targeted player searches their own library and puts the chosen card on top', () => {
    const g = setup([0, 1]);
    clearLib(g);
    const sp = hand(g, 0, card('Scheming Symmetry'));
    lib(g, 0, card('Forest')); const mine = lib(g, 0, card('Shock'));
    lib(g, 1, card('Swamp')); const theirs = lib(g, 1, card('Murder'));
    pool(g, 0, 'B');
    expect(castSpell(g, 0, sp.uid, { targets: [{ player: 0 }, { player: 1 }] })).toBe(true);
    const log: Dec[] = [];
    run(g, d => { log.push(d); if (d.kind === 'pick') { const c = d.cards!.find(x => x.uid === mine.uid || x.uid === theirs.uid); return c ? [c.uid] : []; } return false; });
    const searches = log.filter(d => d.kind === 'pick');
    expect(searches.map(d => d.pid).sort()).toEqual([0, 1]);
    expect(searches.every(d => (d as Dec & { p3cHidden?: boolean }).p3cHidden)).toBe(true);
    expect(g.players[0].library[g.players[0].library.length - 1].uid).toBe(mine.uid);
    expect(g.players[1].library[g.players[1].library.length - 1].uid).toBe(theirs.uid);
  });
});


describe('phase 3c Charismatic Conqueror', () => {
  const castOnOppTurn = (g: Game, pid: number, c: Card) => {
    // give pid priority on player 0's turn is fine for creatures? Creatures need sorcery timing. Use pid's own turn.
    void g; void pid; void c;
  };
  it('the opponent declines to tap: you create a Vampire token', () => {
    const g = setup([1]);
    put(g, 0, card('Charismatic Conqueror'));
    const bears = hand(g, 1, card('Grizzly Bears'));
    // advance to player 1's main phase
    let i = 0; while (!(g.active === 1 && g.step === 'main1') && i++ < 400) { if (g.decision) answerDecision(g, false as never); else if (g.awaiting === 'attack') declareAttackers(g, g.active, []); else if (g.awaiting === 'block') declareBlockers(g, defenders(g)[0], []); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    pool(g, 1, 'GC');
    expect(castSpell(g, 1, bears.uid, {})).toBe(true);
    const log: Dec[] = [];
    run(g, d => { log.push(d); return false; });
    expect(log.some(d => d.pid === 1 && d.kind === 'may')).toBe(true);
    expect(g.players[1].battlefield.find(c => c.uid === bears.uid)!.tapped).toBe(false);
    expect(g.players[0].battlefield.filter(c => nm(c) === 'Vampire').length).toBe(1);
  });
  it('the opponent taps the entering permanent: no token', () => {
    const g = setup([1]);
    put(g, 0, card('Charismatic Conqueror'));
    const bears = hand(g, 1, card('Grizzly Bears'));
    let i = 0; while (!(g.active === 1 && g.step === 'main1') && i++ < 400) { if (g.decision) answerDecision(g, false as never); else if (g.awaiting === 'attack') declareAttackers(g, g.active, []); else if (g.awaiting === 'block') declareBlockers(g, defenders(g)[0], []); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    pool(g, 1, 'GC');
    castSpell(g, 1, bears.uid, {});
    run(g, d => d.pid === 1 && d.kind === 'may');
    expect(g.players[1].battlefield.find(c => c.uid === bears.uid)!.tapped).toBe(true);
    expect(g.players[0].battlefield.filter(c => nm(c) === 'Vampire').length).toBe(0);
  });
  it('a permanent that enters tapped does not trigger Charismatic Conqueror', () => {
    const g = setup([1]);
    put(g, 0, card('Charismatic Conqueror'));
    const tappedLand = card('Forest');
    void tappedLand; void castOnOppTurn;
    const c = mk(g, 1, card('Grizzly Bears')); enter(g, c, 1, { tapped: true });
    const log: Dec[] = [];
    run(g, d => { log.push(d); return false; });
    expect(log.length).toBe(0);
    expect(g.players[0].battlefield.filter(c => nm(c) === 'Vampire').length).toBe(0);
  });
});

describe('phase 3c Soul Shatter / Flare of Malice', () => {
  it('each opponent sacrifices a creature or planeswalker with the greatest mana value, choosing among ties', () => {
    const g = setup([1]);
    const sp = hand(g, 0, card('Soul Shatter'));
    const big1 = put(g, 1, card('Colossal Dreadmaw')); const big2 = put(g, 1, card('Colossal Dreadmaw')); const small = put(g, 1, card('Grizzly Bears'));
    const aiBig = put(g, 2, card('Hill Giant')); put(g, 2, card('Runeclaw Bear'));
    pool(g, 0, 'BCC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const log: Dec[] = [];
    run(g, d => { log.push(d); if (d.kind === 'pick') return [big2.uid]; return false; });
    const q = log.filter(d => d.kind === 'pick');
    expect(q.length).toBe(1); expect(q[0].pid).toBe(1);
    expect(q[0].cards!.map(c => c.uid).sort()).toEqual([big1.uid, big2.uid].sort());
    expect(findCard(g, big2.uid)).toBeFalsy(); expect(findCard(g, big1.uid)).toBeTruthy(); expect(findCard(g, small.uid)).toBeTruthy();
    expect(findCard(g, aiBig.uid)).toBeFalsy();
  });
  it("Flare of Malice can be cast by sacrificing a nontoken black creature", () => {
    const g = setup([]);
    const sp = hand(g, 0, card('Flare of Malice'));
    const sac = put(g, 0, card('Walking Corpse'));
    const foe = put(g, 1, card('Hill Giant'));
    expect(castSpell(g, 0, sp.uid, { useAlt: true, sacs: [sac.uid] } as never)).toBe(true);
    run(g);
    expect(findCard(g, foe.uid)).toBeFalsy();
  });
});

describe('phase 3c Painful Quandary', () => {
  it('the opponent chooses to discard or lose 5 life', () => {
    const g = setup([1]);
    put(g, 0, card('Painful Quandary'));
    const shock = hand(g, 1, card('Shock')); const spare = hand(g, 1, card('Forest'));
    const bears = put(g, 0, card('Grizzly Bears'));
    pool(g, 1, 'R'); g.priority = 1;
    expect(castSpell(g, 1, shock.uid, { targets: [{ card: bears.uid }] })).toBe(true);
    const life = g.players[1].life;
    run(g, d => d.kind === 'may' ? false : false);
    expect(g.players[1].life).toBe(life - 5);
    expect(g.players[1].hand.includes(spare)).toBe(true);
  });
  it('discarding avoids the life loss', () => {
    const g = setup([1]);
    put(g, 0, card('Painful Quandary'));
    const shock = hand(g, 1, card('Shock')); const spare = hand(g, 1, card('Forest'));
    const bears = put(g, 0, card('Grizzly Bears'));
    pool(g, 1, 'R'); g.priority = 1;
    expect(castSpell(g, 1, shock.uid, { targets: [{ card: bears.uid }] })).toBe(true);
    const life = g.players[1].life;
    run(g, d => d.kind === 'may' ? true : d.kind === 'pick' ? [spare.uid] : false);
    expect(g.players[1].life).toBe(life);
    expect(g.players[1].graveyard.includes(spare)).toBe(true);
  });
});

describe("phase 3c Patriarch's Bidding", () => {
  it('each player chooses a creature type; creature cards of any chosen type return from every graveyard', () => {
    const g = setup([0, 1]);
    const sp = hand(g, 0, card("Patriarch's Bidding"));
    const bears = gy(g, 0, card('Grizzly Bears')); const giant = gy(g, 1, card('Hill Giant')); const elf = gy(g, 1, card('Llanowar Elves'));
    pool(g, 0, 'BBCCC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const log: Dec[] = [];
    run(g, d => { log.push(d); if (d.kind === 'ctype') return d.pid === 0 ? 'Bear' : 'Giant'; return false; });
    expect(log.filter(d => d.kind === 'ctype').map(d => d.pid)).toEqual([0, 1]);
    expect(g.players[0].battlefield.some(c => c.uid === bears.uid)).toBe(true);
    expect(g.players[1].battlefield.some(c => c.uid === giant.uid)).toBe(true);
    expect(g.players[1].battlefield.some(c => c.uid === elf.uid)).toBe(true); // AI 2 and AI 3 chose Elf
  });
});

describe('phase 3c Rise of the Witch-king', () => {
  it('each player sacrifices a creature of their choice; you may return another permanent card', () => {
    const g = setup([0, 1]);
    const sp = hand(g, 0, card('Rise of the Witch-king'));
    const mine1 = put(g, 0, card('Grizzly Bears')); const mine2 = put(g, 0, card('Hill Giant'));
    const theirs1 = put(g, 1, card('Runeclaw Bear')); const theirs2 = put(g, 1, card('Gray Ogre'));
    const ret = gy(g, 0, card('Mind Stone'));
    pool(g, 0, 'BGCC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const log: Dec[] = [];
    run(g, d => {
      log.push(d);
      if (d.kind === 'pick' && d.pid === 0 && d.zone === 'battlefield' && d.cards!.some(c => c.uid === mine1.uid)) return [mine1.uid];
      if (d.kind === 'pick' && d.pid === 1) return [theirs2.uid];
      if (d.kind === 'may') return true;
      if (d.kind === 'pick') return [ret.uid];
      return false;
    });
    expect(log.filter(d => d.kind === 'pick').map(d => d.pid)).toContain(1);
    expect(g.players[0].battlefield.some(c => c.uid === mine1.uid)).toBe(false); expect(g.players[0].battlefield.some(c => c.uid === mine2.uid)).toBe(true);
    expect(g.players[1].battlefield.some(c => c.uid === theirs2.uid)).toBe(false); expect(g.players[1].battlefield.some(c => c.uid === theirs1.uid)).toBe(true);
    expect(g.players[0].battlefield.some(c => c.uid === ret.uid)).toBe(true);
  });
  it('the sacrificed creature is not "another" permanent card', () => {
    const g = setup([0]);
    const sp = hand(g, 0, card('Rise of the Witch-king'));
    const mine = put(g, 0, card('Grizzly Bears'));
    pool(g, 0, 'BGCC');
    castSpell(g, 0, sp.uid, {});
    run(g, d => d.kind === 'may' ? true : d.kind === 'pick' ? [mine.uid] : false);
    expect(g.players[0].graveyard.some(c => c.uid === mine.uid)).toBe(true);
    expect(g.players[0].battlefield.some(c => c.uid === mine.uid)).toBe(false);
  });
});

describe('phase 3c Palantír of Orthanc', () => {
  const endStep = (g: Game) => { let i = 0; while (g.step !== 'end' && i++ < 600) { if (g.decision) answerDecision(g, false as never); else if (g.awaiting === 'attack') declareAttackers(g, g.active, []); else if (g.awaiting === 'block') { const left = defenders(g).filter(d => !g.blockersDone.includes(d)); if (left.length) declareBlockers(g, left[0], []); else if (g.priority != null) pass(g, g.priority); } else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } } };
  it('target opponent declines: you mill X and that player loses life equal to the total mana value', () => {
    const g = setup([0, 1]);
    const pal = put(g, 0, card('Palantír of Orthanc'));
    clearLib(g);
    lib(g, 0, card('Forest')); lib(g, 0, card('Colossal Dreadmaw')); lib(g, 0, card('Hill Giant')); lib(g, 0, card('Shock'));
    endStep(g);
    const handN = g.players[0].hand.length; const life = g.players[1].life;
    const log: Dec[] = [];
    run(g, d => { log.push(d); if (d.kind === 'scry') return { top: d.cards!.map(c => c.uid), away: [] }; if (d.pid === 1 && d.kind === 'may') return false; return false; });
    expect(log.some(d => d.pid === 1 && d.kind === 'may')).toBe(true);
    expect(pal.counters?.influence).toBe(1);
    expect(g.players[0].hand.length).toBe(handN);
    expect(g.players[0].graveyard.length).toBe(1);
    const milled = g.players[0].graveyard[0];
    expect(g.players[1].life).toBe(life - (def(milled).cost.generic + (def(milled).cost.R ?? 0) + (def(milled).cost.G ?? 0)));
  });
  it('target opponent allows the draw', () => {
    const g = setup([0, 1]);
    put(g, 0, card('Palantír of Orthanc'));
    endStep(g);
    const handN = g.players[0].hand.length;
    run(g, d => { if (d.kind === 'scry') return { top: d.cards!.map(c => c.uid), away: [] }; if (d.pid === 1 && d.kind === 'may') return true; return false; });
    expect(g.players[0].hand.length).toBe(handN + 1);
    expect(g.players[0].graveyard.length).toBe(0);
  });
});

describe('phase 3c Seize the Spotlight', () => {
  it('fame gives control of a creature that player controls until end of turn; fortune draws and makes a Treasure', () => {
    const g = setup([0, 1, 2]);
    const sp = hand(g, 0, card('Seize the Spotlight'));
    const a = put(g, 1, card('Hill Giant'));
    put(g, 2, card('Grizzly Bears'));
    pool(g, 0, 'RRRC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const handN = g.players[0].hand.length;
    run(g, d => { if (d.kind === 'color') return d.pid === 1 ? 'Fame' : 'Fortune'; if (d.kind === 'pick') return [a.uid]; return false; });
    expect(g.players[0].battlefield.some(c => c.uid === a.uid)).toBe(true);
    expect(a.tapped).toBe(false);
    expect(g.players[0].hand.length).toBe(handN + 1);
    expect(g.players[0].battlefield.filter(c => nm(c) === 'Treasure').length).toBe(1);
  });
});

describe('phase 3c Gix, Yawgmoth Praetor', () => {
  it('the creature\'s controller may pay 1 life to draw a card', () => {
    const g = setup([0, 1]);
    put(g, 0, card('Gix, Yawgmoth Praetor'));
    const atk = put(g, 1, card('Hill Giant')); atk.sick = false;
    let i = 0; while (!(g.active === 1 && g.step === 'attackers') && i++ < 600) { if (g.decision) answerDecision(g, false as never); else if (g.awaiting === 'attack') declareAttackers(g, g.active, []); else if (g.awaiting === 'block') { const left = defenders(g).filter(d => !g.blockersDone.includes(d)); if (left.length) declareBlockers(g, left[0], []); else if (g.priority != null) pass(g, g.priority); } else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    declareAttackers(g, 1, [{ uid: atk.uid, defender: 2 }]);
    const life = g.players[1].life; const handN = g.players[1].hand.length;
    const log: Dec[] = [];
    let j = 0;
    while (j++ < 600 && g.step !== 'main2') {
      if (g.decision) { const d = g.decision as unknown as Dec; log.push(d); answerDecision(g, (d.pid === 1 && d.kind === 'may') as never); }
      else if (g.awaiting === 'block') { const left = defenders(g).filter(d => !g.blockersDone.includes(d)); if (left.length) declareBlockers(g, left[0], []); else if (g.priority != null) pass(g, g.priority); }
      else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
    }
    expect(log.some(d => d.pid === 1 && d.kind === 'may')).toBe(true);
    expect(g.players[1].life).toBe(life - 1);
    expect(g.players[1].hand.length).toBe(handN + 1);
  });
  it('the activated ability discards X chosen cards and exiles the top X cards of target opponent\'s library for free play', () => {
    const g = setup([0]);
    const gix = put(g, 0, card('Gix, Yawgmoth Praetor'));
    const d1 = hand(g, 0, card('Forest')); const d2 = hand(g, 0, card('Shock')); hand(g, 0, card('Murder'));
    const top = lib(g, 1, card('Lightning Bolt'));
    pool(g, 0, 'BBBCCCC');
    const idx = (def(gix).abilities ?? []).findIndex(a => a.p3cDiscardX);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, gix.uid, idx, { x: 2, discards: [d1.uid, d2.uid], targets: [{ player: 1 }] })).toBe(true);
    expect(g.players[0].graveyard.includes(d1)).toBe(true); expect(g.players[0].graveyard.includes(d2)).toBe(true);
    run(g);
    const ex = g.players[0].exile.find(c => c.uid === top.uid);
    expect(ex).toBeTruthy();
    expect(ex!.playFree).toBe(true); expect(ex!.playBy).toBe(0);
  });
});

describe('phase 3c Phyrexian Obliterator', () => {
  it("the damage source's controller sacrifices that many permanents of their choice", () => {
    const g = setup([0, 1]);
    const obl = put(g, 0, card('Phyrexian Obliterator'));
    const src = put(g, 1, card('Hill Giant'));
    const l1 = put(g, 1, card('Forest')); const l2 = put(g, 1, card('Forest')); put(g, 1, card('Grizzly Bears'));
    dealDamage(g, src.id, src, { card: obl }, 2);
    const log: Dec[] = [];
    run(g, d => { log.push(d); if (d.kind === 'pick') { const f = d.cards!.find(c => c.uid === l1.uid || c.uid === l2.uid); return f ? [f.uid] : [d.cards![0].uid]; } return false; });
    expect(log.filter(d => d.kind === 'pick').every(d => d.pid === 1)).toBe(true);
    expect(log.filter(d => d.kind === 'pick').length).toBe(2);
    expect(g.players[1].battlefield.filter(c => nm(c) === 'Forest').length).toBe(0);
    expect(g.players[1].battlefield.some(c => nm(c) === 'Grizzly Bears')).toBe(true);
  });
});

describe('phase 3c grammar cards: Realms Uncharted, Elemental Teachings, Murmurs from Beyond, Burning-Rune Demon', () => {
  const lands = (g: Game) => { for (const n of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) lib(g, 0, card(n)); };
  const searchLands = (want: string[]) => { let i = 0; return (d: Dec) => {
    if (d.pid === 0 && d.kind === 'pick' && d.zone === 'library') { const c = d.cards!.find(x => nm(x) === want[i]); if (c) { i++; return [c.uid]; } return []; }
    return undefined;
  }; };
  it('Realms Uncharted: an opponent chooses two revealed lands for the graveyard; the rest go to hand', () => {
    const g = setup([0, 1]); clearLib(g); lands(g);
    const sp = hand(g, 0, card('Realms Uncharted')); pool(g, 0, 'GCC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const log: Dec[] = []; const s = searchLands(['Forest', 'Island', 'Mountain', 'Plains']);
    run(g, d => { log.push(d); const r = s(d); if (r) return r; if (d.pid === 1 && d.kind === 'pick') return byName(d.cards!, 'Forest', 'Island'); return d.kind === 'pick' ? [] : false; });
    const opp = log.filter(d => d.pid === 1 && d.kind === 'pick');
    expect(opp.length).toBe(1);
    expect(opp[0].cards!.map(nm).sort()).toEqual(['Forest', 'Island', 'Mountain', 'Plains']);
    expect(inZone(g, 0, 'graveyard')).toEqual(['Forest', 'Island', 'Realms Uncharted']);
    expect(inZone(g, 0, 'hand')).toEqual(['Mountain', 'Plains']);
  });
  it('Elemental Teachings: the lands the opponent did not choose enter the battlefield tapped', () => {
    const g = setup([0, 1]); clearLib(g); lands(g);
    const sp = hand(g, 0, card('Elemental Teachings')); pool(g, 0, 'GCCCC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const s = searchLands(['Forest', 'Island', 'Mountain']);
    run(g, d => { const r = s(d); if (r) return r; if (d.pid === 1 && d.kind === 'pick') return byName(d.cards!, 'Forest', 'Island'); return d.kind === 'pick' ? [] : false; });
    expect(inZone(g, 0, 'graveyard')).toEqual(['Elemental Teachings', 'Forest', 'Island']);
    const bf = g.players[0].battlefield.filter(c => nm(c) === 'Mountain');
    expect(bf.length).toBe(1); expect(bf[0].tapped).toBe(true);
  });
  it('with several opponents, you choose which opponent makes the choice', () => {
    const g = setup([0]); clearLib(g); lands(g);
    const sp = hand(g, 0, card('Realms Uncharted')); pool(g, 0, 'GCC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const log: Dec[] = []; const s = searchLands(['Forest', 'Island', 'Mountain']);
    run(g, d => { log.push(d); const r = s(d); if (r) return r; if (d.kind === 'player') return 2; if (d.pid === 2 && d.kind === 'pick') return byName(d.cards!, 'Forest', 'Island'); return d.kind === 'pick' ? [] : false; });
    expect(log.some(d => d.kind === 'player' && d.pid === 0)).toBe(true);
    expect(inZone(g, 0, 'graveyard')).toEqual(['Forest', 'Island', 'Realms Uncharted']);
    expect(inZone(g, 0, 'hand')).toEqual(['Mountain']);
  });
  it('Murmurs from Beyond: an opponent chooses one of the top three for the graveyard; the rest go to hand', () => {
    const g = setup([0, 1]); clearLib(g);
    lib(g, 0, card('Forest')); lib(g, 0, card('Shock')); lib(g, 0, card('Murder')); lib(g, 0, card('Hill Giant'));
    const sp = hand(g, 0, card('Murmurs from Beyond')); pool(g, 0, 'UCC');
    expect(castSpell(g, 0, sp.uid, {})).toBe(true);
    const log: Dec[] = [];
    run(g, d => { log.push(d); if (d.pid === 1 && d.kind === 'pick') return byName(d.cards!, 'Murder'); return d.kind === 'pick' ? [] : false; });
    const opp = log.filter(d => d.pid === 1 && d.kind === 'pick');
    expect(opp.length).toBe(1);
    expect(opp[0].cards!.map(nm).sort()).toEqual(['Hill Giant', 'Murder', 'Shock']);
    expect(inZone(g, 0, 'graveyard')).toEqual(['Murder', 'Murmurs from Beyond']);
    expect(inZone(g, 0, 'hand')).toEqual(['Hill Giant', 'Shock']);
    expect(inZone(g, 0, 'library')).toEqual(['Forest']);
  });
  it('Burning-Rune Demon: you may search for two cards; an opponent chooses one for your hand, the other goes to the graveyard', () => {
    const g = setup([0, 1]); clearLib(g);
    lib(g, 0, card('Shock')); lib(g, 0, card('Murder')); lib(g, 0, card('Hill Giant'));
    const demon = card('Burning-Rune Demon');
    const c = mk(g, 0, demon); enter(g, c, 0);
    const log: Dec[] = []; let i = 0; const want = ['Shock', 'Murder'];
    run(g, d => {
      log.push(d);
      if (d.kind === 'may' && d.pid === 0) return true;
      if (d.pid === 0 && d.kind === 'pick' && d.zone === 'library') { const x = d.cards!.find(y => nm(y) === want[i]); if (x) { i++; return [x.uid]; } return []; }
      if (d.pid === 1 && d.kind === 'pick') return byName(d.cards!, 'Murder');
      return d.kind === 'pick' ? [] : false;
    });
    expect(log.some(d => d.kind === 'may' && d.pid === 0)).toBe(true);
    expect(inZone(g, 0, 'hand')).toEqual(['Murder']);
    expect(inZone(g, 0, 'graveyard')).toEqual(['Shock']);
  });
  it('Burning-Rune Demon: declining the search finds nothing', () => {
    const g = setup([0, 1]); clearLib(g);
    lib(g, 0, card('Shock')); lib(g, 0, card('Murder'));
    const c = mk(g, 0, card('Burning-Rune Demon')); enter(g, c, 0);
    run(g, d => d.kind === 'may' ? false : d.kind === 'pick' ? [] : false);
    expect(inZone(g, 0, 'hand')).toEqual([]);
    expect(inZone(g, 0, 'library').sort()).toEqual(['Murder', 'Shock']);
  });
});
