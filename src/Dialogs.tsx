import React, { useRef, useState } from 'react';
import { groupTiles, stackCaption, pickFromStack } from './stacks';
import { Game, Card, Decision, def, CARDS, power, locate, exileHiddenFrom } from './engine/engine';
import type { Modes } from './engine/types';

type Face = (p: { d: ReturnType<typeof def> }) => React.ReactElement;
/** Phase 3c: set by App while another human player answers a shared opponent-choice prompt. */
export let p3cChooserLabel: string | null = null;
export const setP3cChooserLabel = (s: string | null) => { p3cChooserLabel = s; };
const COLOR_NAME: Record<string, string> = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' };

/** A tavern action sheet that floats over the table without hiding it completely. */
function Box({ title, sub, children, wide, banner }: { title: string; sub?: string; children: React.ReactNode; wide?: boolean; banner?: boolean }) {
  return <div className={`modal choice actionsheet${banner ? ' maybanner' : ''}`}><div className={`mbox ${wide ? 'wide' : ''}`} data-dialog={title} data-sheet="1">
    <h2>{title}</h2>{p3cChooserLabel && <p className="csub p3c-chooser" data-chooser>{p3cChooserLabel}</p>}{sub && <p className="csub">{sub}</p>}{children}
  </div></div>;
}
/** Face-down card back for cards the viewer may not look at. */
export function FaceDownBack({ label = 'Face-down card' }: { label?: string }) {
  return <div className="fdback" aria-label={label}><span>{label}</span></div>;
}
let pickCtx: { g: Game; pid: number } | null = null;
/** Id to show instead of the card's own when the deciding player may not look at it (hidden zones, face-down exile). */
function hiddenId(c: Card): string | null {
  if (!pickCtx) return null;
  const { g, pid } = pickCtx; const l = locate(g, c.uid); if (!l) return null;
  if (l.zone === 'hand' && l.p.id !== pid) return 'fd-back';
  if (l.zone === 'exile' && exileHiddenFrom(g, c, pid)) return 'fd-back';
  return null;
}
function CardPick({ cards, sel, toggle, Face, setHover, badge, onPeek }: { cards: Card[]; sel: number[]; toggle: (u: number) => void; Face: Face; setHover: (id: string | null) => void; badge?: (c: Card) => string | null; onPeek?: (id: string) => void }) {
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const eaten = useRef(false);
  const start = (id: string, e: React.PointerEvent) => {
    if (!onPeek) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const timer = window.setTimeout(() => { press.current = null; eaten.current = true; setHover(id); onPeek(id); }, 480);
    press.current = { timer, x: e.clientX, y: e.clientY };
  };
  const move = (e: React.PointerEvent) => {
    const pr = press.current; if (!pr) return;
    if (Math.hypot(e.clientX - pr.x, e.clientY - pr.y) > 12) { window.clearTimeout(pr.timer); press.current = null; }
  };
  const end = () => { const pr = press.current; if (!pr) return; window.clearTimeout(pr.timer); press.current = null; };
  const click = (u: number) => { if (eaten.current) { eaten.current = false; return; } toggle(u); };
  return <div className="zgrid pickgrid">{cards.map(c => { const i = sel.indexOf(c.uid); const b = badge?.(c); const hid = hiddenId(c); const id = hid ?? c.id; return (
    <div key={c.uid} className={`zcard pick ${i >= 0 ? 'on' : ''} ${hid ? 'fdhidden' : ''}`} data-pick={c.uid} data-hidden={hid ? '1' : undefined} onPointerDown={e => start(id, e)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onClick={() => click(c.uid)} onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover(null)}>
      {hid ? <FaceDownBack /> : <Face d={def(c)} />}{(b ?? (i >= 0 ? String(i + 1) : null)) && <span className="pickn">{b ?? i + 1}</span>}
    </div>); })}</div>;
}

