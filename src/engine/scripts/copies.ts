/** Hand-written card scripts and runtime bodies grouped by mechanic: copies (engine cleanup Phase 5a).
 *
 * Pure regrouping of the former batch-named modules (frc, trek, soc, fic, ecc, eoc, fdc, b3, b4, b4d-b4g, p3c, p3d, p4b).
 * Card entries are keyed by card name + exact normalized leftover line, as before, and every runtime kind string is unchanged.
 * Each block destructures the helpers of the module its entries came from (scripts/defs/*), so entry text is unchanged. */
import * as D_scripts from './defs/scripts';
import * as D_trek_scripts from './defs/trek-scripts';
import * as D_soc_leftovers from './defs/soc-leftovers';
import * as D_fic_leftovers from './defs/fic-leftovers';
import * as D_eoc_scripts from './defs/eoc-scripts';
import * as D_b3_scripts from './defs/b3-scripts';
import * as D_b4_scripts from './defs/b4-scripts';
import * as D_b4g_scripts from './defs/b4g-scripts';
import * as D_p4b_scripts from './defs/p4b-scripts';
import * as S_b3_run from './support/b3-run';
import * as S_b4d_run from './support/b4d-run';
import * as S_b4g_run from './support/b4g-run';
import * as S_eoc_run from './support/eoc-run';
import * as S_fdc_run from './support/fdc-run';
import * as S_fic_run from './support/fic-run';
import * as S_soc_leftovers_run from './support/soc-leftovers-run';
import * as S_frc from './support/frc';
import * as S_trek from './support/trek';
import * as S_soc from './support/soc';

