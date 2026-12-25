/** Compact Scryfall image references (engine cleanup Phase 5b).
 *  The precon/preset deck JSON (precons, namor, zurgo, krenko) stores each card's image_uris as a short reference
 *  iu = "[b:]<scryfall id>?<version>" instead of the two full URLs, and cards.json stores iu instead of img/art.
 *  Standard URL: https://cards.scryfall.io/<normal|art_crop>/<front|back>/<id[0]>/<id[1]>/<id>.jpg?<version>
 *  ("b:" marks a back-face image). Anything that does not match that pattern exactly is kept verbatim
 *  (image_uris / img / art stay in the JSON as an explicit override). expandDeckImages / expandCardImages
 *  rebuild the original objects, so every consumer sees exactly the pre-5b data. */

const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const REF = new RegExp('^(b:)?(' + ID + ')\\?(\\d+)$');
const URL_RE = new RegExp('^https://cards\\.scryfall\\.io/(normal|art_crop)/(front|back)/([0-9a-f])/([0-9a-f])/(' + ID + ')\\.jpg\\?(\\d+)$');

export interface ImageUris { normal: string; art_crop: string }

/** Build the standard Scryfall URL for a size and side. */
export function scryfallImageUrl(size: 'normal' | 'art_crop', id: string, version: string, back = false): string {
  return 'https://cards.scryfall.io/' + size + '/' + (back ? 'back' : 'front') + '/' + id[0] + '/' + id[1] + '/' + id + '.jpg?' + version;
}

/** Reference for a { normal, art_crop } pair, or null when the pair is not the standard pattern (keep it verbatim). */
export function imageRefOf(iu: ImageUris | undefined): string | null {
  if (!iu || typeof iu !== 'object' || Object.keys(iu).length !== 2) return null;
  const n = URL_RE.exec(iu.normal ?? ''), a = URL_RE.exec(iu.art_crop ?? '');
  if (!n || !a || n[1] !== 'normal' || a[1] !== 'art_crop') return null;
  if (n[2] !== a[2] || n[5] !== a[5] || n[6] !== a[6]) return null;
  for (const m of [n, a]) if (m[3] !== m[5][0] || m[4] !== m[5][1]) return null;
  return (n[2] === 'back' ? 'b:' : '') + n[5] + '?' + n[6];
}

/** Expand a reference back into { normal, art_crop }. Throws on a malformed reference. */
export function imageUrisOf(ref: string): ImageUris {
  const m = REF.exec(ref);
  if (!m) throw new Error('Bad image reference: ' + ref);
  const back = !!m[1];
  return { normal: scryfallImageUrl('normal', m[2], m[3], back), art_crop: scryfallImageUrl('art_crop', m[2], m[3], back) };
}

type Obj = Record<string, unknown>;
function expandFace<T extends Obj>(o: T): T {
  if (typeof o.iu !== 'string') return o;
  const out: Obj = {};
  for (const [k, v] of Object.entries(o)) { if (k === 'iu') out.image_uris = imageUrisOf(v as string); else out[k] = v; }
  return out as T;
}

/** Expand one stored precon/preset card (iu -> image_uris, on the card and on its faces). */
export function expandCard<T extends Obj>(c: T): T {
  const out = expandFace(c);
  const faces = (out as Obj).card_faces;
  if (!Array.isArray(faces) || !faces.some(f => f && typeof f === 'object' && typeof (f as Obj).iu === 'string')) return out;
  return { ...out, card_faces: faces.map(f => (f && typeof f === 'object' ? expandFace(f as Obj) : f)) };
}

/** Expand a stored { decks, cards } deck file into the original Scryfall-shaped data. */
export function expandDeckImages<T extends { cards: Record<string, Obj> }>(data: T): T {
  return { ...data, cards: Object.fromEntries(Object.entries(data.cards).map(([n, c]) => [n, expandCard(c)])) };
}

/** Expand stored cards.json entries (iu -> img/art). */
export function expandCardImages<T extends Obj>(cards: T[]): T[] {
  return cards.map(c => {
    if (typeof c.iu !== 'string') return c;
    const iu = imageUrisOf(c.iu as string); const out: Obj = {};
    for (const [k, v] of Object.entries(c)) { if (k === 'iu') { out.img = iu.normal; out.art = iu.art_crop; } else out[k] = v; }
    return out as T;
  });
}
