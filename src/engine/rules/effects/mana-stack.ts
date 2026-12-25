import { COLORS, addDelayed, ask, dealDamage, def, describeTarget, devotionTo, expandManaSym, findCard, isPermanentCard, isType, legalTargets, locate, log, lose, manaMult, manaTag, nm, pay, planPayment, slotOf, slotTargets } from '../resolve';
import type { Card, Color, Cost, Effect, ExecEnv, Game, ManaSym, ResCtx, Target, Player } from '../resolve';
import { copyStackEvent, applyCopyPlus } from '../copies';
import { poolAdd } from '../mana-prov';
// Effect executor cases: mana-stack (moved out of execBody in rules/resolve.ts, unchanged).

export function exec_mana_stack(g: Game, ctx: ResCtx, e: Effect, key: string, env: ExecEnv): boolean {
  const { me, P, n, who, once, src, srcName, legacyT, tc } = env;
  void me; void P; void n; void who; void once; void src; void srcName; void legacyT; void tc;
  switch (e.op) {

    case 'nextCopyIS': (g.nextIS ??= []).push({ pid: me, turn: g.turn, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid }); log(g, `When ${P.name} next casts an instant or sorcery spell this turn, copy that spell.`); return true;

    case 'flashSorc': P.flashSorc = true; log(g, `${P.name} may cast sorceries as though they had flash until their next turn.`); return true;

    case 'uncCreatures': P.uncCreatures = g.turn; return true;

    case 'tokDouble': P.tokDouble = g.turn; return true;

    case 'fireMana': { const k = n(); for (let i = 0; i < k; i++) poolAdd(P, 'R', src); P.fireMana = (P.fireMana ?? 0) + k; log(g, `${P.name} adds ${'{R}'.repeat(k)} (firebending, until end of combat).`); return true; }

    case 'addMana': {
      if ((e.mana ?? []).includes('CHOSEN')) {
        const dev = (k: Color) => devotionTo(g, me, [k]);
        const opts = [...COLORS];
        const col = (ask<string>(g, ctx, key + ':col', { pid: me, kind: 'color', options: opts, text: `${srcName}: choose a color.` }) as Color);
        if (src) src.chosenColor = col;
        const real = findCard(g, ctx.item.sourceUid); if (real) real.chosenColor = col;
        log(g, `${P.name} chooses ${col}.`);
      }
      let k = n();
      const raw = (e.mana ?? ['C']).flatMap(s => expandManaSym(g, src ?? { ...({} as Card), owner: me, chosenColor: findCard(g, ctx.item.sourceUid)?.chosenColor }, s as ManaSym));
      const syms = raw.length ? raw : ['C'];
      const mi2 = (e as Effect & { manaIdx?: number }).manaIdx; const msrc = locate(g, ctx.item.sourceUid)?.c;
      if (msrc && ctx.item.kind === 'ability' && (mi2 === undefined || def(msrc).mana?.[mi2]?.tap !== false) && (mi2 !== undefined || ctx.item.manaTap)) k *= manaMult(msrc);
      const b4t = (e as Effect & { b4eTag?: string }).b4eTag;
      if (e.kind === 'keep') P.keepT = g.turn; // Phase 1c: "… you don't lose this mana as steps and phases end."
      if ((e as Effect & { b4ePain?: number }).b4ePain) { const pc = findCard(g, ctx.item.sourceUid); dealDamage(g, ctx.item.sourceId, pc, { player: me }, (e as Effect & { b4ePain?: number }).b4ePain!); }
      const mi = (e as Effect & { manaIdx?: number }).manaIdx; const mtg = mi !== undefined && ctx.item.sourceUid !== undefined ? manaTag(locate(g, ctx.item.sourceUid)?.c ?? ({ id: ctx.item.sourceId } as Card), mi) : undefined;
      for (let i = 0; i < k; i++) for (const s of syms) { const sym = s === 'IDENTITY' ? (P.identity.length ? P.identity.join('|') : 'C') : s; poolAdd(P, b4t ? sym + '@' + b4t : mtg ? sym + '@' + mtg : e.kind === 'opal' ? sym + '@opal' : e.kind === 'commander' ? sym + '@commander:' : e.kind === 'keep' ? sym + '@keep' : e.kind === 'opal' || e.kind === 'commander' || !e.kind ? sym : sym + '@' + e.kind, src ?? msrc ?? ctx.item.card); }
      g.lastMana = Array.from({ length: k }, () => syms).flat();
      log(g, `${P.name} adds ${Array.from({ length: k }, () => syms.map(s => `{${s === 'ANY' ? '★' : s}}`).join('')).join('')} (floating).`);
      return true;
    }

    case 'copyStack': {
      const t0 = (typeof e.who === 'string' && /^t\d+$/.test(e.who) ? ctx.item.targets?.[+e.who.slice(1)] : undefined) ?? ctx.item.targets?.[0] ?? ctx.item.target;
      const orig = g.stack.find(s => s.kind === 'spell' && ((t0?.stack !== undefined && s.id === t0.stack) || (s.card && t0?.card !== undefined && s.card.uid === t0.card)));
      if (!orig || !orig.card) return true;
      const slots = orig.tslots ?? (orig.targetSpec ? [slotOf(orig.targetSpec)] : []);
      const ts0 = orig.targets ?? (orig.target ? [orig.target] : []);
      const nts = ts0.map((t, j) => { if (!t || t.card === undefined || !slots[j]) return t; const cands = legalTargets(g, me, slots[j]).map(x => x.card !== undefined ? locate(g, x.card)?.c : undefined).filter((c): c is Card => !!c); if (cands.length <= 1) return t;
        cands.sort((a, b) => (a.uid === t.card ? 1 : 0) - (b.uid === t.card ? 1 : 0)); const cur = locate(g, t.card)?.c;
        const a = ask<number[]>(g, ctx, `${key}:${j}`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'any', text: `Choose a target for the copy of ${nm(orig.card!)}${cur ? ` (the original targets ${nm(cur)})` : ''}.` }); return { card: a[0] } as Target; });
      // Phase 2a (Increasing Vengeance): "If this spell was cast from a graveyard, copy that spell twice instead." Each copy may get new targets.
      const self = ctx.item.card;
      const twice = e.kind === 'twiceIfGy' && !!self && (self.castFrom === 'graveyard' || self.castFrom === 'flashback' || !!ctx.item.flashback);
      const copies: (Target | undefined)[][] = [nts];
      if (twice) {
        copies.push(ts0.map((t, j) => { if (!t || t.card === undefined || !slots[j]) return t; const cands = legalTargets(g, me, slots[j]).map(x => x.card !== undefined ? locate(g, x.card)?.c : undefined).filter((c): c is Card => !!c); if (cands.length <= 1) return t;
          cands.sort((a, b) => (a.uid === t.card ? 1 : 0) - (b.uid === t.card ? 1 : 0)); const cur = locate(g, t.card)?.c;
          const a = ask<number[]>(g, ctx, `${key}:2:${j}`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'any', text: `Choose a target for the second copy of ${nm(orig.card!)}${cur ? ` (the original targets ${nm(cur)})` : ''}.` }); return { card: a[0] } as Target; }));
      }
      once('c', () => { copyStackEvent(g, orig, { controller: me, copies, ctx, key }); log(g, `${P.name} copies ${nm(orig.card!)}${twice ? ' twice' : ''}.`); });
      applyCopyPlus(g, orig, { controller: me, ctx, key });
      return true;
    }

    case 'addManaOne': { const k = n(); const col = ask<string>(g, ctx, key, { pid: me, kind: 'color', options: COLORS, text: `Choose a color: add ${k} mana of that color.` }); if (e.kind === 'keep') P.keepT = g.turn; for (let i = 0; i < k; i++) poolAdd(P, e.kind === 'keep' ? col + '@keep' : col, src ?? findCard(g, ctx.item.sourceUid) ?? ctx.item.card); log(g, `${P.name} adds ${k} {${col}}.`); return true; }

    case 'retarget': {
      const it = g.stack.find(s => s.id === ctx.item.targets?.[0]?.stack); if (!it) return true;
      const ts = it.targets ?? [];
      const idxs = ts.map((t, i) => t ? i : -1).filter(i => i >= 0);
      if (!idxs.length) return true; // no targets to change (CR 115.7d)
      for (const i0 of idxs) {
        const slot = it.tslots?.[i0]; if (!slot) continue;
        const cur = ts[i0]!;
        const legal = slotTargets(g, it.controller, slot, { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid, taken: ts.map((t, i) => i === i0 ? undefined : t), takenSlots: it.tslots });
        if (!legal.length) continue;
        const same = (t: Target) => t.card === cur.card && t.player === cur.player && t.stack === cur.stack;
        const others = legal.filter(t => !same(t));
        if (!others.length) continue; // current target is the only legal one
        const keyI = `${key}:${i0}`;
        let nt: Target = cur;
        if (others.every(t => t.card !== undefined) && (same(legal[0]) || legal.every(t => t.card !== undefined))) {
          const cards = others.map(t => findCard(g, t.card!) ?? locate(g, t.card!)?.c).filter((c): c is Card => !!c);
          const u = cards.length === 1 ? cards[0].uid : ask<number[]>(g, ctx, keyI, { pid: me, kind: 'pick', cards, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose the new target (it must be different).` })[0];
          nt = { card: u };
        } else if (legal.every(t => t.player !== undefined)) {
          const pid = others.length === 1 ? others[0].player! : ask<number>(g, ctx, keyI, { pid: me, kind: 'player', players: others.map(t => t.player!), text: `${srcName}: choose the new target player (it must be different).` });
          nt = { player: pid };
        } else if (legal.every(t => t.stack !== undefined)) {
          if (others.length === 1) nt = others[0];
        } else {
          const cards = legal.filter(t => t.card !== undefined).map(t => findCard(g, t.card!) ?? locate(g, t.card!)?.c).filter((c): c is Card => !!c);
          const asPlayer = legal.some(t => t.player !== undefined) && ask<boolean>(g, ctx, keyI + ':pl', { pid: me, kind: 'may', text: `${srcName}: change the target to a player? (No: choose a permanent.)` });
          if (asPlayer) { const ps = legal.filter(t => t.player !== undefined).map(t => t.player!); const pid = ps.length === 1 ? ps[0] : ask<number>(g, ctx, keyI + ':p', { pid: me, kind: 'player', players: ps, text: `${srcName}: choose the new target player.` }); nt = { player: pid }; }
          else if (cards.length) { const u = cards.length === 1 ? cards[0].uid : ask<number[]>(g, ctx, keyI, { pid: me, kind: 'pick', cards, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose the new target.` })[0]; nt = { card: u }; }
        }
        it.targets![i0] = nt;
        if (!same(nt)) log(g, `${srcName} changes the target to ${describeTarget(g, nt)}.`);
      }
      it.target = it.targets!.find(Boolean);
      return true;
    }

    case 'commandeer': {
      const tid = ctx.item.targets?.find(t => t?.stack !== undefined)?.stack; const it = g.stack.find(s => s.id === tid);
      if (!it || it.kind !== 'spell' || !it.card || isType(it.card, 'Creature')) return true;
      it.controller = me; log(g, `${P.name} gains control of ${it.label}.`);
      const slots = it.tslots ?? []; const ts = it.targets ?? [];
      for (let i = 0; i < slots.length; i++) {
        if (!ts[i] || !slots[i]) continue;
        const legal = slotTargets(g, me, slots[i], { selfStackId: it.id, srcId: it.sourceId, srcUid: it.sourceUid });
        const others = legal.filter(t => t.card !== ts[i]!.card || t.player !== ts[i]!.player || t.stack !== ts[i]!.stack);
        if (!others.length || !ask<boolean>(g, ctx, `${key}:new:${i}`, { pid: me, kind: 'may', text: `${srcName}: choose a new target for ${it.label}?` })) continue;
        const cards = others.filter(t => t.card !== undefined).map(t => findCard(g, t.card!) ?? locate(g, t.card!)?.c).filter((x): x is Card => !!x);
        const players = others.filter(t => t.player !== undefined).map(t => t.player!);
        const nt: Target = players.length && !cards.length
          ? { player: players.length === 1 ? players[0] : ask<number>(g, ctx, `${key}:p:${i}`, { pid: me, kind: 'player', players, text: `${srcName}: choose the new target player.` }) }
          : { card: cards.length === 1 ? cards[0].uid : ask<number[]>(g, ctx, `${key}:c:${i}`, { pid: me, kind: 'pick', cards, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: choose the new target.` })[0] };
        it.targets![i] = nt; it.target = it.targets!.find(Boolean); log(g, `${srcName} changes a target to ${describeTarget(g, nt)}.`);
      }
      return true;
    }

    case 'silence': P.silenceT = g.turn; log(g, `${P.name}'s opponents can't cast spells this turn.`); return true;

    case 'nextUnc': P.nextUncT = g.turn; log(g, `The next spell ${P.name} casts this turn can't be countered.`); return true;

    case 'pactPay': {
      if (e.kind !== 'now') {
        addDelayed(g, ctx, { at: 'upkeep', pid: me, label: `pay ${e.text} or lose the game`, effects: [{ op: 'pactPay', text: e.text, kind: 'now' }] });
        log(g, `At the beginning of ${P.name}'s next upkeep, they will pay ${e.text} or lose the game.`);
        return true;
      }
      const cost: Cost = { generic: 0 };
      const raw = (e.text ?? '').toUpperCase();
      for (const [, s0] of raw.matchAll(/\{([^}]+)\}/g)) {
        const s = s0.toUpperCase();
        if (/^\d+$/.test(s)) cost.generic += +s;
        else if (s === 'W') cost.W = (cost.W ?? 0) + 1;
        else if (s === 'U') cost.U = (cost.U ?? 0) + 1;
        else if (s === 'B') cost.B = (cost.B ?? 0) + 1;
        else if (s === 'R') cost.R = (cost.R ?? 0) + 1;
        else if (s === 'G') cost.G = (cost.G ?? 0) + 1;
        else if (s === 'C') cost.C = (cost.C ?? 0) + 1;
      }
      const can = !!planPayment(P, cost);
      const payIt = can && (!P.human || ask<boolean>(g, ctx, key, { pid: me, kind: 'may', text: `${srcName}: pay ${e.text}? If you don't, you lose the game.` }));
      if (payIt && pay(g, P, cost)) log(g, `${P.name} pays ${e.text}.`);
      else { log(g, `${P.name} doesn't pay ${e.text} and loses the game.`); lose(g, P, srcName); }
      return true;
    }
  }
  return false;
}
