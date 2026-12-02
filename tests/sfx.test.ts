import { describe, it, expect, beforeEach } from 'vitest';
import { sfx, soundOn, setSoundOn } from '../src/sfx';

describe('sound hook', () => {
  beforeEach(() => { setSoundOn(true); });
  it('is on by default after enabling', () => {
    setSoundOn(true);
    expect(soundOn()).toBe(true);
  });
  it('is a no-op when muted', () => {
    setSoundOn(false);
    expect(soundOn()).toBe(false);
    expect(sfx('land')).toBe(false);
    expect(sfx('cast')).toBe(false);
    expect(sfx('attack')).toBe(false);
    expect(sfx('ui')).toBe(false);
  });
});
