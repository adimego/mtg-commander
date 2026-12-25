// State-based actions (moved out of engine.ts, unchanged).
import { CARDS, alive, applyToGyRepl, attackers, becomeMonarch, ctl, ctr, def, destroy, emit, exileCard, findCard, flushTokens, frontFace, hasKw, hooksReady, isCommander, isType, layer, leave, locate, log, matches, moveCard, nextAlive, nm, noteDeath, protFromSrc, sacrifice, shuffle, subtypes, toughness, validSlot } from '../engine';
import type { Effect } from '../engine';
import type { Card, Game, Player, Zone } from '../engine';

// ---------------- state-based actions ----------------
/** "You win the game": every opponent loses. */
const noGameEnd = (g: Game, pid: number) => g.players[pid].b4gGraceT === g.turn || g.players[pid].battlefield.some(c => CARDS[c.id]?.statics?.some(s => s.k === 'noGameEnd'));
export function winGame(g: Game, pid: number) { if (g.players.some(q => q.id !== pid && !q.lost && (noGameEnd(g, q.id) || q.b4gGraceT === g.turn))) { log(g, `${g.players[pid].name} can't win the game.`); return; } log(g, `${g.players[pid].name} wins the game!`); for (const q of g.players) if (q.id !== pid && !q.lost) lose(g, q, `${g.players[pid].name} won`); }
function lose(g: Game, p: Player, why: string) {
  if (noGameEnd(g, p.id)) { p.drewEmpty = false; if (p.angelWhy !== why) { p.angelWhy = why; log(g, `${p.name} can't lose the game (${why}).`); } return; }
  delete p.angelWhy;
  p.lost = true; log(g, `${p.name} loses (${why}).`);
  if (g.monarch === p.id) { const nx = g.active === p.id ? nextAlive(g, p.id) : g.active; g.monarch = undefined; if (nx !== p.id && !g.players[nx].lost) becomeMonarch(g, nx); }
  p.exile.push(...p.battlefield.filter(c => !c.token)); p.battlefield = [];
  g.stack = g.stack.filter(s => s.controller !== p.id); g.pending = g.pending.filter(x => x.controller !== p.id);
  if (g.choice?.controller === p.id) g.choice = null;
  if (g.decision?.pid === p.id) { g.decision = null; g.res = null; }
  for (const c of attackers(g)) if (c.attacking === p.id) delete c.attacking;
  if (g.priority === p.id) g.priority = nextAlive(g, p.id);
  g.blockersDone = g.blockersDone.filter(x => x !== p.id);
  const a = alive(g); if (a.length === 1 && !g.players.some(q => q.id !== a[0].id && !q.lost && (noGameEnd(g, q.id) || q.b4gGraceT === g.turn))) { g.winner = a[0].id; g.priority = null; log(g, `${a[0].name} wins the game!`); }
}

/** CR 903.9a state-based action: a commander in a graveyard or exile since state-based actions were last checked may be
 *  put into the command zone by its owner. A commander exiled and returned during the resolution of one spell or ability
 *  (e.g. blinked) is back before this check, exactly as the rules allow. */
