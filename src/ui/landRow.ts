import { abilitiesOf, type Card, type Game } from '../engine/engine';

/** Battlefield activated abilities on a land, excluding hand/graveyard ones (e.g. cycling). Mana is on def().mana, not here. */
export function landBattlefieldAbs(g: Game, c: Card) {
  return abilitiesOf(g, c).filter(a => !a.zone);
}

export function landHasNonManaAbility(g: Game, c: Card): boolean {
  return landBattlefieldAbs(g, c).length > 0;
}

/** Prefer an untapped land the human controls so peek/zoom and activate share one uid. */
export function landChipActor(gr: Card[], human: number): Card {
  return gr.find(c => c.owner === human && !c.tapped) ?? gr.find(c => c.owner === human) ?? gr[0]!;
}

export type LandChipClick = 'tapMana' | 'openActivate' | 'peek';

/**
 * Click on the land chip body. Lands that can tap for mana still do; a visible
 * ability strip is how you activate a non-mana ability (Myriad, Nykthos).
 * Fetch lands with no mana ability open zoom/activate (uid required).
 */
export function landChipClickAction(canTapMana: boolean, hasNonManaAbility: boolean): LandChipClick {
  if (canTapMana) return 'tapMana';
  if (hasNonManaAbility) return 'openActivate';
  return 'peek';
}
