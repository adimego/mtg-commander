/** Phase 5a: shared helpers for hand-written card scripts formerly in src/engine/scripts.ts. The card entries moved to the mechanic modules in ../. */
// Card scripts: hand-written rules for exact Oracle lines the generic compiler can't express.
// Each entry is keyed by card name, then by the exact normalized line the compiler reported as unparsed
// ("~" = the card's name, lowercase, no trailing period). If Oracle text changes, the key stops matching and
// the card honestly falls back to limited support.
import type { CardDef, Effect, TriggerDef, TSlot, TokenSpec, Filter } from '../../types';
import { lineHash, lookupLineOverride } from '../../grammar/overrides';
import { GINGER, JACE_TOK } from '../support/frc';

export type Patch = (d: CardDef) => void;
export const S = (kind: string, extra: Partial<Effect> = {}): Effect => ({ op: 'script', kind, ...extra });
export const T = (ev: string, effects: Effect[], extra: Partial<TriggerDef> = {}): TriggerDef => ({ on: 'x', ev, label: extra.label ?? 'trigger', effects, ...extra });
export const trig = (d: CardDef, ...ts: TriggerDef[]) => { (d.triggers ??= []).push(...ts); };
export const spell = (d: CardDef, effects: Effect[], tslots?: TSlot[]) => { const sp = (d.spell ??= { effects: [] }); sp.effects.push(...effects); if (tslots) sp.tslots = [...(sp.tslots ?? []), ...tslots]; };
export const YOUR_CREATURES: Filter = { types: ['Creature'], ctrl: 'you' };
export const OPP_CREATURES: Filter = { types: ['Creature'], ctrl: 'opp' };
export const SOLDIER: TokenSpec = { name: 'Soldier', p: 1, t: 1, colors: ['W'], types: ['Creature'], sub: ['Soldier'] };

/** 'for each opponent, … up to one target … that player controls': one optional slot per opponent (up to 3 in a 4-player pod; extra slots stay empty). */
export const eachOpp = (f: Filter, harm = true): TSlot[] => [0, 1, 2].map(i => ({ who: 'perm' as const, f, opt: true, oppIdx: i, harm }));
export const chapter = (d: CardDef, n: number[], effects: Effect[], tslots?: TSlot[]) => trig(d, ...n.map(k => T('chapter', effects, { subj: 'self', ifc: { k: 'evAmt', n: k }, label: `chapter ${'I'.repeat(k).replace('IIII', 'IV')}`, tslots })));
export const ROBOT: TokenSpec = { name: 'Robot Villain', p: 2, t: 2, colors: [], types: ['Artifact', 'Creature'], sub: ['Robot', 'Villain'] };
export const SCRIPTS: Record<string, Record<string, Patch>> = {







};


/** Apply scripts for lines the compiler couldn't parse; covered lines are removed from `unparsed`. */
export function applyScripts(name: string, d: CardDef, unparsed: string[], oracleId?: string) {
  for (let i = unparsed.length - 1; i >= 0; i--) {
    const key = unparsed[i].replace(/\.$/, "");
    const p = lookupLineOverride(oracleId, key) ?? SCRIPTS[name]?.[key] ?? SCRIPTS[name]?.[lineHash(key)];
    if (!p) continue;
    p(d);
    unparsed.splice(i, 1);
  }
  if (!unparsed.length) d.compiled = true;
  B4_FIX[name]?.(d);
  exactXTargets(d);
  if (d.back) exactXTargets(d.back as CardDef);
}