export const SCRIPTS_COPIES: Record<string, Record<string, (d: import('../types').CardDef) => void>> = {
  // from scripts (9 cards)
  ...(() => {
  const { S, T, trig, spell, YOUR_CREATURES, OPP_CREATURES, SOLDIER, eachOpp, chapter, ROBOT, SCRIPTS, applyScripts, B4_FIX, exactXTargets } = D_scripts;
  return {
  'Spark Double': { "you may have ~ enter as a copy of a creature or planeswalker you control, except it enters with an additional +1/+1 counter on it if it's a creature, it enters with an additional loyalty counter on it if it's a planeswalker, and it isn't legendary": d => { d.asEnters = [D_scripts.S('cloneSpark')]; } },
  'Chameleon, Master of Disguise': { 'you may have ~ enter as a copy of a creature you control, except his name is ~': d => { d.asEnters = [D_scripts.S('clone')]; } },
  'Mirage Mirror': { '{2}: ~ becomes a copy of target artifact, creature, enchantment, or land until end of turn': d => { (d.abilities ??= []).push({ label: 'Become a copy until end of turn', mana: { generic: 2 }, tslots: [{ who: 'perm', f: { anyType: ['Artifact', 'Creature', 'Enchantment', 'Land'] } }], effects: [D_scripts.S('mirage')] }); } },
  'Ancestral Communion': { 'when you cast ~ while you control your commander, copy ~. you may choose a new target for the copy': d => D_scripts.trig(d, D_scripts.T('castSelf', [D_scripts.S('copySpell')], { ifc: { k: 'ctlCommander' }, label: 'copy this spell' })) },
  'Galvanic Iteration': { 'when you next cast an instant or sorcery spell this turn, copy that spell. you may choose new targets for the copy': d => D_scripts.spell(d, [D_scripts.S('galvanic')]) },
  'Mister Fantastic': { '{r}{g}{w}{u}, {t}: copy target triggered ability you control twice. you may choose new targets for the copies': d => { (d.abilities ??= []).push({ label: 'Copy target triggered ability you control twice', tap: true, mana: { generic: 0, R: 1, G: 1, W: 1, U: 1 }, tslots: [{ who: 'ability', label: 'triggered ability you control' }], effects: [D_scripts.S('copyTrig')] }); } },
  'Venser, Fervent Forger': { 'when ~ enters, choose one —\n• copy target instant or sorcery spell an opponent controls twice. you may choose new targets for the copies.\n• create two tokens that are copies of target permanent an opponent controls. they gain haste. at the beginning of the next end step, sacrifice them': d => D_scripts.trig(d, D_scripts.T('etb', [], { subj: 'self', label: 'choose one', modes: { min: 1, max: 1, list: [
    { label: 'Copy target instant or sorcery spell an opponent controls twice', tslots: [{ who: 'spell', f: { anyType: ['Instant', 'Sorcery'], ctrl: 'opp' } }], effects: [D_scripts.S('venserCopy')] },
    { label: 'Create two hasty token copies of target permanent an opponent controls', tslots: [{ who: 'perm', f: { ctrl: 'opp' } }], effects: [D_scripts.S('venserTok')] },
  ] } })) },
  'Cursed Mirror': { 'as ~ enters, you may have it become a copy of any creature on the battlefield until end of turn, except it has haste': d => { d.asEnters = [...(d.asEnters ?? []), D_scripts.S('cursed')]; } },
  'Zada, Hedron Grinder': { 'whenever you cast an instant or sorcery spell that targets only ~, copy that spell for each other creature you control that the spell could target. each copy targets a different one of those creatures': d => D_scripts.trig(d, D_scripts.T('cast', [D_scripts.S('zada')], { pl: 'you', f: { types: ['Instant', 'Sorcery'] }, label: 'copy that spell for each other creature' })) },
  };
  })(),
  // from trek-scripts (3 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, BORG, KLINGON, TRIBBLE, ART_CREATURE, TY_KW, TREK_SCRIPTS } = D_trek_scripts;
  return {
  'Colossal Clone Master': { 'strange new worlds — you may have ~ enter as a copy of any creature on the battlefield, except it isn\'t legendary and it has "~\'s power and toughness are each equal to the number of differently named lands you control."': d => { d.asEnters = [D_trek_scripts.S('cloneSnw')]; } },
  'Giant Space Amoeba': { "whenever ~ attacks, target creature defending player controls gets -3/-0 until end of turn, then create a token that's a copy of ~": d => D_trek_scripts.trig(d, D_trek_scripts.T('attacks', [{ op: 'pump', who: 't0', n: -3, m: 0 }, { op: 'copyTok', n: 1, who: 'self' }], { subj: 'self', label: 'Weaken a defender and copy itself', tslots: [{ who: 'perm', f: { types: ['Creature'], defP: true }, harm: true }] })) },
  'Shore Leave Planet': { "{4}{u}: ~ becomes a copy of target creature you control until end of turn, except it isn't legendary and it's a robot artifact in addition to its other types": d => D_trek_scripts.abil(d, { label: 'Become a copy until end of turn', mana: { generic: 4, U: 1 }, tslots: [{ who: 'perm', f: D_trek_scripts.YOUR_CREATURES, harm: false }], effects: [D_trek_scripts.S('shoreLeave')] }) },
  };
  })(),
  // from soc-leftovers (4 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, YOUR_CREATURES, INKLING, CAT, PEST, SPAWN, ELEMENTAL, ELEM11, FRACTAL, SPIRIT_RW, BOAR, MYR, ZOMBIE, FOOD, TREASURE, SOC_LEFTOVERS } = D_soc_leftovers;
  return {
  'Mirrorwing Dragon': {
    'whenever a player casts an instant or sorcery spell that targets only ~, that player copies that spell for each other creature they control that the spell could target. each copy targets a different one of those creatures': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('mirrorwing')], { pl: 'any', f: { types: ['Instant', 'Sorcery'] }, label: 'copy for each other creature' })),
  },
  'Rootha, Mercurial Artist': {
    "{2}, return ~ to its owner's hand: copy target instant or sorcery spell you control. you may choose new targets for the copy": d =>
      D_soc_leftovers.abil(d, { label: 'Return to hand: copy an I/S you control', mana: { generic: 2 }, returnSelf: true, tslots: [{ who: 'spell', f: { types: ['Instant', 'Sorcery'], ctrl: 'you' } }], effects: [D_soc_leftovers.S('roothaCopy')] }),
  },
  'Owlin Spiralmancer': {
    'whenever you cast your first spell with {x} in its mana cost each turn, you may copy it. you may choose new targets for the copy': d =>
      D_soc_leftovers.trig(d, D_soc_leftovers.T('cast', [D_soc_leftovers.S('owlinCopy')], { pl: 'you', f: { hasX: true }, nth: { k: 'x', n: 1 }, label: 'maybe copy' })),
  },
  'Altered Ego': {
    'you may have ~ enter as a copy of any creature on the battlefield, except it enters with x additional +1/+1 counters on it': d => { D_soc_leftovers.trig(d, D_soc_leftovers.T('etb', [D_soc_leftovers.S('alteredEgo')], { subj: 'self', label: 'copy with X counters' })); },
  },
  };
  })(),
  // from fic-leftovers (1 cards)
  ...(() => {
  const { C, EQ, SPIRIT, WIZARD, BLACKJACK, FIC_LEFTOVERS } = D_fic_leftovers;
  return {
  "Kimahri, Valiant Guardian": {
    "ronso rage — at the beginning of combat on your turn, put a +1/+1 counter on ~ and tap target creature an opponent controls. then you may have ~ become a copy of that creature, except its name is ~ and it has vigilance and this ability": d => D_fic_leftovers.trig(d, D_fic_leftovers.T('beginCombat', [{ op: 'addC', kind: '+1/+1', n: 1, who: 'self' }, { op: 'tap', who: 't0' }, D_fic_leftovers.S('kimahriCopy')], { pl: 'you', label: 'Ronso Rage', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'opp' }, harm: true }] })),
  },
  };
  })(),
  // from eoc-scripts (2 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, LANDER, BEAST, INSECT, GNOME, ANY, CREATURE, OTHER_CREATURE, ARTIFACT, OTHER_ARTIFACT, PERM, GY_ART, GY_LAND, YOUR_NONLAND_PERM, EOC_SCRIPTS } = D_eoc_scripts;
  return {
  'Phyrexian Metamorph': {
    "you may have ~ enter as a copy of any artifact or creature on the battlefield, except it's an artifact in addition to its other types": d => { d.asEnters = [D_eoc_scripts.S('metamorph')]; },
  },
  'The Mycosynth Gardens': {
    '{x}, {t}: ~ becomes a copy of target nontoken artifact you control with mana value x': d =>
      D_eoc_scripts.abil(d, { label: 'Become a copy of a nontoken artifact', mana: { generic: 0, x: 1 }, tap: true, tslots: [{ who: 'perm', f: { types: ['Artifact'], nontoken: true, ctrl: 'you' } }], effects: [D_eoc_scripts.S('mycosynth')] }),
  },
  };
  })(),
  // from b3-scripts (5 cards)
  ...(() => {
  const { S, T, trig, spell, abil, st, mana, many, cost, TREASURE, YOUR_CREATURES, LANDFALL, STAGE_COPY, B3_SCRIPTS } = D_b3_scripts;
  return {
  'Return the Favor': {
    'spree': d => { d.spree = true; },
    '+ {1} — change the target of target spell or ability with a single target': () => {},
    '+ {1} — copy target instant spell, sorcery spell, activated ability, or triggered ability. you may choose new targets for the copy': d => {
      d.tierCosts = [D_b3_scripts.cost(1), D_b3_scripts.cost(1)];
      d.spell = { effects: [], modes: { min: 1, max: 2, list: [
        { label: '+ {1} — Copy target instant or sorcery spell, activated ability, or triggered ability', tslots: [{ who: 'stack', f: { anyType: ['Instant', 'Sorcery'] } }], effects: [D_b3_scripts.S('rtfCopy')] },
        { label: '+ {1} — Change the target of target spell or ability with a single target', tslots: [{ who: 'stack', single: true }], effects: [{ op: 'retarget' }] },
      ] } };
    },
  },
  "Thespian's Stage": {
    '{2}, {t}: ~ becomes a copy of target land, except it has this ability': d => D_b3_scripts.abil(d, D_b3_scripts.STAGE_COPY),
  },
  'Strionic Resonator': {
    '{2}, {t}: copy target triggered ability you control. you may choose new targets for the copy': d =>
      D_b3_scripts.abil(d, { label: 'Copy target triggered ability you control', mana: D_b3_scripts.cost(2), tap: true, tslots: [{ who: 'ability', ctrlYou: true } as D_b3_scripts.TSlot], effects: [D_b3_scripts.S('strionic')] }),
  },
  'Mechanized Production': {
    "at the beginning of your upkeep, create a token that's a copy of enchanted artifact. then if you control eight or more artifacts with the same name as one another, you win the game": d =>
      D_b3_scripts.trig(d, D_b3_scripts.T('upkeep', [D_b3_scripts.S('mechanized')], { pl: 'you', label: 'copy enchanted artifact; maybe win' })),
  },
  'Chain of Vapor': {
    "return target nonland permanent to its owner's hand. then that permanent's controller may sacrifice a land. if the player does, they may copy ~ and may choose a new target for that copy": d =>
      D_b3_scripts.spell(d, [D_b3_scripts.S('chainOfVapor')], [{ who: 'perm', f: { notTypes: ['Land'] }, harm: true }]),
  },
  };
  })(),
  // from b4-scripts (5 cards)
  ...(() => {
  const { S, T, trig, abil, st, cost, modal, mode, SPAWN, SCION, KOMA_COIL, SQUIRREL, THOPTER, FOOD, KRAKEN, spell, spellT, YOUR_CREATURES, B4_SCRIPTS, D, YOUR_CREATURE_T, B4D_SCRIPTS } = D_b4_scripts;
  return {
  'Thousand-Year Storm': {
    "whenever you cast an instant or sorcery spell, copy it for each other instant and sorcery spell you've cast before it this turn. you may choose new targets for the copies": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('cast', [D_b4_scripts.D('tys')], { pl: 'you', f: { anyType: ['Instant', 'Sorcery'] }, label: 'copy it for each other instant and sorcery cast before it this turn' })),
  },
  'Rings of Brighthearth': {
    "whenever you activate an ability, if it isn't a mana ability, you may pay {2}. if you do, copy that ability. you may choose new targets for the copy": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('activate', [D_b4_scripts.D('rings')], { pl: 'you', label: 'you may pay {2} to copy that ability' })),
  },
  "Illusionist's Bracers": {
    "whenever an ability of equipped creature is activated, if it isn't a mana ability, copy that ability. you may choose new targets for the copy": d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('activate', [D_b4_scripts.D('bracers')], { subj: 'attached', label: 'copy that ability' })),
  },
  'Jin-Gitaxias, Progress Tyrant': {
    'whenever you cast an artifact, instant, or sorcery spell, copy that spell. you may choose new targets for the copy. this ability triggers only once each turn': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('cast', [D_b4_scripts.D('jinCopy')], { pl: 'you', f: { anyType: ['Artifact', 'Instant', 'Sorcery'] }, once: true, label: 'copy that spell' })),
    'whenever an opponent casts an artifact, instant, or sorcery spell, counter that spell. this ability triggers only once each turn': d =>
      D_b4_scripts.trig(d, D_b4_scripts.T('cast', [D_b4_scripts.D('jinCounter')], { pl: 'opp', f: { anyType: ['Artifact', 'Instant', 'Sorcery'] }, once: true, label: 'counter that spell' })),
  },
  'Lithoform Engine': {
    '{2}, {t}: copy target activated or triggered ability you control. you may choose new targets for the copy': d =>
      D_b4_scripts.abil(d, { label: 'Copy target activated or triggered ability you control', mana: D_b4_scripts.cost(2), tap: true, tslots: [{ who: 'ability', f: { ctrl: 'you' }, harm: false }], effects: [D_b4_scripts.D('copyAbil')] }),
    '{4}, {t}: copy target permanent spell you control': d =>
      D_b4_scripts.abil(d, { label: 'Copy target permanent spell you control', mana: D_b4_scripts.cost(4), tap: true, tslots: [{ who: 'spell', f: { ctrl: 'you', permanent: true } as never, harm: false }], effects: [D_b4_scripts.D('copyPermSpell')] }),
  },
  };
  })(),
  // from b4g-scripts (2 cards)
  ...(() => {
  const { E, T, trig, abil, st, spell, cost, CREATURE, PLAYER, sword, B4G_SCRIPTS } = D_b4g_scripts;
  return {
  "Wedding Ring": {
    "when ~ enters, if it was cast, target opponent creates a token that's a copy of it": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('wedEtb')], { subj: 'self', label: 'target opponent creates a copy', tslots: [{ who: 'opp' }] })),
    "whenever an opponent who controls an artifact named ~ draws a card during their turn, you draw a card": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('drawCard', [D_b4g_scripts.E('wedDraw')], { pl: 'opp', label: 'you draw a card' })),
    "whenever an opponent who controls an artifact named ~ gains life during their turn, you gain that much life": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('gainLife', [D_b4g_scripts.E('wedLife')], { pl: 'opp', label: 'you gain that much life' })),
  },
  "Venser, Shaper Savant": {
    "when ~ enters, return target spell or permanent to its owner's hand": d => D_b4g_scripts.trig(d, D_b4g_scripts.T('etb', [D_b4g_scripts.E('venser')], { subj: 'self', label: 'return target spell or permanent', tslots: [{ who: 'spellOrPerm' }] })),
  },
  };
  })(),
  // from p4b-scripts (2 cards)
  ...(() => {
  const { S, P4B_SCRIPTS, NL, airbendTrig, MORE, manyAir, ALLY, MORE2 } = D_p4b_scripts;
  return {
  'Airbending Lesson': { 'airbend target nonland permanent': d => { d.spell = { ...(d.spell ?? { effects: [] }), effects: [D_p4b_scripts.S('airbendTargets'), ...(d.spell?.effects ?? [])], tslots: [{ who: 'perm', f: D_p4b_scripts.NL }] }; } },
  'Whirlwind Technique': { 'airbend up to two target creatures': d => { d.spell = { ...(d.spell ?? { effects: [] }), effects: [...(d.spell?.effects ?? []), D_p4b_scripts.S('airbendTargets')], tslots: [...(d.spell?.tslots ?? []), { who: 'perm', f: { types: ['Creature'] }, opt: true }, { who: 'perm', f: { types: ['Creature'] }, opt: true, distinct: true }] }; } },
  };
  })(),
};

