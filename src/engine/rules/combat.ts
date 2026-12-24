import { CARDS, addCounters, addPlayerCounters, amt, ask, attackers, checkState, createToken, ctl, dealDamage, def, defenders, emit, findCard, givePriority, hasKw, isType, log, monarchTrig, nm, power, strikesFirst, toughness } from '../engine';
import type { Effect } from '../engine';
import type { Card, Game, GameEvent, ResCtx } from '../engine';

function maybeFinishBlocks(g: Game) { if (g.awaiting === 'block' && defenders(g).every(d => g.blockersDone.includes(d))) { g.awaiting = null; jewelCheck(g); givePriority(g); } }
/** Coveted Jewel: unblocked attackers at its controller → the attacker draws three and gains control of it. */
function jewelCheck(g: Game) { for (const q of g.players) if (q.id !== g.active) for (const j of q.battlefield) if (def(j).jewel && attackers(g).some(a => a.attacking === q.id && !a.blockedBy?.length)) g.pending.push({ controller: q.id, sourceId: j.id, sourceUid: j.uid, trig: { on: 'x', label: 'the attacking player draws three cards and gains control of it', effects: [{ op: 'script', kind: 'jewel' } as Effect] }, event: { player: g.active } }); }
interface Dmg { src: Card; toCard?: Card; toPlayer?: number; amt: number; pw?: boolean }
/** Unblocked/trample damage goes to the attacked planeswalker (if it's still there) or the defending player. */
function hitDef(g: Game, a: Card, amt: number): Dmg {
  if (a.atkPw !== undefined) { const w = findCard(g, a.atkPw); return w && w.owner === a.attacking && isType(w, 'Planeswalker') ? { src: a, toCard: w, amt, pw: true } : { src: a, amt: 0 }; }
  return { src: a, toPlayer: a.attacking, amt };
}
function dealCombat(g: Game, first: boolean, hadFirst = false) {
  for (const p of g.players) for (const c of p.battlefield) delete c.hitVs;
  const strikes = (c: Card) => first ? strikesFirst(c) : (!hadFirst || !hasKw(c, 'first strike') || hasKw(c, 'double strike'));
  const ev: Dmg[] = [];
  for (const a of attackers(g)) {
    if (!strikes(a)) continue; const pw = power(g, a); if (pw <= 0) continue;
    if (!a.blockedBy?.length || def(a).asThoughUnblocked) { ev.push(hitDef(g, a, pw)); continue; }
    const bl = a.blockedBy.map(u => findCard(g, u)).filter((x): x is Card => !!x && (x.blocking === a.uid || (x.alsoBlocking ?? []).includes(a.uid))); let rem = pw;
    bl.forEach((b, i) => {
      const lethal = hasKw(a, 'deathtouch') ? 1 : Math.max(0, toughness(g, b) - b.damage);
      const amt = i === bl.length - 1 && !hasKw(a, 'trample') ? rem : Math.min(rem, lethal);
      if (amt > 0) ev.push({ src: a, toCard: b, amt }); rem -= amt;
    });
    if (rem > 0 && hasKw(a, 'trample')) ev.push(hitDef(g, a, rem));
  }
  for (const p of g.players) for (const b of p.battlefield) {
    if (b.blocking === undefined || !strikes(b)) continue;
    const ats = [b.blocking, ...(b.alsoBlocking ?? [])].map(u => findCard(g, u)).filter((x): x is Card => !!x);
    let remB = power(g, b);
    ats.forEach((a, i) => {
      const lethal = hasKw(b, 'deathtouch') ? 1 : Math.max(0, toughness(g, a) - a.damage);
      const amt = i === ats.length - 1 ? remB : Math.min(remB, lethal);
      if (amt > 0) ev.push({ src: b, toCard: a, amt }); remB -= amt;
    });
  }
  const hits: { src: Card; player: number; amt: number }[] = []; const dealt = new Map<Card, number>();
  (g as Game & { b4gHits?: unknown[] }).b4gHits = [];
  for (const e of ev) {
    if (e.toCard) { const n = dealDamage(g, e.src.id, e.src, { card: e.toCard }, e.amt, true); dealt.set(e.src, (dealt.get(e.src) ?? 0) + (n || 0)); if (n && e.pw) log(g, `${nm(e.src)} deals ${n} combat damage to ${nm(e.toCard)}.`); if (n) emit(g, 'combatDamageCreature', { player: ctl(e.src), amount: n }, e.src, e.toCard);
      if (n && e.pw && e.toCard) emit(g, 'combatDamagePw', { player: ctl(e.src), amount: n }, e.src, e.toCard); }
    else if (e.toPlayer !== undefined) {
      const n = dealDamage(g, e.src.id, e.src, { player: e.toPlayer }, e.amt, true); dealt.set(e.src, (dealt.get(e.src) ?? 0) + (n || 0));
      if (n) { log(g, `${nm(e.src)} deals ${e.amt} combat damage to ${g.players[e.toPlayer].name}.`); hits.push({ src: e.src, player: e.toPlayer, amt: e.amt }); }
      if (n) ((g as Game & { b4gHits?: unknown[] }).b4gHits ??= []).push({ src: e.src.uid, ctl: ctl(e.src), player: e.toPlayer, amt: n, trample: hasKw(e.src, 'trample') });
    }
  }
  for (const h of hits) {
    emit(g, 'combatDamagePlayer', { player: h.player, amount: h.amt }, h.src);
    for (const enc of h.src.encoded ?? []) {
      const still = g.players.some(q => q.exile.some(x => x.uid === enc.uid));
      if (!still) continue;
      g.pending.push({ controller: enc.owner, sourceId: enc.id, sourceUid: enc.uid, trig: { on: 'x', label: `Cipher — you may cast a copy of ${CARDS[enc.id]?.name ?? 'the encoded card'} without paying its mana cost.`, effects: [{ op: 'script', kind: 'cipherCast', text: enc.id, n: enc.uid }] }, event: { player: h.player } });
    }
    if (h.src.grilkaT === g.turn && h.amt > 0) {
      const pid = ctl(h.src);
      for (let i = 0; i < h.amt; i++) { const t = createToken(g, pid, { name: 'Treasure', colors: [], types: ['Artifact'], sub: ['Treasure'], preset: 'Treasure' }, { tapped: true }); }
      log(g, `${nm(h.src)} creates ${h.amt} tapped Treasure token${h.amt === 1 ? '' : 's'}.`);
    }
  }
  for (const h of hits) if (g.monarch === h.player && ctl(h.src) !== h.player) monarchTrig(g, ctl(h.src), 'becomes the monarch (combat damage to the monarch)', [{ op: 'monarch', pl: 'you' }]);
  // 'Whenever one or more creatures you control deal combat damage to a player': once per damaged player
  for (const k of new Set(hits.map(h => `${ctl(h.src)}:${h.player}`))) emit(g, 'combatBatch', { player: +k.split(':')[0], b4gTo: +k.split(':')[1] } as GameEvent);
  for (const [src, n] of dealt) if (n > 0) emit(g, 'combatDamage', { player: ctl(src), amount: n }, src);
  checkState(g);
}