/** Prompts raised while a spell or ability resolves: may, pick, scry/surveil, trigger order, color, player. */
export function DecisionDialog({ g, d, answer, Face, setHover, castNow, onPeek }: { g: Game; d: Decision; answer: (a: unknown) => void; Face: Face; setHover: (id: string | null) => void; castNow?: (uid: number) => void; onPeek?: (id: string) => void }) {
  pickCtx = { g, pid: d.pid };
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (u: number, max = 99) => setSel(s => (s.includes(u) ? s.filter(x => x !== u) : s.length >= max ? [...s.slice(1), u] : [...s, u]));
  const src = d.src ? CARDS[d.src]?.name : undefined;
  switch (d.kind) {
    case 'cast': {
      const c = g.players[d.pid].exile.find(x => x.uid === d.uid);
      return <Box title={src ?? 'Cast'} sub={d.text}>{c && <CardPick cards={[c]} sel={[]} toggle={() => {}} Face={Face} setHover={setHover} onPeek={onPeek} />}<div className="cbtns">
        <button className="big" data-ans="cast" disabled={!c || !castNow} onClick={() => castNow?.(d.uid)}>Cast it{d.free ? ' (free)' : ''}</button><button className="sec" data-ans="no" onClick={() => answer(false)}>Don't cast</button></div></Box>;
    }
    case 'may':
      return <Box banner title={src ?? 'Choose'} sub={d.text}><div className="cbtns">
        <button className="big" data-ans="yes" onClick={() => answer(true)}>Yes</button><button className="sec" data-ans="no" onClick={() => answer(false)}>No</button></div></Box>;
    case 'pick': {
      const ok = sel.length >= d.min && sel.length <= d.max;
      const tiles = groupTiles(g, d.cards);
      const oneStack = tiles.length === 1 && tiles[0].kind === 'stack' && tiles[0].cards.length === d.cards.length;
      return <Box wide title={src ? `${src}: choose` : 'Choose cards'} sub={`${d.text} ${d.min === d.max ? `Pick exactly ${d.min}.` : `Pick ${d.min ? `${d.min}–` : 'up to '}${d.max}.`}`}>
        {oneStack && <p className="muted" data-stack-caption>{stackCaption(g, d.cards)}</p>}
        {d.cards.length ? <CardPick cards={oneStack ? [d.cards[0]] : d.cards} sel={sel} toggle={u => {
          if (oneStack) {
            const next = sel.length >= d.max ? 0 : Math.min(d.max, sel.length + 1);
            setSel(pickFromStack(d.cards, next).map(c => c.uid));
          } else toggle(u, d.max);
        }} Face={Face} setHover={setHover} onPeek={onPeek} badge={oneStack ? () => `×${Math.max(sel.length, 1)} of ${d.cards.length}` : undefined} /> : <p className="muted">No matching cards.</p>}
        {d.players?.length ? <div className="cbtns" data-pick-players>{d.players.map(pid => { const code = -(pid + 1); const on = sel.includes(code); return (
          <button key={pid} type="button" className={on ? 'sec on' : 'sec'} data-pick-player={pid} aria-pressed={on} onClick={() => setSel(on ? sel.filter(x => x !== code) : sel.length < d.max ? [...sel, code] : sel)}>
            {g.players[pid].name}{on ? ' ✓' : ''}</button>); })}</div> : null}
        {oneStack && <div className="xrow"><button className="sec" type="button" onClick={() => setSel(pickFromStack(d.cards, Math.max(d.min, sel.length - 1)).map(c => c.uid))}>−</button>
          <input type="range" min={d.min} max={d.max} value={sel.length} onChange={e => setSel(pickFromStack(d.cards, +e.target.value).map(c => c.uid))} />
          <button className="sec" type="button" onClick={() => setSel(pickFromStack(d.cards, Math.min(d.max, sel.length + 1)).map(c => c.uid))}>+</button>
          <b className="xval" data-n={sel.length}>{sel.length}</b></div>}
        <div className="cbtns"><button className="big" disabled={!ok} data-ans="confirm" onClick={() => answer(sel)}>Confirm ({sel.length})</button>
          {d.min === 0 && <button className="sec" onClick={() => answer([])}>Choose none</button>}</div>
      </Box>;
    }
    case 'scry': {
      // sel = cards kept on top, in the order clicked (first = top)
      return <Box wide title={`${d.mode === 'scry' ? 'Scry' : 'Surveil'} ${d.cards.length}`} sub={`Click the cards to keep on top, in order (1 = top card). The rest go ${d.mode === 'scry' ? 'to the bottom of your library' : 'to your graveyard'}.`}>
        <CardPick cards={d.cards} sel={sel} toggle={u => toggle(u)} Face={Face} setHover={setHover} onPeek={onPeek} badge={c => (sel.includes(c.uid) ? `Top ${sel.indexOf(c.uid) + 1}` : d.mode === 'scry' ? 'Bottom' : 'Graveyard')} />
        <div className="cbtns"><button className="big" data-ans="confirm" onClick={() => answer({ top: sel, away: d.cards.filter(c => !sel.includes(c.uid)).map(c => c.uid) })}>Confirm</button>
          <button className="sec" onClick={() => setSel(d.cards.map(c => c.uid))}>Keep all on top</button></div>
      </Box>;
    }
    case 'orderTop': {
      const rest = d.cards.filter(c => !sel.includes(c.uid));
      return <Box wide title="Reorder your library" sub={d.text + ' Click cards in the order they should sit, first click on top.'}>
        <CardPick cards={d.cards} sel={sel} toggle={u => toggle(u)} Face={Face} setHover={setHover} onPeek={onPeek} badge={c => sel.includes(c.uid) ? `Top ${sel.indexOf(c.uid) + 1}` : '…'} />
        <div className="cbtns"><button className="big" disabled={sel.length + rest.length !== d.cards.length || sel.length === 0 && d.cards.length > 0} data-ans="confirm" onClick={() => answer({ order: [...sel, ...rest.map(c => c.uid)] })}>Confirm</button>
          <button className="sec" onClick={() => answer({ order: d.cards.map(c => c.uid) })}>Keep this order</button></div>
      </Box>;
    }
    case 'order': {
      return <Box title="Order your triggers" sub={d.text + ' Click them in the order they should resolve (1 resolves first).'}>
        <div className="olist">{d.items.map((it, i) => { const k = sel.indexOf(i); return (
          <button key={i} className={`oitem ${k >= 0 ? 'on' : ''}`} data-order={i} onClick={() => toggle(i)} onMouseEnter={() => setHover(it.sourceId)} onMouseLeave={() => setHover(null)}>
            <b>{k >= 0 ? k + 1 : '·'}</b> {CARDS[it.sourceId].name}: {it.trig.label}</button>); })}</div>
        <div className="cbtns"><button className="big" data-ans="confirm" onClick={() => answer(sel)}>Confirm order</button><button className="sec" onClick={() => answer(d.items.map((_, i) => i))}>Default order</button></div>
      </Box>;
    }
    case 'color':
      return <Box title={src ?? 'Choose a color'} sub={d.text}><div className="cbtns">{d.options.map(c => <button key={c} className={`colbtn pip-${c}`} data-ans={c} onClick={() => answer(c)}>{COLOR_NAME[c] ?? c}</button>)}</div></Box>;
    case 'ctype':
      return <Box title={src ?? 'Choose a creature type'} sub={d.text}><div className="cbtns"><select className="ctype" data-ctype defaultValue={d.options[0]} onChange={e => setSel([d.options.indexOf(e.target.value)])}>{d.options.map(o => <option key={o} value={o}>{o}</option>)}</select><button className="big" data-ans="confirm" onClick={() => answer(d.options[sel[0] ?? 0] ?? d.options[0])}>Choose</button></div></Box>;
    case 'player':
      return <Box title={src ?? 'Choose a player'} sub={d.text}><div className="cbtns">{d.players.map(p => <button key={p} className="sec" data-ans={p} onClick={() => answer(p)}>{g.players[p].name}</button>)}</div></Box>;
  }
}

