/** Engine cleanup Phase 3d: small mechanics (Curses / enchant player, boast, bestow, conditional flash, attach any number). Runtime bodies (kinds prefixed 'p3d:'). */
import { p4bSearchPool } from './rules/p4b';
import type { Card, Game } from './engine';
import { addCounters, becomeCopy, cmc, createToken, def, pay, ctl, dealDamage, draw, emit, enter, findCard, gainLife, hasKw, hasPStatic, isType, locate, log, loseLife, moveCard, opponents, planPayment, protFromSrc, sacrifice, shuffle, subtypes } from './engine';
import { validSlot } from './rules/targeting';
import { askPlayer } from './rules/ask-player';
import type { FrcApi } from './core/registry';
import type { TokenSpec } from './types';
import { mill, nm } from './scripts/kit';

const GOLD: TokenSpec = { name: 'Gold', colors: [], types: ['Artifact'], sub: ['Gold'], preset: 'Gold' };
const INSECT: TokenSpec = { name: 'Insect', p: 1, t: 1, colors: ['G'], types: ['Creature'], sub: ['Insect'] };
const ZOMBIE: TokenSpec = { name: 'Zombie', p: 2, t: 2, colors: ['B'], types: ['Creature'], sub: ['Zombie'], kws: ['decayed'] };

/** Players (other than the Curse's controller) who attacked the enchanted player in this attack. */
function attackingOpponents(g: Game, me: number, ep: number): number[] {
  return opponents(g, me).map(o => o.id).filter(pid => g.players[pid].battlefield.some(c => c.attacking === ep));
}

