import { describe, it, expect } from 'vitest';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  declareAttackers, declareBlockers, defenders, def, activate, canCast, castSpell, costOf, isType, emit, destroy,
  castZone, canActivate, canPlayLand, topLook, abilitiesOf, draw, createToken,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import officialB4a from './fixtures/popular-b4a.json';

let n = 0;
function card(name: string, type_line: string, mana_cost: string, oracle_text: string, o: Partial<ScryCard> = {}): CardDef {
  const cl = compileScry({ name, type_line, mana_cost, oracle_text, colors: [], color_identity: [], keywords: [], ...o });
  const d = { ...cl.def, id: `b4a-${++n}-${cl.def.id}` };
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
const settle = (g: Game) => until(g, () => !g.stack.length && !g.pending.length && !g.decision);
const FOREST = () => card('B4 Forest', 'Basic Land — Forest', '', '{T}: Add {G}.');
const BEAR = () => card('B4 Bear', 'Creature — Bear', '{1}{G}', '', { power: '2', toughness: '2', colors: ['G'] });
const official = (name: string) => { const c = (officialB4a as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4ao-${++n}` }; registerCards([d]); return d; };
const total = (c: { generic: number } & Record<string, unknown>) => c.generic + ['W', 'U', 'B', 'R', 'G', 'C'].reduce((s, k) => s + ((c[k] as number) ?? 0), 0);

const DEFERRED: string[] = []; // Urabrask // The Great Work was supported in engine cleanup Phase 4b

describe('popular batch 4a: compile', () => {
  it('classifies every 4a card as supported except the deferred one', () => {
    const raw = officialB4a as ScryCard[];
    expect(raw.length).toBe(37);
    const limited: string[] = [];
    for (const c of raw) if (!/^(auto|builtin)$/.test(classify(c).support)) limited.push(c.name);
    expect(limited.sort()).toEqual([...DEFERRED].sort());
  });
});

describe('popular batch 4a: spree and modal spells', () => {
  it('Three Steps Ahead: each chosen mode adds its cost; a spree spell needs at least its cheapest mode', () => {
    const d = official('Three Steps Ahead');
    const g = setup();
    const c = mk(g, 0, d); g.players[0].hand.push(c);
    expect(d.spree).toBe(true);
    expect(total(costOf(g, c, { modes: [2] }) as never)).toBe(3);
    expect(total(costOf(g, c, { modes: [0, 2] }) as never)).toBe(5);
    expect(total(costOf(g, c, {}) as never)).toBe(3);
    for (let i = 0; i < 2; i++) g.players[0].library.push(mk(g, 0, BEAR()));
    g.players[0].hand.push(mk(g, 0, BEAR()));
    g.players[0].pool.push('U', 'U');
    expect(castSpell(g, 0, c.uid, { modes: [2] })).toBe(false);
    g.players[0].pool.push('C');
    expect(castSpell(g, 0, c.uid, { modes: [2] })).toBe(true);
    settle(g);
    expect(g.players[0].hand.length).toBe(2);
    expect(g.players[0].graveyard.length).toBe(2);
  });

  it('Great Train Heist: combat damage to the chosen opponent this turn makes tapped Treasures', () => {
    const d = official('Great Train Heist');
    const g = setup();
    const bear = put(g, 0, BEAR());
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('R', 'R');
    expect(castSpell(g, 0, c.uid, { modes: [2], targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    emit(g, 'combatDamagePlayer', { player: 1, amount: 2 }, bear);
    settle(g);
    const tr = g.players[0].battlefield.filter(x => def(x).name === 'Treasure');
    expect(tr.length).toBe(1);
    expect(tr[0].tapped).toBe(true);
  });

  it('Great Train Heist: the extra combat only happens if it is your combat phase', () => {
    const d = official('Great Train Heist');
    const g = setup();
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('R', 'C', 'C', 'R');
    expect(castSpell(g, 0, c.uid, { modes: [0] })).toBe(true);
    settle(g);
    expect(g.extraAfterCombat ?? 0).toBe(0);
    expect(g.extraCombats ?? 0).toBe(0);
  });

  it('Requisition Raid: counters on each creature target player controls', () => {
    const d = official('Requisition Raid');
    const g = setup();
    const a = put(g, 1, BEAR()); const b = put(g, 1, BEAR()); const mine = put(g, 0, BEAR());
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('W', 'C');
    const slots = d.spell!.modes!.list.flatMap(m => m.tslots ?? []).length;
    const ts = Array(slots).fill(undefined); ts[slots - 1] = { player: 1 };
    expect(castSpell(g, 0, c.uid, { modes: [2], targets: ts })).toBe(true);
    settle(g);
    expect(a.counters?.['+1/+1']).toBe(1); expect(b.counters?.['+1/+1']).toBe(1); expect(mine.counters?.['+1/+1'] ?? 0).toBe(0);
  });

  it("Smuggler's Surprise: mill four, return up to two creature/land cards", () => {
    const d = official("Smuggler's Surprise");
    const g = setup();
    for (let i = 0; i < 4; i++) g.players[0].library.push(mk(g, 0, i % 2 ? BEAR() : FOREST()));
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('G', 'C', 'C');
    expect(castSpell(g, 0, c.uid, { modes: [0] })).toBe(true);
    settle(g);
    expect(g.players[0].hand.length).toBe(2);
    expect(g.players[0].graveyard.length).toBe(3);
  });

  it('Lively Dirge: returns creature cards with total mana value 4 or less', () => {
    const d = official('Lively Dirge');
    const big = card('B4 Big', 'Creature — Giant', '{3}{G}', '', { power: '4', toughness: '4' });
    const g = setup();
    g.players[0].graveyard.push(mk(g, 0, BEAR()), mk(g, 0, BEAR()), mk(g, 0, big));
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('B', 'C', 'C', 'C');
    expect(castSpell(g, 0, c.uid, { modes: [1] })).toBe(true);
    settle(g);
    const back = g.players[0].battlefield.filter(x => isType(x, 'Creature'));
    expect(back.reduce((s, x) => s + (def(x).cost.generic + 1), 0)).toBeLessThanOrEqual(4);
    expect(back.length).toBeGreaterThanOrEqual(1);
  });

  it('Season of Gathering: up to five pawprints; modes may repeat; over budget is illegal', () => {
    const d = official('Season of Gathering');
    const g = setup();
    const bear = put(g, 0, BEAR());
    const c = mk(g, 0, d); g.players[0].hand.push(c); for (let i = 0; i < 6; i++) g.players[0].pool.push('G');
    expect(d.spell!.modes!.paw).toEqual([1, 2, 3]);
    expect(castSpell(g, 0, c.uid, { modes: [2, 2] })).toBe(false);
    for (let i = 0; i < 3; i++) g.players[0].library.push(mk(g, 0, FOREST()));
    expect(castSpell(g, 0, c.uid, { modes: [0, 0, 2] })).toBe(true);
    settle(g);
    expect(bear.counters?.['+1/+1']).toBe(2);
    expect(g.players[0].hand.length).toBe(4); // draws 4: the bear's power after two counters
  });

  it("Kozilek's Command: X Spawn tokens for target player and exile a creature with mana value X or less", () => {
    const d = official("Kozilek's Command");
    const three = card('B4 Three', 'Creature — Ogre', '{2}{R}', '', { power: '3', toughness: '3' });
    const g = setup();
    const small = put(g, 1, BEAR()); const big = put(g, 1, three);
    const cast = (t: Card) => { const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('U', 'C', 'C', 'C'); const ts: unknown[] = []; ts[0] = { player: 0 }; ts[2] = { card: t.uid }; return castSpell(g, 0, c.uid, { x: 2, modes: [0, 2], targets: ts as never }); };
    expect(cast(big)).toBe(false);
    g.players[0].pool = []; g.players[0].hand = [];
    expect(cast(small)).toBe(true);
    settle(g);
    expect(g.players[0].battlefield.filter(x => def(x).name === 'Eldrazi Spawn').length).toBe(2);
    expect(g.players[1].battlefield.includes(small)).toBe(false);
    expect(g.players[1].battlefield.includes(big)).toBe(true);
  });

  it('Drown in the Loch: target must have mana value no more than cards in its controller\'s graveyard', () => {
    const d = official('Drown in the Loch');
    const g = setup();
    const bear = put(g, 1, BEAR());
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('U', 'B');
    const ts: unknown[] = []; ts[1] = { card: bear.uid };
    expect(castSpell(g, 0, c.uid, { modes: [1], targets: ts as never })).toBe(false);
    g.players[1].graveyard.push(mk(g, 1, FOREST()), mk(g, 1, FOREST()));
    expect(castSpell(g, 0, c.uid, { modes: [1], targets: ts as never })).toBe(true);
    settle(g);
    expect(g.players[1].battlefield.includes(bear)).toBe(false);
  });

  it('Flame of Anor: two modes only with a Wizard', () => {
    const d = official('Flame of Anor');
    const wiz = card('B4 Wizard', 'Creature — Human Wizard', '{U}', '', { power: '1', toughness: '1' });
    const g = setup();
    const bear = put(g, 1, BEAR());
    for (let i = 0; i < 3; i++) g.players[0].library.push(mk(g, 0, FOREST()));
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('U', 'R', 'C');
    const ts: unknown[] = [{ player: 0 }, undefined, { card: bear.uid }];
    expect(castSpell(g, 0, c.uid, { modes: [0, 2], targets: ts as never })).toBe(false);
    put(g, 0, wiz);
    expect(castSpell(g, 0, c.uid, { modes: [0, 2], targets: ts as never })).toBe(true);
    settle(g);
    expect(g.players[0].hand.length).toBe(2);
    expect(g.players[1].battlefield.includes(bear)).toBe(false);
  });

  it("Heliod's Intervention: target player gains twice X life", () => {
    const d = official("Heliod's Intervention");
    const g = setup();
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('W', 'W', 'C', 'C', 'C');
    const life = g.players[0].life; const ts: unknown[] = []; ts[40] = { player: 0 };
    expect(castSpell(g, 0, c.uid, { x: 3, modes: [1], targets: ts as never })).toBe(true);
    settle(g);
    expect(g.players[0].life).toBe(life + 6);
  });

  it('Warping Wail: exiles a creature whose toughness is 1 even with big power', () => {
    const d = official('Warping Wail');
    const glass = card('B4 Glass', 'Creature — Elemental', '{2}{R}', '', { power: '4', toughness: '1' });
    const g = setup();
    const gl = put(g, 1, glass); const bear = put(g, 1, BEAR());
    const c = mk(g, 0, d); g.players[0].hand.push(c); g.players[0].pool.push('C', 'C', 'C');
    expect(castSpell(g, 0, c.uid, { modes: [0], targets: [{ card: bear.uid }] })).toBe(false);
    expect(castSpell(g, 0, c.uid, { modes: [0], targets: [{ card: gl.uid }] })).toBe(true);
    settle(g);
    expect(g.players[1].battlefield.includes(gl)).toBe(false);
  });

  it("Koma: upkeep Coils; sacrificing a Serpent taps a permanent and stops its activated abilities", () => {
    const d = official('Koma, Cosmos Serpent');
    const g = setup();
    const koma = put(g, 0, d);
    emit(g, 'upkeep', { player: 1 });
    settle(g);
    const coils = g.players[0].battlefield.filter(x => def(x).name === "Koma's Coil");
    expect(coils.length).toBe(1);
    const tgt = put(g, 1, card('B4 Pinger', 'Creature — Wizard', '{R}', '{1}: This creature deals 1 damage to any target.', { power: '1', toughness: '1' }));
    const i = abilitiesOf(g, koma).findIndex(a => a.modes);
    expect(activate(g, 0, koma.uid, i, { modes: [0], targets: [{ card: tgt.uid }], sacs: [coils[0].uid] })).toBe(true);
    settle(g);
    expect(tgt.tapped).toBe(true);
    expect(canActivate(g, 1, tgt, 0)).toBe(false);
  });

  it('Rankle: combat damage trigger with any number of modes', () => {
    const d = official('Rankle, Master of Pranks');
    expect(d.triggers!.find(t => t.modes)!.modes!.min).toBe(0);
    expect(d.triggers!.find(t => t.modes)!.modes!.max).toBe(3);
  });

  it('Apex Devastator has four cascade triggers', () => {
    const d = official('Apex Devastator');
    expect(d.triggers!.filter(t => t.label === 'Cascade').length).toBe(4);
  });
});

describe('popular batch 4a: reconfigure', () => {
  it('Lizard Blades stops being a creature while attached and becomes one again when unattached', () => {
    const d = official('Lizard Blades');
    const g = setup();
    const lb = put(g, 0, d); const bear = put(g, 0, BEAR());
    expect(isType(lb, 'Creature')).toBe(true);
    const ab = abilitiesOf(g, lb);
    const at = ab.findIndex(a => /attach to target/.test(a.label)); const off = ab.findIndex(a => a.reconfOff);
    expect(canActivate(g, 0, lb, off)).toBe(false);
    g.players[0].pool.push('C', 'C');
    expect(activate(g, 0, lb.uid, at, { targets: [{ card: bear.uid }] })).toBe(true);
    settle(g);
    expect(lb.attachedTo).toBe(bear.uid);
    expect(isType(lb, 'Creature')).toBe(false);
    expect(def(bear).keywords?.includes('double strike') || bear.skw?.includes('double strike')).toBe(true);
    g.players[0].pool.push('C', 'C');
    expect(activate(g, 0, lb.uid, off)).toBe(true);
    settle(g);
    expect(lb.attachedTo).toBeUndefined();
    expect(isType(lb, 'Creature')).toBe(true);
  });

  it('The Reality Chip lets you cast from the top only while attached', () => {
    const d = official('The Reality Chip');
    const g = setup();
    const chip = put(g, 0, d); const bear = put(g, 0, BEAR());
    const top = mk(g, 0, BEAR()); g.players[0].library.push(top);
    expect(castZone(g, 0, top)).toBe(null);
    chip.attachedTo = bear.uid;
    expect(castZone(g, 0, top)).toBe('library');
    const land = mk(g, 0, FOREST()); g.players[0].library.push(land);
    expect(canPlayLand(g, 0, land)).toBe(true);
  });
});

describe('popular batch 4a: trigger modifiers', () => {
  const ETB_DRAW = () => card('B4 Scout', 'Creature — Elf', '{G}', 'When this creature enters, you gain 1 life.', { power: '1', toughness: '1', colors: ['G'] });
  it("Elesh Norn: opponents' permanents' ETB abilities don't trigger", () => {
    const g = setup();
    put(g, 0, official('Elesh Norn, Mother of Machines'));
    g.pending = [];
    put(g, 1, ETB_DRAW());
    expect(g.pending.filter(p => p.controller === 1).length).toBe(0);
    put(g, 0, ETB_DRAW());
    expect(g.pending.filter(p => p.controller === 0).length).toBe(2);
  });

  it('Starfield Vocalist doubles ETB triggers', () => {
    const g = setup(); put(g, 0, official('Starfield Vocalist')); g.pending = [];
    put(g, 0, ETB_DRAW());
    expect(g.pending.length).toBe(2);
  });

  it('Teysa Karlov doubles death triggers, including when Teysa dies at the same time', () => {
    const g = setup();
    const teysa = put(g, 0, official('Teysa Karlov'));
    const artist = card('B4 Artist', 'Creature — Vampire', '{1}{B}', 'Whenever a creature dies, target opponent loses 1 life.', { power: '0', toughness: '1' });
    put(g, 0, artist); const bear = put(g, 0, BEAR()); g.pending = [];
    destroy(g, bear);
    expect(g.pending.length).toBe(2);
    g.pending = [];
    destroy(g, teysa);
    expect(g.pending.length).toBe(2);
  });

  it('Echoes of Eternity doubles triggers of other colorless permanents you control', () => {
    const g = setup(); put(g, 0, official('Echoes of Eternity'));
    const golem = card('B4 Golem', 'Artifact Creature — Golem', '{3}', 'When this creature enters, you gain 1 life.', { power: '2', toughness: '2' });
    g.pending = []; put(g, 0, golem);
    expect(g.pending.length).toBe(2);
    g.pending = []; put(g, 0, ETB_DRAW());
    expect(g.pending.length).toBe(1);
  });

  it('Cloud doubles its own triggers only while equipped', () => {
    const d = official('Cloud, Midgar Mercenary');
    const g = setup();
    const cloud = put(g, 0, d);
    const sword = put(g, 0, card('B4 Sword', 'Artifact — Equipment', '{1}', 'Equipped creature gets +1/+0.\nEquip {1}'));
    g.pending = [];
    emit(g, 'attacks', { player: 0 }, cloud);
    const before = g.pending.filter(p => p.sourceUid === cloud.uid).length;
    g.pending = [];
    sword.attachedTo = cloud.uid;
    emit(g, 'attacks', { player: 0 }, cloud);
    expect(g.pending.filter(p => p.sourceUid === cloud.uid).length).toBe(before * 2);
  });

  it('Traveling Chocobo: lands you control entering double landfall; Birds castable from the top', () => {
    const d = official('Traveling Chocobo');
    const g = setup(); put(g, 0, d);
    const lf = card('B4 Landfall', 'Creature — Elemental', '{1}{G}', 'Whenever a land you control enters, you gain 1 life.', { power: '1', toughness: '1' });
    put(g, 0, lf); g.pending = [];
    put(g, 0, FOREST());
    expect(g.pending.length).toBe(2);
    const bird = mk(g, 0, card('B4 Bird', 'Creature — Bird', '{U}', 'Flying', { power: '1', toughness: '1' })); g.players[0].library.push(bird);
    expect(castZone(g, 0, bird)).toBe('library');
    const bear = mk(g, 0, BEAR()); g.players[0].library.push(bear);
    expect(castZone(g, 0, bear)).toBe(null);
  });

  it('Kambal copies tokens opponents create, tapped, once each turn', () => {
    const g = setup(); put(g, 0, official('Kambal, Profiteering Mayor'));
    createToken(g, 1, { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] });
    settle(g);
    const mine = g.players[0].battlefield.filter(x => def(x).name === 'Soldier');
    expect(mine.length).toBe(1); expect(mine[0].tapped).toBe(true);
    createToken(g, 1, { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] });
    settle(g);
    expect(g.players[0].battlefield.filter(x => def(x).name === 'Soldier').length).toBe(1);
  });

  it('Rosie Cotton puts a counter on another creature when you create a token', () => {
    const g = setup(); const bear = put(g, 0, BEAR()); const rosie = put(g, 0, official('Rosie Cotton of South Lane'));
    settle(g);
    createToken(g, 0, { name: 'Food', colors: [], types: ['Artifact'], sub: ['Food'] });
    settle(g);
    expect(bear.counters?.['+1/+1']).toBe(2); expect(rosie.counters?.['+1/+1'] ?? 0).toBe(0); // its own Food, then ours
  });
});

describe('popular batch 4a: graveyard casting', () => {
  const BOLT = () => card('B4 Bolt', 'Instant', '{R}', 'This spell deals 3 damage to any target.', { colors: ['R'] });
  it('Snapcaster Mage gives flashback for its mana cost; the spell is exiled after', () => {
    const g = setup();
    const bolt = mk(g, 0, BOLT()); g.players[0].graveyard.push(bolt);
    put(g, 0, official('Snapcaster Mage'));
    settle(g);
    expect(castZone(g, 0, bolt)).toBe('flashback');
    g.players[0].pool.push('R');
    expect(castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] })).toBe(true);
    settle(g);
    expect(g.players[0].exile.includes(bolt)).toBe(true);
  });

  it('Past in Flames gives each instant and sorcery in your graveyard flashback this turn only', () => {
    const g = setup();
    const b1 = mk(g, 0, BOLT()); const b2 = mk(g, 0, BOLT()); g.players[0].graveyard.push(b1, b2);
    const c = mk(g, 0, official('Past in Flames')); g.players[0].hand.push(c); g.players[0].pool.push('R', 'C', 'C', 'C');
    expect(castSpell(g, 0, c.uid)).toBe(true);
    settle(g);
    expect(castZone(g, 0, b1)).toBe('flashback'); expect(castZone(g, 0, b2)).toBe('flashback');
    g.turn++;
    expect(castZone(g, 0, b1)).toBe(null);
  });

  it('Chainer lets you cast one creature spell from your graveyard per activation', () => {
    const g = setup();
    const ch = put(g, 0, official('Chainer, Nightmare Adept'));
    const b1 = mk(g, 0, BEAR()); const b2 = mk(g, 0, BEAR()); g.players[0].graveyard.push(b1, b2);
    g.players[0].hand.push(mk(g, 0, FOREST()));
    expect(castZone(g, 0, b1)).toBe(null);
    expect(activate(g, 0, ch.uid, abilitiesOf(g, ch).findIndex(a => a.discard), { discards: [g.players[0].hand[0].uid] })).toBe(true);
    settle(g);
    expect(castZone(g, 0, b1)).toBe('graveyard');
    g.players[0].pool.push('G', 'C');
    expect(castSpell(g, 0, b1.uid)).toBe(true);
    settle(g);
    expect(castZone(g, 0, b2)).toBe(null);
    expect(b1.nx?.kw.includes('haste')).toBe(true);
  });
});

describe('popular batch 4a: top of library', () => {
  it('Case of the Locked Hothouse solves at your end step with seven lands', () => {
    const d = official('Case of the Locked Hothouse');
    const g = setup(); const cs = put(g, 0, d);
    for (let i = 0; i < 6; i++) put(g, 0, FOREST());
    emit(g, 'endStep', { player: 0 }); settle(g);
    expect(cs.solved).toBeFalsy();
    put(g, 0, FOREST());
    emit(g, 'endStep', { player: 0 }); settle(g);
    expect(cs.solved).toBe(true);
    const top = mk(g, 0, BEAR()); g.players[0].library.push(top);
    expect(castZone(g, 0, top)).toBe('library');
    expect(topLook(g, 0)).toBe(true);
  });

  it('Crystal Skull: only historic spells from the top', () => {
    const g = setup(); put(g, 0, official('Crystal Skull, Isu Spyglass'));
    const bear = mk(g, 0, BEAR()); g.players[0].library.push(bear);
    expect(castZone(g, 0, bear)).toBe(null);
    const rock = mk(g, 0, card('B4 Rock', 'Artifact', '{2}', '{T}: Add {C}.')); g.players[0].library.push(rock);
    expect(castZone(g, 0, rock)).toBe('library');
  });

  it('Abundance replaces draws with reveal-until', () => {
    const g = setup(); put(g, 0, official('Abundance'));
    g.players[0].library.push(mk(g, 0, FOREST()), mk(g, 0, BEAR()), mk(g, 0, BEAR()));
    draw(g, 0, 1);
    expect(g.players[0].hand.length).toBe(1);
  });

  it('Scroll Rack swaps cards from hand with the top of the library', () => {
    const g = setup(); const sr = put(g, 0, official('Scroll Rack'));
    const lib = [mk(g, 0, FOREST()), mk(g, 0, FOREST())]; g.players[0].library.push(...lib);
    const hand = [mk(g, 0, BEAR()), mk(g, 0, BEAR())]; g.players[0].hand.push(...hand);
    g.players[0].pool.push('C');
    const libN = g.players[0].library.length;
    expect(activate(g, 0, sr.uid, 0)).toBe(true);
    settle(g);
    expect(g.players[0].hand.length).toBe(2);
    expect(g.players[0].library.length).toBe(libN);
    expect(g.players[0].exile.length).toBe(0);
  });

  it("Teferi's Puzzle Box: hand to the bottom, draw that many", () => {
    const g = setup(); put(g, 0, official("Teferi's Puzzle Box"));
    const hand = [mk(g, 1, BEAR()), mk(g, 1, BEAR())]; g.players[1].hand.push(...hand);
    const top = [mk(g, 1, FOREST()), mk(g, 1, FOREST())]; g.players[1].library.push(...top);
    emit(g, 'drawStep', { player: 1 }); settle(g);
    expect(g.players[1].hand.length).toBe(2);
    expect(g.players[1].hand.every(c => top.includes(c))).toBe(true);
    expect(g.players[1].library.slice(0, 2).every(c => hand.includes(c))).toBe(true);
  });
});
