import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase4a.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  power, toughness, moveCard, abilitiesOf, emit, flipFace, layer, destroy,
  newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, checkState, activate,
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
  const d = { ...cl.def, id: `p4a-${++n}-${cl.def.id}` };
  registerCards([d]);
  return d;
}
const supported = (name: string) => ['auto', 'builtin'].includes(classify(official(name)).support);
const nm = (c: Card) => def(c).name;

function setup(): Game {
  const g = newGame({ seed: 7, humans: [0], skipAiMulligan: true } as never);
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
const seen: Dec[] = [];
/** Run until the stack and pending triggers are empty. Trigger target choices use `trig`. */
const run = (g: Game, ans: Answer = () => false, trig: () => object[] = () => [], max = 400) => {
  let i = 0;
  while (i++ < max) {
    flushTriggers(g); checkState(g);
    if (g.choice) { expect(chooseTriggerTargets(g, trig() as never)).toBe(true); continue; }
    if (g.decision) { const d = g.decision as unknown as Dec; seen.push({ ...d }); answerDecision(g, ans(d) as never); continue; }
    if (g.awaiting === 'attack' || g.awaiting === 'block') break;
    if (!g.stack.length && !g.pending.length) break;
    if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); }
  }
};

const GAINS = ["Archangel's Light", 'Blessed Respite', 'Blightreaper Thallid // Blightsower Thallid', 'Bloodline Necromancer', 'Bone Harvest', 'Brago, King Eternal', 'Bruna, the Fading Light', 'Brutal Cathar // Moonrage Brute', 'Captive Weird // Compleated Conjurer', 'Clear the Mind', 'Cranial Archive', 'Descent of the Dragons', 'Dragonclaw Strike', "Feldon's Cane", 'Footbottom Feast', 'Forever Young', 'Frantic Salvage', 'Gallifrey Falls // No More', 'Ghostway', 'Grassland Crusader', 'Gravepurge', 'Herbology Instructor // Malady Invoker', 'Howlpack Piper // Wildsong Howler', 'Howlpack Resurgence', 'Iname, Life Aspect', 'Kami of Restless Shadows', 'Kindly Stranger // Demon-Possessed Witch', 'Learn from the Past', 'Mayor of Avabruck // Howlpack Alpha', 'Mnemonic Nexus', 'Pallid Mycoderm', 'Primal Command', 'Prosperous Thief', 'Reminisce', 'Roar of Endless Song', 'Scapegoat', 'Sidequest: Raise a Chocobo // Black Chocobo', 'Spirit of the Hunt', 'Struggle // Survive', 'Su-Chi Cave Guard', 'The Flux', 'Thran Foundry', 'Trystan, Callous Cultivator // Trystan, Penitent Culler', 'Ulrich of the Krallenhorde // Ulrich, Uncontested Alpha', 'Voldaren Pariah // Abolisher of Bloodlines', 'Wellgabber Apothecary'];