export function runP3dImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const src = findCard(g, ctx.item.sourceUid);
  const ep = src?.encP;
  switch (kind) {
    // Ardenn, Intrepid Archaeologist: "At the beginning of combat on your turn, you may attach any number of Auras and Equipment you control to target permanent or player."
    case 'ardenn': {
      once('x', () => {
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(Boolean);
        if (!t) return;
        const host = t.card !== undefined ? findCard(g, t.card) : undefined;
        const tp = t.player;
        if (t.card !== undefined && !host) return;
        if (tp !== undefined && g.players[tp]?.lost) return;
        const legal = (x: Card): boolean => {
          const dx = def(x); const subs = subtypes(dx);
          if (subs.includes('Aura')) {
            if (x.p3dBestowed) { if (!host || !isType(host, 'Creature')) return false; return !protFromSrc(g, host, x.id); }
            if (dx.p3dPlayer) return tp !== undefined;
            if (x.p3dNecro) return !!host && host.uid === x.p3dNecroUid;
            if (!host || host.uid === x.uid || !dx.aura) return false;
            if (dx.aura.who === 'player') return false;
            return validSlot(g, ctl(x), { ...dx.aura, f: { ...dx.aura.f, ctrl: undefined } }, { card: host.uid }, { srcId: x.id, srcUid: x.uid });
          }
          if (subs.includes('Equipment')) {
            if (!host || !isType(host, 'Creature') || host.uid === x.uid) return false;
            if (protFromSrc(g, host, x.id)) return false;
            const eq = (dx.abilities ?? []).find(ab => ab.equip);
            const slot = eq?.tslots?.[0];
            if (slot && !validSlot(g, ctl(x), slot, { card: host.uid }, { srcId: x.id, srcUid: x.uid })) return false;
            return true;
          }
          return false;
        };
        const cands = g.players[me].battlefield.filter(x => legal(x) && (tp !== undefined ? x.encP !== tp : x.attachedTo !== host!.uid));
        if (!cands.length) return;
        const where = tp !== undefined ? g.players[tp].name : nm(host!);
        const pick = askPlayer<number[]>(api, ':a', { pid: me, kind: 'pick', cards: cands, min: 0, max: cands.length, zone: 'battlefield', text: `${srcName}: you may attach any number of Auras and Equipment you control to ${where}.` }, () => cands.map(x => x.uid));
        for (const uid of pick) {
          const x = cands.find(y => y.uid === uid); if (!x || !findCard(g, x.uid)) continue;
          if (tp !== undefined) { delete x.attachedTo; x.encP = tp; }
          else { delete x.encP; x.attachedTo = host!.uid; }
          log(g, `${nm(x)} is attached to ${where}.`);
        }
      });
      return true;
    }
    // Necromancy: "When this enchantment enters, if it's on the battlefield, it becomes an Aura with 'enchant creature put onto the battlefield with Necromancy.'
    // Put target creature card from a graveyard onto the battlefield under your control and attach this enchantment to it."
    case 'necroEtb': {
      once('x', () => {
        if (!src || !findCard(g, src.uid)) return;
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(Boolean);
        const loc = t?.card !== undefined ? locate(g, t.card) : undefined;
        src.p3dNecro = true;
        if (!loc || loc.zone !== 'graveyard' || !isType(loc.c, 'Creature')) { log(g, `${srcName} becomes an Aura, but its target is gone.`); return; }
        const cr = loc.c;
        moveCard(g, cr, 'battlefield', { ctl: me });
        const on = findCard(g, cr.uid);
        if (!on || !findCard(g, src.uid)) { log(g, `${srcName}: the creature didn't enter.`); return; }
        src.attachedTo = on.uid; src.p3dNecroUid = on.uid;
        log(g, `${srcName} becomes an Aura and returns ${nm(on)} under ${g.players[me].name}'s control.`);
        emit(g, 'etb', { player: ctl(on) }, on);
      });
      return true;
    }
    // Necromancy: "When this enchantment leaves the battlefield, that creature's controller sacrifices it."
    case 'necroLtb': {
      once('x', () => {
        const uid = (src ?? locate(g, ctx.item.sourceUid)?.c)?.p3dNecroUid;
        const cr = uid !== undefined ? findCard(g, uid) : undefined;
        if (cr) { log(g, `${nm(cr)}'s controller sacrifices it (${srcName} left the battlefield).`); sacrifice(g, cr); }
      });
      return true;
    }
    // "Whenever enchanted player is attacked, <you do X>. Each opponent attacking that player does the same."
    case 'opulence': case 'disturbance': case 'vitality': case 'verbosity': case 'bounty': {
      once('x', () => {
        if (ep === undefined) return;
        const who = [me, ...attackingOpponents(g, me, ep)];
        for (const pid of who) {
          const p = g.players[pid]; if (p.lost) continue;
          if (kind === 'opulence') { createToken(g, pid, GOLD); log(g, `${p.name} creates a Gold token (${srcName}).`); }
          else if (kind === 'disturbance') { createToken(g, pid, ZOMBIE); log(g, `${p.name} creates a 2/2 black Zombie creature token (${srcName}).`); }
          else if (kind === 'vitality') { gainLife(g, pid, 2); log(g, `${p.name} gains 2 life (${srcName}).`); }
          else if (kind === 'verbosity') { draw(g, pid, 1); }
          else { for (const c of p.battlefield) if (!isType(c, 'Land') && c.tapped) c.tapped = false; log(g, `${p.name} untaps all nonland permanents they control (${srcName}).`); }
        }
      });
      return true;
    }
    // Trespasser's Curse: whenever a creature enchanted player controls enters, that player loses 1 life and you gain 1 life.
    case 'trespasser': {
      once('x', () => { if (ep === undefined || g.players[ep].lost) return; loseLife(g, ep, 1); log(g, `${g.players[ep].name} loses 1 life (${srcName}).`); gainLife(g, me, 1); });
      return true;
    }
    // Curse of the Bloody Tome: enchanted player's upkeep, that player mills two cards.
    case 'bloodyTome': { once('x', () => { if (ep !== undefined && !g.players[ep].lost) mill(g, ep, 2); }); return true; }
    // Curse of Predation: whenever a creature attacks enchanted player, put a +1/+1 counter on it.
    case 'predation': {
      once('x', () => { const c = ctx.item.evCard ? findCard(g, ctx.item.evCard.uid) : undefined; if (c) { addCounters(g, c, '+1/+1', 1); log(g, `${nm(c)} gets a +1/+1 counter (${srcName}).`); } });
      return true;
    }
    // Curse of Stalked Prey: whenever a creature deals combat damage to enchanted player, put a +1/+1 counter on that creature.
    case 'stalkedPrey': {
      once('x', () => { const c = ctx.item.evCard ? findCard(g, ctx.item.evCard.uid) : undefined; if (c) { addCounters(g, c, '+1/+1', 1); log(g, `${nm(c)} gets a +1/+1 counter (${srcName}).`); } });
      return true;
    }
    // Curse of the Forsaken: whenever a creature attacks enchanted player, its controller gains 1 life.
    case 'forsaken': {
      once('x', () => { const c = ctx.item.evCard; if (!c) return; const live = findCard(g, c.uid); const pid = live ? ctl(live) : c.owner; gainLife(g, pid, 1); });
      return true;
    }
    // Curse of the Restless Dead: whenever a land enchanted player controls enters, you create a 2/2 black Zombie with decayed.
    case 'restlessDead': { once('x', () => { createToken(g, me, ZOMBIE); log(g, `${P.name} creates a 2/2 black Zombie creature token with decayed (${srcName}).`); }); return true; }
    // Varragoth, Bloodsky Sire: target player searches their library for a card, then shuffles and puts that card on top.
    case 'varragoth': {
      once('x', () => {
        const tp = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).map(t => t?.player).find(x => x !== undefined);
        if (tp === undefined || g.players[tp].lost) return;
        const p = g.players[tp];
        if (hasPStatic(g, opponents(g, tp).map(o => o.id), 'noSearch')) { log(g, `${p.name} can't search their library.`); return; }
        emit(g, 'searchLib', { player: tp });
        let c: Card | undefined;
        if (p.library.length) {
          const best = [...p4bSearchPool(g, tp, tp, p.library, ctx.ans, api.key)].sort((a, b) => cmc(def(b)) - cmc(def(a)))[0];
          const a = askPlayer<number[]>(api, ':s', { pid: tp, kind: 'pick', cards: p4bSearchPool(g, tp, tp, [...p.library], ctx.ans, api.key), min: 0, max: 1, zone: 'library', text: `${srcName}: search your library for a card to put on top.` }, () => [best.uid], true);
          c = p.library.find(x => x.uid === a[0]);
        }
        shuffle(g, p.library);
        if (c) { p.library = p.library.filter(x => x !== c); p.library.push(c); }
        log(g, `${p.name} searches their library, shuffles, and puts a card on top.`);
      });
      return true;
    }
    // Broadside Bombardiers: deals damage equal to 2 plus the sacrificed permanent's mana value to any target.
    case 'broadside': {
      once('x', () => {
        const sac = ctx.item.evCard; const n = 2 + (sac ? cmc(def(sac)) : 0);
        const t = (ctx.item.targets ?? (ctx.item.target ? [ctx.item.target] : [])).find(Boolean);
        if (!t) return;
        const srcCard = src ?? ({ id: ctx.item.sourceId, uid: ctx.item.sourceUid, owner: me } as Card);
        if (t.player !== undefined) { if (!g.players[t.player].lost) { dealDamage(g, srcCard.id, srcCard, { player: t.player }, n); log(g, `${srcName} deals ${n} damage to ${g.players[t.player].name}.`); } return; }
        const tc = t.card !== undefined ? findCard(g, t.card) : undefined;
        if (tc) { dealDamage(g, srcCard.id, srcCard, { card: tc }, n); log(g, `${srcName} deals ${n} damage to ${nm(tc)}.`); }
      });
      return true;
    }
    // Springheart Nantuko landfall: you may pay {1}{G} if attached to a creature you control; if you do, copy that creature; otherwise create a 1/1 green Insect.
    case 'springheart': {
      once('x', () => {
        const host = src?.attachedTo !== undefined ? findCard(g, src.attachedTo) : undefined;
        let made = false;
        if (src && host && isType(host, 'Creature') && ctl(host) === me && ctl(src) === me && planPayment(P, { generic: 1, G: 1 })) {
          const yes = askPlayer<boolean>(api, ':pay', { pid: me, kind: 'may', text: `${srcName}: pay {1}{G}? If you do, create a token that's a copy of ${nm(host)}.` }, () => true);
          if (yes && findCard(g, host.uid) && pay(g, P, { generic: 1, G: 1 })) {
            const tok = createToken(g, me, host.id);
            becomeCopy(g, tok, host, {});
            log(g, `${P.name} creates a token that's a copy of ${nm(host)}.`);
            made = true;
          }
        }
        if (!made) { createToken(g, me, INSECT); log(g, `${P.name} creates a 1/1 green Insect creature token.`); }
      });
      return true;
    }
    default: return false;
  }
}
