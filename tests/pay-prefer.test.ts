import { describe, it, expect } from 'vitest';
import { compileScry } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, answerDecision,
  planPayment, castSpell, findCard,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';

let n = 0;
function card(name: string, type_line: string, mana_cost: string, oracle_text: string, o: Partial<ScryCard> = {}): CardDef {
  const cl = compileScry({ name, type_line, mana_cost, oracle_text, colors: o.colors ?? [], color_identity: o.color_identity ?? o.colors ?? [], keywords: [], ...o });
  const d = { ...cl.def, id: `pp-${++n}-${cl.def.id}` }; registerCards([d]);
  return d;
}
function setup(): Game {
  const g = newGame({ seed: 3, humans: [0], skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; p.pool = []; }
  return g;
}
function put(g: Game, pid: number, d: CardDef, zone: 'battlefield' | 'hand' = 'battlefield'): Card {
  const c: Card = { uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 };
  g.players[pid][zone].push(c); return c;
}

describe('planPayment prefer', () => {
  it('uses a preferred Island and leaves the other Island and a Mountain untapped', () => {
    const g = setup();
    const island = card('PP Island', 'Basic Land — Island', '', '{T}: Add {U}.', { colors: ['U'] });
    const mountain = card('PP Mountain', 'Basic Land — Mountain', '', '{T}: Add {R}.', { colors: ['R'] });
    const a = put(g, 0, island);
    const b = put(g, 0, island);
    const m = put(g, 0, mountain);
    const pl = planPayment(g.players[0], { generic: 0, U: 1 }, { prefer: [b.uid] });
    expect(pl).toBeTruthy();
    expect(pl!.srcs.map(c => c.uid)).toEqual([b.uid]);
    expect(pl!.srcs.map(c => c.uid)).not.toContain(a.uid);
    expect(pl!.srcs.map(c => c.uid)).not.toContain(m.uid);
  });

  it('still auto-pays when prefer is omitted, and prefer does not break unaffordable costs', () => {
    const g = setup();
    const island = card('PP Island2', 'Basic Land — Island', '', '{T}: Add {U}.', { colors: ['U'] });
    const a = put(g, 0, island);
    const auto = planPayment(g.players[0], { generic: 0, U: 1 });
    expect(auto?.srcs.map(c => c.uid)).toEqual([a.uid]);
    expect(planPayment(g.players[0], { generic: 0, U: 2 })).toBeNull();
    expect(planPayment(g.players[0], { generic: 0, U: 1 }, { prefer: [a.uid] })?.srcs[0].uid).toBe(a.uid);
  });

  it('castSpell prefer taps the chosen land and not the other', () => {
    const g = setup();
    const island = card('PP Island3', 'Basic Land — Island', '', '{T}: Add {U}.', { colors: ['U'] });
    const a = put(g, 0, island);
    const b = put(g, 0, island);
    const sp = put(g, 0, card('PP Opt', 'Instant', '{U}', 'Draw a card.', { colors: ['U'] }), 'hand');
    expect(castSpell(g, 0, sp.uid, { prefer: [b.uid] })).toBe(true);
    expect(findCard(g, b.uid)?.tapped).toBe(true);
    expect(findCard(g, a.uid)?.tapped).toBe(false);
  });
});