export function h_b3_run_rtfCopy(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const sid = ctx.item.targets?.[0]?.stack; const orig = g.stack.find(s => s.id === sid);
      if (!orig) return true;
      once('x', () => {
        S_b3_run.copyStackEvent(g, orig, { controller: me, copies: [undefined], token: 'none', ctx, key });
        S_b3_run.log(g, `${P.name} copies ${orig.label}.`);
      });
      if (orig.card) S_b3_run.applyCopyPlus(g, orig, { controller: me, token: 'none', ctx, key });
      return true; }
}

export function h_b3_run_strionic(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const sid = ctx.item.targets?.[0]?.stack; const orig = g.stack.find(s => s.id === sid && s.kind === 'trigger' && s.controller === me);
      if (!orig) return true;
      once('x', () => { S_b3_run.putStackCopy(g, orig); S_b3_run.log(g, `${P.name} copies "${orig.label}".`); });
      return true; }
}

export function h_b3_run_mechanized(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); const host = src?.attachedTo !== undefined ? S_b3_run.findCard(g, src.attachedTo) : undefined;
      once('x', () => {
        if (host) S_b3_run.tokenCopy(g, me, host);
        const counts = new Map<string, number>();
        for (const c of P.battlefield) if (S_b3_run.isType(c, 'Artifact')) counts.set(S_b3_run.nm(c), (counts.get(S_b3_run.nm(c)) ?? 0) + 1);
        if ([...counts.values()].some(n => n >= 8)) S_b3_run.winGame(g, me);
      });
      return true; }
}

