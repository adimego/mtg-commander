import { CARDS, COLORS, addCounters, addTempRepl, alive, amt, applyControlAura, ask, attackers, becomeMonarch, changeControl, chooseTypeAsk, createToken, creatures, crownInstead, ctl, def, discardCard, draw, emit, exec, exileCard, findAny, findCard, flipFace, frontDef, hasKw, incubatorId, inst, isType, isTypeOrSub, layer, locate, log, manifestCard, moveCard, nextTs, nm, onBf, opponents, phaseOut, power, proliferateChoose, putInGy, refCards, refPlayers, sacrifice, setDayNight, toughness } from '../resolve';
import type { CE, Card, CardDef, Color, Effect, ExecEnv, Game, ResCtx, TokenSpec, Watch, Player } from '../resolve';
// Effect executor cases: permanents (moved out of execBody in rules/resolve.ts, unchanged).

export function exec_permanents(g: Game, ctx: ResCtx, e: Effect, key: string, env: ExecEnv): boolean {
  const { me, P, n, who, once, src, srcName, legacyT, tc } = env;
  void me; void P; void n; void who; void once; void src; void srcName; void legacyT; void tc;
  switch (e.op) {

    case 'tempRepl': if (e.repl) addTempRepl(g, e.repl, me, src.uid); return true;

    case 'flip': { const c = (e.who ? refCards(g, ctx, e.who)[0] : undefined) ?? src; if (c && frontDef(c)?.flip && !c.face && flipFace(c)) { layer(g); log(g, `${nm(c)} flips.`); } return true; }

    case 'pumpSelf': { const s = findCard(g, ctx.item.sourceUid); if (s) { s.pp += n(); s.pt += amt(g, ctx, e.m ?? 0); } return true; }

    case 'tap': for (const c of onBf(g, who())) c.tapped = true; return true;

    case 'untap': for (const c of onBf(g, who())) { if (c.tapped) { c.tapped = false; c.untapSeen = false; emit(g, 'untaps', { player: ctl(c) }, c); } } return true;

    case 'freeze': for (const c of onBf(g, who())) { c.freeze = ctl(c); log(g, `${nm(c)} doesn't untap during its controller's next untap step.`); } return true;

    case 'floodIsland': for (const c of onBf(g, who())) { if (!isType(c, 'Land')) continue; c.floodIsle = true; addCounters(g, c, 'flood', 0); layer(g); log(g, `${nm(c)} is an Island for as long as it has a flood counter.`); } return true;

    case 'highTide': g.highTide = g.turn; layer(g); log(g, `Until end of turn, Islands add an additional {U}.`); return true;

    case 'tapToggle': { const c = onBf(g, who())[0]; if (!c) return true; const tap = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: ['Tap it', 'Untap it'], text: `${srcName}: tap or untap ${nm(c)}?` }).startsWith('Tap'); c.tapped = tap; log(g, `${P.name} ${tap ? 'taps' : 'untaps'} ${nm(c)}.`); return true; }

    case 'champion': { const s = findCard(g, ctx.item.sourceUid); const ty = s ? CARDS[s.id]?.champion : undefined; if (!s || !ty || !findCard(g, s.uid)) return true;
      const cands = P.battlefield.filter(c => c !== s && isTypeOrSub(def(c), ty));
      if (!cands.length || !ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: exile another ${ty} you control? If you don't, sacrifice ${nm(s)}.` })) { log(g, `${P.name} sacrifices ${nm(s)} (champion).`); sacrifice(g, s); return true; }
      const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key + ':c', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: exile a ${ty} you control.` });
      const ex = cands.find(c => c.uid === a[0]); if (!ex) { sacrifice(g, s); return true; }
      moveCard(g, ex, 'exile'); s.champ = ex.uid; log(g, `${P.name} exiles ${nm(ex)} (championed by ${nm(s)}).`); return true; }

    case 'championBack': { const l = locate(g, ctx.item.sourceUid); const uid = l?.c.champ; if (uid === undefined) return true; const ex = g.players.flatMap(q => q.exile).find(c => c.uid === uid); if (!ex || ex.token) return true; delete l?.c.champ; moveCard(g, ex, 'battlefield'); log(g, `${nm(ex)} returns to the battlefield.`); return true; }

    case 'soulPair': { const s = findCard(g, ctx.item.sourceUid); if (!s || s.pair !== undefined || !isType(s, 'Creature')) return true;
      let other = e.who === 'ev' ? (ctx.item.evCard && findCard(g, ctx.item.evCard.uid)) : undefined;
      if (e.who !== 'ev') { const cands = creatures(P).filter(c => c !== s && c.pair === undefined); if (!cands.length) return true; if (!ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: pair it with another unpaired creature you control?` })) return true; const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, key + ':p', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose a creature to pair with.` }); other = cands.find(c => c.uid === a[0]); }
      else if (!other || other.pair !== undefined || ctl(other) !== me || !isType(other, 'Creature') || !ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: pair it with ${nm(other)}?` })) return true;
      if (!other || other.pair !== undefined) return true; s.pair = other.uid; other.pair = s.uid; log(g, `${nm(s)} pairs with ${nm(other)}.`); return true; }

    case 'p4DoublePt': { for (const c of onBf(g, who())) { const p = power(g, c), t = toughness(g, c); c.pp += p; c.pt += t; log(g, `${nm(c)}'s power and toughness are doubled until end of turn.`); } return true; } // Phase 4a
    case 'pump': { const p = n(); const m = amt(g, ctx, e.m ?? 0); for (const c of onBf(g, e.who ? who() : tc ? [tc] : [])) { if (e.until === 'yourNext') { const x = (c.nx ??= { by: me, p: 0, t: 0, kw: [] }); x.p += p; x.t += m; } else { c.pp += p; c.pt += m; } } return true; }

    case 'emblem': { const d = e.emb as CardDef | undefined; if (!d) return true; CARDS[d.id] ??= d; for (const pid of refPlayers(g, ctx, e.pl ?? 'you')) { { const em = inst(g, d.id, pid); em.ts = nextTs(g); (g.players[pid].emblems ??= []).push(em); } { const nmP = g.players[pid].name; log(g, `${nmP} ${nmP === 'You' ? 'get' : 'gets'} an emblem: ${(d.text ?? d.name).replace(/\.$/, '')}.`); } } layer(g); return true; }

    case 'steal': for (const c of onBf(g, who())) { const back = c.owner; changeControl(g, c, me); if (e.until === 'eot') (g.steals ??= []).push({ uid: c.uid, back }); else if (e.until === 'yourNext') (g.steals ??= []).push({ uid: c.uid, back, t: g.turn + alive(g).length }); } return true;

    case 'animAll': { const p = n(), t = amt(g, ctx, e.m ?? 0); for (const c of onBf(g, who())) c.anim = { p, t, ts: nextTs(g) }; layer(g); log(g, `${srcName}: ${who().length} permanent(s) become ${p}/${t} creatures until end of turn.`); return true; }

    case 'addType': for (const c of onBf(g, who())) (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: 'perm', by: me, addSub: e.kw, addColors: e.mana as Color[] | undefined }); layer(g); return true;

    case 'amass': { // put +1/+1 counters on an Army you control; create a 0/0 black Army first if you have none
      const k = n(); let army = P.battlefield.find(c => isTypeOrSub(def(c), 'Army') && isType(c, 'Creature'));
      if (!army) army = createToken(g, me, { name: `${e.text ? e.text + ' ' : ''}Army`, p: 0, t: 0, colors: ['B'], types: ['Creature'], sub: [...(e.text ? [e.text] : []), 'Army'] });
      addCounters(g, army, '+1/+1', k); ctx.chosen.push(army); log(g, `${P.name} amasses ${k}.`); return true;
    }

    case 'animate': { const s = findCard(g, ctx.item.sourceUid); if (s) { s.anim = { p: n(), t: amt(g, ctx, e.m ?? 0), kw: e.kw, prevent: !!e.eot, ts: nextTs(g) }; log(g, `${nm(s)} becomes a ${s.anim.p}/${s.anim.t} creature.`); layer(g); } return true; }

    case 'grant': {
      if (e.who === 'you' && (e.kw ?? []).includes('hexproof')) { P.hexproofT = g.turn; log(g, `${P.name} has hexproof until end of turn.`); }
      for (const c of onBf(g, who())) { if (e.until === 'perm') c.pkw = [...(c.pkw ?? []), ...(e.kw ?? [])]; else if (e.until === 'yourNext') (c.nx ??= { by: me, p: 0, t: 0, kw: [] }).kw.push(...(e.kw ?? [])); else c.kw = [...(c.kw ?? []), ...(e.kw ?? [])]; } return true;
    }

    case 'addC': { const k = n(); for (const c of onBf(g, who())) addCounters(g, c, e.kind ?? '+1/+1', k); return true; }

    case 'incubate': {
      const k = n();
      { const m = 1; for (let i = 0; i < m; i++) { const tok = createToken(g, me, incubatorId()); if (k > 0) addCounters(g, tok, '+1/+1', k); ctx.created.push(tok); } }
      log(g, `${P.name} incubates ${k}.`); return true;
    }

    case 'bolster': {
      const k = n(); const cr = P.battlefield.filter(c => isType(c, 'Creature'));
      if (!cr.length) return true;
      const minT = Math.min(...cr.map(c => toughness(g, c)));
      const cands = cr.filter(c => toughness(g, c) === minT);
      const pick = cands.length === 1 ? cands[0] : (cands.find(c => c.uid === (ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `Bolster ${k}: choose a creature you control with the least toughness.` })[0] ?? -1)) ?? cands[0]);
      addCounters(g, pick, '+1/+1', k);
      log(g, `${P.name} bolsters ${nm(pick)} (${k}).`); return true;
    }

    case 'manifestDread': {
      const top = P.library.slice(-2);
      if (!top.length) return true;
      const shown = top.slice().reverse();
      const uid = top.length === 1 ? top[0].uid : (ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: shown, min: 1, max: 1, zone: 'library', text: 'Manifest dread: manifest one of these cards. The other is put into your graveyard.' })[0] ?? shown[0].uid);
      const chosen = top.find(c => c.uid === uid) ?? top[top.length - 1];
      const rest = top.filter(c => c.uid !== chosen.uid);
      P.library = P.library.filter(c => !top.some(x => x.uid === c.uid));
      manifestCard(g, chosen, me);
      for (const o of rest) { putInGy(g, o, 'library'); log(g, `${nm(o)} is put into ${P.name}'s graveyard.`); }
      return true;
    }

    case 'remC': { const k = n(); for (const c of onBf(g, who())) addCounters(g, c, e.kind ?? '+1/+1', -k); return true; }

    case 'proliferate': { let times = e.n !== undefined ? Math.max(1, n()) : 1; if (P.battlefield.some(s => (def(s).statics ?? []).some(st => st.k === 'prolifTwice'))) times *= 2; for (let i = 0; i < times; i++) proliferateChoose(g, ctx, me, `${key}:prolif${i}`); return true; }

    case 'token': {
      if (typeof e.pl === 'string' && /^ctl:tr:/.test(e.pl)) { // Phase 4a: "for each creature destroyed this way, its controller creates …" (Descent of the Dragons)
        for (const pid of ((ctx.ans['destroyedCtl'] as number[] | undefined) ?? [])) { const spec = crownInstead(g, ctx, `${key}:crown:${pid}`, pid, e.tok!); ctx.created.push(createToken(g, pid, spec, { tapped: e.tapped })); const nm0 = typeof spec === 'string' ? CARDS[spec].name : spec.name; log(g, `${g.players[pid].name} creates a ${nm0} token.`); }
        return true;
      }
      const k = n(); const pls = refPlayers(g, ctx, e.pl);
      for (const pid of pls) {
        const spec = k > 0 ? crownInstead(g, ctx, `${key}:crown:${pid}`, pid, e.tok!) : e.tok!;
        const cr = typeof spec === 'string' ? !!CARDS[spec]?.types.includes('Creature') : spec.types.includes('Creature');
        const o = { tapped: e.tapped, attackingLike: e.attacking ? src : undefined };
        for (let i = 0; i < k; i++) ctx.created.push(createToken(g, pid, spec, o));
        if (k) { const nm0 = typeof spec === 'string' ? CARDS[spec].name : spec.name; log(g, `${g.players[pid].name} creates ${k} ${nm0} token${k === 1 ? '' : 's'}.`); }
      }
      return true;
    }

    case 'empower': {
      const k = n(); const isJ = (c: Card) => !!c.token && isType(c, 'Planeswalker') && (def(c).sub ?? []).includes('Jace');
      let j = P.battlefield.find(isJ);
      if (!j) { for (let i = 0; i < 1; i++) ctx.created.push(createToken(g, me, e.tok!)); j = P.battlefield.find(isJ); log(g, `${P.name} creates a Jace planeswalker token.`); }
      if (j) { addCounters(g, j, 'loyalty', k); log(g, `${P.name} puts ${k} loyalty counter${k === 1 ? '' : 's'} on Jace.`); }
      return true;
    }

    case 'endure': { const k = n(); if (k <= 0) return true; for (const c of refCards(g, ctx, e.who ?? 'self')) {
        const on = !!findCard(g, c.uid); const ctr1 = on && ask<boolean>(g, ctx, `${key}:${c.uid}`, { pid: ctl(c), kind: 'may', text: `${nm(c)} endures ${k}: put ${k} +1/+1 counter${k > 1 ? 's' : ''} on it? (No: create a ${k}/${k} white Spirit token)` });
        if (ctr1) { addCounters(g, c, '+1/+1', k); log(g, `${nm(c)} endures ${k} (+1/+1 counters).`); } else { createToken(g, ctl(c), { name: 'Spirit', p: k, t: k, colors: ['W'], types: ['Creature'], sub: ['Spirit'] }); log(g, `${nm(c)} endures ${k} (${k}/${k} Spirit).`); } }
      return true; }

    case 'earthbend': { const k = n(); for (const c of onBf(g, who())) { if (!isType(c, 'Land')) continue; c.anim = { p: 0, t: 0, kw: ['haste'], ts: nextTs(g), perm: true }; c.earthbent = true; layer(g); addCounters(g, c, '+1/+1', k); log(g, `${nm(c)} becomes a 0/0 land creature with haste and gets ${k} +1/+1 counters (earthbend ${k}).`); } layer(g); return true; }

    case 'blight': { const k = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const cands = creatures(g.players[pid]); if (!cands.length || k <= 0) continue; const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: blight ${k} — put ${k} -1/-1 counter${k > 1 ? 's' : ''} on a creature you control.` }); const c = cands.find(x => x.uid === a[0]); if (c) { addCounters(g, c, '-1/-1', k); ctx.chosen.push(c); log(g, `${g.players[pid].name} blights ${k}: ${nm(c)} gets ${k} -1/-1 counter${k > 1 ? 's' : ''}.`); } } return true; }

    case 'transform': for (const c of onBf(g, who())) { if (!frontDef(c)?.back || frontDef(c)?.mdfc || hasKw(c, 'daybound') || hasKw(c, 'nightbound')) continue; const was = nm(c); flipFace(c); layer(g); log(g, `${was} transforms into ${nm(c)}.`); emit(g, 'transformed', { player: ctl(c) }, c); } return true;

    case 'becomeDay': setDayNight(g, 'day'); return true;

    case 'becomeNight': setDayNight(g, 'night'); return true;

    case 'becomeDayIfNeither': if (!g.dayNight) setDayNight(g, 'day'); return true;

    case 'toggleDayNight': setDayNight(g, g.dayNight === 'night' ? 'day' : 'night'); return true;

    case 'phaseOut': for (const c of onBf(g, who())) phaseOut(g, c); return true;

    case 'exileRetT': for (const c of onBf(g, who())) { const pid = ctl(c); exileCard(g, c); const x = g.players[c.owner].exile.find(y => y.uid === c.uid); if (x) moveCard(g, x, 'battlefield', { ctl: pid, transformed: !!CARDS[x.id]?.back }); } return true;

    case 'warpExile': for (const c of onBf(g, who())) { exileCard(g, c); const x = g.players[c.owner].exile.find(y => y.uid === c.uid); if (x) { x.mayPlay = 1e9; x.warpAfter = g.turn; } } return true;

    case 'classLevel': { if (src) { src.classLvl = e.n as number; log(g, `${nm(src)} becomes level ${e.n}.`); emit(g, 'classLevel', { player: me, amount: e.n as number }, src); } return true; }

    case 'chosenReset': ctx.chosen.length = 0; return true;

    case 'saddled': { if (src) { const first = src.saddled !== g.turn; src.saddled = g.turn; log(g, `${nm(src)} becomes saddled.`); if (first) emit(g, 'saddled', { player: me }, src); } return true; }

    case 'crewed': { if (src) emit(g, 'crewed', { player: me }, src); return true; }

    case 'prep': { for (const c of onBf(g, who())) { if (!CARDS[c.id]?.prepDef || !isType(c, 'Creature')) continue; const on = !!n(); if (!!c.prepared === on) continue; c.prepared = on || undefined; log(g, `${nm(c)} becomes ${on ? '' : 'un'}prepared.`); } layer(g); return true; }

    case 'goad': for (const c of onBf(g, who())) { c.goad = { by: me, turn: g.turn }; log(g, `${nm(c)} is goaded.`); } return true;

    case 'regen': for (const c of onBf(g, who())) c.regen = (c.regen ?? 0) + 1; return true;

    case 'unattachSelf': { const s0 = findCard(g, ctx.item.sourceUid); if (s0 && s0.attachedTo !== undefined) { delete s0.attachedTo; log(g, `${nm(s0)} becomes unattached.`); } return true; }

    case 'attach': { const eq = onBf(g, who())[0]; const host = onBf(g, refCards(g, ctx, e.other))[0]; if (eq && host) { eq.attachedTo = host.uid; log(g, `${nm(eq)} is attached to ${nm(host)}.`); applyControlAura(g, eq); } return true; }

    case 'extraLand': P.extraLands = (P.extraLands ?? 0) + n(); return true;

    case 'chooseColor': ask<string>(g, ctx, key, { pid: me, kind: 'color', options: COLORS, text: 'Choose a color.' }); return true;

    case 'monarch': for (const pid of refPlayers(g, ctx, e.pl ?? 'you')) becomeMonarch(g, pid); return true;

    case 'chooseType': { const ty = chooseTypeAsk(g, ctx, key, me, e.text === 'keep' ? 'keep' : 'mine'); src.chosenType = ty; const real = findAny(g, ctx.item.sourceUid); if (real) real.chosenType = ty; if (ctx.item.card) ctx.item.card.chosenType = ty; log(g, `${P.name} chooses ${ty}.`); return true; }

    case 'untapLands': { const k = n(); const ls = P.battlefield.filter(c => c.tapped && isType(c, 'Land')).slice(0, k); for (const c of ls) c.tapped = false; if (ls.length) log(g, `${P.name} untaps ${ls.length} land${ls.length > 1 ? 's' : ''}.`); return true; }

    case 'becomes': {
      const cs = onBf(g, e.who ? who() : tc ? [tc] : []); const pv = e.n !== undefined ? n() : undefined; const tv = e.m !== undefined ? amt(g, ctx, e.m) : pv;
      for (const c of cs) { const x: CE = { ...(e.ce ?? {}), ts: nextTs(g), uid: c.uid, until: e.until ?? 'perm', by: me }; if (pv !== undefined) { x.p = pv; x.t = tv; }
        if (x.loseAll) { c.kw = undefined; if (c.nx) c.nx.kw = []; } // older 'gains ... until end of turn' grants are overwritten (timestamp order)
        (g.ces ??= []).push(x); }
      layer(g); for (const c of cs) log(g, `${nm({ id: c.id })} ${e.ce?.loseAll ? 'loses all abilities and ' : ''}becomes ${def(c).typeLine}${isType(c, 'Creature') ? ` ${power(g, c)}/${toughness(g, c)}` : ''}${e.until === 'eot' ? ' until end of turn' : e.until === 'yourNext' ? ' until your next turn' : ''}.`);
      return true; }

    case 'monstrosity': { const s0 = findCard(g, ctx.item.sourceUid!); if (!s0 || s0.monstrous) return true; addCounters(g, s0, '+1/+1', n()); s0.monstrous = true; log(g, `${nm(s0)} becomes monstrous.`); emit(g, 'monstrous', { player: me }, s0); return true; }

    case 'melee': { const s0 = findCard(g, ctx.item.sourceUid!); if (!s0) return true; const k = new Set(attackers(g).filter(c => g.players[me].battlefield.includes(c) && c.atkPw === undefined).map(c => c.attacking)).size; if (k) exec(g, ctx, { op: 'pumpSelf', n: k, m: k }, `${key}m`); return true; }

    case 'connive': for (const c of who()) { // draw, then discard; a nonland discard puts a +1/+1 counter on it
      const pid = locate(g, c.uid)?.p.id ?? c.owner; const Pc = g.players[pid]; const dk = `cv:${key}:${c.uid}`;
      if (!(dk in ctx.ans)) { draw(g, pid, 1); ctx.ans[dk] = 1; }
      const h = Pc.hand; let dc: Card | undefined;
      if (h.length === 1) dc = h[0]; else if (h.length) { const a = ask<number[]>(g, ctx, `${dk}:d`, { pid, kind: 'pick', cards: [...h], min: 1, max: 1, zone: 'hand', text: `${nm(c)} connives: discard a card.` }); dc = h.find(x => x.uid === a[0]); }
      if (dc) { discardCard(g, dc); if (!isType(dc, 'Land') && findCard(g, c.uid)) addCounters(g, c, '+1/+1', 1); }
      log(g, `${nm(c)} connives.`); emit(g, 'connive', { player: pid }, c);
    } return true;

    case 'doubleCtr': once('x', () => { for (const c of onBf(g, who())) { const ctrs = c.counters; if (!ctrs) continue; for (const k of Object.keys(ctrs)) if (ctrs[k] > 0 && (!e.kind || k === e.kind)) addCounters(g, c, k, ctrs[k]); log(g, `${P.name} doubles the counters on ${nm(c)}.`); } }); return true;

    case 'watchCombatUntap': (g.delayed ??= []).push({ at: 'beginCombat', turnAfter: g.turn, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: 'untap creatures that attacked this turn', effects: [{ op: 'untap', who: { all: { types: ['Creature'], ctrl: 'you', attackedT: true } } }] }); return true;

    case 'protAll': { P.protAll = true; log(g, `Until ${P.name}'s next turn, they have protection from everything.`); return true; }

    case 'tokenOr': {
      const treasure = ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: create a Treasure token? (No: Food)` });
      const tok: TokenSpec = treasure ? { name: 'Treasure', colors: [], types: ['Artifact'], preset: 'Treasure' } : (e.tok ?? { name: 'Food', colors: [], types: ['Artifact'], preset: 'Food' });
      exec(g, ctx, { op: 'token', n: e.n ?? 1, pl: e.pl ?? 'you', tok }, key + 't');
      return true;
    }

    case 'gainAbil': {
      const gr = e.ce?.grant; if (!gr) return true;
      for (const c of onBf(g, who())) { (g.ces ??= []).push({ ts: nextTs(g), uid: c.uid, until: e.until ?? 'perm', by: me, grant: gr }); log(g, `${nm(c)} gains an ability${e.until === 'eot' ? ' until end of turn' : e.until === 'yourNext' ? ' until your next turn' : ''}.`); }
      layer(g); return true;
    }

    case 'loseKwUntil': {
      const cs = e.who === 'opps' ? opponents(g, me).flatMap(q => q.battlefield) : onBf(g, who());
      for (const c of cs) c.loseKwT = { kws: [...new Set([...(c.loseKwT?.t === g.turn ? c.loseKwT.kws : []), ...(e.kw ?? [])])], t: g.turn };
      if (cs.length) log(g, `${cs.length} permanent${cs.length === 1 ? '' : 's'} lose ${(e.kw ?? []).join(', ')} until end of turn.`);
      layer(g); return true;
    }

    case 'retAsEnch': {
      const c = ctx.item.evCard ?? findCard(g, ctx.item.sourceUid);
      if (!c) return true;
      const loc = locate(g, c.uid);
      if (!loc || loc.zone !== 'graveyard') return true;
      c.asEnch = true;
      moveCard(g, c, 'battlefield', { ctl: c.owner });
      log(g, `${nm(c)} returns to the battlefield as an enchantment.`);
      return true;
    }

    case 'protChoice': {
      const c = onBf(g, who())[0] ?? tc;
      if (!c) return true;
      const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: [...COLORS], text: `${srcName}: choose a color. ${nm(c)} gains protection from that color until end of turn.` }) as import('../../types').Color;
      c.chosenColor = col;
      c.kw = [...(c.kw ?? []), 'protection from chosen'];
      log(g, `${nm(c)} gains protection from ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as const)[col]} until end of turn.`);
      return true;
    }

    case 'watch': for (const c of onBf(g, who())) (g.watch ??= []).push({ uid: c.uid, ev: e.kind!, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: e.text ?? 'trigger', effects: e.sub ?? [], until: (e.until as Watch['until']) ?? 'eot', by: me }); return true;
  }
  return false;
}
