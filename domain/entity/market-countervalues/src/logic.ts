import type {
  CounterValueApiId,
  CounterValuePairKey,
  CounterValuesCacheView,
  CounterValuesState,
  CounterValuesStateRaw,
  CountervaluesSettings,
  PairRateMapCache,
  RateMap,
  RateMapRaw,
  RateMapStats,
  TrackingPair,
} from "./types";
import type { Currency } from "@domain/entity-currency";
import {
  datapointRetention,
  formatCounterValueDay,
  formatCounterValueHashes,
  incrementPerGranularity,
  inferCurrencyAPIID,
  magFromTo,
  pairId,
  parseFormattedDate,
} from "./helpers";

/** `Object.keys`, which TypeScript types as plain strings, keeping the key's brand. */
function pairKeysOf(record: Record<CounterValuePairKey, unknown>): CounterValuePairKey[] {
  return Object.keys(record) as CounterValuePairKey[];
}

/**
 * Heuristic to avoid calling exportCountervalues when the persisted export would be unchanged.
 * Uses status (set of pairs) and cache.stats (oldest/earliest per pair) for history bounds.
 */
export function hasNewCountervaluesToExport(
  oldState: CounterValuesState,
  newState: CounterValuesState,
): boolean {
  const oldKeys = pairKeysOf(oldState.status);
  const newKeys = pairKeysOf(newState.status);
  if (oldKeys.length !== newKeys.length) return true;
  const oldSet = new Set(oldKeys);
  for (const id of newKeys) {
    if (!oldSet.has(id)) return true;
  }

  for (const pairId of newKeys) {
    const oldStats = oldState.cache[pairId]?.stats;
    const newStats = newState.cache[pairId]?.stats;
    if (oldStats?.oldest !== newStats?.oldest || oldStats?.earliest !== newStats?.earliest) {
      return true;
    }
  }
  return false;
}

// Raw state for db: history + status; no "latest" (so persistence only changes when history changes).
export function exportCountervalues(
  { data, status }: CounterValuesState,
  trackingPair: TrackingPair[],
): CounterValuesStateRaw {
  const hourlyLimit = formatCounterValueDay(new Date(Date.now() - datapointRetention.hourly));
  const pairIds = new Set(trackingPairIds(trackingPair));

  const out: CounterValuesStateRaw = { status: { ...status } };

  for (const path of pairKeysOf(data)) {
    if (!(data[path] instanceof Map)) continue; // Skip entries that are not maps
    if (!pairIds.has(path)) continue; // Skip pairs that are not tracked anymore

    let size = 0;
    const obj: RateMapRaw = {};

    for (const [k, v] of data[path]) {
      if (k === "latest") continue; // Don't persist latest; export only changes when history changes
      if (k.length === 13 && k.slice(0, 10) < hourlyLimit) continue; // Skip old hourly data
      size++;
      obj[k] = v;
    }

    if (size > 0) {
      out[path] = obj;
    }
  }

  return out;
}

// Restore from raw; status is passed through as-is.
export function importCountervalues(
  { status, ...rest }: CounterValuesStateRaw,
  settings: CountervaluesSettings,
): CounterValuesState {
  const data: CounterValuesState["data"] = {};
  const cache: CounterValuesState["cache"] = {};

  for (const path of pairKeysOf(rest)) {
    const obj = rest[path];
    if (!obj || typeof obj !== "object") continue;
    const map = new Map<string, number>();

    for (const k in obj) {
      map.set(k, obj[k]);
    }

    data[path] = map;
    cache[path] = generateCache(map, settings, true, undefined);
  }

  return {
    data,
    status: status ?? {},
    cache,
    checkHolesOnNextLoad: true,
  };
}

/** Yields the ids of the tracking pairs as stored in the database. */
export function trackingPairIds(trackingPairs: TrackingPair[]): CounterValuePairKey[] {
  return trackingPairs.map(pairId);
}

export const initialState: CounterValuesState = {
  data: {},
  status: {},
  cache: {},
};

export function lenseRateMap(
  state: CounterValuesCacheView,
  pair: {
    from: Currency;
    to: Currency;
  },
): PairRateMapCache | null | undefined {
  const rateId = pairId(pair);
  return state.cache[rateId];
}

export function lenseRate(
  { stats, fallback, map }: PairRateMapCache,
  query: {
    from: Currency;
    to: Currency;
    date?: Date | null | undefined;
  },
): number | null | undefined {
  const { date } = query;
  if (!date) return map.get("latest");
  const { iso, hour, day } = formatCounterValueHashes(date);
  if (stats.earliest && iso > stats.earliest) return map.get("latest");
  return map.get(hour) || map.get(day) || fallback;
}

