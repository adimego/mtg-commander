import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { createToken, power, toughness,
  isTypeOrSub, tapForMana, isType,
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  playLand, maxHandSize,
  defenders, declareAttackers, declareBlockers, def, castSpell, dealDamage, addCounters, destroy, changeControl, discardCard, ctr, activate, abilitiesOf, draw, canAttack, canBlock, sacrifice, hasKw, costOf, canCast, layer, hasPriority, canActivate, chooseTriggerTargets, exileCard,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';
import officialB4g from './fixtures/popular-b4g.json';

let n = 0;
const mkDef = (name: string, extra: Partial<CardDef>): CardDef => { const d = { id: `b4g-${++n}`, name, types: [], cost: { generic: 0 }, colors: [], text: '', ...extra } as CardDef; registerCards([d]); return d; };
const BEAR = (nm = 'B4G Bear') => { const d = mkDef(nm, { types: ['Creature'], sub: ['Bear'], power: 2, toughness: 2, colors: ['G'] }); registerCards([d]); return d; };
const BOLT = () => { const d = mkDef('B4G Bolt', { types: ['Instant'], colors: ['R'] }); registerCards([d]); return d; };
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
const official = (name: string) => { const c = (officialB4g as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4go-${++n}` }; registerCards([d]); return d; };

const lands = (g: Game, pid: number, n: number, color = 'W') => { for (let i = 0; i < n; i++) put(g, pid, LAND(color)); };
const LAND = (col: string) => { const d = mkDef(`B4G ${col} land`, { types: ['Land'], mana: [{ add: [col === 'C' ? 'ANY' : col] }] } as never); registerCards([d]); return d; };
const mana = (g: Game, pid: number, colors: string[]) => { for (const c of colors) g.players[pid].pool.push(c as never); };
const NAMES: string[] = (officialB4g as ScryCard[]).map(c => c.name);
const DEFER = new Set(["Brass's Tunnel-Grinder // Tecutlan, the Searing Rift", "Ardenn, Intrepid Archaeologist", "Timely Ward", "Phyrexian Obliterator", "Inti, Seneschal of the Sun", "Gix, Yawgmoth Praetor", "Rise of the Witch-king", "Palantír of Orthanc"]);
const cast = (g: Game, pid: number, d: CardDef, targets: Card[] = []) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); const ok = castSpell(g, pid, c.uid, { targets: targets.map(t => ({ card: t.uid })) }); return { c, ok }; };
const hand = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); return c; };
const names = (cs: Card[]) => cs.map(c => def(c).name);

describe('popular batch 4g', () => {
  it('supported 4g cards classify as fully supported; deferred ones do not', () => {
    for (const nm0 of NAMES) { const c = (officialB4g as ScryCard[]).find(x => x.name === nm0)!; const r = classify(c); const ok = r.support === 'auto' || r.support === 'builtin'; expect(ok, nm0 + ' ' + (r.support ?? '')).toBe(!DEFER.has(nm0)); }
    expect(NAMES.length).toBe(90);
  });
  it('smoke: every supported permanent enters and every supported spell resolves without errors', () => {
    for (const nm0 of NAMES) {
      if (DEFER.has(nm0)) continue;
      const d = official(nm0);
      const g = setup();
      for (const pid of [0, 1, 2, 3]) { lands(g, pid, 3, 'G'); put(g, pid, BEAR('smoke' + pid)); }
      try {
        if (d.types.includes('Instant') || d.types.includes('Sorcery')) { mana(g, 0, Array(15).fill('C')); const c = hand(g, 0, d); castSpell(g, 0, c.uid, { x: 2 }); }
        else put(g, 0, d);
        settleAI(g);
        checkState(g);
      } catch (e) { throw new Error(nm0 + ': ' + (e as Error).stack); }
    }
  });
});

const gy = (g: Game, pid: number, d: CardDef) => { const c = mk(g, pid, d); g.players[pid].graveyard.push(c); return c; };
const goTo = (g: Game, step: string, active = 0) => until(g, () => g.step === step && g.active === active && !g.stack.length && !g.pending.length);
const bfNames = (g: Game, pid: number) => names(g.players[pid].battlefield);

describe('popular batch 4g behavior', () => {
  it('Run Away Together returns two creatures controlled by different players', () => {
    const g = setup(); const a = put(g, 0, BEAR('a')); const b = put(g, 1, BEAR('b'));
    mana(g, 0, ['U', 'U']); const r = cast(g, 0, official('Run Away Together'), [a, b]); expect(r.ok).toBe(true);
    settleAI(g); expect(bfNames(g, 0)).not.toContain('a'); expect(bfNames(g, 1)).not.toContain('b');
  });
  it('Desynchronization bounces nonhistoric nonlands', () => {
    const g = setup(); put(g, 1, BEAR('b')); const art = mkDef('hist art', { types: ['Artifact'] }); put(g, 1, art); lands(g, 1, 1, 'G');
    mana(g, 0, ['U', 'U', 'U', 'C', 'C', 'C']); cast(g, 0, official('Desynchronization')); settleAI(g);
    expect(bfNames(g, 1)).toContain('hist art'); expect(bfNames(g, 1)).not.toContain('b'); expect(g.players[1].battlefield.some(c => isType(c, 'Land'))).toBe(true);
  });
  it("Urza's Ruinous Blast exiles nonlegendary nonlands", () => {
    const g = setup(); put(g, 0, mkDef('myleg', { types: ['Creature'], power: 2, toughness: 2, legendary: true })); put(g, 1, BEAR('b')); const leg = mkDef('leg', { types: ['Creature'], power: 2, toughness: 2, legendary: true }); put(g, 1, leg);
    mana(g, 0, ['W', 'C', 'C', 'C', 'C']); cast(g, 0, official("Urza's Ruinous Blast")); settleAI(g);
    expect(bfNames(g, 1)).toContain('leg'); expect(bfNames(g, 1)).not.toContain('b');
  });
  it('Wave Goodbye returns creatures without +1/+1 counters', () => {
    const g = setup(); const a = put(g, 0, BEAR('a')); const b = put(g, 1, BEAR('b')); addCounters(g, a, '+1/+1', 1);
    mana(g, 0, ['U', 'U', 'C', 'C', 'C', 'C']); cast(g, 0, official('Wave Goodbye')); settleAI(g);
    expect(bfNames(g, 0)).toContain('a'); expect(bfNames(g, 1)).not.toContain('b');
  });
  it('Blood Money destroys all creatures and makes tapped Treasures for nontokens', () => {
    const g = setup(); put(g, 0, BEAR('a')); put(g, 1, BEAR('b')); createToken(g, 1, BEAR('tok').id);
    lands(g, 0, 7, 'B'); cast(g, 0, official('Blood Money')); settleAI(g);
    expect(g.players.flatMap(p => p.battlefield).filter(c => isType(c, 'Creature')).length).toBe(0);
    const tr = g.players[0].battlefield.filter(c => def(c).name === 'Treasure'); expect(tr.length).toBe(2); expect(tr.every(c => c.tapped)).toBe(true);
  });
  it("Blue Sun's Zenith draws X and is shuffled into the library", () => {
    const g = setup(); const h = g.players[1].hand.length; const lib = g.players[0].library.length;
    lands(g, 0, 5, 'U'); const c = hand(g, 0, official("Blue Sun's Zenith")); castSpell(g, 0, c.uid, { x: 2, targets: [{ player: 1 }] }); settleAI(g);
    expect(g.players[1].hand.length >= h + 2).toBe(true); expect(g.players[0].library.some(x => x.uid === c.uid)).toBe(true); expect(g.players[0].library.length).toBe(lib + 1);
  });
  it('Chart a Course draws two then discards one unless you attacked', () => {
    const g = setup(); hand(g, 0, BEAR('h')); const h0 = g.players[0].hand.length; const l0 = g.players[0].library.length;
    mana(g, 0, ['U', 'C']); cast(g, 0, official('Chart a Course')); settleAI(g);
    expect(g.players[0].library.length).toBe(l0 - 2); expect(g.players[0].hand.length).toBe(h0 + 1);
  });
  it("Brawn in the graveyard with a Forest gives your creatures trample", () => {
    const g = setup(); const b = put(g, 0, BEAR('a')); gy(g, 0, official('Brawn')); checkState(g);
    expect(hasKw(b, 'trample')).toBe(false);
    const f = mkDef('Forest test', { types: ['Land'], sub: ['Forest'] }); put(g, 0, f); checkState(g); layer(g);
    expect(hasKw(b, 'trample')).toBe(true);
  });
  it("Nighthawk Scavenger's power is 1 plus card types in opponents' graveyards", () => {
    const g = setup(); const n = put(g, 0, official('Nighthawk Scavenger'));
    gy(g, 1, BEAR('x')); gy(g, 2, LAND('R')); gy(g, 2, mkDef('art', { types: ['Artifact'] })); layer(g);
    expect(power(g, n)).toBe(4); expect(toughness(g, n)).toBe(3);
  });
  it("Jin-Gitaxias reduces each opponent's maximum hand size by seven", () => {
    const g = setup(); put(g, 0, official('Jin-Gitaxias, Core Augur')); layer(g);
    maxHandSize;
    expect(maxHandSize(g.players[1])).toBe(0); expect(maxHandSize(g.players[0])).toBe(7);
  });
  it('Uro enters and is sacrificed unless escaped; gains 3 and draws', () => {
    const g = setup(); const life = g.players[0].life; const l0 = g.players[0].library.length;
    put(g, 0, official('Uro, Titan of Nature\'s Wrath')); settleAI(g);
    expect(bfNames(g, 0)).not.toContain("Uro, Titan of Nature's Wrath"); expect(names(g.players[0].graveyard)).toContain("Uro, Titan of Nature's Wrath");
    expect(g.players[0].life).toBe(life + 3); expect(g.players[0].library.length).toBe(l0 - 1);
  });
  it('Cultivator Colossus puts lands from hand tapped and draws', () => {
    const g = setup(); for (let i = 0; i < 3; i++) hand(g, 0, LAND('G')); const l0 = g.players[0].library.length;
    put(g, 0, official('Cultivator Colossus')); settleAI(g);
    const ls = g.players[0].battlefield.filter(c => isType(c, 'Land')); expect(ls.length).toBe(3); expect(ls.every(c => c.tapped)).toBe(true);
    expect(g.players[0].library.length).toBe(l0 - 3);
  });
  it("Maddening Cacophony mills each opponent eight", () => {
    const g = setup(); lands(g, 0, 2, 'U'); const before = [1, 2, 3].map(i => g.players[i].graveyard.length);
    cast(g, 0, official('Maddening Cacophony')); settleAI(g);
    [1, 2, 3].forEach((i, k) => expect(g.players[i].graveyard.length).toBe(before[k] + 8));
  });
  it('Fists of Flame draws and pumps by cards drawn this turn', () => {
    const g = setup(); const b = put(g, 0, BEAR('a')); lands(g, 0, 2, 'R');
    cast(g, 0, official('Fists of Flame'), [b]); settleAI(g);
    expect(power(g, b)).toBe(2 + (g.players[0].drawn?.n ?? 0)); expect(hasKw(b, 'trample')).toBe(true);
  });
  it("The Last Agni Kai: fight and add red for excess damage", () => {
    const g = setup(); const a = put(g, 0, mkDef('big', { types: ['Creature'], power: 5, toughness: 5 })); const b = put(g, 1, BEAR('b'));
    lands(g, 0, 2, 'R'); cast(g, 0, official('The Last Agni Kai'), [a, b]); settleAI(g);
    expect(bfNames(g, 1)).not.toContain('b'); expect(g.players[0].pool.filter(m => m === 'R').length).toBe(3);
  });
  it('Daxos gains 1 life when another creature you control enters or dies', () => {
    const g = setup(); put(g, 0, official('Daxos, Blessed by the Sun')); const life = g.players[0].life;
    const b = put(g, 0, BEAR('a')); settleAI(g); expect(g.players[0].life).toBe(life + 1);
    destroy(g, b); checkState(g); settleAI(g); expect(g.players[0].life).toBe(life + 2);
  });
  it('Massacre Girl gives -1/-1 repeatedly as creatures die', () => {
    const g = setup(); const a = put(g, 1, mkDef('a1', { types: ['Creature'], power: 1, toughness: 1 })); const big = put(g, 1, BEAR('big2')); const big3 = put(g, 1, mkDef('big3', { types: ['Creature'], power: 3, toughness: 3 }));
    const big4 = put(g, 1, mkDef('big4', { types: ['Creature'], power: 7, toughness: 7 }));
    put(g, 0, official('Massacre Girl')); settleAI(g);
    expect(bfNames(g, 1)).not.toContain('a1'); expect(bfNames(g, 1)).not.toContain('big2'); expect(bfNames(g, 1)).not.toContain('big3'); expect(bfNames(g, 1)).toContain('big4'); void big; void a; void big3; void big4;
  });
  it('Dragon\'s Rage Channeler gets delirium bonuses', () => {
    const g = setup(); const d = put(g, 0, official("Dragon's Rage Channeler")); layer(g); expect(power(g, d)).toBe(1);
    gy(g, 0, BEAR('x')); gy(g, 0, LAND('R')); gy(g, 0, mkDef('art', { types: ['Artifact'] })); gy(g, 0, mkDef('ench', { types: ['Instant'] })); layer(g);
    expect(power(g, d)).toBe(3); expect(hasKw(d, 'flying')).toBe(true);
  });
  it('Overlord of the Hauntwoods creates a tapped Everywhere land', () => {
    const g = setup(); put(g, 0, official('Overlord of the Hauntwoods')); settleAI(g);
    const t = g.players[0].battlefield.find(c => def(c).name === 'Everywhere'); expect(t).toBeTruthy(); expect(t!.tapped).toBe(true);
  });
  it('Colossal Grave-Reaver mills three and returns a milled creature', () => {
    const g = setup(); const p = g.players[0]; p.library.push(mk(g, 0, BEAR('m1')), mk(g, 0, LAND('G')), mk(g, 0, BEAR('m2'))); checkState(g);
    put(g, 0, official('Colossal Grave-Reaver')); settleAI(g);
    const crea = g.players[0].battlefield.filter(c => ['m1', 'm2'].includes(def(c).name)); expect(crea.length).toBe(1);
  });
  it('Teval\'s Judgment triggers when cards leave your graveyard', () => {
    const g = setup(); put(g, 0, official("Teval's Judgment")); const x = gy(g, 0, BEAR('x')); checkState(g);
    g.players[0].graveyard = g.players[0].graveyard.filter(c => c !== x); g.players[0].exile.push(x); checkState(g);
    const l0 = g.players[0].library.length; settleAI(g);
    const gained = l0 - g.players[0].library.length + g.players[0].battlefield.filter(c => ['Treasure', 'Zombie Druid'].includes(def(c).name)).length;
    expect(gained).toBe(1);
  });
  it("Angel's Grace keeps life at 1", () => {
    const g = setup(); lands(g, 0, 1, 'W'); g.players[0].life = 3; cast(g, 0, official("Angel's Grace")); settleAI(g);
    dealDamage(g, undefined as never, undefined, { player: 0 }, 10); checkState(g);
    expect(g.players[0].life).toBe(1); expect(g.players[0].lost).toBeFalsy();
  });
  it("Orim's Chant stops the target player from casting spells", () => {
    const g = setup(); lands(g, 0, 1, 'W'); const oc = cast(g, 0, official("Orim's Chant"), []); castSpell(g, 0, oc.c.uid, { targets: [{ player: 1 }] }); 
    // target chosen by AI
    settleAI(g);
    expect([0, 1, 2, 3].some(i => g.players[i].b4gCantCastT === g.turn)).toBe(true);
  });

  it("Goblin Welder swaps an artifact with an artifact card in its controller's graveyard", () => {
    const g = setup(); const w = put(g, 0, official('Goblin Welder')); w.sick = false;
    const a1 = mkDef('art1', { types: ['Artifact'] }); const a2 = mkDef('art2', { types: ['Artifact'] });
    const onbf = put(g, 1, a1); const ingy = gy(g, 1, a2);
    const i = abilitiesOf(g, w).findIndex(a => /Swap/.test(a.label)); expect(i).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, w.uid, i, { targets: [{ card: onbf.uid }, { card: ingy.uid }] })).toBe(true); settleAI(g);
    expect(bfNames(g, 1)).toContain('art2'); expect(bfNames(g, 1)).not.toContain('art1'); expect(names(g.players[1].graveyard)).toContain('art1');
  });
  it("Parting Gust exiles a nontoken creature and returns it with a +1/+1 counter at the next end step", () => {
    const g = setup(); const b = put(g, 1, BEAR('b')); lands(g, 0, 2, 'W');
    const pg = hand(g, 0, official('Parting Gust')); expect(castSpell(g, 0, pg.uid, { targets: [{ card: b.uid }], gift: false } as never)).toBe(true); settleAI(g);
    expect(g.players[1].exile.some(c => c.uid === b.uid)).toBe(true);
    goTo(g, 'end'); settleAI(g);
    const back = g.players[1].battlefield.find(c => c.uid === b.uid); expect(back).toBeTruthy(); expect(ctr(back!, '+1/+1')).toBe(1);
  });
  it('Temur Sabertooth returns another creature and gains indestructible', () => {
    const g = setup(); const s = put(g, 0, official('Temur Sabertooth')); const b = put(g, 0, BEAR('b')); lands(g, 0, 2, 'G');
    const i = abilitiesOf(g, s).findIndex(a => /return another/i.test(a.label));
    expect(activate(g, 0, s.uid, i)).toBe(true); settleAI(g);
    expect(names(g.players[0].hand)).toContain('b'); expect(hasKw(s, 'indestructible')).toBe(true); void b;
  });
  it('Runaway Steam-Kin gets counters from red spells and has one mana ability', () => {
    const g = setup(); const s = put(g, 0, official('Runaway Steam-Kin')); lands(g, 0, 1, 'R');
    cast(g, 0, BOLT()); settleAI(g); settleAI(g); expect(ctr(s, '+1/+1')).toBe(1);
    expect(abilitiesOf(g, s).filter(a => /three \+1\/\+1 counters/i.test(a.label)).length).toBe(1);
  });
  it("Ainok Strike Leader triggers only when it or your commander attacked", () => {
    const g = setup(); put(g, 0, official('Ainok Strike Leader')); const b = put(g, 0, BEAR('b'));
    until(g, () => g.step === 'attackers' || g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: b.uid, defender: 1 }]); settleAI(g);
    expect(g.players[0].battlefield.filter(c => def(c).name === 'Goblin').length).toBe(0);
    const g2 = setup(); const a = put(g2, 0, official('Ainok Strike Leader'));
    until(g2, () => g2.step === 'attackers' || g2.awaiting === 'attack');
    declareAttackers(g2, 0, [{ uid: a.uid, defender: 1 }]); settleAI(g2);
    const gobs = g2.players[0].battlefield.filter(c => def(c).name === 'Goblin'); expect(gobs.length).toBe(3); expect(gobs.every(c => c.tapped && c.attacking !== undefined)).toBe(true);
  });
  it('Jarad returns from the graveyard by sacrificing a Swamp and a Forest', () => {
    const g = setup(); const j = gy(g, 0, official('Jarad, Golgari Lich Lord'));
    put(g, 0, mkDef('Swamp t', { types: ['Land'], sub: ['Swamp'] })); put(g, 0, mkDef('Forest t', { types: ['Land'], sub: ['Forest'] }));
    const i = abilitiesOf(g, j).findIndex(a => /graveyard to your hand/.test(a.label)); expect(i).toBeGreaterThanOrEqual(0);
    expect(activate(g, 0, j.uid, i)).toBe(true); settleAI(g);
    expect(names(g.players[0].hand)).toContain('Jarad, Golgari Lich Lord'); expect(g.players[0].battlefield.filter(c => isType(c, 'Land')).length).toBe(0);
  });
  it("Venser returns a permanent to its owner's hand", () => {
    const g = setup(); g.players[0].human = true; const b = put(g, 1, BEAR('b')); const v = hand(g, 0, official('Venser, Shaper Savant')); lands(g, 0, 4, 'U'); expect(castSpell(g, 0, v.uid, {})).toBe(true);
    for (let k = 0; k < 20 && !g.choice; k++) { if (g.priority != null) pass(g, g.priority); else flushTriggers(g); }
    expect(chooseTriggerTargets(g, [{ card: b.uid }])).toBe(true);
    until(g, () => !g.stack.length && !g.pending.length && !g.choice, undefined, 50); expect(bfNames(g, 1)).not.toContain('b'); expect(names(g.players[1].hand)).toContain('b'); void b;
  });
  it('Replicating Ring makes eight snow Replicated Ring tokens at eight night counters', () => {
    const g = setup(); const r = put(g, 0, official('Replicating Ring')); addCounters(g, r, 'night', 7);
    goTo(g, 'upkeep', 0); until(g, () => g.turn === 5 && g.step === 'main1' && !g.stack.length && !g.pending.length, undefined, 600);
    const toks = g.players[0].battlefield.filter(c => def(c).name === 'Replicated Ring');
    expect(toks.length).toBe(8);
  });

  it("Galadriel's Dismissal phases out a creature; kicked, each creature target player controls", () => {
    const g = setup(); const b = put(g, 1, BEAR('b')); lands(g, 0, 1, 'W');
    cast(g, 0, official("Galadriel's Dismissal"), [b]); settleAI(g);
    expect(g.players[1].phased?.some(c => c.uid === b.uid)).toBe(true);
    const g2 = setup(); const x = put(g2, 1, BEAR('x')); const y = put(g2, 1, BEAR('y')); lands(g2, 0, 4, 'W');
    const c = hand(g2, 0, official("Galadriel's Dismissal")); expect(castSpell(g2, 0, c.uid, { kicked: true, targets: [{ player: 1 }] })).toBe(true); settleAI(g2);
    expect(!!g2.players[1].phased?.some(c => c.uid === x.uid) && !!g2.players[1].phased?.some(c => c.uid === y.uid)).toBe(true);
  });
  it("Orim's Chant: kicked also stops creatures attacking", () => {
    const g = setup(); lands(g, 0, 2, 'W'); const c = hand(g, 0, official("Orim's Chant"));
    expect(castSpell(g, 0, c.uid, { kicked: true, targets: [{ player: 1 }] })).toBe(true); settleAI(g);
    expect(g.players[1].b4gCantCastT).toBe(g.turn); expect(g.players.some(q => q.b4gNoAtkT === g.turn)).toBe(true);
  });
  it("Winds of Abandon exiles target creature and gives its controller a tapped basic", () => {
    const g = setup(); const b = put(g, 1, BEAR('b')); lands(g, 0, 2, 'W');
    cast(g, 0, official('Winds of Abandon'), [b]); settleAI(g);
    expect(g.players[1].exile.some(c => c.uid === b.uid)).toBe(true);
    const ls = g.players[1].battlefield.filter(c => isType(c, 'Land')); expect(ls.length).toBe(1); expect(ls[0].tapped).toBe(true);
  });
  it('Winds of Abandon overloaded exiles each creature opponents control', () => {
    const g = setup(); const mine = put(g, 0, BEAR('mine')); put(g, 1, BEAR('b')); put(g, 2, BEAR('c')); lands(g, 0, 6, 'W');
    const c = hand(g, 0, official('Winds of Abandon')); expect(castSpell(g, 0, c.uid, { overload: true })).toBe(true); settleAI(g);
    expect(bfNames(g, 0)).toContain('mine'); expect(bfNames(g, 1)).not.toContain('b'); expect(bfNames(g, 2)).not.toContain('c');
    expect(g.players[1].battlefield.filter(c => isType(c, 'Land')).length).toBe(1); void mine;
  });
  it('Deafening Silence allows one noncreature spell per player each turn', () => {
    const g = setup(); put(g, 0, official('Deafening Silence')); lands(g, 0, 4, 'R');
    expect(cast(g, 0, BOLT()).ok).toBe(true); settleAI(g);
    expect(cast(g, 0, BOLT()).ok).toBe(false);
    expect(cast(g, 0, BEAR('cb')).ok).toBe(true);
  });
  it("Talion punishes opponents' spells matching the chosen number", () => {
    const g = setup(); const t = put(g, 0, official('Talion, the Kindly Lord')); t.chosenType = '0';
    const life = g.players[1].life; lands(g, 1, 1, 'R'); g.active = 1; g.priority = 1;
    cast(g, 1, BOLT()); settleAI(g);
    expect(g.players[1].life).toBe(life - 2);
  });
  it('Hostage Taker exiles another creature and returns it when it leaves', () => {
    const g = setup(); const b = put(g, 1, BEAR('b')); const h = put(g, 0, official('Hostage Taker'));
    settleAI(g); expect(g.players[1].exile.some(c => c.uid === b.uid)).toBe(true);
    destroy(g, h); checkState(g); settleAI(g);
    expect(bfNames(g, 1)).toContain('b');
  });
  it('Intruder Alarm untaps all creatures when a creature enters', () => {
    const g = setup(); put(g, 0, official('Intruder Alarm')); const b = put(g, 0, BEAR('b')); b.tapped = true;
    put(g, 1, BEAR('c')); settleAI(g); expect(b.tapped).toBe(false);
  });
  it("Angel's Grace prevents losing at 0 life", () => {
    const g = setup(); lands(g, 0, 1, 'W'); g.players[0].life = 2; cast(g, 0, official("Angel's Grace")); settleAI(g);
    g.players[0].life = 0; checkState(g); expect(g.players[0].lost).toBeFalsy();
  });
  it('Maddening Cacophony kicked mills half the library rounded up', () => {
    const g = setup(); lands(g, 0, 6, 'U'); const n = g.players[1].library.length; const c = hand(g, 0, official('Maddening Cacophony'));
    expect(castSpell(g, 0, c.uid, { kicked: true })).toBe(true); settleAI(g);
    expect(g.players[1].graveyard.length).toBe(Math.ceil(n / 2));
  });
  it('Thran Power Suit gives +1/+1 per Aura and Equipment attached', () => {
    const g = setup(); const b = put(g, 0, BEAR('b')); const s = put(g, 0, official('Thran Power Suit')); s.attachedTo = b.uid; layer(g);
    expect(power(g, b)).toBe(3); expect(toughness(g, b)).toBe(3);
  });
  it('Soulherder gets a counter when a creature is exiled from the battlefield', () => {
    const g = setup(); const s = put(g, 0, official('Soulherder')); const b = put(g, 1, BEAR('b')); checkState(g);
    exileCard(g, b); checkState(g); settleAI(g);
    settleAI(g); expect(ctr(s, '+1/+1')).toBe(1);
  });
});
