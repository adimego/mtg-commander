/** Tiny synthesized cues (Web Audio). No sample pack, no AI audio. ON by default; mute is sticky. */
export type SfxKind = 'land' | 'cast' | 'attack' | 'block' | 'ui';

const KEY = 'ca_sound';
let ctx: AudioContext | null = null;
let memory: boolean | null = null;

export function soundOn(): boolean {
  if (memory !== null) return memory;
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function setSoundOn(on: boolean) {
  memory = on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
}

function audio(): AudioContext | null {
  const AC = (typeof window !== 'undefined' && (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext));
  if (!AC) return null;
  if (!ctx) { try { ctx = new AC(); } catch { return null; } }
  return ctx;
}

/** Play a short cue. Returns false when muted, unavailable, or the context cannot start. */
export function sfx(kind: SfxKind): boolean {
  if (!soundOn()) return false;
  const ac = audio();
  if (!ac) return false;
  if (ac.state === 'suspended') void ac.resume();
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.connect(gain); gain.connect(ac.destination);
  const tones: Record<SfxKind, { f: number; f2?: number; d: number; type: OscillatorType }> = {
    ui: { f: 520, d: 0.05, type: 'triangle' },
    land: { f: 220, f2: 330, d: 0.1, type: 'sine' },
    cast: { f: 440, f2: 660, d: 0.12, type: 'triangle' },
    attack: { f: 180, f2: 140, d: 0.14, type: 'sawtooth' },
    block: { f: 260, f2: 200, d: 0.12, type: 'square' },
  };
  const t = tones[kind];
  osc.type = t.type;
  osc.frequency.setValueAtTime(t.f, now);
  if (t.f2) osc.frequency.exponentialRampToValueAtTime(t.f2, now + t.d);
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + t.d);
  osc.start(now); osc.stop(now + t.d + 0.02);
  return true;
}
