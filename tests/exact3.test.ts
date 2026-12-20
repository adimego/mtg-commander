import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { createToken, power, toughness,
  isTypeOrSub, tapForMana, isType,
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  defenders, declareAttackers, declareBlockers, def, castSpell, dealDamage, addCounters, destroy, changeControl, discardCard, ctr, activate, abilitiesOf, draw, canAttack, canBlock, sacrifice, hasKw, costOf, canCast, layer, hasPriority, canActivate,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';
import officialB4e from './fixtures/exact3.json';

let n = 0;
const mkDef = (name: string, extra: Partial<CardDef>): CardDef => { const d = { id: `b4f-${++n}`, name, types: [], cost: { generic: 0 }, colors: [], text: '', ...extra } as CardDef; registerCards([d]); return d; };
const BEAR = (nm = 'B4F Bear') => { const d = mkDef(nm, { types: ['Creature'], sub: ['Bear'], power: 2, toughness: 2, colors: ['G'] }); registerCards([d]); return d; };
const BOLT = () => { const d = mkDef('B4F Bolt', { types: ['Instant'], colors: ['R'] }); registerCards([d]); return d; };
function setup(): Game {
  const g = newGame({ seed: 7, humans: [0], skipAiMulligan: true });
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
const official = (name: string) => { const c = (officialB4e as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4fo-${++n}` }; registerCards([d]); return d; };


const lands = (g: Game, pid: number, n: number, color = 'W') => { for (let i = 0; i < n; i++) put(g, pid, LAND(color)); };
const LAND = (col: string) => { const d = mkDef(`B4E ${col} land`, { types: ['Land'], mana: [{ add: [col] }] } as never); registerCards([d]); return d; };

const mana = (g: Game, pid: number, colors: string[]) => { for (const c of colors) g.players[pid].pool.push(c as never); };
const NAMES: string[] = ["Mirror Entity", "Herd Heirloom", "Destiny Spinner", "Not Dead After All", "Triumph of the Hordes", "Akroma's Memorial", "Undying Malice", "Mikaeus, the Unhallowed", "Legolas's Quick Reflexes", "Fake Your Own Death", "Feign Death", "Odric, Lunarch Marshal", "Ophidian Eye", "Blood Moon", "Allosaurus Shepherd", "Mirror Box", "Leyline of the Guildpact", "Kaldra Compleat", "Supernatural Stamina", "Song of the Dryads", "Power Fist", "Passionate Archaeologist", "Valgavoth's Lair", "Sticky Fingers", "Multiversal Passage", "Inkmoth Nexus", "Witness Protection", "Drana and Linvala", "Maha, Its Feathers Night", "Deadeye Navigator"];
const HUMAN_C = () => mkDef('B4E Human', { types: ['Creature'], sub: ['Human'], power: 2, toughness: 2, colors: ['W'] });
const cast = (g: Game, pid: number, d: CardDef, targets: Card[] = []) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); const ok = castSpell(g, pid, c.uid, { targets: targets.map(t => ({ card: t.uid })) }); return { c, ok }; };
const act = (g: Game, pid: number, c: Card, label: string, o: Record<string, unknown> = {}) => { const i = abilitiesOf(g, c).findIndex(a => a.label.includes(label)); return i < 0 ? false : activate(g, pid, c.uid, i, o as never); };


import { exileHiddenFrom, moveCard, declareAttackers as declAtk } from '../src/engine/engine';
const off = (name: string) => { const c = (officialB4e as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `x3-${++n}` }; registerCards([d]); return d; };
const PW = () => mkDef('X3 Walker', { types: ['Planeswalker'], sub: ['Test'], colors: [], loyalty: 4 } as never);
const tokensOf = (g: Game, pid: number, name: string) => g.players[pid].battlefield.filter(c => c.token && def(c).name === name);

describe('older myriad matches its rules text (CR 702.116a)', () => {
  it('asks "you may" for each other opponent and can decline', () => {
    const g = setup(); const m = put(g, 0, off('Warchief Giant'));
    until(g, () => g.awaiting === 'attack' && g.active === 0 && !g.decision);
    declAtk(g, 0, [{ uid: m.uid, defender: 1 }]);
    until(g, () => g.step === 'main2' || (!!g.decision && /^Myriad/.test(g.decision.text)));
    expect(g.decision?.text).toMatch(/^Myriad: create a token copy/);
    answerDecision(g, false); // decline for opponent 2
    until(g, () => g.step === 'main2' || (!!g.decision && /^Myriad/.test(g.decision.text)));
    if (g.decision && /^Myriad/.test(g.decision.text)) answerDecision(g, false); // decline for opponent 3
    until(g, () => g.step === 'main2' || g.step === 'end');
    expect(tokensOf(g, 0, 'Warchief Giant').length).toBe(0);
  });
  it('may create a token attacking a planeswalker an opponent controls', () => {
    const g = setup(); const m = put(g, 0, off('Warchief Giant'));
    until(g, () => g.awaiting === 'attack' && g.active === 0 && !g.decision); const pw = put(g, 2, PW()); pw.counters = { loyalty: 4 };
    declAtk(g, 0, [{ uid: m.uid, defender: 1 }]);
    const answers: string[] = [];
    until(g, () => g.step === 'endCombat' || g.step === 'main2' || g.step === 'end', d => {
      answers.push(d.text);
      if (d.kind === 'may') return true;
      if (d.kind === 'color') return 'X3 Walker';
      return undefined;
    });
    const toks = tokensOf(g, 0, 'Warchief Giant');
    expect(toks.length).toBe(2);
    expect(toks.some(t => t.atkPw === pw.uid && t.attacking === 2)).toBe(true);
    expect(answers.some(a => /planeswalker they control\.$/.test(a) && /attacks/.test(a))).toBe(true);
  });
});

describe('Deflecting Palm can choose sources in hidden zones', () => {
  it('offers cards in opponents\' hands and libraries', () => {
    const g = setup();
    g.players[1].hand.push(mk(g, 1, BEAR('X3 Hidden Bear')));
    const palm = mk(g, 0, off('Deflecting Palm')); g.players[0].hand.push(palm); mana(g, 0, ['R', 'W']);
    expect(castSpell(g, 0, palm.uid)).toBe(true);
    until(g, () => !!g.decision || (!g.stack.length && !g.pending.length));
    expect(g.decision?.kind).toBe('pick');
    const cards = (g.decision as { cards: Card[] }).cards;
    expect(g.players[1].hand.length).toBeGreaterThan(0);
    expect(cards.some(c => g.players[1].hand.includes(c))).toBe(true);
    expect(cards.some(c => g.players[1].library.includes(c))).toBe(true);
  });
});

describe('face-down exiled cards stay hidden (CR 406.3)', () => {
  it('Ugin, the Ineffable lets its controller look, but nobody else', () => {
    const g = setup(); const u = put(g, 0, off('Ugin, the Ineffable'));
    const i = abilitiesOf(g, u).findIndex(a => a.label.includes('+1'));
    expect(activate(g, 0, u.uid, i)).toBe(true);
    until(g, () => !g.stack.length && !g.pending.length && !g.decision);
    const fd = g.players.flatMap(p => p.exile).find(c => c.faceDown)!;
    expect(fd).toBeTruthy();
    expect(exileHiddenFrom(g, fd, 0)).toBe(false);
    expect(exileHiddenFrom(g, fd, 1)).toBe(true);
  });
  it('Praetor\'s Grasp: the caster may look, the card\'s owner may not', () => {
    const g = setup();
    const gr = mk(g, 0, off("Praetor's Grasp")); g.players[0].hand.push(gr); mana(g, 0, ['B', 'B', 'C']);
    expect(castSpell(g, 0, gr.uid, { targets: [{ player: 1 }] })).toBe(true);
    until(g, () => (!!g.decision && g.decision.kind === 'pick') || (!g.stack.length && !g.pending.length));
    if (g.decision?.kind === 'pick') { const pick = g.decision.cards[0]; answerDecision(g, [pick.uid]); }
    until(g, () => !g.stack.length && !g.pending.length && !g.decision);
    const fd = g.players.flatMap(p => p.exile).find(c => c.faceDown)!;
    expect(fd).toBeTruthy();
    expect(exileHiddenFrom(g, fd, 0)).toBe(false);
    g.players[1].human = true;
    expect(exileHiddenFrom(g, fd, 1)).toBe(true);
  });
  it('foretold cards are hidden from opponents', () => {
    const g = setup(); const c = mk(g, 1, BEAR()); c.foretold = g.turn; g.players[1].exile.push(c);
    layer(g);
    expect(exileHiddenFrom(g, c, 1)).toBe(false);
    expect(exileHiddenFrom(g, c, 0)).toBe(true);
    moveCard(g, c, 'hand'); layer(g);
    expect(exileHiddenFrom(g, c, 0)).toBe(false);
  });
});
