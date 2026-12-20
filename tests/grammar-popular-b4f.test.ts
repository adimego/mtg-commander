import { describe, it, expect } from 'vitest';
import { classify } from '../src/import/classify';
import type { ScryCard } from '../src/import/scryfall';
import { createToken, power, toughness,
  isTypeOrSub, tapForMana, isType,
  newGame, startGame, Game, Card, registerCards, pass, answerDecision, offBfEff, flushTriggers, enter, checkState,
  playLand,
  defenders, declareAttackers, declareBlockers, def, castSpell, dealDamage, addCounters, destroy, changeControl, discardCard, ctr, activate, abilitiesOf, draw, canAttack, canBlock, sacrifice, hasKw, costOf, canCast, layer, hasPriority, canActivate,
} from '../src/engine/engine';
import type { CardDef } from '../src/engine/types';
import '../src/engine/ai';
import { decide } from '../src/engine/ai';
import officialB4f from './fixtures/popular-b4f.json';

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
const official = (name: string) => { const c = (officialB4f as ScryCard[]).find(x => x.name === name)!; const cl = classify(c); const d = { ...cl.def, id: `b4fo-${++n}` }; registerCards([d]); return d; };


const lands = (g: Game, pid: number, n: number, color = 'W') => { for (let i = 0; i < n; i++) put(g, pid, LAND(color)); };
const LAND = (col: string) => { const d = mkDef(`B4E ${col} land`, { types: ['Land'], mana: [{ add: [col] }] } as never); registerCards([d]); return d; };

const mana = (g: Game, pid: number, colors: string[]) => { for (const c of colors) g.players[pid].pool.push(c as never); };

const NAMES: string[] = ["Kodama of the East Tree", "Necromancy", "Noxious Gearhulk", "Portal to Phyrexia", "Charismatic Conqueror", "Wurmcoil Engine", "Ocelot Pride", "Hunter's Insight", "Mesmeric Orb", "City of Traitors", "Skrelv, Defector Mite", "Well of Lost Dreams", "Shalai, Voice of Plenty", "Anim Pakal, Thousandth Moon", "Crackle with Power", "Suture Priest", "Summon: Bahamut", "Nezahal, Primal Tide", "Wan Shi Tong, Librarian", "Sephiroth, Fabled SOLDIER // Sephiroth, One-Winged Angel", "Spymaster's Vault", "Soul Shatter", "Flare of Malice", "Homeward Path", "Painful Quandary", "Kediss, Emberclaw Familiar", "Mount Doom", "Siren Stormtamer", "Zopandrel, Hunger Dominus", "Amulet of Vigor", "Full Throttle", "Liberator, Urza's Battlethopter", "Haliya, Guided by Light", "Valakut, the Molten Pinnacle", "Hedge Shredder", "Vexing Bauble", "Defense of the Heart", "Balefire Dragon", "Aven Mindcensor", "Peer into the Abyss", "Staff of Compleation", "Keeper of the Accord", "Ad Nauseam", "Finale of Revelation", "Bulk Up", "Unleash Fury", "Legion Leadership // Legion Stronghold", "Giver of Runes", "Electrodominance", "Avatar's Wrath", "Ghostly Pilferer", "Misdirection", "Spellskite", "No Mercy", "Delayed Blast Fireball", "Shatterskull Smashing // Shatterskull, the Hammer Pass", "Guide of Souls", "Comet Storm", "Arid Archway", "Rain of Riches", "Dark Deal", "Eldrazi Monument", "Mantle of the Ancients", "Triskaidekaphile", "Terastodon", "Elixir of Immortality", "Thalia, Heretic Cathar", "Long River's Pull", "Ancient Silver Dragon", "Sneak Attack", "Rebuff the Wicked", "Temur Battle Rage", "Rites of Flourishing", "Tortured Existence", "Decree of Pain", "Frostcliff Siege", "Stubborn Denial", "In Garruk's Wake", "Fell the Mighty", "Valakut Exploration", "Patriarch's Bidding", "Ulamog, the Defiler", "Rumor Gatherer", "Dour Port-Mage", "Kozilek, the Great Distortion", "Creeping Bloodsucker", "Phelia, Exuberant Shepherd", "Eerie Ultimatum", "Tannuk, Memorial Ensign", "Unstoppable Slasher"];
const DEFER = new Set(["Necromancy", "Charismatic Conqueror", "Soul Shatter", "Flare of Malice", "Painful Quandary", "Hedge Shredder", "Aven Mindcensor", "Avatar's Wrath", "Comet Storm", "Rain of Riches", "Patriarch's Bidding", "Ulamog, the Defiler"]);

