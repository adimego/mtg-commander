/** Engine cleanup Phase 4b: card scripts (runtime kinds prefixed 'p4b:'). */
import type { CardDef, Effect, Static, TriggerDef, TSlot } from './types';

type Patch = (d: CardDef) => void;
const S = (kind: string): Effect => ({ op: 'script', kind: 'p4b:' + kind });

export const P4B_SCRIPTS: Record<string, Record<string, Patch>> = {
  'Aven Mindcensor': {
    'if an opponent would search a library, that player searches the top four cards of that library instead': d => { (d.statics ??= []).push({ k: 'p4bSearchTop4', who: 'self' } as unknown as Static); },
  },
  "Avatar's Wrath": {
    'choose up to one target creature, then airbend all other creatures': d => {
      d.spell = { effects: [S('avatarsWrath')], tslots: [{ who: 'perm', f: { types: ['Creature'] }, opt: true }] };
    },
    "until your next turn, your opponents can't cast spells from anywhere other than their hands": () => { /* handled by the Avatar's Wrath script above */ },
  },
  'Urabrask // The Great Work': {
    "{r}: exile ~, then return it to the battlefield transformed under its owner's control. activate only as a sorcery and only if you've cast three or more instant and/or sorcery spells this turn": d => {
      (d.abilities ??= []).push({ label: "{R}: Exile Urabrask, then return it transformed", mana: { generic: 0, R: 1 }, sorcery: true, p4bMinIS: 3, effects: [S('urabraskTransform')] });
    },
    'back face: iii — until end of turn, you may cast instant and sorcery spells from any graveyard. if a spell cast this way would be put into a graveyard, exile it instead. exile ~, then return it to the battlefield': d => {
      const b = d.back as CardDef | undefined; if (!b) return;
      const t: TriggerDef = { on: 'x', ev: 'chapter', subj: 'self', ifc: { k: 'evAmt', n: 3 }, label: 'III — cast instants and sorceries from any graveyard until end of turn', effects: [S('greatWork3')] };
      (b.triggers ??= []).push(t);
    },
  },
};

const NL = { notTypes: ['Land'] };
const airbendTrig = (tslots: TSlot[], label: string): Patch => d => { (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label, tslots, effects: [S('airbendTargets')] }); };
const MORE: Record<string, Record<string, Patch>> = {
  'Aang, the Last Airbender': { 'when ~ enters, airbend up to one other target nonland permanent': airbendTrig([{ who: 'perm', f: { ...NL, other: true }, opt: true }], 'airbend up to one other target nonland permanent') },
  'Glider Staff': { 'when ~ enters, airbend up to one target creature': airbendTrig([{ who: 'perm', f: { types: ['Creature'] }, opt: true }], 'airbend up to one target creature') },
  'Airbender Ascension': { 'when ~ enters, airbend up to one target creature': airbendTrig([{ who: 'perm', f: { types: ['Creature'] }, opt: true }], 'airbend up to one target creature') },
  'Airbending Lesson': { 'airbend target nonland permanent': d => { d.spell = { ...(d.spell ?? { effects: [] }), effects: [S('airbendTargets'), ...(d.spell?.effects ?? [])], tslots: [{ who: 'perm', f: NL }] }; } },
  'Whirlwind Technique': { 'airbend up to two target creatures': d => { d.spell = { ...(d.spell ?? { effects: [] }), effects: [...(d.spell?.effects ?? []), S('airbendTargets')], tslots: [...(d.spell?.tslots ?? []), { who: 'perm', f: { types: ['Creature'] }, opt: true }, { who: 'perm', f: { types: ['Creature'] }, opt: true, distinct: true }] }; } },
};
Object.assign(P4B_SCRIPTS, MORE);

