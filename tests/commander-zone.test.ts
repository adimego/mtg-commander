import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { createToken, power, toughness,
  isTypeOrSub, tapForMana, isType,
  moveCard, findCard, newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  defenders, declareAttackers, declareBlockers, def, castSpell, dealDamage, addCounters, destroy, changeControl, discardCard, ctr, activate, abilitiesOf, draw, canAttack, canBlock, sacrifice, hasKw, costOf, canCast, layer, hasPriority, canActivate,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';
import officialB4e from './fixtures/popular-b4e.json';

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


const cmdOf = (g: Game, pid: number) => { const p = g.players[pid]; const c = p.command.find(x => p.commanderIds.includes(x.id))!; p.command = p.command.filter(x => x !== c); enter(g, c, pid); c.sick = false; return c; };
const isCmdQ = (g: Game) => !!g.decision && g.decision.key.startsWith('cmdzone:');

describe('commander command-zone choice (CR 903.9a)', () => {
  it('human owner is asked when their commander dies, and may leave it in the graveyard', () => {
    const g = setup(); const cmd = cmdOf(g, 0);
    destroy(g, cmd); checkState(g);
    expect(isCmdQ(g)).toBe(true); expect(g.players[0].graveyard).toContain(cmd);
    answerDecision(g, false);
    expect(g.players[0].graveyard).toContain(cmd); expect(g.players[0].command).not.toContain(cmd);
    checkState(g); expect(isCmdQ(g)).toBe(false); // not asked again while it stays there
  });
  it('human owner may put the commander into the command zone', () => {
    const g = setup(); const cmd = cmdOf(g, 0);
    destroy(g, cmd); checkState(g);
    expect(isCmdQ(g)).toBe(true);
    answerDecision(g, true);
    expect(g.players[0].command).toContain(cmd); expect(g.players[0].graveyard).not.toContain(cmd);
  });
  it('a commander left in the graveyard is offered again after it leaves and comes back', () => {
    const g = setup(); const cmd = cmdOf(g, 0);
    destroy(g, cmd); checkState(g); answerDecision(g, false);
    g.players[0].graveyard = g.players[0].graveyard.filter(x => x !== cmd); g.players[0].hand.push(cmd); checkState(g);
    expect(g.decision?.key).toBe(`cmdhl:${cmd.uid}`); answerDecision(g, false); // CR 903.9b: graveyard to hand
    g.players[0].hand = g.players[0].hand.filter(x => x !== cmd); g.players[0].graveyard.push(cmd); checkState(g);
    expect(isCmdQ(g)).toBe(true);
  });
  for (const spell of ['Feign Death', 'Undying Malice', 'Fake Your Own Death', 'Supernatural Stamina']) {
    it(`${spell} returns a commander that died if the owner leaves it in the graveyard`, () => {
      const g = setup(); const cmd = cmdOf(g, 0);
      mana(g, 0, ['B', 'C']); expect(cast(g, 0, official(spell), [cmd]).ok).toBe(true); until(g, () => !g.stack.length && !g.pending.length);
      destroy(g, cmd); checkState(g);
      expect(isCmdQ(g)).toBe(true);
      answerDecision(g, false);
      until(g, () => !g.stack.length && !g.pending.length && !g.decision);
      expect(g.players[0].battlefield.includes(cmd)).toBe(true); expect(cmd.tapped).toBe(true);
    });
    it(`${spell} cannot return a commander whose owner sent it to the command zone`, () => {
      const g = setup(); const cmd = cmdOf(g, 0);
      mana(g, 0, ['B', 'C']); expect(cast(g, 0, official(spell), [cmd]).ok).toBe(true); until(g, () => !g.stack.length && !g.pending.length);
      destroy(g, cmd); checkState(g);
      expect(isCmdQ(g)).toBe(true);
      answerDecision(g, true);
      until(g, () => !g.stack.length && !g.pending.length && !g.decision);
      expect(g.players[0].command).toContain(cmd); expect(g.players[0].battlefield.includes(cmd)).toBe(false);
    });
  }
  it('Deadeye Navigator blinks a commander: it is exiled and returns before state-based actions, so no choice arises', () => {
    const g = setup(); const cmd = cmdOf(g, 0); g.players[0].hand.push(mk(g, 0, official('Deadeye Navigator')));
    mana(g, 0, ['U', 'U', 'U', 'C', 'C', 'C']); const dnCard = g.players[0].hand[g.players[0].hand.length - 1];
    expect(castSpell(g, 0, dnCard.uid)).toBe(true); until(g, () => !g.stack.length && !g.pending.length && (!g.decision || g.decision.key.startsWith('cmdzone:')), d => d.kind === 'may' ? true : d.kind === 'pick' ? [cmd.uid] : undefined); const dn = findCard(g, dnCard.uid)!;
    expect(dn.pair).toBe(cmd.uid);
    mana(g, 0, ['U', 'C']);
    expect(act(g, 0, cmd, 'Exile this creature')).toBe(true);
    until(g, () => !g.stack.length && !g.pending.length && (!g.decision || g.decision.key.startsWith('cmdzone:')), d => d.kind === 'may' ? false : d.kind === 'pick' ? [] : undefined);
    expect(isCmdQ(g)).toBe(false);
    expect(g.players[0].battlefield.includes(cmd)).toBe(true);
  });
  it('exiling a commander asks its owner', () => {
    const g = setup(); const cmd = cmdOf(g, 0);
    moveCard(g, cmd, 'exile'); checkState(g);
    expect(isCmdQ(g)).toBe(true); expect(g.players[0].exile).toContain(cmd);
    answerDecision(g, false);
    expect(g.players[0].exile).toContain(cmd);
  });
  it('AI owner leaves a commander in the graveyard when a return trigger is waiting, otherwise sends it to the command zone', () => {
    const g = setup(); g.players[0].human = false; const cmd = cmdOf(g, 0);
    mana(g, 0, ['B']); expect(cast(g, 0, official('Feign Death'), [cmd]).ok).toBe(true); settleAI(g);
    destroy(g, cmd); checkState(g); settleAI(g);
    expect(g.players[0].battlefield.includes(cmd)).toBe(true);
    const g2 = setup(); g2.players[0].human = false; const cmd2 = cmdOf(g2, 0);
    destroy(g2, cmd2); checkState(g2);
    expect(g2.players[0].command).toContain(cmd2);
  });
});