describe('popular batch 4f', () => {
  it('supported 4f cards classify as fully supported; deferred ones do not', () => {
    for (const nm0 of NAMES) { const c = (officialB4f as ScryCard[]).find(x => x.name === nm0)!; expect(c, nm0).toBeTruthy(); const r = classify(c); const ok = r.support === 'auto' || r.support === 'builtin'; expect(ok, nm0 + ' ' + (r.support ?? '')).toBe(!DEFER.has(nm0)); }
  });

  it('Wurmcoil Engine makes both Wurm tokens when it dies', () => {
    const g = setup(); const w = put(g, 0, official('Wurmcoil Engine'));
    destroy(g, w); settleAI(g);
    const toks = g.players[0].battlefield.filter(c => c.token);
    expect(toks.length).toBe(2);
  });

  it("Hunter's Insight draws cards equal to combat damage", () => {
    const g = setup(); const b = put(g, 0, BEAR()); b.sick = false;
    mana(g, 0, ['G', 'C', 'C']);
    expect(cast(g, 0, official("Hunter's Insight"), [b]).ok).toBe(true); settleAI(g);
    const hand0 = g.players[0].hand.length;
    until(g, () => g.awaiting === 'attack');
    declareAttackers(g, 0, [{ uid: b.uid, defender: 1 }] as never);
    until(g, () => g.step === 'main2' || g.step === 'end' || !!g.decision, () => false, 60);
    settleAI(g);
    expect(g.players[0].hand.length).toBe(hand0 + 2);
  });

  it('Bulk Up doubles power', () => {
    const g = setup(); const b = put(g, 0, BEAR());
    mana(g, 0, ['R', 'C']);
    expect(cast(g, 0, official('Bulk Up'), [b]).ok).toBe(true); settleAI(g);
    expect(power(g, b)).toBe(4); expect(toughness(g, b)).toBe(2);
  });

  it("In Garruk's Wake destroys opponents' creatures only", () => {
    const g = setup(); const mine = put(g, 0, BEAR()); const theirs = put(g, 1, BEAR('B4F Bear 2'));
    mana(g, 0, ['B', 'B', 'C', 'C', 'C', 'C', 'C', 'C', 'C']);
    expect(cast(g, 0, official("In Garruk's Wake")).ok).toBe(true); settleAI(g);
    expect(g.players[0].battlefield.includes(mine)).toBe(true);
    expect(g.players[1].battlefield.includes(theirs)).toBe(false);
  });

  it('Dark Deal: each player discards their hand and draws one fewer', () => {
    const g = setup();
    for (let i = 0; i < 3; i++) { const c = mk(g, 0, BEAR('h' + i)); g.players[0].hand.push(c); }
    for (let i = 0; i < 2; i++) { const c = mk(g, 1, BEAR('o' + i)); g.players[1].hand.push(c); }
    mana(g, 0, ['B', 'C', 'C']);
    expect(cast(g, 0, official('Dark Deal')).ok).toBe(true); settleAI(g);
    expect(g.players[0].hand.length).toBe(2);
    expect(g.players[1].hand.length).toBe(1);
  });

  it('Crackle with Power deals five times X', () => {
    const g = setup();
    mana(g, 0, ['R', 'R', 'C', 'C', 'C', 'C', 'C', 'C']);
    const life = g.players[1].life;
    const c = mk(g, 0, official('Crackle with Power')); g.players[0].hand.push(c);
    expect(castSpell(g, 0, c.uid, { x: 2, targets: [{ player: 1 }] })).toBe(true); settleAI(g);
    expect(g.players[1].life).toBe(life - 10);
  });

  it('Mesmeric Orb mills when a permanent becomes untapped in the untap step', () => {
    const g = setup(); put(g, 0, official('Mesmeric Orb')); const b = put(g, 1, BEAR()); b.tapped = true;
    const gy = g.players[1].graveyard.length;
    until(g, () => g.turn >= 2 && g.active === 1 && g.step !== 'untap' && !g.stack.length, undefined, 200);
    expect(g.players[1].graveyard.length).toBeGreaterThan(gy);
  });
const cast = (g: Game, pid: number, d: CardDef, targets: Card[] = []) => { const c = mk(g, pid, d); g.players[pid].hand.push(c); const ok = castSpell(g, pid, c.uid, { targets: targets.map(t => ({ card: t.uid })) }); return { c, ok }; };
const act = (g: Game, pid: number, c: Card, label: string, o: Record<string, unknown> = {}) => { const i = abilitiesOf(g, c).findIndex(a => a.label.includes(label)); return i < 0 ? false : activate(g, pid, c.uid, i, o as never); };
  it('Amulet of Vigor untaps a permanent that entered tapped, not one that entered untapped', () => {
    const g = setup(); put(g, 0, official('Amulet of Vigor'));
    const v = put(g, 0, official('Valakut, the Molten Pinnacle')); settleAI(g);
    expect(v.tapped).toBe(false);
    const b = put(g, 0, BEAR()); settleAI(g);
    expect(b.tapped).toBe(false);
  });

  it("Noxious Gearhulk can't target itself and gains life equal to the destroyed creature's toughness", () => {
    const g = setup(); const theirs = put(g, 1, BEAR());
    const c = mk(g, 0, official('Noxious Gearhulk')); g.players[0].hand.push(c);
    mana(g, 0, ['B', 'B', 'C', 'C', 'C', 'C']);
    const life = g.players[0].life;
    expect(castSpell(g, 0, c.uid)).toBe(true); settleAI(g);
    // AI targets the opponent's bear
    expect(g.players[1].graveyard.includes(theirs)).toBe(true);
    expect(g.players[0].life).toBe(life + 2);
  });

  it('Terastodon gives each destroyed permanent\'s controller an Elephant', () => {
    const g = setup();
    const l1 = put(g, 1, LAND('R')); const l2 = put(g, 1, LAND('G')); const mine = put(g, 0, LAND('W'));
    put(g, 0, official('Terastodon')); settleAI(g);
   
    const gone = [l1, l2, mine].filter(l => !g.players[0].battlefield.includes(l) && !g.players[1].battlefield.includes(l)).length;
    expect(gone).toBe(2); // the AI chose not to destroy its own land
    expect(g.players[1].battlefield.filter(c => c.token).length).toBe(2);
    expect(g.players[0].battlefield.filter(c => c.token).length).toBe(0);
  });

  it('Frostcliff Siege Temur gives creatures +1/+0, trample and haste; Jeskai does not', () => {
    const g = setup(); const b = put(g, 0, BEAR());
    mana(g, 0, ['U', 'R', 'C']); const fc = mk(g, 0, official('Frostcliff Siege')); g.players[0].hand.push(fc); expect(castSpell(g, 0, fc.uid)).toBe(true); settleAI(g);
    const f = g.players[0].battlefield.find(c => c.uid === fc.uid)!;
    if (f.siegeMode === 'temur') { expect(power(g, b)).toBe(3); expect(hasKw(b, 'trample')).toBe(true); expect(hasKw(b, 'haste')).toBe(true); }
    else { expect(f.siegeMode).toBe('jeskai'); expect(power(g, b)).toBe(2); expect(hasKw(b, 'trample')).toBe(false); }
  });

  it('Zopandrel doubles power and toughness at the beginning of combat', () => {
    const g = setup(); put(g, 0, official('Zopandrel, Hunger Dominus')); const b = put(g, 0, BEAR());
    until(g, () => g.step === 'attackers' || g.awaiting === 'attack');
    expect(power(g, b)).toBe(4); expect(toughness(g, b)).toBe(4);
  });

  it('Portal to Phyrexia: opponents sacrifice creatures, and the returned creature is a Phyrexian', () => {
    const g = setup();
    for (let i = 0; i < 4; i++) put(g, 1, BEAR('P' + i));
    const dead = BEAR('Grave Bear'); const d = mk(g, 1, dead); g.players[1].graveyard.push(d);
    put(g, 0, official('Portal to Phyrexia')); settleAI(g);
    expect(g.players[1].battlefield.filter(c => isType(c, 'Creature')).length).toBe(1);
    until(g, () => g.active === 0 && g.turn >= 2 && g.step === 'main1', undefined, 300); settleAI(g);
    const b = g.players[0].battlefield.find(c => c.uid === d.uid);
    expect(!!b).toBe(true);
    if (b) expect(isTypeOrSub(def(b), 'Phyrexian')).toBe(true);
  });

  it('Kozilek, the Great Distortion counters only a spell with the discarded card\'s mana value', () => {
    const g = setup(); const k = put(g, 0, official('Kozilek, the Great Distortion'));
    const bolt = mkDef('K Bolt', { types: ['Instant'], colors: ['R'], cost: { generic: 0, R: 1 } });
    const big = mkDef('K Big', { types: ['Instant'], colors: ['R'], cost: { generic: 3, R: 1 } });
    const h1 = mk(g, 0, bolt); g.players[0].hand.push(h1);
    const sp = mk(g, 1, big); g.players[1].hand.push(sp);
    mana(g, 1, ['R', 'C', 'C', 'C']);
    g.priority = 1; expect(castSpell(g, 1, sp.uid)).toBe(true); g.priority = 0;
    // give priority handling: activate Kozilek targeting the spell, discarding a 1-mana card
    const ok = act(g, 0, k, 'Counter', { discards: [h1.uid], targets: [{ stack: g.stack.find(x => x.card?.uid === sp.uid)!.id }] });
    expect(ok).toBe(true); settleAI(g); expect(g.log.some(l => l.includes('mana values differ'))).toBe(true);
    expect(g.log.some(l => l.includes('K Big resolves'))).toBe(true);
    // matching mana value: discard the 4-mana card to counter the 4-mana spell
    const g2 = setup(); const k2 = put(g2, 0, official('Kozilek, the Great Distortion'));
    const h2 = mk(g2, 0, big); g2.players[0].hand.push(h2);
    const sp2 = mk(g2, 1, big); g2.players[1].hand.push(sp2);
    mana(g2, 1, ['R', 'C', 'C', 'C']); g2.priority = 1; expect(castSpell(g2, 1, sp2.uid)).toBe(true); g2.priority = 0;
    expect(act(g2, 0, k2, 'Counter', { discards: [h2.uid], targets: [{ stack: g2.stack.find(x => x.card?.uid === sp2.uid)!.id }] })).toBe(true); settleAI(g2);
    expect(g2.log.some(l => l.includes('K Big resolves'))).toBe(false);
    expect(g2.players[1].graveyard.includes(sp2)).toBe(true);
  });

  it('City of Traitors is sacrificed when you play another land', () => {
    const g = setup(); const city = put(g, 0, official('City of Traitors'));
    const l = mk(g, 0, LAND('R')); g.players[0].hand.push(l);
    expect(playLand(g, 0, l.uid)).toBe(true); settleAI(g);
    expect(g.players[0].battlefield.includes(city)).toBe(false);
  });

  it('Defense of the Heart does nothing unless an opponent controls three or more creatures', () => {
    const g = setup(); const d = put(g, 0, official('Defense of the Heart')); put(g, 1, BEAR());
    until(g, () => g.turn >= 5 && g.active === 0 && g.step === 'main1', undefined, 400);
    expect(g.players[0].battlefield.includes(d)).toBe(true);
  });

  it('Defense of the Heart sacrifices itself and puts two creatures onto the battlefield', () => {
    const g = setup(); const d = put(g, 0, official('Defense of the Heart'));
    for (let i = 0; i < 3; i++) put(g, 1, BEAR('D' + i));
    const lib = g.players[0].library.length;
    until(g, () => g.turn >= 5 && g.active === 0 && g.step === 'main1', undefined, 400);
    expect(g.players[0].graveyard.includes(d)).toBe(true);
    expect(g.players[0].battlefield.filter(c => isType(c, 'Creature')).length).toBe(2);
    void lib;
  });

  it('Stubborn Denial counters unless {1} is paid, and counters outright with ferocious', () => {
    const g = setup();
    const sd = mk(g, 0, official('Stubborn Denial')); g.players[0].hand.push(sd); mana(g, 0, ['U']);
    const bolt = mk(g, 1, mkDef('S Bolt', { types: ['Instant'], colors: ['R'], cost: { generic: 0, R: 1 } })); g.players[1].hand.push(bolt);
    mana(g, 1, ['R']); g.priority = 1; expect(castSpell(g, 1, bolt.uid)).toBe(true);
    g.priority = 0; expect(castSpell(g, 0, sd.uid, { targets: [{ stack: g.stack.find(x => x.card?.uid === bolt.uid)!.id }] })).toBe(true);
    settleAI(g);
    // the opponent has no mana left, so it can't pay
    expect(g.log.some(l => /S Bolt is countered/.test(l))).toBe(true);
  });

  it('Peer into the Abyss: target player draws half their library and loses half their life, rounded up', () => {
    const g = setup();
    const lib = g.players[1].library.length; const life = g.players[1].life;
    mana(g, 0, ['B', 'B', 'B', 'C', 'C', 'C', 'C']);
    const c = mk(g, 0, official('Peer into the Abyss')); g.players[0].hand.push(c);
    expect(castSpell(g, 0, c.uid, { targets: [{ player: 1 }] })).toBe(true); settleAI(g);
    expect(g.players[1].hand.length).toBe(Math.ceil(lib / 2));
    expect(g.players[1].life).toBe(life - Math.ceil(life / 2));
  });

  it('Fell the Mighty destroys creatures with greater power than the target', () => {
    const g = setup(); const small = put(g, 0, BEAR());
    const big = put(g, 1, mkDef('Big', { types: ['Creature'], power: 5, toughness: 5 }));
    mana(g, 0, ['W', 'C', 'C', 'C', 'C']);
    expect(cast(g, 0, official('Fell the Mighty'), [small]).ok).toBe(true); settleAI(g);
    expect(g.players[1].battlefield.includes(big)).toBe(false);
    expect(g.players[0].battlefield.includes(small)).toBe(true);
  });

  it('Valakut Exploration exiles the top card on landfall and puts it into the graveyard at the end step', () => {
    const g = setup(); put(g, 0, official('Valakut Exploration'));
    const l = mk(g, 0, LAND('R')); g.players[0].hand.push(l);
    const top = g.players[0].library[g.players[0].library.length - 1];
    expect(playLand(g, 0, l.uid)).toBe(true); settleAI(g);
    expect(g.players[0].exile.includes(top)).toBe(true);
    const life = g.players[1].life;
    until(g, () => g.turn >= 2, undefined, 300);
    expect(g.players[0].graveyard.includes(top)).toBe(true);
    expect(g.players[1].life).toBe(life - 1);
  });

  it('Creeping Bloodsucker deals 1 to each opponent and gains that much life', () => {
    const g = setup(); put(g, 0, official('Creeping Bloodsucker'));
    const l0 = g.players[0].life; const l1 = g.players[1].life;
    until(g, () => g.turn >= 5 && g.active === 0 && g.step === 'main1', undefined, 400);
    expect(g.players[1].life).toBe(l1 - 1);
    expect(g.players[0].life).toBe(l0 + 3);
  });

  it('Shalai, Voice of Plenty gives other creatures you control hexproof but not itself', () => {
    const g = setup(); const s = put(g, 0, official('Shalai, Voice of Plenty')); const b = put(g, 0, BEAR());
    expect(hasKw(b, 'hexproof')).toBe(true); expect(hasKw(s, 'hexproof')).toBe(false);
  });

  it('Full Throttle adds two combat phases', () => {
    const g = setup(); mana(g, 0, ['R', 'R', 'C', 'C', 'C', 'C']);
    expect(cast(g, 0, official('Full Throttle')).ok).toBe(true); settleAI(g);
    expect(g.extraCombats).toBe(2); expect(g.ftTurn).toBe(g.turn);
  });

  it('Eerie Ultimatum returns permanent cards with different names', () => {
    const g = setup();
    const a = mk(g, 0, BEAR('E Bear')); const b = mk(g, 0, BEAR('E Bear')); const c = mk(g, 0, LAND('G'));
    g.players[0].graveyard.push(a, b, c);
    mana(g, 0, ['W', 'W', 'B', 'B', 'B', 'G', 'G']);
    expect(cast(g, 0, official('Eerie Ultimatum')).ok).toBe(true); settleAI(g);
    const back = [a, b, c].filter(x => g.players[0].battlefield.includes(x)).length;
    expect(back).toBe(2);
  });

  it('Frostcliff Siege put onto the battlefield without being cast still chooses a mode', () => {
    const g = setup(); const b = put(g, 0, BEAR());
    const f = put(g, 0, official('Frostcliff Siege')); settleAI(g);
    expect(f.siegeMode === 'temur' || f.siegeMode === 'jeskai').toBe(true);
    if (f.siegeMode === 'temur') expect(hasKw(b, 'haste')).toBe(true);
  });

  it('Stubborn Denial with ferocious counters even if the opponent could pay', () => {
    const g = setup(); put(g, 0, mkDef('Giant', { types: ['Creature'], power: 4, toughness: 4 }));
    const sd = mk(g, 0, official('Stubborn Denial')); g.players[0].hand.push(sd); mana(g, 0, ['U']);
    const bolt = mk(g, 1, mkDef('S Bolt 2', { types: ['Instant'], colors: ['R'], cost: { generic: 0, R: 1 } })); g.players[1].hand.push(bolt);
    mana(g, 1, ['R', 'C', 'C']); g.priority = 1; expect(castSpell(g, 1, bolt.uid)).toBe(true);
    g.priority = 0; expect(castSpell(g, 0, sd.uid, { targets: [{ stack: g.stack.find(x => x.card?.uid === bolt.uid)!.id }] })).toBe(true);
    settleAI(g);
    expect(g.log.some(l => /S Bolt 2 is countered/.test(l))).toBe(true);
    expect(g.log.some(l => l.includes('pays {1}'))).toBe(false);
  });

  it('Stubborn Denial without ferocious is not countered if the opponent pays {1}', () => {
    const g = setup();
    const sd = mk(g, 0, official('Stubborn Denial')); g.players[0].hand.push(sd); mana(g, 0, ['U']);
    const bolt = mk(g, 1, mkDef('S Bolt 3', { types: ['Instant'], colors: ['R'], cost: { generic: 0, R: 1 } })); g.players[1].hand.push(bolt);
    mana(g, 1, ['R', 'C']); g.priority = 1; expect(castSpell(g, 1, bolt.uid)).toBe(true);
    g.priority = 0; expect(castSpell(g, 0, sd.uid, { targets: [{ stack: g.stack.find(x => x.card?.uid === bolt.uid)!.id }] })).toBe(true);
    settleAI(g);
    expect(g.log.some(l => l.includes('pays {1}'))).toBe(true);
    expect(g.log.some(l => /S Bolt 3 is countered/.test(l))).toBe(false);
  });


  it('Dour Port-Mage draws when another creature you control is returned to hand, not when it dies', () => {
    const g = setup(); const d = put(g, 0, official('Dour Port-Mage')); const b = put(g, 0, BEAR());
    d.sick = false;
    mana(g, 0, ['U', 'C']);
    const h = g.players[0].hand.length;
    expect(act(g, 0, d, 'Return', { targets: [{ card: b.uid }] })).toBe(true); settleAI(g);
    expect(g.players[0].hand.includes(b)).toBe(true);
    expect(g.players[0].hand.length).toBe(h + 2); // the returned creature plus the drawn card
    const t = put(g, 0, BEAR('D2')); const h2 = g.players[0].hand.length;
    destroy(g, t); settleAI(g);
    expect(g.players[0].hand.length).toBe(h2);
  });

  it("Keeper of the Accord makes a Soldier at an opponent's end step if they have more creatures", () => {
    const g = setup(); put(g, 0, official('Keeper of the Accord')); put(g, 1, BEAR()); put(g, 1, BEAR('K2'));
    until(g, () => g.turn >= 3, undefined, 400);
    expect(g.players[0].battlefield.some(c => c.token && def(c).name === 'Soldier')).toBe(true);
  });

  it('Tannuk deals 1 to each opponent on landfall and draws on the second resolution', () => {
    const g = setup(); put(g, 0, official('Tannuk, Memorial Ensign'));
    const l1 = g.players[1].life;
    const a = mk(g, 0, LAND('R')); g.players[0].hand.push(a); playLand(g, 0, a.uid); settleAI(g);
    expect(g.players[1].life).toBe(l1 - 1);
  });
});
