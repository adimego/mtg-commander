/** Deck JSON with compact image references (Phase 5b), expanded back to the original Scryfall-shaped data.
 *  Import deck data from here, not from the .json files directly, so image_uris are always present. */
import preconsRaw from './precons.json';
import namorRaw from './namor.json';
import zurgoRaw from './zurgo.json';
import krenkoRaw from './krenko.json';
import { expandDeckImages } from '../import/imageRefs';

type Raw = { decks: unknown[]; cards: Record<string, Record<string, unknown>> };
export const preconsData = expandDeckImages(preconsRaw as unknown as Raw);
export const namorData = expandDeckImages(namorRaw as unknown as Raw);
export const zurgoData = expandDeckImages(zurgoRaw as unknown as Raw);
export const krenkoData = expandDeckImages(krenkoRaw as unknown as Raw);
