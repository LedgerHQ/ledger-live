/** The four phrases of the unseeded intro karaoke, as a tuple: adding one is a type error until the count follows. */
export type UnseededIntroPhrases = readonly [string, string, string, string];

/** The phrase count the funnel sends with each karaoke event of the unseeded intro. */
export const UNSEEDED_INTRO_PHRASE_COUNT: UnseededIntroPhrases["length"] = 4;
