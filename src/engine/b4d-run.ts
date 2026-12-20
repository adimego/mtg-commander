/** Runtime bodies for Popular Batch 4d scripts (kinds prefixed 'b4d:'). Replay-safe via api.once / api.ask. */
import type { Card, Game, StackItem } from './engine';
import { canBeAttackedPw, CARDS, becomeCopy, chooseTargetsForCopy, opponents, power, toughness, subtypes, layer, planPayment, pay, runSub,
  addCounters, cmc, createToken, ctl, def, draw, emit, findCard, gainLife, isType, locate, log, loseLife, moveCard, sacrifice, shuffle, exileCard, putInGy, destroy, hasPStatic, rand, hasKw,
} from './engine';
import type { FrcApi } from './frc';
import type { CardDef, Effect, TriggerDef } from './types';
import { milled, pickCards, tgt } from './b3-run';

const nm = (c: { id: string }) => def(c).name;
const allBf = (g: Game): Card[] => g.players.flatMap(p => p.battlefield);
const TREASURE = { preset: 'Treasure', name: 'Treasure', colors: [], types: ['Artifact'] } as never;
const yes = (api: FrcApi, k: string, pid: number, text: string) => api.ask<boolean>(api.key + k, { pid, kind: 'may', text });

/** Snapshot of every activated ability put on the stack, so "copy that ability" works even after it resolved. */
export const activatedAbilities = new WeakMap<Game, Map<number, StackItem>>();
export function recordActivated(g: Game, item: StackItem) { let m = activatedAbilities.get(g); if (!m) { m = new Map(); activatedAbilities.set(g, m); } m.set(item.id, { ...item }); }

type CopyOpts = { addTypes?: string[]; addSub?: string[]; kw?: string[]; pt?: { p: number; t: number }; colors?: string[]; nl?: boolean; triggers?: TriggerDef[]; keepLegendRuleOff?: boolean };
/** Create a token that's a copy of card/permanent `t` with copy exceptions. */
function tokenCopyOf(g: Game, pid: number, t: Card, o: CopyOpts = {}, tokOpts: { tapped?: boolean; attackingLike?: Card } = {}): Card {
  const base = (t.lkiDef && !CARDS[t.id]) ? t.lkiDef : (CARDS[t.origId && !CARDS[t.id] ? t.origId : t.id] ?? def(t));
  const d: CardDef = { ...base, id: `${base.id}#b4d${g.nextUid++}`, token: true };
  if (o.nl) { d.legendary = false; d.typeLine = d.typeLine?.replace(/^Legendary /, ''); }
  if (o.addTypes) d.types = [...new Set([...(base.types ?? []), ...o.addTypes])];
  if (o.addSub) d.sub = [...new Set([...(base.sub ?? []), ...o.addSub])];
  if (o.kw) d.keywords = [...new Set([...(base.keywords ?? []), ...o.kw])];
  if (o.pt) { d.power = o.pt.p; d.toughness = o.pt.t; }
  if (o.colors) d.colors = o.colors as CardDef['colors'];
  if (o.triggers) d.triggers = [...(base.triggers ?? []), ...o.triggers];
  if (o.addTypes || o.addSub) d.typeLine = `${d.legendary ? 'Legendary ' : ''}${d.types.join(' ')}${d.sub?.length ? ' — ' + d.sub.join(' ') : ''}`;
  CARDS[d.id] = d;
  const c = createToken(g, pid, d.id, tokOpts);
  log(g, `${g.players[pid].name} creates a token that's a copy of ${base.name}.`);
  return c;
}
const delayed = (g: Game, ctx: FrcApi['ctx'], at: 'endStep' | 'upkeep' | 'endCombat', turnAfter: number, label: string, effects: Effect[]) =>
  (g.delayed ??= []).push({ at, turnAfter, controller: ctx.item.controller, sourceId: ctx.item.sourceId, sourceUid: ctx.item.sourceUid, label, effects });
const nextEndStepSac = (g: Game, ctx: FrcApi['ctx'], c: Card) => delayed(g, ctx, 'endStep', g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, `sacrifice ${nm(c)}`, [{ op: 'sacUid', who: `uid:${c.uid}` } as Effect]);

