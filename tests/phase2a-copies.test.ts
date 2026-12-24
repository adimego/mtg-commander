import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase2a.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  layer, newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, abilitiesOf, activate, canActivate, power,
} from '../src/engine/engine';
import type { CardDef, Decision } from '../src/engine/engine';
import { enter } from '../src/engine/rules/zones';
import '../src/engine/ai';

const ALL = Object.values(fixture) as unknown as ScryCard[];
let n = 0;
const official = (name: string): ScryCard => { const c = ALL.find(x => x.name === name); if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p2a-${++n}-${cl.def.id}` };
  registerCards([d]);
  if (d.back) registerCards([{ ...d.back }]);
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);

function setup(humans: number[] = []): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
function fillMana(g: Game, pid = 0, k = 12) { for (let i = 0; i < k; i++) g.players[pid].pool.push('W', 'U', 'B', 'R', 'G', 'C'); }
const spellOnStack = (g: Game, c: Card) => g.stack.find(s => s.kind === 'spell' && s.card?.uid === c.uid);
const copiesOf = (g: Game, name: string) => g.stack.filter(s => s.card?.isCopy && def(s.card).name === name);

interface Opt { may?: boolean | ((t: string) => boolean); pick?: (cards: Card[], text: string) => number[]; player?: number; log?: string[]; stopWhen?: () => boolean }
function resolve(g: Game, o: Opt = {}) {
  let i = 0;
  while ((g.stack.length || g.decision || g.pending.length || g.choice) && i++ < 300) {
    if (o.stopWhen?.()) return;
    if (g.choice) { throw new Error('unexpected trigger target choice: ' + JSON.stringify(g.choice).slice(0, 200)); }
    const d = g.decision as Decision | null;
    if (d) {
      o.log?.push(`${d.kind}:${(d as { text?: string }).text ?? ''}`);
      if (d.kind === 'may') answerDecision(g, (typeof o.may === 'function' ? o.may((d as { text?: string }).text ?? '') : o.may !== undefined ? !!o.may : false) as never);
      else if (d.kind === 'pick') answerDecision(g, (o.pick ?? (cs => cs.slice(0, Math.max((d as { min: number }).min, 1)).map(c => c.uid)))((d as { cards: Card[] }).cards, (d as { text?: string }).text ?? '') as never);
      else if (d.kind === 'player') answerDecision(g, (o.player ?? (d as { players: number[] }).players[0]) as never);
      else answerDecision(g, false as never);
    } else if (g.priority != null) pass(g, g.priority);
    else flushTriggers(g);
  }
}

describe('Phase 2a: unified spell-copy pipeline', () => {
  it('newly unlocked cards are supported', () => {
    for (const nm of ['Twinning Staff', 'Kitsa, Otterball Elite', 'Double Vision', 'Archmage of Echoes', 'Increasing Vengeance', 'Expansion // Explosion', 'Drafna, Founder of Lat-Nam', 'Stella Lee, Wild Card',
      'Loan Shark', 'Effortless Master', 'Greenhilt Trainee', 'Bloodshot Trainee', 'Brightspear Zealot', 'Xerex Strobe-Knight', 'Aquatic Alchemist // Bubble Up', 'Paul Atreides, Ducal Heir'])
      expect(supported(nm), nm).toBe(true);
  });

  it('Reverberate copies a spell once when nobody controls Twinning Staff', () => {
    const g = setup([]);
    const bolt = hand(g, 0, card('Lightning Bolt'));
    const rev = hand(g, 0, card('Reverberate'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    castSpell(g, 0, rev.uid, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 6);
  });

  it('Twinning Staff adds one extra copy per copying event (Reverberate: original + copy + staff copy)', () => {
    const g = setup([]);
    put(g, 0, card('Twinning Staff'));
    const bolt = hand(g, 0, card('Lightning Bolt'));
    const rev = hand(g, 0, card('Reverberate'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    castSpell(g, 0, rev.uid, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 9);
  });

  it('two Twinning Staffs each add one extra copy', () => {
    const g = setup([]);
    put(g, 0, card('Twinning Staff')); put(g, 0, card('Twinning Staff'));
    const bolt = hand(g, 0, card('Lightning Bolt'));
    const rev = hand(g, 0, card('Reverberate'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    castSpell(g, 0, rev.uid, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 12);
  });

  it("an opponent's Twinning Staff does not add copies when you copy a spell", () => {
    const g = setup([]);
    put(g, 1, card('Twinning Staff'));
    const bolt = hand(g, 0, card('Lightning Bolt'));
    const rev = hand(g, 0, card('Reverberate'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    castSpell(g, 0, rev.uid, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 6);
  });

  it('Twinning Staff: storm copies are one copying event, so one extra copy (Grapeshot after one spell)', () => {
    const g = setup([]);
    put(g, 0, card('Twinning Staff'));
    const div = hand(g, 0, card('Divination'));
    const grape = hand(g, 0, card('Grapeshot'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, div.uid, {} as never);
    resolve(g);
    castSpell(g, 0, grape.uid, { targets: [{ player: 1 }] } as never);
    resolve(g);
    // original + 1 storm copy + 1 staff copy
    expect(g.players[1].life).toBe(l1 - 3);
  });

  it('Twinning Staff extra copy may get new targets (human)', () => {
    const g = setup([0]);
    put(g, 0, card('Twinning Staff'));
    const bolt = hand(g, 0, card('Lightning Bolt'));
    const rev = hand(g, 0, card('Reverberate'));
    fillMana(g);
    const l1 = g.players[1].life, l2 = g.players[2].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    castSpell(g, 0, rev.uid, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never);
    const log: string[] = [];
    resolve(g, { log, may: () => true, player: 2 });
    expect(log.filter(l => l.startsWith('may:')).length).toBe(1);
    expect(g.players[1].life + g.players[2].life).toBe(l1 + l2 - 9);
    expect(g.players[2].life).toBeLessThan(l2);
  });

  it('Swarm Intelligence now offers new targets for its copy', () => {
    const g = setup([0]);
    put(g, 0, card('Swarm Intelligence'));
    const bolt = hand(g, 0, card('Lightning Bolt'));
    fillMana(g);
    const l1 = g.players[1].life, l2 = g.players[2].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    resolve(g, { may: () => true, player: 2 });
    expect(g.players[1].life).toBe(l1 - 3);
    expect(g.players[2].life).toBe(l2 - 3);
  });

  it('Swarm Intelligence + Twinning Staff: the copy trigger is one event, staff adds one copy', () => {
    const g = setup([]);
    put(g, 0, card('Swarm Intelligence'));
    put(g, 0, card('Twinning Staff'));
    const bolt = hand(g, 0, card('Lightning Bolt'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    resolve(g, { may: t => !/new targets/i.test(t) });
    expect(g.players[1].life).toBe(l1 - 9);
  });

  it('Double Down (no new-target sentence) still copies an outlaw spell once', () => {
    const g = setup([]);
    put(g, 0, card('Twinning Staff'));
    const dd = put(g, 0, card('Double Down'));
    expect(dd).toBeTruthy();
    expect(def(dd).triggers?.[0].effects?.[0]).toMatchObject({ kind: 'copySame' });
  });
});

describe('Phase 2a: copy-spell grammar unlocks', () => {
  it('Double Vision copies only the first instant or sorcery spell each turn, with new targets', () => {
    const g = setup([0]);
    put(g, 0, card('Double Vision'));
    const b1 = hand(g, 0, card('Lightning Bolt'));
    const b2 = hand(g, 0, card('Lightning Bolt'));
    fillMana(g);
    const l1 = g.players[1].life, l2 = g.players[2].life;
    castSpell(g, 0, b1.uid, { targets: [{ player: 1 }] } as never);
    resolve(g, { may: () => true, player: 2 });
    expect(g.players[1].life).toBe(l1 - 3);
    expect(g.players[2].life).toBe(l2 - 3);
    castSpell(g, 0, b2.uid, { targets: [{ player: 1 }] } as never);
    resolve(g, { may: () => true, player: 2 });
    expect(g.players[1].life).toBe(l1 - 6);
    expect(g.players[2].life).toBe(l2 - 3);
  });

  it('Double Vision counts a sorcery before an instant as the first instant or sorcery spell', () => {
    const g = setup([]);
    put(g, 0, card('Double Vision'));
    const dv = hand(g, 0, card('Divination'));
    const b1 = hand(g, 0, card('Lightning Bolt'));
    fillMana(g);
    const h0 = g.players[0].hand.length;
    castSpell(g, 0, dv.uid, {} as never);
    resolve(g);
    // Divination + its copy: four cards drawn (hand count excludes the cast Divination).
    expect(g.players[0].hand.length).toBe(h0 - 1 + 4);
    const l1 = g.players[1].life;
    castSpell(g, 0, b1.uid, { targets: [{ player: 1 }] } as never);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 3);
  });

  it('Double Vision + Twinning Staff: the triggered copy plus one staff copy', () => {
    const g = setup([]);
    put(g, 0, card('Double Vision'));
    put(g, 0, card('Twinning Staff'));
    const b1 = hand(g, 0, card('Lightning Bolt'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, b1.uid, { targets: [{ player: 1 }] } as never);
    resolve(g, { may: () => false });
    expect(g.players[1].life).toBe(l1 - 9);
  });

  it('Increasing Vengeance copies once from hand and twice when cast with flashback', () => {
    const g = setup([]);
    const bolt = hand(g, 0, card('Lightning Bolt'));
    const iv = hand(g, 0, card('Increasing Vengeance'));
    fillMana(g);
    let l1 = g.players[1].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    castSpell(g, 0, iv.uid, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 6);

    const g2 = setup([]);
    const bolt2 = hand(g2, 0, card('Lightning Bolt'));
    const iv2 = gy(g2, 0, card('Increasing Vengeance'));
    fillMana(g2, 0, 16);
    l1 = g2.players[1].life;
    castSpell(g2, 0, bolt2.uid, { targets: [{ player: 1 }] } as never);
    expect(castSpell(g2, 0, iv2.uid, { flashback: true, targets: [{ stack: spellOnStack(g2, bolt2)!.id }] } as never)).toBe(true);
    resolve(g2);
    expect(g2.players[1].life).toBe(l1 - 9);
  });

  it('Expansion copies an instant or sorcery spell with mana value 4 or less but cannot target a bigger one', () => {
    const g = setup([]);
    const bolt = hand(g, 0, card('Lightning Bolt'));
    const exp = hand(g, 0, card('Expansion // Explosion'));
    fillMana(g);
    const l1 = g.players[1].life;
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    expect(castSpell(g, 0, exp.uid, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never)).toBe(true);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 6);

    const g2 = setup([]);
    put(g2, 0, card('Swarm Intelligence'));
    const big = hand(g2, 0, card('Swarm Intelligence'));
    void big;
    const exp2 = hand(g2, 0, card('Expansion // Explosion'));
    const si = hand(g2, 0, card('Swarm Intelligence'));
    fillMana(g2, 0, 20);
    castSpell(g2, 0, si.uid, {} as never);
    const it = spellOnStack(g2, si)!;
    expect(it).toBeTruthy();
    expect(castSpell(g2, 0, exp2.uid, { targets: [{ stack: it.id }] } as never)).toBe(false);
  });

  it('Drafna copies an artifact spell you control, and the copy becomes a token', () => {
    const g = setup([]);
    const dr = put(g, 0, card('Drafna, Founder of Lat-Nam'));
    dr.sick = false;
    const ring = hand(g, 0, card('Sol Ring'));
    fillMana(g);
    castSpell(g, 0, ring.uid, {} as never);
    const i = abilitiesOf(g, dr).findIndex(a => /Copy target artifact spell/.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, dr.uid, i, { targets: [{ stack: spellOnStack(g, ring)!.id }] } as never)).toBe(true);
    resolve(g);
    const rings = g.players[0].battlefield.filter(c => def(c).name === 'Sol Ring');
    expect(rings.length).toBe(2);
    expect(rings.filter(c => c.isCopy || c.token).length).toBe(1);
  });

  it("Kitsa's copy ability needs power 3 or greater", () => {
    const g = setup([]);
    const k = put(g, 0, card('Kitsa, Otterball Elite'));
    k.sick = false;
    const bolt = hand(g, 0, card('Lightning Bolt'));
    fillMana(g);
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    const i = abilitiesOf(g, k).findIndex(a => /Copy target instant or sorcery spell/.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(power(g, k)).toBe(1);
    expect(canActivate(g, 0, k, i)).toBe(false);
    k.pp = 2;
    expect(power(g, k)).toBe(3);
    expect(canActivate(g, 0, k, i)).toBe(true);
    const l1 = g.players[1].life;
    expect(activate(g, 0, k.uid, i, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never)).toBe(true);
    resolve(g);
    expect(g.players[1].life).toBe(l1 - 6);
  });

  it("Stella Lee's copy ability needs three spells cast this turn", () => {
    const g = setup([]);
    const st = put(g, 0, card('Stella Lee, Wild Card'));
    st.sick = false;
    fillMana(g, 0, 20);
    const bolt = hand(g, 0, card('Lightning Bolt'));
    castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never);
    const i = abilitiesOf(g, st).findIndex(a => /Copy target instant or sorcery spell/.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(canActivate(g, 0, st, i)).toBe(false);
    for (let k = 0; k < 2; k++) { const s = hand(g, 0, card('Shock')); castSpell(g, 0, s.uid, { targets: [{ player: 2 }] } as never); }
    expect(g.players[0].spells?.n).toBe(3);
    expect(canActivate(g, 0, st, i)).toBe(true);
    const l1 = g.players[1].life;
    expect(activate(g, 0, st.uid, i, { targets: [{ stack: spellOnStack(g, bolt)!.id }] } as never)).toBe(true);
    resolve(g);
    // the bolt and its copy
    expect(g.players[1].life).toBe(l1 - 6);
  });

  it('Archmage of Echoes copies a Wizard permanent spell and the copy becomes a token; non-Wizard creatures are not copied', () => {
    const g = setup([]);
    put(g, 0, card('Archmage of Echoes'));
    const wiz = hand(g, 0, card('Fugitive Wizard'));
    const bears = hand(g, 0, card('Grizzly Bears'));
    fillMana(g);
    castSpell(g, 0, wiz.uid, {} as never);
    resolve(g);
    const wizards = g.players[0].battlefield.filter(c => def(c).name === 'Fugitive Wizard');
    expect(wizards.length).toBe(2);
    expect(wizards.filter(c => c.token).length).toBe(1);
    castSpell(g, 0, bears.uid, {} as never);
    resolve(g);
    expect(g.players[0].battlefield.filter(c => def(c).name === 'Grizzly Bears').length).toBe(1);
  });

  it('Archmage of Echoes + Twinning Staff: the token copy plus one extra token copy', () => {
    const g = setup([]);
    put(g, 0, card('Archmage of Echoes'));
    put(g, 0, card('Twinning Staff'));
    const wiz = hand(g, 0, card('Fugitive Wizard'));
    fillMana(g);
    castSpell(g, 0, wiz.uid, {} as never);
    resolve(g, { may: () => false });
    const wizards = g.players[0].battlefield.filter(c => def(c).name === 'Fugitive Wizard');
    expect(wizards.length).toBe(3);
    expect(wizards.filter(c => c.token).length).toBe(2);
  });
});

describe('Phase 2a: conditions unlocked alongside the copy grammar', () => {
  it("Bloodshot Trainee deals damage only while its power is 4 or greater", () => {
    const g = setup([]);
    const bt = put(g, 0, card('Bloodshot Trainee'));
    bt.sick = false;
    const foe = put(g, 1, card('Grizzly Bears'));
    const i = abilitiesOf(g, bt).findIndex(a => /deals 4 damage/.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(canActivate(g, 0, bt, i)).toBe(false);
    bt.pp = 2;
    expect(canActivate(g, 0, bt, i)).toBe(true);
    expect(activate(g, 0, bt.uid, i, { targets: [{ card: foe.uid }] } as never)).toBe(true);
    resolve(g);
    expect(findCard(g, foe.uid)).toBeUndefined();
  });

  it("Brightspear Zealot gets +2/+0 once you've cast two spells this turn", () => {
    const g = setup([]);
    const bz = put(g, 0, card('Brightspear Zealot'));
    fillMana(g);
    /* layer imported */
    layer(g);
    expect(power(g, bz)).toBe(2);
    for (let k = 0; k < 2; k++) { const s = hand(g, 0, card('Shock')); castSpell(g, 0, s.uid, { targets: [{ player: 2 }] } as never); resolve(g); }
    layer(g);
    expect(power(g, bz)).toBe(4);
  });
});
