import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase3a.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, checkState, power, declareAttackers, declareBlockers, defenders, flipFace,
  canCast, validSlot,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import { enter } from '../src/engine/rules/zones';
import '../src/engine/ai';

const ALL = fixture as unknown as Record<string, ScryCard>;
let n = 0;
const official = (name: string): ScryCard => { const c = ALL[name]; if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p3a-${++n}-${cl.def.id}` };
  registerCards([d]);
  if (d.back) registerCards([{ ...d.back }]);
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);

function setup(humans: number[] = []): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true } as never);
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false as never); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.graveyard = []; p.battlefield = []; p.pool = []; p.exile = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const pool = (g: Game, pid: number, s: string) => { for (const ch of s) g.players[pid].pool.push(ch as never); };
type Opt = { pick?: number[]; may?: boolean; color?: string };
const run = (g: Game, o: Opt = {}, max = 400) => {
  let i = 0;
  while (i++ < max) {
    flushTriggers(g); checkState(g);
    if (g.choice) break;
    if (g.decision) {
      const d = g.decision as { kind: string; cards?: Card[] };
      if (d.kind === 'may') answerDecision(g, (o.may ?? true) as never);
      else if (d.kind === 'color' && o.color) answerDecision(g, o.color as never);
      else if (d.kind === 'pick') { const ids = (d.cards ?? []).map(c => c.uid); answerDecision(g, (o.pick ?? ids.slice(0, 1)) as never); }
      else if (d.kind === 'order') answerDecision(g, ((d as unknown as { items?: unknown[] }).items ?? []).map((_, k) => k) as never);
      else answerDecision(g, undefined as never);
      continue;
    }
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

const GAINS = ['March of Swirling Mist', 'March of Otherworldly Light', 'March of Wretched Sorrow', 'Defiler of Vigor', 'Defiler of Dreams', 'Defiler of Instinct', 'Defiler of Faith', 'Defiler of Flesh', "K'rrik, Son of Yawgmoth", "Norn's Annex", 'Baird, Steward of Argive', 'Archon of Absolution', 'Siege Behemoth', 'Indomitable Might'];

describe('phase 3a coverage', () => {
  it('every newly unlocked card classifies as fully supported', () => {
    for (const nm of GAINS) expect(supported(nm), nm).toBe(true);
  });
});

describe('phase 3a March cycle pitch additional cost', () => {
  it('exiling blue cards from hand makes March of Swirling Mist cost {2} less each', () => {
    const g = setup([0]);
    const m = hand(g, 0, card('March of Swirling Mist'));
    const b1 = hand(g, 0, card('Counterspell')); const b2 = hand(g, 0, card('Divination')); const red = hand(g, 0, card('Shock'));
    pool(g, 0, 'UCCC');
    expect(canCast(g, 0, m, { x: 3, p3aPitch: [] })).toBe(true);
    expect(canCast(g, 0, m, { x: 5, p3aPitch: [] })).toBe(false);
    expect(canCast(g, 0, m, { x: 5, p3aPitch: [b1.uid] })).toBe(true);
    expect(canCast(g, 0, m, { x: 7, p3aPitch: [b1.uid, b2.uid] })).toBe(true);
    expect(canCast(g, 0, m, { x: 5, p3aPitch: [red.uid] })).toBe(false); // only blue cards
    expect(castSpell(g, 0, m.uid, { x: 5, p3aPitch: [b1.uid], targets: [] })).toBe(true);
    expect(g.players[0].exile.includes(b1)).toBe(true);
    expect(g.players[0].hand.includes(b2)).toBe(true);
    expect(g.players[0].pool.length).toBe(0); // {5}{U} - {2} = {3}{U}
  });
  it('automatic pitch only happens when the spell could not be cast otherwise', () => {
    const g = setup();
    const m = hand(g, 0, card('March of Wretched Sorrow')); const b = hand(g, 0, card('Murder'));
    const foe = put(g, 1, card('Hill Giant'));
    pool(g, 0, 'B');
    expect(castSpell(g, 0, m.uid, { x: 2, targets: [{ card: foe.uid }] })).toBe(true);
    expect(g.players[0].exile.includes(b)).toBe(true);
    run(g);
    expect(foe.damage).toBe(2); // X = 2
  });
});

describe('phase 3a Defiler optional life payment', () => {
  it('paying 2 life reduces only the green mana of a green permanent spell', () => {
    const g = setup([0]);
    put(g, 0, card('Defiler of Vigor'));
    const bears = hand(g, 0, card('Grizzly Bears')); // {1}{G}
    pool(g, 0, 'C');
    const life = g.players[0].life;
    expect(canCast(g, 0, bears, { p3aDefiler: 0 })).toBe(false);
    expect(canCast(g, 0, bears, { p3aDefiler: 1 })).toBe(true);
    expect(castSpell(g, 0, bears.uid, { p3aDefiler: 1 })).toBe(true);
    expect(g.players[0].life).toBe(life - 2);
    expect(g.players[0].pool.length).toBe(0);
  });
  it('does not apply to non-green spells, and declining keeps the cost', () => {
    const g = setup([0]);
    put(g, 0, card('Defiler of Vigor'));
    const bears = hand(g, 0, card('Grizzly Bears'));
    pool(g, 0, 'C');
    expect(castSpell(g, 0, bears.uid, { p3aDefiler: 0 })).toBe(false);
    const blue = hand(g, 0, card('Wind Drake'));
    pool(g, 0, 'U');
    const life = g.players[0].life;
    expect(castSpell(g, 0, blue.uid, { p3aDefiler: 1 })).toBe(false);
    expect(g.players[0].life).toBe(life);
  });
});

describe("phase 3a K'rrik life for black mana", () => {
  it("lets you pay 2 life rather than each {B}", () => {
    const g = setup([0]);
    put(g, 0, card("K'rrik, Son of Yawgmoth"));
    const murder = hand(g, 0, card('Murder')); // {1}{B}{B}
    pool(g, 0, 'C');
    const foe = put(g, 1, card('Hill Giant'));
    const life = g.players[0].life;
    expect(canCast(g, 0, murder, { p3aLifePips: 0 })).toBe(false);
    expect(canCast(g, 0, murder, { p3aLifePips: 2 })).toBe(true);
    expect(castSpell(g, 0, murder.uid, { p3aLifePips: 2, targets: [{ card: foe.uid }] })).toBe(true);
    expect(g.players[0].life).toBe(life - 4);
    run(g);
    expect(findCard(g, foe.uid)).toBeFalsy();
  });
  it('automatically pays life only when black mana is missing', () => {
    const g = setup([0]);
    put(g, 0, card("K'rrik, Son of Yawgmoth"));
    const murder = hand(g, 0, card('Murder'));
    pool(g, 0, 'CBB');
    const life = g.players[0].life;
    expect(castSpell(g, 0, murder.uid, { targets: [{ card: put(g, 1, card('Hill Giant')).uid }] })).toBe(true);
    expect(g.players[0].life).toBe(life);
  });
});

describe('phase 3a attack taxes', () => {
  it("Norn's Annex: attacker chooses to pay {W}, pay 2 life, or not attack", () => {
    const g = setup([0]);
    put(g, 1, card("Norn's Annex"));
    const a = put(g, 0, card('Grizzly Bears')); const b = put(g, 0, card('Hill Giant')); const c = put(g, 0, card('Runeclaw Bear'));
    a.sick = b.sick = c.sick = false;
    toStep(g, 'attackers');
    pool(g, 0, 'W');
    const life = g.players[0].life;
    declareAttackers(g, 0, [{ uid: a.uid, defender: 1 }, { uid: b.uid, defender: 1 }, { uid: c.uid, defender: 1 }]);
    expect(g.decision?.kind).toBe('color');
    answerDecision(g, 'Pay {W}' as never);
    expect(g.decision?.kind).toBe('color');
    answerDecision(g, 'Pay 2 life' as never);
    answerDecision(g, "Don't pay (doesn't attack)" as never);
    run(g);
    expect(a.attacking).toBe(1);
    expect(b.attacking).toBe(1);
    expect(c.attacking).toBeUndefined();
    expect(g.players[0].life).toBe(life - 2);
    expect(g.players[0].pool.length).toBe(0);
  });
  it('Baird, Steward of Argive taxes {1} per attacking creature', () => {
    const g = setup([0]);
    put(g, 1, card('Baird, Steward of Argive'));
    const a = put(g, 0, card('Grizzly Bears')); a.sick = false;
    toStep(g, 'attackers');
    pool(g, 0, 'C');
    declareAttackers(g, 0, [{ uid: a.uid, defender: 1 }]);
    expect(g.decision?.kind).toBe('may');
    answerDecision(g, true as never); run(g);
    expect(a.attacking).toBe(1); expect(g.players[0].pool.length).toBe(0);
  });
});

describe('phase 3a combat damage as though unblocked', () => {
  it('Siege Behemoth: while attacking, the controller may have each blocked creature assign damage as though unblocked', () => {
    const g = setup([0]);
    const sb = put(g, 0, card('Siege Behemoth')); const a = put(g, 0, card('Grizzly Bears'));
    sb.sick = a.sick = false;
    const blocker = put(g, 1, card('Hill Giant'));
    toStep(g, 'attackers');
    declareAttackers(g, 0, [{ uid: sb.uid, defender: 1 }, { uid: a.uid, defender: 1 }]); run(g);
    toStep(g, 'blockers');
    declareBlockers(g, 1, [{ blocker: blocker.uid, attacker: a.uid }]); run(g);
    const life = g.players[1].life;
    let guard = 0; const asked: string[] = [];
    while (guard++ < 600 && g.step !== 'main2') {
      if (g.decision) { const d = g.decision as { kind: string; key: string }; if (d.key.startsWith('p3aDmg:')) asked.push(d.key); answerDecision(g, false as never); }
      else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
    }
    expect(asked.length).toBe(1);
    // declined: Grizzly Bears deals its damage to the Hill Giant instead
    expect(g.players[1].life).toBe(life - 7); expect(blocker.damage).toBe(2);
  });
  it('Siege Behemoth: accepting sends the blocked creature\'s damage to the defending player', () => {
    const g = setup([0]);
    const sb = put(g, 0, card('Siege Behemoth')); const a = put(g, 0, card('Grizzly Bears'));
    sb.sick = a.sick = false;
    const blocker = put(g, 1, card('Hill Giant'));
    toStep(g, 'attackers');
    declareAttackers(g, 0, [{ uid: sb.uid, defender: 1 }, { uid: a.uid, defender: 1 }]); run(g);
    toStep(g, 'blockers');
    declareBlockers(g, 1, [{ blocker: blocker.uid, attacker: a.uid }]); run(g);
    const life = g.players[1].life;
    let guard = 0;
    while (guard++ < 600 && g.step !== 'main2') {
      if (g.decision) { const d = g.decision as { kind: string; key: string }; answerDecision(g, (d.key.startsWith('p3aDmg:') ? true : false) as never); }
      else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
    }
    expect(g.players[1].life).toBe(life - 9); expect(blocker.damage).toBe(0);
  });
  const combat = (g: Game, accept: (uid: number) => boolean, asked: string[]) => {
    let guard = 0;
    while (guard++ < 600 && g.step !== 'main2') {
      if (g.decision) {
        const d = g.decision as { kind: string; key: string };
        if (d.key.startsWith('p3aDmg:')) { asked.push(d.key); answerDecision(g, accept(+d.key.slice(7)) as never); }
        else answerDecision(g, false as never);
      } else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
    }
  };
  it('Zilortha, Apex of Ikoria: a blocked non-Human creature may assign its damage as though unblocked; a Human may not', () => {
    const g = setup([0]);
    const z = put(g, 0, card('Invasion of Ikoria // Zilortha, Apex of Ikoria'));
    expect(flipFace(z)).toBe(true);
    const bear = put(g, 0, card('Grizzly Bears')); const human = put(g, 0, card('Glory Seeker'));
    z.sick = bear.sick = human.sick = false;
    const b1 = put(g, 1, card('Hill Giant')); const b2 = put(g, 1, card('Hill Giant'));
    toStep(g, 'attackers');
    declareAttackers(g, 0, [{ uid: z.uid, defender: 1 }, { uid: bear.uid, defender: 1 }, { uid: human.uid, defender: 1 }]); run(g);
    toStep(g, 'blockers');
    declareBlockers(g, 1, [{ blocker: b1.uid, attacker: bear.uid }, { blocker: b2.uid, attacker: human.uid }]); run(g);
    const life = g.players[1].life; const asked: string[] = [];
    combat(g, () => true, asked);
    expect(asked).toEqual([`p3aDmg:${bear.uid}`]);
    // Zilortha 8 + Grizzly Bears 2 to the player; Glory Seeker hits its blocker
    expect(g.players[1].life).toBe(life - 10); expect(b1.damage).toBe(0); expect(b2.damage).toBe(2);
  });
  it('Indomitable Might: the enchanted creature may assign its combat damage as though unblocked', () => {
    const g = setup([0]);
    const bear = put(g, 0, card('Grizzly Bears')); bear.sick = false;
    const aura = put(g, 0, card('Indomitable Might')); aura.attachedTo = bear.uid;
    const b1 = put(g, 1, card('Hill Giant'));
    toStep(g, 'attackers');
    declareAttackers(g, 0, [{ uid: bear.uid, defender: 1 }]); run(g);
    toStep(g, 'blockers');
    declareBlockers(g, 1, [{ blocker: b1.uid, attacker: bear.uid }]); run(g);
    const life = g.players[1].life; const asked: string[] = [];
    combat(g, () => true, asked);
    expect(asked.length).toBe(1);
    expect(g.players[1].life).toBe(life - 5); expect(b1.damage).toBe(0); // 2/2 + 3/+3
  });
  it('Invasion of Ikoria stays deferred: Siege battles (protector, defense counters, defeat) are not modelled', () => {
    expect(supported('Invasion of Ikoria // Zilortha, Apex of Ikoria')).toBe(false);
  });
});

describe('phase 3a "target player or planeswalker"', () => {
  it('Scorching Missile and Go-Shintai of Ancient Wars cannot target creatures', () => {
    for (const nm of ['Scorching Missile', 'Go-Shintai of Ancient Wars']) {
      const d = classify(official(nm)).def;
      const slots = nm === 'Scorching Missile' ? d.spell!.tslots! : d.triggers!.flatMap(t => t.modes ? t.modes.list.flatMap(m => m.tslots ?? []) : (t.effects.find(e => (e as { rt?: { tslots?: unknown[] } }).rt)?.rt as { tslots?: NonNullable<typeof d.spell>["tslots"] } | undefined)?.tslots ?? t.tslots ?? []);
      expect(slots.some(s => s.p3aPwOnly), nm).toBe(true);
    }
    const g = setup([0]);
    const bear = put(g, 1, card('Grizzly Bears'));
    const sm = classify(official('Scorching Missile')).def.spell!.tslots![0];
    expect(validSlot(g, 0, sm, { card: bear.uid }, {})).toBe(false);
    expect(validSlot(g, 0, sm, { player: 1 }, {})).toBe(true);
    const jace = put(g, 1, card('Jace Beleren'));
    expect(validSlot(g, 0, sm, { card: jace.uid }, {})).toBe(true);
    const gs = classify(official('Go-Shintai of Ancient Wars')).def;
    const gslots = gs.triggers!.flatMap(t => t.modes ? t.modes.list.flatMap(m => m.tslots ?? []) : (t.effects.find(e => (e as { rt?: { tslots?: unknown[] } }).rt)?.rt as { tslots?: NonNullable<typeof gs.spell>['tslots'] } | undefined)?.tslots ?? t.tslots ?? []);
    const pwSlot = gslots.find(x => x.p3aPwOnly)!;
    expect(validSlot(g, 0, pwSlot, { card: bear.uid }, {})).toBe(false);
    expect(validSlot(g, 0, pwSlot, { card: jace.uid }, {})).toBe(true);
    expect(validSlot(g, 0, pwSlot, { player: 1 }, {})).toBe(true);
  });
});
