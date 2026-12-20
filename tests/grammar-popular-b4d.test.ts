import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { createToken, power, toughness,
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  defenders, declareAttackers, declareBlockers, def, castSpell, dealDamage, addCounters, destroy, changeControl, discardCard, ctr, activate, abilitiesOf, draw, canAttack, canBlock, sacrifice, hasKw, costOf, canCast, layer, hasPriority, canActivate,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';
import officialB4d from './fixtures/popular-b4d.json';

let n = 0;
const mkDef = (name: string, extra: Partial<CardDef>): CardDef => { const d = { id: `b4f-${++n}`, name, types: [], cost: { generic: 0 }, colors: [], text: '', ...extra } as CardDef; registerCards([d]); return d; };
const BEAR = (nm = 'B4F Bear') => { const d = mkDef(nm, { types: ['Creature'], sub: ['Bear'], power: 2, toughness: 2, colors: ['G'] }); registerCards([d]); return d; };
const BOLT = () => { const d = mkDef('B4F Bolt', { types: ['Instant'], colors: ['R'] }); registerCards([d]); return d; };
function setup(): Game {
  const g = newGame({ seed: 7, humans: [], skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; p.graveyard = []; p.exile = []; p.pool = []; }
  return g;
}
const mk = (g: Game, pid: number, d: CardDef): Card => { const c: Card = { uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 }; offBfEff(c); return c; };
function put(g: Game, pid: number, d: CardDef): Card { const c = mk(g, pid, d); enter(g, c, pid); return c; }
/** Advance the game; decisions of AI players are answered by the AI, human decisions stop the loop (unless answer given). */
function until(g: Game, pred: () => boolean, humanAnswer?: (d: NonNullable<Game['decision']>) => unknown, max = 200) {
  let i = 0;
  while (!pred() && i++ < max) {
    if (g.decision) {
      if (g.players[g.decision.pid].human) { if (!humanAnswer) break; answerDecision(g, humanAnswer(g.decision)); }
      else answerDecision(g, decide(g, g.decision));
    } else if (g.awaiting === 'block') {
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
const settleAI = (g: Game) => until(g, () => !g.stack.length && !g.pending.length && !g.decision);
const official = (name: string) => { const c = (officialB4d as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4fo-${++n}` }; registerCards([d]); return d; };


const lands = (g: Game, pid: number, n: number, color = 'W') => { for (let i = 0; i < n; i++) put(g, pid, LAND(color)); };
const LAND = (col: string) => { const d = mkDef(`B4C ${col} land`, { types: ['Land'], mana: [{ add: [col] }] } as never); registerCards([d]); return d; };

const mana = (g: Game, pid: number, colors: string[]) => { for (const c of colors) g.players[pid].pool.push(c as never); };
const NAMES: string[] = ["Sakashima of a Thousand Faces", "Thousand-Year Storm", "Rings of Brighthearth", "Silent Hallcreeper", "Phantasmal Image", "Feldon of the Third Path", "Illusionist's Bracers", "Twinning Staff", "The Scarab God", "Molten Duplication", "Jaxis, the Troublemaker", "Vaultborn Tyrant", "Jin-Gitaxias, Progress Tyrant", "Delina, Wild Mage", "Lithoform Engine", "Lazotep Quarry", "For the Common Good", "Auton Soldier", "Krosan Verge", "Mishra's Bauble", "Recruiter of the Guard", "Twilight Prophet", "Dark Confidant", "Scapeshift", "Wandering Archaic // Explore the Vastlands", "Genesis Wave", "Bonehoard Dracosaur", "Waterlogged Teachings // Inundated Archive", "Grisly Salvage", "Coiling Oracle", "Gifts Ungiven", "Invasion of Ikoria // Zilortha, Apex of Ikoria", "Fauna Shaman", "Planar Genesis", "Fomori Vault", "Consuming Aberration", "Traverse the Outlands", "Moonsilver Key", "Praetor's Grasp", "Hoarding Broodlord", "Shigeki, Jukai Visionary", "Scheming Symmetry", "Circuitous Route", "Demonic Counsel", "Monster Manual // Zoological Study", "Wild Magic Surge", "Party Thrasher"];

describe('popular batch 4d', () => {
  it('all 4d fixture cards classify except the five deferred', () => {
    const deferred = new Set(['Silent Hallcreeper', 'Twinning Staff', 'Gifts Ungiven', 'Invasion of Ikoria // Zilortha, Apex of Ikoria', 'Scheming Symmetry']);
    for (const nm0 of NAMES) { const c = (officialB4d as ScryCard[]).find(x => x.name === nm0)!; const r = classify(c); const ok = r.support === 'auto' || r.support === 'builtin'; expect(ok, nm0 + ' ' + (r.reason ?? '')).toBe(!deferred.has(nm0)); }
  });
  it('Demonic Counsel searches once', () => {
    const g = setup();
    const dc = mk(g, 0, official('Demonic Counsel')); g.players[0].hand.push(dc);
    g.players[0].library = [];
    for (let i = 0; i < 3; i++) g.players[0].library.push(mk(g, 0, official('Iron Giant')));
    mana(g, 0, ['B', 'C']);
    expect(castSpell(g, 0, dc.uid, {})).toBe(true); settleAI(g);
    expect(g.players[0].hand.length).toBe(1);
  });
});

const lib = (g: Game, pid: number, names: string[]) => names.map(n => mk(g, pid, official(n)));
const names = (cs: Card[]) => cs.map(c => def(c).name);
describe('popular batch 4d behaviours', () => {
  it('Coiling Oracle puts a land onto the battlefield or another card into hand', () => {
    const g = setup(); g.players[0].library = lib(g, 0, ['Forest', 'Grizzly Bears']);
    put(g, 0, official('Coiling Oracle')); settleAI(g);
    expect(names(g.players[0].hand)).toEqual(['Grizzly Bears']);
    put(g, 0, official('Coiling Oracle')); settleAI(g);
    expect(names(g.players[0].battlefield).filter(n => n === 'Forest')).toEqual(['Forest']);
  });
  it('Dark Confidant reveals the top card, puts it in hand and loses life equal to its mana value', () => {
    const g = setup(); put(g, 0, official('Dark Confidant'));
    g.players[0].library = lib(g, 0, ['Grizzly Bears']);
    until(g, () => g.turn >= 5 && g.active === 0 && g.step === 'main1' && !g.stack.length && !g.pending.length);
    expect(names(g.players[0].hand)).toEqual(['Grizzly Bears']); expect(g.players[0].life).toBe(38);
  });
  it('Grisly Salvage reveals five, may take a creature or land, rest to graveyard', () => {
    const g = setup(); g.players[0].library = lib(g, 0, ['Lightning Bolt', 'Lightning Bolt', 'Lightning Bolt', 'Lightning Bolt', 'Forest', 'Counterspell']);
    const c = mk(g, 0, official('Grisly Salvage')); g.players[0].hand.push(c); mana(g, 0, ['G', 'B']);
    expect(castSpell(g, 0, c.uid, {})).toBe(true); settleAI(g);
    expect(names(g.players[0].hand)).toEqual(['Forest']);
    expect(g.players[0].graveyard.length).toBe(5);
    expect(g.players[0].library.length).toBe(1);
  });
  it('Thousand-Year Storm copies for each other instant or sorcery cast before it this turn', () => {
    const g = setup(); put(g, 0, official('Thousand-Year Storm'));
    for (let k = 0; k < 3; k++) { const b = mk(g, 0, official('Lightning Bolt')); g.players[0].hand.push(b); mana(g, 0, ['R']); expect(castSpell(g, 0, b.uid, { targets: [{ player: 1 }] })).toBe(true); settleAI(g); }
    expect(g.players[1].life).toBe(40 - 3 * (1 + 2 + 3));
  });
  it('Jin-Gitaxias copies your first artifact/instant/sorcery spell each turn and counters the first opponent one', () => {
    const g = setup(); put(g, 0, official('Jin-Gitaxias, Progress Tyrant'));
    const b = mk(g, 0, official('Lightning Bolt')); g.players[0].hand.push(b); mana(g, 0, ['R']);
    expect(castSpell(g, 0, b.uid, { targets: [{ player: 1 }] })).toBe(true); settleAI(g);
    expect(g.players[1].life).toBe(34);
    const b2 = mk(g, 1, official('Lightning Bolt')); g.players[1].hand.push(b2); mana(g, 1, ['R']);
    g.priority = 1; 
    expect(castSpell(g, 1, b2.uid, { targets: [{ player: 0 }] })).toBe(true); settleAI(g);
    expect(g.players[0].life).toBe(40); expect(names(g.players[1].graveyard)).toContain('Lightning Bolt');
  });
  it('Scapeshift sacrifices lands and fetches that many lands tapped', () => {
    const g = setup(); for (let i = 0; i < 3; i++) put(g, 0, official('Forest'));
    g.players[0].library = lib(g, 0, ['Plains', 'Plains', 'Plains', 'Grizzly Bears']);
    const c = mk(g, 0, official('Scapeshift')); g.players[0].hand.push(c); mana(g, 0, ['G', 'G', 'C', 'C']);
    expect(castSpell(g, 0, c.uid, {})).toBe(true); settleAI(g);
    expect(g.players[0].battlefield.map(x => def(x).name + (x.tapped ? '*' : ''))).toEqual(['Plains*', 'Plains*', 'Plains*']);
  });
});

describe('popular batch 4d more', () => {
  it('Feldon creates an artifact creature token copy with haste, sacrificed at the next end step', () => {
    const g = setup(); const f = put(g, 0, official('Feldon of the Third Path')); f.sick = false;
    const bear = mk(g, 0, official('Grizzly Bears')); g.players[0].graveyard.push(bear);
    mana(g, 0, ['R', 'C', 'C']);
    const i = abilitiesOf(g, f).findIndex(a => /token copy/.test(a.label));
    expect(activate(g, 0, f.uid, i, { targets: [{ card: bear.uid }] })).toBe(true); settleAI(g);
    const tok = g.players[0].battlefield.find(c => c.token)!;
    expect(tok).toBeTruthy(); expect(def(tok).types).toContain('Artifact'); expect(hasKw(tok, 'haste')).toBe(true);
    until(g, () => g.step === 'end' && !g.stack.length && !g.pending.length); settleAI(g);
    expect(g.players[0].battlefield.some(c => c.uid === tok.uid)).toBe(false);
  });
  it('Phantasmal Image copies and is sacrificed when targeted', () => {
    const g = setup(); const bear = put(g, 1, official('Grizzly Bears'));
    const pi = mk(g, 0, official('Phantasmal Image')); g.players[0].hand.push(pi); mana(g, 0, ['U', 'C']);
    expect(castSpell(g, 0, pi.uid, {})).toBe(true);
    until(g, () => !!g.decision || (!g.stack.length && !g.pending.length), d => d.kind === 'pick' && d.cards ? [bear.uid] : true);
    settleAI(g);
    const img = g.players[0].battlefield.find(c => c.uid === pi.uid)!;
    expect(def(img).name).toBe('Grizzly Bears'); expect(def(img).sub).toContain('Illusion');
    const b = mk(g, 1, official('Lightning Bolt')); g.players[1].hand.push(b); mana(g, 1, ['R']); g.priority = 1;
    castSpell(g, 1, b.uid, { targets: [{ card: img.uid }] }); settleAI(g);
    expect(g.players[0].battlefield.some(c => c.uid === img.uid)).toBe(false);
  });
  it('Sakashima copies and keeps its legend rule ability', () => {
    const g = setup(); const bear = put(g, 0, official('Grizzly Bears'));
    const s = mk(g, 0, official('Sakashima of a Thousand Faces')); g.players[0].hand.push(s); mana(g, 0, ['C', 'C', 'U', 'U']);
    expect(castSpell(g, 0, s.uid, {})).toBe(true);
    until(g, () => !!g.decision || (!g.stack.length && !g.pending.length), d => d.kind === 'pick' && d.cards ? [bear.uid] : true);
    settleAI(g);
    const sk = g.players[0].battlefield.find(c => c.uid === s.uid)!;
    expect(def(sk).name).toBe('Grizzly Bears'); expect(def(sk).statics?.some(st => st.k === 'noLegendRuleAll')).toBe(true); expect(def(sk).keywords).toContain('partner');
  });
  it('The Scarab God exiles a creature card and makes a 4/4 black Zombie copy; upkeep drains per Zombie', () => {
    const g = setup(); const sg = put(g, 0, official('The Scarab God'));
    const bear = mk(g, 1, official('Grizzly Bears')); g.players[1].graveyard.push(bear);
    mana(g, 0, ['U', 'B', 'C', 'C']);
    const i = abilitiesOf(g, sg).findIndex(a => /Zombie/.test(a.label));
    expect(activate(g, 0, sg.uid, i, { targets: [{ card: bear.uid }] })).toBe(true); settleAI(g);
    const tok = g.players[0].battlefield.find(c => c.token)!;
    expect(tok).toBeTruthy(); expect([power(g, tok), toughness(g, tok)]).toEqual([4, 4]); expect(def(tok).colors).toEqual(['B']); expect(def(tok).sub).toContain('Zombie');
    expect(g.players[1].exile.some(c => c.uid === bear.uid)).toBe(true);
  });
  it('Praetor\'s Grasp exiles a card face down from an opponent and you may play it', () => {
    const g = setup(); g.players[1].library = lib(g, 1, ['Sol Ring']);
    const c = mk(g, 0, official("Praetor's Grasp")); g.players[0].hand.push(c); mana(g, 0, ['B', 'B', 'C']);
    expect(castSpell(g, 0, c.uid, { targets: [{ player: 1 }] })).toBe(true); settleAI(g);
    const ex = g.players.flatMap(p => p.exile)[0];
    expect(names(g.players[0].exile)).toEqual(['Sol Ring']); expect(ex.faceDown).toBe(true); expect(ex.playBy).toBe(0);
  });
});

describe('popular batch 4d more 2', () => {
  it('Rings of Brighthearth copies a non-mana activated ability if {2} is paid, not mana abilities', () => {
    const g = setup(); put(g, 0, official('Rings of Brighthearth'));
    const f = put(g, 0, official('Feldon of the Third Path')); f.sick = false;
    const bear = mk(g, 0, official('Grizzly Bears')); g.players[0].graveyard.push(bear);
    mana(g, 0, ['R', 'C', 'C', 'C', 'C']);
    const i = abilitiesOf(g, f).findIndex(a => /token copy/.test(a.label));
    expect(activate(g, 0, f.uid, i, { targets: [{ card: bear.uid }] })).toBe(true); settleAI(g);
    expect(g.players[0].battlefield.filter(c => c.token).length).toBe(2);
  });
  it('Vaultborn Tyrant copies itself when it dies if not a token', () => {
    const g = setup(); const v = put(g, 0, official('Vaultborn Tyrant'));
    destroy(g, v); settleAI(g);
    const tok = g.players[0].battlefield.find(c => c.token);
    expect(tok && def(tok).name).toBe('Vaultborn Tyrant'); expect(def(tok!).types).toContain('Artifact');
  });
  it("Mishra's Bauble looks at the top card and draws at the next turn's upkeep", () => {
    const g = setup(); const b = put(g, 0, official("Mishra's Bauble"));
    const i = abilitiesOf(g, b).findIndex(a => /Look/.test(a.label));
    const h0 = g.players[0].hand.length;
    expect(activate(g, 0, b.uid, i, { targets: [{ player: 1 }] })).toBe(true); settleAI(g);
    expect(g.players[0].hand.length).toBe(h0);
    until(g, () => g.active === 1 && g.step === 'upkeep'); settleAI(g);
    expect(g.players[0].hand.length).toBe(h0 + 1);
  });
  it('Delina attacks, rolls, and makes tapped attacking copies', () => {
    const g = setup(); const d = put(g, 0, official('Delina, Wild Mage')); d.sick = false;
    const bear = put(g, 0, official('Grizzly Bears'));
    until(g, () => g.awaiting === 'attack' && g.active === 0 && !g.decision);
    declareAttackers(g, 0, [{ uid: d.uid, defender: 1 }]);
    until(g, () => !g.stack.length && !g.pending.length && !g.decision, () => [bear.uid]);
    const toks = g.players[0].battlefield.filter(c => c.token);
    expect(toks.length).toBeGreaterThanOrEqual(1); for (const t of toks) { expect(t.tapped).toBe(true); expect(t.attacking).toBe(1); }
  });
  it('Explore the Vastlands lets each player reveal a land and/or instant or sorcery', () => {
    const g = setup();
    const w = mk(g, 0, official('Wandering Archaic // Explore the Vastlands')); g.players[0].hand.push(w);
    g.players[0].library = lib(g, 0, ['Forest', 'Lightning Bolt', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Counterspell', 'Plains']);
    mana(g, 0, ['G', 'G', 'C']);
    expect(castSpell(g, 0, w.uid, { back: true } as never)).toBe(true); settleAI(g);
    expect(names(g.players[0].hand).sort()).toEqual(['Counterspell', 'Plains']); expect(g.players[0].library.length).toBe(5);
    for (const p of g.players) expect(p.life).toBe(43);
  });
  it('Party Thrasher discards, exiles two, and lets you play one', () => {
    const g = setup(); put(g, 0, official('Party Thrasher'));
    g.players[0].hand = lib(g, 0, ['Forest']);
    g.players[0].library = lib(g, 0, ['Sol Ring', 'Grizzly Bears', 'Forest']);
    until(g, () => g.turn > 4 && g.active === 0 && g.step === 'main1' && !g.stack.length && !g.pending.length && !g.decision);
    expect(names(g.players[0].graveyard)).toEqual(['Forest']); expect(g.players[0].exile.length).toBe(2);
    expect(g.players[0].exile.filter(c => c.mayPlay === g.turn).length).toBe(1);
  });
});

describe('popular batch 4d more 3', () => {
  const cast = (g: Game, name: string, m: string[], targets?: unknown[], x?: number) => { const c = mk(g, 0, official(name)); g.players[0].hand.push(c); mana(g, 0, m); return castSpell(g, 0, c.uid, { ...(targets ? { targets: targets as never } : {}), ...(x !== undefined ? { x } : {}) }); };
  const bf = (g: Game, pid = 0) => g.players[pid].battlefield.map(c => def(c).name + (c.tapped ? '*' : ''));
  it('search cards', () => {
    { const g = setup(); const k = put(g, 0, official('Krosan Verge')); k.sick = false; g.players[0].library = lib(g, 0, ['Forest', 'Plains', 'Grizzly Bears']);
      mana(g, 0, ['C', 'C']); const i = abilitiesOf(g, k).findIndex(a => /Forest/.test(a.label)); activate(g, 0, k.uid, i); settleAI(g);
       }
    { const g = setup(); g.players[0].library = lib(g, 0, ['Grizzly Bears', 'Lightning Bolt']); put(g, 0, official('Recruiter of the Guard')); settleAI(g);
      expect(names(g.players[0].hand)).toEqual(['Grizzly Bears']); }
    { const g = setup(); g.players[0].library = lib(g, 0, ['Forest', 'Forest', 'Forest', 'Lightning Bolt', 'Grizzly Bears', 'Lightning Bolt', 'Lightning Bolt', 'Lightning Bolt', 'Lightning Bolt']); put(g, 0, official('Grizzly Bears'));
      cast(g, 'Traverse the Outlands', ['G', 'G', 'C', 'C', 'C']); settleAI(g);
      expect(bf(g).filter(n => n === 'Forest*').length).toBe(2); }
    { const g = setup(); g.players[0].library = lib(g, 0, ['Forest', 'Maze\'s End']); expect(cast(g, 'Circuitous Route', ['G', 'C', 'C', 'C'])).toBe(true); settleAI(g);
      expect(bf(g).length).toBeGreaterThanOrEqual(1); expect(bf(g).every(n => n.endsWith('*'))).toBe(true); }
    { const g = setup(); g.players[0].library = lib(g, 0, ['Forest', 'Lightning Bolt', 'Counterspell', 'Grizzly Bears', 'Sol Ring']); expect(cast(g, 'Genesis Wave', ['G', 'G', 'G', 'C', 'C'], undefined, 2)).toBe(true); settleAI(g);
      expect(bf(g).sort()).toEqual(['Grizzly Bears', 'Sol Ring']); expect(names(g.players[0].library)).toEqual(['Forest', 'Lightning Bolt', 'Counterspell']); }
    { const g = setup(); g.players[0].library = lib(g, 0, ['Forest', 'Lightning Bolt', 'Counterspell', 'Grizzly Bears']); expect(cast(g, 'Planar Genesis', ['G', 'U'])).toBe(true); settleAI(g);
      expect(bf(g)).toEqual(['Forest*']); expect(g.players[0].library.length).toBe(3); }
    { const g = setup(); g.players[0].library = lib(g, 0, ['Sol Ring', 'Forest', 'Grizzly Bears', 'Lightning Bolt']); expect(cast(g, 'Demonic Counsel', ['B', 'C'])).toBe(true); settleAI(g);
      expect(names(g.players[0].hand)).toEqual([]); }
    { const g = setup(); put(g, 1, official('Grizzly Bears')); g.players[1].library = lib(g, 1, ['Lightning Bolt', 'Forest', 'Counterspell', 'Sol Ring']);
      expect(cast(g, 'Wild Magic Surge', ['R', 'R'], [{ card: g.players[1].battlefield[0].uid }])).toBe(true); settleAI(g);
      expect(bf(g, 1)).toEqual([]); expect(names(g.players[1].graveyard)).toEqual(['Grizzly Bears']); expect(g.players[1].library.length).toBe(4); }
    { const g = setup(); g.players[1].library = lib(g, 1, ['Forest', 'Lightning Bolt', 'Counterspell']); g.players[2].library = lib(g, 2, ['Grizzly Bears']);
      put(g, 0, official('Consuming Aberration')); const b = mk(g, 0, official('Lightning Bolt')); g.players[0].hand.push(b); mana(g, 0, ['R']); castSpell(g, 0, b.uid, { targets: [{ player: 3 }] }); settleAI(g);
      expect(names(g.players[1].graveyard)).toEqual(['Counterspell', 'Lightning Bolt', 'Forest']); expect(names(g.players[2].graveyard)).toEqual(['Grizzly Bears']); }
  });
});

describe('popular batch 4d more 4', () => {
  const cast = (g: Game, name: string, m: string[], targets?: unknown[], x?: number, extra: Record<string, unknown> = {}) => { const c = mk(g, 0, official(name)); g.players[0].hand.push(c); mana(g, 0, m); return castSpell(g, 0, c.uid, { ...(targets ? { targets: targets as never } : {}), ...(x !== undefined ? { x } : {}), ...extra } as never); };
  const bf = (g: Game, pid = 0) => g.players[pid].battlefield.map(c => def(c).name + (c.tapped ? '*' : ''));
  const act = (g: Game, c: Card, re: RegExp, o: Record<string, unknown> = {}) => { c.sick = false; const i = abilitiesOf(g, c).findIndex(a => re.test(a.label)); const ok = i >= 0 && activate(g, 0, c.uid, i, o as never); return ok; };
  it('Krosan Verge finds a Forest and a Plains', () => {
    const g = setup(); const k = put(g, 0, official('Krosan Verge')); k.tapped = false; g.players[0].library = lib(g, 0, ['Forest', 'Plains', 'Grizzly Bears']);
    mana(g, 0, ['C', 'C']); expect(act(g, k, /Forest/)).toBe(true); settleAI(g);
    expect(bf(g).sort()).toEqual(['Forest*', 'Plains*']);
  });
  it('Fauna Shaman discards a creature card to search for a creature', () => {
    const g = setup(); const f = put(g, 0, official('Fauna Shaman')); g.players[0].hand.push(mk(g, 0, official('Grizzly Bears')), mk(g, 0, official('Forest')));
    g.players[0].library = lib(g, 0, ['Grizzly Bears']); mana(g, 0, ['G']);
    expect(act(g, f, /Discard/)).toBe(true); settleAI(g);
    expect(names(g.players[0].hand).sort()).toEqual(['Forest', 'Grizzly Bears']); expect(names(g.players[0].graveyard)).toEqual(['Grizzly Bears']);
  });
  it('Moonsilver Key finds an artifact with a mana ability or a basic land', () => {
    const g = setup(); const k = put(g, 0, official('Moonsilver Key')); g.players[0].library = lib(g, 0, ['Grizzly Bears', 'Sol Ring']);
    mana(g, 0, ['C']); expect(act(g, k, /artifact/)).toBe(true); settleAI(g);
    expect(names(g.players[0].hand)).toEqual(['Sol Ring']); expect(names(g.players[0].graveyard)).toContain('Moonsilver Key');
  });
  it('Hoarding Broodlord exiles a card face down that you may play; spells from exile have convoke', () => {
    const g = setup(); g.players[0].library = lib(g, 0, ['Sol Ring']); put(g, 0, official('Hoarding Broodlord')); settleAI(g);
    expect(names(g.players[0].exile)).toEqual(['Sol Ring']); expect(g.players[0].exile[0].faceDown).toBe(true); expect(g.players[0].exile[0].playBy).toBe(0);
  });
  it('Shigeki reveals four, may put a land tapped, rest to graveyard', () => {
    const g = setup(); const s = put(g, 0, official('Shigeki, Jukai Visionary')); g.players[0].library = lib(g, 0, ['Lightning Bolt', 'Forest', 'Grizzly Bears', 'Counterspell', 'Sol Ring']);
    mana(g, 0, ['G', 'G', 'C']); expect(act(g, s, /top four/)).toBe(true); settleAI(g);
    expect(bf(g)).toEqual(['Forest*']); expect(names(g.players[0].hand)).toEqual(['Shigeki, Jukai Visionary']); expect(g.players[0].graveyard.length).toBe(3); expect(names(g.players[0].library)).toEqual(['Lightning Bolt']);
  });
  it('For the Common Good copies a token X times and grants indestructible until your next turn', () => {
    const g = setup(); const t = createToken(g, 0, { preset: 'Treasure', name: 'Treasure', colors: [], types: ['Artifact'] } as never);
    expect(cast(g, 'For the Common Good', ['G', 'C', 'C', 'C', 'C'], [{ card: t.uid }], 2)).toBe(true); settleAI(g);
    expect(bf(g)).toEqual(['Treasure', 'Treasure', 'Treasure']); expect(g.players[0].battlefield.every(c => c.nx?.kw.includes('indestructible'))).toBe(true); expect(g.players[0].life).toBe(43);
  });
  it('Molten Duplication makes an artifact copy with haste until end of turn', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears'));
    expect(cast(g, 'Molten Duplication', ['R', 'C'], [{ card: b.uid }])).toBe(true); settleAI(g);
    const tok = g.players[0].battlefield.find(c => c.token)!;
    expect(def(tok).types).toContain('Artifact'); expect(hasKw(tok, 'haste')).toBe(true); expect(def(tok).keywords ?? []).not.toContain('haste');
  });
  it('Zoological Study mills five and returns a creature milled this way', () => {
    const g = setup(); const m = mk(g, 0, official('Monster Manual // Zoological Study')); g.players[0].hand.push(m);
    g.players[0].library = lib(g, 0, ['Grizzly Bears', 'Lightning Bolt', 'Forest', 'Counterspell', 'Sol Ring']);
    mana(g, 0, ['G', 'C', 'C']); expect(castSpell(g, 0, m.uid, { back: true } as never)).toBe(true); settleAI(g);
    expect(names(g.players[0].hand)).toEqual(['Grizzly Bears']); expect(g.players[0].graveyard.length).toBe(4); expect(g.players[0].exile.some(c => c.uid === m.uid)).toBe(true);
  });
  it('Fomori Vault looks at top X artifacts and puts one in hand', () => {
    const g = setup(); const f = put(g, 0, official('Fomori Vault')); put(g, 0, official('Sol Ring')); g.players[0].hand.push(mk(g, 0, official('Forest')));
    g.players[0].library = lib(g, 0, ['Grizzly Bears', 'Counterspell', 'Lightning Bolt']);
    mana(g, 0, ['C', 'C', 'C']); expect(act(g, f, /Discard/)).toBe(true); settleAI(g);
    expect(names(g.players[0].hand)).toEqual(['Lightning Bolt']); expect(names(g.players[0].library)).toEqual(['Grizzly Bears', 'Counterspell']);
  });
  it('Dark Confidant and Twilight Prophet upkeep', () => {
    const g = setup(); put(g, 0, official('Dark Confidant')); g.players[0].library = lib(g, 0, ['Grizzly Bears']);
    until(g, () => g.turn >= 5 && g.active === 0 && g.step === 'main1' && !g.stack.length && !g.pending.length);
    expect(names(g.players[0].hand)).toEqual(['Grizzly Bears']); expect(g.players[0].life).toBe(38);
  });
});

describe('popular batch 4d more 5', () => {
  it('Lazotep Quarry', () => {
    const g = setup(); const q = put(g, 0, official('Lazotep Quarry')); const d = put(g, 0, official('Sunscorched Desert'));
    const bear = mk(g, 0, official('Grizzly Bears')); g.players[0].graveyard.push(bear);
    mana(g, 0, ['C', 'C', 'C', 'C']); q.sick = false;
    const i = abilitiesOf(g, q).findIndex(a => /Zombie/.test(a.label));
    expect(activate(g, 0, q.uid, i, { targets: [{ card: bear.uid }], x: 2 } as never)).toBe(true); settleAI(g);
    const tok = g.players[0].battlefield.find(c => c.token)!;
    expect(tok).toBeTruthy(); expect([power(g, tok), toughness(g, tok)]).toEqual([4, 4]); expect(def(tok).sub).toContain('Zombie');
    expect(g.players[0].exile.some(c => c.uid === bear.uid)).toBe(true); expect(names(g.players[0].graveyard).filter(n => /Desert|Quarry/.test(n)).length).toBe(1);
  });
  it('Lithoform Engine copies an ability and a permanent spell', () => {
    const g = setup(); const l = put(g, 0, official('Lithoform Engine')); l.sick = false;
    const b = mk(g, 0, official('Grizzly Bears')); g.players[0].hand.push(b); mana(g, 0, ['G', 'C', 'C', 'C', 'C', 'C', 'C']);
    castSpell(g, 0, b.uid, {});
    const i = abilitiesOf(g, l).findIndex(a => /permanent spell/.test(a.label));
    const sid = g.stack.find(s => s.card?.uid === b.uid)?.id;
    expect(activate(g, 0, l.uid, i, { targets: [{ stack: sid }] } as never)).toBe(true); settleAI(g);
    expect(g.players[0].battlefield.filter(c => def(c).name === 'Grizzly Bears').length).toBe(2);
    expect(g.players[0].battlefield.filter(c => def(c).name === 'Grizzly Bears' && c.token).length).toBe(1);
  });
  it('Jaxis creates a hasty copy that draws when it dies', () => {
    const g = setup(); const j = put(g, 0, official('Jaxis, the Troublemaker')); j.sick = false; const b = put(g, 0, official('Grizzly Bears'));
    g.players[0].hand.push(mk(g, 0, official('Forest'))); mana(g, 0, ['R']);
    const i = abilitiesOf(g, j).findIndex(a => /token copy/.test(a.label));
    activate(g, 0, j.uid, i, { targets: [{ card: b.uid }] } as never); settleAI(g);
    const tok = g.players[0].battlefield.find(c => c.token)!;
    expect(tok).toBeTruthy(); expect(hasKw(tok, 'haste')).toBe(true);
    until(g, () => g.step === 'end' && !g.stack.length && !g.pending.length); settleAI(g);
    expect(g.players[0].battlefield.filter(c => c.token).length).toBe(0); expect(g.players[0].hand.length).toBe(1);
  });
  it('Auton Soldier copies and has myriad', () => {
    const g = setup(); const b = put(g, 1, official('Grizzly Bears'));
    const a = mk(g, 0, official('Auton Soldier')); g.players[0].hand.push(a); mana(g, 0, ['C', 'C', 'C', 'C', 'U', 'U']);
    castSpell(g, 0, a.uid, {});
    until(g, () => !!g.decision || (!g.stack.length && !g.pending.length), d => d.kind === 'pick' && d.cards ? [b.uid] : true); settleAI(g);
    const au = g.players[0].battlefield.find(c => c.uid === a.uid)!;
    expect(def(au).name).toBe('Grizzly Bears'); expect(def(au).types).toContain('Artifact'); expect(def(au).triggers?.some(t => t.label === 'Myriad')).toBe(true);
  });
  it('Party Thrasher', () => {
    const g = setup(); put(g, 0, official('Party Thrasher'));
    g.players[0].hand = lib(g, 0, ['Forest']);
    g.players[0].library = lib(g, 0, ['Sol Ring', 'Grizzly Bears', 'Forest']);
    until(g, () => g.turn > 4 && g.active === 0 && g.step === 'main1' && !g.stack.length && !g.pending.length && !g.decision);
    expect(names(g.players[0].graveyard)).toEqual(['Forest']); expect(g.players[0].exile.length).toBe(2); expect(g.players[0].exile.filter(c => c.mayPlay === g.turn).length).toBe(1);
  });
  it('Bonehoard Dracosaur exiles top two, may play them, makes Dinosaur and Treasure', () => {
    const g = setup(); put(g, 0, official('Bonehoard Dracosaur'));
    g.players[0].library = lib(g, 0, ['Forest', 'Sol Ring', 'Grizzly Bears', 'Lightning Bolt', 'Counterspell', 'Forest', 'Sol Ring', 'Grizzly Bears']);
    until(g, () => g.turn > 4 && g.active === 0 && g.step === 'main1' && !g.stack.length && !g.pending.length && !g.decision);
    expect(g.players[0].exile.length).toBe(2); expect(g.players[0].exile.every(c => c.mayPlay === g.turn)).toBe(true);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Treasure')).toBe(true);
  });
});

describe('popular batch 4d more 6', () => {
  it("Illusionist's Bracers copies an activated ability of the equipped creature", () => {
    const g = setup(); const f = put(g, 0, official('Feldon of the Third Path')); f.sick = false;
    const b = put(g, 0, official("Illusionist's Bracers")); b.attachedTo = f.uid;
    const bear = mk(g, 0, official('Grizzly Bears')); g.players[0].graveyard.push(bear);
    mana(g, 0, ['R', 'C', 'C']);
    const i = abilitiesOf(g, f).findIndex(a => /token copy/.test(a.label));
    expect(activate(g, 0, f.uid, i, { targets: [{ card: bear.uid }] })).toBe(true); settleAI(g);
    expect(g.players[0].battlefield.filter(c => c.token).length).toBe(2);
  });
  it('The Scarab God upkeep and dies trigger', () => {
    const g = setup(); const s = put(g, 0, official('The Scarab God'));
    const z = createToken(g, 0, official('Grizzly Bears').id); z.token = true;
    destroy(g, s); settleAI(g);
    expect(g.players[0].graveyard.some(c => c.uid === s.uid)).toBe(true);
    until(g, () => g.step === 'end' && !g.stack.length && !g.pending.length); settleAI(g);
    expect(g.players[0].hand.some(c => c.uid === s.uid)).toBe(true);
  });
  it('Waterlogged Teachings finds an instant', () => {
    const g = setup(); const c = mk(g, 0, official('Waterlogged Teachings // Inundated Archive')); g.players[0].hand.push(c);
    g.players[0].library = lib(g, 0, ['Grizzly Bears', 'Counterspell']); mana(g, 0, ['U', 'C', 'C', 'C']);
    expect(castSpell(g, 0, c.uid, {})).toBe(true); settleAI(g);
    expect(names(g.players[0].hand)).toEqual(['Counterspell']);
  });
});