/** Batch 4 audit fixes: correct lines the generic compiler parsed wrongly (applied to every copy of the card). */
export const B4_FIX: Record<string, (d: CardDef) => void> = {
  'Davriel, Rogue Shadowmage': d => { for (const t of d.triggers ?? []) if (t.ev === 'upkeep') t.effects = t.effects.map(e => e.op === 'damage' && e.who === 'self' ? { op: 'damage', n: e.n, pl: 'evp' } : e); },
  'Razorkin Needlehead': d => { for (const t of d.triggers ?? []) if (t.ev === 'drawCard') t.effects = t.effects.map(e => e.op === 'damage' && e.who === 'self' ? { op: 'damage', n: e.n, pl: 'evp' } : e); },
  // Phase 1b: "Whenever one or more … attack" fires once per combat; the grammar's per-attacker 'attacks' trigger would fire once per attacker. Keep the batched script.
  'Alibou, Ancient Witness': d => { d.triggers = (d.triggers ?? []).map(t => t.ev === 'attacks' && t.subj === 'any' ? { on: 'x', ev: 'youAttack', label: 'deal X and scry X', pl: 'you', ifc: { k: 'attacking' }, tslots: t.tslots, effects: [{ op: 'script', kind: 'alibou' }] } as TriggerDef : t); },
};

/**
 * "X target …" (not "up to X target …") needs exactly X targets (CR 601.2c); fewer is legal only when fewer legal
 * targets exist. The generic compiler makes those slots optional and caps them at 8. Mark each such X group exactX and,
 * when the group ends its target list, extend it to 40 slots and widen the "tr:a-b" references that cover it.
 */
export function exactXTargets(d: CardDef) {
  const text = (d.text ?? '').toLowerCase();
  const exact = (label?: string) => {
    const t = (label ?? '').toLowerCase();
    const has = (s: string) => /(^|[^a-z])x targets?\b/.test(s.replace(/up to x targets?\b/g, ''));
    if (label !== undefined && /(^|[^a-z])x targets?\b/.test(t)) return has(t);
    return has(text);
  };
  const seen = new Set<object>();
  const visit = (o: any, label?: string) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    if (Array.isArray(o)) { for (const v of o) visit(v, label); return; }
    const slots: TSlot[] | undefined = Array.isArray(o.tslots) ? o.tslots : undefined;
    if (slots && slots.some(sl => sl?.xIdx !== undefined)) {
      let k = 0; const origLen = slots.length;
      while (k < origLen) {
        if (slots[k]?.xIdx === undefined) { k++; continue; }
        const start = k; while (k < origLen && slots[k]?.xIdx !== undefined) k++;
        const end = k - 1; const grpSlots = slots.slice(start, end + 1);
        const lab = typeof o.label === 'string' ? o.label : label;
        if (!exact(lab)) continue;
        const grp = grpSlots[0].grp ?? start;
        for (const sl of grpSlots) { sl.opt = true; sl.exactX = true; sl.grp = grp; }
        let last = end;
        if (end === origLen - 1 && grpSlots.length < 40) {
          const tmpl = grpSlots[grpSlots.length - 1];
          for (let i = grpSlots.length; i < 40; i++) slots.push({ ...tmpl, ...(tmpl.f ? { f: { ...tmpl.f } } : {}), xIdx: i, distinct: true });
          last = slots.length - 1;
        }
        const wseen = new Set<object>();
        const widen = (v: any): void => {
          if (!v || typeof v !== 'object' || wseen.has(v)) return; wseen.add(v);
          if (Array.isArray(v)) { for (const w of v) widen(w); return; }
          for (const [key, w] of Object.entries(v)) {
            if (typeof w === 'string') { const m = /^tr:(\d+)-(\d+)$/.exec(w); if (m && +m[1] <= end && +m[2] >= start && +m[2] < last) v[key] = `tr:${m[1]}-${last}`; }
            else widen(w);
          }
        };
        widen(o.effects); if (o.modes) widen(o.modes);
      }
    }
    for (const [key, v] of Object.entries(o)) if (key !== 'tslots' && v && typeof v === 'object') visit(v, typeof o.label === 'string' ? o.label : label);
  };
  visit(d);
}

export { GINGER, JACE_TOK };
export type { Effect, TokenSpec, Filter, TriggerDef };