export function h_b3_run_chainOfVapor(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const c = S_b3_run.tgt(g, ctx); if (!c) return true;
      const who = S_b3_run.ctl(c);
      once('b', () => { if (S_b3_run.findCard(g, c.uid)) { S_b3_run.moveCard(g, c, 'hand'); S_b3_run.log(g, `${S_b3_run.nm(c)} returns to its owner's hand.`); } });
      const q = g.players[who]; const lands = q.battlefield.filter(x => S_b3_run.isType(x, 'Land'));
      if (!lands.length || q.lost) return true;
      if (!S_b3_run.yes(api, ':sac', who, `${srcName}: sacrifice a land to copy ${srcName}?`)) return true;
      const pick = S_b3_run.pickCards(api, ':l', who, lands, 1, 1, 'battlefield', `${srcName}: sacrifice a land.`);
      once('s', () => { if (pick[0] && S_b3_run.findCard(g, pick[0].uid)) S_b3_run.sacrifice(g, pick[0]); ctx.ans['sacked'] = !!pick[0]; });
      if (!ctx.ans['sacked']) return true;
      if (!S_b3_run.yes(api, ':copy', who, `${srcName}: copy ${srcName}?`)) return true;
      const self = ctx.item.card; if (!self) return true;
      S_b3_run.castCardCopyAs(api, 'cov', who, self);
      return true; }
}

