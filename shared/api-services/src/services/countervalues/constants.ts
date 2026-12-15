/**
 * RTK Query reducer path for the Countervalues Service — stable; it keys the store slice.
 *
 * `LEDGER_COUNTERVALUES_API` also backs `marketApi` in live-common. When that migrates to
 * `domain/api` it injects here rather than adding a `createApi`, as
 * `@domain/api-market-countervalues` and `@domain/api-ofac` do.
 */
export const COUNTERVALUES_REDUCER_PATH = "countervaluesApi";

/** Max retries for transient Countervalues Service request failures. */
export const MAX_RETRIES = 3;

/** CVS answers 400 to any language outside this list. */
export const CVS_LANGUAGES = [
  "en",
  "fr",
  "es",
  "de",
  "ja",
  "ko",
  "zh",
  "ru",
  "pt-br",
  "it",
  "tr",
] as const;