/**
 * Fingerprint of the rate history that is relevant to a (from, to) pair up to `lastOpDate`.
 *
 * Two states sharing this key produce the same conversions for that pair over that span, so
 * consumers can memoise derived results against it. Changing the format invalidates their caches.
 * `earliestStableDate` is interpolated as a `Date`, so the key depends on the process timezone:
 * compare keys only within one process.
 */
export function historyKey(
  state: CounterValuesCacheView,
  from: Currency,
  to: Currency,
  lastOpDate: Date | null,
): string {
  if (inferCurrencyAPIID(from) === inferCurrencyAPIID(to)) return "identity";
  const pairCache = lenseRateMap(state, { from, to });
  if (!pairCache) return "noCV";
  const { oldest, earliest, earliestStableDate } = pairCache.stats;
  const bucket = lastOpDate ? formatCounterValueDay(lastOpDate) : "0";
  const earliestRelevant = earliest && earliest <= bucket ? earliest : "";
  return `${oldest ?? "_"}|${earliestStableDate ?? "_"}|${earliestRelevant}`;
}

export function calculate(
  state: CounterValuesCacheView,
  initialQuery: {
    value: number;
    from: Currency;
    to: Currency;
    disableRounding?: boolean;
    date?: Date | null | undefined;
    reverse?: boolean;
  },
): number | null | undefined {
  const { from, to } = initialQuery;
  if (from === to) return initialQuery.value;
  const { date, value, disableRounding, reverse } = initialQuery;
  const query = {
    date,
    from,
    to,
  };
  const map = lenseRateMap(state, query);
  if (!map) return;
  let rate = lenseRate(map, query);
  if (!rate) return;
  const mult = reverse
    ? magFromTo(initialQuery.to, initialQuery.from)
    : magFromTo(initialQuery.from, initialQuery.to);

  if (reverse && rate) {
    rate = 1 / rate;
  }

  const val = rate ? value * rate * mult : 0;
  return disableRounding ? val : Math.round(val);
}

export function calculateMany(
  state: CounterValuesCacheView,
  dataPoints: Array<{
    value: number;
    date: Date | null | undefined;
  }>,
  initialQuery: {
    from: Currency;
    to: Currency;
    disableRounding?: boolean;
    reverse?: boolean;
  },
): Array<number | null | undefined> {
  const { reverse, disableRounding } = initialQuery;
  const { from, to } = initialQuery;
  if (from === to) return dataPoints.map(d => d.value);
  const map = lenseRateMap(state, initialQuery);
  if (!map) return Array(dataPoints.length).fill(undefined); // undefined array

  const mult = reverse
    ? magFromTo(initialQuery.to, initialQuery.from)
    : magFromTo(initialQuery.from, initialQuery.to);
  return dataPoints.map(({ value, date }) => {
    if (from === to) return value;
    let rate = lenseRate(map, {
      from,
      to,
      date,
    });
    if (!rate) return;

    if (reverse && rate) {
      rate = 1 / rate;
    }

    const val = rate ? value * rate * mult : 0;
    return disableRounding ? val : Math.round(val);
  });
}

/**
 * Returns `next` with fetched rate patches merged in and the cache of every pair they change
 * regenerated.
 *
 * `patches` are keyed by pair id, each holding date keys (and `latest`) to rates; non-numeric values
 * are skipped. `previous` supplies the cache stats to extend and the post-restore hole check.
 *
 * Copy-on-write: no argument is mutated. A pair a patch changes gets a new `Map` and cache entry;
 * a pair whose values all stay as they were keeps both, unless holes are checked or its cache entry
 * was built with another `autofillGaps`, which rebuilds the entry. When no pair changes, `data` and
 * `cache` are `previous`'s own objects, so a reader of the rates sees nothing new. The result can be
 * stored in a frozen (immer) store and fed back on the next load.
 *
 * @param previous
 * The state the load started from.
 * @param next
 * The state the load built: `previous`'s rates with its own status.
 * @param patches
 * The fetched rates, in the order they apply.
 * @param settings
 * The settings the cache is built with.
 */
