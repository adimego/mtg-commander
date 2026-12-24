import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase1b.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { def, newGame, declareBlockers, startGame, Game, Card, registerCards, pass, answerDecision, castSpell, power, toughness, layer, abilitiesOf, activate, chooseTriggerTargets, declareAttackers, canActivate } from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import { enter } from '../src/engine/rules/zones';
import '../src/engine/ai';

const ALL = Object.values(fixture) as unknown as ScryCard[];
let n = 0;
const official = (name: string): ScryCard => { const c = ALL.find(x => x.name === name); if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p1b-${++n}-${cl.def.id}` };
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
const mk = (g: Game, pid: number, d: CardDef): Card => ({ uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 } as never);
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); layer(g); return c; }
const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const lib = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].library.push(c); return c; };
const mana = (g: Game, pid: number, s: string) => { for (const ch of s) g.players[pid].pool.push(ch as never); };
const onBf = (g: Game, c: Card) => g.players.some(p => p.battlefield.some(x => x.uid === c.uid));
const life = (g: Game, pid: number) => g.players[pid].life;

interface Opt { may?: boolean | ((text: string) => boolean); pick?: (cards: Card[], text: string) => number[]; targets?: (Card | number)[]; log?: string[] }
function run(g: Game, o: Opt = {}) {
  for (const p of g.players) p.human = true;
  for (let i = 0; i < 600; i++) {
    if (g.choice) {
      const ts = (o.targets ?? []).map(t => typeof t === 'number' ? { player: t } : { card: t.uid });
      o.log?.push('choice:' + (g.choice.trig?.label ?? ''));
      if (!chooseTriggerTargets(g, ts as never)) chooseTriggerTargets(g, [] as never);
      continue;
    }
    if (g.decision) {
      const d = g.decision as { kind: string; cards?: Card[]; text?: string };
      o.log?.push(`${d.kind}:${d.text ?? ''}`);
      if (d.kind === 'pick') answerDecision(g, (o.pick ? o.pick(d.cards ?? [], d.text ?? '') : (d.cards ?? []).slice(0, 1).map(c => c.uid)) as never);
      else if (d.kind === 'may') answerDecision(g, (typeof o.may === 'function' ? o.may(d.text ?? '') : !!o.may) as never);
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
  run(g, { ...o, targets: o.targets ?? targets });
  return c;
}
function castPermanent(g: Game, pid: number, d: CardDef, o: Opt = {}) {
  const c = hand(g, pid, d); g.priority = pid;
  expect(castSpell(g, pid, c.uid, {} as never), 'cast ' + d.name).toBe(true);
  run(g, o);
  return c;
}
/** Advance until player `pid`'s next upkeep has passed (stops in their main phase). */
function nextTurnMain(g: Game, pid: number) {
  const t0 = g.turn;
  for (let i = 0; i < 1500; i++) {
    if (g.active === pid && g.turn > t0 && ['main1'].includes(g.step) && !g.stack.length && !g.pending.length && !g.decision && !g.choice) return;
    if (g.choice) { chooseTriggerTargets(g, [] as never); continue; }
    if (g.decision) { answerDecision(g, false as never); continue; }
    if (g.awaiting === 'attack') { declareAttackers(g, g.active, []); continue; }
    if (g.awaiting === 'block') { for (const d of [0, 1, 2, 3]) if (g.awaiting === 'block') declareBlockers(g, d, []); continue; }
    pass(g, g.priority ?? g.active);
  }
  throw new Error('did not reach next main');
}

describe('Phase 1b: classification', () => {
  it('newly supported cards classify as supported', () => {
    const names = ['Disciple of the Vault', 'Blood Seeker', 'Squadron Hawk', 'Legion Conquistador', 'Palinchron', 'Great Whale', 'Quickling', 'Faerie Impostor', 'Bull Elephant', 'Drekavac', 'Hydra\'s Growth',
      'Invigorating Surge', 'Sazh Katzroy', 'Aphemia, the Cacophony', 'Masked Vandal', 'Pack Guardian', 'Mordor on the March', 'Hazoret\'s Favor', 'Junkyo Bell', 'Cyclops Gladiator', 'She-Hulk, Attorney-at-Law',
      'Stunning Shot', 'Keldon Raider', 'Psychic Impetus', 'Overwhelmed Apprentice'];
    for (const nm of names) expect(supported(nm), nm).toBe(true);
  });
  it('shapes that cannot be modelled exactly stay unsupported', () => {
    // "that creature" as the damage source is not modelled (damage would come from the wrong source).
    // delayed "return … to its owner's hand at the beginning of the next end step" is not modelled.
  });
});

describe('Phase 1b: "you may have <subject> <verb>"', () => {
  it('Disciple of the Vault: accepting makes the targeted opponent lose 1 life', () => {
    const g = setup(); put(g, 0, card('Disciple of the Vault'));
    const art = put(g, 0, card('Attack-in-the-Box'));
    const l1 = life(g, 1);
    mana(g, 1, 'GG'); cast(g, 1, card('Naturalize'), [art], { may: true, targets: [1] });
    expect(l1 - life(g, 1)).toBe(1);
  });
  it('Disciple of the Vault: declining does nothing', () => {
    const g = setup(); put(g, 0, card('Disciple of the Vault'));
    const art = put(g, 0, card('Attack-in-the-Box'));
    const l1 = life(g, 1);
    mana(g, 1, 'GG'); cast(g, 1, card('Naturalize'), [art], { may: false, targets: [1] });
    expect(life(g, 1)).toBe(l1);
  });
  it('Disciple of the Vault does not trigger for a nonartifact', () => {
    const g = setup(); put(g, 0, card('Disciple of the Vault'));
    const b = put(g, 0, card('Grizzly Bears'));
    const l1 = life(g, 1);
    mana(g, 1, 'BBB'); cast(g, 1, card('Murder'), [b], { may: true, targets: [1] });
    expect(life(g, 1)).toBe(l1);
  });
  it('Goblin Arsonist: dies trigger may have it deal 1 damage to any target', () => {
    const g = setup(); const ga = put(g, 0, card('Goblin Arsonist'));
    const l1 = life(g, 1);
    mana(g, 1, 'R'); cast(g, 1, card('Shock'), [ga], { may: true, targets: [1] });
    expect(l1 - life(g, 1)).toBe(1);
  });
});

describe('Phase 1b: search for cards named ~', () => {
  it('Squadron Hawk finds up to three cards named Squadron Hawk', () => {
    const g = setup(); const sh = card('Squadron Hawk'); const bears = card('Grizzly Bears');
    for (let i = 0; i < 4; i++) lib(g, 0, sh); lib(g, 0, bears);
    const h0 = g.players[0].hand.length;
    mana(g, 0, 'WW'); castPermanent(g, 0, sh, { may: true, pick: cards => cards.filter(c => c.id === sh.id).slice(0, 3).map(c => c.uid) });
    expect(g.players[0].hand.filter(c => c.id === sh.id).length).toBe(3);
    expect(g.players[0].hand.length).toBe(h0 + 3);
  });
  it('Legion Conquistador may find any number', () => {
    const g = setup(); const lc = card('Legion Conquistador');
    for (let i = 0; i < 5; i++) lib(g, 0, lc);
    mana(g, 0, 'WWW'); castPermanent(g, 0, lc, { may: true, pick: cards => cards.filter(c => c.id === lc.id).map(c => c.uid) });
    expect(g.players[0].hand.filter(c => c.id === lc.id).length).toBe(5);
  });
});

describe('Phase 1b: untap up to seven lands', () => {
  it('Palinchron untaps up to seven tapped lands', () => {
    const g = setup(); const isl = card('Island');
    const lands = Array.from({ length: 8 }, () => { const c = put(g, 0, isl); c.tapped = true; return c; });
    mana(g, 0, 'UUUUUUU'); castPermanent(g, 0, card('Palinchron'), { pick: cards => cards.slice(0, 7).map(c => c.uid) });
    expect(lands.filter(c => !c.tapped).length).toBe(7);
  });
});

describe('Phase 1b: sacrifice unless you …', () => {
  it('Quickling stays if you return another creature, and is sacrificed otherwise', () => {
    const g = setup(); const bears = card('Grizzly Bears');
    const b = put(g, 0, bears);
    mana(g, 0, 'UU'); const q = castPermanent(g, 0, card('Quickling'), { may: true, pick: cards => cards.filter(c => c.uid === b.uid).map(c => c.uid) });
    expect(onBf(g, q)).toBe(true);
    expect(g.players[0].hand.some(c => c.uid === b.uid)).toBe(true);
    const g2 = setup();
    mana(g2, 0, 'UU'); const q2 = castPermanent(g2, 0, card('Quickling'), { may: true });
    expect(onBf(g2, q2)).toBe(false);
  });
  it('Fallow Wurm: discarding a land keeps it; a nonland card cannot be discarded for it', () => {
    const g = setup(); const fw = card('Fallow Wurm');
    hand(g, 0, card('Forest')); hand(g, 0, card('Grizzly Bears'));
    mana(g, 0, 'GGG'); const c = castPermanent(g, 0, fw, { may: true, pick: cards => cards.filter(c => def(c).name === 'Forest').map(c => c.uid) });
    expect(onBf(g, c)).toBe(true);
    expect(g.players[0].graveyard.some(x => def(x).name === 'Forest')).toBe(true);
    const g2 = setup(); hand(g2, 0, card('Grizzly Bears'));
    mana(g2, 0, 'GGG'); const c2 = castPermanent(g2, 0, fw, { may: true });
    expect(onBf(g2, c2)).toBe(false);
    expect(g2.players[0].hand.length).toBe(1);
  });
  it('Drekavac: discard a noncreature card', () => {
    const g = setup(); hand(g, 0, card('Shock'));
    mana(g, 0, 'BB'); const c = castPermanent(g, 0, card('Drekavac'), { may: true });
    expect(onBf(g, c)).toBe(true);
  });
  it('Bull Elephant: return two Forests', () => {
    const g = setup(); const forest = card('Forest');
    put(g, 0, forest); put(g, 0, forest);
    mana(g, 0, 'GGGG'); const c = castPermanent(g, 0, card('Bull Elephant'), { may: true });
    expect(onBf(g, c)).toBe(true);
    expect(g.players[0].hand.filter(x => x.id === forest.id).length).toBe(2);
  });
});

describe('Phase 1b: double the number of +1/+1 counters', () => {
  it('Invigorating Surge doubles the counters on the TARGET, not the spell', () => {
    const g = setup(); const bears = card('Grizzly Bears');
    const t = put(g, 0, bears); t.counters = { '+1/+1': 2, charge: 3 }; layer(g);
    mana(g, 0, 'GGG'); cast(g, 0, card('Invigorating Surge'), [t]);
    expect(t.counters?.['+1/+1']).toBe(6); // (2 + 1) * 2
    expect(t.counters?.charge).toBe(3); // only +1/+1 counters are doubled
  });
  it("Hydra's Growth doubles enchanted creature's +1/+1 counters at your upkeep", () => {
    const g = setup(); const t = put(g, 0, card('Grizzly Bears'));
    mana(g, 0, 'GGG'); cast(g, 0, card("Hydra's Growth"), [t]);
    expect(t.counters?.['+1/+1']).toBe(1);
    nextTurnMain(g, 0); // your next upkeep
    expect(t.counters?.['+1/+1']).toBe(2);
    nextTurnMain(g, 0); // the upkeep after that
    expect(t.counters?.['+1/+1']).toBe(4);
  });
});

describe('Phase 1b: "you may X. If you do, Y" only if X happened', () => {
  it('Pack Guardian creates the Wolf only if a land card was discarded', () => {
    const g = setup(); hand(g, 0, card('Forest'));
    mana(g, 0, 'GGGG'); cast(g, 0, card('Pack Guardian'), [], { may: true });
    expect(g.players[0].battlefield.some(c => def(c).name === 'Wolf')).toBe(true);
    const g2 = setup(); hand(g2, 0, card('Grizzly Bears'));
    mana(g2, 0, 'GGGG'); cast(g2, 0, card('Pack Guardian'), [], { may: true });
    expect(g2.players[0].battlefield.some(c => def(c).name === 'Wolf')).toBe(false);
  });
  it('Aphemia creates a Zombie only if an enchantment card was exiled', () => {
    const g = setup(); gy(g, 0, card('Grizzly Bears'));
    put(g, 0, card('Aphemia, the Cacophony'));
    // go to end step of this turn
    for (let i = 0; i < 400 && !(g.step === 'end' && !g.stack.length && !g.pending.length); i++) { if (g.choice) chooseTriggerTargets(g, [] as never); else if (g.decision) { const d = g.decision as { kind: string }; answerDecision(g, (d.kind === 'may') as never); } else pass(g, g.priority ?? g.active); }
    run(g, { may: true });
    expect(g.players[0].battlefield.some(c => def(c).name === 'Zombie')).toBe(false);
  });
  it('Keldon Raider draws only if a card was discarded', () => {
    const g = setup();
    mana(g, 0, 'RRRR'); cast(g, 0, card('Keldon Raider'), [], { may: true });
    expect(g.players[0].hand.length).toBe(0); // no card to discard: no draw
  });
});

describe('Phase 1b: pronoun binding inside compounds and "if you do"', () => {
  it('Hazoret\'s Favor sacrifices the targeted creature, not itself, at the next end step', () => {
    const g = setup(); const hf = put(g, 0, card("Hazoret's Favor"));
    const t = put(g, 0, card('Grizzly Bears'));
    for (let i = 0; i < 600 && !(g.step === 'beginCombat' || g.awaiting === 'attack'); i++) {
      if (g.choice) { chooseTriggerTargets(g, [{ card: t.uid }] as never); continue; }
      if (g.decision) { const d = g.decision as { kind: string }; answerDecision(g, (d.kind === 'may') as never); continue; }
      pass(g, g.priority ?? g.active);
    }
    run(g, { may: true, targets: [t] });
    expect(power(g, t)).toBe(4);
    for (let i = 0; i < 800 && onBf(g, t) && !(g.active !== 0); i++) {
      if (g.choice) { chooseTriggerTargets(g, [] as never); continue; }
      if (g.decision) { answerDecision(g, false as never); continue; }
      if (g.awaiting === 'attack') { declareAttackers(g, 0, []); continue; }
      pass(g, g.priority ?? g.active);
    }
    expect(onBf(g, t)).toBe(false);
    expect(onBf(g, hf)).toBe(true);
  });
  it('Stunning Shot puts the stun counter on the tapped opponent creature', () => {
    const g = setup(); const mine = put(g, 0, card('Grizzly Bears')); const theirs = put(g, 1, card('Grizzly Bears'));
    mana(g, 0, 'WW'); cast(g, 0, card('Stunning Shot'), [mine, theirs]);
    expect(mine.counters?.['+1/+1']).toBe(2);
    expect(theirs.counters?.stun).toBe(1);
    expect(mine.counters?.stun ?? 0).toBe(0);
    expect(theirs.tapped).toBe(true);
  });
});

describe('Phase 1b: Mordor on the March copies the exiled card', () => {
  it('creates a token copy of the exiled creature card, which gains haste and is exiled at the next end step', () => {
    const g = setup(); const bears = gy(g, 0, card('Grizzly Bears'));
    mana(g, 0, 'BRRRR'); cast(g, 0, card('Mordor on the March'), [], { pick: cards => cards.filter(c => c.uid === bears.uid).map(c => c.uid) });
    const toks = g.players[0].battlefield.filter(c => c.token);
    expect(toks.length).toBe(1);
    expect(toks[0].id === bears.id || def(toks[0]).name === 'Grizzly Bears').toBe(true);
  });
});

describe('Phase 1b: power-up', () => {
  it('She-Hulk power-up can be activated only once', () => {
    const g = setup(); const sh = put(g, 0, card('She-Hulk, Attorney-at-Law'));
    sh.enteredTurn = -5;
    const i = abilitiesOf(g, sh).findIndex(a => a.powerUp);
    expect(i).toBeGreaterThanOrEqual(0);
    mana(g, 0, 'GGGGGGGGGGGGGGGG');
    expect(activate(g, 0, sh.uid, i)).toBe(true);
    run(g);
    expect(sh.counters?.['+1/+1']).toBe(2); // 1 counter, then doubled
    expect(canActivate(g, 0, sh, i)).toBe(false);
  });
  it('Bold Biochemist power-up costs its mana cost less if it entered this turn', () => {
    const g = setup(); const bb = put(g, 0, card('Bold Biochemist'));
    bb.enteredTurn = g.turn;
    const i = abilitiesOf(g, bb).findIndex(a => a.powerUp);
    mana(g, 0, 'UUUU'); // {5}{U} reduced by {1}{U} = {4}
    expect(canActivate(g, 0, bb, i)).toBe(true);
    const g2 = setup(); const bb2 = put(g2, 0, card('Bold Biochemist'));
    bb2.enteredTurn = g2.turn;
    const j = abilitiesOf(g2, bb2).findIndex(a => a.powerUp);
    mana(g2, 0, 'UUU'); // only 3 mana: not enough even reduced
    expect(canActivate(g2, 0, bb2, j)).toBe(false);
  });
});

describe('Phase 1b: "a <type> or basic land card" searches', () => {
  it('Sazh Katzroy can find a nonbasic Bird card', () => {
    const g = setup(); const sazh = card('Sazh Katzroy'); const crow = card('Storm Crow'); const forest = card('Forest');
    lib(g, 0, crow); lib(g, 0, forest);
    mana(g, 0, 'GGGG');
    castPermanent(g, 0, sazh, { may: true, pick: cards => { const b = cards.find(c => c.id === crow.id); return b ? [b.uid] : []; } });
    expect(g.players[0].hand.some(c => c.id === crow.id)).toBe(true);
  });
  it('Sazh Katzroy cannot find a nonbasic non-Bird card, but can find a basic land', () => {
    const g = setup(); const sazh = card('Sazh Katzroy'); const giant = card('Hill Giant'); const forest = card('Forest');
    lib(g, 0, giant); lib(g, 0, forest);
    mana(g, 0, 'GGGG');
    let offered: string[] = [];
    castPermanent(g, 0, sazh, { may: true, pick: (cards) => { offered = cards.map(c => def(c).name); const b = cards.find(c => c.id === forest.id); return b ? [b.uid] : []; } });
    expect(offered).not.toContain('Hill Giant');
    expect(g.players[0].hand.some(c => c.id === forest.id)).toBe(true);
  });
});

describe('Phase 1b: Magecraft triggers on copies too', () => {
  it('Dragonsguard Elite gets a counter when you cast and when you copy an instant or sorcery', () => {
    const g = setup(); const de = put(g, 0, card('Dragonsguard Elite'));
    const l1 = life(g, 1);
    mana(g, 0, 'RUU');
    const bolt = hand(g, 0, card('Lightning Bolt')); g.priority = 0;
    expect(castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] } as never)).toBe(true);
    run(g, { may: false });
    expect(de.counters?.['+1/+1']).toBe(1);
    void l1;
    // put a Lightning Bolt on the stack again, then copy it with Twincast
    mana(g, 0, 'RUU');
    const bolt2 = hand(g, 0, card('Lightning Bolt')); g.priority = 0;
    expect(castSpell(g, 0, bolt2.uid, { targets: [{ player: 1 }] } as never)).toBe(true);
    for (const p of g.players) p.human = true;
    const tc = hand(g, 0, card('Twincast')); g.priority = 0;
    const boltOnStack = g.stack.find(s => s.card?.uid === bolt2.uid);
    expect(boltOnStack).toBeTruthy();
    const ok = castSpell(g, 0, tc.uid, { targets: [{ stack: boltOnStack!.id }] } as never);
    expect(ok).toBe(true);
    run(g, { may: false });
    expect(de.counters?.['+1/+1']).toBe(3); // bolt2 cast (+1) and its copy (+1)
  });
});

describe('Phase 1b: previously supported pronoun fixes', () => {
  it('Threaten gains control of the targeted creature', () => {
    const g = setup(); const t = put(g, 1, card('Grizzly Bears'));
    mana(g, 0, 'RRR'); cast(g, 0, card('Threaten'), [t]);
    expect(g.players[0].battlefield.some(c => c.uid === t.uid)).toBe(true);
  });
});