function cmdZoneOf(g: Game, uid: number): 'graveyard' | 'exile' | null {
  for (const p of g.players) { if (p.graveyard.some(c => c.uid === uid)) return 'graveyard'; if (p.exile.some(c => c.uid === uid)) return 'exile'; }
  return null;
}
function cmdToCommand(g: Game, c: Card, zone: 'graveyard' | 'exile') {
  const loc = locate(g, c.uid); if (!loc) return;
  const arr = loc.p[zone] as Card[]; arr.splice(arr.indexOf(c), 1);
  g.players[c.owner].command.push(c); delete c.p4bAirbend;
  if (zone === 'graveyard') emit(g, 'leaveGy', { player: loc.p.id, from: 'graveyard' }, c);
  log(g, `${g.players[c.owner].name} puts ${nm(c)} into the command zone.`);
}
function cmdAnswer(g: Game, c: Card, zone: 'graveyard' | 'exile', yes: boolean) {
  (g.cmdSeen ??= {})[c.uid] = zone;
  if (yes) cmdToCommand(g, c, zone); else log(g, `${g.players[c.owner].name} leaves ${nm(c)} in the ${zone}.`);
}
/** AI owner: leave the commander where a waiting effect will bring it back; otherwise take it to the command zone. */
function aiCmdToCommand(g: Game, c: Card, zone: 'graveyard' | 'exile'): boolean {
  const items: { effects?: Effect[]; evCard?: Card; sourceUid?: number }[] = [
    ...g.pending.map(x => ({ effects: x.trig.effects, evCard: x.evCard, sourceUid: x.sourceUid })),
    ...g.stack.map(x => ({ effects: x.effects, evCard: x.evCard, sourceUid: x.sourceUid })),
    ...(g.delayed ?? []).map(x => ({ effects: x.effects, evCard: x.evCard, sourceUid: x.sourceUid })),
  ];
  for (const it of items) {
    if (it.evCard?.uid !== c.uid && it.sourceUid !== c.uid) continue;
    if (/return|Ret|persist|undying|flicker|reanim/i.test(JSON.stringify(it.effects ?? []))) return false;
  }
  if (zone === 'exile') {
    if (c.flicker !== undefined) return false;
    if ((g.oRing ?? []).some(r => r.uid === c.uid)) return false;
    if ((g.jail ?? []).some(r => r.uid === c.uid)) return false;
  }
  return true;
}
function commanderSBA(g: Game): void {
  if (!g.started || g.decision) return;
  const seen = (g.cmdSeen ??= {});
  for (let guard = 0; guard < 30; guard++) {
    let next: { c: Card; zone: 'graveyard' | 'exile' } | undefined;
    outer: for (const p of g.players) for (const zone of ['graveyard', 'exile'] as const) for (const c of p[zone]) {
      if (!isCommander(g, c)) continue;
      if (seen[c.uid] !== zone) { next = { c, zone }; break outer; }
    }
    if (!next) break;
    const { c, zone } = next; const owner = g.players[c.owner];
    if (owner.lost) { seen[c.uid] = zone; continue; }
    if (owner.human) {
      g.decision = { key: `cmdzone:${c.uid}`, kind: 'may', pid: owner.id, src: c.id, text: `${nm(c)} is in your ${zone}. Put it into the command zone?` };
      return;
    }
    cmdAnswer(g, c, zone, aiCmdToCommand(g, c, zone));
  }
  // commanders that left the graveyard/exile reset, so a later arrival is offered again
  for (const k of Object.keys(seen)) if (!cmdZoneOf(g, +k)) seen[+k] = null;
}


function zoneOfUid(g: Game, uid: number): string | null {
  const l = locate(g, uid); if (l) return l.zone as Zone;
  if (g.stack.some(s => s.card?.uid === uid)) return 'stack';
  return null;
}
/** CR 903.9b: if a commander would be put into its owner's hand or library from anywhere, its owner may put it into the
 *  command zone instead. Detected from zone changes since the last scan (run between effects, after draws and in checkState). */