export function h_b3_run_stageCopy(api: S_b3_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  void e;
  void ask;
{
      const src = S_b3_run.srcOf(g, ctx); const t = S_b3_run.tgt(g, ctx);
      once('x', () => { if (src && t && S_b3_run.findCard(g, t.uid)) S_b3_run.becomeCopy(g, src, t, { abil: [S_b3_run.STAGE_ABILITY] }); });
      return true; }
}

export function h_b4d_run_tys(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const orig = S_b4d_run.evSpell(g, ctx); if (!orig) return true;
      const n = Math.max(0, (((ctx.item.event?.nth as { ins?: number } | undefined)?.ins) ?? 1) - 1);
      for (let i = 0; i < n; i++) S_b4d_run.copyStackItem(g, api, orig, `:${i}`, true);
      if (n > 0) S_b4d_run.applyCopyPlus(g, orig, { controller: me, ctx, key });
      return true;
    }
}

export function h_b4d_run_jinCopy(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{ const orig = S_b4d_run.evSpell(g, ctx); if (orig) { S_b4d_run.copyStackItem(g, api, orig, '', true); S_b4d_run.applyCopyPlus(g, orig, { controller: me, ctx, key }); } return true; }
}

export function h_b4d_run_jinCounter(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      once('x', () => { const sc = ctx.item.evCard; const it = sc ? g.stack.find(s => s.kind === 'spell' && s.card?.uid === sc.uid) : undefined; if (!it || !it.card) return; g.stack = g.stack.filter(s => s !== it); S_b4d_run.putInGy(g, it.card, 'stack', it.controller); S_b4d_run.log(g, `${srcName} counters ${S_b4d_run.nm(it.card)}.`); });
      return true;
    }
}

export function h_b4d_run_rings_bracers(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{
      const ev = ctx.item.event; if (!ev || ev.kind === 'manaAb' || ev.amount === undefined) return true;
      if (ev.player !== me) return true;
      if (kind === 'rings') {
        if (!S_b4d_run.planPayment(P, { generic: 2 })) return true;
        if (!S_b4d_run.yes(api, ':pay', me, `${srcName}: pay {2} to copy that ability?`)) return true;
        const pk = `paid:${key}`; if (!(pk in ctx.ans)) ctx.ans[pk] = S_b4d_run.pay(g, P, { generic: 2 }); if (!ctx.ans[pk]) return true;
      }
      const orig = g.stack.find(s => s.id === ev.amount) ?? S_b4d_run.activatedAbilities.get(g)?.get(ev.amount);
      if (orig) S_b4d_run.copyStackItem(g, api, orig, '', true);
      return true;
    }
}

export function h_b4d_run_copyAbil(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{ const t = S_b4d_run.stackTarget(g, ctx); if (t && t.kind !== 'spell' && t.controller === me) S_b4d_run.copyStackItem(g, api, t, '', true); return true; }
}

export function h_b4d_run_copySpellIS_copyPermSpell(api: S_b4d_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once } = api;
  const src = S_b4d_run.findCard(g, ctx.item.sourceUid);
{ const t = S_b4d_run.stackTarget(g, ctx); if (t && t.kind === 'spell' && t.controller === me && (kind === 'copySpellIS' || (!!t.card && S_b4d_run.isPermanentCard(S_b4d_run.def(t.card))))) { S_b4d_run.copyStackItem(g, api, t, '', kind === 'copySpellIS'); S_b4d_run.applyCopyPlus(g, t, { controller: me, ctx, key }); } return true; }
}

export // Wedding Ring
function h_b4g_run_wedEtb(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const s = S_b4g_run.src(api); if (!s || !s.wasCast) return true;
      const opps = S_b4g_run.opponents(g, me); if (!opps.length) return true;
      const t = S_b4g_run.tgtPlayer(api); const to = t !== undefined && t !== me ? t : opps[0].id;
      once('x', () => { S_b4g_run.copyToken(g, to, s); S_b4g_run.log(g, `${S_b4g_run.pname(g, to)} creates a token that's a copy of ${S_b4g_run.nm(s)}.`); });
      return true;
    }
}

export function h_b4g_run_wedDraw(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const who = item.event?.player; if (who === undefined || who === me || g.active !== who) return true;
      if (!S_b4g_run.bf(g, who).some(c => S_b4g_run.def(c).name === 'Wedding Ring')) return true;
      once('x', () => S_b4g_run.draw(g, me, 1));
      return true;
    }
}

