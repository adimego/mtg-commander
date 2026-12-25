import { describe, it, expect } from 'vitest';
import fixture from './fixtures/phase2b.json';
import { compileScry, classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  layer, newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, def, abilitiesOf, activate, canActivate, power, discardCard, checkState, playLand,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import { enter, moveCard } from '../src/engine/rules/zones';
import { declareAttackers, declareBlockers, defenders } from '../src/engine/engine';
import '../src/engine/ai';

const ALL = fixture as unknown as Record<string, ScryCard>;
let n = 0;
const official = (name: string): ScryCard => { const c = ALL[name]; if (!c) throw new Error('missing ' + name); return c; };
function card(name: string): CardDef {
  const cl = compileScry(official(name));
  const d = { ...cl.def, id: `p2b-${++n}-${cl.def.id}` };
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
const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
const lib = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].library.push(c); return c; };
function fillMana(g: Game, pid = 0, k = 12) { for (let i = 0; i < k; i++) g.players[pid].pool.push('W', 'U', 'B', 'R', 'G', 'C'); }
const settle = (g: Game, max = 300) => { flushTriggers(g); checkState(g); let i = 0; while ((g.stack.length || g.pending.length || g.decision) && i++ < max) { if (g.decision) { const d = g.decision; if (d.kind === 'may') answerDecision(g, true as never); else if (g.players[d.pid].human) break; else answerDecision(g, undefined as never); } else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } } };
const count = (g: Game, pid: number, name: string) => g.players[pid].battlefield.filter(c => def(c).name === name).length;
const cast = (g: Game, pid: number, name: string, targets: Card[] = []) => { const c = hand(g, pid, card(name)); fillMana(g, pid); return castSpell(g, pid, c.uid, { targets: targets.map(t => ({ card: t.uid })) }); };
const life = (g: Game) => g.players.map(p => p.life);

const GAINS = ['Attuned Hunter', 'Crawling Sensation', 'Cryptcaller Chariot', 'Deep Gnome Terramancer', 'Dying to Serve', 'Haste Magic', 'Hedge Shredder', 'Hostile Investigator', 'Imotekh the Stormlord', 'Inti, Seneschal of the Sun', 'Magmakin Artillerist', 'Marauding Mako', 'Mishra, Excavation Prodigy', 'Opera Love Song', 'Rakshasa Vizier', 'Rielle, the Everwise', 'Scrounging Skyray', 'Seer of Stolen Sight', 'Sidisi, Brood Tyrant', 'Spider-Man, New Champion', 'Thran Vigil', 'Tinybones, Pocket Nuisance', 'Turntimber Sower', 'Urza, Powerstone Prodigy'];
const ctrs = (c: Card, k = '+1/+1') => (c.counters as Record<string, number> | undefined)?.[k] ?? 0;
const tokens = (g: Game, pid: number, name: string) => g.players[pid].battlefield.filter(c => c.token && def(c).name === name).length;