/** Kicker / X / modes, asked before choosing targets. */
export function WarpDialog({ name, cost, normal, pick, cancel, yes = 'Warp', no = 'Cast normally', blurb }: { name: string; cost: string; normal: string; pick: (w: boolean) => void; cancel: () => void; yes?: string; no?: string; blurb?: string }) {
  return <Box title={name} sub={blurb ?? `Cast it for its warp cost ${cost}? It's exiled at the beginning of the next end step, and you may cast it from exile on a later turn.`}><div className="cbtns">
    <button className="big" data-ans="warp" onClick={() => pick(true)}>{yes} ({cost})</button><button className="sec" data-ans="nowarp" onClick={() => pick(false)}>{no} ({normal})</button><button className="sec" onClick={cancel}>Cancel</button></div></Box>;
}
export function AltCostDialog({ name, opts, pick, cancel }: { name: string; opts: { k: string; label: string }[]; pick: (k: string) => void; cancel: () => void }) {
  return <Box title={name} sub="Choose how to cast it."><div className="cbtns">
    {opts.map((o, i) => <button key={o.k} className={i === 0 ? 'big' : 'sec'} data-ans={o.k || 'normal'} onClick={() => pick(o.k)}>{o.label}</button>)}<button className="sec" onClick={cancel}>Cancel</button></div></Box>;
}
export function TeamworkDialog({ name, n, pick, cancel }: { name: string; n: number; pick: (t: boolean) => void; cancel: () => void }) {
  return <Box title={name} sub={`Teamwork ${n}: tap untapped creatures you control with total power ${n} or more as you cast it?`}><div className="cbtns">
    <button className="big" data-ans="team" onClick={() => pick(true)}>Use teamwork</button><button className="sec" data-ans="noteam" onClick={() => pick(false)}>Cast without teamwork</button><button className="sec" onClick={cancel}>Cancel</button></div></Box>;
}
export function KickerDialog({ name, cost, pick, cancel }: { name: string; cost: string; pick: (k: boolean) => void; cancel: () => void }) {
  return <Box title={name} sub={`Pay the kicker cost ${cost} as well?`}><div className="cbtns">
    <button className="big" data-ans="kick" onClick={() => pick(true)}>Kick it ({cost})</button><button className="sec" data-ans="nokick" onClick={() => pick(false)}>Cast without kicker</button><button className="sec" onClick={cancel}>Cancel</button></div></Box>;
}
export function GiftDialog({ name, opponents, pick, cancel }: { name: string; opponents: { id: number; name: string }[]; pick: (to: number | false) => void; cancel: () => void }) {
  return <Box title={name} sub="As you cast this, you may promise a gift. If you do, an opponent draws a card when it resolves.">
    <div className="cbtns">
      {opponents.map(o => <button key={o.id} className="big" data-ans={`gift-${o.id}`} onClick={() => pick(o.id)}>Promise a gift to {o.name}</button>)}
      <button className="sec" data-ans="nogift" onClick={() => pick(false)}>Don't promise a gift</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}
export function XDialog({ name, max, pick, cancel }: { name: string; max: number; pick: (x: number) => void; cancel: () => void }) {
  const [x, setX] = useState(max);
  return <Box title={`${name}: choose X`} sub={`You can afford up to X = ${max}.`}>
    <div className="xrow"><button className="sec" onClick={() => setX(Math.max(0, x - 1))}>−</button><input type="range" min={0} max={max} value={x} onChange={e => setX(+e.target.value)} /><button className="sec" onClick={() => setX(Math.min(max, x + 1))}>+</button><b className="xval" data-x={x}>X = {x}</b></div>
    <div className="cbtns"><button className="big" data-ans="confirm" onClick={() => pick(x)}>Confirm X = {x}</button><button className="sec" onClick={cancel}>Cancel</button></div>
  </Box>;
}
export function ModesDialog({ name, m, avail, pick, cancel }: { name: string; m: Modes; avail: boolean[]; pick: (ms: number[]) => void; cancel?: () => void }) {
  const [sel, setSel] = useState<number[]>([]);
  const wt = (ms: number[]) => m.paw ? ms.reduce((t, j) => t + (m.paw![j] ?? 1), 0) : ms.length;
  const ok = sel.length >= m.min && wt(sel) <= m.max;
  const toggle = (i: number) => setSel(s => m.repeat ? (wt([...s, i]) > m.max ? s : [...s, i]) : (s.includes(i) ? s.filter(x => x !== i) : m.max === 1 ? [i] : s.length >= m.max ? s : [...s, i]));
  const drop = (i: number) => setSel(s => { const k = s.lastIndexOf(i); return k < 0 ? s : s.filter((_, j) => j !== k); });
  return <Box title={m.paw ? `${name}: choose up to ${m.max} {P} worth of modes (chosen: ${wt(sel)})` : `${name}: choose ${m.min === m.max ? (m.min === 1 ? 'one' : m.min) : `${m.min}–${m.max}`}`} sub={m.repeat ? 'You may choose the same mode more than once. Click to add it; − removes one.' : undefined}>
    <div className="olist">{m.list.map((md, i) => { const n = sel.filter(x => x === i).length; return <button key={i} disabled={!avail[i] && !n} className={`oitem ${n ? 'on' : ''}`} data-mode={i} onClick={() => toggle(i)}><b>{n ? (m.repeat ? `×${n}` : '✓') : '•'}</b> {md.label.replace(/~/g, name).replace(/^./, ch => ch.toUpperCase())}{m.repeat && n > 0 && <span className="sec" onClick={e => { e.stopPropagation(); drop(i); }}> −</span>}</button>; })}</div>
    <div className="cbtns"><button className="big" disabled={!ok} data-ans="confirm" onClick={() => pick(m.repeat ? sel : [...sel].sort((a, b) => a - b))}>Confirm</button>{cancel && <button className="sec" onClick={cancel}>Cancel</button>}</div>
  </Box>;
}

export function BlightCostDialog({ name, n, creatures, pick, cancel }: { name: string; n: number; creatures: Card[]; pick: (paid: boolean, uid?: number) => void; cancel: () => void }) {
  const [uid, setUid] = useState<number | undefined>(creatures[0]?.uid);
  return <Box title={name} sub={`As an additional cost, you may blight ${n} (put ${n} -1/-1 counter${n > 1 ? 's' : ''} on a creature you control).`}>
    {creatures.length ? <div className="cbtns">{creatures.map(c => <button key={c.uid} className={uid === c.uid ? 'big' : 'sec'} data-ans={c.uid} onClick={() => setUid(c.uid)}>{def(c).name}</button>)}</div> : <p className="csub">You control no creatures to blight.</p>}
    <div className="cbtns">
      <button className="big" data-ans="blight" disabled={!uid} onClick={() => uid !== undefined && pick(true, uid)}>Blight {n}</button>
      <button className="sec" data-ans="noblight" onClick={() => pick(false)}>Cast without blighting</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}

export function WardBlightDialog({ name, amounts, creatures, pick, cancel }: { name: string; amounts: number[]; creatures: Card[]; pick: (uids: number[]) => void; cancel: () => void }) {
  const [uids, setUids] = useState<(number | undefined)[]>(amounts.map(() => creatures[0]?.uid));
  const setAt = (i: number, u: number) => setUids(xs => xs.map((x, j) => j === i ? u : x));
  const ready = uids.every((u): u is number => u !== undefined);
  const total = amounts.reduce((s, n) => s + n, 0);
  return <Box title={name} wide={amounts.length > 1} sub={`Ward — Blight: put -1/-1 counters on a creature you control (${amounts.map(n => `blight ${n}`).join(', ')}; ${total} total).`}>
    {amounts.map((n, i) => <div key={i} style={{ marginBottom: 8 }}>
      <p className="csub">Blight {n}</p>
      <div className="cbtns">{creatures.map(c => <button key={c.uid} className={uids[i] === c.uid ? 'big' : 'sec'} onClick={() => setAt(i, c.uid)}>{def(c).name}</button>)}</div>
    </div>)}
    <div className="cbtns">
      <button className="big" data-ans="payward" disabled={!ready || !creatures.length} onClick={() => ready && pick(uids as number[])}>Pay ward</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}

export function StationDialog({ name, creatures, g, pick, cancel }: { name: string; creatures: Card[]; g: Game; pick: (uid: number) => void; cancel: () => void }) {
  const [uid, setUid] = useState<number | undefined>(creatures[creatures.length - 1]?.uid);
  return <Box title={name} sub="Station: tap another creature you control. This Spacecraft gets charge counters equal to that creature's power.">
    <div className="cbtns">{creatures.map(c => <button key={c.uid} className={uid === c.uid ? 'big' : 'sec'} data-ans={c.uid} onClick={() => setUid(c.uid)}>{def(c).name} ({power(g, c)})</button>)}</div>
    <div className="cbtns">
      <button className="big" data-ans="station" disabled={uid === undefined} onClick={() => uid !== undefined && pick(uid)}>Station</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}

export function BroodshipDialog({ name, lands, pick, cancel }: { name: string; lands: Card[]; pick: (uid: number) => void; cancel: () => void }) {
  const [uid, setUid] = useState<number | undefined>(lands[0]?.uid);
  return <Box title={name} sub="Cast this permanent spell from your graveyard by sacrificing a land in addition to paying its other costs.">
    <div className="cbtns">{lands.map(c => <button key={c.uid} className={uid === c.uid ? 'big' : 'sec'} data-ans={c.uid} onClick={() => setUid(c.uid)}>{def(c).name}</button>)}</div>
    <div className="cbtns">
      <button className="big" data-ans="brood" disabled={uid === undefined} onClick={() => uid !== undefined && pick(uid)}>Sacrifice and cast</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}


/** Optional payment sheet: pick preferred lands / convoke / delve / improvise. Auto-pay stays one confirm when the sheet is skipped. */
export function PayManaDialog({ name, costLabel, groups, Face, setHover, preview, pick, cancel, onPeek }: {
  name: string;
  costLabel: string;
  groups: { label: string; cards: Card[]; kind: string }[];
  Face: Face;
  setHover: (id: string | null) => void;
  onPeek?: (id: string) => void;
  preview: (sel: number[]) => { ok: boolean; text: string };
  pick: (prefer: number[]) => void;
  cancel: () => void;
}) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (u: number) => setSel(s => s.includes(u) ? s.filter(x => x !== u) : [...s, u]);
  const hint = preview(sel);
  return <Box wide title={`${name}: pay mana`} sub={`Cost ${costLabel}. Tap sources you want to use first. Auto-pay still fills any gap, or use Auto-pay to skip choosing.`}>
    {groups.map(gr => gr.cards.length ? (
      <div key={gr.kind} className="paygroup" data-pay-group={gr.kind}>
        <h3>{gr.label}</h3>
        <CardPick cards={gr.cards} sel={sel} toggle={toggle} Face={Face} setHover={setHover} onPeek={onPeek} />
      </div>
    ) : null)}
    {!groups.some(gr => gr.cards.length) && <p className="muted">No untapped sources — this will come from your mana pool.</p>}
    <p className={`payhint ${hint.ok ? '' : 'bad'}`} data-pay-hint>{hint.text}</p>
    <div className="cbtns">
      <button className="big" data-ans="confirm" disabled={!hint.ok} onClick={() => pick(sel)}>Confirm payment</button>
      <button className="sec" data-ans="auto" onClick={() => pick([])}>Auto-pay</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}

