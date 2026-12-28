import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import type { FeeOptionMeta } from "@ledgerhq/coin-module-framework/api/index";
import type { Currency } from "@domain/entity-currency";
import type { Account, TokenAccount } from "@ledgerhq/types-live";
import { useCalculateCountervalueCallback } from "@features/platform-market-countervalues";
import type {
  SponsoredCoinApi,
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import { findFeeTokenAccount } from "./feeAsset";
import { STANDARD_FEE_OPTION_ID, type SponsoredEligibility } from "./types";

// The rent is bound to the quote Review shows, so it is kept close to the provider's live price.
export const QUOTE_REFRESH_MS = 30_000;
// Tronify states no lifetime for a quote: two missed refreshes make it too old to approve.
export const QUOTE_LIFETIME_MS = 60_000;
// How long an offer waits for a requested quote before the user is told there is no price.
export const QUOTE_TIMEOUT_MS = 5_000;

/** `loading`: listed, its quote for the current intent still to come. `expired`: its last quote is
 * too old to approve and a new one is on its way. `unavailable`: its first quote is late, or its new
 * one failed or is late; a later refresh can still bring it back. `withdrawn`: no longer offered. */
export type SponsoredOfferState = "loading" | "live" | "expired" | "unavailable" | "withdrawn";

export type SponsoredOffer = Readonly<{
  id: string;
  feeAsset: SponsoredFeeAsset;
  quote: SponsoredFeeQuote | null;
  /** When `quote` was fetched, in ms since epoch. */
  quotedAt: number | null;
  state: SponsoredOfferState;
  /** The sub-account the fee is paid from; null for a native fee asset, or when the account holds none. */
  feeTokenAccount: TokenAccount | null;
}>;

type OfferEntry = Omit<SponsoredOffer, "feeTokenAccount"> &
  Readonly<{
    /** Since when a `loading` or `expired` offer waits for a requested quote, in ms since epoch. */
    waitingSince?: number;
  }>;

type UseSponsoredFeeQuoteParams = Readonly<{
  mainAccount: Account | null;
  /** Null when sponsorship is off or the network has no seam. */
  seam: SponsoredCoinApi | null;
  intent: unknown;
  /** Nothing is offered or quoted until it is `allowed`. */
  eligibility: SponsoredEligibility;
  /** The intent builder rejected the transaction: withdraw the offers rather than wait on them. */
  intentFailed?: boolean;
  /** Re-quotes periodically while true, keeping each quote until the next one lands; quotes only
   * expire meanwhile. */
  refresh: boolean;
  counterValueCurrency: Currency;
}>;

export type SponsoredFeeQuoteResult = Readonly<{
  /** Every sponsored option met for this send, in the order the seam lists them. */
  offers: readonly SponsoredOffer[];
  /** Some offer is not withdrawn. */
  available: boolean;
  loading: boolean;
  /** An asset amount in the counter-value currency's base units; null without a rate. */
  valueInFiat: (asset: SponsoredFeeAsset, amount: bigint) => BigNumber | null;
}>;

/** Whether the offer's quote can still be approved. */
export function isOfferLive(offer: SponsoredOffer | null, now = Date.now()): boolean {
  return (
    offer?.state === "live" && offer.quotedAt !== null && now < offer.quotedAt + QUOTE_LIFETIME_MS
  );
}

const isSponsoredOption = (option: FeeOptionMeta): boolean => option.id !== STANDARD_FEE_OPTION_ID;

const withdrawn = (entry: OfferEntry): OfferEntry => ({
  ...entry,
  quote: null,
  quotedAt: null,
  state: "withdrawn",
});

const withdrawAll = (entries: readonly OfferEntry[]): readonly OfferEntry[] =>
  entries.every(entry => entry.state === "withdrawn") ? entries : entries.map(withdrawn);

const withdrawOne = (
  entries: readonly OfferEntry[],
  id: string,
  applies: (entry: OfferEntry) => boolean = () => true,
): readonly OfferEntry[] =>
  entries.map(entry => (entry.id === id && applies(entry) ? withdrawn(entry) : entry));

// The last known offers wait for the new intent's quotes rather than drop the user's pick.
const awaitingQuotes = (entries: readonly OfferEntry[]): readonly OfferEntry[] =>
  entries.map(({ waitingSince: _waitingSince, ...entry }): OfferEntry =>
    entry.state === "withdrawn"
      ? entry
      : { ...entry, quote: null, quotedAt: null, state: "loading" },
  );

function relist(
  entries: readonly OfferEntry[],
  listed: readonly FeeOptionMeta[],
  requestedAt: number,
): readonly OfferEntry[] {
  const listedIds = new Set(listed.map(option => option.id));
  return [
    ...listed.map((option): OfferEntry => ({
      id: option.id,
      // A sponsored option always pays in a SponsoredFeeAsset; FeeOptionMeta types it as AssetInfo.
      feeAsset: option.feeAsset as SponsoredFeeAsset,
      quote: null,
      quotedAt: null,
      state: "loading",
      waitingSince: requestedAt,
    })),
    ...entries.filter(entry => !listedIds.has(entry.id)).map(withdrawn),
  ];
}

// A first quote landing late still counts, unless a refresh brought one meanwhile.
const awaitsFirstQuote = (entry: OfferEntry): boolean =>
  entry.state !== "withdrawn" && entry.quote === null;

const isAwaitingQuote = (entry: Pick<OfferEntry, "state">): boolean =>
  entry.state === "loading" || entry.state === "expired";

const isWithoutPrice = (entry: OfferEntry): boolean =>
  entry.state === "expired" || entry.state === "unavailable";

const isRefreshable = (entry: OfferEntry): boolean =>
  entry.state === "live" || isWithoutPrice(entry);

const expiryOf = (quotedAt: number): number => quotedAt + QUOTE_LIFETIME_MS;

const lacksLiveQuote = ({ quotedAt }: OfferEntry): boolean =>
  quotedAt === null || Date.now() >= expiryOf(quotedAt);

const quoted = (
  entries: readonly OfferEntry[],
  id: string,
  quote: SponsoredFeeQuote,
  accepts: (entry: OfferEntry) => boolean,
): readonly OfferEntry[] =>
  entries.map(entry =>
    entry.id === id && accepts(entry)
      ? { ...entry, quote, quotedAt: Date.now(), state: "live" }
      : entry,
  );

const expireQuote = (
  entries: readonly OfferEntry[],
  id: string,
  quotedAt: number,
  now: number,
): readonly OfferEntry[] =>
  entries.map(entry =>
    entry.id === id && entry.state === "live" && entry.quotedAt === quotedAt
      ? { ...entry, state: "expired", waitingSince: now }
      : entry,
  );

const stopWaiting = (entries: readonly OfferEntry[], id: string): readonly OfferEntry[] =>
  entries.map(entry =>
    entry.id === id && entry.state === "expired" ? { ...entry, state: "unavailable" } : entry,
  );

const stopWaitingSince = (
  entries: readonly OfferEntry[],
  id: string,
  waitingSince: number,
): readonly OfferEntry[] => {
  const gaveUp = (entry: OfferEntry): boolean =>
    entry.id === id && entry.waitingSince === waitingSince && isAwaitingQuote(entry);
  return entries.some(gaveUp)
    ? entries.map(entry => (gaveUp(entry) ? { ...entry, state: "unavailable" } : entry))
    : entries;
};

const waitAgain = (entries: readonly OfferEntry[], now: number): readonly OfferEntry[] =>
  entries.some(isWithoutPrice)
    ? entries.map(entry =>
        isWithoutPrice(entry) ? { ...entry, state: "expired", waitingSince: now } : entry,
      )
    : entries;

export function useSponsoredFeeQuote({
  mainAccount,
  seam,
  intent,
  eligibility,
  intentFailed = false,
  refresh,
  counterValueCurrency,
}: UseSponsoredFeeQuoteParams): SponsoredFeeQuoteResult {
  const nativeCurrency = mainAccount?.currency ?? null;

  const [entries, setEntries] = useState<readonly OfferEntry[]>([]);
  const [listing, setListing] = useState(false);
  const entriesRef = useRef(entries);
  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);
  const requestQuoteRef = useRef<((id: string) => void) | null>(null);

  useEffect(() => {
    let ignore = false;

    if (!seam || intentFailed || eligibility !== "allowed") {
      setEntries(withdrawAll);
      setListing(false);
      return;
    }

    setEntries(awaitingQuotes);
    // Intent rebuilds after every edit: the offers wait for it.
    if (intent == null) {
      setListing(false);
      return;
    }

    setListing(true);
    void (async () => {
      let listed: FeeOptionMeta[];
      try {
        listed = (await seam.listFeeOptions(intent)).filter(isSponsoredOption);
      } catch (error) {
        log("sponsored-send", "listFeeOptions failed", { error });
        if (!ignore) {
          setEntries(withdrawAll);
          setListing(false);
        }
        return;
      }
      if (ignore) return;
      const requestedAt = Date.now();
      setEntries(current => relist(current, listed, requestedAt));
      setListing(false);

      await Promise.all(
        listed.map(async ({ id }) => {
          try {
            const quote = await seam.estimateSponsoredFeeQuote(intent, id);
            if (!ignore) {
              setEntries(current => quoted(current, id, quote, awaitsFirstQuote));
            }
          } catch (error) {
            log("sponsored-send", "sponsored fee quote failed", { feeOptionId: id, error });
            // Without a quote the native-fee error can't be waived, so Review would dead-end.
            if (!ignore) setEntries(current => withdrawOne(current, id, awaitsFirstQuote));
          }
        }),
      );
    })();

    return () => {
      ignore = true;
    };
  }, [seam, intent, intentFailed, eligibility]);

  useEffect(() => {
    if (!refresh || !seam || intentFailed || intent == null) return;
    let ignore = false;
    const inFlight = new Set<string>();

    // A failed quote alone can't tell a passing failure from a switched-off option: only a list that
    // still offers another sponsored option but not this one withdraws it.
    const withdrawIfDropped = async (id: string) => {
      let listed: FeeOptionMeta[];
      try {
        listed = (await seam.listFeeOptions(intent)).filter(isSponsoredOption);
      } catch (error) {
        log("sponsored-send", "listFeeOptions failed after a quote refresh", { error });
        return;
      }
      const dropped = listed.length > 0 && !listed.some(option => option.id === id);
      if (!ignore && dropped) setEntries(current => withdrawOne(current, id));
    };

    const refreshOffer = async (id: string) => {
      let quote: SponsoredFeeQuote;
      inFlight.add(id);
      try {
        quote = await seam.estimateSponsoredFeeQuote(intent, id);
      } catch (error) {
        log("sponsored-send", "sponsored fee quote refresh failed", { feeOptionId: id, error });
        if (ignore) return;
        setEntries(current => stopWaiting(current, id));
        void withdrawIfDropped(id);
        return;
      } finally {
        inFlight.delete(id);
      }
      if (!ignore) setEntries(current => quoted(current, id, quote, isRefreshable));
    };

    const requestQuote = (id: string) => {
      if (!inFlight.has(id)) void refreshOffer(id);
    };
    requestQuoteRef.current = requestQuote;

    // Quotes may have aged past their lifetime, or never come, while refresh was off.
    const now = Date.now();
    setEntries(current => waitAgain(current, now));
    entriesRef.current
      .filter(entry => isRefreshable(entry) && lacksLiveQuote(entry))
      .forEach(entry => requestQuote(entry.id));

    const timer = setInterval(() => {
      entriesRef.current.filter(isRefreshable).forEach(entry => requestQuote(entry.id));
    }, QUOTE_REFRESH_MS);
    return () => {
      ignore = true;
      requestQuoteRef.current = null;
      clearInterval(timer);
    };
  }, [refresh, seam, intent, intentFailed]);

  useEffect(() => {
    if (!refresh) return;
    const runAt = (time: number, run: () => void) =>
      setTimeout(run, Math.max(0, time - Date.now()));
    const timers = entries.flatMap(({ id, state, quotedAt, waitingSince }) => {
      if (state === "live" && quotedAt !== null) {
        const expire = () => {
          const now = Date.now();
          setEntries(current => expireQuote(current, id, quotedAt, now));
          requestQuoteRef.current?.(id);
        };
        return [runAt(expiryOf(quotedAt), expire)];
      }
      if (isAwaitingQuote({ state }) && waitingSince !== undefined) {
        const giveUp = () => setEntries(current => stopWaitingSince(current, id, waitingSince));
        return [runAt(waitingSince + QUOTE_TIMEOUT_MS, giveUp)];
      }
      return [];
    });
    return () => timers.forEach(clearTimeout);
  }, [entries, refresh]);

  const offers = useMemo(
    () =>
      entries.map(({ waitingSince: _waitingSince, ...entry }): SponsoredOffer => ({
        ...entry,
        feeTokenAccount: findFeeTokenAccount(mainAccount, entry.feeAsset),
      })),
    [entries, mainAccount],
  );

  const calculateCountervalue = useCalculateCountervalueCallback({ to: counterValueCurrency });
  const valueInFiat = useCallback(
    (asset: SponsoredFeeAsset, amount: bigint): BigNumber | null => {
      const currency =
        asset.type === "native" ? nativeCurrency : findFeeTokenAccount(mainAccount, asset)?.token;
      if (!currency) return null;
      return calculateCountervalue(currency, new BigNumber(amount.toString())) ?? null;
    },
    [nativeCurrency, mainAccount, calculateCountervalue],
  );

  return useMemo(
    () => ({
      offers,
      available: offers.some(offer => offer.state !== "withdrawn"),
      loading: listing || offers.some(offer => offer.state === "loading"),
      valueInFiat,
    }),
    [offers, listing, valueInFiat],
  );
}