const manyAir = (slot: TSlot, n = 40): TSlot[] => Array.from({ length: n }, () => ({ ...slot, opt: true, grp: 90 }));
const ALLY = { name: 'Ally', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Ally'] };
const MORE2: Record<string, Record<string, Patch>> = {
  "Airbender's Reversal": {
    'choose one —\n• destroy target attacking creature.\n• airbend target creature you control': d => {
      d.spell = { effects: [], modes: { min: 1, max: 1, list: [
        { label: 'Destroy target attacking creature', tslots: [{ who: 'perm', f: { types: ['Creature'], attacking: true }, harm: true }], effects: [{ op: 'destroy', who: 't0' }] },
        { label: 'Airbend target creature you control', tslots: [{ who: 'perm', f: { types: ['Creature'], ctrl: 'you' } }], effects: [S('airbendTargets')] },
      ] } };
    },
  },
  'Appa, Steadfast Guardian': {
    'when ~ enters, airbend any number of other target nonland permanents you control': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'airbend any number of other target nonland permanents you control', tslots: manyAir({ who: 'perm', f: { notTypes: ['Land'], ctrl: 'you', other: true } }), effects: [S('airbendTargets')] });
    },
    'whenever you cast a spell from exile, create a 1/1 white ally creature token': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'cast', subj: 'any', pl: 'you', b4eFromExile: true, label: 'create a 1/1 white Ally creature token', effects: [{ op: 'token', n: 1, tok: ALLY }] } as TriggerDef);
    },
  },
  'Appa, Loyal Sky Bison': {
    'whenever ~ enters or attacks, choose one —\n• target creature you control gains flying until end of turn.\n• airbend another target nonland permanent you control': d => {
      const modes = { min: 1, max: 1, list: [
        { label: 'Target creature you control gains flying until end of turn', tslots: [{ who: 'perm' as const, f: { types: ['Creature'], ctrl: 'you' as const } }], effects: [{ op: 'grant', who: 't0', kw: ['flying'], until: 'eot' } as Effect] },
        { label: 'Airbend another target nonland permanent you control', tslots: [{ who: 'perm' as const, f: { notTypes: ['Land'], ctrl: 'you' as const, other: true } }], effects: [S('airbendTargets')] },
      ] };
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'choose one', modes, effects: [] });
      (d.triggers ??= []).push({ on: 'x', ev: 'attacks', subj: 'self', label: 'choose one', modes, effects: [] });
    },
  },
  'Aang, Airbending Master': {
    'when ~ enters, airbend another target creature': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'airbend another target creature', tslots: [{ who: 'perm', f: { types: ['Creature'], other: true } }], effects: [S('airbendTargets')] });
    },
    'whenever one or more creatures you control leave the battlefield without dying, you get an experience counter': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'ltb', subj: 'any', f: { ctrl: 'you', types: ['Creature'] }, batch: true, label: 'you get an experience counter', effects: [S('expIfLeft')] });
    },
    'at the beginning of your upkeep, create a 1/1 white ally creature token for each experience counter you have': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'upkeep', pl: 'you', label: 'create a 1/1 white Ally for each experience counter', effects: [S('allyPerExp')] });
    },
  },
  'Monk Gyatso': {
    'whenever another creature you control becomes the target of a spell or ability, you may airbend that creature': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'targeted', subj: 'other', f: { types: ['Creature'], ctrl: 'you' }, label: 'you may airbend that creature', effects: [S('gyatso')] });
    },
  },
  "Aang, Swift Savior // Aang and La, Ocean's Fury": {
    'when ~ enters, airbend up to one other target creature or spell': d => {
      (d.triggers ??= []).push({ on: 'x', ev: 'etb', subj: 'self', label: 'airbend up to one other target creature or spell', tslots: [{ who: 'spellOrC', f: { other: true }, opt: true }], effects: [S('airbendTargets')] });
    },
    'back face: whenever ~ attack, put a +1/+1 counter on each tapped creature you control': d => {
      const b = d.back as CardDef | undefined; if (!b) return;
      (b.triggers ??= []).push({ on: 'x', ev: 'attacks', subj: 'self', label: 'put a +1/+1 counter on each tapped creature you control', effects: [{ op: 'addC', kind: '+1/+1', n: 1, who: { all: { ctrl: 'you', types: ['Creature'], tapped: true } } } as Effect] });
    },
  },
};
Object.assign(P4B_SCRIPTS, MORE2);
