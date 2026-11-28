import { describe, it, expect } from 'vitest';
import { compileScry } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, castSpell, pass, findCard,
  answerDecision, flushTriggers, power, def,
} from '../src/engine/engine';
import type { CardDef, Decision } from '../src/engine/engine';
import '../src/engine/ai';

let n = 0;
function card(name: string, type_line: string, mana_cost: string, oracle_text: string, o: Partial<ScryCard> = {}): CardDef {
  const cl = compileScry({ name, type_line, mana_cost, oracle_text, colors: [], color_identity: [], keywords: [], ...o });
  const d = { ...cl.def, id: `cr-${++n}-${cl.def.id}` }; registerCards([d]);
  expect(cl.support, `${name}: ${JSON.stringify(cl.unparsed ?? cl.reason)}`).not.toBe('limited');
  return d;
}
function setup(humans: number[] = []): Game {
  const g = newGame({ seed: 7, humans, skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; }
  return g;
}
function put(g: Game, pid: number, d: CardDef, zone: 'battlefield' | 'hand' | 'library' = 'battlefield'): Card {
  const c: Card = { uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 };
  g.players[pid][zone].push(c); return c;
}
function fillMana(g: Game, pid = 0, n = 12) { for (let i = 0; i < n; i++) g.players[pid].pool.push('W', 'U', 'B', 'R', 'G', 'C'); }
function hasPaidCopyTrig(g: Game, re: RegExp) {
  return g.pending.some(p => re.test(p.trig.label)) || g.stack.some(s => re.test(s.label));
}
function resolve(g: Game, o: { may?: boolean | ((t: string) => boolean); pick?: (cards: Card[], text: string) => number[]; player?: number; color?: string } = {}) {
  let i = 0;
  while ((g.stack.length || g.decision || g.pending.length) && i++ < 200) {
    if (!g.stack.length && !g.decision && g.pending.length) { flushTriggers(g); continue; }
    const d = g.decision as Decision | null;
    if (d) {
      if (d.kind === 'may') answerDecision(g, typeof o.may === 'function' ? o.may(d.text) : o.may !== undefined ? !!o.may : false);
      else if (d.kind === 'pick') answerDecision(g, (o.pick ?? (cs => cs.slice(0, Math.max(d.min, 1)).map(c => c.uid)))(d.cards, d.text));
      else if (d.kind === 'player') answerDecision(g, o.player ?? d.players[0]);
      else if (d.kind === 'color') answerDecision(g, o.color ?? d.options[0]);
      else answerDecision(g, false);
    } else if (g.priority != null) pass(g, g.priority);
    else flushTriggers(g);
  }
  expect(g.stack.length + (g.decision ? 1 : 0), g.log.slice(-8).join(' | ')).toBe(0);
}

const spreeText = 'Replicate {R} (When you cast this spell, copy it for each time you paid its replicate cost. You may choose new targets for the copies.)\nDestroy target artifact.';

describe('choose new targets for Replicate / Storm / Casualty / Conspire copies', () => {
  it('human Replicate retargets the copy: both artifacts die', () => {
    const art = (name: string) => card(name, 'Artifact', '{0}', '');
    const g = setup([0]);
    const a = put(g, 1, art('CR Signet A')); const b = put(g, 1, art('CR Signet B'));
    const sp = put(g, 0, card('CR Spree', 'Sorcery', '{R}', spreeText, { colors: ['R'] }), 'hand');
    fillMana(g);
    expect(castSpell(g, 0, sp.uid, { targets: [{ card: a.uid }], replicate: 1 })).toBe(true);
    expect(g.stack.filter(s => s.kind === 'spell').length).toBe(1);
    expect(hasPaidCopyTrig(g, /replicate/i)).toBe(true);
    resolve(g, { may: t => /choose new targets/i.test(t), pick: cards => [cards.find(c => c.uid === b.uid)?.uid ?? cards[0]!.uid] });
    expect(findCard(g, a.uid)).toBeUndefined();
    expect(findCard(g, b.uid)).toBeUndefined();
  });

  it('human Replicate decline keeps the original target only', () => {
    const art = (name: string) => card(name, 'Artifact', '{0}', '');
    const g = setup([0]);
    const a = put(g, 1, art('CR Keep A')); const b = put(g, 1, art('CR Keep B'));
    const sp = put(g, 0, card('CR Spree Keep', 'Sorcery', '{R}', spreeText, { colors: ['R'] }), 'hand');
    fillMana(g);
    expect(castSpell(g, 0, sp.uid, { targets: [{ card: a.uid }], replicate: 1 })).toBe(true);
    resolve(g, { may: false });
    expect(findCard(g, a.uid)).toBeUndefined();
    expect(findCard(g, b.uid)).toBeTruthy();
  });

  it('AI Replicate still finds a second artifact', () => {
    const art = (name: string) => card(name, 'Artifact', '{0}', '');
    const g = setup([]);
    const a = put(g, 1, art('CR AI A')); const b = put(g, 1, art('CR AI B'));
    const sp = put(g, 0, card('CR Spree AI', 'Sorcery', '{R}', spreeText, { colors: ['R'] }), 'hand');
    fillMana(g);
    expect(castSpell(g, 0, sp.uid, { targets: [{ card: a.uid }], replicate: 1 })).toBe(true);
    resolve(g);
    expect(findCard(g, a.uid)).toBeUndefined();
    expect(findCard(g, b.uid)).toBeUndefined();
  });

  it('human Gigadrowse (card target) retargets the copy at a second land', () => {
    const land = (name: string) => card(name, 'Land', '', '{T}: Add {C}.');
    const g = setup([0]);
    const a = put(g, 1, land('CR Island A')); const b = put(g, 1, land('CR Island B'));
    const sp = put(g, 0, card('CR Gigadrowse', 'Sorcery', '{U}', 'Replicate {U}\nTap target land.', { colors: ['U'] }), 'hand');
    fillMana(g);
    expect(castSpell(g, 0, sp.uid, { targets: [{ card: a.uid }], replicate: 1 })).toBe(true);
    resolve(g, { may: t => /choose new targets/i.test(t), pick: cards => [cards.find(c => c.uid === b.uid)?.uid ?? cards[0]!.uid] });
    expect(a.tapped && b.tapped).toBe(true);
  });

  it('human Replicate can retarget a player-target copy', () => {
    const g = setup([0]);
    const sp = put(g, 0, card('CR Mind', 'Sorcery', '{B}', 'Replicate {B}\nTarget player loses 2 life.', { colors: ['B'] }), 'hand');
    fillMana(g);
    const l1 = g.players[1].life, l2 = g.players[2].life;
    expect(castSpell(g, 0, sp.uid, { targets: [{ player: 1 }], replicate: 1 })).toBe(true);
    resolve(g, { may: t => /choose new targets/i.test(t), player: 2 });
    expect(g.players[1].life).toBe(l1 - 2);
    expect(g.players[2].life).toBe(l2 - 2);
  });

  it('human Replicate can retarget an any-target copy onto a player or a creature', () => {
    const g = setup([0]);
    const cr = put(g, 1, card('CR Goat', 'Creature — Goat', '{0}', '', { power: '1', toughness: '3' }));
    const sp = put(g, 0, card('CR Pyromatics', 'Sorcery', '{1}{R}', 'Replicate {1}{R}\nCR Pyromatics deals 1 damage to any target.', { colors: ['R'] }), 'hand');
    fillMana(g);
    const life = g.players[1].life;
    expect(castSpell(g, 0, sp.uid, { targets: [{ player: 1 }], replicate: 1 })).toBe(true);
    resolve(g, { may: t => /choose new targets/i.test(t), color: 'A permanent or card', pick: cards => [cards.find(c => c.uid === cr.uid)?.uid ?? cards[0]!.uid] });
    expect(g.players[1].life).toBe(life - 1);
    expect(cr.damage).toBe(1);
  });

  it('human Storm retargets a Grapeshot copy at a creature', () => {
    const g = setup([0]);
    const bolt = card('CR Shock', 'Instant', '{0}', 'CR Shock deals 1 damage to any target.');
    const storm = card('CR Grapeshot', 'Sorcery', '{0}', 'CR Grapeshot deals 1 damage to any target.\nStorm');
    expect(storm.storm).toBe(true);
    const cr = put(g, 1, card('CR Wall', 'Creature — Wall', '{0}', '', { power: '0', toughness: '3' }));
    const a = put(g, 0, bolt, 'hand');
    const b = put(g, 0, storm, 'hand');
    fillMana(g);
    expect(castSpell(g, 0, a.uid, { targets: [{ player: 1 }] })).toBe(true);
    resolve(g, { may: false });
    const life = g.players[1].life;
    expect(castSpell(g, 0, b.uid, { targets: [{ player: 1 }] })).toBe(true);
    resolve(g, { may: t => /choose new targets/i.test(t), color: 'A permanent or card', pick: cards => [cards.find(c => c.uid === cr.uid)?.uid ?? cards[0]!.uid] });
    expect(g.log.some(l => /Storm: copy/i.test(l))).toBe(true);
    expect(g.players[1].life).toBe(life - 1);
    expect(cr.damage).toBe(1);
  });

  it('human Casualty retargets the copy at a second creature', () => {
    const cr = (name: string, p = '2', t = '2') => card(name, 'Creature — Goat', '{0}', '', { power: p, toughness: t });
    const g = setup([0]);
    const fodder = put(g, 0, cr('CR Fodder', '1', '1'));
    const a = put(g, 1, cr('CR Prey A')); const b = put(g, 1, cr('CR Prey B'));
    const sp = put(g, 0, card('CR Cut', 'Sorcery', '{0}', 'Casualty 1\nDestroy target creature.'), 'hand');
    fillMana(g);
    expect(castSpell(g, 0, sp.uid, { casualty: 1, sacs: [fodder.uid], targets: [{ card: a.uid }] })).toBe(true);
    expect(hasPaidCopyTrig(g, /casualty/i)).toBe(true);
    resolve(g, { may: t => /choose new targets/i.test(t), pick: cards => [cards.find(c => c.uid === b.uid)?.uid ?? cards[0]!.uid] });
    expect(findCard(g, a.uid)).toBeUndefined();
    expect(findCard(g, b.uid)).toBeUndefined();
    expect(findCard(g, fodder.uid)).toBeUndefined();
  });

  it('human Conspire retargets the copy at a second creature', () => {
    const cr = (name: string, colors: ScryCard['colors'] = ['G']) => card(name, 'Creature — Elf', '{G}', '', { power: '1', toughness: '1', colors });
    const g = setup([0]);
    const tapA = put(g, 0, cr('CR Elf A')); const tapB = put(g, 0, cr('CR Elf B'));
    const a = put(g, 0, card('CR Bear A', 'Creature — Bear', '{G}', '', { power: '2', toughness: '2', colors: ['G'] }));
    const b = put(g, 0, card('CR Bear B', 'Creature — Bear', '{G}', '', { power: '2', toughness: '2', colors: ['G'] }));
    const sp = put(g, 0, card('CR Blessing', 'Instant', '{G}', 'Conspire\nTarget creature gets +2/+2 until end of turn.', { colors: ['G'] }), 'hand');
    fillMana(g);
    expect(castSpell(g, 0, sp.uid, { conspire: [tapA.uid, tapB.uid], targets: [{ card: a.uid }] })).toBe(true);
    expect(hasPaidCopyTrig(g, /conspire/i)).toBe(true);
    resolve(g, { may: t => /choose new targets/i.test(t), pick: cards => [cards.find(c => c.uid === b.uid)?.uid ?? cards[0]!.uid] });
    expect(power(g, a)).toBeGreaterThanOrEqual(4);
    expect(power(g, b)).toBeGreaterThanOrEqual(4);
    expect(tapA.tapped && tapB.tapped).toBe(true);
  });
});
