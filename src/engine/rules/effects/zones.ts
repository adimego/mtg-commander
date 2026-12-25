import { recordMove } from '../zone-events';
import { p4bSearchPool } from '../p4b';
import { addCounters, addDelayed, alive, amt, applyToGyRepl, ask, castNowStep, cmc, copyModId, createToken, ctl, def, discardCard, draw, emit, enter, exec, exileCard, fX, findCard, frontFace, gainLife, hasPStatic, isCommander, isType, layer, locate, log, matches, millCount, moveCard, nm, onBf, oppIds, power, putInGy, refPlayers, runSub, sacrifice, searchBasicAuto, shuffle, spellAway, toughness, valgavothExile } from '../resolve';
import type { Card, Effect, ExecEnv, Game, ResCtx, Player } from '../resolve';
// Effect executor cases: zones (moved out of execBody in rules/resolve.ts, unchanged).

export function exec_zones(g: Game, ctx: ResCtx, e: Effect, key: string, env: ExecEnv): boolean {
  const { me, P, n, who, once, src, srcName, legacyT, tc } = env;
  void me; void P; void n; void who; void once; void src; void srcName; void legacyT; void tc;
  switch (e.op) {

    case 'exileGainPower': if (tc) { const pw = power(g, tc); const o = ctl(tc); exileCard(g, tc); gainLife(g, o, pw); } return true;

    case 'exilePath': if (tc) { const o = ctl(tc); exileCard(g, tc); searchBasicAuto(g, o); } return true;

    case 'searchBasic': for (let i = 0; i < n(); i++) searchBasicAuto(g, me, e.toHand); return true;

    case 'exile': {
      if (!e.who && e.zone === 'hand') {
        const cands = P.hand.filter(c => matches(g, c, e.f, me)); if (!cands.length) return true;
        const k = Math.min(n() || 1, cands.length);
        const pick = cands.length === k ? cands : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: k, max: k, zone: 'hand', text: `${srcName}: exile ${k} ${e.text ?? 'card'}${k > 1 ? 's' : ''} from your hand.` }).map(u => cands.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
        for (const c of pick) { P.hand = P.hand.filter(x => x !== c); P.exile.push(c); ctx.ans['exiledN'] = ((ctx.ans['exiledN'] as number) ?? 0) + 1; if (def({ id: ctx.item.sourceId }).imprint) c.exBy = ctx.item.sourceUid; log(g, `${nm(c)} is exiled${c.exBy !== undefined ? ' (imprint)' : ''}.`); }
        return true;
      }
      for (const c of e.who ? who() : tc ? [tc] : []) { const wasExiled = locate(g, c.uid)?.zone === 'exile'; if (findCard(g, c.uid)) exileCard(g, c); else if (locate(g, c.uid)) { moveCard(g, c, 'exile', { quiet: true }); log(g, `${nm(c)} is exiled.`); } if (!wasExiled && locate(g, c.uid)?.zone === 'exile') ctx.ans['exiledN'] = ((ctx.ans['exiledN'] as number) ?? 0) + 1; /* Phase 4a fix: "if you do" sees an exile from the graveyard (Iname, Life Aspect) */ if (def({ id: ctx.item.sourceId }).imprint) c.exBy = ctx.item.sourceUid; }
      return true;
    }

    case 'bounce': {
      const t0 = ctx.item.targets?.[0];
      if (t0?.stack !== undefined) {
        const s = g.stack.find(x => x.id === t0.stack);
        if (s) { g.stack = g.stack.filter(x => x !== s); if (s.card) { const own = g.players[s.card.owner]; /* not a counter — the spell returns to hand */ frontFace(s.card); own.hand.push(s.card); log(g, `${nm(s.card)} returns to ${own.name}'s hand.`); } else log(g, `${s.label} is returned to its owner's hand.`); }
      }
      for (const c of e.who ? who() : tc ? [tc] : []) { if (!locate(g, c.uid)) continue; moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s hand.`); }
      return true;
    }

    case 'tuck': for (const c of onBf(g, who())) { const depth = typeof e.n === 'number' ? e.n : 0; moveCard(g, c, e.dest === 'top' ? 'top' : 'bottom'); if (depth) { const L = g.players[c.owner].library; const i = L.indexOf(c); if (i >= 0) { L.splice(i, 1); L.splice(Math.max(0, L.length - depth), 0, c); } log(g, `${nm(c)} is put into its owner's library ${depth === 1 ? 'second' : 'third'} from the top.`); continue; } log(g, `${nm(c)} is put on the ${e.dest === 'top' ? 'top' : 'bottom'} of its owner's library.`); } return true;

    case 'counter': {
      const ti = typeof e.who === 'string' && /^t\d+$/.test(e.who) ? +e.who.slice(1) : 0; const t = ctx.item.targets?.[ti] ?? legacyT; const s = g.stack.find(x => x.id === t?.stack); if (!s) return true;
      if (s.uncounterable || hasPStatic(g, g.players.map(q => q.id), 'noCounter') || (s.kind === 'spell' && s.card && (g.players[s.controller].uncSpellsT === g.turn || (isType(s.card, 'Creature') && g.players[s.controller].uncCreatures === g.turn) || hasPStatic(g, [s.controller], 'spellsUncounterable', (st, src) => !st.spellF || matches(g, s.card!, st.spellF, s.controller, src.uid))))) { log(g, `${s.label} can't be countered.`); return true; }
      if (s.card) ctx.ans['t0mv'] = cmc(def(s.card));
      if (s.card) ctx.ans['p2cTgt' + ti] = s.card; // Phase 2c: last known card of a countered spell target (stack targets carry no card uid)
      (ctx as unknown as { counteredCtl?: number }).counteredCtl = s.controller; ctx.ans['@ctr'] = s.kind === 'spell' ? 0 : s.sourceUid; g.stack = g.stack.filter(x => x !== s); log(g, `${s.label} is countered.`);
      if (s.kind === 'spell') { emit(g, 'counters', { player: me }, s.card); if (s.card) { if (e.dest === 'exile') { s.awayTo = 'exile'; } spellAway(g, s); } } return true;
    }

    case 'silenceSrc': { const uid = ctx.ans['@ctr'] as number | undefined; const perm = uid ? findCard(g, uid) : undefined; const srcP = findCard(g, ctx.item.sourceUid); if (!perm || !srcP) return true; const td = def(perm); if (!(td.types.includes('Artifact') || td.types.includes('Creature') || td.types.includes('Planeswalker'))) return true; perm.loseSrc = srcP.uid; layer(g); log(g, `${nm(perm)} loses all abilities for as long as ${nm(srcP)} remains on the battlefield.`); return true; }

    case 'reorder': {
      const k = Math.min(n(), P.library.length); if (!k) return true; const top = P.library.slice(-k).reverse();
      const a = ask<{ order: number[] }>(g, ctx, key, { pid: me, kind: 'orderTop', cards: top, text: `${srcName}: put these cards back on top of your library in any order (1 = top).` });
      const ordered = (a.order ?? []).map(u => top.find(c => c.uid === u)).filter((c): c is Card => !!c); const rest = top.filter(c => !ordered.includes(c));
      const seq = [...ordered, ...rest]; P.library = P.library.filter(c => !top.includes(c)); P.library.push(...[...seq].reverse());
      log(g, `${P.name} puts ${seq.length} card${seq.length === 1 ? '' : 's'} back on top (${nm(seq[0])} on top).`); return true;
    }

    case 'mayShuffle': if (ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: shuffle your library?` })) { shuffle(g, P.library); log(g, `${P.name} shuffles.`); } return true;

    case 'lookTopMayBottom': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; const top = q.library[q.library.length - 1]; if (!top) continue;
      const yes = ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: the top card of ${q.name === 'You' ? 'your' : q.name + "'s"} library is ${nm(top)}. Put it on the bottom?` });
      if (yes) { q.library.pop(); q.library.unshift(top); } log(g, `${P.name} looks at the top card of ${q.name}'s library${yes ? ' and puts it on the bottom' : ''}.`); } return true;

    case 'exileLibrary': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; log(g, `${q.name}'s library (${q.library.length} cards) is exiled.`); q.exile.push(...q.library); q.library = []; } return true;

    case 'p4ShuffleGy': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; const k = q.graveyard.length; q.library.push(...q.graveyard); q.graveyard = []; shuffle(g, q.library); log(g, `${q.name} shuffles their graveyard (${k} card${k === 1 ? '' : 's'}) into their library.`); } return true; // Phase 4a
    case 'shuffleHandIn': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; q.library.push(...q.hand); q.hand = []; shuffle(g, q.library); log(g, `${q.name} shuffles their hand into their library.`); } return true;

    case 'keepEachType': { // each player chooses a permanent of each permanent type and sacrifices the rest
      const TY = ['Artifact', 'Creature', 'Enchantment', 'Land', 'Planeswalker', 'Battle'];
      for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; const keep = new Set<number>();
        TY.forEach((ty, i) => { const cands = q.battlefield.filter(c => isType(c, ty)); if (!cands.length) return; if (cands.some(c => keep.has(c.uid))) return;
          const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, `${key}:${pid}:${i}`, { pid, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose ${ty === 'Artifact' || ty === 'Enchantment' ? 'an' : 'a'} ${ty.toLowerCase()} to keep.` }); keep.add(a[0]); });
        for (const c of [...q.battlefield]) if (!keep.has(c.uid)) { ctx.chosen.push(c); sacrifice(g, c); }
        log(g, `${q.name} keeps ${[...keep].map(u => nm(findCard(g, u)!)).join(', ') || 'nothing'} and sacrifices the rest.`); }
      return true; }

    case 'piles': { // you separate target player's permanents into two piles; they sacrifice the pile of their choice
      for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; const all = [...q.battlefield]; if (!all.length) continue;
        const a = ask<number[]>(g, ctx, `${key}:${pid}:split`, { pid: me, kind: 'pick', cards: all, min: 0, max: all.length, zone: 'battlefield', text: `${srcName}: choose the permanents for pile A (the rest form pile B). ${q.name} sacrifices one pile.` });
        const A = all.filter(c => a.includes(c.uid)); const B = all.filter(c => !a.includes(c.uid));
        const sacA = ask<boolean>(g, ctx, `${key}:${pid}:pick`, { pid, kind: 'may', text: `${srcName}: sacrifice pile A (${A.map(nm).join(', ') || 'empty'})? Otherwise you sacrifice pile B (${B.map(nm).join(', ') || 'empty'}).` });
        const gone = sacA ? A : B; for (const c of gone) if (findCard(g, c.uid)) sacrifice(g, c);
        log(g, `${q.name} sacrifices pile ${sacA ? 'A' : 'B'} (${gone.length} permanent${gone.length === 1 ? '' : 's'}).`); }
      return true; }

    case 'revealTop': { // reveal top N; matching cards go to dest, the rest to `rest`
      const k = Math.min(n(), P.library.length); const top = P.library.splice(P.library.length - k, k).reverse();
      const hit = top.filter(c => matches(g, c, e.f, me)); const rest = top.filter(c => !hit.includes(c));
      log(g, `${P.name} reveals ${top.map(nm).join(', ') || 'nothing'}.`);
      for (const c of hit) { ctx.chosen.push(c); if (e.dest === 'battlefield') enter(g, c, me, { tapped: e.tapped }); else P.hand.push(c); }
      if (e.rest === 'graveyard') { for (const c of rest) putInGy(g, c, 'library'); } else if (e.rest === 'hand') P.hand.push(...rest); else { shuffle(g, rest); P.library.unshift(...rest); }
      return true;
    }

    case 'revealUntil': { // reveal until a matching card; dest or (if pl is opponents) stash for assimilate
      if (e.pl && e.pl !== 'you') {
        const pls = refPlayers(g, ctx, e.pl);
        const found: Card[] = [];
        once('ru', () => {
          for (const pid of pls) {
            const q = g.players[pid]; const pile: Card[] = [];
            while (q.library.length) { const c = q.library.pop()!; pile.push(c); log(g, `${q.name} reveals ${nm(c)}.`); if (matches(g, c, e.f ?? { types: ['Creature'] }, me)) { found.push(c); break; } }
            for (const c of pile) { q.exile.push(c); c.exBy = ctx.item.sourceUid; }
          }
          ctx.chosen.push(...found);
        });
        return true;
      }
      const seen: Card[] = []; let hit: Card | undefined;
      while (P.library.length) { const c = P.library.pop()!; if (matches(g, c, e.f, me)) { hit = c; break; } seen.push(c); }
      log(g, `${P.name} reveals ${[...seen, ...(hit ? [hit] : [])].map(nm).join(', ') || 'nothing'}${hit ? ` and takes ${nm(hit)}` : ''}.`);
      if (hit) { ctx.chosen.push(hit); if (e.dest === 'battlefield') enter(g, hit, me, {}); else if (e.dest !== 'exile') P.hand.push(hit); else { P.exile.push(hit); hit.exBy = ctx.item.sourceUid; } }
      shuffle(g, seen); P.library.unshift(...seen); return true;
    }

    case 'cmdrToHand': { const cs = P.command.filter(c => isCommander(g, c)); if (!cs.length) return true; const u = cs.length === 1 ? [cs[0].uid] : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cs, min: 1, max: 1, zone: 'command', text: `${srcName}: put your commander into your hand.` }); const c = cs.find(x => x.uid === u[0]); if (c) { P.command = P.command.filter(x => x !== c); P.hand.push(c); log(g, `${P.name} puts ${nm(c)} into their hand from the command zone.`); } return true; }

    case 'earthReturn': { const u = e.n as number; const o = g.players.find(q => q.graveyard.some(x => x.uid === u) || q.exile.some(x => x.uid === u)); const c = o && [...o.graveyard, ...o.exile].find(x => x.uid === u); if (c) { moveCard(g, c, 'battlefield', { tapped: true }); log(g, `${nm(c)} returns to the battlefield tapped.`); } return true; }

    case 'delaySac': { const at = e.kind === 'combat' ? 'endCombat' : 'endStep'; for (const c of who()) addDelayed(g, ctx, { at, label: `sacrifice ${nm(c)}`, effects: [{ op: 'sacUid', who: `uid:${c.uid}` }] }); return true; }

    case 'sacUid': for (const c of onBf(g, who())) if (ctl(c) === me) { log(g, `${P.name} sacrifices ${nm(c)}.`); sacrifice(g, c); } return true;

    // Phase 1b: "exile a card from your graveyard" (an alternative cost): choose a matching card in your graveyard and exile it.
    case 'exileGyPick': {
      const gy = P.graveyard.filter(c => matches(g, c, e.f, me)); const m = Math.min(n() || 1, gy.length); if (!m) return true;
      const a = m === gy.length ? gy.map(c => c.uid) : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: [...gy], min: m, max: m, zone: 'graveyard', text: `${srcName}: exile ${m} ${e.text ?? 'card'}${m > 1 ? 's' : ''} from your graveyard.` });
      for (const c of a.map(u => gy.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m)) { moveCard(g, c, 'exile', { quiet: true }); ctx.chosen.push(c); log(g, `${P.name} exiles ${nm(c)} from their graveyard.`); }
      return true;
    }

    case 'search': {
      const sp = e.pl ? refPlayers(g, ctx, e.pl)[0] : me; if (sp === undefined || g.players[sp].lost) return true;
      if (sp !== me) { exec(g, { ...ctx, item: { ...ctx.item, controller: sp } }, { ...e, pl: undefined }, key); return true; }
      if (hasPStatic(g, oppIds(g, me), 'noSearch')) { log(g, `${P.name} can't search their library.`); return true; }
      const lib = p4bSearchPool(g, me, me, P.library.filter(c => matches(g, c, fX(g, ctx, e.f), me)), ctx.ans, key); const k = Math.min(n(), lib.length); // Phase 4b: Aven Mindcensor
      const pick = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: lib, min: 0, max: k, zone: 'library', text: `Search your library: choose up to ${k} ${e.text ?? 'card'}${k > 1 ? 's' : ''} (${e.dest === 'battlefield' ? `onto the battlefield${e.tapped ? ' tapped' : ''}` : e.dest === 'exile' ? 'to exile' : e.dest === 'top' ? 'on top of your library' : 'into your hand'}).` });
      const cs = pick.map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
      for (const c of cs) { P.library = P.library.filter(x => x !== c); ctx.chosen.push(c); }
      shuffle(g, P.library);
      const takeN = e.take !== undefined ? amt(g, ctx, e.take) : cs.length;
      cs.forEach((c, i) => { const dest = i < takeN ? e.dest : e.rest; if (dest === 'battlefield') { enter(g, c, me, { tapped: e.tapped }); } else if (dest === 'exile') P.exile.push(c); else if (dest === 'graveyard') putInGy(g, c, 'library'); else if (dest === 'top') P.library.push(c); else P.hand.push(c); });
      log(g, `${P.name} searches their library${cs.length ? ` and finds ${cs.map(nm).join(', ')}` : ' (finds nothing)'}.`);
      emit(g, 'searchLib', { player: sp });
      return true;
    }

    case 'ret': {
      if (e.dest === 'top') { // Phase 4a: several cards put on top of a library are placed in an order their owner chooses
        const cs = who().filter(c => { const l = locate(g, c.uid); return !!l && l.zone !== 'battlefield' && (!e.zone || l.zone === e.zone); });
        const owners = [...new Set(cs.map(c => c.owner))];
        for (const oid of owners) {
          const mine = cs.filter(c => c.owner === oid);
          let ordered = mine;
          if (mine.length > 1) {
            const a = ask<{ order: number[] }>(g, ctx, `${key}:o${oid}`, { pid: oid, kind: 'orderTop', cards: mine, text: `${srcName}: put these cards on top of your library in any order (1 = top).` });
            const o = (a?.order ?? []).map(u => mine.find(c => c.uid === u)).filter((c): c is Card => !!c);
            ordered = [...o, ...mine.filter(c => !o.includes(c))];
          }
          for (const c of [...ordered].reverse()) { moveCard(g, c, 'top'); log(g, `${nm(c)} is put on top of ${g.players[oid].name}'s library.`); }
        }
        return true;
      }
      for (const c of who()) { const l = locate(g, c.uid); if (!l || l.zone === 'battlefield' || (e.zone && l.zone !== e.zone)) continue; if (e.dest === 'battlefield') { moveCard(g, c, 'battlefield', { tapped: e.tapped, ctl: e.ctl === 'you' ? me : c.owner }); } else { const dest = (e.dest as string) === 'top' ? 'top' : e.dest === 'bottom' ? 'bottom' : 'hand'; moveCard(g, c, dest); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s ${dest === 'hand' ? 'hand' : 'library'}.`); } }
      return true;
    }

    case 'retPick': {
      const pool = refPlayers(g, ctx, e.pl ?? 'you').flatMap(pid => g.players[pid].graveyard).filter(c => matches(g, c, e.f, me)); const k = Math.min(n(), pool.length);
      const pick = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: pool, min: e.upTo ? 0 : k, max: k, zone: 'graveyard', text: `Choose ${e.upTo ? 'up to ' : ''}${k} ${e.text ?? 'card'}${k > 1 ? 's' : ''} from a graveyard to return ${e.dest === 'battlefield' ? 'to the battlefield' : 'to hand'}.` });
      for (const u of pick.slice(0, k)) { const c = pool.find(x => x.uid === u); if (!c) continue; ctx.chosen.push(c); if (e.dest === 'battlefield') moveCard(g, c, 'battlefield', { tapped: e.tapped, ctl: me }); else { moveCard(g, c, 'hand'); log(g, `${nm(c)} returns to ${g.players[c.owner].name}'s hand.`); } }
      return true;
    }

    case 'sac': {
      const k = n(); const pls = refPlayers(g, ctx, e.pl);
      const picks = pls.map(pid => { const cands = g.players[pid].battlefield.filter(c => matches(g, c, e.f, pid, e.f?.other ? ctx.item.sourceUid : -1)); const m = Math.min(k, cands.length); if (!m) return [] as Card[]; if (m === cands.length) return cands; const a = ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: cands, min: m, max: m, zone: 'battlefield', text: `${srcName}: sacrifice ${m} ${e.text ?? 'permanent'}${m > 1 ? 's' : ''}.` }); return a.map(u => cands.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m); });
      if (e.dest === 'hand') { for (const cs of picks) for (const c of cs) { ctx.chosen.push(c); moveCard(g, c, 'hand'); log(g, `${g.players[c.owner].name} returns ${nm(c)} to their hand.`); } return true; }
      for (const cs of picks) for (const c of cs) { log(g, `${g.players[ctl(c)].name} sacrifices ${nm(c)}.`); ctx.chosen.push(c); c.lki = isType(c, 'Creature') ? { p: power(g, c), t: toughness(g, c) } : undefined; sacrifice(g, c); }
      return true;
    }

    case 'discard': {
      const k = n(); const pls = refPlayers(g, ctx, e.pl);
      // Phase 1b: "discard a land card" and similar filtered discards choose only among matching cards in hand.
      if (e.f && Object.keys(e.f).length) {
        for (const pid of pls) { const h = g.players[pid].hand.filter(c => matches(g, c, e.f, pid)); const m = Math.min(k, h.length); if (!m) continue;
          const a = m === h.length && !e.upTo ? h.map(c => c.uid) : ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: [...h], min: e.upTo ? 0 : m, max: m, zone: 'hand', text: `${srcName}: discard ${e.upTo ? 'up to ' : ''}${m} ${e.text ?? 'card'}${m > 1 ? 's' : ''}.` });
          for (const c of a.map(u => h.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m)) { ctx.chosen.push(c); discardCard(g, c); } }
        return true;
      }
      const picks = pls.map(pid => { const h = g.players[pid].hand; const m = Math.min(k, h.length); if (!m) return [] as Card[]; if (e.upTo) { const a = ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: [...h], min: 0, max: m, zone: 'hand', text: `${srcName}: discard up to ${m} card${m > 1 ? 's' : ''}.` }); return a.map(u => h.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m); } if (e.random) { const cs = [...h]; shuffle(g, cs); return cs.slice(0, m); } if (m === h.length) return [...h]; const a = ask<number[]>(g, ctx, `${key}:${pid}`, { pid, kind: 'pick', cards: [...h], min: m, max: m, zone: 'hand', text: `${srcName}: discard ${m} card${m > 1 ? 's' : ''}.` }); return a.map(u => h.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, m); });
      for (const cs of picks) for (const c of cs) { ctx.chosen.push(c); discardCard(g, c); }
      return true;
    }

    case 'mill': { const k0 = n(); for (const pid of refPlayers(g, ctx, e.pl)) { const p = g.players[pid]; const k = millCount(g, pid, k0); const cs = p.library.splice(Math.max(0, p.library.length - k), k).reverse(); ctx.chosen.push(...cs); const gy: Card[] = []; for (const c of cs) { const dest = applyToGyRepl(g, c, 'library', false); if (dest === 'exile') { valgavothExile(g, c, p); log(g, `${nm(c)} is exiled instead of being put into the graveyard.`); } else if (dest === 'library') { p.library.push(c); shuffle(g, p.library); } else { p.graveyard.push(c); gy.push(c); emit(g, 'enterGy', { player: pid, from: 'library' }, c); } recordMove(g, { card: c, from: 'library', to: dest }); } if (cs.length) log(g, `${p.name} mills ${cs.length}: ${cs.map(nm).join(', ')}.`); } return true; }

    case 'scry': case 'surveil': {
      if (e.pl && e.pl !== 'you') { const pids = refPlayers(g, ctx, e.pl); if (pids.length !== 1 || pids[0] !== me) { for (const q of pids) exec(g, { ...ctx, item: { ...ctx.item, controller: q } }, { ...e, pl: undefined }, `${key}:p${q}`); return true; } }
      const k = Math.min(n(), P.library.length); if (!k) return true; const top = P.library.slice(-k).reverse();
      const a = ask<{ top: number[]; away: number[] }>(g, ctx, key, { pid: me, kind: 'scry', cards: top, mode: e.op as 'scry' | 'surveil', text: `${e.op === 'scry' ? 'Scry' : 'Surveil'} ${k}: keep cards on top (in order) or put them ${e.op === 'scry' ? 'on the bottom' : 'into your graveyard'}.` });
      const keep = a.top.map(u => top.find(c => c.uid === u)).filter((c): c is Card => !!c); const away = top.filter(c => !keep.includes(c));
      P.library = P.library.filter(c => !top.includes(c));
      if (e.op === 'scry') P.library.unshift(...away); else { for (const c of away) putInGy(g, c, 'library'); }
      P.library.push(...[...keep].reverse());
      log(g, `${P.name} ${e.op === 'scry' ? 'scries' : 'surveils'} ${k} (${keep.length} on top, ${away.length} ${e.op === 'scry' ? 'to the bottom' : 'to the graveyard'}).`);
      if (e.op === 'scry') emit(g, 'scry', { player: me, amount: k });
      return true;
    }

    case 'look': {
      const k = Math.min(n(), P.library.length); if (!k) return true; const top = P.library.slice(-k).reverse(); const take = Math.min(amt(g, ctx, e.take ?? 1), k);
      const ok = top.filter(c => matches(g, c, e.f, me));
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: top, min: 0, max: Math.min(take, ok.length), zone: 'library', text: `Look at the top ${k}: choose up to ${take} ${e.text ?? 'card'}${take > 1 ? 's' : ''} to put ${e.dest === 'battlefield' ? 'onto the battlefield' : 'into your hand'}; the rest go ${e.rest === 'graveyard' ? 'to your graveyard' : 'on the bottom'}.` });
      const cs = a.map(u => ok.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, take);
      P.library = P.library.filter(c => !top.includes(c));
      for (const c of cs) { ctx.chosen.push(c); if (e.dest === 'battlefield') enter(g, c, me, { tapped: e.tapped }); else P.hand.push(c); }
      const rest = top.filter(c => !cs.includes(c));
      if (e.random) shuffle(g, rest);
      if (e.rest === 'graveyard') { for (const c of rest) putInGy(g, c, 'library'); } else if (e.rest === 'top') P.library.push(...rest); else P.library.unshift(...rest);
      log(g, `${P.name} looks at the top ${k} card${k > 1 ? 's' : ''}${cs.length ? ` and takes ${cs.map(nm).join(', ')}` : ''}.`);
      return true;
    }

    case 'exileTop': { // impulse draw: exile top N, may play them this turn
      const k = n(); const cs = P.library.splice(Math.max(0, P.library.length - k), k);
      for (const c of cs) { c.mayPlay = e.until === 'yourNext' ? g.turn + alive(g).length : g.turn; if (e.nextEnd) { c.mayPlay = 1e9; c.playEnd = { pid: me, after: g.active === me && (g.step === 'end' || g.step === 'cleanup') ? g.turn : g.turn - 1 }; } P.exile.push(c); }
      log(g, `${P.name} exiles ${cs.map(nm).join(', ')} from the top of their library (may play ${e.until === 'yourNext' ? 'until their next turn ends' : e.nextEnd ? 'until the beginning of their next end step' : 'this turn'}).`); return true;
    }

    case 'exileCastIf': {
      const pids = refPlayers(g, ctx, e.pl);
      for (const pid of pids) {
        const q = g.players[pid]; const c0 = q.library.pop(); if (!c0) continue;
        q.exile.push(c0);
        if (matches(g, c0, e.f ?? {}, me)) { c0.mayPlay = e.until === 'yourNext' ? g.turn + alive(g).length : g.turn; c0.playBy = me; log(g, `${P.name} exiles ${nm(c0)} (may cast it until the end of their next turn).`); }
        else log(g, `${P.name} exiles ${nm(c0)}.`);
      }
      return true;
    }

    case 'encore': {
      const base = locate(g, ctx.item.sourceUid)?.c ?? src; if (!base) return true;
      const id = copyModId(base.id, { kw: ['haste'] });
      for (const opp of oppIds(g, me)) {
        const tok = createToken(g, me, id);
        if (isType(tok, 'Creature')) { tok.mustAtk = { pid: opp, t: g.turn }; tok.kw = [...new Set([...(tok.kw ?? []), 'haste'])]; }
        ctx.created.push(tok);
        addDelayed(g, ctx, { at: 'endStep', label: `sacrifice ${nm(tok)}`, effects: [{ op: 'sacUid', who: `uid:${tok.uid}` }] });
      }
      if (ctx.created.length) log(g, `${P.name} encored ${nm(base)} (${ctx.created.length} token${ctx.created.length > 1 ? 's' : ''}).`);
      return true;
    }

    case 'flicker': for (const c of onBf(g, who())) { const tok = c.token; exileCard(g, c); if (tok) continue; if (e.ret === 'eot' || e.ret === 'ownerEnd') { addDelayed(g, ctx, { at: 'endStep', pid: e.ret === 'ownerEnd' ? c.owner : undefined, label: `return ${nm(c)} to the battlefield`, effects: [{ op: 'ret', who: `uid:${c.uid}`, dest: 'battlefield', zone: 'exile' }] }); } else { g.players[c.owner].exile = g.players[c.owner].exile.filter(x => x !== c); g.players[c.owner].command = g.players[c.owner].command.filter(x => x !== c); enter(g, c, c.owner, {}); } } return true;

    case 'discardChosen': {
      const pid = refPlayers(g, ctx, e.pl ?? 't0')[0];
      if (pid === undefined) return true;
      const Q = g.players[pid];
      const hand = [...Q.hand];
      log(g, `${Q.name} reveals their hand: ${hand.map(nm).join(', ') || '(empty)'}.`);
      let cands = hand.filter(x => matches(g, x, e.f, me));
      if (e.zone === 'handOrGy') cands = [...cands, ...Q.graveyard.filter(x => matches(g, x, e.f ?? {}, me))];
      if (!cands.length) { log(g, `No legal card to choose.`); return true; }
      const u = cands.length === 1 ? cands[0].uid : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'hand', text: `${srcName}: choose a card` })[0];
      const chosen = cands.find(x => x.uid === u); if (!chosen) return true;
      if (e.dest === 'exile') { const loc = locate(g, chosen.uid); if (loc) { (loc.p[loc.zone] as Card[]).splice(loc.p[loc.zone].indexOf(chosen), 1); Q.exile.push(chosen); log(g, `${nm(chosen)} is exiled.`); } }
      else discardCard(g, chosen);
      return true;
    }

    case 'explore': for (const c of onBf(g, who())) { const top = P.library.pop(); if (!top) continue; if (isType(top, 'Land')) { P.hand.push(top); log(g, `${nm(c)} explores: reveals ${nm(top)} (to hand).`); } else { addCounters(g, c, '+1/+1', 1); P.library.push(top); log(g, `${nm(c)} explores: reveals ${nm(top)}, gets a +1/+1 counter.`); } } return true;

    case 'putLand': {
      const cands = P.hand.filter(c => matches(g, c, e.f ?? { types: ['Land'] }, me)); if (!cands.length) return true;
      const a = ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: cands, min: 0, max: Math.min(n(), cands.length), zone: 'hand', text: `You may put ${e.text ?? 'a land card'} from your hand onto the battlefield${e.tapped ? ' tapped' : ''}.` });
      for (const u of a) { const c = P.hand.find(x => x.uid === u); if (!c) continue; P.hand = P.hand.filter(x => x !== c); enter(g, c, me, { tapped: e.tapped }); }
      return true;
    }

    case 'putBack': { // put N cards from hand on top (or the bottom) of the library
      const k = Math.min(n(), P.hand.length); if (!k) return true; const bot = e.dest === 'bottom';
      const a = k === P.hand.length && !bot ? P.hand.map(c => c.uid) : ask<number[]>(g, ctx, key, { pid: me, kind: 'pick', cards: [...P.hand], min: k, max: k, zone: 'hand', text: `${srcName}: put ${k} card${k > 1 ? 's' : ''} from your hand on the ${bot ? 'bottom' : 'top'} of your library.` });
      const cs = a.map(u => P.hand.find(c => c.uid === u)).filter((c): c is Card => !!c).slice(0, k);
      P.hand = P.hand.filter(c => !cs.includes(c)); if (bot) P.library.unshift(...cs); else P.library.push(...cs.reverse()); log(g, `${P.name} puts ${cs.length} card${cs.length > 1 ? 's' : ''} on the ${bot ? 'bottom' : 'top'} of their library.`); return true;
    }

    case 'exileGrave': for (const pid of refPlayers(g, ctx, e.pl)) { const q = g.players[pid]; if (q.graveyard.length) log(g, `${q.name}'s graveyard (${q.graveyard.length} cards) is exiled.`); const left = [...q.graveyard]; q.exile.push(...q.graveyard); q.graveyard = []; for (const x of left) emit(g, 'leaveGy', { player: pid, from: 'graveyard' }, x); } return true;

    case 'exileTopCast': { // exile the top card; you may cast it now; if you don't, [else]
      const ck = `c:${key}`; if (!(ck in ctx.ans)) { const c = P.library.pop(); if (c) { P.exile.push(c); log(g, `${P.name} exiles ${nm(c)} from the top of their library.`); } ctx.ans[ck] = c ? c.uid : -1; }
      const c = P.exile.find(x => x.uid === ctx.ans[ck]);
      const cast = !!c && castNowStep(g, ctx, `${key}:cast`, me, c, !!e.free);
      if (!cast && e.else) runSub(g, ctx, e.else, `${key}e`);
      return true; }

    case 'rebound': { const c = P.exile.find(x => x.uid === ctx.item.sourceUid && x.reboundT !== undefined); if (c) { const cast = castNowStep(g, ctx, `${key}:cast`, me, c, true); if (cast || key + ':cast' in ctx.ans) delete c.reboundT; } return true; }

    case 'unearth': { const s0 = g.players[me].graveyard.find(x => x.uid === ctx.item.sourceUid); if (!s0) return true; moveCard(g, s0, 'battlefield'); s0.unearthed = true; s0.pkw = [...(s0.pkw ?? []), 'haste']; log(g, `${P.name} unearths ${nm(s0)}.`);
      (g.delayed ??= []).push({ at: 'endStep', turnAfter: g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, controller: me, sourceId: s0.id, sourceUid: s0.uid, label: `exile ${nm(s0)} (unearth)`, effects: [{ op: 'exileUid', n: s0.uid }] }); return true; }

    case 'exileUid': { const l = locate(g, amt(g, ctx, e.n)); if (l?.zone === 'battlefield') exileCard(g, l.c); return true; }

    case 'ninjutsu': {
      const c = P.hand.find(x => x.uid === ctx.item.sourceUid);
      if (!c) return true;
      moveCard(g, c, 'battlefield', { tapped: true, ctl: me });
      log(g, `${nm(c)} enters tapped and attacking (ninjutsu).`);
      return true;
    }

    case 'undying': {
      const c = g.players.flatMap(q => q.graveyard).find(x => x.uid === ctx.item.sourceUid);
      if (!c) return true;
      moveCard(g, c, 'battlefield', { ctl: c.owner });
      addCounters(g, c, '+1/+1', 1);
      log(g, `${nm(c)} returns with a +1/+1 counter (undying).`);
      return true;
    }

    case 'discover': { // discover N / cascade: exile until a nonland card with lesser MV; cast it free or (discover) put it in hand; rest on the bottom at random
      const ck = `dv:${key}`; const k = amt(g, ctx, e.n);
      if (!(ck in ctx.ans)) { const seen: Card[] = []; let hit: Card | undefined;
        while (P.library.length) { const c = P.library.pop()!; if (!isType(c, 'Land') && (e.kind === 'cascade' ? cmc(def(c)) < k : cmc(def(c)) <= k)) { hit = c; P.exile.push(c); break; } seen.push(c); }
        shuffle(g, seen); P.library.unshift(...seen);
        log(g, `${P.name} ${e.kind === 'cascade' ? 'cascades' : `discovers ${k}`}: ${seen.length} card(s) to the bottom${hit ? `, hits ${nm(hit)}` : ''}.`); ctx.ans[ck] = hit ? hit.uid : -1; }
      const hit = P.exile.find(x => x.uid === ctx.ans[ck]);
      const cast = !!hit && castNowStep(g, ctx, `${key}:cast`, me, hit, true);
      if (hit && !cast && P.exile.includes(hit)) { P.exile = P.exile.filter(x => x !== hit); if (e.kind === 'cascade') P.library.unshift(hit); else { P.hand.push(hit); log(g, `${P.name} puts ${nm(hit)} into their hand.`); } }
      return true; }

    case 'exileLinkTok': { // Ugin, the Ineffable: exile top face down, create a token; when it leaves, the card goes to hand
      const ck = `c:${key}`; if (!(ck in ctx.ans)) { const c = P.library.pop(); if (c) { c.faceDown = true; c.fdSeen = [me]; P.exile.push(c); } ctx.ans[ck] = c ? c.uid : -1; log(g, `${P.name} exiles the top card of their library face down.`); }
      const tok = createToken(g, me, e.tok!); ctx.created.push(tok); if ((ctx.ans[ck] as number) >= 0) tok.linkRet = ctx.ans[ck] as number; log(g, `${P.name} creates a ${e.tok!.name} token.`); return true; }

    case 'linkHand': { const l = locate(g, amt(g, ctx, e.n)); if (l && l.zone === 'exile') { l.p.exile = l.p.exile.filter(x => x !== l.c); delete l.c.faceDown; l.p.hand.push(l.c); log(g, `${l.p.name} puts the exiled card into their hand.`); } return true; }

    case 'keepOneEach': { // for each player, you choose a creature they control; they sacrifice the rest
      const keep = new Set<number>();
      for (const q of alive(g)) { const cands = q.battlefield.filter(c => matches(g, c, e.f, me)); if (!cands.length) continue;
        const a = cands.length === 1 ? [cands[0].uid] : ask<number[]>(g, ctx, `${key}:${q.id}`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose a ${e.text ?? 'creature'} ${q.id === me ? 'you control' : q.name + ' controls'} to keep.` }); keep.add(a[0]); }
      const dk = `done:${key}:sac`; if (!ctx.ans[dk]) { ctx.ans[dk] = true; for (const q of alive(g)) for (const c of [...q.battlefield]) if (matches(g, c, e.f, me) && !keep.has(c.uid)) { ctx.chosen.push(c); sacrifice(g, c); } log(g, `Each player sacrifices all ${e.text ?? 'creature'}s not chosen.`); }
      return true; }

    case 'delayRet': for (const c of who()) addDelayed(g, ctx, { at: 'endStep', label: `return ${nm(c)} to the battlefield`, effects: [{ op: 'ret', who: `uid:${c.uid}`, dest: 'battlefield', zone: e.zone ?? 'graveyard', ctl: e.ctl }] }); return true;

    case 'putBackExBy': once('x', () => {
      const keep = new Set((e.who ? who() : ctx.chosen).map(c => c.uid));
      for (const q of g.players) {
        const back = q.exile.filter(c => c.exBy === ctx.item.sourceUid && !keep.has(c.uid));
        q.exile = q.exile.filter(c => !back.includes(c));
        for (const c of back) delete c.exBy;
        // random order
        for (let i = back.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [back[i], back[j]] = [back[j], back[i]]; }
        q.library.unshift(...back);
        if (back.length) log(g, `${q.name} puts ${back.length} card${back.length > 1 ? 's' : ''} on the bottom of their library in a random order.`);
      }
    }); return true;

    case 'delayExile': once('x', () => {
      const at = e.kind === 'combat' ? 'endCombat' : 'endStep';
      for (const c of (e.who === 'created' ? ctx.created : who())) addDelayed(g, ctx, { at: at as 'endStep', label: `exile ${nm(c)}`, effects: [{ op: 'exileUid', n: c.uid }] });
    }); return true;

    case 'echoEons': once('x', () => {
      for (const q of alive(g)) {
        const n = [...q.hand, ...q.graveyard];
        q.hand = []; q.graveyard = []; q.library.push(...n); shuffle(g, q.library);
        draw(g, q.id, 7);
        log(g, `${q.name} shuffles their hand and graveyard into their library and draws seven cards.`);
      }
    }); return true;

    case 'delayEoc': once('x', () => addDelayed(g, ctx, { at: 'endCombat', label: e.text ?? 'at end of combat', effects: e.sub ?? [] })); return true;

    case 'delayMain': {
      const mv = amt(g, ctx, (e.sub ?? []).find(s => s.op === 'addMana')?.n) || (ctx.ans['t0mv'] as number) || 0;
      const sub = (e.sub ?? []).map(fx => fx.op === 'addMana' ? { ...fx, n: mv || (typeof fx.n === 'number' ? fx.n : 0) } : fx);
      const thisTurn = g.active === me && ['untap', 'upkeep', 'draw', 'main1'].includes(g.step);
      (g.delayed ??= []).push({ at: 'main', pid: me, turnAfter: thisTurn ? g.turn - 1 : g.turn, controller: me, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label: e.text ?? `${srcName} — add mana at your next main phase`, effects: sub });
      log(g, `At the beginning of ${P.name}'s next main phase, they add mana.`);
      return true;
    }

    case 'maySearch': {
      exec(g, ctx, { ...e, op: 'search' }, key);
      return true;
    }

    case 'sacThis': { const s = findCard(g, ctx.item.sourceUid); if (s) { log(g, `${P.name} sacrifices ${nm(s)}.`); sacrifice(g, s); ctx.chosen.push(s); } return true; }
  }
  return false;
}
