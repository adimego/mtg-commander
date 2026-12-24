import type { Card, Game } from '../state-types';

/**
 * Module-level scratch state shared by the engine and its rule modules: the game currently being
 * layered / checked (`G`), the game being layered (`g0`) and the source whose chosen creature type
 * 'of the chosen type' filters use when no source uid is passed (`CT_SRC`). Kept on one object so
 * every module reads and writes the same values.
 */
export const G_: { G: Game | null; g0: Game; CT_SRC: Card | undefined } = { G: null, g0: undefined as unknown as Game, CT_SRC: undefined };