export function applyRatePatches(
  previous: CounterValuesState,
  next: Pick<CounterValuesState, "data" | "cache" | "status">,
  patches: Array<Record<CounterValuePairKey, Record<string, unknown>>>,
  settings: CountervaluesSettings,
): CounterValuesState {
  const data = { ...next.data };
  const cache = { ...next.cache };
  const { status } = next;
  const touched = new Set<CounterValuePairKey>();
  const changed = new Set<CounterValuePairKey>();
  for (const patch of patches) {
    for (const key of pairKeysOf(patch)) {
      touched.add(key);
      for (const [k, v] of Object.entries(patch[key])) {
        if (typeof v !== "number") continue;
        if (!changed.has(key)) {
          if (data[key]?.has(k) && Object.is(data[key].get(k), v)) continue;
          data[key] = new Map(data[key]);
          changed.add(key);
        }
        data[key].set(k, v);
      }
      // A pair seen for the first time gets a Map even from an empty patch.
      if (!data[key]) {
        data[key] = new Map();
        changed.add(key);
      }
    }
  }

  // Synchronize cache. checkHoles on first run after restore (checkHolesOnNextLoad) or for new pairs (no status).
  const checkHolesOnNextLoad = previous.checkHolesOnNextLoad === true;
  for (const pair of touched) {
    const checkHoles = checkHolesOnNextLoad || !status[pair];
    const kept = cache[pair];
    if (!changed.has(pair) && !checkHoles && kept?.autofillGaps === settings.autofillGaps) continue;
    const previousStats = previous.cache[pair]?.stats;
    cache[pair] = generateCache(data[pair], settings, checkHoles, previousStats);
  }

  return {
    data: haveSameEntries(data, previous.data) ? previous.data : data,
    cache: haveSameEntries(cache, previous.cache) ? previous.cache : cache,
    status,
    checkHolesOnNextLoad: false,
  };
}

function haveSameEntries<T>(
  a: Record<CounterValuePairKey, T>,
  b: Record<CounterValuePairKey, T>,
): boolean {
  const keys = pairKeysOf(a);
  return keys.length === pairKeysOf(b).length && keys.every(key => a[key] === b[key]);
}

function generateCache(
  rateMap: RateMap,
  settings: CountervaluesSettings,
  checkHoles: boolean,
  previousStats?: RateMapStats | null,
): PairRateMapCache {
  const map = new Map(rateMap);
  const sorted = Array.from(map.keys())
    .sort()
    .filter(k => k !== "latest");
  const oldest = sorted[0];
  const earliest = sorted[sorted.length - 1];
  const oldestDate = oldest ? parseFormattedDate(oldest) : null;
  const earliestDate = earliest ? parseFormattedDate(earliest) : null;
  let earliestStableDate: Date | null | undefined =
    previousStats?.earliestStableDate ?? earliestDate;
  let fallback: number = 0;
  let hasHole = false;

  if (oldestDate && oldest) {
    // we find the most recent stable day and we set it in earliestStableDate (only on first run, not incremental)
    // if autofillGaps is on, shifting daily gaps (hourly don't need to be shifted as it automatically fallback on a day rate)
    const now = Date.now();
    const oldestTime = oldestDate.getTime();
    let shiftingValue = map.get(oldest) || 0;

    if (settings.autofillGaps) {
      fallback = shiftingValue;
    }

    for (let t = oldestTime; t < now; t += incrementPerGranularity.daily) {
      const d = new Date(t);
      const k = formatCounterValueDay(d);

      if (!map.has(k)) {
        if (checkHoles && !hasHole) {
          hasHole = true;
          earliestStableDate = d;
        }

        if (settings.autofillGaps) {
          map.set(k, shiftingValue);
        }
      } else {
        if (settings.autofillGaps) {
          shiftingValue = map.get(k) || 0;
        }
      }
    }

    if (!map.get("latest") && settings.autofillGaps) {
      map.set("latest", shiftingValue);
    }
  } else {
    if (settings.autofillGaps) {
      fallback = map.get("latest") || 0;
    }
  }

  const stats = {
    oldest,
    earliest,
    oldestDate,
    earliestDate,
    earliestStableDate,
  };

  return {
    map,
    stats,
    fallback,
    autofillGaps: settings.autofillGaps,
  };
}

export function resolveTrackingPairs(pairs: TrackingPair[]): TrackingPair[] {
  const trackingPairs: Record<CounterValuePairKey, TrackingPair> = {};

  for (const pair of pairs) {
    const { from, to } = pair;

    if (from === to) continue;

    // dedup and keep oldest date
    let date = pair.startDate;
    const id = pairId(pair);

    if (trackingPairs[id]) {
      const { startDate } = trackingPairs[id];

      if (date) {
        date = date < startDate ? date : startDate;
      }
    }

    trackingPairs[id] = {
      from,
      to,
      startDate: date,
    };
  }

  // to reach more deterministic order, notably in API calls, we sort by from/to
  return pairKeysOf(trackingPairs)
    .sort()
    .map(id => trackingPairs[id]);
}

// supportedCryptoIds holds API IDs from /v3/supported/crypto; an empty list disables the filter.
export function filterSupportedTrackingPairs(
  pairs: TrackingPair[],
  supportedCryptoIds?: CounterValueApiId[],
): TrackingPair[] {
  if (!supportedCryptoIds?.length) return pairs;

  const supportedIds = new Set(supportedCryptoIds);
  const filteredPairs = pairs.filter(({ from }) => {
    if (from.type === "FiatCurrency") return true;
    return supportedIds.has(inferCurrencyAPIID(from));
  });

  return filteredPairs.length === pairs.length ? pairs : filteredPairs;
}
