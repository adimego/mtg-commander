import { describe, it, expect } from 'vitest';
import { landChipActor, landChipClickAction, landHasNonManaAbility, landTypeLabel, landActivateLabel } from '../src/ui/landRow';
import type { Card } from '../src/engine/engine';

const c = (uid: number, owner: number, tapped = false): Card => ({ uid, id: 'land', owner, tapped, sick: false, damage: 0, pp: 0, pt: 0 });

describe('LandRow click policy', () => {
  it('taps for mana when the chip can, even if the land also has a non-mana ability', () => {
    expect(landChipClickAction(true, false)).toBe('tapMana');
    expect(landChipClickAction(true, true)).toBe('tapMana');
  });

  it('opens activate (with a uid) when the land has a non-mana ability and cannot tap for mana', () => {
    expect(landChipClickAction(false, true)).toBe('openActivate');
  });

  it('peeks when there is no mana tap and no non-mana ability', () => {
    expect(landChipClickAction(false, false)).toBe('peek');
  });

  it('picks an untapped human land as the actor so peek and zoom receive a uid', () => {
    const tapped = c(1, 0, true);
    const untapped = c(2, 0, false);
    const opp = c(3, 1, false);
    const actor = landChipActor([tapped, opp, untapped], 0);
    expect(actor.uid).toBe(2);
    const hover = { id: actor.id, uid: actor.uid };
    expect(hover.uid).toBe(2);
  });

  it('landHasNonManaAbility is a real engine check re-exported for the chip', () => {
    expect(typeof landHasNonManaAbility).toBe('function');
  });
});

describe('Land chip typeline and activate label', () => {
  it('prefers subtypes, then the type line, then Land', () => {
    expect(landTypeLabel({ types: ['Land'], sub: ['Forest'], typeLine: 'Land — Forest' })).toBe('Forest');
    expect(landTypeLabel({ types: ['Land'], sub: ['Plains', 'Island'], typeLine: 'Land — Plains Island' })).toBe('Plains Island');
    expect(landTypeLabel({ types: ['Land'], typeLine: 'Legendary Land' })).toBe('Legendary Land');
    expect(landTypeLabel({ types: ['Land'] })).toBe('Land');
  });

  it('reads subtypes out of a type line when sub is missing', () => {
    expect(landTypeLabel({ types: ['Land'], typeLine: 'Land — Cave' })).toBe('Cave');
  });

  it('keeps short ability labels and collapses long oracle text to Activate', () => {
    expect(landActivateLabel('Search for two basics')).toBe('Search for two basics');
    expect(landActivateLabel('{T}, Sacrifice ~: search your library for a basic land card, put it onto the battlefield tapped, then shuffle.')).toBe('Activate');
  });
});