// ---------------- Phase 3a: choices during casting ----------------
export function PitchCostDialog({ name, color, less, cards, pick, cancel }: { name: string; color: string; less: number; cards: Card[]; pick: (uids: number[]) => void; cancel: () => void }) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (u: number) => setSel(s => s.includes(u) ? s.filter(x => x !== u) : [...s, u]);
  return <Box title={name} sub={`As an additional cost, you may exile any number of ${color} cards from your hand. This spell costs {${less}} less for each card exiled this way.`}>
    {cards.length ? <div className="cbtns">{cards.map(c => <button key={c.uid} className={sel.includes(c.uid) ? 'big' : 'sec'} data-ans={`pitch-${c.uid}`} onClick={() => toggle(c.uid)}>{def(c).name}</button>)}</div> : <p className="csub">You have no {color} cards in hand to exile.</p>}
    <div className="cbtns">
      <button className="big" data-ans="pitch" onClick={() => pick(sel)}>{sel.length ? `Exile ${sel.length} ({${less * sel.length}} less)` : 'Exile none'}</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}
export function CountChoiceDialog({ name, sub, max, label, pick, cancel }: { name: string; sub: string; max: number; label: (n: number) => string; pick: (n: number) => void; cancel: () => void }) {
  return <Box title={name} sub={sub}>
    <div className="cbtns">
      {Array.from({ length: max + 1 }, (_, n) => <button key={n} className={n ? 'big' : 'sec'} data-ans={`n-${n}`} onClick={() => pick(n)}>{label(n)}</button>)}
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}