/** Put a copy of stack item `orig` on the stack; asks about new targets when allowed. */
function copyStackItem(g: Game, api: FrcApi, orig: StackItem, k: string, newTargets: boolean) {
  const { me, P, once } = api;
  const nts = newTargets ? chooseTargetsForCopy(g, api.ctx, api.key + k, me, orig) : (orig.targets ?? (orig.target ? [orig.target] : []));
  once(`cp${k}`, () => {
    const card = orig.card ? { ...orig.card, uid: g.nextUid++, isCopy: true, token: orig.kind === 'spell' && isPermanentCard(def(orig.card)) ? true : orig.card.token } : undefined;
    g.stack.push({ ...orig, id: g.nextUid++, controller: me, card, targets: nts, target: nts.find(Boolean), label: `copy of ${orig.label}` });
    log(g, `${P.name} copies ${orig.card ? nm(orig.card) : `"${orig.label}"`}.`);
  });
}
const isPermanentCard = (d: CardDef) => d.types.some(t => ['Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle'].includes(t));
const stackTarget = (g: Game, ctx: FrcApi['ctx']) => { const id = (ctx.item.targets ?? []).find(t => t?.stack !== undefined)?.stack; return id === undefined ? undefined : g.stack.find(s => s.id === id); };
const evSpell = (g: Game, ctx: FrcApi['ctx']) => { const sc = ctx.item.evCard; return sc ? g.stack.find(s => s.kind === 'spell' && s.card?.uid === sc.uid) : undefined; };

const bottomRandom = (g: Game, lib: Card[], cs: Card[]) => { for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [cs[i], cs[j]] = [cs[j], cs[i]]; } lib.unshift(...cs); };
const canSearch = (g: Game, pid: number) => !hasPStatic(g, opponents(g, pid).map(o => o.id), 'noSearch');
/** Search pid's library (and optionally graveyard) with predicate; returns chosen cards removed from their zones. */
function searchZones(api: FrcApi, k: string, pid: number, pred: (c: Card) => boolean, n: number, text: string, gy = false): { c: Card; from: 'library' | 'graveyard' }[] {
  const { g } = api; const p = g.players[pid];
  if (!canSearch(g, pid)) { log(g, `${p.name} can't search their library.`); if (!gy) return []; }
  { const sk = `searched:${api.key}:${pid}`; if (!(sk in api.ctx.ans)) { api.ctx.ans[sk] = true; emit(g, 'searchLib', { player: pid }); } } // one search per resolution (Krosan Verge searches once for two cards)
  const pool = [...(canSearch(g, pid) ? p.library : []), ...(gy ? p.graveyard : [])].filter(pred);
  const cs = pickCards(api, k, pid, pool, 0, Math.min(n, pool.length), 'library', text);
  return cs.map(c => ({ c, from: p.graveyard.includes(c) ? 'graveyard' as const : 'library' as const })).map(x => { const z = g.players[pid][x.from]; g.players[pid][x.from] = z.filter(y => y !== x.c); return x; });
}
const isLandType = (c: Card, t: string) => subtypes(def(c)).includes(t) || (def(c).types.includes('Land') && subtypes(def(c)).includes(t));
const hasManaAbility = (c: Card) => { const d = def(c); return !!(d.mana?.length) || !!(d.abilities ?? []).some(a => a.manaAb) || (d.types.includes('Land') && subtypes(d).some(s => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].includes(s))); };