export function h_b4g_run_wedLife(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      const who = item.event?.player; if (who === undefined || who === me || g.active !== who) return true;
      if (!S_b4g_run.bf(g, who).some(c => S_b4g_run.def(c).name === 'Wedding Ring')) return true;
      once('x', () => S_b4g_run.gainLife(g, me, item.event?.amount ?? 0));
      return true;
    }
}

export // Venser
function h_b4g_run_venser(api: S_b4g_run.FrcApi, kind: string): boolean {
  const { g, ctx, me, P, srcName, once } = api;
  const item = ctx.item;
{
      once('x', () => {
        const t = S_b4g_run.tgt(api); if (!t) return;
        if (t.stack !== undefined) { const it = g.stack.find(x => x.id === t.stack); if (!it) return; g.stack = g.stack.filter(x => x !== it); if (it.kind === 'spell' && it.card && !it.card.isCopy) { g.players[it.card.owner].hand.push(it.card); S_b4g_run.log(g, `${it.label} returns to its owner's hand.`); } else S_b4g_run.log(g, `${it.label} is removed from the stack.`); }
        else if (t.card !== undefined) { const c = S_b4g_run.findCard(g, t.card); if (c) { S_b4g_run.moveCard(g, c, 'hand'); S_b4g_run.log(g, `${S_b4g_run.nm(c)} returns to its owner's hand.`); } }
      });
      return true;
    }
}

export function h_eoc_run_metamorph(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const s = ctx.item.card; if (!s || s.origId) return true;
      const cands = S_eoc_run.allBf(g).filter(c => (S_eoc_run.isType(c, 'Artifact') || S_eoc_run.isType(c, 'Creature')) && c.uid !== s.uid);
      if (!cands.length) return true;
      if (!ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: have it enter as a copy of an artifact or creature?` })) return true;
      const u = cands.length === 1 ? cands[0].uid : ask<number[]>(key + ':c', { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'battlefield', text: `${srcName}: copy which artifact or creature?` })[0];
      const t = cands.find(x => x.uid === u) ?? cands[0];
      const base = S_eoc_run.CARDS[t.origId ?? t.id] ?? S_eoc_run.def(t);
      const id = `${base.id}#meta${s.uid}`;
      const types = [...new Set([...base.types, 'Artifact'])];
      S_eoc_run.CARDS[id] = { ...base, id, types };
      s.origId = s.id; s.id = id;
      S_eoc_run.log(g, `${srcName} enters as a copy of ${S_eoc_run.nm(t)}, except it's an artifact.`);
      return true;
    }
}

export function h_eoc_run_mycosynth(api: S_eoc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      const t = S_eoc_run.tgt(g, ctx); const s = S_eoc_run.srcOf(g, ctx);
      if (!t || !s) return true;
      if (S_eoc_run.cmc(S_eoc_run.def(t)) !== (ctx.item.x ?? 0)) return true;
      const base = S_eoc_run.CARDS[t.origId ?? t.id] ?? S_eoc_run.def(t);
      const id = `${base.id}#myc${s.uid}`;
      S_eoc_run.CARDS[id] = { ...base, id };
      s.origId = s.id; s.id = id;
      S_eoc_run.layer(g);
      S_eoc_run.log(g, `${S_eoc_run.nm(s)} becomes a copy of ${base.name}.`);
      return true;
    }
}

export function h_fdc_run_rings(api: S_fdc_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
{
      once('x', () => {
        const srcUid = ctx.item.sourceUid;
        for (const t of ctx.item.targets ?? []) {
          const c = t?.card !== undefined ? S_fdc_run.findCard(g, t.card) : undefined;
          if (!c) continue;
          S_fdc_run.exileCard(g, c);
          if (S_fdc_run.locate(g, c.uid)?.zone === 'exile') {
            (g.oRing ??= []).push({ uid: c.uid, src: srcUid });
            S_fdc_run.log(g, `${S_fdc_run.nm(c)} is exiled until its captor leaves the battlefield.`);
          }
        }
      });
      return true;
    }
}

export function h_fic_run_kimahriCopy(api: S_fic_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_fic_run.srcCard(g, ctx);
  const n = typeof e.n === 'number' ? e.n : 0;
{
      const t = S_fic_run.tgt(g, ctx);
      const yes = t && ask<boolean>(key, { pid: me, kind: 'may', text: `Have ${srcName} become a copy of ${S_fic_run.nm(t!)} (name stays Kimahri, has vigilance and this ability)?` });
      if (yes && t && src) once('ki', () => { S_fic_run.becomeCopy(g, src, t, { name: S_fic_run.def(src).name }); (src as S_fic_run.Card & { pkw?: string[] }).pkw = [...((src as S_fic_run.Card & { pkw?: string[] }).pkw ?? []), 'vigilance']; S_fic_run.log(g, `${srcName} becomes a copy of ${S_fic_run.nm(t)}.`); });
      return true;
    }
}

export function h_soc_leftovers_run_mirrorwing(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); if (!ev || !src) return true;
      const item = g.stack.find(s => s.card?.uid === ev.uid);
      const only = item?.targets?.filter(Boolean).length === 1 && item.targets.some(t => t?.card === src.uid);
      if (!only) return true;
      const ctl = item!.controller;
      const others = g.players[ctl].battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') && c.uid !== src.uid);
      once('mw', () => { for (const _o of others) S_soc_leftovers_run.copySpell(g, api, ev.uid, ctl, false); });
      if (others.length) S_soc_leftovers_run.twinPlus(g, api.ctx, ev.uid, ctl);
      return true;
    }
}