function cmdHandLibScan(g: Game): void {
  const seen = (g.cmdHLSeen ??= {});
  const pend = (g.cmdHLPend ??= []);
  for (const p of g.players) for (const c of [...p.command, ...p.battlefield, ...p.hand, ...p.graveyard, ...p.exile, ...p.library]) {
    if (!isCommander(g, c)) continue;
    const z = zoneOfUid(g, c.uid); if (!z || z === 'stack') continue;
    const prev = seen[c.uid];
    seen[c.uid] = z;
    if (prev === undefined || prev === z) continue;
    if ((z === 'hand' || z === 'library') && !pend.some(x => x.uid === c.uid)) pend.push({ uid: c.uid, zone: z });
  }
  for (const s of g.stack) if (s.card && isCommander(g, s.card)) seen[s.card.uid] = 'stack';
  cmdHandLibResolve(g);
}
function cmdHLToCommand(g: Game, c: Card, zone: 'hand' | 'library') {
  const loc = locate(g, c.uid); if (!loc || loc.zone !== zone) return;
  (loc.p[zone] as Card[]).splice((loc.p[zone] as Card[]).indexOf(c), 1);
  g.players[c.owner].command.push(c);
  (g.cmdHLSeen ??= {})[c.uid] = 'command';
  log(g, `${g.players[c.owner].name} puts ${nm(c)} into the command zone instead of their ${zone}.`);
}
/** AI owner: a commander in hand is castable, so keep it there; one put into the library goes to the command zone. */
const aiCmdHL = (zone: 'hand' | 'library') => zone === 'library';
function cmdHandLibResolve(g: Game): void {
  const pend = (g.cmdHLPend ??= []);
  while (pend.length) {
    if (g.decision) return;
    const x = pend[0]; const loc = locate(g, x.uid);
    if (!loc || loc.zone !== x.zone) { pend.shift(); continue; }
    const c = loc.c; const owner = g.players[c.owner];
    if (owner.lost) { pend.shift(); continue; }
    if (owner.human) {
      g.decision = { key: `cmdhl:${c.uid}`, kind: 'may', pid: owner.id, src: c.id, text: `${nm(c)} would be put into your ${x.zone}. Put it into the command zone instead?` };
      return;
    }
    pend.shift();
    if (aiCmdHL(x.zone)) cmdHLToCommand(g, c, x.zone); else log(g, `${owner.name} leaves ${nm(c)} in their ${x.zone}.`);
  }
}