describe('phase 2b batched zone events', () => {
  it('every newly unlocked card classifies as fully supported', () => {
    for (const nm of GAINS) expect(supported(nm), nm).toBe(true);
  });

  it('discard batch: "that much" counts the cards of one simultaneous discard, and separate discards trigger separately', () => {
    const g = setup();
    put(g, 0, card('Magmakin Artillerist'));
    discardCard(g, hand(g, 0, card('Grizzly Bears'))); discardCard(g, hand(g, 0, card('Grizzly Bears')));
    settle(g);
    expect(life(g)).toEqual([40, 38, 38, 38]);
    discardCard(g, hand(g, 0, card('Grizzly Bears')));
    settle(g);
    expect(life(g)).toEqual([40, 37, 37, 37]);
  });

  it('discard as an additional cost is one batch (Cathartic Reunion discards two)', () => {
    const g = setup();
    put(g, 0, card('Cryptcaller Chariot'));
    hand(g, 0, card('Grizzly Bears')); hand(g, 0, card('Grizzly Bears'));
    expect(cast(g, 0, 'Cathartic Reunion')).toBe(true);
    settle(g);
    expect(tokens(g, 0, 'Zombie')).toBe(2);
    expect(g.players[0].battlefield.filter(c => c.token && c.tapped).length).toBe(2);
  });

  it('counters equal to the number of discarded cards', () => {
    const g = setup();
    const mako = put(g, 0, card('Marauding Mako'));
    hand(g, 0, card('Grizzly Bears')); hand(g, 0, card('Grizzly Bears'));
    cast(g, 0, 'Cathartic Reunion'); settle(g);
    expect(ctrs(mako)).toBe(2);
  });

  it('"for the first time each turn" fires once per turn with the first batch size', () => {
    const g = setup();
    put(g, 0, card('Rielle, the Everwise'));
    for (let i = 0; i < 6; i++) hand(g, 0, card('Grizzly Bears'));
    const h0 = g.players[0].hand.length;
    cast(g, 0, 'Cathartic Reunion'); settle(g);
    // hand: -1 Reunion, -2 discarded, +3 drawn, +2 Rielle
    expect(g.players[0].hand.length).toBe(h0 + 3);
    cast(g, 0, 'Cathartic Reunion'); settle(g);
    // second batch: -2 discarded +3 drawn, no Rielle draw
    expect(g.players[0].hand.length).toBe(h0 + 4);
  });

  it('"once each turn" discard triggers: Dying to Serve makes one Zombie for two batches in a turn', () => {
    const g = setup();
    put(g, 0, card('Dying to Serve'));
    discardCard(g, hand(g, 0, card('Grizzly Bears'))); settle(g);
    discardCard(g, hand(g, 0, card('Grizzly Bears'))); settle(g);
    expect(tokens(g, 0, 'Zombie')).toBe(1);
  });

  it('artifact-card discard filter: Urza ignores nonartifact discards', () => {
    const g = setup();
    const uz = put(g, 0, card('Urza, Powerstone Prodigy')); put(g, 0, card('Magmakin Artillerist'));
    discardCard(g, hand(g, 0, card('Grizzly Bears'))); settle(g);
    expect(tokens(g, 0, 'Powerstone')).toBe(0);
    discardCard(g, hand(g, 0, card('Sol Ring'))); settle(g);
    expect(tokens(g, 0, 'Powerstone')).toBe(1);
  });

  it('"a player discards one or more cards": Tinybones triggers for an opponent\'s discard', () => {
    const g = setup();
    put(g, 0, card('Tinybones, Pocket Nuisance'));
    discardCard(g, hand(g, 1, card('Grizzly Bears'))); discardCard(g, hand(g, 1, card('Grizzly Bears')));
    settle(g);
    expect(life(g)).toEqual([40, 39, 39, 39]);
  });

  it('"one or more players discard one or more cards": Hostile Investigator investigates once for a Windfall', () => {
    const g = setup();
    put(g, 0, card('Hostile Investigator'));
    for (const pid of [0, 1, 2]) { hand(g, pid, card('Grizzly Bears')); hand(g, pid, card('Grizzly Bears')); }
    cast(g, 0, 'Windfall'); settle(g);
    expect(tokens(g, 0, 'Clue')).toBe(1);
  });

  it('Inti: discarding exiles the top card, playable until the beginning of your next end step', () => {
    const g = setup();
    put(g, 0, card('Inti, Seneschal of the Sun'));
    const top = lib(g, 0, card('Grizzly Bears'));
    discardCard(g, hand(g, 0, card('Grizzly Bears'))); discardCard(g, hand(g, 0, card('Grizzly Bears')));
    settle(g);
    expect(g.players[0].exile).toContain(top);
    expect(top.mayPlay).toBeGreaterThanOrEqual(g.turn);
    expect(top.playEnd?.pid).toBe(0);
    // advance until player 0's next end step begins
    let i = 0; while (!(g.step === 'end' && g.active === 0) && i++ < 400) { if (g.decision) answerDecision(g, false as never); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    expect(g.step).toBe('end');
    expect(top.mayPlay).toBeUndefined();
  });

  it('Haste Magic: the exiled card can be played until your next end step', () => {
    const g = setup();
    const bear = put(g, 0, card('Grizzly Bears'));
    const top = lib(g, 0, card('Forest'));
    cast(g, 0, 'Haste Magic', [bear]); settle(g);
    expect(g.players[0].exile).toContain(top);
    expect(top.playEnd?.pid).toBe(0);
  });

  it('Hedge Shredder: milled lands return tapped, once per mill batch, and only lands from the library', () => {
    const g = setup();
    put(g, 0, card('Hedge Shredder'));
    lib(g, 0, card('Forest')); lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Forest'));
    cast(g, 0, "Stitcher's Supplier"); settle(g);
    const forests = g.players[0].battlefield.filter(c => def(c).name === 'Forest');
    expect(forests.length).toBe(2);
    expect(forests.every(c => c.tapped)).toBe(true);
    expect(g.players[0].graveyard.map(c => def(c).name)).toEqual(['Grizzly Bears']);
    // a land discarded from hand is not put there from the library
    discardCard(g, hand(g, 0, card('Forest'))); settle(g);
    expect(g.players[0].graveyard.some(c => def(c).name === 'Forest')).toBe(true);
  });

  it('Sidisi: creature cards milled from the library make one Zombie per batch', () => {
    const g = setup();
    put(g, 0, card('Sidisi, Brood Tyrant'));
    lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Grizzly Bears')); lib(g, 0, card('Forest'));
    cast(g, 0, "Stitcher's Supplier"); settle(g);
    // Sidisi's own enters trigger milled two creature cards: one Zombie for that batch, one for the Supplier's
    expect(tokens(g, 0, 'Zombie')).toBe(2);
    const before = tokens(g, 0, 'Zombie');
    lib(g, 0, card('Forest')); lib(g, 0, card('Forest')); lib(g, 0, card('Forest'));
    discardCard(g, hand(g, 0, card('Grizzly Bears'))); settle(g);
    expect(tokens(g, 0, 'Zombie')).toBe(before);
  });

  it('lands put into your graveyard from anywhere: Turntimber Sower', () => {
    const g = setup();
    put(g, 0, card('Turntimber Sower'));
    const f = put(g, 0, card('Forest'));
    moveCard(g, f, 'graveyard'); settle(g);
    expect(tokens(g, 0, 'Plant')).toBe(1);
    discardCard(g, hand(g, 0, card('Forest'))); settle(g);
    expect(tokens(g, 0, 'Plant')).toBe(2);
  });

  it('Crawling Sensation triggers only the first time each turn', () => {
    const g = setup();
    put(g, 0, card('Crawling Sensation'));
    discardCard(g, hand(g, 0, card('Forest'))); settle(g);
    discardCard(g, hand(g, 0, card('Forest'))); settle(g);
    expect(tokens(g, 0, 'Insect')).toBe(1);
  });

  it('leave the graveyard: Imotekh counts artifact cards leaving in one batch', () => {
    const g = setup();
    put(g, 0, card('Imotekh the Stormlord'));
    const a = gy(g, 0, card('Sol Ring'));
    moveCard(g, a, 'hand'); settle(g);
    expect(tokens(g, 0, 'Necron Warrior')).toBe(2);
    const b = gy(g, 0, card('Grizzly Bears'));
    moveCard(g, b, 'hand'); settle(g);
    expect(tokens(g, 0, 'Necron Warrior')).toBe(2);
  });

  it('leave the graveyard during your turn: Attuned Hunter gets a counter', () => {
    const g = setup();
    const ah = put(g, 0, card('Attuned Hunter'));
    const b = gy(g, 0, card('Grizzly Bears'));
    moveCard(g, b, 'hand'); settle(g);
    expect(ctrs(ah)).toBe(1);
  });

  it('exile from your graveyard: Rakshasa Vizier gets counters equal to the cards exiled', () => {
    const g = setup();
    const rv = put(g, 0, card('Rakshasa Vizier'));
    gy(g, 0, card('Grizzly Bears')); gy(g, 0, card('Forest'));
    const crypt = put(g, 0, card("Tormod's Crypt"));
    expect(activate(g, 0, crypt.uid, 0, { targets: [{ player: 0 }] } as never)).toBe(true); settle(g);
    expect(ctrs(rv)).toBe(3); // the two cards plus Tormod's Crypt, which went to the graveyard as a cost and was exiled with it
  });

  it('Deep Gnome Terramancer: lands entering under an opponent without being played, not played lands', () => {
    const g = setup();
    put(g, 0, card('Deep Gnome Terramancer'));
    const f = hand(g, 1, card('Forest'));
    // opponent's turn? land plays happen on the active player's turn; make player 1 active by advancing
    let i = 0; while (!(g.active === 1 && g.step === 'main1' && !g.stack.length) && i++ < 400) { if (g.decision) answerDecision(g, false as never); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    playLand(g, 1, f.uid); settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Plains')).toBe(false);
  });

  it('migrated existing cards keep working: Gitrog draws once for lands milled together; Doctor Doom on land discards', () => {
    const g = setup();
    put(g, 0, card('The Gitrog Monster'));
    lib(g, 0, card('Forest')); lib(g, 0, card('Forest')); lib(g, 0, card('Grizzly Bears'));
    const h0 = g.players[0].hand.length;
    cast(g, 0, "Stitcher's Supplier"); settle(g);
    expect(g.players[0].hand.length).toBe(h0 + 1);
    const g2 = setup();
    put(g2, 0, card('Doctor Doom, King of Latveria'));
    discardCard(g2, hand(g2, 0, card('Forest'))); discardCard(g2, hand(g2, 0, card('Forest'))); settle(g2);
    expect(life(g2)).toEqual([40, 38, 38, 38]);
  });

  it('leave and return within one window: a card that leaves the graveyard and comes back still counts as having left', () => {
    const g = setup();
    const ah = put(g, 0, card('Attuned Hunter'));
    const b = gy(g, 0, card('Grizzly Bears'));
    moveCard(g, b, 'hand');
    discardCard(g, b); // back in the graveyard before the batch is flushed
    expect(g.players[0].graveyard).toContain(b);
    settle(g);
    expect(ctrs(ah)).toBe(1);
  });

  it('Deep Gnome Terramancer: an opponent putting a land onto the battlefield (not playing it) triggers it once', () => {
    const g = setup();
    put(g, 0, card('Deep Gnome Terramancer'));
    let i = 0; while (!(g.active === 1 && g.step === 'main1' && !g.stack.length) && i++ < 400) { if (g.decision) answerDecision(g, false as never); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } }
    lib(g, 1, card('Forest'));
    const r = hand(g, 1, card('Rampant Growth')); fillMana(g, 1);
    expect(castSpell(g, 1, r.uid, {})).toBe(true);
    settle(g);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Plains')).toBe(true);
  });

  it('impulse "until your next end step": lasts through your turn and ends when your end step begins', () => {
    const g = setup();
    const bear = put(g, 0, card('Grizzly Bears'));
    const top = lib(g, 0, card('Forest'));
    cast(g, 0, 'Haste Magic', [bear]); settle(g);
    expect(top.mayPlay).toBeDefined();
    const adv = (pred: () => boolean) => { let i = 0; while (!pred() && i++ < 600) { if (g.decision) answerDecision(g, false as never); else if (g.awaiting === 'attack') declareAttackers(g, g.active, []); else if (g.awaiting === 'block') { const left = defenders(g).filter(d => !g.blockersDone.includes(d)); if (left.length) declareBlockers(g, left[0], []); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } } else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } } };
    adv(() => g.step === 'main2' && g.active === 0);
    expect(top.mayPlay).toBeDefined();
    adv(() => g.active === 0 && g.step === 'end');
    expect(top.mayPlay).toBeUndefined();
  });

  it('impulse "until your next end step" granted on an opponent\'s turn lasts until your next end step', () => {
    const g = setup();
    const adv = (pred: () => boolean) => { let i = 0; while (!pred() && i++ < 600) { if (g.decision) answerDecision(g, false as never); else if (g.awaiting === 'attack') declareAttackers(g, g.active, []); else if (g.awaiting === 'block') { const left = defenders(g).filter(d => !g.blockersDone.includes(d)); if (left.length) declareBlockers(g, left[0], []); else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } } else if (g.priority != null) pass(g, g.priority); else { flushTriggers(g); checkState(g); } } };
    adv(() => g.active === 1 && g.step === 'main1');
    put(g, 0, card('Inti, Seneschal of the Sun'));
    hand(g, 0, card('Grizzly Bears'));
    const top = lib(g, 0, card('Forest'));
    const mr = hand(g, 1, card('Mind Rot')); fillMana(g, 1);
    const ok = castSpell(g, 1, mr.uid, { targets: [{ player: 0 }] } as never); settle(g);
        expect(top.playEnd?.pid).toBe(0);
    adv(() => g.active === 2 && g.step === 'end');
    expect(top.mayPlay).toBeDefined();
    adv(() => g.active === 0 && g.step === 'main1');
    expect(top.mayPlay).toBeDefined();
    adv(() => g.active === 0 && g.step === 'end');
    expect(top.mayPlay).toBeUndefined();
  });
});

describe('phase 2b tokens', () => {
  it('Seer of Stolen Sight sees creature tokens put into a graveyard from the battlefield', async () => {
    const g = setup();
    put(g, 0, card('Seer of Stolen Sight'));
    const z = put(g, 0, card('Grizzly Bears'));
    z.token = true;
    moveCard(g, z, 'graveyard');
    settle(g);
    expect(g.log.some(l => /Seer of Stolen Sight: Whenever one or more artifacts/.test(l) && /Trigger/.test(l))).toBe(true);
  });
});