export function h_soc_leftovers_run_roothaCopy(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const t = S_soc_leftovers_run.tgt(g, ctx) ?? S_soc_leftovers_run.evC(ctx);
      if (t) { S_soc_leftovers_run.copySpell(g, api, t.uid, me); S_soc_leftovers_run.twinPlus(g, api.ctx, t.uid, me); }
      return true;
    }
}

export function h_soc_leftovers_run_owlinCopy(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      const ev = S_soc_leftovers_run.evC(ctx); if (!ev) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Copy that spell?' });
      if (yes) { S_soc_leftovers_run.copySpell(g, api, ev.uid, me); S_soc_leftovers_run.twinPlus(g, api.ctx, ev.uid, me); }
      return true;
    }
}

export function h_soc_leftovers_run_alteredEgo(api: S_soc_leftovers_run.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc_leftovers_run.srcCard(g, ctx);
{
      if (!src) return true;
      once('ae', () => {
        const cr = g.players.flatMap(q => q.battlefield.filter(c => S_soc_leftovers_run.isType(c, 'Creature') && c !== src));
        if (!cr.length) return;
        const yes = ask<boolean>(key, { pid: me, kind: 'may', text: 'Have Altered Ego enter as a copy of a creature?' });
        if (!yes) return;
        const a = ask<number[]>(key + ':c', { pid: me, kind: 'pick', cards: cr, min: 1, max: 1, zone: 'battlefield', text: 'Choose a creature to copy.' });
        const t = cr.find(c => a.includes(c.uid));
        if (t) { S_soc_leftovers_run.becomeCopy(g, src, t); const x = S_soc_leftovers_run.evX(ctx); if (x) S_soc_leftovers_run.addCounters(g, src, '+1/+1', x); }
      });
      return true;
    }
}

export function h_frc_venserCopy(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const orig = g.stack.find(s => s.id === tgt()?.stack && s.kind === 'spell' && s.card); if (!orig?.card) return true;
      const slots = orig.tslots ?? []; const ts0 = orig.targets ?? (orig.target ? [orig.target] : []);
      const change = ts0.some(t => t?.card !== undefined) && ask<boolean>(key + 'm', { pid: me, kind: 'may', text: `${srcName}: choose new targets for the copies of ${S_frc.def(orig.card).name}?` });
      for (let i = 0; i < 2; i++) {
        const nts = !change ? ts0 : ts0.map((t, j) => {
          if (!t?.card || !slots[j]) return t;
          const cands = S_frc.legalTargets(g, me, slots[j]).map(x => x.card !== undefined ? S_frc.locate(g, x.card)?.c : undefined).filter((c): c is S_frc.Card => !!c);
          if (cands.length <= 1) return t;
          const u = ask<number[]>(`${key}:${i}:${j}`, { pid: me, kind: 'pick', cards: cands, min: 1, max: 1, zone: 'any', text: `Choose a target for copy ${i + 1} of ${S_frc.def(orig.card!).name}.` });
          return { card: u[0] } as S_frc.Target;
        });
        once(`c${i}`, () => { S_frc.putStackCopy(g, orig, { controller: me, targets: nts }); S_frc.log(g, `${P.name} copies ${S_frc.def(orig.card!).name}.`); });
      }
      S_frc.applyCopyPlus(g, orig, { controller: me, ctx, key });
      return true;
    }
}

export function h_frc_venserTok(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const t = tgt()?.card !== undefined ? S_frc.findCard(g, tgt()!.card!) : undefined; if (!t) return true;
      const n = 2;
      once('c', () => { for (let i = 0; i < n; i++) { const c = S_frc.createToken(g, me, S_frc.CARDS[t.origId ?? t.id] ? t.origId ?? t.id : t.id); c.kw = [...(c.kw ?? []), 'haste']; c.sick = false; S_frc.delayEnd(g, ctx, `sacrifice the token copy of ${S_frc.def(t).name}`, [{ op: 'sacUid', who: `uid:${c.uid}` }]); } S_frc.log(g, `${P.name} creates ${n} hasty token copies of ${S_frc.def(t).name}.`); });
      return true;
    }
}

export function h_frc_cursed(a: S_frc.FrcApi, kind: string): boolean {
  const { g, ctx, e, key, me, P, srcName, once, ask } = a;
  const tgt = () => (ctx.item.targets ?? []).find(x => x && (x.card !== undefined || x.player !== undefined || x.stack !== undefined));
{
      const s = ctx.item.card; if (!s || s.origId) return true;
      const cands = g.players.flatMap(p => p.battlefield).filter(c => c !== s && S_frc.isType(c, 'Creature')); if (!cands.length) return true;
      const u = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: you may have it become a copy of a creature until end of turn. It has haste.` });
      const t = cands.find(c => c.uid === u[0]); if (!t) return true;
      once('c', () => { S_frc.becomeCopy(g, s, t, { eot: true }); const d = S_frc.CARDS[s.id]; if (d) d.keywords = [...new Set([...(d.keywords ?? []), 'haste'])]; });
      return true;
    }
}

export function h_trek_cloneSnw(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const s = ctx.item.card; if (!s || s.origId) return true;
      const cands = g.players.flatMap(p => p.battlefield.filter(c => c !== s && S_trek.isType(c, 'Creature')));
      if (!cands.length) return true;
      const a = ask<number[]>(key, { pid: me, kind: 'pick', cards: cands, min: 0, max: 1, zone: 'battlefield', text: `${srcName}: you may have it enter as a copy of any creature on the battlefield.` });
      const t = cands.find(c => c.uid === a[0]); if (!t) return true;
      once('x', () => { S_trek.becomeCopy(g, s, t, { nonlegendary: true }); s.snwPt = true; S_trek.log(g, `${S_trek.nm(s)}'s power and toughness are each equal to the number of differently named lands you control.`); });
      return true;
    }
}

