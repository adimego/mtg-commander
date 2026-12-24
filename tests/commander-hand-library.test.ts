import { describe, it, expect } from 'vitest';
import { moveCard, newGame, startGame, Game, Card, pass, answerDecision, checkState, draw, discardCard } from '../src/engine/engine';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';

function setup(humans: number[] = [0]): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; p.graveyard = []; p.exile = []; p.pool = []; }
  checkState(g);
  return g;
}
const cmdOf = (g: Game, pid: number) => { const p = g.players[pid]; const c = p.command.find(x => p.commanderIds.includes(x.id))!; p.command = p.command.filter(x => x !== c); p.battlefield.push(c); c.sick = false; return c; };
const isHL = (g: Game) => !!g.decision && g.decision.key.startsWith('cmdhl:');

describe('commander hand/library choice (CR 903.9b)', () => {
  it('a bounced commander: the human owner may put it into the command zone instead of their hand', () => {
    const g = setup(); const cmd = cmdOf(g, 0); checkState(g);
    moveCard(g, cmd, 'hand'); checkState(g);
    expect(isHL(g)).toBe(true);
    answerDecision(g, true);
    expect(g.players[0].command).toContain(cmd); expect(g.players[0].hand).not.toContain(cmd);
  });

  it('a bounced commander may stay in hand', () => {
    const g = setup(); const cmd = cmdOf(g, 0); checkState(g);
    moveCard(g, cmd, 'hand'); checkState(g);
    expect(isHL(g)).toBe(true);
    answerDecision(g, false);
    expect(g.players[0].hand).toContain(cmd);
  });

  it('a commander put on top of its owner\'s library is offered the command zone', () => {
    const g = setup(); const cmd = cmdOf(g, 0); checkState(g);
    moveCard(g, cmd, 'top'); checkState(g);
    expect(isHL(g)).toBe(true);
    expect(g.decision?.text).toContain('library');
    answerDecision(g, true);
    expect(g.players[0].command).toContain(cmd); expect(g.players[0].library).not.toContain(cmd);
  });

  it('drawing a commander from the library offers the command zone', () => {
    const g = setup(); const p = g.players[0]; const cmd = cmdOf(g, 0); checkState(g);
    moveCard(g, cmd, 'top'); checkState(g); answerDecision(g, false);
    expect(p.library[p.library.length - 1]).toBe(cmd);
    draw(g, 0, 1); checkState(g);
    expect(isHL(g)).toBe(true);
    answerDecision(g, true);
    expect(p.command).toContain(cmd);
  });

  it('reordering within the library does not offer the choice', () => {
    const g = setup(); const p = g.players[0]; const cmd = cmdOf(g, 0); checkState(g);
    moveCard(g, cmd, 'top'); checkState(g); answerDecision(g, false);
    p.library.splice(p.library.indexOf(cmd), 1); p.library.unshift(cmd); checkState(g);
    expect(isHL(g)).toBe(false);
  });

  it('AI owner keeps a commander returned to hand, and sends one put into the library to the command zone', () => {
    const g = setup([]); const cmd = cmdOf(g, 0); checkState(g);
    moveCard(g, cmd, 'hand'); checkState(g);
    expect(g.players[0].hand).toContain(cmd);
    const g2 = setup([]); const cmd2 = cmdOf(g2, 0); checkState(g2);
    moveCard(g2, cmd2, 'bottom'); checkState(g2);
    expect(g2.players[0].command).toContain(cmd2);
  });

  it('a discarded commander goes to the graveyard and gets the graveyard choice, not the hand choice', () => {
    const g = setup(); const cmd = cmdOf(g, 0); checkState(g);
    moveCard(g, cmd, 'hand'); checkState(g); answerDecision(g, false);
    discardCard(g, cmd); checkState(g);
    expect(isHL(g)).toBe(false);
    expect(g.decision?.key.startsWith('cmdzone:')).toBe(true);
  });
});