/** Proliferate (CR 701.27): choose any number of permanents and/or players that have a counter, then give each another
 * counter of each kind already there. The choice is stored in the resolution's answers so it survives WAIT. */
export function proliferateChoose(g: Game, ctx: ResCtx, me: number, key: string): void {
  const perms = g.players.flatMap(p => p.battlefield).filter(c => Object.values(c.counters ?? {}).some(v => v > 0));
  const pls = g.players.filter(p => !p.lost && ((p.poison ?? 0) > 0 || (p.experience ?? 0) > 0 || (p.energy ?? 0) > 0)).map(p => p.id);
  if (!perms.length && !pls.length) { log(g, `${g.players[me].name} proliferates (nothing has a counter).`); return; }
  const chosen = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: perms, players: pls, min: 0, max: perms.length + pls.length, zone: 'battlefield', text: `Proliferate: choose any number of permanents and/or players with counters.` });
  for (const u of chosen ?? []) {
    if (u < 0) {
      const pid = -u - 1; const p = g.players[pid]; if (!p) continue;
      for (const k of ['poison', 'experience', 'energy'] as const) if ((p[k] ?? 0) > 0) {
        addPlayerCounters(g, pid, k, 1, me);
      }
      continue;
    }
    const c = perms.find(x => x.uid === u); if (!c || !findCard(g, c.uid)) continue;
    for (const [k, v] of Object.entries({ ...(c.counters ?? {}) })) if (v > 0) addCounters(g, c, k, 1, me);
  }
  log(g, `${g.players[me].name} proliferates.`);
}

export {
  dealCombat, maybeFinishBlocks,
};