export function h_trek_shoreLeave(api: S_trek.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_trek.srcCard(g, ctx);
{
      const s = src; const t = S_trek.tCard(g, ctx, 0); if (!s || !t) return true;
      once('x', () => { S_trek.becomeCopy(g, s, t, { nonlegendary: true, eot: true, addTypes: ['Artifact'], addSub: ['Robot'] }); });
      return true;
    }
}

export function h_soc_demonstrate(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const spell = ctx.item.evCard ?? ctx.item.card ?? src;
      if (!spell) return true;
      const yes = ask<boolean>(key, { pid: me, kind: 'may', text: `${srcName}: copy this spell? (Demonstrate)` });
      if (yes) {
        S_soc.copyStackSpell(g, ctx, api, spell.uid, me); S_soc.twinPlus(g, ctx, 'dem', spell.uid, me);
        const opp = g.players.find(q => q.id !== me && !q.lost);
        if (opp) {
          const oy = ask<boolean>(key + ':opp', { pid: opp.id, kind: 'may', text: `${srcName}: copy that spell? (Demonstrate)` });
          if (oy) { S_soc.copyStackSpell(g, ctx, api, spell.uid, opp.id); S_soc.twinPlus(g, ctx, 'demOpp', spell.uid, opp.id); }
        }
      }
      return true;
    }
}

export function h_soc_gravestorm(api: S_soc.FrcApi, kind: string): boolean {
  if (!kind) return false;
  const { g, ctx, e, key, me, P, srcName, once, ask } = api;
  const src = S_soc.srcCard(g, ctx);
{
      const n = g.gyPermT === g.turn ? (g.gyPerm ?? 0) : 0;
      const spell = ctx.item.evCard ?? ctx.item.card ?? src;
      if (!spell || n <= 0) return true;
      once('gs', () => { for (let i = 0; i < n; i++) S_soc.copyStackSpell(g, ctx, api, spell.uid, me); });
      S_soc.twinPlus(g, ctx, 'gs', spell.uid, me);
      return true;
    }
}

// Phase 5a: register this module's runtime bodies with their origin dispatch tables (see ./support/handlers.ts).
import { registerHandlers } from './support/handlers';
registerHandlers('b3-run', {
  "rtfCopy": h_b3_run_rtfCopy,
  "strionic": h_b3_run_strionic,
  "mechanized": h_b3_run_mechanized,
  "chainOfVapor": h_b3_run_chainOfVapor,
  "stageCopy": h_b3_run_stageCopy,
});
registerHandlers('b4d-run', {
  "tys": h_b4d_run_tys,
  "jinCopy": h_b4d_run_jinCopy,
  "jinCounter": h_b4d_run_jinCounter,
  "rings": h_b4d_run_rings_bracers,
  "bracers": h_b4d_run_rings_bracers,
  "copyAbil": h_b4d_run_copyAbil,
  "copySpellIS": h_b4d_run_copySpellIS_copyPermSpell,
  "copyPermSpell": h_b4d_run_copySpellIS_copyPermSpell,
});
registerHandlers('b4g-run', {
  "wedEtb": h_b4g_run_wedEtb,
  "wedDraw": h_b4g_run_wedDraw,
  "wedLife": h_b4g_run_wedLife,
  "venser": h_b4g_run_venser,
});
registerHandlers('eoc-run', {
  "metamorph": h_eoc_run_metamorph,
  "mycosynth": h_eoc_run_mycosynth,
});
registerHandlers('fdc-run', {
  "rings": h_fdc_run_rings,
});
registerHandlers('fic-run', {
  "kimahriCopy": h_fic_run_kimahriCopy,
});
registerHandlers('soc-leftovers-run', {
  "mirrorwing": h_soc_leftovers_run_mirrorwing,
  "roothaCopy": h_soc_leftovers_run_roothaCopy,
  "owlinCopy": h_soc_leftovers_run_owlinCopy,
  "alteredEgo": h_soc_leftovers_run_alteredEgo,
});
registerHandlers('frc', {
  "venserCopy": h_frc_venserCopy,
  "venserTok": h_frc_venserTok,
  "cursed": h_frc_cursed,
});
registerHandlers('trek', {
  "cloneSnw": h_trek_cloneSnw,
  "shoreLeave": h_trek_shoreLeave,
});
registerHandlers('soc', {
  "demonstrate": h_soc_demonstrate,
  "gravestorm": h_soc_gravestorm,
});