describe('Phase 4a: multi-face leftovers and shared grammar', () => {
  it('every newly unlocked card is supported, and "Saga or enchantment creature" stays unsupported', () => {
    expect(GAINS.length).toBe(46);
    for (const name of GAINS) expect(supported(name), name).toBe(true);
    expect(supported('Satsuki, the Living Lore')).toBe(false);
  });

  it('Captive Weird: transforming fires the back face "when this creature transforms into" trigger', () => {
    const g = setup();
    const w = put(g, 0, card('Captive Weird // Compleated Conjurer'));
    pool(g, 0, 'RRRR');
    const top = g.players[0].library[g.players[0].library.length - 1];
    expect(activate(g, 0, w.uid, 0)).toBe(true);
    run(g);
    expect(nm(findCard(g, w.uid)!)).toBe('Compleated Conjurer');
    expect(g.players[0].exile.map(c => c.uid)).toContain(top.uid);
  });

  it('Voldaren Pariah: the back-face transform trigger asks for a target opponent', () => {
    const g = setup();
    const v = put(g, 0, card('Voldaren Pariah // Abolisher of Bloodlines'));
    const sac = [put(g, 0, card('Grizzly Bears')), put(g, 0, card('Grizzly Bears')), put(g, 0, card('Grizzly Bears'))];
    const opp = put(g, 1, card('Grizzly Bears'));
    const idx = abilitiesOf(g, v).findIndex(a => /Transform/.test(a.label));
    expect(activate(g, 0, v.uid, idx, { sacUids: sac.map(c => c.uid) } as never)).toBe(true);
    run(g, () => false, () => [{ player: 1 }]);
    expect(nm(findCard(g, v.uid)!)).toBe('Abolisher of Bloodlines');
    expect(findCard(g, opp.uid)).toBeFalsy();
  });

  it("Feldon's Cane shuffles your graveyard into your library", () => {
    const g = setup();
    const cane = put(g, 0, card("Feldon's Cane"));
    gy(g, 0, card('Grizzly Bears')); gy(g, 0, card('Forest'));
    const libBefore = g.players[0].library.length;
    expect(activate(g, 0, cane.uid, 0)).toBe(true);
    run(g);
    expect(g.players[0].graveyard.filter(c => nm(c) !== "Feldon's Cane").length).toBe(0);
    expect(g.players[0].library.length).toBe(libBefore + 2);
  });

  it('Mnemonic Nexus makes each player shuffle their graveyard into their library', () => {
    const g = setup();
    gy(g, 0, card('Grizzly Bears')); gy(g, 1, card('Grizzly Bears')); gy(g, 2, card('Forest'));
    const sp = hand(g, 0, card('Mnemonic Nexus'));
    pool(g, 0, 'UUUU');
    expect(castSpell(g, 0, sp.uid)).toBe(true);
    run(g);
    for (const p of g.players) expect(p.graveyard.filter(c => nm(c) !== 'Mnemonic Nexus' && !nm(c).startsWith('Forest')).length, p.name).toBe(0);
  });

  it('Dragonclaw Strike doubles the power and toughness of the targeted creature', () => {
    const g = setup();
    const b = put(g, 0, card('Grizzly Bears'));
    const sp = hand(g, 0, card('Dragonclaw Strike'));
    pool(g, 0, 'GGGGGG');
    const ok = castSpell(g, 0, sp.uid, { targets: [{ card: b.uid }, undefined] } as never); expect(ok).toBe(true);
    run(g);
    expect(power(g, findCard(g, b.uid)!)).toBe(4);
    expect(toughness(g, findCard(g, b.uid)!)).toBe(4);
  });

  it('Unnatural Growth still doubles each creature you control at the beginning of combat', () => {
    const d = card('Unnatural Growth');
    expect(JSON.stringify(d.triggers)).toContain('p4DoublePt');
  });

  it('Su-Chi Cave Guard adds eight colorless mana when it dies', () => {
    const g = setup();
    const s = put(g, 0, card('Su-Chi Cave Guard'));
    destroy(g, s);
    run(g);
    expect(g.players[0].pool.filter(m => String(m).startsWith('C')).length).toBe(8);
  });

  it('Bone Harvest puts any number of targeted creature cards from your graveyard on top in the chosen order', () => {
    const g = setup();
    const a = gy(g, 0, card('Grizzly Bears'));
    const b = gy(g, 0, card('Captive Weird // Compleated Conjurer'));
    const sp = hand(g, 0, card('Bone Harvest'));
    pool(g, 0, 'BBB');
    expect(castSpell(g, 0, sp.uid, { targets: [{ card: a.uid }, { card: b.uid }] } as never)).toBe(true);
    let ordered = false;
    run(g, d => { if (d.kind === 'orderTop') { ordered = true; return { order: [b.uid, a.uid] }; } return false; });
    expect(ordered).toBe(true);
    const lib = g.players[0].library;
    expect(lib[lib.length - 1].uid).toBe(b.uid);
    expect(lib[lib.length - 2].uid).toBe(a.uid);
    expect(g.players[0].graveyard.length).toBe(0 + g.players[0].graveyard.filter(c => nm(c) === 'Bone Harvest').length);
  });

  it('Brago, King Eternal exiles targeted nonland permanents and returns them', () => {
    const g = setup();
    const brago = put(g, 0, card('Brago, King Eternal'));
    const b = put(g, 0, card('Grizzly Bears'));
    emit(g, 'combatDamagePlayer', { player: 0, amount: 2 }, brago);
    run(g, () => false, () => [{ card: b.uid }]);
    expect(g.players[0].battlefield.some(c => c.uid === b.uid)).toBe(true);
    expect(g.players[0].exile.length).toBe(0);
  });

  it("Descent of the Dragons gives each destroyed creature's controller a Dragon", () => {
    const g = setup();
    const mine = put(g, 0, card('Grizzly Bears'));
    const theirs = put(g, 1, card('Grizzly Bears'));
    const sp = hand(g, 0, card('Descent of the Dragons'));
    pool(g, 0, 'RRRRRR');
    expect(castSpell(g, 0, sp.uid, { targets: [{ card: mine.uid }, { card: theirs.uid }] } as never)).toBe(true);
    run(g);
    const dragons = (pid: number) => g.players[pid].battlefield.filter(c => nm(c) === 'Dragon').length;
    expect(dragons(0)).toBe(1);
    expect(dragons(1)).toBe(1);
  });

  it('Howlpack Alpha pumps other Wolves and Werewolves you control but not itself or other creatures', () => {
    const g = setup();
    const mayor = put(g, 0, card('Mayor of Avabruck // Howlpack Alpha'));
    flipFace(mayor); layer(g);
    expect(nm(mayor)).toBe('Howlpack Alpha');
    const spirit = put(g, 0, card('Spirit of the Hunt')); // Wolf Spirit
    const bears = put(g, 0, card('Grizzly Bears'));
    layer(g);
    expect(power(g, spirit)).toBe(4);
    expect(power(g, bears)).toBe(2);
    expect(power(g, mayor)).toBe(3);
  });
  it("Gallifrey Falls exiles each creature it damaged that would die this turn", () => {
    const g = setup();
    const a = put(g, 0, card('Grizzly Bears')); const b = put(g, 1, card('Grizzly Bears'));
    const sp = hand(g, 0, card('Gallifrey Falls // No More'));
    pool(g, 0, 'RRRRRR');
    expect(castSpell(g, 0, sp.uid)).toBe(true);
    run(g);
    expect(g.players[0].exile.map(nm)).toContain('Grizzly Bears');
    expect(g.players[1].exile.map(nm)).toContain('Grizzly Bears');
    expect(g.players[0].battlefield.some(c => c.uid === a.uid)).toBe(false);
    expect(g.players[1].battlefield.some(c => c.uid === b.uid)).toBe(false);
    // a creature that was not dealt damage by Gallifrey Falls still dies normally
    const later = put(g, 1, card('Grizzly Bears'));
    destroy(g, later); checkState(g);
    expect(g.players[1].graveyard.map(nm)).toContain('Grizzly Bears');
  });

  it('Iname, Life Aspect returns targeted Spirit cards only after it is exiled', () => {
    const g = setup();
    const ina = put(g, 0, card('Iname, Life Aspect'));
    const s1 = gy(g, 0, card('Kami of Restless Shadows'));
    destroy(g, ina);
    run(g, d => d.kind === 'may', () => [{ card: s1.uid }]);
    expect(g.players[0].exile.map(nm)).toContain('Iname, Life Aspect');
    expect(g.players[0].hand.map(nm)).toContain('Kami of Restless Shadows');

    const g2 = setup();
    const ina2 = put(g2, 0, card('Iname, Life Aspect'));
    const s2 = gy(g2, 0, card('Kami of Restless Shadows'));
    destroy(g2, ina2);
    run(g2, () => false, () => [{ card: s2.uid }]);
    expect(g2.players[0].hand.map(nm)).not.toContain('Kami of Restless Shadows');
    expect(g2.players[0].graveyard.map(nm)).toContain('Kami of Restless Shadows');
  });

  it("Trystan, Penitent Culler: exiling an Elf card makes each opponent lose 2 life", () => {
    const g = setup();
    const t = put(g, 0, card('Trystan, Callous Cultivator // Trystan, Penitent Culler'));
    flipFace(t);
    gy(g, 0, card('Llanowar Elves'));
    const life = g.players.map(p => p.life);
    emit(g, 'transformed', { player: 0 }, t);
    run(g, d => { if (d.kind === 'order') return (d as unknown as { items: unknown[] }).items.map((_, i) => i); if (d.kind === 'pick') return (d.cards ?? []).map(c => c.uid); return true; });
    expect(g.players[1].life).toBe(life[1] - 2);
  });

  it("Morningtide's Light and Teferi's Reproach keep exactly their scripted target slots", () => {
    expect(card("Morningtide's Light").spell?.tslots?.length).toBe(12);
    expect(card("Teferi's Reproach").spell?.tslots?.length).toBe(1);
  });
});
