import { Game, canPlayLand, isType } from './engine/engine';

const KEY = 'ca_hints_seen';
const HUMAN = 0;

export type HintId = 'land' | 'playable' | 'combat' | 'attack' | 'inspect';

const COPY: Record<HintId, string> = {
  land: 'Tap a glowing land in your hand to play it.',
  playable: 'Glowing cards are ones you can afford. Tap one to play it.',
  combat: 'When you are ready, tap To combat to start attacking.',
  attack: 'Tap an opponent to aim, then tap your glowing creatures to attack.',
  inspect: 'Long-press a card (or hover on desktop) to inspect it.',
};

export function hintsBlocked(): boolean {
  if (typeof location === 'undefined') return true;
  if (/[?&](debug|fast)\b/.test(location.search)) return true;
  try { if (localStorage.getItem('ca_tips_seen')) return true; } catch { /* ignore */ }
  return false;
}

function seen(): HintId[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as HintId[]; } catch { return []; }
}

export function dismissHint(id: HintId | 'all') {
  const next = id === 'all' ? (Object.keys(COPY) as HintId[]) : [...new Set([...seen(), id])];
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
}

export function nextHint(g: Game, declaring: boolean): HintId | null {
  if (hintsBlocked()) return null;
  const done = new Set(seen());
  if (done.size >= Object.keys(COPY).length) return null;
  const me = g.players[HUMAN];
  if (!g.started || g.winner !== null) return null;
  if (!done.has('land') && !me.landPlayed && me.hand.some(c => canPlayLand(g, HUMAN, c))) return 'land';
  if (!done.has('playable') && me.hand.some(c => !isType(c, 'Land'))) return 'playable';
  if (!done.has('combat') && g.active === HUMAN && (g.step === 'main1') && !declaring) return 'combat';
  if (!done.has('attack') && declaring) return 'attack';
  if (!done.has('inspect')) return 'inspect';
  return null;
}

export function CoachHint({ id, onDismiss }: { id: HintId; onDismiss: (id: HintId | 'all') => void }) {
  return (
    <aside className="coach" data-hint={id} role="status">
      <p>{COPY[id]}</p>
      <div className="coachbtns">
        <button type="button" className="sec" data-hint-dismiss={id} onClick={() => onDismiss(id)}>Got it</button>
        <button type="button" className="sec" data-hint-dismiss="all" onClick={() => onDismiss('all')}>Hide hints</button>
      </div>
    </aside>
  );
}