export function checkState(g: Game) {
  flushTokens(g);
  for (let loop = 0; loop < 12; loop++) {
    layer(g);
    let changed = false;
    for (const p of g.players) for (const c of [...p.battlefield]) {
      if (!p.battlefield.includes(c)) continue;
      const cs = c.counters;
      { const sg = def(c).saga; if (sg && (cs?.lore ?? 0) >= sg && !g.stack.some(it => it.sourceUid === c.uid && it.chapter) && !g.pending.some(x => x.sourceUid === c.uid && x.trig.ev === 'chapter')) { log(g, `${nm(c)} is sacrificed (final chapter).`); destroy(g, c, 'sacrifice'); changed = true; continue; } }
      if (cs && cs['+1/+1'] && cs['-1/-1']) { const m = Math.min(cs['+1/+1'], cs['-1/-1']); cs['+1/+1'] -= m; cs['-1/-1'] -= m; }
      if (isType(c, 'Creature')) {
        if (toughness(g, c) <= 0) { if (c.exileIfDiesT === g.turn) { log(g, `${nm(c)} is exiled instead of dying this turn.`); exileCard(g, c); changed = true; continue; }
          const rd = applyToGyRepl(g, c, 'battlefield', true);
          if (rd === 'exile') { exileCard(g, c); changed = true; continue; }
          if (rd === 'library') { const own = g.players[c.owner]; leave(g, c); frontFace(c); own.library.push(c); shuffle(g, own.library); log(g, `${nm(c)} is shuffled into ${own.name}'s library instead of dying.`); changed = true; continue; }
          noteDeath(g, c); if (c.unearthed) { moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true }); changed = true; continue; } moveCard(g, c, 'graveyard', { quiet: true, skipRepl: true }); log(g, `${nm(c)} dies (0 toughness).`); emit(g, 'dies', { player: c.owner }, c); changed = true; continue; }
        if ((c.damage >= toughness(g, c) || c.deathtouched) && !hasKw(c, 'indestructible')) { const before = p.battlefield.includes(c); destroy(g, c); if (before && !p.battlefield.includes(c)) changed = true; else { c.deathtouched = false; } continue; }
      }
      if (isType(c, 'Planeswalker') && !isType(c, 'Creature') && ctr(c, 'loyalty') <= 0) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)} has no loyalty left.`); emit(g, 'dies', { player: c.owner }, c); changed = true; continue; }
      if (def(c).p3dPlayer && subtypes(def(c)).includes('Aura') && !c.p3dBestowed) { // Phase 3d: Aura enchanting a player
        if (c.encP === undefined || g.players[c.encP]?.lost) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)} falls off (no player to enchant).`); changed = true; continue; }
      } else if (c.attachedTo !== undefined) {
        const h = findCard(g, c.attachedTo);
        if (c.p3dNecro && (!h || h.uid !== c.p3dNecroUid)) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)} falls off (not enchanting the creature put onto the battlefield with it).`); changed = true; continue; } // Phase 3d
        if (subtypes(def(c)).includes('Aura') && (!h || (def(c).aura && !validSlot(g, ctl(c), { ...def(c).aura!, f: { ...def(c).aura!.f, ctrl: undefined } }, { card: h.uid })))) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)} falls off (nothing to enchant).`); changed = true; continue; }
        if (c.p3dBestowed && (!h || !isType(h, 'Creature'))) { delete c.attachedTo; delete c.p3dBestowed; delete c.asEnch; log(g, `${nm(c)} is no longer bestowed and is a creature again.`); changed = true; continue; } // CR 702.103f
        if (h && !subtypes(def(c)).includes('Aura') && subtypes(def(c)).includes('Equipment') && protFromSrc(g, h, c.id)) { delete c.attachedTo; log(g, `${nm(c)} becomes unattached (protection).`); }
        if (!h || (!subtypes(def(c)).includes('Aura') && !isType(h, 'Creature'))) delete c.attachedTo;
      } else if (c.p3dBestowed) { delete c.p3dBestowed; delete c.asEnch; log(g, `${nm(c)} is no longer bestowed and is a creature again.`); changed = true; continue; } // CR 702.103f
      else if (c.p3dNecro) { moveCard(g, c, 'graveyard', { quiet: true }); changed = true; continue; } // Phase 3d
      else if (subtypes(def(c)).includes('Aura') && def(c).aura && !(def(c).p3dPlayer && c.encP !== undefined)) { moveCard(g, c, 'graveyard', { quiet: true }); changed = true; continue; }
      if (def(c).sacIfNo && !p.battlefield.some(x => x !== c && matches(g, x, def(c).sacIfNo!, p.id))) { log(g, `${nm(c)} is sacrificed (you control no matching permanents).`); sacrifice(g, c); changed = true; continue; }
    }
    // legend rule (keep the newest)
    for (const p of g.players) {
      const seen = new Map<string, Card>();
      const noLR = p.battlefield.some(s => def(s).statics?.some(st => st.k === 'noLegendRule'));
      const noLRAll = p.battlefield.some(s => def(s).statics?.some(st => st.k === 'noLegendRuleAll'));
      for (const c of [...p.battlefield].reverse()) { if (!def(c).legendary || noLRAll || (noLR && isType(c, 'Creature'))) continue; if (seen.has(def(c).name)) { moveCard(g, c, 'graveyard', { quiet: true }); log(g, `${nm(c)}: legend rule.`); changed = true; } else seen.set(def(c).name, c); }
    }
    if (!changed) break;
  }
  layer(g);
  cmdHandLibScan(g);
  hooksReady().onSba(g);
  commanderSBA(g);
  for (const p of g.players) {
    if (p.lost || g.winner !== null) continue;
    const cd = Object.entries(p.cmdDamage).find(([, v]) => v >= 21);
    if (p.life <= 0) lose(g, p, 'life 0'); else if ((p.poison ?? 0) >= 10) lose(g, p, '10 poison counters'); else if (cd) lose(g, p, `21 commander damage from ${g.players[parseInt(cd[0])].name}`); else if (p.drewEmpty) lose(g, p, 'drew from empty library');
  }
}
export {
  cmdAnswer, cmdHLToCommand, cmdHandLibResolve, cmdHandLibScan, cmdZoneOf, lose,
};

