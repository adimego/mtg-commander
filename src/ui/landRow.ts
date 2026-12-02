import { abilitiesOf, subtypes, type Card, type CardDef, type Game } from '../engine/engine';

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

/** Typeline shown on the chip: subtypes, else the type line, else "Land". */
export function landTypeLabel(d: Pick<CardDef, 'typeLine' | 'types' | 'sub'>): string {
  if (d.sub?.length) return d.sub.join(' ');
  const fromEngine = subtypes(d as CardDef);
  if (fromEngine.length) return fromEngine.join(' ');
  const tl = (d.typeLine ?? '').split('//')[0].trim();
  const parts = tl.split(/\s*[—–-]\s*/);
  if (parts.length > 1 && parts[1]?.trim()) return parts[1].trim();
  if (tl) return tl;
  return 'Land';
}

/** Short button text; the full oracle line stays in the title and hover preview. */
export function landActivateLabel(label: string): string {
  const s = label.replace(/~/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return 'Activate';
  if (s.length <= 22) return s;
  return 'Activate';
}
