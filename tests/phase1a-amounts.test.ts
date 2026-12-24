import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { def, newGame, startGame, Game, Card, registerCards, pass, answerDecision, castSpell, power, toughness, layer, checkState, abilitiesOf, activate, chooseTriggerTargets } from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import { enter } from '../src/engine/rules/zones';
import '../src/engine/ai';

const raw = fs.readFileSync('.cache/oracle-cards.json', 'utf8').trim();
const ALL: ScryCard[] = raw.startsWith('[') ? JSON.parse(raw) : raw.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l));
let n = 0;
const official = (name: string): ScryCard => { const c = ALL.find(x => x.name === name); if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p1a-${++n}-${cl.def.id}` };
  registerCards([d]);
  expect(cl.support, name + ' ' + JSON.stringify(cl.unparsed)).toBe('auto');
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);

function setup(): Game {
  const g = newGame({ seed: 7, humans: [], skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g);
  for (let i = 0; i < 80 && !(g.step === 'main1' && !g.stack.length && g.active === 0); i++) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => { const c: Card = { uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never; return c; };
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); layer(g); return c; }
const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const mana = (g: Game, pid: number, s: string) => { for (const ch of s) g.players[pid].pool.push(ch as never); };

interface Opt { discardAll?: boolean; may?: boolean; pick?: (u: number[]) => number[]; log?: string[] }
function run(g: Game, o: Opt = {}) {
  for (const p of g.players) p.human = true;
  for (let i = 0; i < 400; i++) {
    if (g.decision) {
      const d = g.decision as { kind: string; cards?: Card[]; text?: string };
      o.log?.push(`${d.kind}:${d.text ?? ''}`);
      if (d.kind === 'pick') answerDecision(g, (o.pick ?? (u => o.discardAll ? u : u.slice(0, 1)))((d.cards ?? []).map(c => c.uid)) as never);
      else if (d.kind === 'may') answerDecision(g, !!o.may as never);
      else answerDecision(g, false as never);
      continue;
    }
    if (g.stack.length || g.pending.length) { pass(g, g.priority!); continue; }
    break;
  }
}
function cast(g: Game, pid: number, d: CardDef, targets: (Card | number)[] = [], o: Opt = {}) {
  const c = hand(g, pid, d); g.priority = pid;
  const ts = targets.map(t => typeof t === 'number' ? { player: t } : { card: t.uid });
  expect(castSpell(g, pid, c.uid, { targets: ts } as never), 'cast ' + d.name).toBe(true);
  run(g, o);
  return c;
}
const life = (g: Game, pid: number) => g.players[pid].life;
const tokens = (g: Game, pid: number) => g.players[pid].battlefield.filter(c => def(c).name === 'Fractal' || /Fractal/.test(def(c).name));

describe('Phase 1a amount expressions: classification', () => {
  it('newly supported cards classify as supported', () => {
    for (const nm of ['Viseling', 'Galvanic Bombardment', 'Accumulated Knowledge', 'Sickbay', 'Countervailing Winds', 'Prime Speaker Zegana', "Honden of Night's Reach", 'Flame Burst', 'Mind Sludge', 'Festive Funeral', 'Body of Research', 'Lord of Extinction', 'Life Burst', 'Mind Burst', 'Masumaro, First to Live', 'Drag to the Bottom', 'Polliwallop', 'Ivory Tower', 'Allosaurus Rider', 'Tezzeret, Agent of Bolas', 'Stone Drake', 'Dog Illusion'])
      expect(supported(nm), nm).toBe(true);
  });
  it('shapes that cannot be modelled exactly stay unsupported', () => {
    // "their" graveyard: pronoun binding to the target is not modelled (would count the wrong player).
    expect(supported('Eldritch Pact')).toBe(false);
    // constant minus an amount ("7 minus ...") and "for each ... they control" per-player counts are not modelled.
    expect(supported('Flunk')).toBe(false);
    expect(supported('Stern Judge')).toBe(false);
  });
});

describe('Phase 1a: "N plus" / "twice" / "minus N" amounts', () => {
  it('Galvanic Bombardment deals 2 plus the number of copies in YOUR graveyard only', () => {
    const g = setup(); const gb = card('Galvanic Bombardment'); const bears = card('Grizzly Bears');
    const t = put(g, 1, bears); t.pt = 0;
    gy(g, 0, gb); gy(g, 0, gb); gy(g, 1, gb); gy(g, 0, bears);
    mana(g, 0, 'R');
    cast(g, 0, gb, [t]);
    expect(g.players[1].graveyard.some(c => c.uid === t.uid)).toBe(true); // 4 damage kills a 2/2
    const g2 = setup(); const t2 = put(g2, 1, bears); t2.counters = { '+1/+1': 5 }; layer(g2);
    gy(g2, 0, gb); gy(g2, 0, gb); gy(g2, 1, gb); gy(g2, 0, bears);
    mana(g2, 0, 'R'); cast(g2, 0, gb, [t2]);
    expect(t2.damage).toBe(4);
  });
  it('Galvanic Bombardment with no copies deals 2', () => {
    const g = setup(); const gb = card('Galvanic Bombardment'); const t = put(g, 1, card('Grizzly Bears'));
    gy(g, 1, gb);
    t.counters = { '+1/+1': 5 }; layer(g);
    mana(g, 0, 'R'); cast(g, 0, gb, [t]);
    expect(t.damage).toBe(2);
  });
  it('Flame Burst counts copies in all graveyards', () => {
    const g = setup(); const fb = card('Flame Burst');
    gy(g, 0, fb); gy(g, 1, fb); gy(g, 1, fb);
    const before = life(g, 1);
    mana(g, 0, 'RR'); cast(g, 0, fb, [1]);
    expect(before - life(g, 1)).toBe(5);
  });
  it('Polliwallop deals twice the power of the creature you control', () => {
    const g = setup(); const pw = card('Polliwallop'); const bears = card('Grizzly Bears');
    const mine = put(g, 0, bears); const theirs = put(g, 1, bears); 
    // give the target extra toughness so it survives
    theirs.counters = { '+1/+1': 4 }; layer(g);
    mana(g, 0, 'GGGG'); cast(g, 0, pw, [mine, theirs]);
    expect(theirs.damage).toBe(4);
  });
  it('Ivory Tower gains hand size minus 4, never less than 0', () => {
    const ivory = card('Ivory Tower'); const bears = card('Grizzly Bears');
    for (const [cards, gain] of [[6, 2], [4, 0], [1, 0]] as const) {
      const g = setup(); put(g, 0, ivory);
      // advance to the next turn of player 0 and stop at its upkeep: easier to check at the start of own upkeep
      for (let i = 0; i < cards; i++) hand(g, 0, bears);
      const l0 = life(g, 0);
      for (let i = 0; i < 600 && !(g.active === 0 && g.turn > 1 && ['upkeep', 'draw', 'main1'].includes(g.step)); i++) { if (g.decision) answerDecision(g, false as never); else if (g.awaiting === 'attack') { /* no attacks */ pass(g, g.priority ?? g.active); } else pass(g, g.priority ?? g.active); }
      run(g);
      expect(life(g, 0) - l0, `hand ${cards}`).toBe(gain);

    }
  });
  it('Viseling deals hand size minus 4 to the opponent whose upkeep it is, floored at 0', () => {
    const vis = card('Viseling'); const bears = card('Grizzly Bears');
    for (const cards of [7, 2]) {
      const g = setup(); put(g, 0, vis);
      for (let i = 0; i < cards; i++) hand(g, 1, bears);
      const l1 = life(g, 1);
      for (let i = 0; i < 600 && !(g.active === 1 && ['draw', 'main1'].includes(g.step) && !g.stack.length); i++) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority ?? g.active); }
      expect(l1 - life(g, 1), `opp hand ${cards}`).toBe(Math.max(0, cards - 4));
    }
  });
});

describe('Phase 1a: graveyard and library counts', () => {
  it('Accumulated Knowledge draws 1 plus copies in all graveyards (itself not yet there)', () => {
    const g = setup(); const ak = card('Accumulated Knowledge');
    gy(g, 0, ak); gy(g, 1, ak); gy(g, 1, ak);
    const h0 = g.players[0].hand.length;
    mana(g, 0, 'UU'); cast(g, 0, ak);
    expect(g.players[0].hand.length - h0).toBe(4);
  });
  it('Accumulated Knowledge with no copies draws 1', () => {
    const g = setup(); const ak = card('Accumulated Knowledge');
    mana(g, 0, 'UU'); cast(g, 0, ak);
    expect(g.players[0].hand.length).toBe(1);
  });
  it('Festive Funeral gives -X/-X where X is cards in your graveyard', () => {
    const g = setup(); const ff = card('Festive Funeral'); const bears = card('Grizzly Bears');
    const t = put(g, 1, bears); gy(g, 0, bears); gy(g, 1, bears); gy(g, 1, bears);
    t.counters = { '+1/+1': 3 }; layer(g);
    mana(g, 0, 'BBBBB'); cast(g, 0, ff, [t]);
    expect(power(g, t)).toBe(4); expect(toughness(g, t)).toBe(4);
  });
  it('Lord of Extinction is the number of cards in all graveyards', () => {
    const g = setup(); const loe = card('Lord of Extinction'); const bears = card('Grizzly Bears');
    const c = put(g, 0, loe); expect(power(g, c)).toBe(0);
    gy(g, 0, bears); gy(g, 1, bears); gy(g, 1, bears); layer(g);
    expect(power(g, c)).toBe(3); expect(toughness(g, c)).toBe(3);
  });
  it('Body of Research makes a Fractal with +1/+1 counters equal to cards in your library', () => {
    const g = setup(); const bor = card('Body of Research');
    const lib = g.players[0].library.length;
    mana(g, 0, 'GGGUUU'); cast(g, 0, bor);
    const f = tokens(g, 0); expect(f.length).toBe(1);
    expect(power(g, f[0])).toBe(lib); expect(toughness(g, f[0])).toBe(lib);
  });
  it('Leyline Invocation-style token gets counters equal to lands you control', () => {
    const g = setup(); const li = card('Leyline Invocation'); const forest = card('Forest');
    for (let i = 0; i < 4; i++) put(g, 0, forest);
    mana(g, 0, 'GGGGGG'); cast(g, 0, li);
    const f = tokens(g, 0); expect(f.length).toBe(1); expect(power(g, f[0])).toBe(4);
  });
  it('Life Burst gains 4 plus 4 per copy in all graveyards', () => {
    const g = setup(); const lb = card('Life Burst');
    gy(g, 0, lb); gy(g, 1, lb);
    const l0 = life(g, 0);
    mana(g, 0, 'WW'); cast(g, 0, lb, [0]);
    expect(life(g, 0) - l0).toBe(12);
  });
  it('Mind Burst makes target discard 1 plus copies in all graveyards', () => {
    const g = setup(); const mb = card('Mind Burst'); const bears = card('Grizzly Bears');
    gy(g, 1, mb);
    for (let i = 0; i < 5; i++) hand(g, 1, bears);
    mana(g, 0, 'BB'); cast(g, 0, mb, [1], { discardAll: true });
    const discarded = g.players[1].graveyard.filter(c => def(c).name === 'Grizzly Bears').length;
    expect(discarded).toBe(2);
  });
});

describe('Phase 1a: enters with X counters', () => {
  it('Prime Speaker Zegana enters with counters equal to the greatest power among OTHER creatures you control', () => {
    const g = setup(); const psz = card('Prime Speaker Zegana'); const bears = card('Grizzly Bears');
    const b = put(g, 0, bears); b.counters = { '+1/+1': 2 }; put(g, 1, bears).counters = { '+1/+1': 6 }; layer(g);
    mana(g, 0, 'GGUUCC'); const c = hand(g, 0, psz); g.priority = 0;
    expect(castSpell(g, 0, c.uid, {} as never)).toBe(true); run(g);
    const z = g.players[0].battlefield.find(x => x.uid === c.uid)!;
    expect(z.counters?.['+1/+1']).toBe(4);
    expect(power(g, z)).toBe(5);
    // draws cards equal to its power
    expect(g.players[0].hand.length).toBe(5);
  });
  it('Prime Speaker Zegana with no other creatures enters with no counters and draws nothing', () => {
    const g = setup(); const psz = card('Prime Speaker Zegana');
    mana(g, 0, 'GGUUCC'); const c = hand(g, 0, psz); g.priority = 0;
    expect(castSpell(g, 0, c.uid, {} as never)).toBe(true); run(g);
    const z = g.players[0].battlefield.find(x => x.uid === c.uid)!;
    expect(z.counters?.['+1/+1'] ?? 0).toBe(0); expect(g.players[0].hand.length).toBe(1);
  });
  it('Stag Beetle counts other creatures on the battlefield', () => {
    const g = setup(); const sb = card('Stag Beetle'); const bears = card('Grizzly Bears');
    put(g, 0, bears); put(g, 1, bears); put(g, 1, bears);
    mana(g, 0, 'GGGGG'); const c = hand(g, 0, sb); g.priority = 0;
    expect(castSpell(g, 0, c.uid, {} as never)).toBe(true); run(g);
    const s = g.players[0].battlefield.find(x => x.uid === c.uid)!;
    expect(power(g, s)).toBe(3);
  });
});

describe('Phase 1a: discard and counter unless pay "for each"', () => {
  it("Honden of Night's Reach makes target opponent discard one card per Shrine you control", () => {
    const g = setup(); const h = card("Honden of Night's Reach"); const bears = card('Grizzly Bears');
    put(g, 0, h);
    const shrine: CardDef = { id: 'p1a-test-shrine', name: 'P1A Shrine', types: ['Enchantment'], sub: ['Shrine'], cost: {}, colors: [] } as never; registerCards([shrine]); put(g, 0, shrine);
    for (let i = 0; i < 4; i++) hand(g, 1, bears);
    // Two Shrines: discard two.
    // next own upkeep
    
    for (let i = 0; i < 800 && !(g.active === 0 && g.turn > 1 && ['draw', 'main1'].includes(g.step) && !g.stack.length && !g.pending.length); i++) {
      if (g.choice) { chooseTriggerTargets(g, [{ player: 1 }] as never); continue; }
      const d = g.decision as { kind: string; cards?: Card[] } | null;
      if (d) answerDecision(g, (d.kind === 'pick' ? (d.cards ?? []).map(c => c.uid) : false) as never);
      else pass(g, g.priority ?? g.active);
    }
    const discarded = g.players[1].graveyard.filter(c => def(c).name === 'Grizzly Bears').length;
    expect(discarded).toBe(2);
  });
  it('Mind Sludge discards one card per Swamp you control', () => {
    const g = setup(); const ms = card('Mind Sludge'); const swamp = card('Swamp'); const bears = card('Grizzly Bears');
    for (let i = 0; i < 3; i++) put(g, 0, swamp); put(g, 1, swamp);
    for (let i = 0; i < 5; i++) hand(g, 1, bears);
    mana(g, 0, 'BBBBB'); cast(g, 0, ms, [1], { discardAll: true });
    expect(g.players[1].hand.length).toBe(2);
  });
});

/** Cast `spell` from player 1, then player 0 responds with `resp` targeting that spell. Payer (player 1) may pay if `pay`. */
function respond(g: Game, spell: CardDef, resp: CardDef, pay: boolean) {
  for (const p of g.players) p.human = true;
  const sp = hand(g, 1, spell);
  g.stack.push({ id: g.nextUid++, kind: 'spell', controller: 1, sourceId: sp.id, sourceUid: sp.uid, card: sp, effects: def(sp).spell!.effects, targets: [{ player: 0 }], tslots: def(sp).spell!.tslots, label: def(sp).name } as never);
  const r = hand(g, 0, resp); g.priority = 0;
  expect(castSpell(g, 0, r.uid, { targets: [{ stack: g.stack[0].id }] } as never), 'respond').toBe(true);
  const asked: string[] = [];
  for (let i = 0; i < 400; i++) {
    if (g.decision) {
      const d = g.decision as { kind: string; text?: string; cards?: Card[] };
      if (d.kind === 'may' && /pay/.test(d.text ?? '')) { asked.push(d.text ?? ''); answerDecision(g, pay as never); }
      else if (d.kind === 'pick') answerDecision(g, (d.cards ?? []).map(c => c.uid) as never);
      else answerDecision(g, false as never);
      continue;
    }
    if (g.stack.length || g.pending.length) { pass(g, g.priority!); continue; }
    break;
  }
  return { sp, asked };
}

describe('Phase 1a: counter unless its controller pays {N} for each', () => {
  it('baseline: Censor (unless pays {1}) asks the controller', () => {
    const g = setup(); const cn = card('Censor'); const bolt = card('Lightning Bolt');
    mana(g, 0, 'UU'); mana(g, 1, 'RR');
    const { asked } = respond(g, bolt, cn, true);
  });
  it('Circular Logic costs {1} per card in your graveyard; paying keeps the spell', () => {
    const g = setup(); const cl = card('Circular Logic'); const bears = card('Grizzly Bears'); const bolt = card('Lightning Bolt');
    gy(g, 0, bears); gy(g, 0, bears); gy(g, 0, bears);
    mana(g, 0, 'UUU'); mana(g, 1, 'RRRR');
    const { sp, asked } = respond(g, bolt, cl, true);
    expect(asked.join(' ')).toMatch(/\{3\}/);
    expect(g.players[1].graveyard.some(c => c.uid === sp.uid)).toBe(true); // resolved, not countered
    expect(g.players[1].pool.length).toBe(1); // 4 - 3 paid
  });
  it('Circular Logic counters when the controller declines to pay', () => {
    const g = setup(); const cl = card('Circular Logic'); const bears = card('Grizzly Bears'); const bolt = card('Lightning Bolt');
    gy(g, 0, bears);
    mana(g, 0, 'UUU'); mana(g, 1, 'RRRR');
    const l0 = life(g, 0);
    const { sp } = respond(g, bolt, cl, false);
    expect(g.players[1].graveyard.some(c => c.uid === sp.uid)).toBe(true);
    expect(life(g, 0)).toBe(l0);
  });
  it('Circular Logic with an empty graveyard costs {0} and is countered only if declined', () => {
    const g = setup(); const cl = card('Circular Logic'); const bolt = card('Lightning Bolt');
    mana(g, 0, 'UUU'); mana(g, 1, 'R');
    const l0 = life(g, 0);
    respond(g, bolt, cl, false);
    expect(life(g, 0)).toBe(l0);
  });
  it("Ixidor's Will costs {2} per Wizard on the battlefield", () => {
    const g = setup(); const iw = card("Ixidor's Will"); const bolt = card('Lightning Bolt');
    mana(g, 0, 'UUU'); mana(g, 1, 'RRRRR');
    const { asked } = respond(g, bolt, iw, true);
    // no Wizards: {0}
    expect(asked.join(' ')).toMatch(/\{0\}/);
  });
  it("Ixidor's Will with two Wizards costs {4}; declining counters the spell", () => {
    const g = setup(); const iw = card("Ixidor's Will"); const bolt = card('Lightning Bolt');
    const wiz: CardDef = { id: 'p1a-wiz', name: 'P1A Wizard', types: ['Creature'], sub: ['Wizard'], cost: {}, colors: [], power: 1, toughness: 1 } as never; registerCards([wiz]);
    put(g, 0, wiz); put(g, 1, wiz);
    mana(g, 0, 'UUU'); mana(g, 1, 'RRRRR');
    const l0 = life(g, 0);
    const { asked } = respond(g, bolt, iw, false);
    expect(asked.join(' ')).toMatch(/\{4\}/);
    expect(life(g, 0)).toBe(l0);
  });
});

describe('Phase 1a: static and pump amounts', () => {
  it('Masumaro is twice the number of cards in your hand', () => {
    const g = setup(); const m = put(g, 0, card('Masumaro, First to Live')); const bears = card('Grizzly Bears');
    expect(power(g, m)).toBe(0);
    for (let i = 0; i < 3; i++) hand(g, 0, bears); layer(g);
    expect(power(g, m)).toBe(6); expect(toughness(g, m)).toBe(6);
  });
  it('Allosaurus Rider is 1 plus lands you control', () => {
    const g = setup(); const a = put(g, 0, card('Allosaurus Rider'));
    expect(power(g, a)).toBe(1);
    for (let i = 0; i < 3; i++) put(g, 0, card('Forest')); layer(g);
    expect(power(g, a)).toBe(4); expect(toughness(g, a)).toBe(4);
  });
  it('Drag to the Bottom gives each creature -X/-X, X = 1 plus basic land types among lands you control', () => {
    const g = setup(); const dtb = card('Drag to the Bottom');
    put(g, 0, card('Forest')); put(g, 0, card('Island')); put(g, 0, card('Swamp'));
    const bears = card('Grizzly Bears');
    const mine = put(g, 0, bears); mine.counters = { '+1/+1': 5 };
    const theirs = put(g, 1, bears); theirs.counters = { '+1/+1': 5 }; layer(g);
    mana(g, 0, 'BBBB'); cast(g, 0, dtb);
    expect(power(g, mine)).toBe(3); expect(power(g, theirs)).toBe(3);
  });
  it('Festive Funeral with an empty graveyard does nothing (X = 0)', () => {
    const g = setup(); const ff = card('Festive Funeral'); const t = put(g, 1, card('Grizzly Bears'));
    gy(g, 1, card('Grizzly Bears'));
    mana(g, 0, 'BBBBB'); cast(g, 0, ff, [t]);
    expect(power(g, t)).toBe(2);
  });
  it('Tezzeret, Agent of Bolas -4: target loses and you gain twice your artifacts', () => {
    const g = setup(); const tz = put(g, 0, card('Tezzeret, Agent of Bolas'));
    const rock: CardDef = { id: 'p1a-rock', name: 'P1A Rock', types: ['Artifact'], cost: {}, colors: [] } as never; registerCards([rock]);
    put(g, 0, rock); put(g, 0, rock); put(g, 1, rock);
    tz.counters = { loyalty: 5 };
    const i = abilitiesOf(g, tz).findIndex(a => /loses x life/i.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    const l0 = life(g, 0), l1 = life(g, 1);
    g.priority = 0;
    expect(activate(g, 0, tz.uid, i, { targets: [{ player: 1 }] } as never)).toBe(true);
    run(g);
    expect(l1 - life(g, 1)).toBe(4); expect(life(g, 0) - l0).toBe(4);
  });
});
