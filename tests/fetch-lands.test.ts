import { describe, it, expect } from 'vitest';
import { compileScry } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import {
  newGame, startGame, Game, Card, registerCards, pass, findCard, answerDecision,
  flushTriggers, canActivate, activate, isType, def, abilitiesOf,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/engine';
import '../src/engine/ai';
import { landChipClickAction, landHasNonManaAbility } from '../src/ui/landRow';

let n = 0;
function card(name: string, type_line: string, mana_cost: string, oracle_text: string, o: Partial<ScryCard> = {}): CardDef {
  const cl = compileScry({ name, type_line, mana_cost, oracle_text, colors: [], color_identity: [], keywords: [], ...o });
  const d = { ...cl.def, id: `fl-${++n}-${cl.def.id}` }; registerCards([d]);
  expect(cl.support, `${name}: ${JSON.stringify(cl.unparsed ?? cl.reason)}`).toBe('auto');
  return d;
}
function setup(): Game {
  const g = newGame({ seed: 3, humans: [], skipAiMulligan: true });
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; }
  startGame(g); let i = 0; while (!(g.step === 'main1' && !g.stack.length && g.active === 0) && i++ < 80) { if (g.decision) answerDecision(g, false); else pass(g, g.priority!); }
  for (const p of g.players) { p.library.push(...p.hand); p.hand = []; p.battlefield = []; }
  return g;
}
function put(g: Game, pid: number, d: CardDef, zone: 'battlefield' | 'hand' | 'library' = 'battlefield'): Card {
  const c: Card = { uid: g.nextUid++, id: d.id, owner: pid, tapped: false, sick: false, damage: 0, pp: 0, pt: 0 };
  g.players[pid][zone].push(c); return c;
}
function fillMana(g: Game, pid = 0, n = 8) { for (let i = 0; i < n; i++) g.players[pid].pool.push('W', 'U', 'B', 'R', 'G', 'C'); }
function onlyLib(g: Game, pid: number, d: CardDef) { g.players[pid].library = []; return put(g, pid, d, 'library'); }
function resolve(g: Game) {
  let i = 0;
  while ((g.stack.length || g.decision || g.pending.length) && i++ < 80) {
    if (g.decision) {
      if (g.decision.kind === 'pick') answerDecision(g, (g.decision.cards ?? []).slice(0, Math.max(g.decision.min, 1)).map(c => c.uid));
      else if (g.decision.kind === 'may') answerDecision(g, true);
      else answerDecision(g, false);
    } else if (g.priority != null) pass(g, g.priority);
    else flushTriggers(g);
  }
}
function forest(g: Game): CardDef {
  return card('CR Forest', 'Basic Land — Forest', '', '{T}: Add {G}.', { colors: ['G'] });
}

const TEXTS: Record<string, string> = {
  'Evolving Wilds': '{T}, Sacrifice Evolving Wilds: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.',
  'Terramorphic Expanse': '{T}, Sacrifice Terramorphic Expanse: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.',
  'Fabled Passage': '{T}, Sacrifice Fabled Passage: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle. Then if you control four or more lands, untap that land.',
  'Prismatic Vista': '{T}, Pay 1 life, Sacrifice Prismatic Vista: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.',
  'Polluted Delta': '{T}, Pay 1 life, Sacrifice Polluted Delta: Search your library for an Island or Swamp card, put it onto the battlefield, then shuffle.',
  'Myriad Landscape': '{T}: Add {C}.\n{2}, {T}, Sacrifice Myriad Landscape: Search your library for up to two basic land cards that share a land type, put them onto the battlefield tapped, then shuffle.',
  'Ash Barrens': '{T}: Add {C}.\nBasic landcycling {1} ({1}, Discard this card: Search your library for a basic land card, reveal it, put it into your hand, then shuffle.)',
};

