import { Game, def } from './engine/engine';

/** Monarch, start-your-engines speed, and a compact phased-out tray. Hidden when none apply. */
export function StatusChips({ g, pid }: { g: Game; pid: number }) {
  const p = g.players[pid];
  const monarch = g.monarch === pid;
  const speed = p.speed ?? 0;
  const phased = p.phased ?? [];
  if (!monarch && speed < 1 && !phased.length) return null;
  return (
    <span className="statuschips">
      {monarch && <span className="monarchchip" data-monarch title="This player is the monarch">Monarch</span>}
      {speed > 0 && <span className="speedchip" data-speed={speed} title="Start your engines! speed">{speed >= 4 ? 'Max speed' : `Speed ${speed}`}</span>}
      {phased.length > 0 && (
        <span className="phasedchip" data-phased={phased.length} title={phased.map(c => def(c).name).join(', ')}>
          Phased {phased.length}
          <span className="phasedtray" data-phased-tray>
            {phased.map(c => <span key={c.uid} data-phased-uid={c.uid}>{def(c).name}</span>)}
          </span>
        </span>
      )}
    </span>
  );
}
