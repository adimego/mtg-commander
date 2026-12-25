import './scripts/register';
// Card scripts: hand-written rules for exact Oracle lines the generic compiler can't express.
// Each entry is keyed by card name, then by the exact normalized line the compiler reported as unparsed
// ("~" = the card's name, lowercase, no trailing period). If Oracle text changes, the key stops matching and
// the card honestly falls back to limited support.
//
// Engine cleanup Phase 5a: the hand-written entries live in mechanic-grouped modules under ./scripts/.
// No card name appears in two tables, so the merge order does not matter.
import { SCRIPTS } from './scripts/defs/scripts';
import { SCRIPTS_TOKENS } from './scripts/tokens';
import { SCRIPTS_LIBRARY } from './scripts/library';
import { SCRIPTS_GRAVEYARD } from './scripts/graveyard';
import { SCRIPTS_COPIES } from './scripts/copies';
import { SCRIPTS_COMBAT } from './scripts/combat';
import { SCRIPTS_COSTS_CASTING } from './scripts/costs-casting';
import { SCRIPTS_COUNTERS } from './scripts/counters';
import { SCRIPTS_ONEOFF } from './scripts/oneoff';

Object.assign(SCRIPTS, SCRIPTS_TOKENS, SCRIPTS_LIBRARY, SCRIPTS_GRAVEYARD, SCRIPTS_COPIES, SCRIPTS_COMBAT, SCRIPTS_COSTS_CASTING, SCRIPTS_COUNTERS, SCRIPTS_ONEOFF);

export { SCRIPTS, applyScripts, exactXTargets } from './scripts/defs/scripts';
