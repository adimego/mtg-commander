/** Engine cleanup Phase 3c: card scripts for opponent-choice cards (runtime kinds prefixed 'p3c:'). */
import type { CardDef, Effect, TriggerDef, TSlot, ActAbility, Cost } from './types';

type Patch = (d: CardDef) => void;
const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind: 'p3c:' + kind, ...extra });
const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { d.spell = { effects, tslots }; };
const OPP: TSlot = { who: 'opp' };
const PLAYER: TSlot = { who: 'player' };

export const P3C_SCRIPTS: Record<string, Record<string, Patch>> = {
  'Gifts Ungiven': {
    "search your library for up to four cards with different names and reveal them. target opponent chooses two of those cards. put the chosen cards into your graveyard and the rest into your hand. then shuffle": d =>
      spell(d, [S('gifts')], [OPP]),
  },
  'Intuition': {
    "search your library for three cards and reveal them. target opponent chooses one. put that card into your hand and the rest into your graveyard. then shuffle": d =>
      spell(d, [S('intuition')], [OPP]),
  },
  'Realms Uncharted': {
    "search your library for up to four land cards with different names and reveal them. an opponent chooses two of those cards. put the chosen cards into your graveyard and the rest into your hand. then shuffle": d =>
      spell(d, [S('realms')]),
  },
  'Elemental Teachings': {
    "search your library for up to four land cards with different names and reveal them. an opponent chooses two of those cards. put the chosen cards into your graveyard and the rest onto the battlefield tapped, then shuffle": d =>
      spell(d, [S('teachings')]),
  },
  'Murmurs from Beyond': {
    "reveal the top three cards of your library. an opponent chooses one of them. put that card into your graveyard and the rest into your hand": d =>
      spell(d, [S('murmurs')]),
  },
  'Burning-Rune Demon': {
    "when ~ enters, you may search your library for exactly two cards not named ~ that have different names. if you do, reveal those cards. an opponent chooses one of them. put the chosen card into your hand and the other into your graveyard, then shuffle": d =>
      trig(d, T('etb', [S('burningRune')], { subj: 'self', label: 'you may search for two cards; an opponent chooses one for your hand' })),
  },
  'Scheming Symmetry': {
    "choose two target players. each of them searches their library for a card, then shuffles and puts that card on top": d =>
      spell(d, [S('scheming')], [PLAYER, { ...PLAYER, distinct: true }]),
  },
  'Charismatic Conqueror': {
    "whenever an artifact or creature an opponent controls enters untapped, they may tap that permanent. if they don't, you create a 1/1 white vampire creature token with lifelink": d =>
      trig(d, T('etb', [S('charismatic')], { subj: 'any', f: { anyType: ['Artifact', 'Creature'], ctrl: 'opp' }, p3cUntapped: true, label: 'that opponent may tap it; otherwise create a Vampire' } as Partial<TriggerDef>)),
  },
  'Soul Shatter': {
    "each opponent sacrifices a creature or planeswalker with the greatest mana value among creatures and planeswalkers they control": d => spell(d, [S('soulShatter')]),
  },
  'Flare of Malice': {
    "each opponent sacrifices a creature or planeswalker with the greatest mana value among creatures and planeswalkers they control": d => spell(d, [S('soulShatter')]),
  },
  'Painful Quandary': {
    "whenever an opponent casts a spell, that player loses 5 life unless they discard a card": d =>
      trig(d, T('cast', [S('painful')], { pl: 'opp', label: 'that player loses 5 life unless they discard a card' })),
  },
  "Patriarch's Bidding": {
    "each player chooses a creature type. each player returns all creature cards of a type chosen this way from their graveyard to the battlefield": d => spell(d, [S('bidding')]),
  },
  'Rise of the Witch-king': {
    "each player sacrifices a creature. if you sacrificed a creature this way, you may return another permanent card from your graveyard to the battlefield": d => spell(d, [S('witchKing')]),
  },
  'Palantír of Orthanc': {
    "at the beginning of your end step, put an influence counter on ~ and scry 2. then target opponent may have you draw a card. if that player doesn't, you mill x cards, where x is the number of influence counters on ~, and that player loses life equal to the total mana value of those cards": d =>
      trig(d, T('endStep', [S('palantir')], { pl: 'you', tslots: [OPP], label: 'influence counter, scry 2, then target opponent chooses' } as Partial<TriggerDef>)),
  },
  'Seize the Spotlight': {
    "each opponent chooses fame or fortune. for each player who chose fame, gain control of a creature that player controls until end of turn. untap those creatures and they gain haste until end of turn. for each player who chose fortune, you draw a card and create a treasure token": d =>
      spell(d, [S('seize')]),
  },
  'Gix, Yawgmoth Praetor': {
    "whenever a creature deals combat damage to one of your opponents, its controller may pay 1 life. if they do, they draw a card": d =>
      trig(d, T('combatDamagePlayer', [S('gix')], { subj: 'any', f: { types: ['Creature'] }, pl: 'opp', label: 'its controller may pay 1 life to draw a card' })),
    "{4}{b}{b}{b}, discard x cards: exile the top x cards of target opponent's library. you may play lands and cast spells from among cards exiled this way without paying their mana costs": d => {
      const a: ActAbility = { label: "{4}{B}{B}{B}, Discard X cards: Exile the top X cards of target opponent's library", mana: { generic: 4, B: 3 } as Cost, p3cDiscardX: true, tslots: [OPP], effects: [S('gixAct')] };
      (d.abilities ??= []).push(a);
    },
  },
  'Phyrexian Obliterator': {
    "whenever a source deals damage to ~, that source's controller sacrifices that many permanents": d =>
      trig(d, T('dealtDamage', [S('obliterator')], { subj: 'self', label: "that source's controller sacrifices that many permanents" })),
  },
};