describe('fetch lands: compile, activate the turn they enter, Fabled Passage untap', () => {
  it('all seven named lands compile auto', () => {
    for (const [name, text] of Object.entries(TEXTS)) {
      const d = card(name, name === 'Ash Barrens' || name === 'Myriad Landscape' || name.includes('Passage') || name.includes('Vista') || name.includes('Delta') ? 'Land' : 'Land', '', text);
      expect(d.abilities?.length || d.mana?.length, name).toBeGreaterThan(0);
    }
  });

  it('Evolving Wilds, Terramorphic Expanse, Prismatic Vista and Polluted Delta can fetch the turn they are played', () => {
    const cases: [string, string, string][] = [
      ['Evolving Wilds', TEXTS['Evolving Wilds']!, 'basic land card'],
      ['Terramorphic Expanse', TEXTS['Terramorphic Expanse']!, 'basic land card'],
      ['Prismatic Vista', TEXTS['Prismatic Vista']!, 'basic land card'],
      ['Polluted Delta', TEXTS['Polluted Delta']!, 'Island or Swamp'],
    ];
    for (const [name, text] of cases) {
      const g = setup();
      const basic = name === 'Polluted Delta'
        ? card('CR Island', 'Basic Land — Island', '', '{T}: Add {U}.', { colors: ['U'] })
        : forest(g);
      onlyLib(g, 0, basic);
      const d = card(name, 'Land', '', text);
      const land = put(g, 0, d);
      land.sick = true; // lands don't have summoning sickness for tapping
      const i = abilitiesOf(g, land).findIndex(a => a.sac || /search|sacrific/i.test(a.label));
      expect(i, name).toBeGreaterThanOrEqual(0);
      expect(landHasNonManaAbility(g, land), name).toBe(true);
      expect(landChipClickAction(false, true)).toBe('openActivate');
      g.players[0].life = 20;
      fillMana(g);
      expect(canActivate(g, 0, land, i), name).toBe(true);
      expect(activate(g, 0, land.uid, i), name).toBe(true);
      resolve(g);
      expect(findCard(g, land.uid), name).toBeUndefined();
      expect(g.players[0].battlefield.some(c => isType(c, 'Land') && c.uid !== land.uid), name).toBe(true);
    }
  });

  it('Myriad Landscape still taps for mana and can activate its sac-search when {2} is paid', () => {
    const g = setup();
    const d = card('Myriad Landscape', 'Land', '', TEXTS['Myriad Landscape']!);
    const land = put(g, 0, d);
    expect(def(land).mana?.[0]).toBeTruthy();
    expect(landHasNonManaAbility(g, land)).toBe(true);
    expect(landChipClickAction(true, true)).toBe('tapMana');
    const i = abilitiesOf(g, land).findIndex(a => a.sac || /search|sacrific/i.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    fillMana(g);
    expect(canActivate(g, 0, land, i)).toBe(true);
  });

  it('Ash Barrens cycling is a hand ability, not a battlefield sac', () => {
    const g = setup();
    const d = card('Ash Barrens', 'Land', '', TEXTS['Ash Barrens']!);
    const land = put(g, 0, d);
    expect(landHasNonManaAbility(g, land)).toBe(false);
    const hand = put(g, 0, d, 'hand');
    const i = abilitiesOf(g, hand).findIndex(a => a.zone === 'hand' || /cycling/i.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(abilitiesOf(g, hand)[i]!.zone).toBe('hand');
  });

  it('Fabled Passage untaps the fetched land when you control four or more lands, not itself', () => {
    const g = setup();
    const basic = forest(g);
    onlyLib(g, 0, basic);
    // three other lands already; the fetched land is the fourth
    put(g, 0, card('CR Plains A', 'Basic Land — Plains', '', '{T}: Add {W}.'));
    put(g, 0, card('CR Plains B', 'Basic Land — Plains', '', '{T}: Add {W}.'));
    put(g, 0, card('CR Plains C', 'Basic Land — Plains', '', '{T}: Add {W}.'));
    const d = card('Fabled Passage', 'Land', '', TEXTS['Fabled Passage']!);
    const land = put(g, 0, d);
    land.sick = true;
    const i = abilitiesOf(g, land).findIndex(a => a.sac || /search|sacrific/i.test(a.label));
    expect(i).toBeGreaterThanOrEqual(0);
    // compiled untap should not target the Passage (self) once it is sacrificed
    const fx = (d.abilities ?? [])[i]?.effects ?? [];
    const dump = JSON.stringify(fx);
    expect(dump).toContain('"op":"search"');
    expect(dump).toMatch(/"op":"untap"[^}]*"who":"chosen"/);
    fillMana(g);
    expect(canActivate(g, 0, land, i)).toBe(true);
    expect(activate(g, 0, land.uid, i)).toBe(true);
    resolve(g);
    expect(findCard(g, land.uid)).toBeUndefined();
    const fetched = g.players[0].battlefield.find(c => def(c).name === 'CR Forest');
    expect(fetched).toBeTruthy();
    expect(fetched!.tapped).toBe(false);
  });

  it('Fabled Passage leaves the fetched land tapped when you control fewer than four lands', () => {
    const g = setup();
    const basic = forest(g);
    onlyLib(g, 0, basic);
    put(g, 0, card('CR Plains X', 'Basic Land — Plains', '', '{T}: Add {W}.'));
    const d = card('Fabled Passage', 'Land', '', TEXTS['Fabled Passage']!);
    const land = put(g, 0, d);
    const i = abilitiesOf(g, land).findIndex(a => a.sac || /search|sacrific/i.test(a.label));
    fillMana(g);
    expect(activate(g, 0, land.uid, i)).toBe(true);
    resolve(g);
    const fetched = g.players[0].battlefield.find(c => def(c).name === 'CR Forest');
    expect(fetched).toBeTruthy();
    expect(fetched!.tapped).toBe(true);
  });
});