export function runB4dImpl(kind: string, api: FrcApi): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = findCard(g, ctx.item.sourceUid);
  switch (kind) {
    // ================= copy effects =================
    case 'sakashima': case 'phantasmal': case 'auton': {
      const s = ctx.item.card; if (!s || s.origId) break;
      const cands = (kind === 'sakashima' ? P.battlefield : allBf(g)).filter(c => c !== s && isType(c, 'Creature'));
      if (!cands.length) break;
      const [t] = pickCards(api, ':cp', me, cands, 0, 1, 'battlefield', `${srcName}: you may have it enter as a copy of ${kind === 'sakashima' ? 'another creature you control' : 'any creature on the battlefield'}.`);
      if (!t) break;
      once('x', () => {
        if (kind === 'sakashima') {
          becomeCopy(g, s, t, {});
          const d = { ...CARDS[s.id] }; d.statics = [...(d.statics ?? []), { k: 'noLegendRuleAll', who: 'self' } as never]; d.keywords = [...new Set([...(d.keywords ?? []), 'partner'])]; (d as CardDef & { partnerKind?: string }).partnerKind = 'partner';
          CARDS[s.id] = d;
        } else if (kind === 'phantasmal') {
          becomeCopy(g, s, t, { addSub: ['Illusion'] });
          const d = { ...CARDS[s.id] }; d.triggers = [...(d.triggers ?? []), { on: 'x', ev: 'targeted', subj: 'self', label: 'When this creature becomes the target of a spell or ability, sacrifice it.', effects: [{ op: 'sacUid', who: 'self' }] } as TriggerDef];
          CARDS[s.id] = d;
        } else {
          becomeCopy(g, s, t, { nonlegendary: true, addTypes: ['Artifact'] });
          const d = { ...CARDS[s.id] }; d.triggers = [...(d.triggers ?? []), { on: 'x', ev: 'attacks', subj: 'self', label: 'Myriad', effects: [{ op: 'script', kind: 'b4d:myriad' }] } as TriggerDef];
          CARDS[s.id] = d;
        }
        layer(g);
      });
      break;
    }
    case 'tys': {
      const orig = evSpell(g, ctx); if (!orig) break;
      const n = Math.max(0, (((ctx.item.event?.nth as { ins?: number } | undefined)?.ins) ?? 1) - 1);
      for (let i = 0; i < n; i++) copyStackItem(g, api, orig, `:${i}`, true);
      break;
    }
    case 'jinCopy': { const orig = evSpell(g, ctx); if (orig) copyStackItem(g, api, orig, '', true); break; }
    case 'jinCounter': {
      once('x', () => { const sc = ctx.item.evCard; const it = sc ? g.stack.find(s => s.kind === 'spell' && s.card?.uid === sc.uid) : undefined; if (!it || !it.card) return; g.stack = g.stack.filter(s => s !== it); putInGy(g, it.card, 'stack', it.controller); log(g, `${srcName} counters ${nm(it.card)}.`); });
      break;
    }
    case 'rings': case 'bracers': {
      const ev = ctx.item.event; if (!ev || ev.kind === 'manaAb' || ev.amount === undefined) break;
      if (ev.player !== me) break;
      if (kind === 'rings') {
        if (!planPayment(P, { generic: 2 })) break;
        if (!yes(api, ':pay', me, `${srcName}: pay {2} to copy that ability?`)) break;
        const pk = `paid:${key}`; if (!(pk in ctx.ans)) ctx.ans[pk] = pay(g, P, { generic: 2 }); if (!ctx.ans[pk]) break;
      }
      const orig = g.stack.find(s => s.id === ev.amount) ?? activatedAbilities.get(g)?.get(ev.amount);
      if (orig) copyStackItem(g, api, orig, '', true);
      break;
    }
    case 'copyAbil': { const t = stackTarget(g, ctx); if (t && t.kind !== 'spell' && t.controller === me) copyStackItem(g, api, t, '', true); break; }
    case 'copySpellIS': case 'copyPermSpell': { const t = stackTarget(g, ctx); if (t && t.kind === 'spell' && t.controller === me && (kind === 'copySpellIS' || (!!t.card && isPermanentCard(def(t.card))))) copyStackItem(g, api, t, '', kind === 'copySpellIS'); break; }
    case 'feldon': case 'moltenDup': case 'jaxis': {
      const t = tgt(g, ctx); if (!t) break;
      if (kind === 'feldon' && locate(g, t.uid)?.zone !== 'graveyard') break;
      if (kind !== 'feldon' && !findCard(g, t.uid)) break;
      once('x', () => {
        const o: CopyOpts = kind === 'jaxis' ? { kw: ['haste'], triggers: [{ on: 'x', ev: 'dies', subj: 'self', label: 'When this token dies, draw a card.', effects: [{ op: 'draw', n: 1, pl: 'you' }] } as TriggerDef] } : { addTypes: ['Artifact'], kw: ['haste'] };
        // Molten Duplication: "It gains haste until end of turn" is a temporary grant, not a copiable value.
        const c = tokenCopyOf(g, me, t, kind === 'moltenDup' ? { addTypes: ['Artifact'] } : o);
        if (kind === 'moltenDup') c.kw = [...(c.kw ?? []), 'haste'];
        nextEndStepSac(g, ctx, c);
      });
      break;
    }
    case 'vaultborn': {
      const me0 = ctx.item.evCard; if (!me0) break;
      once('x', () => { tokenCopyOf(g, me, me0, { addTypes: ['Artifact'] }); });
      break;
    }
    case 'scarabGod': {
      const t = tgt(g, ctx); if (!t || locate(g, t.uid)?.zone !== 'graveyard') break;
      once('x', () => {
        const owner = g.players.find(p => p.graveyard.includes(t)); if (owner) { owner.graveyard = owner.graveyard.filter(c => c !== t); t.faceDown = false; owner.exile.push(t); }
        tokenCopyOf(g, me, t, { pt: { p: 4, t: 4 }, colors: ['B'], addSub: ['Zombie'] });
      });
      break;
    }
    case 'scarabUpkeep': {
      const x = P.battlefield.filter(c => isType(c, 'Creature') && subtypes(def(c)).includes('Zombie')).length;
      once('l', () => { for (const o of opponents(g, me)) loseLife(g, o.id, x); });
      if (x > 0) runSub(g, ctx, [{ op: 'scry', n: x }], key + ':scry');
      break;
    }
    case 'scarabDies': once('x', () => delayed(g, ctx, 'endStep', g.step === 'end' || g.step === 'cleanup' ? g.turn : g.turn - 1, `return ${srcName} to its owner's hand`, [{ op: 'script', kind: 'b4d:returnSelfGy', n: ctx.item.sourceUid } as Effect])); break;
    case 'returnSelfGy': { const u = e.n as number; const l = locate(g, u); if (l?.zone === 'graveyard') { moveCard(g, l.c, 'hand'); log(g, `${nm(l.c)} returns to its owner's hand.`); } break; }
    case 'lazotep': {
      const t = tgt(g, ctx); if (!t || locate(g, t.uid)?.zone !== 'graveyard') break;
      if (cmc(def(t)) !== (ctx.item.x ?? 0)) break;
      once('x', () => {
        const owner = g.players.find(p => p.graveyard.includes(t)); if (owner) { owner.graveyard = owner.graveyard.filter(c => c !== t); owner.exile.push(t); }
        tokenCopyOf(g, me, t, { pt: { p: 4, t: 4 }, colors: ['B'], addSub: ['Zombie'] });
      });
      break;
    }
    case 'commonGood': {
      const t = tgt(g, ctx); const x = ctx.item.x ?? 0;
      once('x', () => {
        if (t && findCard(g, t.uid) && t.token) for (let i = 0; i < x; i++) tokenCopyOf(g, me, t);
        for (const c of P.battlefield.filter(c => c.token)) (c.nx ??= { by: me, p: 0, t: 0, kw: [] }).kw.push('indestructible');
        if (P.battlefield.some(c => c.token)) log(g, `Tokens ${P.name} controls gain indestructible until ${P.name}'s next turn.`);
        const n = P.battlefield.filter(c => c.token).length; gainLife(g, me, n); if (n) log(g, `${P.name} gains ${n} life.`);
      });
      break;
    }
    case 'delina': {
      const t = tgt(g, ctx); const dsrc = src;
      let i = 0;
      for (;;) {
        const rk = `roll${i}`; if (!(rk in ctx.ans)) ctx.ans[rk] = 1 + Math.floor(rand(g) * 20);
        const r = ctx.ans[rk] as number;
        const again = r >= 15 ? yes(api, `:again${i}`, me, `${srcName} rolled ${r}. Roll again?`) : false;
        once(`mk${i}`, () => {
          log(g, `${srcName} rolls a ${r}.`);
          if (!t || !findCard(g, t.uid)) return;
          const foes = opponents(g, me);
          const pws = foes.flatMap(o => o.battlefield.filter(c => isType(c, 'Planeswalker')));
          let atkLike: Card | undefined = dsrc && dsrc.attacking !== undefined ? dsrc : undefined;
          if (foes.length + pws.length > 1) {
            const opts = [...foes.map(o => o.name), ...pws.map(w => `${nm(w)} (${g.players[ctl(w)].name})`)];
            const pick = api.ask<string>(key + `:vs${i}`, { pid: me, kind: 'color', options: opts, text: `${srcName}: the token enters tapped and attacking. Choose what it attacks.` });
            const oi = opts.indexOf(pick);
            if (oi >= 0 && oi < foes.length) atkLike = { ...(dsrc ?? t), attacking: foes[oi].id, atkPw: undefined } as Card;
            else if (oi >= foes.length) { const w = pws[oi - foes.length]; atkLike = { ...(dsrc ?? t), attacking: ctl(w), atkPw: w.uid } as Card; }
          } else if (!atkLike && foes.length) atkLike = { ...(dsrc ?? t), attacking: foes[0].id } as Card;
          const c = tokenCopyOf(g, me, t, { nl: true, triggers: [{ on: 'x', ev: 'endCombat', label: 'At end of combat, exile this token.', effects: [{ op: 'exile', who: 'self' }] } as TriggerDef] }, { tapped: true, attackingLike: atkLike });
          if (atkLike?.attacking !== undefined) { c.attacking = atkLike.attacking; if (atkLike.atkPw !== undefined) c.atkPw = atkLike.atkPw; c.atkT = g.turn; c.blockedBy = []; }
        });
        if (!again) break;
        i++; if (i > 50) break;
      }
      break;
    }
    case 'myriad': {
      if (!src || src.attacking === undefined) break;
      const others = g.players.filter(o => o.id !== me && !o.lost && o.id !== src.attacking);
      for (const o of others) {
        if (!yes(api, `:my${o.id}`, me, `Myriad: create a token copy of ${nm(src)} tapped and attacking ${o.name} or a planeswalker they control?`)) continue;
        const pws = o.battlefield.filter(c => isType(c, 'Planeswalker') && canBeAttackedPw(g, c));
        let pw: Card | undefined;
        if (pws.length) {
          const opts = [o.name, ...pws.map(nm)];
          const pick = api.ask<string>(key + `:pw${o.id}`, { pid: me, kind: 'color', options: opts, text: `Myriad: the token attacks ${o.name} or a planeswalker they control.` });
          pw = pws.find(w => nm(w) === pick);
        }
        once(`my${o.id}`, () => {
          const base = CARDS[src.origId ?? src.id] ?? def(src);
          const d: CardDef = { ...base, id: `${base.id}#myriad${g.nextUid}`, legendary: false };
          d.typeLine = d.typeLine?.replace(/^Legendary /, '');
          CARDS[d.id] = d;
          const tok = createToken(g, me, d.id, { tapped: true, attackingLike: { ...src, attacking: o.id } as Card });
          tok.attacking = o.id; tok.atkT = g.turn; tok.blockedBy = []; if (pw) tok.atkPw = pw.uid;
          log(g, `Myriad: a token copy of ${nm(src)} attacks ${pw ? `${nm(pw)} (${o.name})` : o.name}.`);
          delayed(g, ctx, 'endCombat', g.turn - 1, `exile ${nm(tok)} (myriad)`, [{ op: 'exile', who: `uid:${tok.uid}` } as Effect]);
        });
      }
      break;
    }
    // ================= search / look at top =================
    case 'krosanVerge': {
      once('x', () => {
        const fs = searchZones(api, ':f', me, c => isType(c, 'Land') && subtypes(def(c)).includes('Forest'), 1, `${srcName}: search for a Forest card.`);
        const ps = searchZones(api, ':p', me, c => isType(c, 'Land') && subtypes(def(c)).includes('Plains'), 1, `${srcName}: search for a Plains card.`);
        for (const { c } of [...fs, ...ps]) enter0(g, c, me);
        shuffle(g, P.library);
        log(g, `${P.name} searches for ${[...fs, ...ps].map(x => nm(x.c)).join(', ') || 'nothing'}.`);
      });
      break;
    }
    case 'bauble': {
      const pid = (ctx.item.targets ?? []).find(t => t?.player !== undefined)?.player; if (pid === undefined) break;
      const top = g.players[pid].library[g.players[pid].library.length - 1];
      if (top) pickCards(api, ':see', me, [top], 0, 0, 'library', `${srcName}: the top card of ${g.players[pid].name}'s library is ${nm(top)}.`);
      once('x', () => delayed(g, ctx, 'upkeep', g.turn, `${P.name} draws a card (${srcName})`, [{ op: 'draw', n: 1, pl: 'you' }]));
      break;
    }
    case 'recruiter': {
      once('x', () => { const cs = searchZones(api, ':s', me, c => isType(c, 'Creature') && toughness(g, c) <= 2, 1, `${srcName}: search for a creature card with toughness 2 or less.`); for (const { c } of cs) { P.hand.push(c); log(g, `${P.name} reveals ${nm(c)} and puts it into their hand.`); } shuffle(g, P.library); });
      break;
    }
    case 'twilight': {
      once('x', () => { const c = P.library.pop(); let x = 0; if (c) { P.hand.push(c); x = cmc(def(c)); log(g, `${P.name} reveals ${nm(c)} and puts it into their hand.`); } for (const o of opponents(g, me)) loseLife(g, o.id, x); gainLife(g, me, x); });
      break;
    }
    case 'confidant': {
      once('x', () => { const c = P.library.pop(); if (!c) return; P.hand.push(c); const x = cmc(def(c)); log(g, `${P.name} reveals ${nm(c)} and puts it into their hand.`); loseLife(g, me, x); });
      break;
    }
    case 'scapeshift': {
      const lands = P.battlefield.filter(c => isType(c, 'Land'));
      const sac = pickCards(api, ':sac', me, lands, 0, lands.length, 'battlefield', `${srcName}: sacrifice any number of lands.`);
      const sk = `sac:${key}`; if (!(sk in ctx.ans)) { ctx.ans[sk] = true; for (const c of sac) { log(g, `${P.name} sacrifices ${nm(c)}.`); sacrifice(g, c); } }
      const n = sac.length;
      once('x', () => { const cs = searchZones(api, ':s', me, c => isType(c, 'Land'), n, `${srcName}: search for up to ${n} land cards.`); for (const { c } of cs) enter0(g, c, me); shuffle(g, P.library); });
      break;
    }
    case 'exploreVastlands': {
      for (const q of g.players.filter(p => !p.lost)) {
        const top = q.library.slice(-5).reverse();
        // Each player may reveal a land card and/or an instant or sorcery card, choosing which one when several qualify.
        const chosen: Card[] = [];
        const lands = top.filter(c => isType(c, 'Land')), sps = top.filter(c => isType(c, 'Instant') || isType(c, 'Sorcery'));
        if (lands.length && yes(api, `:l${q.id}`, q.id, `${srcName}: reveal a land card from the top five cards of your library?`)) {
          const [l] = lands.length === 1 ? lands : pickCards(api, `:lp${q.id}`, q.id, lands, 1, 1, 'library', `${srcName}: choose a land card to reveal.`);
          if (l) chosen.push(l);
        }
        const sps2 = sps.filter(c => !chosen.includes(c));
        if (sps2.length && yes(api, `:s${q.id}`, q.id, `${srcName}: reveal an instant or sorcery card from the top five cards of your library?`)) {
          const [l] = sps2.length === 1 ? sps2 : pickCards(api, `:sp${q.id}`, q.id, sps2, 1, 1, 'library', `${srcName}: choose an instant or sorcery card to reveal.`);
          if (l) chosen.push(l);
        }
        once(`x${q.id}`, () => {
          q.library = q.library.filter(c => !top.includes(c));
          for (const c of chosen) q.hand.push(c);
          bottomRandom(g, q.library, top.filter(c => !chosen.includes(c)));
          log(g, `${q.name} looks at the top five cards${chosen.length ? ` and reveals ${chosen.map(nm).join(', ')}` : ''}.`);
          gainLife(g, q.id, 3);
        });
      }
      break;
    }
    case 'genesisWave': {
      const x = ctx.item.x ?? 0; const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(Math.max(0, P.library.length - x)).reverse().map(c => c.uid);
      const rev = (ctx.ans[kk] as number[]).map(u => locate(g, u)?.c).filter((c): c is Card => !!c);
      if (rev.length) log0(ctx, () => log(g, `${P.name} reveals ${rev.map(nm).join(', ')}.`));
      const ok = rev.filter(c => isPermanentCard(def(c)) && cmc(def(c)) <= x);
      const put = pickCards(api, ':put', me, ok, 0, ok.length, 'library', `${srcName}: put any number of permanent cards with mana value ${x} or less onto the battlefield.`);
      once('x', () => { P.library = P.library.filter(c => !rev.includes(c)); for (const c of put) enter0(g, c, me, false); for (const c of rev) if (!put.includes(c)) putInGy(g, c, 'library'); });
      break;
    }
    case 'dracosaur': {
      const kk = `ex:${key}`;
      if (!(kk in ctx.ans)) { const cs = P.library.splice(Math.max(0, P.library.length - 2), 2).reverse(); for (const c of cs) { P.exile.push(c); c.mayPlay = g.turn; } ctx.ans[kk] = cs.map(c => c.uid); log(g, `${P.name} exiles ${cs.map(nm).join(', ') || 'nothing'} (may play them this turn).`); }
      once('x', () => {
        const cs = (ctx.ans[kk] as number[]).map(u => locate(g, u)?.c).filter((c): c is Card => !!c);
        if (cs.some(c => isType(c, 'Land'))) { createToken(g, me, DINO); log(g, `${P.name} creates a 3/1 red Dinosaur token.`); }
        if (cs.some(c => !isType(c, 'Land'))) { createToken(g, me, TREASURE); log(g, `${P.name} creates a Treasure token.`); }
      });
      break;
    }
    case 'teachings': case 'fauna': case 'counsel': case 'moonsilver': {
      once('x', () => {
        const delir = kind === 'counsel' && gyTypes(g, me) >= 4;
        const pred = kind === 'teachings' ? (c: Card) => isType(c, 'Instant') || hasKw(c, 'flash')
          : kind === 'fauna' ? (c: Card) => isType(c, 'Creature')
          : kind === 'moonsilver' ? (c: Card) => (isType(c, 'Artifact') && hasManaAbility(c)) || (isType(c, 'Land') && !!def(c).basic)
          : delir ? () => true : (c: Card) => subtypes(def(c)).includes('Demon');
        const cs = searchZones(api, ':s', me, pred, 1, `${srcName}: search your library for a card.`);
        for (const { c } of cs) { P.hand.push(c); log(g, `${P.name} reveals ${nm(c)} and puts it into their hand.`); }
        shuffle(g, P.library);
      });
      break;
    }
    case 'salvage': case 'shigeki': {
      const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(-4 - (kind === 'salvage' ? 1 : 0)).reverse().map(c => c.uid);
      const rev = (ctx.ans[kk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const ok = rev.filter(c => kind === 'salvage' ? (isType(c, 'Creature') || isType(c, 'Land')) : isType(c, 'Land'));
      const [pick] = pickCards(api, ':p', me, ok, 0, 1, 'library', `${srcName}: you may ${kind === 'salvage' ? 'put a creature or land card from among them into your hand' : 'put a land card from among them onto the battlefield tapped'}.`);
      once('x', () => {
        P.library = P.library.filter(c => !rev.includes(c));
        if (pick) { if (kind === 'salvage') P.hand.push(pick); else enter0(g, pick, me); }
        for (const c of rev) if (c !== pick) putInGy(g, c, 'library');
        log(g, `${P.name} reveals ${rev.map(nm).join(', ') || 'nothing'}.`);
      });
      break;
    }
    case 'oracle': {
      once('x', () => { const c = P.library.pop(); if (!c) return; if (isType(c, 'Land')) { log(g, `${P.name} reveals ${nm(c)}.`); enter0(g, c, me, false); } else { P.hand.push(c); log(g, `${P.name} reveals ${nm(c)} and puts it into their hand.`); } });
      break;
    }
    case 'ikoria': {
      const x = ctx.item.x ?? findCard(g, ctx.item.sourceUid)?.x ?? 0;
      once('x', () => {
        const cs = searchZones(api, ':s', me, c => isType(c, 'Creature') && !subtypes(def(c)).includes('Human') && cmc(def(c)) <= x, 1, `${srcName}: search your library and/or graveyard for a non-Human creature card with mana value ${x} or less.`, true);
        const fromLib = cs.some(y => y.from === 'library');
        for (const { c } of cs) enter0(g, c, me, false);
        if (fromLib) shuffle(g, P.library);
      });
      break;
    }
    case 'planarGenesis': {
      const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(-4).reverse().map(c => c.uid);
      const top = (ctx.ans[kk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const lands = top.filter(c => isType(c, 'Land'));
      const [land] = pickCards(api, ':l', me, lands, 0, 1, 'library', `${srcName}: you may put a land card from among the top four onto the battlefield tapped.`);
      const [hand] = land ? [] : pickCards(api, ':h', me, top, 1, 1, 'library', `${srcName}: put a card from among them into your hand.`);
      once('x', () => {
        P.library = P.library.filter(c => !top.includes(c));
        if (land) enter0(g, land, me); else if (hand) P.hand.push(hand);
        bottomRandom(g, P.library, top.filter(c => c !== land && c !== hand));
      });
      break;
    }
    case 'fomori': {
      const x = P.battlefield.filter(c => isType(c, 'Artifact')).length;
      const kk = `rev:${key}`;
      if (!(kk in ctx.ans)) ctx.ans[kk] = P.library.slice(-x).reverse().map(c => c.uid);
      const top = (ctx.ans[kk] as number[]).map(u => P.library.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const [pick] = pickCards(api, ':p', me, top, Math.min(1, top.length), Math.min(1, top.length), 'library', `${srcName}: put one of the top ${x} cards into your hand.`);
      once('x', () => { P.library = P.library.filter(c => !top.includes(c)); if (pick) P.hand.push(pick); bottomRandom(g, P.library, top.filter(c => c !== pick)); });
      break;
    }
    case 'aberration': {
      once('x', () => { for (const o of opponents(g, me)) { const rev: Card[] = []; for (;;) { const c = o.library.pop(); if (!c) break; rev.push(c); if (isType(c, 'Land')) break; } for (const c of rev) putInGy(g, c, 'library'); if (rev.length) log(g, `${o.name} reveals ${rev.map(nm).join(', ')} and puts them into their graveyard.`); } });
      break;
    }
    case 'traverse': {
      const x = Math.max(0, ...P.battlefield.filter(c => isType(c, 'Creature')).map(c => power(g, c)));
      once('x', () => { const cs = searchZones(api, ':s', me, c => isType(c, 'Land') && !!def(c).basic, x, `${srcName}: search for up to ${x} basic land cards.`); for (const { c } of cs) enter0(g, c, me); shuffle(g, P.library); });
      break;
    }
    case 'circuitous': {
      once('x', () => {
        let guard = 0;
        for (;;) {
          const cs = searchZones(api, `:s${guard}`, me, c => isType(c, 'Land') && ((!!def(c).basic && subtypes(def(c)).some(s => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].includes(s))) || subtypes(def(c)).includes('Gate')), 1, `${srcName}: search for up to two basic land cards and/or Gate cards (${guard + 1} of 2).`);
          if (!cs.length) break; enter0(g, cs[0].c, me); guard++; if (guard >= 2) break;
        }
        shuffle(g, P.library);
      });
      break;
    }
    case 'grasp': case 'broodlord': {
      const pid = kind === 'grasp' ? (ctx.item.targets ?? []).find(t => t?.player !== undefined)?.player : me;
      if (pid === undefined) break;
      once('x', () => {
        const cs = searchZones(api, ':s', pid, () => true, 1, `${srcName}: search ${kind === 'grasp' ? `${g.players[pid].name}'s` : 'your'} library for a card.`);
        for (const { c } of cs) { P.exile.push(c); c.faceDown = true; c.mayPlay = 1e9; c.playBy = me; c.fdSeen = [me]; log(g, `${P.name} exiles a card face down.`); }
        shuffle(g, g.players[pid].library);
      });
      break;
    }
    case 'zoological': {
      const kk = `m:${key}`; if (!(kk in ctx.ans)) ctx.ans[kk] = milled(g, me, 5).map(c => c.uid);
      const ms = (ctx.ans[kk] as number[]).map(u => P.graveyard.find(c => c.uid === u)).filter((c): c is Card => !!c && isType(c, 'Creature'));
      const [pick] = pickCards(api, ':p', me, ms, Math.min(1, ms.length), Math.min(1, ms.length), 'graveyard', `${srcName}: return a creature card milled this way to your hand.`);
      once('x', () => { if (pick && P.graveyard.includes(pick)) { moveCard(g, pick, 'hand'); log(g, `${P.name} returns ${nm(pick)} to their hand.`); } });
      break;
    }
    case 'wildSurge': {
      const t = tgt(g, ctx); if (!t) break;
      const owner = ctl(t);
      const types = def(t).types.filter(ty => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'].includes(ty));
      once('d', () => { if (findCard(g, t.uid)) destroy(g, t); });
      once('r', () => {
        const q = g.players[owner]; const rev: Card[] = []; let hit: Card | undefined;
        for (;;) { const c = q.library.pop(); if (!c) break; rev.push(c); if (isPermanentCard(def(c)) && def(c).types.some(ty => types.includes(ty))) { hit = c; break; } }
        log(g, `${q.name} reveals ${rev.map(nm).join(', ') || 'nothing'}.`);
        if (hit) enter(g, hit, owner, { tapped: false });
        bottomRandom(g, q.library, rev.filter(c => c !== hit));
      });
      break;
    }
    case 'thrasher': {
      if (!P.hand.length) break;
      if (!yes(api, ':d', me, `${srcName}: discard a card?`)) break;
      const [dc] = pickCards(api, ':dc', me, P.hand, 1, 1, 'hand', `${srcName}: discard a card.`);
      const dk = `disc:${key}`; if (!(dk in ctx.ans)) { ctx.ans[dk] = true; if (dc) { P.hand = P.hand.filter(c => c !== dc); putInGy(g, dc, 'hand'); log(g, `${P.name} discards ${nm(dc)}.`); } }
      const kk = `ex:${key}`;
      if (!(kk in ctx.ans)) { const cs = P.library.splice(Math.max(0, P.library.length - 2), 2).reverse(); for (const c of cs) P.exile.push(c); ctx.ans[kk] = cs.map(c => c.uid); }
      const ex = (ctx.ans[kk] as number[]).map(u => P.exile.find(c => c.uid === u)).filter((c): c is Card => !!c);
      const [pick] = pickCards(api, ':p', me, ex, Math.min(1, ex.length), Math.min(1, ex.length), 'exile', `${srcName}: choose one of the exiled cards. You may play it this turn.`);
      once('x', () => { if (pick) { pick.mayPlay = g.turn; log(g, `${P.name} exiles ${ex.map(nm).join(', ')} and may play ${nm(pick)} this turn.`); } });
      break;
    }
    default: return false;
  }
  void e; void subtypes; void power; void exileCard; void isLandType;
  return true;
}
const DINO = { name: 'Dinosaur', p: 3, t: 1, colors: ['R'], types: ['Creature'], sub: ['Dinosaur'] } as never;
import { enter } from './engine';
function enter0(g: Game, c: Card, pid: number, tapped = true) { enter(g, c, pid, { tapped }); }
function log0(ctx: FrcApi['ctx'], f: () => void) { const k = 'logged'; if (k in ctx.ans) return; ctx.ans[k] = true; f(); }
function gyTypes(g: Game, pid: number): number { const T = new Set(['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery']); const have = new Set<string>(); for (const c of g.players[pid].graveyard) for (const ty of def(c).types) { const t = ty === 'Tribal' ? 'Kindred' : ty; if (T.has(t)) have.add(t); } return have.size; }
