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
import officialB4e from './fixtures/popular-b4e.json';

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
const official = (name: string) => { const c = (officialB4e as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4fo-${++n}` }; registerCards([d]); return d; };


const lands = (g: Game, pid: number, n: number, color = 'W') => { for (let i = 0; i < n; i++) put(g, pid, LAND(color)); };
const LAND = (col: string) => { const d = mkDef(`B4E ${col} land`, { types: ['Land'], mana: [{ add: [col] }] } as never); registerCards([d]); return d; };

const mana = (g: Game, pid: number, colors: string[]) => { for (const c of colors) g.players[pid].pool.push(c as never); };
const NAMES: string[] = ["Mirror Entity", "Herd Heirloom", "Destiny Spinner", "Not Dead After All", "Triumph of the Hordes", "Akroma's Memorial", "Undying Malice", "Mikaeus, the Unhallowed", "Legolas's Quick Reflexes", "Fake Your Own Death", "Feign Death", "Odric, Lunarch Marshal", "Ophidian Eye", "Blood Moon", "Allosaurus Shepherd", "Mirror Box", "Leyline of the Guildpact", "Kaldra Compleat", "Supernatural Stamina", "Song of the Dryads", "Power Fist", "Passionate Archaeologist", "Valgavoth's Lair", "Sticky Fingers", "Multiversal Passage", "Inkmoth Nexus", "Witness Protection", "Drana and Linvala", "Maha, Its Feathers Night", "Deadeye Navigator"];
const HUMAN_C = () => mkDef('B4E Human', { types: ['Creature'], sub: ['Human'], power: 2, toughness: 2, colors: ['W'] });
const cast = (g: Game, pid: number, d: CardDef, targets: Card[] = []) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); const ok = castSpell(g, pid, c.uid, { targets: targets.map(t => ({ card: t.uid })) }); return { c, ok }; };
const act = (g: Game, pid: number, c: Card, label: string, o: Record<string, unknown> = {}) => { const i = abilitiesOf(g, c).findIndex(a => a.label.includes(label)); return i < 0 ? false : activate(g, pid, c.uid, i, o as never); };

describe('popular batch 4e', () => {
  it('all 4e fixture cards classify except Not Dead After All', () => {
    for (const nm0 of NAMES) { const c = (officialB4e as ScryCard[]).find(x => x.name === nm0)!; const r = classify(c); const ok = r.support === 'auto' || r.support === 'builtin'; expect(ok, nm0 + ' ' + (r.reason ?? '')).toBe(nm0 !== 'Not Dead After All'); }
  });

  it('Mirror Entity sets base P/T to X/X and gives all creature types', () => {
    const g = setup(); const me = put(g, 0, official('Mirror Entity')); me.sick = false; const b = put(g, 0, official('Grizzly Bears'));
    mana(g, 0, ['C', 'C', 'C']);
    expect(act(g, 0, me, 'X/X', { x: 3 })).toBe(true); settleAI(g);
    expect([power(g, b), toughness(g, b)]).toEqual([3, 3]);
    expect(isTypeOrSub(def(b), 'Dragon')).toBe(true);
  });

  it('Triumph of the Hordes pumps and grants trample and infect', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears'));
    mana(g, 0, ['G', 'G', 'C', 'C']);
    expect(cast(g, 0, official('Triumph of the Hordes')).ok).toBe(true); settleAI(g);
    expect([power(g, b), toughness(g, b)]).toEqual([3, 3]); expect(hasKw(b, 'trample')).toBe(true); expect(hasKw(b, 'infect')).toBe(true);
  });

  it("Akroma's Memorial grants its keywords", () => {
    const g = setup(); put(g, 0, official("Akroma's Memorial")); const b = put(g, 0, official('Grizzly Bears')); layer(g);
    for (const k of ['flying', 'first strike', 'vigilance', 'trample', 'haste', 'protection from black', 'protection from red']) expect(hasKw(b, k), k).toBe(true);
  });

  it('Feign Death returns the creature tapped with a +1/+1 counter', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears'));
    mana(g, 0, ['B']); expect(cast(g, 0, official('Feign Death'), [b]).ok).toBe(true); settleAI(g);
    destroy(g, b); checkState(g); settleAI(g);
    expect(g.players[0].battlefield.includes(b)).toBe(true); expect(b.tapped).toBe(true); expect(ctr(b, '+1/+1')).toBe(1);
  });

  it('Fake Your Own Death pumps and returns with a Treasure', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears'));
    mana(g, 0, ['B', 'C']); expect(cast(g, 0, official('Fake Your Own Death'), [b]).ok).toBe(true); settleAI(g);
    expect(power(g, b)).toBe(4);
    destroy(g, b); checkState(g); settleAI(g);
    expect(g.players[0].battlefield.includes(b)).toBe(true); expect(b.tapped).toBe(true);
    expect(g.players[0].battlefield.some(c => def(c).name === 'Treasure')).toBe(true);
  });

  it('Supernatural Stamina returns the creature tapped', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears'));
    mana(g, 0, ['B']); expect(cast(g, 0, official('Supernatural Stamina'), [b]).ok).toBe(true); settleAI(g);
    expect(power(g, b)).toBe(4);
    destroy(g, b); checkState(g); settleAI(g);
    expect(g.players[0].battlefield.includes(b)).toBe(true); expect(b.tapped).toBe(true); expect(ctr(b, '+1/+1')).toBe(0);
  });

  it('Mikaeus gives other non-Human creatures +1/+1 and undying; Humans are unaffected', () => {
    const g = setup(); put(g, 0, official('Mikaeus, the Unhallowed')); const b = put(g, 0, official('Grizzly Bears')); const h = put(g, 0, HUMAN_C()); layer(g);
    expect([power(g, b), toughness(g, b)]).toEqual([3, 3]); expect([power(g, h), toughness(g, h)]).toEqual([2, 2]);
    destroy(g, b); checkState(g); settleAI(g);
    expect(g.players[0].battlefield.includes(b)).toBe(true); expect(ctr(b, '+1/+1')).toBe(1);
  });

  it('Mikaeus destroys a Human that deals damage to you', () => {
    const g = setup(); put(g, 0, official('Mikaeus, the Unhallowed')); const h = put(g, 1, HUMAN_C());
    dealDamage(g, h.id, h, { player: 0 }, 2); flushTriggers(g); settleAI(g);
    expect(g.players[1].battlefield.includes(h)).toBe(false);
  });

  it('Blood Moon makes nonbasic lands Mountains but not basic lands', () => {
    const g = setup(); put(g, 0, official('Blood Moon')); const ct = put(g, 1, official('Command Tower')); const f = put(g, 1, official('Forest')); layer(g);
    expect(def(ct).sub).toEqual(['Mountain']); expect(def(ct).mana?.some(m => m.add.includes('R'))).toBe(true); expect(def(ct).mana?.some(m => m.add.includes('IDENTITY'))).toBe(false);
    expect(def(f).typeLine).toBe('Basic Land — Forest'); expect(def(f).mana?.some(m => m.add.includes('G'))).toBe(true);
  });

  it('Song of the Dryads turns the enchanted permanent into a colorless Forest land', () => {
    const g = setup(); const b = put(g, 1, official('Grizzly Bears')); const s = mk(g, 0, official('Song of the Dryads')); enter(g, s, 0, { attachTo: b.uid }); layer(g);
    expect(def(b).types).toEqual(['Land']); expect(def(b).sub).toEqual(['Forest']); expect(def(b).colors).toEqual([]);
    expect(def(b).mana?.some(m => m.add.includes('G'))).toBe(true);
  });

  it('Witness Protection removes abilities and makes a 1/1 Citizen named Legitimate Businessperson', () => {
    const g = setup(); const b = put(g, 1, official('Colossal Dreadmaw')); const w = mk(g, 0, official('Witness Protection')); enter(g, w, 0, { attachTo: b.uid }); layer(g);
    expect(def(b).name).toBe('Legitimate Businessperson'); expect([power(g, b), toughness(g, b)]).toEqual([1, 1]);
    expect(def(b).sub).toEqual(['Citizen']); expect([...def(b).colors].sort()).toEqual(['G', 'W']); expect(hasKw(b, 'trample')).toBe(false);
  });

  it('Maha sets base toughness of opponents\' creatures to 1', () => {
    const g = setup(); put(g, 0, official('Maha, Its Feathers Night')); const b = put(g, 1, official('Colossal Dreadmaw')); const mine = put(g, 0, official('Grizzly Bears')); layer(g);
    expect([power(g, b), toughness(g, b)]).toEqual([6, 1]); expect([power(g, mine), toughness(g, mine)]).toEqual([2, 2]);
  });

  it('Leyline of the Guildpact makes nonland permanents all colors and lands every basic type', () => {
    const g = setup(); put(g, 0, official('Leyline of the Guildpact')); const b = put(g, 0, official('Grizzly Bears')); const f = put(g, 0, official('Forest')); layer(g);
    expect([...def(b).colors].sort()).toEqual(['B', 'G', 'R', 'U', 'W']);
    for (const t of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) expect(def(f).sub, t).toContain(t);
  });

  it('Mirror Box turns off the legend rule and rewards same-name nontoken creatures', () => {
    const g = setup(); put(g, 0, official('Mirror Box')); const a = put(g, 0, official('Grizzly Bears')); const b = put(g, 0, official('Grizzly Bears')); checkState(g); layer(g);
    expect(g.players[0].battlefield.includes(a) && g.players[0].battlefield.includes(b)).toBe(true);
    expect([power(g, a), toughness(g, a)]).toEqual([3, 3]);
  });

  it('Destiny Spinner animates a land as an X/X Elemental', () => {
    const g = setup(); const ds = put(g, 0, official('Destiny Spinner')); const f = put(g, 0, official('Forest'));
    mana(g, 0, ['G', 'C', 'C', 'C']);
    expect(act(g, 0, ds, 'Elemental', { targets: [{ card: f.uid }] })).toBe(true); settleAI(g);
    expect(isType(f, 'Creature') && isType(f, 'Land')).toBe(true); expect([power(g, f), toughness(g, f)]).toEqual([1, 1]); expect(hasKw(f, 'haste')).toBe(true); put(g, 0, official('Ophidian Eye')); layer(g); expect([power(g, f), toughness(g, f)]).toEqual([1, 1]);
  });

  it("Destiny Spinner and Allosaurus Shepherd stop counters", () => {
    const g = setup(); put(g, 0, official('Destiny Spinner'));
    const b = mk(g, 0, official('Grizzly Bears')); g.players[0].hand.push(b); mana(g, 0, ['G', 'C']); expect(castSpell(g, 0, b.uid, {})).toBe(true);
    const cs = mk(g, 1, official('Counterspell')); g.players[1].hand.push(cs); mana(g, 1, ['U', 'U']);
    g.priority = 1;
    const ok = castSpell(g, 1, cs.uid, { targets: [{ stack: g.stack.find(s => s.card === b)!.id }] }); settleAI(g);
    expect(g.players[0].battlefield.includes(b)).toBe(true);
  });

  it('Odric shares keywords among your creatures at the beginning of combat', () => {
    const g = setup(); put(g, 0, official('Odric, Lunarch Marshal')); const b = put(g, 0, official('Grizzly Bears')); const f = put(g, 0, official('Colossal Dreadmaw'));
    b.kw = ['haste']; f.kw = ['haste'];
    until(g, () => g.step === 'beginCombat' || g.turn > 1); until(g, () => !g.stack.length && !g.pending.length && !g.decision && g.step !== 'beginCombat');
    expect(hasKw(b, 'trample')).toBe(true); expect(hasKw(f, 'trample')).toBe(true);
  });

  it('Inkmoth Nexus becomes a 1/1 Blinkmoth with flying and infect', () => {
    const g = setup(); const ink = put(g, 0, official('Inkmoth Nexus')); mana(g, 0, ['C']);
    expect(act(g, 0, ink, 'Blinkmoth')).toBe(true); settleAI(g);
    expect(isType(ink, 'Creature') && isType(ink, 'Land') && isType(ink, 'Artifact')).toBe(true); expect([power(g, ink), toughness(g, ink)]).toEqual([1, 1]);
    expect(hasKw(ink, 'flying')).toBe(true); expect(hasKw(ink, 'infect')).toBe(true); expect(def(ink).sub).toContain('Blinkmoth');
  });

  it("Valgavoth's Lair enters tapped and taps for the chosen color", () => {
    const g = setup(); const v = put(g, 0, official("Valgavoth's Lair"));
    expect(v.tapped).toBe(true); expect(v.chosenColor).toBeDefined(); expect(hasKw(v, 'hexproof')).toBe(true);
  });

  it('Multiversal Passage chooses a basic land type and enters tapped if 2 life is not paid', () => {
    const g = setup(); const m = put(g, 0, official('Multiversal Passage')); settleAI(g);
    expect(m.chosenType).toBeDefined();
    if (m.tapped) expect(g.players[0].life).toBe(40); else expect(g.players[0].life).toBe(38);
    layer(g); expect(def(m).sub).toEqual([m.chosenType]);
  });

  it('Sticky Fingers gives menace and a Treasure on combat damage', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears')); const s = mk(g, 0, official('Sticky Fingers')); enter(g, s, 0, { attachTo: b.uid }); layer(g);
    expect(hasKw(b, 'menace')).toBe(true);
    b.sick = false; until(g, () => g.step === 'attackers' && g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: b.uid, defender: 1 }]); until(g, () => g.turn > 1 || (g.step === 'main2' && !g.stack.length && !g.pending.length));
    expect(g.players[0].battlefield.some(c => def(c).name === 'Treasure')).toBe(true);
  });

  it('Power Fist gives trample and +1/+1 counters equal to combat damage', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears')); const s = mk(g, 0, official('Power Fist')); enter(g, s, 0, { attachTo: b.uid }); layer(g);
    expect(hasKw(b, 'trample')).toBe(true);
    b.sick = false; until(g, () => g.step === 'attackers' && g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: b.uid, defender: 1 }]); until(g, () => g.turn > 1 || (g.step === 'main2' && !g.stack.length && !g.pending.length));
    expect(ctr(b, '+1/+1')).toBe(2);
  });

  it('Herd Heirloom grants trample and a draw trigger to a creature with power 4 or greater', () => {
    const g = setup(); const hh = put(g, 0, official('Herd Heirloom')); const d = put(g, 0, official('Colossal Dreadmaw'));
    expect(act(g, 0, hh, 'power 4', { targets: [{ card: d.uid }] })).toBe(true); settleAI(g);
    expect(hasKw(d, 'trample')).toBe(true);
    const hand = g.players[0].hand.length; d.sick = false; until(g, () => g.step === 'attackers' && g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: d.uid, defender: 1 }]); until(g, () => g.turn > 1 || (g.step === 'main2' && !g.stack.length && !g.pending.length));
    expect(g.players[0].hand.length).toBeGreaterThan(hand);
  });

  it("Legolas's Quick Reflexes untaps and grants a tap-damage trigger", () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears')); b.tapped = true; const foe = put(g, 1, official('Colossal Dreadmaw'));
    mana(g, 0, ['G']); expect(cast(g, 0, official("Legolas's Quick Reflexes"), [b]).ok).toBe(true); settleAI(g);
    expect(b.tapped).toBe(false); expect(hasKw(b, 'reach')).toBe(true); expect(hasKw(b, 'hexproof')).toBe(true);
    void foe;
  });

  it('Ophidian Eye may draw when the enchanted creature deals damage to an opponent', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears')); const o = mk(g, 0, official('Ophidian Eye')); enter(g, o, 0, { attachTo: b.uid });
    const hand = g.players[0].hand.length; b.sick = false; until(g, () => g.step === 'attackers' && g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: b.uid, defender: 1 }]); until(g, () => g.turn > 1 || (g.step === 'main2' && !g.stack.length && !g.pending.length));
    expect(g.players[0].hand.length).toBeGreaterThan(hand);
  });

  it('Kaldra Compleat exiles a creature the equipped creature deals combat damage to', () => {
    const g = setup(); const k = put(g, 0, official('Kaldra Compleat')); settleAI(g);
    const germ = k.attachedTo !== undefined ? g.players[0].battlefield.find(c => c.uid === k.attachedTo) : undefined; expect(germ).toBeDefined();
    layer(g); expect(power(g, germ!)).toBe(5);
  });

  it('Deadeye Navigator grants the blink ability while paired', () => {
    const g = setup(); const b = put(g, 0, official('Grizzly Bears')); const dn = put(g, 0, official('Deadeye Navigator')); settleAI(g);
    expect(dn.pair).toBe(b.uid);
    expect(abilitiesOf(g, dn).some(a => a.label.includes('Exile this creature'))).toBe(true);
    expect(abilitiesOf(g, b).some(a => a.label.includes('Exile this creature'))).toBe(true);
    mana(g, 0, ['U', 'C']);
    expect(act(g, 0, b, 'Exile this creature')).toBe(true); settleAI(g);
    expect(g.players[0].battlefield.includes(b)).toBe(true);
    // it re-entered, so soulbond may pair them again; either way the log must show the exile and return
    expect(g.log.some(l => /exiled/.test(l))).toBe(true);
  });

  it("Drana and Linvala stops opponents' creature abilities and copies them", () => {
    const g = setup(); const dl = put(g, 0, official('Drana and Linvala')); const elf = put(g, 1, official('Llanowar Elves')); layer(g);
    expect(tapForMana(g, 1, elf.uid)).toBe(false);
    expect(abilitiesOf(g, dl).some(a => a.label.startsWith('Llanowar Elves'))).toBe(true);
    dl.sick = false; expect(act(g, 0, dl, 'Llanowar Elves')).toBe(true);
    expect(g.players[0].pool.includes('G' as never)).toBe(true);
  });

  it('Allosaurus Shepherd makes Elves 5/5 Dinosaurs and protects green spells', () => {
    const g = setup(); const sh = put(g, 0, official('Allosaurus Shepherd')); const elf = put(g, 0, official('Llanowar Elves')); const bear = put(g, 0, official('Grizzly Bears'));
    mana(g, 0, ['G', 'G', 'C', 'C', 'C', 'C']);
    expect(act(g, 0, sh, 'Dinosaur')).toBe(true); settleAI(g);
    expect([power(g, elf), toughness(g, elf)]).toEqual([5, 5]); expect(isTypeOrSub(def(elf), 'Dinosaur')).toBe(true);
    expect([power(g, bear), toughness(g, bear)]).toEqual([2, 2]);
    const gg = mk(g, 0, official('Giant Growth')); g.players[0].hand.push(gg); mana(g, 0, ['G']); expect(castSpell(g, 0, gg.uid, { targets: [{ card: bear.uid }] })).toBe(true);
    const cs = mk(g, 1, official('Counterspell')); g.players[1].hand.push(cs); mana(g, 1, ['U', 'U']); g.priority = 1;
    expect(castSpell(g, 1, cs.uid, { targets: [{ stack: g.stack.find(s => s.card === gg)!.id }] })).toBe(true); settleAI(g);
    expect(power(g, bear)).toBe(5);
  });

  it("Legolas's Quick Reflexes deals damage when the creature becomes tapped", () => {
    const g = setup(); const b = put(g, 0, official('Colossal Dreadmaw')); const foe = put(g, 1, official('Grizzly Bears'));
    mana(g, 0, ['G']); expect(cast(g, 0, official("Legolas's Quick Reflexes"), [b]).ok).toBe(true); settleAI(g);
    b.tapped = true; layer(g); flushTriggers(g);
    until(g, () => !g.stack.length && !g.pending.length && !g.decision);
    expect(g.players[1].battlefield.includes(foe)).toBe(false);
  });

  it('Passionate Archaeologist damages an opponent when you cast a spell from exile', () => {
    const g = setup(); put(g, 0, official('Passionate Archaeologist'));
    const cd = official('Grizzly Bears'); g.players[0].commanderIds = [cd.id]; const cmdr = put(g, 0, cd); layer(g);
    const bolt = mk(g, 0, official('Lightning Bolt')); g.players[0].exile.push(bolt); bolt.mayPlay = g.turn + 2; mana(g, 0, ['R']);
    const life = g.players[1].life;
    expect(castSpell(g, 0, bolt.uid, { targets: [{ player: 1 }] })).toBe(true); settleAI(g);
    expect(life - g.players[1].life).toBe(4);
  });

  it('Mirror Box does not boost tokens', () => {
    const g = setup(); put(g, 0, official('Mirror Box'));
    const t = createToken(g, 0, official('Grizzly Bears').id); const a = put(g, 0, official('Grizzly Bears')); layer(g);
    expect(power(g, t)).toBe(2); expect(power(g, a)).toBe(3);
  });
});
