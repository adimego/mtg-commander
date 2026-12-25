import { ImportDialog } from './ImportDialog';
import { loadPrecons, isOfficialPrecon, groupOfficialPrecons, type Precon } from './import/precons';
import { compileScry } from './import/classify';
import type { ScryCard } from './import/scryfall';
import * as decks from './import/deck';
import { createPortal } from 'react-dom';
import { DragEvent, type ReactElement, useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { p3aDefilerMax, p3aLifePipChoices, p3aPitchCands, p2dAvailModes, foretoldSrc, exileConvoke, exileHiddenFrom } from './engine/engine';
import type { Filter } from './engine/types';
import { backCastable, flipFace, frontFace, fusedDef, canForetell, foretell, canNinjutsu, ninjutsu, sneakRets, emblemsOf, teamworkPick, modesMax, spellSlotsGift, spellSlotsCast, sorceryTiming, Game, Card, CardDef, Target, TargetSpec, StackItem, Cost, newGame, layer, startGame, mulligan, def, isType, isTypeOrSub, hasKw, power, toughness, costOf, canCast, canPlayLand, castSpell, playLand, validTarget, canAttack, declareAttackers, declareBlockers, attackers, canBlock, opponents, findCard, locate, COLORS, STEPS, DECKS, CARDS, manaAvailable, pass, activate, canActivate, chooseTriggerTargets, describeTarget, validSlot, spellSlots, abilitySlots, trigSlots, answerDecision, maxX, modeRange, castZone, tapForMana, ctr, costText, defenders, isCommander, blockReason, menaceShort, registerCards, omniOn, topLook, topCastable, faceCommanders, visibleSpell, log, checkState, abilitiesOf, canUnlockDoor, unlockDoor, spellReplicate , evokeCost, wardBlightAmounts, payBlight, crewCands, broodshipCastOk, broodshipLandCands, manaSources, planPayment} from './engine/engine';
import { AI_RANDOM, buildAiPool, normalizeAiPicks, resolveAiDecks } from './setup/aiDecks';
import { AttackDock, BlockDock, GlanceBoard, commanderCastInfo } from './Duo';
import { StatusChips } from './StatusChips';
import { sfx, soundOn, setSoundOn } from './sfx';
import { CoachHint, nextHint, dismissHint, hintsBlocked, type HintId } from './CoachHints';
import { needsBack, type BoardViews } from './setup/views';
import { FaceDownBack, DecisionDialog, KickerDialog, GiftDialog, WarpDialog, AltCostDialog, TeamworkDialog, XDialog, ModesDialog, BlightCostDialog, WardBlightDialog, StationDialog, BroodshipDialog, PayManaDialog, PitchCostDialog, CountChoiceDialog, DiscardCostDialog, setP3cChooserLabel, BestowDialog } from './Dialogs';
import type { TSlot, Modes } from './engine/types';
import { tick, waitingForHuman, shouldAutoPass, PassOpts } from './engine/controller';
import { groupTiles, stackCaption, crowdedCardWidth, pickFromStack, type Tile } from './stacks';
import { landChipActor, landChipClickAction, landHasNonManaAbility, landTypeLabel, landActivateLabel } from './ui/landRow';

const HUMAN = 0;
const PCOLORS = ['#4fc3f7', '#ef5350', '#ffb300', '#66bb6a'];
export const costStr = (c: Cost) => `${c.generic ? `{${c.generic}}` : ''}${COLORS.map(k => `{${k}}`.repeat(c[k] || 0)).join('')}` || '{0}';
const STEP_LABEL: Record<string, string> = { untap: 'Untap', upkeep: 'Upkeep', draw: 'Draw', main1: 'Main 1', beginCombat: 'Begin combat', attackers: 'Attack', blockers: 'Block', firstStrike: 'First strike', damage: 'Damage', endCombat: 'End combat', main2: 'Main 2', end: 'End', cleanup: 'Cleanup' };
const PHASE_SHORT: Record<string, string> = { upkeep: 'Upkeep', draw: 'Draw', main1: 'Main', beginCombat: 'Combat', attackers: 'Attack', blockers: 'Block', damage: 'Damage', endCombat: 'End', main2: 'Main 2', end: 'End' };
const SHOWN_STEPS = STEPS.filter(s => s !== 'untap' && s !== 'cleanup' && s !== 'firstStrike');
const youGrammar = (t: string) => t.replace(/^You's/, 'Your').replace(/You's/g, 'your').replace(/^You (plays|casts|mulligans|loses|gains|discards|wins|activates|sacrifices)/, (_, v: string) => 'You ' + (v === 'mulligans' ? 'mulligan' : v.endsWith('es') && v !== 'loses' && v !== 'sacrifices' && v !== 'activates' ? v.slice(0, -2) : v.slice(0, -1))).replace(/to You\./g, 'to you.').replace(/attacks You\./g, 'attacks you.').replace(/under You's/g, 'under your');
const poss = (g: Game, pid: number) => (pid === HUMAN ? 'your' : `${g.players[pid].name}'s`);
const KW_HELP: Record<string, string> = {
  flying: 'Can only be blocked by creatures with flying or reach.', reach: 'Can block creatures with flying.', trample: 'Combat damage beyond what is lethal to its blockers is dealt to the player.',
  haste: 'Can attack and use {T} abilities the turn it comes under your control.', vigilance: "Attacking doesn't cause it to tap.", lifelink: 'Damage dealt by it also causes you to gain that much life.',
  deathtouch: 'Any amount of damage it deals to a creature is enough to destroy it.', 'first strike': 'Deals combat damage before creatures without first strike.', 'double strike': 'Deals both first-strike and regular combat damage.',
  menace: "Can't be blocked except by two or more creatures.", defender: "Can't attack.", flash: 'You may cast it any time you could cast an instant.', hexproof: "Can't be the target of spells or abilities your opponents control.", prowess: 'Whenever you cast a noncreature spell, it gets +1/+1 until end of turn.',
};
type AbLike = { tap?: boolean; untap?: boolean; mana?: Cost; sac?: boolean; loyalty?: number; loyX?: boolean; sacF?: { n: number }; discard?: number; life?: number; remC?: { kind: string; n: number }; exileGy?: { n: number; self?: boolean }; tapF?: { n: number } };
const abCost = (a: AbLike) => [a.loyalty !== undefined ? (a.loyX ? '−X' : `${a.loyalty > 0 ? '+' : a.loyalty === 0 ? '±' : '−'}${Math.abs(a.loyalty)}`) : '', a.mana ? costText(a.mana) : '', a.tap ? '{T}' : '', a.untap ? '{Q}' : '', a.sac ? 'Sac' : '', a.sacF ? `Sac ${a.sacF.n}` : '', a.discard ? `Discard ${a.discard}` : '', a.life ? `${a.life} life` : '', a.remC ? `−${a.remC.n} ${a.remC.kind}` : '', a.exileGy ? (a.exileGy.self ? 'Exile from gy' : `Exile ${a.exileGy.n} from gy`) : '', a.tapF ? `Tap ${a.tapF.n}` : ''].filter(Boolean).join(', ');
/** A cast or activation being set up: kicker → X → modes → one target per active slot. */
type Flow = { p4bGy?: boolean; kind: 'cast' | 'ability' | 'trigger'; uid: number; idx?: number; alt?: 'evoke' | 'web' | 'free' | 'overload' | 'omni' | 'surge' | 'exile' | 'altcost' | ''; warp?: boolean; morph?: boolean; impending?: boolean; sneak?: boolean; teamwork?: boolean; kicked?: boolean; blightPaid?: boolean; blightUids?: number[]; x?: number; modes?: number[]; orPay?: boolean; door?: number; replicate?: number; squad?: number; crew?: number[]; sacs?: number[]; gift?: number | false; fuse?: boolean; ts: (Target | undefined)[]; /** Set after the optional Pay mana sheet; empty means auto-pay. */ prefer?: number[]; payAsked?: boolean; /** Phase 3a */ p3aPitch?: number[]; p3aDefiler?: number; p3aLifePips?: number; p3cDiscards?: number[]; p3dBestow?: boolean; p3dFlashPay?: boolean; };
type PendingAct = Flow;
const SAVED0 = decks.activateAll();
const PRECONS = loadPrecons();
const OFFICIAL = PRECONS.filter(isOfficialPrecon);
const OFFICIAL_SETS = groupOfficialPrecons(OFFICIAL);
const CUSTOM_PRESETS = PRECONS.filter(d => !isOfficialPrecon(d));
const AI_SEATS = 3;
const STARTERS = DECKS.slice(0, 4);
/** Starter decks, official precons, and custom lists (presets plus decks saved in this browser). */

/** Label for "you may [do X] rather than pay this spell's mana cost" (altCost) and As Foretold. */
function altCostLabel(g: Game, pid: number, c: Card): string {
  const a = def(c).altCost;
  if (!a) { const fs = foretoldSrc(g, pid, c); return `Pay {0} rather than pay its mana cost${fs ? ` (${def(fs).name})` : ''}`; }
  const parts: string[] = [];
  if (a.mana && (a.mana.generic || ['W', 'U', 'B', 'R', 'G', 'C'].some(k => (a.mana as unknown as Record<string, number | undefined>)[k]))) parts.push(costText(a.mana));
  const nmF = (f: Filter) => { const t = [...(f.types ?? []), ...(f.basic ? ['basic'] : []), ...(f.nontoken ? ['nontoken'] : []), ...((f.colors ?? []).map(k => ({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as Record<string, string>)[k]))]; return t.join(' ') || 'card'; };
  if (a.sacF) parts.push(`sacrifice ${a.sacF.n === 1 ? 'a' : a.sacF.n} ${nmF(a.sacF.f)}${a.sacF.n > 1 ? 's' : ''}`);
  if (a.retF) parts.push(`return ${a.retF.n === 1 ? 'a' : a.retF.n} ${nmF(a.retF.f)}${a.retF.n > 1 ? 's' : ''} to its owner's hand`);
  if (a.tapF) parts.push(`tap an untapped creature you control`);
  return `Alternative cost: ${parts.join(', ') || '{0}'} rather than its mana cost`;
}

function aiPool(savedDecks: { id: string }[]) { return buildAiPool([STARTERS, OFFICIAL, CUSTOM_PRESETS, savedDecks]); }
function loadAiPicks(savedDecks: { id: string }[]) {
  const valid = new Set(aiPool(savedDecks));
  try { return normalizeAiPicks(JSON.parse(localStorage.getItem('ca_ai_picks') || 'null'), valid, AI_SEATS); }
  catch { return normalizeAiPicks(null, valid, AI_SEATS); }
}
type Hover = { id: string; uid?: number } | null;
type Modal = null | 'settings' | 'help' | 'tips' | 'import' | { pid: number; zone: 'graveyard' | 'exile' };

function ManaCost({ c }: { c: Cost }) {
  return <span className="mcost">{c.generic ? <i className="pip pip-C">{c.generic}</i> : null}{COLORS.flatMap(k => Array.from({ length: c[k] || 0 }, (_, i) => <i key={k + i} className={`pip pip-${k}`}>{k}</i>))}</span>;
}
/** Card face: Scryfall image, with a readable text frame if the image fails. */
function PreconTile({ d, on, pick, dbl }: { d: Precon; on: boolean; pick: () => void; dbl: () => void }) {
  const cs = faceCommanders(d).map(id => CARDS[id]).filter(Boolean);
  const official = isOfficialPrecon(d);
  return (
    <button data-deck={d.id} className={`deckopt saved ${on ? 'on' : ''}`} onClick={pick} onDoubleClick={dbl}>
      <div className="dart" style={{ backgroundImage: d.art ? `url(${d.art})` : undefined }}><span className={`dtag ${official ? 'official' : 'custom'}`}>{official ? 'Official' : 'Custom'}</span></div>
      <b>{d.name}</b>
      {d.subtitle ? <span className="dsub">{d.subtitle}</span> : null}
      <span title={cs.map(c => c.name).join(', ')}>{cs.length > 1 ? `Choose 1 of ${cs.length} commanders` : cs[0]?.name}</span>
      <small>{official ? 'Wizards precon' : 'Your list'} · {d.supported === d.total ? 'fully supported' : <span className="limtag" title={d.unsupported.join(', ')}>{d.supported}/{d.total} supported</span>}</small>
    </button>
  );
}
function CardFace({ d }: { d: CardDef }) {
  const [failed, setFailed] = useState(false);
  const lim = d.limited ? <span className="limbadge" title={d.limited}>Limited</span> : null;
  if (d.img && !failed) return <><img className="cimg" src={d.img} alt={d.name} draggable={false} onError={() => setFailed(true)} />{lim}</>;
  return (
    <div className={`frame f-${d.colors.join('') || 'C'}`}>
      <div className="fname"><span>{d.name}</span><ManaCost c={d.cost} /></div><div className="fart" />
      <div className="ftype">{d.typeLine ?? d.types.join(' ')}</div><div className="ftext">{d.text}</div>
      {d.power !== undefined && <div className="fpt">{d.power}/{d.toughness}</div>}{lim}
    </div>
  );
}
/** Life total that flashes and shows a floating delta when it changes. */
function LifeTotal({ v, big }: { v: number; big?: boolean }) {
  const prev = useRef(v); const [fx, setFx] = useState<{ d: number; k: number } | null>(null);
  useEffect(() => { const d = v - prev.current; prev.current = v; if (!d) return; setFx({ d, k: Date.now() }); const t = setTimeout(() => setFx(null), 900); return () => clearTimeout(t); }, [v]);
  return (
    <div className={`life ${big ? 'big' : ''} ${v <= 10 ? 'low' : ''} ${fx ? (fx.d < 0 ? 'dmg' : 'heal') : ''}`} title="Life total. You lose at 0.">
      {v}{fx && <span key={fx.k} className={`delta ${fx.d < 0 ? 'neg' : 'pos'}`}>{fx.d > 0 ? '+' : ''}{fx.d}</span>}
    </div>
  );
}

interface UI {
  g: Game; setHover: (h: Hover) => void; clickPerm: (c: Card) => void; clickStack?: (cs: Card[]) => void; permCls: (c: Card) => string; activateAb: (c: Card, i: number) => void;
  isTarget: (t: Target) => boolean; cardDown: (c: Card, e: React.PointerEvent) => void; blockCtx: (c: Card, e: React.MouseEvent) => void; why: (c: Card) => string | null; dropOn: (t: Target, e: DragEvent) => void; dragStart: (c: Card, e: DragEvent) => void;
  clickPlayer: (pid: number) => void; atkPlan: Record<number, number>; atkPw: Record<number, number>; atkWalker: number | null; atkTarget?: number; declaring: boolean; openZone: (pid: number, zone: 'graveyard' | 'exile') => void; clickCommand: (c: Card) => void; canTapMana: (cs: Card[]) => boolean; tapMana: (cs: Card[]) => void;
  compact: boolean; wide: boolean; targeting: boolean; viewOpp: number | null; toggleBoard: (pid: number) => void; focusOpp: (pid: number) => void;
  pressStart: (h: Hover, e: React.PointerEvent) => void; eat: () => boolean; peek: (h: Hover, o?: { zoom?: boolean }) => void; previewCard: (h: { id: string; uid?: number }) => void; castCommander: (c: Card) => void; unlockDoor?: (c: Card, i: number) => void;
  stackOpen: boolean; toggleStack: () => void;
}

function Permanent({ ui, c, stack }: { ui: UI; c: Card; stack?: Card[] }) {
  const { g } = ui; const d = def(c); const cr = isType(c, 'Creature'); const mine = c.owner === HUMAN;
  const sick = cr && c.sick && !hasKw(c, 'haste') && c.owner === g.active;
  const atkTo = c.attacking ?? ui.atkPlan[c.uid];
  const walker = isType(c, 'Planeswalker'); const [open, setOpen] = useState(false);
  const abs = mine ? abilitiesOf(g, c).map((a, i) => ({ a, i, ok: canActivate(g, HUMAN, c, i) })).filter(x => !walker || x.a.loyalty === undefined) : [];
  const loyAbs = walker ? abilitiesOf(g, c).map((a, i) => ({ a, i, ok: mine && canActivate(g, HUMAN, c, i) })).filter(x => x.a.loyalty !== undefined) : [];
  const loyWhy = (a: AbLike & { loyalty?: number }) => !mine ? 'Opponent\'s planeswalker' : c.usedLoyalty === g.turn ? 'Already activated a loyalty ability this turn' : !sorceryTiming(g, HUMAN) ? 'Loyalty abilities: your main phase, empty stack' : (a.loyalty ?? 0) < 0 && ctr(c, 'loyalty') < -(a.loyalty ?? 0) ? 'Not enough loyalty' : 'Can\'t activate right now';
  const pwTarget = walker && !mine && ui.declaring; const aimed = pwTarget && ui.atkWalker === c.uid;
  const atkW = c.atkPw ?? ui.atkPw[c.uid]; const atkWName = atkW !== undefined ? findCard(g, atkW) && def(findCard(g, atkW)!).name.split(',')[0] : undefined;
  const t = { card: c.uid };
  return (
    <div className={`slot ${c.tapped && !stack ? 'tapped' : ''} ${stack && stack.length > 1 ? 'stack' : ''} ${stack && stack.length > 1 && stack.every(x => x.tapped) ? 'alltapped' : ''}`} data-uid={c.uid} data-stack={stack && stack.length > 1 ? stack.length : undefined} data-untapped={stack ? stack.filter(x => !x.tapped).length : undefined}
      onDragOver={e => { if (ui.isTarget(t) || pwTarget) e.preventDefault(); }} onDrop={e => ui.dropOn(t, e)}>
      <div className={`perm ${walker ? 'walker' : ''} ${pwTarget ? 'atkpick' : ''} ${aimed ? 'atktarget' : ''} ${c.attacking !== undefined ? 'attacking' : ''} ${c.blocking !== undefined ? 'blocking' : ''} ${ui.permCls(c)}`}
        draggable={!ui.compact && mine && ui.declaring && canAttack(g, c)} onDragStart={e => ui.dragStart(c, e)}
        onPointerDown={e => ui.cardDown(c, e)} onContextMenu={e => ui.blockCtx(c, e)} onClick={e => { if (ui.eat()) return; if (walker && mine && !ui.declaring) setOpen(o => !o); if (pwTarget) e.stopPropagation(); if (stack && stack.length > 1 && ui.clickStack) ui.clickStack(stack); else ui.clickPerm(c); }} onMouseEnter={() => ui.setHover(c.faceDown && c.owner !== HUMAN ? { id: 'face-down' } : { id: c.id, uid: c.uid })} onMouseLeave={() => ui.setHover(null)}>
        <CardFace d={d} />
        {cr && <span className={`pt ${c.damage ? 'hurt' : ''} ${c.pp || c.pt ? 'pumped' : ''}`} title={`Power/toughness${c.damage ? ` (${c.damage} damage marked)` : ''}`}>{power(g, c)}/{toughness(g, c) - c.damage}</span>}
        {sick && <span className="badge sick" title="Summoning sick: can't attack or use {T} abilities this turn">💤</span>}
        {atkTo !== undefined && <span className="badge atk" style={{ background: PCOLORS[atkTo] }}>⚔ {atkWName ? `◆ ${atkWName}` : g.players[atkTo].name}</span>}
        {walker && mine && !open && loyAbs.some(x => x.ok) && <span className="badge loyready" title="Click to use a loyalty ability">◆ ready</span>}
        {mine && d.room && d.room.doors.map((door, i) => (c.unlocked ?? []).includes(i) ? <span key={i} className="badge" title={`${door.name} is unlocked`}>🚪 {door.name.split(' ')[0]}</span> : canUnlockDoor(g, HUMAN, c, i) ? <button key={i} className="badge" title={`Unlock ${door.name} (${costText(door.cost)})`} onClick={e => { e.stopPropagation(); ui.unlockDoor?.(c, i); }}>🔓 {door.name.split(' ')[0]} {costText(door.cost)}</button> : <span key={i} className="badge" title={`${door.name} is locked`}>🔒 {door.name.split(' ')[0]}</span>)}
        {walker && <span className={`loyshield ${ctr(c, 'loyalty') <= 2 ? 'low' : ''}`} data-loyalty={ctr(c, 'loyalty')} title={`Loyalty ${ctr(c, 'loyalty')}`}>{ctr(c, 'loyalty')}</span>}
        {!!def(c).saga && <span className={`loreskield ${ctr(c, 'lore') >= (def(c).saga ?? 0) ? 'final' : ''}`} data-lore={ctr(c, 'lore')} title={`Saga chapter ${ctr(c, 'lore')} of ${def(c).saga}`}>{ctr(c, 'lore')}/{def(c).saga}</span>}
        {c.anim && <span className="badge anim" title="Planeswalker is a creature until end of turn">⚔ creature</span>}
        {aimed && <span className="badge atk aim">🎯 Target</span>}
        {walker && loyAbs.length > 0 && open && <div className="loypanel" onClick={e => e.stopPropagation()}>{loyAbs.map(({ a, i, ok }) => {
          const k = a.loyX || (a.loyalty ?? 0) < 0 ? ((a.loyalty ?? 0) <= -6 ? 'ult' : 'minus') : (a.loyalty ?? 0) > 0 ? 'plus' : 'zero';
          return <button key={i} data-loy={i} className={`loyab ${k}`} disabled={!ok} title={ok ? a.label : `${a.label}\n— ${loyWhy(a)}`} onClick={e => { e.stopPropagation(); ui.activateAb(c, i); setOpen(false); }}><span className="lcost">{abCost(a)}</span><span className="ltext">{a.label.replace(/^[+−-]?(\d+|x|X)\s*:\s*/, '')}</span></button>; })}</div>}
        {c.blocking !== undefined && <span className="badge blk">🛡 Block</span>}
        {isCommander(g, c) && <span className="badge cmdr" title="Commander">★</span>}
        {c.token && <span className="badge tok" title="Token">TOKEN</span>}
        {stack && stack.length > 1 && <span className="stack-badge" data-count={stack.length} title={stackCaption(ui.g, stack)}>×{stack.length}</span>}
        {stack && stack.length > 1 && <span className="stack-cap">{stackCaption(ui.g, stack)}</span>}
        {Object.entries(c.counters ?? {}).some(([k, v]) => v && !(walker && k === 'loyalty')) && <div className="ctrs">{Object.entries(c.counters ?? {}).filter(([k, v]) => v && !(walker && k === 'loyalty')).map(([k, v]) => <span key={k} data-counter={k} className={`ctr ${k === '+1/+1' ? 'plus' : k === '-1/-1' ? 'minus' : k === 'loyalty' ? 'loy' : ''}`} title={`${v} ${k} counter${v > 1 ? 's' : ''}`}>{k === 'loyalty' ? `◆${v}` : `${k === '+1/+1' || k === '-1/-1' ? k : k} ×${v}`}</span>)}</div>}
        {c.attachedTo !== undefined && <span className="badge host" title={`Attached to ${findCard(g, c.attachedTo) ? def(findCard(g, c.attachedTo)!).name : '?'}`}>⛓ {findCard(g, c.attachedTo) ? def(findCard(g, c.attachedTo)!).name : ''}</span>}
        {(() => { const att = g.players.flatMap(q => q.battlefield).filter(x => x.attachedTo === c.uid); return att.length ? <div className="attached" data-attached={att.length}>{att.map(x => <span key={x.uid} title={def(x).name}>⚔ {def(x).name}</span>)}</div> : null; })()}
        {abs.length > 0 && <div className="abstrip">{abs.map(({ a, i, ok }) => (
          <button key={i} disabled={!ok} title={`${abCost(a)}: ${a.label}`} onClick={e => { e.stopPropagation(); ui.activateAb(c, i); }}><b>{abCost(a)}</b> {a.label}</button>))}</div>}
      </div>
      {ui.why(c) && <span className={`why ${ui.why(c)!.startsWith('✓') ? 'ok' : ui.why(c)!.startsWith('⚠') ? 'warn' : 'bad'}`}>{ui.why(c)}</span>}
    </div>
  );
}
function LandRow({ ui, cards }: { ui: UI; cards: Card[] }) {
  const groups = Object.values(cards.reduce((m, c) => ((m[c.id] ??= []).push(c), m), {} as Record<string, Card[]>));
  return <div className="lands">{groups.map(gr => {
    const d = def(gr[0]); const un = gr.filter(c => !c.tapped).length;
    const actor = landChipActor(gr, HUMAN);
    const hover: NonNullable<Hover> = { id: d.id, uid: actor.uid };
    const hasAb = landHasNonManaAbility(ui.g, actor);
    const canTap = ui.canTapMana(gr);
    const click = landChipClickAction(canTap, hasAb);
    const typeLabel = landTypeLabel(d);
    const abs = hasAb && actor.owner === HUMAN ? abilitiesOf(ui.g, actor).map((a, i) => ({ a, i, ok: canActivate(ui.g, HUMAN, actor, i) })).filter(x => !x.a.zone) : [];
    return (
    <div key={d.id} className={`landchip ${un ? '' : 'alltapped'} ${canTap ? 'tappable' : ''} ${hasAb ? 'hasab' : ''}`} data-land={d.id} data-uid={actor.uid} onPointerDown={e => ui.pressStart(hover, e)} onClick={() => { if (ui.eat()) return; if (click === 'tapMana') ui.tapMana(gr); else ui.peek(hover, { zoom: click === 'openActivate' }); }} onMouseEnter={() => ui.setHover(hover)} onMouseLeave={() => ui.setHover(null)} title={`${d.name}${d.text ? ` — ${d.text}` : ''}: ${un} untapped of ${gr.length}${canTap ? ' · tap to tap one for mana (it floats in your pool)' : ''}${hasAb ? ' · activate a listed ability, or long-press / open the card to activate' : ''}`}>
      <div className="landart" style={{ backgroundImage: `url(${d.art})` }} /><span className="landname">{d.name}</span><span className="landtype" data-land-type={typeLabel}>{typeLabel}</span><span className="landcount"><b>{un}</b>/{gr.length}</span>
      {abs.length > 0 && <div className="abstrip landabs" onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>{abs.map(({ a, i, ok }) => (
        <button key={i} type="button" disabled={!ok} title={`${abCost(a)}: ${a.label}`} onClick={e => { e.stopPropagation(); ui.activateAb(actor, i); }}><b>{abCost(a)}</b> {landActivateLabel(a.label)}</button>
      ))}</div>}
    </div>); })}</div>;
}
function tileRow(ui: UI, cards: Card[], cls: string) {
  const tiles = groupTiles(ui.g, cards);
  const cw = crowdedCardWidth('var(--cw)', tiles.length, ui.compact);
  return <div className={`row ${cls}`} data-tiles={tiles.length} style={tiles.length > 8 ? { ['--cw' as string]: cw } : undefined}>{tiles.length ? tiles.map(t => t.kind === 'stack' ? <Permanent key={t.key} ui={ui} c={t.sample} stack={t.cards} /> : <Permanent key={t.card.uid} ui={ui} c={t.card} />) : <span className="empty">No creatures</span>}</div>;
}
function Battlefield({ ui, pid }: { ui: UI; pid: number }) {
  const p = ui.g.players[pid];
  const cr = p.battlefield.filter(c => isType(c, 'Creature')); const other = p.battlefield.filter(c => !isType(c, 'Creature') && !isType(c, 'Land')); const lands = p.battlefield.filter(c => isType(c, 'Land'));
  return (
    <div className="bf">
      {tileRow(ui, cr, 'crow')}
      <div className="row nrow">{other.map(c => <Permanent key={c.uid} ui={ui} c={c} />)}</div>
      <LandRow ui={ui} cards={lands} />
    </div>
  );
}
function CommandZone({ ui, pid }: { ui: UI; pid: number }) {
  const { g } = ui; const p = g.players[pid];
  return <>{p.commanderIds.map(id => {
    const cmd = CARDS[id]; const inZone = p.command.find(c => c.id === id); const tax = 2 * (p.casts[id] ?? 0);
    const castable = pid === HUMAN && inZone && canCast(g, HUMAN, inZone);
    return (
      <div key={id} data-cmd={id} className={`cmdzone ${castable ? 'playable' : ''} ${inZone ? '' : 'away'} ${p.commanderIds.length > 1 ? 'partner' : ''}`} onPointerDown={e => ui.pressStart({ id: cmd.id }, e)} onClick={() => { if (ui.eat()) return; if (inZone && pid === HUMAN) ui.clickCommand(inZone); else ui.peek({ id: cmd.id }); }}
        onMouseEnter={() => ui.setHover({ id: cmd.id })} onMouseLeave={() => ui.setHover(null)} title={`${cmd.name} (command zone). Commander tax: +${tax} (each recast costs {2} more)`}>
        <CardFace d={cmd} />
        <span className="tax">TAX +{tax}</span>
        {inZone ? <span className="czcost"><ManaCost c={costOf(g, inZone)} /></span> : <span className="czlabel">{p.battlefield.some(c => c.id === cmd.id) ? 'IN PLAY' : 'AWAY'}</span>}
      </div>);
  })}{p.command.filter(c => c.prepFor !== undefined).map(c => {
    const d = CARDS[c.id]; const castable = pid === HUMAN && canCast(g, HUMAN, c);
    return <div key={c.uid} data-prep={c.uid} className={`cmdzone prepcopy ${castable ? 'playable' : ''}`} onPointerDown={e => ui.pressStart({ id: c.id, uid: c.uid }, e)} onClick={() => { if (ui.eat()) return; if (pid === HUMAN) ui.clickCommand(c); else ui.peek({ id: c.id, uid: c.uid }); }}
      onMouseEnter={() => ui.setHover({ id: c.id, uid: c.uid })} onMouseLeave={() => ui.setHover(null)} title={`Prepared spell: cast a copy of ${d.name} (unprepares its permanent)`}>
      <CardFace d={d} /><span className="tax">PREPARED</span><span className="czcost"><ManaCost c={costOf(g, c)} /></span></div>;
  })}</>;
}
function PlayerHeader({ ui, pid, big, trail }: { ui: UI; pid: number; big?: boolean; trail?: React.ReactNode }) {
  const { g } = ui; const p = g.players[pid];
  return (
    <div className="phead">
      <div className="avatar" style={{ backgroundImage: `url(${CARDS[p.commanderId].art})` }} />
      <div className="pinfo">
        <div className="pname">{p.name}{g.active === pid && <span className="turnchip">TURN</span>}{g.priority === pid && !g.awaiting && <span className="priochip" title="Has priority">PRIORITY</span>}{p.lost && <span className="out">ELIMINATED</span>}</div>
        <div className="pdeck">{p.deckName}</div>
        <div className="counts">
          <span title="Cards in hand">✋ {p.hand.length}</span><span title="Cards in library">📚 {p.library.length}</span>
          <button className="zbtn" title="View graveyard" onClick={e => { e.stopPropagation(); ui.openZone(pid, 'graveyard'); }}>🪦 {p.graveyard.length}</button>
          <button className="zbtn" title="View exile" onClick={e => { e.stopPropagation(); ui.openZone(pid, 'exile'); }}>⛔ {p.exile.length}</button>
          {pid === HUMAN && <span title="Untapped mana available">💧 {manaAvailable(p)}</span>}
          {pid === HUMAN && p.pool.length > 0 && <span className="pool" data-pool={p.pool.join(',')} title="Floating mana: spent first, empties at the end of each step"><span className="lbl">POOL</span>{p.pool.map((m, i) => <i key={i} className={`pip pip-${m.includes('|') || m === 'ANY' || m === 'IDENTITY' ? 'multi' : m}`}>{m.includes('|') ? m.replace('|', '/') : m === 'ANY' ? '★' : m}</i>)}</span>}
        </div>
      </div>
      <LifeTotal v={p.life} big={big} />{p.poison ? <span className="poison" data-poison={p.poison} title="poison counters (10 loses)">☠ {p.poison}</span> : null}{(p.energy ?? 0) > 0 ? <span className="energy" data-energy={p.energy} title="energy counters">{'{E}'.repeat(Math.min(p.energy!, 8))}{p.energy! > 8 ? ` ×${p.energy}` : ` ${p.energy}`}</span> : null}
      <StatusChips g={g} pid={pid} />
      {trail}
      <CommandZone ui={ui} pid={pid} />
    </div>
  );
}
function CmdDamage({ g, pid }: { g: Game; pid: number }) {
  const p = g.players[pid];
  return <div className="cdmg" title="Commander damage taken from each commander. 21 from one commander = you lose.">
    <span className="lbl">CMDR DMG</span>{g.players.filter(o => o.id !== pid).flatMap(o => o.commanderIds.map((cid, i) => { const k = i === 0 ? `${o.id}` : i === 1 ? `${o.id}p` : `${o.id}p${i}`; const v = p.cmdDamage[k] || 0; return (
      <span key={k} className={`cd ${v >= 14 ? 'danger' : ''} ${v === 0 ? 'zero' : ''}`} style={{ borderColor: PCOLORS[o.id] }} title={`${v}/21 combat damage from ${CARDS[cid].name} (${o.name})`}>
        <i style={{ backgroundImage: `url(${CARDS[cid].art})` }} /><b>{v}</b>/21</span>); }))}</div>;
}
function Emblems({ g, pid }: { g: Game; pid: number }) {
  const es = emblemsOf(g.players[pid]); if (!es.length) return null;
  return <div className="emblems" data-emblems={es.length}>{es.map(e => <span key={e.uid} className="emblem" title={`Emblem — ${def(e).text}`}>✦ <b>{def(e).name.replace(/ emblem$/, '')}</b> <i>{def(e).text}</i></span>)}</div>;
}
/** Phase 3d: Auras enchanting this player (Curses), shown on the enchanted player's area. */
export function PlayerCurses({ g, pid }: { g: Game; pid: number }) {
  const cs = g.players.flatMap(q => q.battlefield).filter(c => c.encP === pid);
  if (!cs.length) return null;
  return <div className="emblems pcurses" data-curses={cs.length}>{cs.map(c => <span key={c.uid} className="emblem curse" data-curse={c.uid} title={`${def(c).name} (controlled by ${g.players[g.players.findIndex(q => q.battlefield.includes(c))].name}) — ${def(c).text}`}>🧿 <b>{def(c).name}</b> <i>{g.players[g.players.findIndex(q => q.battlefield.includes(c))].name}</i></span>)}</div>;
}
const OPP_SEAT: Record<number, 'left' | 'top' | 'right'> = { 1: 'left', 2: 'top', 3: 'right' };
function OppPanel({ ui, pid }: { ui: UI; pid: number }) {
  const { g } = ui; const p = g.players[pid]; const t = { player: pid };
  const tgt = ui.isTarget(t); const atkSel = ui.declaring && ui.atkTarget === pid;
  const viewing = ui.viewOpp === pid;
  const incoming = attackers(g).filter(a => a.owner === pid && a.attacking === HUMAN);
  const seat = OPP_SEAT[pid] ?? 'top';
  return (
    <section className={`player opp seat-${seat} ${g.active === pid ? 'active' : ''} ${p.lost ? 'lost' : ''} ${tgt ? 'targetable' : ''} ${atkSel ? 'atktarget' : ''} ${ui.declaring && !p.lost ? 'atkpick' : ''}`} style={{ ['--pc' as string]: PCOLORS[pid] }} data-player={viewing ? undefined : pid} data-board={viewing ? undefined : 'shut'} data-deckname={p.deckName} data-seat={seat}
      onClick={() => ui.clickPlayer(pid)} onDragOver={e => { if (tgt || (ui.declaring && !p.lost)) e.preventDefault(); }} onDrop={e => ui.dropOn(t, e)}>
      {!ui.wide && <PlayerHeader ui={ui} pid={pid} trail={ui.compact ? <button type="button" className="boardtoggle" aria-expanded={viewing} onClick={e => { e.stopPropagation(); ui.toggleBoard(pid); }}>{viewing ? 'Hide' : 'Board'}</button> : undefined} />}
      {ui.compact && !ui.wide && <PlayerCurses g={g} pid={pid} />}
      {ui.wide && <GlanceBoard ui={ui} pid={pid} />}
      {ui.compact && !ui.wide && ui.viewOpp === null && incoming.length > 0 && <div className="atkrow" data-attackers={incoming.length}>{incoming.map(c => <Permanent key={c.uid} ui={ui} c={c} />)}</div>}
      {!ui.compact && <>
        <CmdDamage g={g} pid={pid} />
        <Emblems g={g} pid={pid} />
        <PlayerCurses g={g} pid={pid} />
        {atkSel && <div className="atkflag">🎯 Attack target</div>}
        <Battlefield ui={ui} pid={pid} />
      </>}
    </section>
  );
}
/** Full opponent table on a phone. Cards stay the real permanents, so targeting, attacks, and previews keep working. */
function OppBoardView({ ui, pid }: { ui: UI; pid: number }) {
  const { g } = ui; const p = g.players[pid]; const seats = [1, 2, 3];
  const at = Math.max(0, seats.indexOf(pid));
  const prev = seats[(at + seats.length - 1) % seats.length];
  const next = seats[(at + 1) % seats.length];
  const tgt = ui.isTarget({ player: pid }); const atkSel = ui.declaring && ui.atkTarget === pid;
  const walkers: Card[] = [], creatures: Card[] = [], lands: Card[] = [], other: Card[] = [];
  for (const c of p.battlefield) {
    if (isType(c, 'Planeswalker')) walkers.push(c);
    else if (isType(c, 'Creature')) creatures.push(c);
    else if (isType(c, 'Land')) lands.push(c);
    else other.push(c);
  }
  const groups: [string, string, Card[]][] = [['creatures', 'Creatures', creatures], ['planeswalkers', 'Planeswalkers', walkers], ['other', 'Other permanents', other], ['lands', 'Lands', lands]];
  return (
    <section className={`oppview ${p.lost ? 'lost' : ''} ${atkSel ? 'atktarget' : ''}`} data-opp-view={pid} data-player={pid} data-board="open" style={{ ['--pc' as string]: PCOLORS[pid] }}>
      <div className="oppview-tabs" role="tablist" aria-label="Opponents">
        <button type="button" className="oppnav" aria-label="Previous opponent" onClick={() => ui.focusOpp(prev)}>‹</button>
        {seats.map(i => <button key={i} type="button" role="tab" data-opp-tab={i} aria-selected={i === pid} className={i === pid ? 'on' : ''} onClick={() => ui.focusOpp(i)}><b>{g.players[i].name}</b><span>{g.players[i].life}</span></button>)}
        <button type="button" className="oppnav" aria-label="Next opponent" onClick={() => ui.focusOpp(next)}>›</button>
      </div>
      {atkSel && <div className="atkflag">🎯 Attack target</div>}
      <div className="oppview-scroll">
        <div className={`oppview-head ${tgt ? 'targetable' : ''}`} onClick={() => ui.clickPlayer(pid)} onDragOver={e => { if (tgt || (ui.declaring && !p.lost)) e.preventDefault(); }} onDrop={e => ui.dropOn({ player: pid }, e)}>
          <PlayerHeader ui={ui} pid={pid} />
          <CmdDamage g={g} pid={pid} />
          <Emblems g={g} pid={pid} />
          <PlayerCurses g={g} pid={pid} />
          {tgt && <button type="button" className="oppstrike" onClick={e => { e.stopPropagation(); ui.clickPlayer(pid); }}>Choose this player</button>}
          {ui.declaring && !p.lost && <button type="button" className="oppstrike" onClick={e => { e.stopPropagation(); ui.clickPlayer(pid); }}>{atkSel ? 'Attacking this player' : 'Attack this player'}</button>}
        </div>
        {p.battlefield.length === 0 && <p className="oppview-empty">No permanents on the battlefield.</p>}
        {groups.filter(([, , list]) => list.length).map(([id, title, list]) => (
          <section key={id} className="oppview-group" data-group={id}>
            <h3>{title} <span>{list.length}</span></h3>
            <div className="oppview-grid" data-tiles={groupTiles(ui.g, list).length}>{groupTiles(ui.g, list).map(t => t.kind === 'stack' ? <Permanent key={t.key} ui={ui} c={t.sample} stack={t.cards} /> : <Permanent key={t.card.uid} ui={ui} c={t.card} />)}</div>
          </section>
        ))}
      </div>
    </section>
  );
}
function StackView({ g, ui }: { g: Game; ui: UI }) {
  if (!g.stack.length) return null;
  const items = [...g.stack].reverse();
  const shown = !ui.compact || ui.stackOpen;
  return (
    <div className={`stackview ${shown ? 'open' : 'shut'}`} data-stack-open={shown ? '1' : '0'} data-stack-col="1">
      {ui.compact
        ? <button type="button" className="stackhead" aria-expanded={shown} onClick={() => ui.toggleStack()}>THE STACK <span>{items.length} item{items.length > 1 ? 's' : ''} · {shown ? '▾ hide' : '▸ show'}</span></button>
        : <div className="stackhead">THE STACK <span>{items.length} item{items.length > 1 ? 's' : ''} · top resolves first</span></div>}
      <div className="sitems">{items.map((it: StackItem, i) => { const t = { stack: it.id }; const pick = ui.isTarget(t); const shown = visibleSpell(it, HUMAN); const hidden = it.kind === 'spell' && !!it.faceDown && it.controller !== HUMAN; return (
        <div key={it.id} className={`sitem ${i === 0 ? 'top' : ''} ${pick ? 'targetable' : ''} ${it.faceDown ? 'facedown' : ''}`} data-stack={it.id} data-facedown={it.faceDown ? '1' : undefined} data-hidden={hidden ? '1' : undefined}
          style={{ borderColor: PCOLORS[it.controller] }}
          onPointerDown={e => { if (!hidden) ui.pressStart({ id: it.sourceId }, e); }}
          onClick={() => { if (ui.eat()) return; if (pick) ui.dropOn(t, null as unknown as DragEvent); else if (!hidden) ui.peek({ id: it.sourceId }); }} onDragOver={e => { if (pick) e.preventDefault(); }} onDrop={e => ui.dropOn(t, e)}
          onMouseEnter={() => { if (!hidden) ui.setHover({ id: it.sourceId }); }} onMouseLeave={() => ui.setHover(null)}>
          <div className="scard"><CardFace d={shown} /></div>
          <div className="sinfo">
            <span className={`kind k-${it.kind}`}>{it.kind === 'spell' ? 'SPELL' : it.kind === 'trigger' ? '⚡ TRIGGER' : 'ABILITY'}</span>
            <b>{it.faceDown ? 'Face-down creature' : it.label}</b>
            {it.faceDown && it.controller === HUMAN && <span className="smeta" data-morph-private="1">Only you can see this: {CARDS[it.sourceId].name}</span>}
            <span className="smeta"><span style={{ color: PCOLORS[it.controller] }}>{g.players[it.controller].name}</span>{it.target && <> → {describeTarget(g, it.target)}</>}</span>
            {it.uncounterable && <span className="smeta">Can't be countered</span>}
          </div>
          {i === 0 && <span className="next">RESOLVES NEXT</span>}
        </div>); })}</div>
    </div>
  );
}
/** Arrows for attacks, blocks, planned assignments and the top stack item's target. */
const AIM_GOLD = '#e0b422';
function targetEl(t: Target): Element | null {
  if (t.card !== undefined) return document.querySelector(`[data-uid="${t.card}"]`);
  if (t.player !== undefined) return document.querySelector(`[data-player="${t.player}"] .avatar, [data-player="${t.player}"] .life, [data-player="${t.player}"]`);
  if (t.stack !== undefined) return document.querySelector(`[data-stack="${t.stack}"]`);
  return null;
}
function flowSourceEl(g: Game, uid: number): Element | null {
  const c = findCard(g, uid);
  return document.querySelector(`[data-hand="${uid}"]`)
    ?? document.querySelector(`[data-uid="${uid}"]`)
    ?? (c ? document.querySelector(`[data-cmd="${c.id}"]`) : null);
}
function Arrows({ g, plan, blk, pw, aim }: { g: Game; plan: Record<number, number>; blk: Record<number, number>; pw: Record<number, number>; aim?: { uid: number; targets: (Target | undefined)[] } }) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const draw = () => {
      const svg = ref.current; if (!svg) return;
      const ctr = (el: Element | null) => { if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width && !r.height) return null; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      const q = (s: string) => {
        for (const el of document.querySelectorAll(s)) {
          const r = el.getBoundingClientRect();
          if (r.width > 2 && r.height > 2) return el;
        }
        return null;
      };
      const lines: string[] = [];
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const add = (from: Element | null, to: Element | null, color: string, dashed: boolean, kind: string) => {
        const a = ctr(from), b = ctr(to); if (!a || !b) return;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.abs(a.x - b.x) * 0.15;
        const dash = dashed ? 'stroke-dasharray="12 8"' : '';
        const glow = reduce ? '' : ' filter="url(#glow)"';
        lines.push('<path data-aim-shadow="' + kind + '" d="M' + a.x + ',' + a.y + ' Q' + mx + ',' + my + ' ' + b.x + ',' + b.y + '" fill="none" stroke="#1a1008" stroke-width="8" stroke-linecap="round" ' + dash + ' opacity="0.55"/>');
        lines.push('<path data-aim="' + kind + '" d="M' + a.x + ',' + a.y + ' Q' + mx + ',' + my + ' ' + b.x + ',' + b.y + '" fill="none" stroke="' + color + '" stroke-width="5" stroke-linecap="round" ' + dash + ' marker-end="url(#ah-' + color.slice(1) + ')" opacity="0.96"' + glow + '/>');
      };
      for (const a of attackers(g)) {
        for (const b of a.blockedBy ?? []) add(q(`[data-uid="${b}"]`), q(`[data-uid="${a.uid}"]`), '#42a5f5', false, 'block');
        add(q(`[data-uid="${a.uid}"]`), a.atkPw !== undefined && q(`[data-uid="${a.atkPw}"]`) ? q(`[data-uid="${a.atkPw}"]`) : q(`[data-player="${a.attacking}"] .avatar`), PCOLORS[a.attacking!], !!a.blockedBy?.length, 'attack');
      }
      for (const [u, pid] of Object.entries(plan)) add(q(`[data-uid="${u}"]`), pw[+u] !== undefined ? q(`[data-uid="${pw[+u]}"]`) : q(`[data-player="${pid}"] .avatar`), PCOLORS[pid], true, 'attack');
      for (const [b, a] of Object.entries(blk)) add(q(`[data-uid="${b}"]`), q(`[data-uid="${a}"]`), '#42a5f5', true, 'block');
      for (const it of g.stack) {
        const ts = it.targets ?? (it.target ? [it.target] : []);
        const from = q(`[data-stack="${it.id}"]`) ?? q(`[data-uid="${it.sourceUid}"]`) ?? q(`[data-hand="${it.sourceUid}"]`) ?? q('.stackview') ?? q('.prompt') ?? q('.table');
        for (const t of ts) if (t) add(from, targetEl(t), '#ce93d8', true, t.card !== undefined ? 'stack-card' : t.player !== undefined ? 'stack-player' : 'stack-stack');
      }
      if (aim) {
        const from = flowSourceEl(g, aim.uid);
        for (const t of aim.targets) if (t) add(from, targetEl(t), AIM_GOLD, true, t.card !== undefined ? 'aim-card' : t.player !== undefined ? 'aim-player' : 'aim-stack');
      }
      const cols = [...PCOLORS, '#42a5f5', '#ce93d8', AIM_GOLD];
      svg.innerHTML = `<defs><filter id="glow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>${cols.map(c => `<marker id="ah-${c.slice(1)}" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="${c}"/></marker>`).join('')}</defs>${lines.join('')}`;
      svg.setAttribute('data-arrows', String(lines.length));
    };
    draw(); const t = setTimeout(draw, 320); window.addEventListener('resize', draw);
    return () => { clearTimeout(t); window.removeEventListener('resize', draw); };
  });
  return <svg ref={ref} className="arrows" data-arrows="0" />;
}
function DragLine({ uid, x, y, color }: { uid: number; x: number; y: number; color: string }) {
  const el = document.querySelector(`[data-uid="${uid}"]`); if (!el) return null;
  const r = el.getBoundingClientRect(); const ax = r.left + r.width / 2, ay = r.top + r.height / 2;
  return <svg className="arrows dragline"><defs><marker id="dl-ah" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill={color} /></marker></defs>
    <path d={`M${ax},${ay} Q${(ax + x) / 2},${(ay + y) / 2 - Math.abs(ax - x) * 0.15} ${x},${y}`} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" markerEnd="url(#dl-ah)" opacity="0.95" /></svg>;
}
function Preview({ g, h, compact }: { g: Game | null; h: Hover; compact?: boolean }) {
  if (!h) return <div className="preview empty"><div className="hint">{compact ? <>Long-press a card to preview it.<br />Tap a glowing card to play it.</> : <>Hover any card to see it here.<br /><br /><kbd>?</kbd> shows keyboard shortcuts</>}</div></div>;
  const d = CARDS[h.id]; const c = g && h.uid !== undefined ? findCard(g, h.uid) : undefined;
  const kws = (d.keywords ?? []).filter(k => KW_HELP[k]);
  return (
    <div className="preview">
      <div className={`pvcard ${c?.tapped ? 'tapped' : ''}`} data-tapped={c?.tapped ? '1' : '0'}><CardFace d={c ? def(c) : d} /></div>
      <div className="pvtext">
        <div className="pvname">{d.name} <ManaCost c={d.cost} /></div>
        <div className="pvtype">{d.typeLine}</div>
        {c && g && def(c).typeLine && def(c).typeLine !== d.typeLine && <div className="pvtype pvnow" data-now-type>Now: {def(c).typeLine}{c.prepared ? ' · prepared' : ''}</div>}
        {c && g && c.prepared && !(def(c).typeLine && def(c).typeLine !== d.typeLine) && <div className="pvtype pvnow">Prepared — a copy of its spell is castable from your command zone</div>}
        {c && g && isType(c, 'Creature') && <div className="pvstate">Now: <b>{power(g, c)}/{toughness(g, c)}</b>{c.damage ? ` · ${c.damage} damage` : ''}{c.tapped ? ' · tapped' : ''}{c.sick && !hasKw(c, 'haste') ? ' · summoning sick' : ''}{c.attacking !== undefined ? ` · attacking ${g.players[c.attacking].name}` : ''}</div>}
        {d.limited && <div className="limnote">⚠ {d.limited}</div>}
        {kws.map(k => <div key={k} className="kwhelp"><b>{k[0].toUpperCase() + k.slice(1)}</b>: {KW_HELP[k]}</div>)}
      </div>
    </div>
  );
}
function ZoneViewer({ g, pid, zone, close, setHover, onPeek }: { g: Game; pid: number; zone: 'graveyard' | 'exile'; close: () => void; setHover: (h: Hover) => void; onPeek: (h: Hover) => void }) {
  const cards = [...g.players[pid][zone]].reverse();
  return (
    <div className="modal" onClick={close}><div className="mbox wide" onClick={e => e.stopPropagation()}>
      <h2>{g.players[pid].name}: {zone === 'graveyard' ? 'Graveyard' : 'Exile'} <span>({cards.length})</span><button className="x" onClick={close}>✕</button></h2>
      <div className="zgrid">{cards.length ? cards.map(c => { const hid = zone === 'exile' && exileHiddenFrom(g, c, HUMAN); return hid
        ? <div key={c.uid} className="zcard fdhidden" data-hidden="1"><FaceDownBack /></div>
        : <div key={c.uid} className="zcard" onClick={() => onPeek({ id: c.id })} onMouseEnter={() => setHover({ id: c.id })} onMouseLeave={() => setHover(null)}><CardFace d={def(c)} /></div>; }) : <p className="muted">Empty.</p>}</div>
    </div></div>
  );
}
function BackButton({ onClick }: { onClick: () => void }) {
  return createPortal(<button type="button" className="backbtn" data-back onClick={e => { e.stopPropagation(); onClick(); }}>← Back</button>, document.body);
}
function CardZoom({ g, h, close, onActivate, onCast }: { g: Game; h: NonNullable<Hover>; close: () => void; onActivate: (c: Card, i: number) => void; onCast: (c: Card) => void }) {
  const d = CARDS[h.id]; if (!d) return null;
  const c = h.uid !== undefined ? locate(g, h.uid)?.c : undefined;
  const abs = c && c.owner === HUMAN && g.players[HUMAN].battlefield.includes(c) ? abilitiesOf(g, c).map((a, i) => ({ a, i })) : [];
  const cmd = c && c.owner === HUMAN && c.prepFor === undefined && g.players[HUMAN].commanderIds.includes(c.id);
  const cast = cmd ? commanderCastInfo(g, c) : null;
  return createPortal(
    <div className="zoomov" data-zoom role="dialog" aria-label={`Preview ${d.name}`} onClick={close}>
      <div className="zoombox" onClick={e => e.stopPropagation()}>
        <button type="button" className="zoomx" onClick={close}>Close</button>
        <Preview g={g} h={h} compact />
        {d.text && <div className="zoomoracle">{d.text}</div>}
        {cast && <button type="button" className="zoomcast" data-zoom-cast disabled={!cast.ok} onClick={() => { if (cast.ok) { onCast(c!); close(); } }}><b>Cast</b> {cast.cost}{!cast.ok && <span>{cast.why}</span>}</button>}
        {abs.length > 0 && <div className="zoomabs">{abs.map(({ a, i }) => {
          const ok = canActivate(g, HUMAN, c!, i);
          return <button type="button" key={i} disabled={!ok} onClick={() => { onActivate(c!, i); close(); }}><b>{abCost(a)}</b> {a.label}</button>;
        })}</div>}
      </div>
    </div>, document.body);
}
const SHORTCUTS: [string, string][] = [['Space', 'Main action button: Pass / Next / Confirm'], ['Enter', 'Confirm (keep hand, attackers, blocks)'], ['Esc', 'Cancel targeting, clear selections, close windows'], ['E', 'End turn (auto-pass until your next turn)'], ['A', 'While attacking: assign all eligible creatures to the selected opponent'], ['F', 'Toggle full screen'], ['L', 'Show or hide the game log'], ['?  or  H', 'Show this help']];
const TIPS = [
  ['🎯', 'The big button at the bottom right is always your next step. Press Space to use it.'],
  ['🖱️', 'Hover a card to preview it on the right. On a phone, long-press a card (or tap one that is not playable). Tap glowing cards to play them.'],
  ['⚔', 'To attack, tap an opponent to aim, then tap your glowing creatures. You can also drag a creature onto an opponent.'],
  ['🛡', 'When you are attacked, tap one of your creatures, then tap the attacker it should block. Dragging onto the attacker works too. Tap an assigned blocker again to unassign it. Menace needs two blockers.'],
  ['📚', 'Spells and abilities go on the stack in the middle of the table. You get priority automatically when you can respond.'],
  ['★', 'Your commander waits in the command zone next to your life total. Every recast costs {2} more.'],
];

function readLayout() {
  const w = window.innerWidth, h = window.innerHeight;
  const compact = w <= 1100 || h <= 560;
  return { compact, portrait: compact && h > w, short: compact && h <= 520, wide: compact && w >= 700 };
}
function applyLayout(l = readLayout()) {
  const root = document.documentElement;
  root.classList.toggle('compact', l.compact);
  root.classList.toggle('portrait', l.portrait);
  root.classList.toggle('short', l.short);
  root.classList.toggle('wide', l.wide);
  return l;
}

export default function App() {
  const gref = useRef<Game | null>(null);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [deck, setDeck] = useState(() => localStorage.getItem('ca_deck') && DECKS.some(d => d.id === localStorage.getItem('ca_deck')) ? localStorage.getItem('ca_deck')! : DECKS[0].id);
  const [openSets, setOpenSets] = useState<Set<string>>(() => new Set(OFFICIAL_SETS[0] ? [OFFICIAL_SETS[0].set] : []));
  const toggleSet = (code: string) => setOpenSets(prev => { const next = new Set(prev); if (next.has(code)) next.delete(code); else next.add(code); return next; });
  const [saved, setSaved] = useState<decks.SavedDeck[]>(SAVED0);
  const [aiPicks, setAiPicks] = useState<string[]>(() => loadAiPicks(SAVED0));
  const [cmdChoice, setCmdChoice] = useState<{ deckId: string; faces: string[] } | null>(null);
  const [speed, setSpeed] = useState(() => /[?&]fast\b/.test(location.search) ? 40 : 600);
  const [stopAll, setStopAll] = useState(false);
  type AnimLevel = 'off' | 'light' | 'full';
  const [anim, setAnim] = useState<AnimLevel>(() => {
    try {
      const saved = localStorage.getItem('ca_anim');
      if (saved === 'off' || saved === 'light' || saved === 'full') return saved;
    } catch { /* ignore */ }
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'off';
    return 'light';
  });
  const [sound, setSound] = useState(() => soundOn());
  const [hintTick, setHintTick] = useState(0);
  const pickAnim = (v: AnimLevel) => { setAnim(v); try { localStorage.setItem('ca_anim', v); } catch { /* ignore */ } };
  const pickSound = (on: boolean) => { setSoundOn(on); setSound(on); };
  const [passUntil, setPassUntil] = useState<number | null>(null);
  const [p3cCurtain, setP3cCurtain] = useState(true);
  const [pending, setPending] = useState<PendingAct | null>(null);
  const [payArmed, setPayArmed] = useState(false);
  const [atkTarget, setAtkTarget] = useState<number | null>(null);
  const [atkPlan, setAtkPlan] = useState<Record<number, number>>({});
  const [atkPwPlan, setAtkPwPlan] = useState<Record<number, number>>({});
  const [atkWalker, setAtkWalker] = useState<number | null>(null);
  const [stackPick, setStackPick] = useState<{ cards: Card[]; mode: 'attack' | 'block' | 'target' | 'view' } | null>(null);
  const [selBlocker, setSelBlocker] = useState<number | null>(null);
  const [blkPlan, setBlkPlan] = useState<Record<number, number>>({});
  const [bdrag, setBdrag] = useState<{ uid: number; x0: number; y0: number; x: number; y: number; over: number | null; moved: boolean; pointer: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dragRef = useRef<{ move: (e: PointerEvent) => void; up: (e: PointerEvent) => void; cancel: () => void }>({ move: () => {}, up: () => {}, cancel: () => {} });
  const [hover, setHover] = useState<Hover>(null);
  const [zoom, setZoom] = useState<Hover>(null);
  const [layout, setLayout] = useState(readLayout);
  const compact = layout.compact;
  const [viewOpp, setViewOpp] = useState<number | null>(null);
  const [discardSel, setDiscardSel] = useState<number[]>([]);
  const [stackOpen, setStackOpen] = useState(true);
  const pressRef = useRef<{ timer: number; x: number; y: number } | null>(null);
  const eatenRef = useRef(false);
  const blockHandled = useRef(false);
  const [modal, setModal] = useState<Modal>(null);
  const [logOpen, setLogOpen] = useState(() => !readLayout().compact);
  const [fs, setFs] = useState(false);
  const g = gref.current;
  const opts: PassOpts = { stopAll, passUntilTurn: passUntil };

  const act = useCallback((f: (g: Game) => void) => { if (gref.current) { f(gref.current); layer(gref.current); bump(); } }, []);
  // a back face / Adventure chosen in hand turns face up again if the cast is cancelled
  useEffect(() => { const gg = gref.current; if (!gg || pending) return; const hs = gg.players[HUMAN].hand.filter(c => c.face); if (hs.length) act(() => hs.forEach(frontFace)); }, [pending, act]);
  // test/debug hook (only with ?debug in the URL): lets scripted screenshots stage a board
  useEffect(() => { if (/[?&]debug\b/.test(location.search)) (window as unknown as Record<string, unknown>).__ca = { game: () => gref.current, act, CARDS, castSpell, visibleSpell, checkState: () => { if (gref.current) { checkState(gref.current); bump(); } }, answerDecision: (a: unknown) => act(g => { answerDecision(g, a); }), compile: (o: Record<string, unknown>) => { const d = compileScry({ colors: [], color_identity: [], keywords: [], mana_cost: '', ...o } as unknown as ScryCard).def; registerCards([d, ...(d.prepDef ? [d.prepDef] : [])]); return d.id; }, sfx, soundOn }; }, [act]);
  function beginMatch(deckId: string, commanderId?: string) {
    setCmdChoice(null); setZoom(null);
    localStorage.setItem('ca_deck', deckId);
    const pool = aiPool(saved);
    const others = resolveAiDecks(aiPicks, pool, Math.random, deckId);
    gref.current = newGame({ decks: [deckId, ...others], commanders: commanderId ? [commanderId] : undefined });
    for (const p of gref.current.players) if (!p.human) log(gref.current, `${p.name} is playing ${p.deckName}.`);
    setAtkPlan({}); setBlkPlan({}); setPending(null); setPassUntil(null); setViewOpp(null); bump();
    if (!localStorage.getItem('ca_tips_seen')) setModal('tips');
  }
  function newMatch(deckId = deck) {
    setDeck(deckId);
    const d = DECKS.find(x => x.id === deckId);
    const faces = d ? faceCommanders(d) : [];
    if (faces.length > 1) { setCmdChoice({ deckId, faces }); return; }
    beginMatch(deckId);
  }
  useEffect(() => { const f = () => setFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => {
    const valid = new Set(aiPool(saved));
    setAiPicks(prev => {
      const next = normalizeAiPicks(prev, valid, AI_SEATS);
      if (next.every((p, i) => p === prev[i])) return prev;
      localStorage.setItem('ca_ai_picks', JSON.stringify(next));
      return next;
    });
  }, [saved]);
  const blockingNow = !!g && g.awaiting === 'block' && defenders(g).includes(HUMAN) && !g.blockersDone.includes(HUMAN) && !g.players[HUMAN].lost;
  useEffect(() => { if (blockingNow) setZoom(null); }, [blockingNow]);
  useEffect(() => { if (gref.current?.decision?.key !== 'cleanupDiscard') setDiscardSel(s => (s.length ? [] : s)); });
  useEffect(() => {
    const apply = () => setLayout(applyLayout());
    apply();
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    window.visualViewport?.addEventListener('resize', apply);
    return () => { window.removeEventListener('resize', apply); window.removeEventListener('orientationchange', apply); window.visualViewport?.removeEventListener('resize', apply); };
  }, []);
  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };

  useEffect(() => {
    if (!g || modal === 'tips' || waitingForHuman(g, opts)) return;
    const t = setTimeout(() => act(g => { const n = g.log.length; for (let i = 0; i < 300 && g.log.length === n && !waitingForHuman(g, opts); i++) tick(g, opts); }), g.priority === HUMAN ? 0 : speed);
    return () => clearTimeout(t);
  });

  // ---------- derived state ----------
  const me = g?.players[HUMAN];
  const myTurn = !!g && g.active === HUMAN && !me!.lost;
  const humanChoice = g?.choice && g.players[g.choice.controller].human ? g.choice : null;
  const humanDecision = g?.decision && g.players[g.decision.pid].human ? g.decision : null;
  const p3cDecKey = g?.decision?.key;
  useEffect(() => { setP3cCurtain(true); }, [p3cDecKey]);
  const cleanupDiscard = humanDecision?.key === 'cleanupDiscard' && humanDecision.kind === 'pick' ? humanDecision : null;
  /** a 'you may cast that card now' decision steps aside while the human runs the normal cast flow for that card */
  setP3cChooserLabel(humanDecision && humanDecision.p3cBy !== undefined && humanDecision.pid !== HUMAN ? `${g!.players[humanDecision.pid].name}: your choice` : null);
  const blockDec = humanDecision && humanDecision.key !== 'cleanupDiscard' && !(humanDecision.kind === 'cast' && pending?.kind === 'cast' && pending.uid === humanDecision.uid) ? humanDecision : null;
  // the active flow: a human trigger needing targets/modes takes over from any half-built cast
  const flow: Flow | null = g && humanChoice ? (pending?.kind === 'trigger' && pending.uid === humanChoice.sourceUid ? pending : { kind: 'trigger', uid: humanChoice.sourceUid, ts: [] }) : pending;
  const flowCard = g && flow && flow.kind !== 'trigger' ? [...me!.hand, ...me!.command, ...me!.battlefield, ...me!.graveyard, ...me!.exile, ...g.players.flatMap(q => q.id === HUMAN ? [] : q.graveyard), ...(me!.library.length ? [me!.library[me!.library.length - 1]] : [])].find(c => c.uid === flow.uid) : undefined;
  const flowDef = flowCard ? ((flow?.fuse && fusedDef(def(flowCard))) || def(flowCard)) : undefined;
  const flowName = flow ? (flow.kind === 'trigger' ? CARDS[humanChoice!.sourceId].name : flowCard ? (flow.fuse ? `${def(flowCard).name} (fused)` : def(flowCard).name) : '') : '';
  const flowAb = g && flow?.kind === 'ability' && flowCard ? abilitiesOf(g, flowCard)[flow.idx!] : undefined;
  const flowModes: Modes | undefined = !flow ? undefined : flow.kind === 'trigger' ? humanChoice!.trig.modes : flow.kind === 'ability' ? flowAb?.modes : flowDef ? flowDef.spell?.modes : undefined;
  const baseSlots: TSlot[] = !flow ? [] : flow.kind === 'trigger' ? trigSlots(humanChoice!.trig) : flow.kind === 'ability' ? (flowAb ? abilitySlots(flowAb) : []) : flowDef ? (flow.alt === 'overload' ? [] : spellSlotsCast(flowDef, typeof flow.gift === 'number', !!flow.kicked)) : [];
  const flowSlots: TSlot[] = flowModes?.repeat && flow?.modes ? flow.modes.flatMap(i => modeRange(flowModes, i).map(j => flowModes.list.flatMap(md => md.tslots ?? [])[j])) : baseSlots;
  const flowModesEff = flowModes && flow?.kind === 'cast' && g ? { ...flowModes, max: modesMax(g, HUMAN, flowModes, { teamwork: flow.teamwork }) } : flowModes;
  const flowActive = flowModes?.repeat && flow?.modes ? flowSlots.map((_, i) => i) : flowModes ? (flow?.modes ?? []).flatMap(i => modeRange(flowModes, i)) : flowSlots.map((_, i) => i);
  const flowStage: null | 'p3dBestow' | 'alt' | 'or' | 'teamwork' | 'warp' | 'morph' | 'impending' | 'kicker' | 'gift' | 'blight' | 'door' | 'replicate' | 'squad' | 'x' | 'modes' | 'targets' | 'wardBlight' | 'station' | 'broodship' | 'pay' | 'p3aPitch' | 'p3aDefiler' | 'p3aLife' | 'p3cDiscard' = !g || !flow ? null
    : flow.kind === 'cast' && flowCard && flow.alt === undefined && (evokeCost(g, HUMAN, flowCard) || def(flowCard).webSling || def(flowCard).freeCmdr || def(flowCard).overload || (me!.hand.includes(flowCard) && omniOn(g, HUMAN)) || (!!def(flowCard).surge && canCast(g, HUMAN, flowCard, { surge: true }))) ? 'alt'
    : flow.kind === 'cast' && flowCard && def(flowCard).costOr && flow.orPay === undefined ? 'or'
    : flow.kind === 'cast' && flowCard && flow.warp === undefined && def(flowCard).warp && me!.hand.includes(flowCard) ? 'warp'
    : flow.kind === 'cast' && flowCard && flow.morph === undefined && def(flowCard).morph && (me!.hand.includes(flowCard) || me!.command.includes(flowCard)) ? 'morph'
    : flow.kind === 'cast' && flowCard && flow.impending === undefined && def(flowCard).impending ? 'impending'
    : flow.kind === 'cast' && flowCard && def(flowCard).teamwork !== undefined && flow.teamwork === undefined ? 'teamwork'
    : flow.kind === 'cast' && flowCard && def(flowCard).kicker && flow.kicked === undefined ? 'kicker'
    : flow.kind === 'cast' && flowCard && !!def(flowCard).bestow && flow.p3dBestow === undefined ? 'p3dBestow'
    : flow.kind === 'cast' && flowCard && def(flowCard).gift && flow.gift === undefined ? 'gift'
    : flow.kind === 'cast' && flowCard && def(flowCard).optBlight && flow.blightPaid === undefined ? 'blight'
    : flow.kind === 'cast' && flowCard && def(flowCard).room && flow.door === undefined ? 'door'
    : flow.kind === 'cast' && flowCard && !!spellReplicate(g, HUMAN, def(flowCard)) && flow.replicate === undefined ? 'replicate'
    : flow.kind === 'cast' && flowCard && !!def(flowCard).squad && flow.squad === undefined ? 'squad'
    : flow.kind === 'ability' && flowAb?.station && flow.crew === undefined ? 'station'
    : flow.kind === 'cast' && flowCard && me!.graveyard.includes(flowCard) && broodshipCastOk(g, HUMAN, flowCard) && flow.sacs === undefined ? 'broodship'
    : flow.x === undefined && (flow.kind === 'cast' ? !!flowCard && (!!costOf(g, flowCard, { fuse: flow.fuse }).x || !!def(flowCard).extraCost?.lifeX) : flow.kind === 'ability' ? !!flowAb?.mana?.x || !!flowAb?.loyX || !!flowAb?.sacX || !!flowAb?.p3cDiscardX : false) ? 'x'
    : flow.kind === 'cast' && flowCard && def(flowCard).p3aPitch && flow.p3aPitch === undefined ? 'p3aPitch'
    : flow.kind === 'cast' && flowCard && flow.p3aDefiler === undefined && !!p3aDefilerMax(g, HUMAN, flowCard) ? 'p3aDefiler'
    : (flow.kind === 'cast' || flow.kind === 'ability') && flowCard && flow.p3aLifePips === undefined && p3aLifePipChoices(g, HUMAN, flow) > 0 ? 'p3aLife'
    : flow.kind === 'ability' && flowCard && flowAb?.p3cDiscardX && (flow.x ?? 0) > 0 && flow.p3cDiscards === undefined ? 'p3cDiscard'
    : flowModes && !flow.modes ? 'modes'
    : flow.ts.length < flowActive.length ? 'targets'
    : flow.kind === 'cast' && flowCard && flow.blightUids === undefined && wardBlightAmounts(g, HUMAN, (() => { const full: (Target | undefined)[] = flowSlots.map(() => undefined); flowActive.forEach((i, k) => { full[i] = flow!.ts[k]; }); return full; })()).length > 0 ? 'wardBlight'
    : payArmed && flow.kind !== 'trigger' && !flow.payAsked ? 'pay'
    : null;
  const curSlot = flowStage === 'targets' ? flowSlots[flowActive[flow!.ts.length]] : undefined;
  const tctx = flow ? { srcUid: flow.kind === 'trigger' ? humanChoice!.sourceUid : flow.kind === 'ability' ? flow.uid : undefined, srcId: flow.kind === 'trigger' ? humanChoice!.sourceId : flowCard?.id, taken: flow.ts, takenSlots: flowActive.slice(0, flow.ts.length).map(i => flowSlots[i]) } : {};
  const isTarget = (t: Target) => !!g && !!curSlot && validSlot(g, HUMAN, curSlot, t, tctx);
  const spec = curSlot; // truthy while choosing a target
  const pendingCard = flowCard;
  const blocking = !!g && g.awaiting === 'block' && defenders(g).includes(HUMAN) && !g.blockersDone.includes(HUMAN) && !me!.lost;
  const short = g && blocking ? menaceShort(g, blkPlan) : [];
  const declaring = !!g && g.awaiting === 'attack' && g.active === HUMAN && !me!.lost;
  const myPriority = !!g && g.priority === HUMAN && !g.awaiting && !g.choice && g.winner === null && g.started && !shouldAutoPass(g, HUMAN, opts);
  const top = g?.stack[g.stack.length - 1];
  const curAtkTarget = g ? (atkTarget !== null && !g.players[atkTarget].lost && atkTarget !== HUMAN ? atkTarget : opponents(g, HUMAN).sort((a, b) => a.life - b.life)[0]?.id) : undefined;
  const inMain = !!g && (g.step === 'main1' || g.step === 'main2');

  // ---------- actions ----------
  const clearSel = () => { setPending(null); setSelBlocker(null); };
  /** Finish or advance a flow: auto-skip impossible optional slots and fire once everything is chosen. */
  function advance(f: Flow) {
    if (!g) return;
    const card = f.kind === 'trigger' ? undefined : [...me!.hand, ...me!.command, ...me!.battlefield, ...me!.graveyard, ...me!.exile, ...g.players.flatMap(q => q.id === HUMAN ? [] : q.graveyard), ...(me!.library.length ? [me!.library[me!.library.length - 1]] : [])].find(c => c.uid === f.uid);
    const ab = f.kind === 'ability' && card ? def(card).abilities?.[f.idx!] : undefined;
    const slots0 = f.kind === 'trigger' ? trigSlots(g.choice!.trig) : ab ? abilitySlots(ab) : card ? (f.alt === 'overload' ? [] : spellSlotsCast((f.fuse && fusedDef(def(card))) || def(card), typeof f.gift === 'number', !!f.kicked)) : [];
    const ms = f.kind === 'trigger' ? g.choice!.trig.modes : ab ? ab.modes : card ? def(card).spell?.modes : undefined;
    if (ms && !f.modes) { setPending(f); return; }
    const repeat = !!ms?.repeat && !!f.modes;
    const slots = repeat ? f.modes!.flatMap(i => modeRange(ms!, i).map(j => ms!.list.flatMap(md => md.tslots ?? [])[j])) : slots0;
    const active = repeat ? slots.map((_, i) => i) : ms ? f.modes!.flatMap(i => modeRange(ms, i)) : slots.map((_, i) => i);
    // optional slot with nothing legal: skip it
    while (f.ts.length < active.length) {
      const sl = slots[active[f.ts.length]]; if (!sl.opt) break;
      const any = [...g.players.map(q => ({ player: q.id })), ...g.players.flatMap(q => [...q.battlefield, ...q.graveyard].map(c => ({ card: c.uid }))), ...g.stack.map(it => ({ stack: it.id }))].some(t => validSlot(g, HUMAN, sl, t, { srcUid: f.kind !== 'cast' ? f.uid : undefined, taken: f.ts }));
      if (any) break; f = { ...f, ts: [...f.ts, undefined] };
    }
    if (f.ts.length < active.length) { setPending(f); return; }
    const full: (Target | undefined)[] = repeat ? f.ts : slots.map(() => undefined); if (!repeat) active.forEach((i, k) => (full[i] = f.ts[k]));
    if (f.kind === 'cast' && card && f.blightUids === undefined && wardBlightAmounts(g, HUMAN, full).length) { setPending(f); return; }
    if (f.kind === 'cast' && card && ((def(card).p3aPitch && f.p3aPitch === undefined) || (f.p3aDefiler === undefined && !!p3aDefilerMax(g, HUMAN, card)))) { setPending(f); return; }
    if ((f.kind === 'cast' || f.kind === 'ability') && card && f.p3aLifePips === undefined && p3aLifePipChoices(g, HUMAN, f) > 0) { setPending(f); return; }
    if (f.kind === 'ability' && card && abilitiesOf(g, card)[f.idx!]?.p3cDiscardX && (f.x ?? 0) > 0 && f.p3cDiscards === undefined) { setPending(f); return; }
    if (payArmed && f.kind !== 'trigger' && !f.payAsked) { setPending(f); return; }
    setPending(null);
    act(g => {
      if (f.kind === 'trigger') chooseTriggerTargets(g, full, f.modes);
      else if (f.kind === 'cast') { if (!(() => { const ok = castSpell(g, HUMAN, f.uid, { targets: full, modes: f.modes, x: f.alt === 'omni' ? 0 : f.x, kicked: f.kicked, blightPaid: f.blightPaid, blightUids: f.blightUids, free: f.alt === 'free', omni: f.alt === 'omni', surge: f.alt === 'surge', orPay: f.orPay, evoke: f.alt === 'evoke', overload: f.alt === 'overload', webSling: f.alt === 'web', warp: f.warp, morph: f.morph, impending: f.impending, sneak: f.sneak, teamwork: f.teamwork, exileAlt: f.alt === 'exile', useAlt: f.alt === 'altcost', door: f.door, replicate: f.replicate, squad: f.squad, sacs: f.sacs, gift: f.gift, fuse: f.fuse, prefer: f.prefer, p3aPitch: f.p3aPitch, p3aDefiler: f.p3aDefiler, p3aLifePips: f.p3aLifePips, bestow: f.p3dBestow, p3dFlashPay: f.p3dFlashPay, p4bGy: f.p4bGy }); if (ok) sfx('cast'); return ok; })()) flash("Couldn't cast that (targets or mana no longer valid)."); }
      else if (!activate(g, HUMAN, f.uid, f.idx!, { targets: full, modes: f.modes, x: f.x, crew: f.crew, prefer: f.prefer, p3aLifePips: f.p3aLifePips, discards: f.p3cDiscards })) flash("Couldn't activate that.");
    });
  }
  const targetClick = (t: Target) => {
    if (!g || !flow || !isTarget(t)) return false;
    advance({ ...flow, ts: [...flow.ts, t] }); return true;
  };
  const skipSlot = () => { if (flow && curSlot?.opt) advance({ ...flow, ts: [...flow.ts, undefined] }); };
  function startCast(c: Card, base: Partial<Flow> = {}) {
    if (!g) return;
    const d = def(c); const f: Flow = { kind: 'cast', uid: c.uid, ts: [], ...base };
    if (d.sneak && canCast(g, HUMAN, c, { sneak: true }) && !canCast(g, HUMAN, c)) f.sneak = true;
    if ((evokeCost(g, HUMAN, c) || d.webSling || d.freeCmdr || d.overload || d.exileAlt || (me!.hand.includes(c) && omniOn(g, HUMAN)) || (!!d.surge && canCast(g, HUMAN, c, { surge: true })) || canCast(g, HUMAN, c, { useAlt: true })) && f.alt === undefined) { const alts = ([['exile', !!d.exileAlt && canCast(g, HUMAN, c, { exileAlt: true })], ['overload', !!d.overload && canCast(g, HUMAN, c, { overload: true })], ['omni', me!.hand.includes(c) && omniOn(g, HUMAN) && canCast(g, HUMAN, c, { omni: true })], ['surge', !!d.surge && canCast(g, HUMAN, c, { surge: true })], ['free', !!d.freeCmdr && canCast(g, HUMAN, c, { free: true })], ['evoke', !!evokeCost(g, HUMAN, c) && canCast(g, HUMAN, c, { evoke: true })], ['web', !!d.webSling && canCast(g, HUMAN, c, { webSling: true })], ['altcost', canCast(g, HUMAN, c, { useAlt: true })]] as const).filter(x => x[1]).map(x => x[0]); const n = canCast(g, HUMAN, c); if (!alts.length) f.alt = ''; else if (!n && alts.length === 1) f.alt = alts[0]; else { setPending(f); return; } }
    if (d.costOr && f.orPay === undefined) { setPending(f); return; }
    if (d.teamwork !== undefined && !teamworkPick(g, HUMAN, c)) f.teamwork = false;
    if (d.kicker && !canCast(g, HUMAN, c, { kicked: true })) f.kicked = false;
    if (d.warp && me!.hand.includes(c) && f.warp === undefined) { const n = canCast(g, HUMAN, c), w = canCast(g, HUMAN, c, { warp: true }); if (n && !w) f.warp = false; else if (w && !n) f.warp = true; else { setPending(f); return; } }
    if (d.morph && (me!.hand.includes(c) || me!.command.includes(c)) && f.morph === undefined) { const n = canCast(g, HUMAN, c), w = canCast(g, HUMAN, c, { morph: true }); if (n && !w) f.morph = false; else if (w && !n) f.morph = true; else { setPending(f); return; } }
    if (d.impending && f.impending === undefined) { const n = canCast(g, HUMAN, c), w = canCast(g, HUMAN, c, { impending: true }); if (n && !w) f.impending = false; else if (w && !n) f.impending = true; else { setPending(f); return; } }
    if (d.kicker && f.kicked === undefined) { setPending(f); return; }
    if (d.bestow && f.p3dBestow === undefined) { const b = canCast(g, HUMAN, c, { bestow: true }); const n = canCast(g, HUMAN, c); if (b && n) { setPending(f); return; } f.p3dBestow = b && !n; }
    if (d.p3dFlashPay && f.p3dFlashPay === undefined) f.p3dFlashPay = !canCast(g, HUMAN, c) && canCast(g, HUMAN, c, { p3dFlashPay: true });
    if (d.optBlight && f.blightPaid === undefined) { setPending(f); return; }
    if (d.room && f.door === undefined) { const doors = d.room.doors.map((_, i) => i).filter(i => canCast(g, HUMAN, c, { ...f, door: i })); if (doors.length === 1) f.door = doors[0]; else { setPending(f); return; } }
    if (spellReplicate(g, HUMAN, d) && f.replicate === undefined) { const max = Array.from({ length: 9 }, (_, i) => i).filter(n => canCast(g, HUMAN, c, { kicked: f.kicked, warp: f.warp, door: f.door, x: f.x, replicate: n })).pop() ?? 0; if (max === 0) f.replicate = 0; else { setPending(f); return; } }
    if (d.squad && f.squad === undefined) { const max = Array.from({ length: 9 }, (_, i) => i).filter(n => canCast(g, HUMAN, c, { kicked: f.kicked, warp: f.warp, door: f.door, x: f.x, replicate: f.replicate, squad: n })).pop() ?? 0; if (max === 0) f.squad = 0; else { setPending(f); return; } }
    if (d.teamwork !== undefined && f.teamwork === undefined) { setPending(f); return; }
    begin2(f, c);
  }
  function startCast2(f: Flow, c: Card) { if (!g) return; const d = def(c); if (d.kicker && !canCast(g, HUMAN, c, { kicked: true, warp: f.warp })) f.kicked = false; if (d.kicker && f.kicked === undefined) { setPending(f); return; } begin2(f, c); }
  function begin2(f: Flow, c: Card) {
    if (!g) return;
    if (f.x === undefined && costOf(g, c).x) { setPending(f); return; }
    advance(f);
  }
  function pressStart(h: Hover, e: React.PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea, label')) return;
    const x = e.clientX, y = e.clientY;
    const timer = window.setTimeout(() => { pressRef.current = null; eatenRef.current = true; setHover(h); setZoom(h); }, 480);
    pressRef.current = { timer, x, y };
  }
  function pressMove(e: { clientX: number; clientY: number }) {
    const pr = pressRef.current; if (!pr) return;
    if (Math.hypot(e.clientX - pr.x, e.clientY - pr.y) > 12) { window.clearTimeout(pr.timer); pressRef.current = null; }
  }
  function pressEnd() { const pr = pressRef.current; if (!pr) return; window.clearTimeout(pr.timer); pressRef.current = null; }
  function eat() { if (!eatenRef.current) return false; eatenRef.current = false; return true; }
  function peek(h: Hover, o?: { zoom?: boolean }) { setHover(h); if (compact || o?.zoom) setZoom(h); }
  function clickHand(c: Card) {
    if (eat()) return;
    if (!g) return;
    if (g.decision?.key === 'cleanupDiscard' && g.decision.kind === 'pick' && g.decision.cards.some(x => x.uid === c.uid)) {
      setDiscardSel(s => s.includes(c.uid) ? s.filter(u => u !== c.uid) : [...s, c.uid]);
      return;
    }
    const hov = { id: c.id, uid: c.uid };
    setHover(hov);
    if (canPlayLand(g, HUMAN, c)) { sfx('land'); return act(g => playLand(g, HUMAN, c.uid)); }
    if (!(['', 'warp', 'morph', 'impending', 'sneak', 'evoke', 'free', 'webSling', 'overload', 'omni', 'surge'] as const).some(k => canCast(g, HUMAN, c, k ? { [k]: true } : {})) && !canCast(g, HUMAN, c, { exileAlt: true }) && !canCast(g, HUMAN, c, { useAlt: true }) && !canCast(g, HUMAN, c, { bestow: true }) && !canCast(g, HUMAN, c, { p3dFlashPay: true })) { peek(hov); return; }
    startCast(c);
  }
  function activateAb(c: Card, i: number) {
    if (!g || !canActivate(g, HUMAN, c, i)) return;
    const a = abilitiesOf(g, c)[i]; const f: Flow = { kind: 'ability', uid: c.uid, idx: i, ts: [] };
    if (a.station) {
      const cs = crewCands(g, HUMAN, c);
      if (cs.length === 1) f.crew = [cs[0].uid];
      else { setPending(f); return; }
    }
    if (a.mana?.x || a.loyX || a.sacX || a.p3cDiscardX) { setPending(f); return; }
    advance(f);
  }
  const canTapMana = (cs: Card[]) => !!g && (g.priority === HUMAN || g.castNow?.pid === HUMAN) && (!g.decision || g.decision.kind === 'cast') && !g.choice && !g.res && cs.some(c => c.owner === HUMAN && !c.tapped && !!def(c).mana?.[0] && def(c).mana![0].tap !== false && !def(c).mana![0].cost);
  const tapMana = (cs: Card[]) => { if (!canTapMana(cs)) return; const c = cs.find(x => !x.tapped)!; act(g => { tapForMana(g, HUMAN, c.uid); }); };
  function toggleAttacker(c: Card, to = curAtkTarget) {
    const w = atkWalker !== null && findCard(g!, atkWalker)?.owner === to ? atkWalker : undefined;
    const p = { ...atkPlan }; const pw = { ...atkPwPlan };
    if (p[c.uid] !== undefined && to === p[c.uid] && pw[c.uid] === w) { delete p[c.uid]; delete pw[c.uid]; }
    else if (canAttack(g!, c) && to !== undefined) { p[c.uid] = to; if (w !== undefined) pw[c.uid] = w; else delete pw[c.uid]; }
    setAtkPlan(p); setAtkPwPlan(pw);
  }
  function clickStack(cs: Card[]) {
    if (eat()) return;
    if (!g) return;
    if (spec) { setStackPick({ cards: cs, mode: 'target' }); return; }
    if (declaring && cs[0].owner === HUMAN) { setStackPick({ cards: cs, mode: 'attack' }); return; }
    if (blocking && cs[0].owner === HUMAN) { setStackPick({ cards: cs, mode: 'block' }); return; }
    setHover({ id: cs[0].id, uid: cs[0].uid });
    if (compact) setZoom({ id: cs[0].id, uid: cs[0].uid });
    setStackPick({ cards: cs, mode: 'view' });
  }
  function applyStackPick(cs: Card[], mode: 'attack' | 'block' | 'target' | 'view') {
    setStackPick(null);
    if (mode === 'target') { for (const c of cs) { if (spec) targetClick({ card: c.uid }); } return; }
    if (mode === 'attack') {
      const defn = curAtkTarget;
      if (defn === undefined) { flash('Choose an opponent to attack first, then pick how many of the stack attack.'); return; }
      const p = { ...atkPlan }; const w = { ...atkPwPlan };
      for (const c of cs) { if (canAttack(g!, c)) { p[c.uid] = defn; if (atkWalker !== null) w[c.uid] = atkWalker; } }
      setAtkPlan(p); setAtkPwPlan(w);
      return;
    }
    if (mode === 'block') { if (cs[0]) toggleBlocker(cs[0]); return; }
  }
  function clickPerm(c: Card) {
    if (eat()) return;
    if (blockHandled.current) { blockHandled.current = false; return; }
    if (!g) return;
    const hov: Hover = c.faceDown && c.owner !== HUMAN ? { id: 'face-down' } : { id: c.id, uid: c.uid };
    setHover(hov);
    if (spec) { targetClick({ card: c.uid }); return; }
    if (declaring && c.owner !== HUMAN && isType(c, 'Planeswalker')) { setAtkTarget(c.owner); setAtkWalker(atkWalker === c.uid ? null : c.uid); return; }
    if (c.owner === HUMAN && !declaring && !blocking && isType(c, 'Creature') && !abilitiesOf(g, c).length && canTapMana([c])) { tapMana([c]); return; }
    if (declaring && c.owner === HUMAN) return toggleAttacker(c);
    if (blocking) {
      if (c.owner === HUMAN && isType(c, 'Creature') && !c.tapped) { toggleBlocker(c); return; }
      if (c.attacking === HUMAN && selBlocker !== null) { const b = findCard(g, selBlocker)!; const r = blockReason(g, b, c); if (r) flash(r); else setBlkPlan({ ...blkPlan, [selBlocker]: c.uid }); setSelBlocker(null); }
      return;
    }
    if (compact) setZoom(hov);
  }
  function toggleBlocker(c: Card) {
    { if (blkPlan[c.uid] !== undefined) { const p = { ...blkPlan }; delete p[c.uid]; setBlkPlan(p); } else setSelBlocker(selBlocker === c.uid ? null : c.uid); }
  }
  function flash(m: string) { setToast(m); setTimeout(() => setToast(t => (t === m ? null : t)), 2600); }
  const canBlockerStart = (c: Card) => blocking && c.owner === HUMAN && isType(c, 'Creature') && !c.tapped;
  function blockDown(c: Card, e: React.PointerEvent) {
    if (!canBlockerStart(c)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    setSelBlocker(null);
    setBdrag({ uid: c.uid, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, over: null, moved: false, pointer: e.pointerType });
  }
  function cardDown(c: Card, e: React.PointerEvent) {
    blockHandled.current = false;
    blockDown(c, e);
    pressStart(c.faceDown && c.owner !== HUMAN ? { id: 'face-down' } : { id: c.id, uid: c.uid }, e);
  }
  function blockCtx(c: Card, e: React.MouseEvent) {
    e.preventDefault();
    if (!blocking) return;
    const p = { ...blkPlan };
    if (p[c.uid] !== undefined) delete p[c.uid]; else if (c.attacking === HUMAN) for (const [b, a] of Object.entries(p)) if (a === c.uid) delete p[+b];
    setBlkPlan(p); setSelBlocker(null);
  }
  dragRef.current = {
    move: e => {
      pressMove(e);
      if (!bdrag || !g) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-uid]') as HTMLElement | null;
      const u = el ? +el.dataset.uid! : NaN; const a = Number.isNaN(u) ? undefined : findCard(g, u);
      const slop = bdrag.pointer === 'touch' ? 16 : 8;
      setBdrag({ ...bdrag, x: e.clientX, y: e.clientY, over: a && a.attacking === HUMAN ? u : null, moved: bdrag.moved || Math.hypot(e.clientX - bdrag.x0, e.clientY - bdrag.y0) > slop });
    },
    up: () => {
      pressEnd();
      if (!bdrag || !g) return; const d = bdrag; setBdrag(null);
      if (eatenRef.current) return;
      const b = findCard(g, d.uid); if (!b) return;
      blockHandled.current = true;
      if (!d.moved) { toggleBlocker(b); return; }
      const p = { ...blkPlan };
      if (d.over !== null) { const r = blockReason(g, b, findCard(g, d.over)!); if (r) { flash(`${def(b).name} can't block ${def(findCard(g, d.over)!).name}: ${r}`); return; } p[d.uid] = d.over; }
      else delete p[d.uid];
      setBlkPlan(p);
    },
    cancel: () => { pressEnd(); setBdrag(null); },
  };
  useEffect(() => {
    const m = (e: PointerEvent) => dragRef.current.move(e), u = (e: PointerEvent) => dragRef.current.up(e), c = () => dragRef.current.cancel();
    window.addEventListener('pointermove', m); window.addEventListener('pointerup', u); window.addEventListener('pointercancel', c);
    return () => { window.removeEventListener('pointermove', m); window.removeEventListener('pointerup', u); window.removeEventListener('pointercancel', c); };
  }, []);
  function clickPlayer(pid: number) { if (spec) { targetClick({ player: pid }); return; } if (declaring && !g!.players[pid].lost && pid !== HUMAN) { setAtkTarget(pid); setAtkWalker(null); } }
  function dragStart(c: Card, e: DragEvent) {
    e.dataTransfer.setData('text/plain', String(c.uid)); e.dataTransfer.effectAllowed = 'move';
    if (!declaring && c.owner === HUMAN && me!.hand.includes(c) && spellSlots(def(c)).length && (canCast(g!, HUMAN, c) || canCast(g!, HUMAN, c, { bestow: true }) || canCast(g!, HUMAN, c, { p3dFlashPay: true }))) startCast(c);
  }
  function dropOn(t: Target, e: DragEvent | null) {
    e?.preventDefault?.();
    if (spec) { targetClick(t); return; }
    const uid = Number(e?.dataTransfer?.getData('text/plain'));
    if (declaring && t.player !== undefined && uid) { const c = me!.battlefield.find(x => x.uid === uid); if (c && canAttack(g!, c)) { setAtkPlan({ ...atkPlan, [uid]: t.player }); const pw = { ...atkPwPlan }; delete pw[uid]; setAtkPwPlan(pw); setAtkTarget(t.player); setAtkWalker(null); } }
    const w = declaring && t.card !== undefined ? findCard(g!, t.card) : undefined;
    if (w && uid && w.owner !== HUMAN && isType(w, 'Planeswalker')) { e?.stopPropagation?.(); const c = me!.battlefield.find(x => x.uid === uid); if (c && canAttack(g!, c)) { setAtkPlan({ ...atkPlan, [uid]: w.owner }); setAtkPwPlan({ ...atkPwPlan, [uid]: w.uid }); setAtkTarget(w.owner); setAtkWalker(w.uid); } }
  }
  const attackAll = () => { if (!g || curAtkTarget === undefined) return; const p = { ...atkPlan }; for (const c of me!.battlefield) if (canAttack(g, c) && p[c.uid] === undefined && power(g, c) > 0) p[c.uid] = curAtkTarget; setAtkPlan(p); if (atkWalker !== null && findCard(g, atkWalker)?.owner === curAtkTarget) { const pw = { ...atkPwPlan }; for (const u of Object.keys(p)) if (atkPlan[+u] === undefined) pw[+u] = atkWalker; setAtkPwPlan(pw); } };
  const confirmAttacks = () => { if (Object.keys(atkPlan).length) sfx('attack'); else sfx('ui'); act(g => { declareAttackers(g, HUMAN, Object.entries(atkPlan).map(([u, d]) => ({ uid: +u, defender: d, pw: atkPwPlan[+u] }))); }); setAtkPlan({}); setAtkPwPlan({}); setAtkWalker(null); };
  const confirmBlocks = () => { if (Object.keys(blkPlan).length) sfx('block'); else sfx('ui'); act(g => { declareBlockers(g, HUMAN, Object.entries(blkPlan).map(([b, a]) => ({ blocker: +b, attacker: a }))); }); setBlkPlan({}); setSelBlocker(null); };
  function attackWith(c: Card, defender: number, pwUid?: number) {
    if (!g || !canAttack(g, c)) { if (atkPlan[c.uid] !== undefined) { const p = { ...atkPlan }; const w = { ...atkPwPlan }; delete p[c.uid]; delete w[c.uid]; setAtkPlan(p); setAtkPwPlan(w); } return; }
    const same = atkPlan[c.uid] === defender && (atkPwPlan[c.uid] ?? undefined) === pwUid;
    const p = { ...atkPlan }; const w = { ...atkPwPlan };
    if (same) { delete p[c.uid]; delete w[c.uid]; }
    else { p[c.uid] = defender; if (pwUid !== undefined) w[c.uid] = pwUid; else delete w[c.uid]; setAtkWalker(pwUid ?? null); }
    // Aim the chosen defender even when the tap un-assigns the attacker, so the Duo defenders panel follows the tapped opponent.
    setAtkTarget(defender);
    setAtkPlan(p); setAtkPwPlan(w);
  }
  function moveBlocker(blocker: number, dir: -1 | 1) {
    const atk = blkPlan[blocker]; if (atk === undefined) return;
    const entries = Object.entries(blkPlan).map(([b, a]) => [+b, a] as [number, number]);
    const groupIdx = entries.map((e, i) => e[1] === atk ? i : -1).filter(i => i >= 0);
    const pos = groupIdx.findIndex(i => entries[i][0] === blocker);
    const swapPos = pos + dir;
    if (pos < 0 || swapPos < 0 || swapPos >= groupIdx.length) return;
    const next = [...entries];
    const ia = groupIdx[pos], ib = groupIdx[swapPos];
    [next[ia], next[ib]] = [next[ib], next[ia]];
    const plan: Record<number, number> = {};
    for (const [b, a] of next) plan[b] = a;
    setBlkPlan(plan);
  }
  const doPass = () => act(g => { pass(g, HUMAN); });
  const endTurn = () => { if (!g) return; setPassUntil(g.turn); act(g => { if (g.priority === HUMAN) pass(g, HUMAN); }); };

  // ---------- prompt + main action ----------
  type Btn = { label: string; run: () => void; key?: string; tone?: string };
  let prompt = ''; let tone = 'you'; let primary: Btn | null = null; const secondary: Btn[] = [];
  if (g && me) {
    const incoming = attackers(g).filter(a => a.attacking === HUMAN);
    const playable = me.hand.filter(c => canPlayLand(g, HUMAN, c) || canCast(g, HUMAN, c) || canCast(g, HUMAN, c, { warp: true }) || canCast(g, HUMAN, c, { back: true }) || canCast(g, HUMAN, c, { exileAlt: true }) || canCast(g, HUMAN, c, { bestow: true }) || canCast(g, HUMAN, c, { p3dFlashPay: true }) || canPlayLand(g, HUMAN, c, true)).length + me.command.filter(c => canCast(g, HUMAN, c)).length + me.battlefield.reduce((s, c) => s + abilitiesOf(g, c).filter((_, i) => canActivate(g, HUMAN, c, i)).length, 0);
    const topDesc = top ? `${top.label} (${g.players[top.controller].name}${top.target ? ` → ${describeTarget(g, top.target)}` : ''})` : '';
    if (!g.started) { prompt = `Opening hand: keep it, or mulligan for a fresh 7 (${me.mulligans === 0 ? 'the first mulligan is free' : `next one bottoms ${me.mulligans}`}).`; primary = { label: 'Keep hand', run: () => act(g => startGame(g)), key: 'Enter' }; if (me.mulligans < 6) secondary.push({ label: 'Mulligan', run: () => act(g => mulligan(g, HUMAN)) }); }
    else if (g.winner !== null) { prompt = g.winner === HUMAN ? '🏆 Victory! Every opponent is out.' : `${g.players[g.winner].name} wins the game.`; tone = 'end'; primary = { label: 'Play again', run: newMatch }; }
    else if (cleanupDiscard) {
      const need = cleanupDiscard.min;
      prompt = `${cleanupDiscard.text} ${discardSel.length}/${need} selected.`;
      tone = 'target';
      primary = { label: `Confirm (${discardSel.length}/${need})`, run: () => { if (discardSel.length !== need) return; const pick = [...discardSel]; setDiscardSel([]); act(g => { answerDecision(g, pick); }); } };
    }
    else if (humanDecision) { prompt = `❓ ${humanDecision.src ? `${CARDS[humanDecision.src]?.name}: ` : ''}${humanDecision.text}`; tone = 'target'; }
    else if (flow && flowStage && flowStage !== 'targets') { prompt = `${flowName}: ${flowStage === 'alt' ? 'choose how to cast it' : flowStage === 'warp' ? 'warp it?' : flowStage === 'morph' ? 'cast it face down?' : flowStage === 'impending' ? 'cast it for impending?' : flowStage === 'teamwork' ? 'use teamwork?' : flowStage === 'kicker' ? 'kick it?' : flowStage === 'gift' ? 'promise a gift?' : flowStage === 'door' ? 'choose a door to unlock' : flowStage === 'replicate' ? 'how many times to pay replicate?' : flowStage === 'squad' ? 'how many times to pay squad?' : flowStage === 'station' ? 'choose a creature to station it' : flowStage === 'broodship' ? 'sacrifice a land to cast it from the graveyard' : flowStage === 'x' ? 'choose X' : flowStage === 'pay' ? 'choose how to pay' : 'choose mode(s)'}`; tone = 'target'; }
    else if (flow && curSlot) {
      const n = flowActive.length; const k = flow.ts.length + 1;
      prompt = `${flow.kind === 'trigger' ? '⚡ Your trigger' : '🎯'} ${flowName}: choose ${curSlot.label ?? 'a target'}${n > 1 ? ` (target ${k} of ${n})` : ''}${curSlot.who === 'card' ? ' from a graveyard' : ''}. Legal targets glow green.`;
      tone = 'target';
      if (curSlot.opt) secondary.push({ label: 'Skip (no target)', run: skipSlot });
      if (flow.kind !== 'trigger') secondary.push({ label: 'Cancel', run: () => setPending(null), key: 'Esc' });
    }
    else if (blocking) { const dmg = incoming.reduce((s, a) => s + power(g, a), 0); prompt = `⚠ ${incoming.length} attacker${incoming.length > 1 ? 's' : ''}, ${dmg} damage coming at you. ${selBlocker !== null ? 'Now tap the attacker to block.' : 'Tap a creature, then tap the attacker it blocks. Drag works too.'}`; tone = 'danger'; const n = Object.keys(blkPlan).length; primary = { label: n ? `Confirm ${n} block${n > 1 ? 's' : ''}${short.length ? ' ⚠' : ''}` : 'No blocks', run: confirmBlocks, key: 'Enter' }; }
    else if (declaring) { const n = Object.keys(atkPlan).length; prompt = `⚔ Attack: tap an opponent to aim (now: ${curAtkTarget !== undefined ? g.players[curAtkTarget].name : '-'}), then tap your glowing creatures. ${layout.wide ? 'Pick an opponent on a creature row to send it there; their defenders are shown on the right.' : 'Drag onto an opponent works too.'}`; primary = { label: n ? `Attack with ${n}` : 'No attack', run: confirmAttacks, key: 'Enter', tone: n ? 'attack' : undefined }; secondary.push({ label: `All → ${curAtkTarget !== undefined ? g.players[curAtkTarget].name : ''}`, run: attackAll, key: 'A' }); }
    else if (myPriority && top) { prompt = `🔔 You have priority. Respond with an instant or ability, or pass. Top: ${topDesc}`; tone = 'prio'; primary = { label: 'Pass ▸ Resolve', run: doPass }; }
    else if (myPriority && myTurn && inMain) {
      prompt = `${g.step === 'main1' ? 'Main phase' : 'Second main phase'}: ${me.landPlayed ? 'land played' : me.hand.some(c => isType(c, 'Land')) ? 'play a land' : 'no land in hand'}${playable ? ` · ${playable} playable (glowing)` : ' · nothing affordable'}.`;
      if (g.step === 'main1') { primary = { label: 'To combat ⚔', run: doPass }; secondary.push({ label: 'End turn', run: endTurn, key: 'E' }); } else primary = { label: 'End turn', run: endTurn };
    }
    else if (myPriority) { prompt = `🔔 You have priority (${STEP_LABEL[g.step]}, ${poss(g, g.active)} turn). You can cast an instant or use an ability.`; tone = 'prio'; primary = { label: 'Pass', run: doPass }; }
    else if (me.lost) { prompt = 'You were eliminated. Watching the AI finish the game.'; tone = 'end'; }
    else { const who = g.priority !== null ? g.players[g.priority].name : g.players[g.active].name; prompt = top ? `${who} is considering a response to ${topDesc}…` : `${g.active === HUMAN ? 'Your' : `${g.players[g.active].name}'s`} turn · ${STEP_LABEL[g.step]}`; tone = 'wait'; }
  }

  // ---------- keyboard ----------
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.tagName === 'SELECT' || (e.target as HTMLElement)?.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (k === 'f') { toggleFs(); return; }
    if (k === '?' || k === 'h') { setModal(modal === 'help' ? null : 'help'); return; }
    if (k === 'escape') {
      if (zoom) { setZoom(null); return; }
      if (cmdChoice) { setCmdChoice(null); return; }
      if (modal) { setModal(null); return; }
      if (compact && logOpen) { setLogOpen(false); return; }
      if (compact && viewOpp !== null) { setViewOpp(null); return; }
      if (compact && stackOpen && g?.stack.length) { setStackOpen(false); return; }
      clearSel(); setAtkPlan({}); setBlkPlan({}); return;
    }
    if (modal || !g) return;
    if (k === 'l') setLogOpen(o => !o);
    if (k === ' ' ) { e.preventDefault(); primary?.run(); }
    if (k === 'enter' && primary?.key === 'Enter') { e.preventDefault(); primary.run(); }
    if (k === 'e') secondary.find(b => b.key === 'E')?.run() ?? (primary?.label === 'End turn' ? primary.run() : undefined);
    if (k === 'a' && declaring) attackAll();
  };
  useEffect(() => { const f = (e: KeyboardEvent) => keyRef.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);

  // ---------- setup screen ----------
  if (!g || !me) return (
    <div className="setup">
      <div className="setupscroll">
      <button className="fsbtn" onClick={toggleFs} title="Full screen (F)">{fs ? '⤡' : '⛶'} Full screen</button>
      <h1>Commander Arena</h1>
      <p className="sub">Four-player free-for-all Commander: you against three AI opponents. 40 life · 21 commander damage · commander tax · stack &amp; priority</p>
      <h3 className="dsec">Starter decks</h3>
      <div className="deckpick">{DECKS.slice(0, 4).map(d => { const c = CARDS[d.commander]; return (
        <button key={d.id} data-deck={d.id} className={`deckopt ${deck === d.id ? 'on' : ''}`} onClick={() => { setCmdChoice(null); setDeck(d.id); }} onDoubleClick={() => newMatch(d.id)}>
          <div className="dimg"><CardFace d={c} /></div><b>{d.name}</b><span>{c.name}</span><small>{c.text.split('\n').slice(-1)[0]}</small></button>); })}</div>
      <section className="deckgroup official" data-section="official">
        <h3 className="dsec">Official precons</h3>
        <p className="dnote">Wizards of the Coast products from Marvel Super Heroes Commander, Reality Fracture Commander, Foundations Commander, Star Trek Commander, Secrets of Strixhaven Commander, Final Fantasy Commander, Edge of Eternities Commander, and Lorwyn Eclipsed Commander. A deck that lists several commanders asks you to pick one before the game starts.</p>
        {OFFICIAL_SETS.map(s => { const open = openSets.has(s.set); return (
          <div key={s.set} className={`setgroup ${open ? 'open' : ''}`} data-set={s.set} data-open={open ? '1' : '0'}>
            <button type="button" className="sethead" aria-expanded={open} data-set-toggle={s.set} onClick={() => toggleSet(s.set)}>
              <span className="setchev" aria-hidden="true">{open ? '▾' : '▸'}</span>
              <span className="settitle">{s.setName} <span className="setcode">({s.set})</span></span>
              <span className="setcount">{s.decks.length} deck{s.decks.length === 1 ? '' : 's'}</span>
            </button>
            {open && <div className="deckpick precons">{s.decks.map(d => <PreconTile key={d.id} d={d} on={deck === d.id} pick={() => { setCmdChoice(null); setDeck(d.id); }} dbl={() => newMatch(d.id)} />)}</div>}
          </div>); })}
      </section>
      <section className="deckgroup custom" data-section="custom">
        <h3 className="dsec">Custom decks <span className="muted">({CUSTOM_PRESETS.length + saved.length})</span></h3>
        <p className="dnote">Your own lists, kept in this browser, including Namor the Sub-Mariner and Zurgo, Thunder's Decree. These are not official products.</p>
        <div className="deckpick mine">
          {CUSTOM_PRESETS.map(d => <PreconTile key={d.id} d={d} on={deck === d.id} pick={() => { setCmdChoice(null); setDeck(d.id); }} dbl={() => newMatch(d.id)} />)}
          {saved.map(d => { const c = CARDS[d.commander]; const lim = d.stats.limited; return (
            <div key={d.id} className={`deckopt saved ${deck === d.id ? 'on' : ''}`} onClick={() => { setCmdChoice(null); setDeck(d.id); }} onDoubleClick={() => newMatch(d.id)} data-deck={d.id}>
              <div className="dart" style={{ backgroundImage: d.art ? `url(${d.art})` : undefined }}><span className="dtag custom">Custom</span>{!d.legal && <span className="dtag casual" title="Not Commander-legal; saved for casual play">Casual</span>}</div>
              <b title={d.name}>{d.name}</b><span>{c?.name}</span>
              <small>{d.cards.length + 1} cards · {d.colors.join('') || 'C'}{lim ? <> · <span className="limtag" title="Cards whose rules text is simplified">{lim} limited</span></> : ' · fully supported'}{d.stats.swapped ? ` · ${d.stats.swapped} swapped` : ''}</small>
              <div className="dacts" onClick={e => e.stopPropagation()}>
                <button title="Rename" onClick={() => { const n = window.prompt("Rename deck", d.name); if (n?.trim()) setSaved(decks.renameDeck(d.id, n.trim())); }}>✎ Rename</button>
                <button title="Export as text (copies to clipboard and downloads)" onClick={() => { const t = decks.exportText(d); navigator.clipboard?.writeText(t).catch(() => {}); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = d.name.replace(/[^\w -]+/g, '') + '.txt'; a.click(); }}>⤓ Export</button>
                <button title="Delete" onClick={() => { if (window.confirm(`Delete "${d.name}"?`)) { setSaved(decks.deleteDeck(d.id)); if (deck === d.id) setDeck(DECKS[0].id); } }}>🗑</button>
              </div>
            </div>); })}
          <button className="deckopt addnew" onClick={() => setModal('import')}><span className="plus">＋</span><b>Import deck</b><small>Paste a list or load a .txt / .dek file. Saved here under Custom decks.</small></button>
        </div>
      </section>
      <p className="credit">Card images &amp; data courtesy of Scryfall. Magic: The Gathering is © Wizards of the Coast. Unofficial fan project.</p>
      </div>
      <div className="startbar">
        <div className="aiset" data-ai-picks>
          {aiPicks.map((pick, i) => <label key={i} className="airow"><span>AI {i + 1}</span>
            <select data-ai={i + 1} aria-label={`AI ${i + 1} deck`} value={pick} onChange={e => setAiPicks(prev => { const next = prev.map((p, j) => j === i ? e.target.value : p); localStorage.setItem('ca_ai_picks', JSON.stringify(next)); return next; })}>
              <option value={AI_RANDOM}>Random</option>
              <optgroup label="Starter decks">{STARTERS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>
              {OFFICIAL_SETS.map(s => <optgroup key={s.set} label={`${s.setName} (${s.set})`}>{s.decks.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>)}
              <optgroup label="Custom decks">{[...CUSTOM_PRESETS, ...saved].map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>
            </select></label>)}
        </div>
        <button className="big" onClick={() => newMatch()}>Start game ▶</button>
      </div>
      {cmdChoice && <div className="modal choice" data-commander-choice={cmdChoice.deckId} onClick={() => setCmdChoice(null)}><div className="mbox cmdbox" onClick={e => e.stopPropagation()}>
        <h2>Choose your commander</h2>
        <p className="csub">{DECKS.find(d => d.id === cmdChoice.deckId)?.name} lists {cmdChoice.faces.length} possible commanders. One starts in the command zone. The others are shuffled into your library, so the deck stays 100 cards.</p>
        <div className="cmdpick">{cmdChoice.faces.map(id => { const c = CARDS[id]; return (
          <button key={id} data-pick-commander={id} onClick={() => beginMatch(cmdChoice.deckId, id)}>
            <CardFace d={c} /><b>{c.name}</b><span>{c.typeLine?.replace(/^Legendary Creature — /, '')}</span>
          </button>); })}</div>
        <div className="cbtns"><button className="sec" onClick={() => setCmdChoice(null)}>Cancel</button></div>
      </div></div>}
      {modal === 'import' && <ImportDialog close={() => setModal(null)} art={img => img ? <img className="cimg" src={img} alt="" /> : <div className="frame" />} saved={d => { setSaved(decks.saveDeck(d)); setDeck(d.id); setModal(null); }} />}
      {compact && (!!cmdChoice || modal === 'import') && <BackButton onClick={() => { setCmdChoice(null); if (modal === 'import') setModal(null); }} />}
    </div>
  );

  // ---------- table ----------
  const dragSrc = bdrag?.moved ? bdrag.uid : selBlocker;
  const why = (c: Card): string | null => {
    if (!blocking || c.attacking !== HUMAN) return null;
    const full = bdrag?.moved ? bdrag.over === c.uid : false; // full reason only on the hovered attacker
    if (dragSrc !== null) { const r = blockReason(g, findCard(g, dragSrc)!, c); if (r) return '✕ ' + (full ? r : r.split(':')[0]); }
    if (short.includes(c.uid)) return full || dragSrc === null ? '⚠ Menace: add 1 more blocker' : '⚠ Menace';
    if (dragSrc !== null) return hasKw(c, 'menace') && !Object.values(blkPlan).includes(c.uid) ? (full ? '✓ Menace: needs 2+ blockers' : '✓ Menace') : (full ? '✓ Drop to block' : '✓ Tap');
    return null;
  };
  const permCls = (c: Card) => {
    const out: string[] = [];
    if (atkPlan[c.uid] !== undefined || blkPlan[c.uid] !== undefined) out.push('planned');
    if (selBlocker === c.uid) out.push('selected');
    if (isTarget({ card: c.uid })) out.push('targetable');
    if (declaring && canAttack(g, c) && atkPlan[c.uid] === undefined) out.push('canact');
    if (blocking && c.owner === HUMAN && isType(c, 'Creature') && !c.tapped && blkPlan[c.uid] === undefined && dragSrc === null) out.push('canact');
    if (blocking && dragSrc !== null && c.attacking === HUMAN) out.push(blockReason(g, findCard(g, dragSrc)!, c) ? 'badtarget' : 'targetable');
    if (bdrag?.moved && bdrag.over === c.uid) out.push('dragover');
    if (bdrag?.uid === c.uid && bdrag.moved) out.push('dragging');
    return out.join(' ');
  };
  const views: BoardViews = {
    zoom: !!zoom,
    zone: !!(modal && typeof modal === 'object'),
    menu: modal === 'settings' || modal === 'help' || modal === 'tips',
    log: compact && logOpen,
    stack: false,
    board: compact && viewOpp !== null,
  };
  function goBack() {
    if (zoom) { setZoom(null); return; }
    if (modal && (typeof modal === 'object' || modal === 'settings' || modal === 'help' || modal === 'tips' || modal === 'import')) { setModal(null); return; }
    if (compact && logOpen) { setLogOpen(false); return; }
    if (compact && viewOpp !== null) { setViewOpp(null); return; }
    if (compact && stackOpen && g?.stack.length) setStackOpen(false);
  }
  const focusOpp = (pid: number) => setViewOpp(pid);
  const wide = layout.wide;
  const ui: UI = { canTapMana, tapMana, g, cardDown, blockCtx, why, setHover, clickPerm, clickStack, permCls, activateAb, isTarget, dropOn, dragStart, clickPlayer, atkPlan, atkPw: atkPwPlan, atkWalker, atkTarget: curAtkTarget, declaring, openZone: (pid, zone) => setModal({ pid, zone }), clickCommand: clickHand, compact, wide, targeting: !!spec, viewOpp: compact ? viewOpp : null, toggleBoard: pid => setViewOpp(viewOpp === pid ? null : pid), focusOpp, pressStart, eat, peek, previewCard: h => { setHover(h); if (compact) setZoom(h); }, castCommander: c => { setZoom(null); startCast(c); }, unlockDoor: (c, i) => act(g => unlockDoor(g, HUMAN, c.uid, i)), stackOpen, toggleStack: () => setStackOpen(o => !o) };
  const hand = me.hand; const n = hand.length;

  return (
    <div className={`app ${anim === 'off' ? 'noanim' : anim === 'full' ? 'anim anim-full' : 'anim'} ${logOpen ? 'logopen' : 'logclosed'} ${blocking ? 'isblocking' : ''} ${compact && viewOpp !== null ? 'oppopen' : ''} ${cleanupDiscard ? 'discarding' : ''} ${wide && (declaring || blocking) ? 'incombat' : ''}`} data-compact={compact ? '1' : '0'} data-wide={wide ? '1' : '0'} data-anim={anim} data-sound={sound ? 'on' : 'off'} data-discard-need={cleanupDiscard?.min} data-discard-sel={cleanupDiscard ? discardSel.length : undefined}>
      <header>
        <b className="logo">Commander Arena</b>
        <div className="turninfo" style={{ borderColor: PCOLORS[g.active] }}>Turn {Math.ceil(g.turn / 4) || 1}<small> ({g.turn})</small> · <b style={{ color: PCOLORS[g.active] }}>{g.active === HUMAN ? 'Your turn' : `${g.players[g.active].name}'s turn`}</b></div>
        {g.dayNight && <span className="autopass" title="The game's day or night designation">{g.dayNight === 'day' ? '☀ Day' : '🌙 Night'}</span>}
        <div className="phasebar">{SHOWN_STEPS.map(s => <span key={s} className={`ph ${s === g.step || (s === 'damage' && g.step === 'firstStrike') ? 'cur' : ''} ${STEPS.indexOf(s) < STEPS.indexOf(g.step) ? 'done' : ''}`}>{compact ? (PHASE_SHORT[s] ?? STEP_LABEL[s]) : STEP_LABEL[s]}</span>)}</div>
        {passUntil === g.turn && <span className="autopass">⏩ Auto-passing this turn</span>}
        {stopAll && <span className="autopass hold">✋ Holding priority</span>}
        <button className="ghost logbtn" onClick={() => setLogOpen(o => !o)}>{logOpen ? 'Close log' : 'Log'}</button>
        {g && <button type="button" className="ghost soundtoggle" data-sound-toggle={sound ? 'on' : 'off'} title={sound ? 'Mute sound' : 'Unmute sound'} onClick={() => pickSound(!sound)}><span aria-hidden="true">{sound ? '🔊' : '🔇'}</span><span className="deskonly"> {sound ? 'Sound' : 'Muted'}</span></button>}
        <button className="ghost" onClick={() => setModal('settings')} title="Settings">⚙ Settings</button>
        <button className="ghost deskonly" onClick={() => setModal('help')} title="Keyboard shortcuts (?)">⌨ Keys</button>
        <button className="ghost deskonly" onClick={toggleFs} title="Full screen (F)">{fs ? '⤡ Exit full screen' : '⛶ Full screen'}</button>
        <button className="ghost" onClick={() => { setZoom(null); setViewOpp(null); gref.current = null; bump(); }}>Quit</button>
      </header>

      <main className="table">
        {wide && declaring && <AttackDock g={g} plan={atkPlan} pw={atkPwPlan} target={curAtkTarget} onAim={pid => { setAtkTarget(pid); setAtkWalker(null); }} onAll={attackAll} onPreview={c => { setHover({ id: c.id, uid: c.uid }); if (compact) setZoom({ id: c.id, uid: c.uid }); }} onAttack={attackWith} />}
        {wide && blocking && <BlockDock g={g} plan={blkPlan} selected={selBlocker} onPick={toggleBlocker} onAssign={uid => { if (selBlocker === null) return; const b = findCard(g, selBlocker); const a = findCard(g, uid); if (!b || !a) return; const r = blockReason(g, b, a); if (r) flash(r); else setBlkPlan({ ...blkPlan, [selBlocker]: uid }); setSelBlocker(null); }} onUnassign={uid => { const p = { ...blkPlan }; delete p[uid]; setBlkPlan(p); }} onMove={moveBlocker} onPreview={c => { setHover({ id: c.id, uid: c.uid }); if (compact) setZoom({ id: c.id, uid: c.uid }); }} />}
        {compact && viewOpp !== null && <OppBoardView ui={ui} pid={viewOpp} />}
        <div className="opps">{[1, 2, 3].map(i => <OppPanel key={i} ui={ui} pid={i} />)}</div>
        <div className="centercol">
        <div className={`prompt ${tone}`}><span>{prompt}</span></div>
        <StackView g={g} ui={ui} />
        </div>
        <section className={`player me ${g.active === HUMAN ? 'active' : ''} ${isTarget({ player: HUMAN }) ? 'targetable' : ''}`} style={{ ['--pc' as string]: PCOLORS[0] }} data-player={HUMAN}
          onClick={() => isTarget({ player: HUMAN }) && targetClick({ player: HUMAN })} onDragOver={e => { if (isTarget({ player: HUMAN })) e.preventDefault(); }} onDrop={e => dropOn({ player: HUMAN }, e)}>
          {wide ? <GlanceBoard ui={ui} pid={HUMAN} /> : <><div className="meside"><PlayerHeader ui={ui} pid={HUMAN} big /><CmdDamage g={g} pid={HUMAN} /><Emblems g={g} pid={HUMAN} /><PlayerCurses g={g} pid={HUMAN} /></div>
          <Battlefield ui={ui} pid={HUMAN} /></>}
        </section>
        <div className="handdock">
        <div className="hand" style={{ ['--n' as string]: n }}>
          {(() => { const top = me.library[me.library.length - 1]; if (!top || (!topLook(g, HUMAN) && !topCastable(g, HUMAN, top))) return null; const ok = topCastable(g, HUMAN, top) && (canCast(g, HUMAN, top) || canCast(g, HUMAN, top, { omni: true })); return (
            <div key={top.uid} data-hand={top.uid} className={`hcard ${ok ? 'playable' : ''}`} title="Top of your library" onPointerDown={e => pressStart({ id: top.id, uid: top.uid }, e)} onContextMenu={e => e.preventDefault()} onClick={() => { if (eat()) return; if (ok) startCast(top); else peek({ id: top.id, uid: top.uid }); }} onMouseEnter={() => setHover({ id: top.id })} onMouseLeave={() => setHover(null)}>
              <div className="hinner"><CardFace d={def(top)} /></div><div className="handab"><span>Top of library</span></div></div>); })()}
          {hand.map((c, i) => { const ok = canPlayLand(g, HUMAN, c) || canCast(g, HUMAN, c) || canCast(g, HUMAN, c, { warp: true }) || canCast(g, HUMAN, c, { sneak: true }) || canCast(g, HUMAN, c, { back: true }) || canPlayLand(g, HUMAN, c, true) || canForetell(g, HUMAN, c) || canNinjutsu(g, HUMAN, c) || canCast(g, HUMAN, c, { evoke: true }) || canCast(g, HUMAN, c, { free: true }) || canCast(g, HUMAN, c, { webSling: true }) || canCast(g, HUMAN, c, { overload: true }) || canCast(g, HUMAN, c, { exileAlt: true }) || canCast(g, HUMAN, c, { fuse: true }) || canCast(g, HUMAN, c, { bestow: true }) || canCast(g, HUMAN, c, { p3dFlashPay: true }); const off = i - (n - 1) / 2; return (
            <div key={c.uid} data-hand={c.uid} data-discarding={discardSel.includes(c.uid) ? '1' : undefined} className={`hcard ${ok && !cleanupDiscard ? 'playable' : ''} ${pending?.uid === c.uid ? 'selected' : ''} ${discardSel.includes(c.uid) ? 'discarding' : ''}`} style={{ ['--r' as string]: `${off * Math.min(4, 24 / Math.max(n, 1))}deg`, ['--y' as string]: `${Math.abs(off) * Math.abs(off) * 0.25}vh`, zIndex: i + 1 }}
              draggable={!compact && ok && spellSlots(def(c)).length > 0} onDragStart={e => dragStart(c, e)} onDragEnd={() => { /* keep pending if not dropped on target */ }}
              onPointerDown={e => pressStart({ id: c.id, uid: c.uid }, e)} onContextMenu={e => e.preventDefault()}
              onClick={() => clickHand(c)} onMouseEnter={() => setHover({ id: c.id, uid: c.uid })} onMouseLeave={() => setHover(null)}>
              <div className="hinner"><CardFace d={def(c)} />{discardSel.includes(c.uid) && <span className="discardmark">Discard</span>}</div>
              {(() => { const b = def(c).back; const bs: ReactElement[] = [];
                if (b && backCastable(g, HUMAN, c) && canCast(g, HUMAN, c, { back: true })) bs.push(<button key="b" data-back={c.uid} title={b.name} onMouseEnter={e => { e.stopPropagation(); setHover({ id: b.id }); }} onClick={e => { e.stopPropagation(); flipFace(c); startCast(c); }}>▶ {b.aftermath ? 'Aftermath' : b.adventure ? 'Adventure' : def(c).split ? 'Other half' : 'Back'}: {b.name.length > 18 ? b.name.slice(0, 16) + '…' : b.name}</button>);
                if (def(c).fuse && canCast(g, HUMAN, c, { fuse: true })) bs.push(<button key="fuse" data-fuse={c.uid} title={`Cast both halves (${costText(costOf(g, c, { fuse: true }))})`} onClick={e => { e.stopPropagation(); startCast(c, { fuse: true }); }}>⚡ Fuse {costText(costOf(g, c, { fuse: true }))}</button>);
                if (b && canPlayLand(g, HUMAN, c, true)) bs.push(<button key="l" data-backland={c.uid} title={b.name} onMouseEnter={e => { e.stopPropagation(); setHover({ id: b.id }); }} onClick={e => { e.stopPropagation(); sfx('land'); act(g => playLand(g, HUMAN, c.uid, true)); }}>⛰ Play {b.name.length > 18 ? b.name.slice(0, 16) + '…' : b.name}</button>);
                if (canForetell(g, HUMAN, c)) bs.push(<button key="f" data-foretell={c.uid} title="Pay {2}: exile it face down; cast it on a later turn for its foretell cost" onClick={e => { e.stopPropagation(); act(g => foretell(g, HUMAN, c.uid)); }}>Foretell {'{2}'}</button>);
                if (canNinjutsu(g, HUMAN, c)) bs.push(<button key="nj" data-ninjutsu={c.uid} title="Return an unblocked attacker you control to hand: put this card onto the battlefield tapped and attacking" onClick={e => { e.stopPropagation(); const rets = sneakRets(g, HUMAN); const ret = rets[0]; if (ret) act(gg => ninjutsu(gg, HUMAN, c.uid, ret.uid)); }}>Ninjutsu {costText(def(c).ninjutsu!)}</button>);
                return bs.length ? <div className="handab">{bs}</div> : null; })()}
              {abilitiesOf(g, c).some(a => a.zone === 'hand') && <div className="handab">{abilitiesOf(g, c).map((a, i) => a.zone === 'hand' ? <button key={i} data-handab={i} disabled={!canActivate(g, HUMAN, c, i)} title={a.label} onClick={e => { e.stopPropagation(); activateAb(c, i); }}>{abCost(a)}: {a.label.length > 22 ? a.label.slice(0, 20) + '…' : a.label}</button> : null)}</div>}
            </div>); })}
        </div>
        </div>
        <div className="actionbar">
          {secondary.map(b => <button key={b.label} className="sec" onClick={b.run}>{b.label}{b.key && <kbd>{b.key}</kbd>}</button>)}
          {g?.started && g.winner === null && <button type="button" className={`sec${payArmed ? ' on' : ''}`} data-pay-mana={payArmed ? 'choose' : 'auto'} onClick={() => setPayArmed(a => !a)}>{payArmed ? 'Pay mana: choose' : 'Pay mana: auto'}</button>}
          <button className={`primary ${primary ? '' : 'waiting'} ${primary?.tone ?? tone}`} data-discard-confirm={cleanupDiscard ? '1' : undefined} disabled={!primary || (!!cleanupDiscard && discardSel.length !== cleanupDiscard.min)} onClick={() => primary?.run()}>
            {primary ? <>{primary.label}<kbd>Space</kbd></> : <span className="spin">Waiting…</span>}
          </button>
        </div>
        {(() => { const gy = [...me.graveyard, ...me.exile, ...g.players.flatMap(q => q.id === HUMAN ? [] : q.graveyard)].flatMap(c => [
          ...(castZone(g, HUMAN, c) && canCast(g, HUMAN, c) ? [<button key={`c${c.uid}`} data-gycast={c.uid} onClick={() => startCast(c)} onMouseEnter={() => setHover({ id: c.id })} onMouseLeave={() => setHover(null)}>{castZone(g, HUMAN, c) === 'mayhem' ? '▶ Mayhem' : castZone(g, HUMAN, c) === 'flashback' ? (def(c).flashback ? '↺ Flashback' : '♫ Harmonize') : c.p4bAirbend && me.exile.includes(c) ? '▶ Airbend {2}' : '▶ Cast'} {def(c).name}{g.players.some(q => q.id !== HUMAN && q.graveyard.includes(c)) ? ` (${g.players.find(q => q.graveyard.includes(c))!.name}'s graveyard)` : ''}</button>] : []),
          ...(me.graveyard.includes(c) && castZone(g, HUMAN, c) !== 'graveyard' && castZone(g, HUMAN, c) && canCast(g, HUMAN, c, { p4bGy: true }) ? [<button key={`p4b${c.uid}`} data-gycast={c.uid} data-p4bgy={c.uid} onClick={() => startCast(c, { p4bGy: true })} onMouseEnter={() => setHover({ id: c.id })} onMouseLeave={() => setHover(null)}>▶ Cast {def(c).name} (any graveyard)</button>] : []),
          ...(backCastable(g, HUMAN, c) && canCast(g, HUMAN, c, { back: true }) ? [<button key={`ab${c.uid}`} data-aftermath={c.uid} onClick={() => { flipFace(c); startCast(c); }} onMouseEnter={() => setHover({ id: def(c).back?.id ?? c.id })} onMouseLeave={() => setHover(null)}>▶ Aftermath {def(c).back?.name ?? def(c).name}</button>] : []),
          ...abilitiesOf(g, c).map((a, i) => a.zone === 'graveyard' && canActivate(g, HUMAN, c, i) ? <button key={`a${c.uid}-${i}`} onClick={() => activateAb(c, i)} onMouseEnter={() => setHover({ id: c.id })} onMouseLeave={() => setHover(null)}>🪦 {def(c).name}: {abCost(a)}</button> : null).filter(Boolean)]);
          return gy.length ? <div className="gyplay">{gy}</div> : null; })()}
      </main>

      <aside>
        <Preview g={g} h={hover} compact={compact} />
        <div className="logwrap">
          <button className="loghead" onClick={() => setLogOpen(o => !o)}>Game log <span>{logOpen ? '▾ hide (L)' : '▸ show (L)'}</span></button>
          {logOpen && <div className="log" ref={el => { if (el) el.scrollTop = el.scrollHeight; }}>
            {g.log.slice(-150).map((l, i) => { const m = l.match(/^T(\d+) (.*)$/); const txt = m ? m[2] : l; const pl = g.players.find(p => txt.startsWith(p.name)); return (
              <div key={i} className={`le ${txt.startsWith('---') ? 'turnsep' : ''} ${/loses|wins/.test(txt) ? 'big' : ''} ${txt.startsWith('⚡') ? 'trig' : ''} ${/countered|fizzles/.test(txt) ? 'ctr' : ''}`} style={pl ? { borderLeftColor: PCOLORS[pl.id] } : undefined}>{youGrammar(txt.replace(/---/g, '').trim())}</div>); })}
          </div>}
        </div>
      </aside>

      {compact && logOpen && <button type="button" className="sheetback" aria-label="Close log" onClick={() => setLogOpen(false)} />}
      {zoom && <CardZoom g={g} h={zoom} close={() => setZoom(null)} onActivate={activateAb} onCast={c => { setZoom(null); startCast(c); }} />}
      {compact && needsBack(views) && <BackButton onClick={goBack} />}
      <Arrows g={g} plan={atkPlan} blk={blkPlan} pw={atkPwPlan} aim={flow && flow.ts.some(Boolean) ? { uid: flow.uid, targets: flow.ts } : undefined} />
      {bdrag?.moved && <DragLine uid={bdrag.uid} x={bdrag.x} y={bdrag.y} color={bdrag.over === null ? '#9ec3ff' : blockReason(g, findCard(g, bdrag.uid)!, findCard(g, bdrag.over)!) ? '#ef5350' : '#42a5f5'} />}
      {toast && <div className="toast">{toast}</div>}
      {g && !hintsBlocked() && hintTick >= 0 && (() => { const id = nextHint(g, declaring); return id ? <CoachHint id={id} onDismiss={d => { dismissHint(d); setHintTick(n => n + 1); }} /> : null; })()}
      {stackPick && g && <StackPicker g={g} cards={stackPick.cards} mode={stackPick.mode} defender={curAtkTarget !== undefined ? g.players[curAtkTarget]?.name : undefined} Face={CardFace} onCancel={() => setStackPick(null)} onPick={(cs, mode) => applyStackPick(cs, mode)} />}
      {blockDec && p3cCurtain && blockDec.p3cHidden && blockDec.pid !== HUMAN ? <div className="modal" data-dialog="pass-device"><div className="mbox"><h3>Pass the device to {g!.players[blockDec.pid].name}</h3><p className="csub">This choice looks at hidden cards. Only {g!.players[blockDec.pid].name} should look at the screen.</p><div className="cbtns"><button className="big" data-ans="reveal-choice" onClick={() => setP3cCurtain(false)}>I'm {g!.players[blockDec.pid].name} — show my choice</button></div></div></div> : blockDec && <DecisionDialog key={blockDec.key + blockDec.kind} g={g} d={blockDec} castNow={u => { const c = g.players[HUMAN].exile.find(x => x.uid === u); if (c) startCast(c); }} answer={a => act(g => { answerDecision(g, a); })} Face={CardFace} setHover={id => setHover(id ? { id } : null)} onPeek={id => { setHover({ id }); setZoom({ id }); }} />}
      {!blockDec && flow && flowStage === 'alt' && flowCard && <AltCostDialog name={flowName} opts={[...(canCast(g, HUMAN, flowCard) ? [{ k: '', label: `Cast normally: ${costText(def(flowCard).cost)}` }] : []), ...(def(flowCard).exileAlt && canCast(g, HUMAN, flowCard, { exileAlt: true }) ? [{ k: 'exile', label: `Exile ${def(flowCard).exileAlt!.n} blue cards instead of paying its mana cost` }] : []), ...(me.hand.includes(flowCard) && omniOn(g, HUMAN) && canCast(g, HUMAN, flowCard, { omni: true }) ? [{ k: 'omni', label: 'Cast without paying its mana cost (Omniscience)' }] : []), ...(def(flowCard).surge && canCast(g, HUMAN, flowCard, { surge: true }) ? [{ k: 'surge', label: `Surge: ${costText(def(flowCard).surge!)}` }] : []), ...(def(flowCard).freeCmdr && canCast(g, HUMAN, flowCard, { free: true }) ? [{ k: 'free', label: 'Cast it free (you control a commander)' }] : []), ...(evokeCost(g, HUMAN, flowCard) && canCast(g, HUMAN, flowCard, { evoke: true }) ? [{ k: 'evoke', label: `Evoke: ${costText(evokeCost(g, HUMAN, flowCard)!)}${def(flowCard).evokeExile ? ` — exile a ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as const)[def(flowCard).evokeExile!]} card from your hand` : ''} — sacrificed when it enters` }] : []), ...(canCast(g, HUMAN, flowCard, { useAlt: true }) ? [{ k: 'altcost', label: altCostLabel(g, HUMAN, flowCard) }] : []), ...(def(flowCard).overload && canCast(g, HUMAN, flowCard, { overload: true }) ? [{ k: 'overload', label: `Overload: ${costText(def(flowCard).overload!.cost)} — "target" becomes "each"` }] : []), ...(def(flowCard).webSling && canCast(g, HUMAN, flowCard, { webSling: true }) ? [{ k: 'web', label: `Web-slinging: ${costText(def(flowCard).webSling!)} — return a tapped creature you control to hand` }] : [])]} cancel={() => setPending(null)} pick={k => startCast(flowCard, { alt: k as Flow['alt'] })} />}
      {!blockDec && flow && flowStage === 'or' && flowCard && <AltCostDialog name={flowName} opts={[{ k: 'sac', label: 'Sacrifice a legendary creature' }, { k: 'pay', label: `Pay {${def(flowCard).costOr!.pay}} instead` }]} cancel={() => setPending(null)} pick={k => startCast(flowCard, { ...flow, orPay: k === 'pay' })} />}
      {!blockDec && flow && flowStage === 'warp' && flowCard && <WarpDialog name={flowName} cost={costText(def(flowCard).warp!)} normal={costText(def(flowCard).cost)} cancel={() => setPending(null)} pick={w => startCast2({ ...flow, warp: w }, flowCard)} />}
      {!blockDec && flow && flowStage === 'morph' && flowCard && <WarpDialog name={flowName} cost="{3}" normal={costText(def(flowCard).cost)} yes="Cast face down" blurb="Cast it face down as a 2/2 colorless creature for {3}? You can turn it face up later by paying its morph cost." cancel={() => setPending(null)} pick={w => startCast(flowCard, { ...flow, morph: w })} />}
      {!blockDec && flow && flowStage === 'impending' && flowCard && def(flowCard).impending && <WarpDialog name={flowName} cost={costText(def(flowCard).impending!.cost)} normal={costText(def(flowCard).cost)} yes="Impending" blurb={`Cast it for its impending cost? It enters with ${def(flowCard).impending!.n} time counters and isn't a creature until the last one is removed.`} cancel={() => setPending(null)} pick={w => startCast(flowCard, { ...flow, impending: w })} />}
      {!blockDec && flow && flowStage === 'teamwork' && flowCard && <TeamworkDialog name={flowName} n={def(flowCard).teamwork!} cancel={() => setPending(null)} pick={t => begin2({ ...flow, teamwork: t }, flowCard)} />}
      {!blockDec && flow && flowStage === 'p3aPitch' && flowCard && <PitchCostDialog name={flowName} color={{ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' }[def(flowCard).p3aPitch!.color] ?? 'colored'} less={def(flowCard).p3aPitch!.less} cards={p3aPitchCands(g, HUMAN, flowCard)} cancel={() => setPending(null)} pick={uids => advance({ ...flow, p3aPitch: uids })} />}
      {!blockDec && flow && flowStage === 'p3aDefiler' && flowCard && (() => { const df = p3aDefilerMax(g, HUMAN, flowCard)!; return <CountChoiceDialog name={flowName} sub={`As an additional cost, you may pay ${df.life} life for each Defiler. This spell costs {${df.color}} less for each time you paid life this way.`} max={df.n} label={n => n ? `Pay ${df.life * n} life` : "Don't pay life"} cancel={() => setPending(null)} pick={n => advance({ ...flow, p3aDefiler: n })} />; })()}
      {!blockDec && flow && flowStage === 'p3cDiscard' && flowCard && <DiscardCostDialog name={flowName} n={flow.x ?? 0} cards={me!.hand.filter(c => c.uid !== flowCard.uid)} pick={uids => advance({ ...flow, p3cDiscards: uids })} cancel={() => setPending(null)} />}
      {!blockDec && flow && flowStage === 'p3aLife' && flowCard && (() => { const n = p3aLifePipChoices(g, HUMAN, flow); return <CountChoiceDialog name={flowName} sub="For each colored mana symbol K'rrik lets you replace, you may pay 2 life rather than pay that mana." max={n} label={k => k ? `Pay ${2 * k} life for ${k} symbol${k > 1 ? 's' : ''}` : 'Pay with mana'} cancel={() => setPending(null)} pick={k => advance({ ...flow, p3aLifePips: k })} />; })()}
      {!blockDec && flow && flowStage === 'p3dBestow' && flowCard && <BestowDialog name={flowName} cost={costText(def(flowCard).bestow!)} normal={costText(def(flowCard).cost)} cancel={() => setPending(null)} pick={b => startCast2({ ...flow, p3dBestow: b }, flowCard)} />}
      {!blockDec && flow && flowStage === 'kicker' && flowCard && <KickerDialog name={flowName} cost={costText(def(flowCard).kicker!)} cancel={() => setPending(null)} pick={k => begin2({ ...flow, kicked: k }, flowCard)} />}
      {!blockDec && flow && flowStage === 'gift' && flowCard && <GiftDialog name={flowName} opponents={opponents(g, HUMAN).map(p => ({ id: p.id, name: p.name }))} cancel={() => setPending(null)} pick={to => begin2({ ...flow, gift: to }, flowCard)} />}
      {!blockDec && flow && flowStage === 'blight' && flowCard && <BlightCostDialog name={flowName} n={def(flowCard).optBlight!} creatures={me.battlefield.filter(c => def(c).types.includes('Creature'))} cancel={() => setPending(null)} pick={(paid, uid) => begin2({ ...flow, blightPaid: paid, blightUids: uid !== undefined ? [uid] : [] }, flowCard)} />}
      {!blockDec && flow && flowStage === 'wardBlight' && flowCard && <WardBlightDialog name={flowName} amounts={wardBlightAmounts(g, HUMAN, (() => { const full: (Target | undefined)[] = flowSlots.map(() => undefined); flowActive.forEach((i, k) => { full[i] = flow!.ts[k]; }); return full; })())} creatures={me.battlefield.filter(c => def(c).types.includes('Creature'))} cancel={() => setPending(null)} pick={uids => advance({ ...flow, blightUids: uids })} />}
      {!blockDec && flow && flowStage === 'station' && flowCard && <StationDialog name={flowName} g={g} creatures={crewCands(g, HUMAN, flowCard)} cancel={() => setPending(null)} pick={uid => advance({ ...flow, crew: [uid] })} />}
      {!blockDec && flow && flowStage === 'broodship' && flowCard && <BroodshipDialog name={flowName} lands={broodshipLandCands(g, HUMAN)} cancel={() => setPending(null)} pick={uid => begin2({ ...flow, sacs: [uid] }, flowCard)} />}
      {!blockDec && flow && flowStage === 'door' && flowCard && def(flowCard).room && <AltCostDialog name={flowName} opts={def(flowCard).room!.doors.map((door, i) => ({ k: String(i), label: `${door.name} (${costText(door.cost)})` })).filter((_, i) => canCast(g, HUMAN, flowCard, { ...flow, door: i }))} pick={k => startCast(flowCard, { ...flow, door: +k })} cancel={() => setPending(null)} />}
      {!blockDec && flow && flowStage === 'replicate' && flowCard && <XDialog name={`${flowName}: replicate`} max={Array.from({ length: 9 }, (_, i) => i).filter(n => canCast(g, HUMAN, flowCard, { kicked: flow.kicked, warp: flow.warp, door: flow.door, x: flow.x, replicate: n })).pop() ?? 0} pick={n => begin2({ ...flow, replicate: n }, flowCard)} cancel={() => setPending(null)} />}
      {!blockDec && flow && flowStage === 'squad' && flowCard && <XDialog name={`${flowName}: squad`} max={Array.from({ length: 9 }, (_, i) => i).filter(n => canCast(g, HUMAN, flowCard, { kicked: flow.kicked, warp: flow.warp, door: flow.door, x: flow.x, replicate: flow.replicate, squad: n })).pop() ?? 0} pick={n => begin2({ ...flow, squad: n }, flowCard)} cancel={() => setPending(null)} />}
      {!blockDec && flow && flowStage === 'x' && <XDialog name={flowName} max={flow.kind === 'ability' && flowCard && flowAb?.p3cDiscardX ? g.players[HUMAN].hand.filter(x => x.uid !== flowCard.uid).length : flow.kind === 'ability' && flowCard && flowAb?.sacX ? g.players[HUMAN].battlefield.filter(x => x.uid !== flowCard.uid && isType(x, 'Artifact') && isTypeOrSub(def(x), 'Treasure')).length : flow.kind === 'ability' && flowCard && flowAb?.loyX ? ctr(flowCard, 'loyalty') : flow.kind === 'ability' && flowCard ? maxX(g, HUMAN, flowCard, { abil: flowAb!.mana, exclude: flowAb!.tap ? flowCard.uid : undefined }) : flowCard ? maxX(g, HUMAN, flowCard, { kicked: flow.kicked }) : 0} cancel={() => setPending(null)} pick={x => advance({ ...flow, x })} />}
      {!blockDec && flow && flowStage === 'modes' && flowModes && <ModesDialog key={flow.uid} name={flowName} m={flowModesEff!} avail={flowModes.list.map((md, mi) => (flow.kind !== 'trigger' || !flowModes.unchosen || (p2dAvailModes(g, g.choice!) ?? [])[mi] !== false) && (md.tslots ?? []).every(sl => sl.opt || [...g.players.map(q => ({ player: q.id })), ...g.players.flatMap(q => [...q.battlefield, ...q.graveyard].map(c => ({ card: c.uid }))), ...g.stack.map(it => ({ stack: it.id }))].some(t => validSlot(g, HUMAN, sl, t, tctx))))} cancel={flow.kind === 'trigger' ? undefined : () => setPending(null)} pick={ms => advance({ ...flow, modes: ms })} />}
      {!blockDec && flow && flowStage === 'pay' && flowCard && (() => {
        const d = flowDef!;
        const cost = flow.kind === 'ability' && flowAb?.mana
          ? { ...flowAb.mana, generic: (flowAb.mana.generic ?? 0) + (flowAb.mana.x ?? 0) * (flow.x ?? 0), x: 0 }
          : costOf(g, flowCard, { kicked: flow.kicked, x: flow.x, warp: flow.warp, morph: flow.morph, impending: flow.impending, fuse: flow.fuse, door: flow.door, replicate: flow.replicate, squad: flow.squad, evoke: flow.alt === 'evoke', webSling: flow.alt === 'web', free: flow.alt === 'free', omni: flow.alt === 'omni', surge: flow.alt === 'surge', sneak: flow.sneak, modes: flow.modes, targets: flow.ts });
        const convoke = !!((d.convoke || exileConvoke(g, HUMAN, flowCard, d)) && flow.kind === 'cast');
        const improvise = !!(d.improvise && flow.kind === 'cast');
        const delve = !!(d.delve && flow.kind === 'cast');
        const spend = flow.kind === 'ability' ? { act: flowCard } : { spell: d, commander: isCommander(g, flowCard) };
        const groups = [
          { label: 'Lands and mana sources', cards: manaSources(me!), kind: 'land' },
          ...(convoke ? [{ label: 'Convoke (tap creatures)', cards: me!.battlefield.filter(c => isType(c, 'Creature') && !c.tapped && c.uid !== flow.uid), kind: 'convoke' }] : []),
          ...(improvise ? [{ label: 'Improvise (tap artifacts)', cards: me!.battlefield.filter(c => isType(c, 'Artifact') && !c.tapped && c.uid !== flow.uid), kind: 'improvise' }] : []),
          ...(delve ? [{ label: 'Delve (exile from graveyard)', cards: me!.graveyard.filter(c => c.uid !== flow.uid), kind: 'delve' }] : []),
        ];
        const preview = (sel: number[]) => {
          const pl = planPayment(me!, cost, { convoke, improvise, delve, prefer: sel, spend, exclude: flow.kind === 'ability' && flowAb?.tap ? flow.uid : undefined });
          if (!pl) return { ok: false, text: "That payment doesn't cover the cost." };
          const used = [...pl.srcs, ...pl.conv, ...(pl.delve ?? []), ...(pl.imp ?? [])];
          return { ok: true, text: used.length ? `Will use: ${used.map(c => def(c).name).join(', ')}` : 'Paid from your mana pool.' };
        };
        return <PayManaDialog name={flowName} costLabel={costText(cost)} groups={groups} Face={CardFace} setHover={id => setHover(id ? { id } : null)} onPeek={id => { setHover({ id }); setZoom({ id }); }} preview={preview} cancel={() => setPending(null)} pick={prefer => advance({ ...flow, payAsked: true, prefer })} />;
      })()}
      {!blockDec && curSlot?.who === 'card' && (() => { const cands = g.players.flatMap(q => [...q.graveyard]).filter(c => validSlot(g, HUMAN, curSlot, { card: c.uid }, tctx)); return (
        <div className="modal choice actionsheet"><div className="mbox wide" data-dialog="gytarget" data-sheet="1"><h2>{flowName}: choose {curSlot.label ?? 'a card'}</h2><p className="csub">Target a card in a graveyard.</p>
          <div className="zgrid pickgrid">{cands.map(c => <div key={c.uid} className="zcard pick" data-pick={c.uid} onPointerDown={e => pressStart({ id: c.id, uid: c.uid }, e)} onClick={() => { if (eat()) return; targetClick({ card: c.uid }); }} onMouseEnter={() => setHover({ id: c.id })} onMouseLeave={() => setHover(null)}><CardFace d={def(c)} /><span className="pickn">{g.players[c.owner].name}</span></div>)}</div>
          <div className="cbtns">{curSlot.opt && <button className="sec" onClick={skipSlot}>Skip</button>}{flow!.kind !== 'trigger' && <button className="sec" onClick={() => setPending(null)}>Cancel</button>}</div></div></div>); })()}

      {modal && typeof modal === 'object' && <ZoneViewer g={g} pid={modal.pid} zone={modal.zone} close={() => setModal(null)} setHover={setHover} onPeek={h => { setHover(h); setZoom(h); }} />}
      {modal === 'help' && <div className="modal" onClick={() => setModal(null)}><div className="mbox" onClick={e => e.stopPropagation()}>
        <h2>Keyboard shortcuts<button className="x" onClick={() => setModal(null)}>✕</button></h2>
        <table className="keys"><tbody>{SHORTCUTS.map(([k, v]) => <tr key={k}><td><kbd>{k}</kbd></td><td>{v}</td></tr>)}</tbody></table>
        <h3>Mouse and touch</h3><p className="muted">Tap glowing cards to play them. Targets glow green. Tap an opponent, then your creatures, to attack. When you are attacked, tap a blocker, then the attacker (drag works too; tap the blocker again to unassign). Long-press a card for a large preview, or hover it on a desktop. Tap 🪦 or ⛔ to view a graveyard or exile.</p>
      </div></div>}
      {modal === 'settings' && <div className="modal" onClick={() => setModal(null)}><div className="mbox" onClick={e => e.stopPropagation()}>
        <h2>Settings<button className="x" onClick={() => setModal(null)}>✕</button></h2>
        <label className="setrow">AI speed <select value={speed} onChange={e => setSpeed(+e.target.value)}><option value={1100}>Slow</option><option value={600}>Normal</option><option value={200}>Fast</option><option value={40}>Instant</option></select></label>
        <label className="setrow"><input type="checkbox" checked={!stopAll} onChange={e => setStopAll(!e.target.checked)} /> Smart auto-pass <small>Only stop when you can respond, something targets you, or it's your main phase</small></label>
        <label className="setrow"><input type="checkbox" data-hold checked={stopAll} onChange={e => setStopAll(e.target.checked)} /> Hold priority <small>Stop at every priority point, including on your own spells</small></label>
        <label className="setrow">Animations <select data-anim-level value={anim} onChange={e => pickAnim(e.target.value as AnimLevel)}>
          <option value="off">Off</option>
          <option value="light">Light (default)</option>
          <option value="full">Full</option>
        </select>
        <small>Also respects your system reduced-motion setting.</small></label>
        <label className="setrow"><input type="checkbox" data-sound-pref checked={sound} onChange={e => pickSound(e.target.checked)} /> Sound <small>On by default. Short synthesized cues — no sample pack or AI audio. Mute anytime with the Sound button.</small></label>
        <button className="sec" onClick={() => setModal('tips')}>Show tips again</button>
        <p className="credit">Sound effects are synthesized in the browser with the Web Audio API (CC0 / no third-party samples).</p>
      </div></div>}
      {modal === 'tips' && <div className="modal tips"><div className="mbox">
        <h2>Quick tips</h2>
        <ul className="tiplist">{TIPS.map(([i, t]) => <li key={t}><span>{i}</span>{t}</li>)}</ul>
        <button className="big" onClick={() => { localStorage.setItem('ca_tips_seen', '1'); setModal(null); }}>Got it, let's play</button>
      </div></div>}
    </div>
  );
}

function StackPicker({ g, cards, mode, defender, Face, onCancel, onPick }: { g: Game; cards: Card[]; mode: 'attack' | 'block' | 'target' | 'view'; defender?: string; Face: (p: { d: CardDef }) => ReactElement; onCancel: () => void; onPick: (cs: Card[], mode: 'attack' | 'block' | 'target' | 'view') => void }) {
  const un = cards.filter(c => !c.tapped);
  const max = mode === 'attack' ? un.filter(c => canAttack(g, c)).length : mode === 'block' ? un.length : cards.length;
  const [n, setN] = useState(Math.max(1, mode === 'view' ? cards.length : max));
  const title = def(cards[0]).name;
  const go = () => {
    const pool = mode === 'attack' ? un.filter(c => canAttack(g, c)) : mode === 'block' ? un : cards;
    onPick(pickFromStack(pool, n, true), mode);
  };
  return (
    <div className="stack-picker" data-stack-picker={mode} onClick={onCancel}>
      <div className="box" onClick={e => e.stopPropagation()}>
        <h3>{title} ×{cards.length}</h3>
        <p className="muted">{stackCaption(g, cards)}{mode === 'attack' && defender ? ` · attacking ${defender}` : ''}</p>
        {mode !== 'view' && <div className="nrow">
          <button className="sec" type="button" onClick={() => setN(Math.max(0, n - 1))}>−</button>
          <input type="range" min={0} max={max} value={Math.min(n, max)} onChange={e => setN(+e.target.value)} />
          <button className="sec" type="button" onClick={() => setN(Math.min(max, n + 1))}>+</button>
          <b className="nval" data-n={n}>{n}</b>
        </div>}
        <div className="cbtns">
          {mode === 'attack' && <button className="big" data-ans="attack" onClick={go}>Attack with {n}</button>}
          {mode === 'block' && <button className="big" data-ans="block" onClick={go}>Block with {n}</button>}
          {mode === 'target' && <button className="big" data-ans="target" onClick={go}>Choose {n}</button>}
          {mode === 'view' && <button className="sec" onClick={onCancel}>Close</button>}
          {mode !== 'view' && <button className="sec" onClick={onCancel}>Cancel</button>}
        </div>
      </div>
    </div>
  );
}