/** Phase 3c: choose exactly `n` cards from hand to discard as an activation cost (Gix, Yawgmoth Praetor). */
export function DiscardCostDialog({ name, cards, n, pick, cancel }: { name: string; cards: Card[]; n: number; pick: (uids: number[]) => void; cancel: () => void }) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (u: number) => setSel(s => s.includes(u) ? s.filter(x => x !== u) : s.length < n ? [...s, u] : s);
  return <Box title={name} sub={`Discard ${n} card${n === 1 ? '' : 's'} as a cost.`}>
    <div className="cbtns">{cards.map(c => <button key={c.uid} className={sel.includes(c.uid) ? 'big' : 'sec'} data-ans={`discard-${c.uid}`} onClick={() => toggle(c.uid)}>{def(c).name}</button>)}</div>
    <div className="cbtns">
      <button className="big" data-ans="discard" disabled={sel.length !== n} onClick={() => pick(sel)}>Discard {sel.length}/{n}</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}

/** Phase 3d: bestow — cast as a creature spell, or bestowed as an Aura spell with enchant creature. */
export function BestowDialog({ name, cost, normal, pick, cancel }: { name: string; cost: string; normal: string; pick: (b: boolean) => void; cancel: () => void }) {
  return <Box title={name} sub="Cast it as a creature, or bestow it onto a creature?">
    <div className="cbtns">
      <button className="big" data-ans="creature" onClick={() => pick(false)}>Cast as a creature ({normal})</button>
      <button className="big" data-ans="bestow" onClick={() => pick(true)}>Bestow ({cost})</button>
      <button className="sec" onClick={cancel}>Cancel</button>
    </div>
  </Box>;
}
