import bippath from "bip32-path";
import isEqual from "lodash/isEqual";
import BigNumber from "bignumber.js";
import {
  Observable,
  Observer,
  Subject,
  defaultIfEmpty,
  from,
  isObservable,
  lastValueFrom,
  map,
  of,
  takeLast,
  takeUntil,
} from "rxjs";
import { log } from "@ledgerhq/logs";
import { WrongDeviceForAccount } from "../errors";
import {
  getSeedIdentifierDerivation,
  getCurveForLegacyDerivationMode,
  getDerivationModesForCurrency,
  getDerivationScheme,
  runDerivationScheme,
  isIterableDerivationMode,
  derivationModeSupportsIndex,
  getMandatoryEmptyAccountSkip,
  getDerivationModeStartsAt,
} from "../derivation";
import {
  isAccountEmpty,
  clearAccount,
  emptyHistoryCache,
  encodeAccountId,
  decodeAccountId,
} from "../account";
import {
  generateHistoryFromOperations,
  recalculateAccountBalanceHistories,
} from "../account/balanceHistoryCache";
import { type AccountBalancesResult, withAccountBalances } from "../account/balances";
import { shouldRetainPendingOperation } from "../account/pending";
import { shouldShowNewAccount } from "../account/support";
import getAddressWrapper, { GetAddressFn } from "./getAddressWrapper";
import type { AddressLookup } from "../api/types";
import type { GetAddressResult } from "../derivation";
import type { CryptoCurrency } from "../types";
import type {
  Account,
  AccountBridge,
  AccountRaw,
  CurrencyBridge,
  DerivationMode,
  Operation,
  ProtoNFT,
  ScanAccountEvent,
  SyncConfig,
  TransactionCommon,
  TransactionStatusCommon,
} from "@ledgerhq/types-live";

type IterateParams = {
  index: number;
  derivationsCache: Record<string, GetAddressResult>;
  derivationScheme: string;
  derivationMode: DerivationMode;
  currency: CryptoCurrency;
  deviceId: string;
};

// Customize the way to iterate on the keychain derivation
type IterateResult = ((params: IterateParams) => Promise<GetAddressResult | null>) & {
  keyHasMoreAddresses?: () => boolean;
};

export type IterateResultBuilder = ({
  result, // derivation on the "root" of the derivation
  derivationMode, // identify the current derivation scheme
  derivationScheme,
}: {
  result: GetAddressResult;
  derivationMode: DerivationMode;
  derivationScheme: string;
}) => Promise<IterateResult>;

export type AccountShapeInfo<A extends Account = Account> = {
  currency: CryptoCurrency;
  address: string;
  index: number;
  initialAccount?: A | undefined;
  derivationPath: string;
  derivationMode: DerivationMode;
  rest?: any;
  deviceId?: string;
};

export type GetAccountShape<A extends Account = Account> = (
  accountShape: AccountShapeInfo<A>,
  config: SyncConfig,
) => Promise<Partial<A>>;
export type GetAccountShapeStream<A extends Account = Account> = (
  accountShape: AccountShapeInfo<A>,
  config: SyncConfig,
) => Observable<Partial<A>>;
type AccountUpdater<A extends Account = Account> = (account: A) => A;

/**
 * Normalizes a Promise or Observable to an Observable.
 * This helper function allows the framework to handle both Promise-based
 * and Observable-based getAccountShape implementations uniformly.
 *
 * @param value - Either a Promise or Observable
 * @returns An Observable
 */
function normalizeToObservable<T>(value: Promise<T> | Observable<T>): Observable<T> {
  if (isObservable(value)) {
    return value as Observable<T>;
  }
  return from(value as Promise<T>);
}

// compare that two dates are roughly the same date in order to update the case it would have drastically changed
const sameDate = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) < 1000 * 60 * 30;

// a later sync can report a sequence number the stored operation is missing, but a fetch that
// reports none must never erase one: `mergeOps` replaces `stored` by `fetched` when they differ
const sameSequenceNumber = (stored: Operation, fetched: Operation) => {
  const next = fetched.transactionSequenceNumber;
  if (next === undefined) return true;
  const current = stored.transactionSequenceNumber;
  return current !== undefined && current.isEqualTo(next);
};

// an operation is relatively immutable, however we saw that sometimes it can temporarily change due to reorg,..
// NOTE not symmetrical: `a` is the stored operation, `b` the freshly fetched one
export const sameOp = (a: Operation, b: Operation): boolean =>
  a === b ||
  (a.id === b.id && // hash, accountId, type are in id
    (a.fee ? a.fee.isEqualTo(b.fee) : a.fee === b.fee) &&
    (a.value ? a.value.isEqualTo(b.value) : a.value === b.value) &&
    a.nftOperations?.length === b.nftOperations?.length &&
    sameDate(a.date, b.date) &&
    a.blockHeight === b.blockHeight &&
    sameSequenceNumber(a, b) &&
    // A status the indexer recorded after a first read replaces the stored one.
    !!a.hasFailed === !!b.hasFailed &&
    isEqual(a.senders, b.senders) &&
    isEqual(a.recipients, b.recipients));

// efficiently prepend newFetched operations to existing operations
export function mergeOps(
  existing: Operation[], // existing operations. sorted (newer to older). deduped.
  newFetched: Operation[], // new fetched operations. not sorted. not deduped. time is allowed to overlap inside existing.
): // return a list of operations, deduped and sorted from newer to older
Operation[] {
  // there is new fetched
  if (newFetched.length === 0) return existing;
  // efficient lookup map of id.
  const existingIds: Record<string, Operation> = {};

  for (const o of existing) {
    existingIds[o.id] = o;
  }

  // only keep the newFetched that are not in existing. this array will be mutated
  let newOps = newFetched
    .filter(o => !existingIds[o.id] || !sameOp(existingIds[o.id], o))
    .sort((a, b) => b.date.valueOf() - a.date.valueOf());

  // Deduplicate new ops to guarantee operations don't have dups
  const newOpsIds: Record<string, Operation> = {};
  newOps.forEach(op => {
    newOpsIds[op.id] = op;
  });
  newOps = Object.values(newOpsIds);

  // return existing when there is no real new operations
  if (newOps.length === 0) return existing;
  // edge case, existing can be empty. return the sorted list.
  if (existing.length === 0) return newOps;
  // building up merging the ops
  const all: Operation[] = [];

  for (const o of existing) {
    // prepend all the new ops that have higher date
    while (newOps.length > 0 && newOps[0].date >= o.date) {
      all.push(newOps.shift() as Operation);
    }

    if (!newOpsIds[o.id]) {
      all.push(o);
    }
  }

  return all;
}

/**
 * `mergeOps`, keeping the fetched operations older than every existing one, which `mergeOps`
 * drops: for a sync that reads again a range below its newest stored operation, where the indexer
 * may list a transaction late.
 */
export function mergeOpsKeepingOlder(existing: Operation[], newFetched: Operation[]): Operation[] {
  const merged = mergeOps(existing, newFetched);
  const kept = new Set(merged.map(({ id }) => id));
  const older = [
    ...new Map(newFetched.filter(({ id }) => !kept.has(id)).map(o => [o.id, o])).values(),
  ];
  if (older.length === 0) return merged;
  return [...merged, ...older.sort((a, b) => b.date.valueOf() - a.date.valueOf())];
}

export const mergeNfts = (oldNfts: ProtoNFT[], newNfts: ProtoNFT[]): ProtoNFT[] => {
  // Getting a map of id => NFT
  const newNftsPerId: Record<string, ProtoNFT> = {};
  newNfts.forEach(n => {
    newNftsPerId[n.id] = n;
  });

  // copying the argument to avoid mutating it
  const nfts = oldNfts.slice();
  for (let i = 0; i < nfts.length; i++) {
    const nft = nfts[i];

    // The NFTs are the same, do don't anything
    if (!newNftsPerId[nft.id]) {
      nfts.splice(i, 1);
      i--;
    } else if (!isEqual(nft, newNftsPerId[nft.id])) {
      // Use the new NFT instead
      nfts[i] = newNftsPerId[nft.id];
    }

    // Delete it from the newNfts to keep only the un-added ones at the end
    delete newNftsPerId[nft.id];
  }

  // Prepending newNfts to respect nfts's newest to oldest order
  return Object.values(newNftsPerId).concat(nfts);
};

const getCustomDataFromAccountId = (accountId: string): string | undefined => {
  try {
    return decodeAccountId(accountId).customData;
  } catch {
    return undefined;
  }
};

const getXpubOrAddressFromAccountId = (accountId: string): string | undefined => {
  try {
    return decodeAccountId(accountId).xpubOrAddress;
  } catch {
    return undefined;
  }
};

export const makeSync =
  <
    T extends TransactionCommon = TransactionCommon,
    A extends Account = Account,
    U extends TransactionStatusCommon = TransactionStatusCommon,
    O extends Operation = Operation,
    R extends AccountRaw = AccountRaw,
  >({
    getAccountShape,
    postSync = (_, a) => a,
    shouldMergeOps = true,
    getAccountBalances,
  }: {
    getAccountShape: GetAccountShape<A> | GetAccountShapeStream<A>;
    postSync?: (initial: A, synced: A) => A;
    shouldMergeOps?: boolean | ((account: A) => Promise<boolean>);
    /** Family rows of the balance breakdown for the synced account, read after `postSync`. */
    getAccountBalances?: (account: A) => AccountBalancesResult;
  }): AccountBridge<T, A, U, O, R>["sync"] =>
  (initial: A, syncConfig: SyncConfig): Observable<AccountUpdater<A>> =>
    new Observable((o: Observer<AccountUpdater<A>>) => {
      let innerSub: { unsubscribe: () => void } | null = null;
      let cancelled = false;

      async function main() {
        const customData = getCustomDataFromAccountId(initial.id);
        const accountId = encodeAccountId({
          type: "js",
          version: "2",
          currencyId: initial.currency.id,
          // Identity comes from the immutable account id, decoupled from the mutable `xpub` field
          // (so healing xpub to the public key never re-keys the account). Only if the id is
          // undecodable (malformed) do we fall back to the pre-existing recovery behaviour.
          xpubOrAddress:
            getXpubOrAddressFromAccountId(initial.id) ?? (initial.xpub || initial.freshAddress),
          derivationMode: initial.derivationMode,
          ...(customData && { customData }),
        });
        const needClear = initial.id !== accountId;

        try {
          const freshAddressPath = getSeedIdentifierDerivation(
            initial.currency,
            initial.derivationMode as DerivationMode,
          );

          // Awaited before `getAccountShape` starts: its promise has no handler until `shape$` is
          // subscribed, so a rejection during this await would go unhandled.
          const mergesOps =
            typeof shouldMergeOps === "function" ? await shouldMergeOps(initial) : shouldMergeOps;

          const shapeResult = getAccountShape(
            {
              currency: initial.currency,
              index: initial.index,
              address: initial.freshAddress,
              derivationPath: freshAddressPath,
              derivationMode: initial.derivationMode as DerivationMode,
              initialAccount: needClear ? clearAccount(initial) : initial,
            },
            syncConfig,
          );

          const shape$ = normalizeToObservable(shapeResult);

          const updater =
            (shape: Partial<A>) =>
            (acc: A): A => {
              let a = acc; // a is a immutable version of Account, based on acc

              if (needClear && acc.id !== accountId) {
                a = clearAccount(acc);
              }

              // FIXME reconsider doing mergeOps here. work is redundant for impl like eth
              const operations = mergesOps
                ? mergeOps(a.operations, shape.operations || [])
                : shape.operations || [];

              a = postSync(a, {
                ...a,
                id: accountId,
                spendableBalance: shape.balance || a.balance,
                operationsCount: shape.operationsCount || operations.length,
                lastSyncDate: new Date(),
                creationDate:
                  operations.length > 0 ? operations[operations.length - 1].date : new Date(),
                ...shape,
                operations,
                pendingOperations: a.pendingOperations.filter(op =>
                  shouldRetainPendingOperation(a, op),
                ),
              });

              a = withAccountBalances(a, getAccountBalances?.(a));

              a = recalculateAccountBalanceHistories(a, acc);

              if (shape.used === undefined && !a.used) {
                a.used = !isAccountEmpty(a);
              }

              return a;
            };

          const observer: Observer<Partial<A>> = {
            next: shape => {
              if (!cancelled) o.next(updater(shape));
            },
            complete: () => {
              if (!cancelled) o.complete();
            },
            error: e => {
              if (!cancelled) o.error(e);
            },
          };

          innerSub = shape$.subscribe(observer);
          if (cancelled) {
            innerSub.unsubscribe();
            return;
          }
        } catch (e) {
          if (!cancelled) o.error(e);
        }
      }

      main();
      return () => {
        cancelled = true;
        innerSub?.unsubscribe();
      };
    });

const deriveAtIndex = async (
  getAddressFn: GetAddressFn,
  { index, derivationsCache, derivationScheme, derivationMode, currency, deviceId }: IterateParams,
): Promise<GetAddressResult> => {
  const freshAddressPath = runDerivationScheme(derivationScheme, currency, {
    account: index,
  });
  const cacheKey = `${freshAddressPath}:${derivationMode}`;
  let res = derivationsCache[cacheKey];
  if (!res) {
    res = await getAddressWrapper(getAddressFn)(deviceId, {
      currency,
      path: freshAddressPath,
      derivationMode,
    });
    derivationsCache[cacheKey] = res;
  }
  return res;
};

const defaultIterateResultBuilder =
  (getAddressFn: GetAddressFn): IterateResultBuilder =>
  async () => {
    return params => deriveAtIndex(getAddressFn, params);
  };

const lookupIterateResultBuilder =
  (getAddressFn: GetAddressFn, addressLookup: AddressLookup): IterateResultBuilder =>
  async () => {
    let keyIndex: number | undefined;
    let previousPath: string | undefined;
    let queue: GetAddressResult[] = [];

    const iterate = async (params: IterateParams) => {
      if (queue.length === 0) {
        keyIndex ??= params.index;
        const derived = await deriveAtIndex(getAddressFn, { ...params, index: keyIndex++ });
        if (derived.path === previousPath) return null;

        previousPath = derived.path;
        const addresses = await addressLookup.getAddresses(derived);
        queue = addresses.map(address => ({ ...derived, address }));
      }

      return queue.shift() ?? null;
    };

    return Object.assign(iterate, { keyHasMoreAddresses: () => queue.length > 0 });
  };

export const makeScanAccounts =
  <A extends Account = Account>({
    getAccountShape,
    buildIterateResult,
    getAddressLookup,
    getAddressFn,
    postSync = (_, a) => a,
    getAccountBalances,
  }: {
    getAccountShape: GetAccountShape<A> | GetAccountShapeStream<A>;
    buildIterateResult?: IterateResultBuilder;
    getAddressLookup?: (currency: CryptoCurrency) => Promise<AddressLookup | undefined>;
    getAddressFn: GetAddressFn;
    postSync?: (initial: A, synced: A) => A;
    /** Family rows of the balance breakdown for the scanned account, read after `postSync`. */
    getAccountBalances?: (account: A) => AccountBalancesResult;
  }): CurrencyBridge["scanAccounts"] =>
  ({ currency, deviceId, syncConfig, scheme }): Observable<ScanAccountEvent> =>
    new Observable((outerObs: Observer<{ type: "discovered"; account: Account }>) => {
      let finished = false;
      const teardown$ = new Subject<void>();

      const unsubscribe = () => {
        teardown$.next();
        teardown$.complete();
        finished = true;
      };

      const derivationsCache: Record<string, GetAddressResult> = {};

      function stepAccount(
        index: number,
        res: GetAddressResult,
        derivationMode: DerivationMode,
        seedIdentifier: string,
      ): Observable<Account | null> {
        if (finished) return of(null);

        const { address, path: freshAddressPath, ...rest } = res;

        const accountShapeResult = getAccountShape(
          {
            currency,
            index,
            address,
            derivationPath: freshAddressPath,
            derivationMode,
            rest,
            deviceId,
          },
          syncConfig,
        );

        const accountShape$: Observable<Partial<Account>> =
          normalizeToObservable(accountShapeResult);

        function accountShapePipe(accountShape: Partial<Account>): Account {
          const freshAddress = address;
          const operations = accountShape.operations || [];
          const operationsCount = accountShape.operationsCount || operations.length;
          const creationDate =
            operations.length > 0 ? operations[operations.length - 1].date : new Date();
          const balance = accountShape.balance || new BigNumber(0);
          const spendableBalance = accountShape.spendableBalance || new BigNumber(0);
          if (!accountShape.id) throw new Error("account ID must be provided");
          if (balance.isNaN()) throw new Error("invalid balance NaN");
          const initialAccount: Account = {
            type: "Account",
            id: accountShape.id,
            seedIdentifier,
            freshAddress,
            freshAddressPath,
            derivationMode,
            used: false,
            index,
            currency,
            operationsCount,
            operations: [],
            swapHistory: [],
            pendingOperations: [],
            lastSyncDate: new Date(),
            creationDate,
            // overrides
            balance,
            spendableBalance,
            blockHeight: 0,
            balanceHistoryCache: emptyHistoryCache,
          };
          let account = { ...initialAccount, ...accountShape };

          if (account.balanceHistoryCache === emptyHistoryCache) {
            account.balanceHistoryCache = generateHistoryFromOperations(account);
          }

          if (accountShape.used === undefined) {
            account.used = !isAccountEmpty(account);
          }

          // Bitcoin needs to compute the freshAddressPath itself,
          // so we update it afterwards
          if (account?.freshAddressPath) {
            res.address = account.freshAddress;
            derivationsCache[account.freshAddressPath] = res;
          }

          // Temporary: we're going to remove transformations in postSync that should be done in getAccountShape
          // Using the generic doesn't resolve correctly
          // oxlint-disable-next-line typescript/consistent-type-assertions
          const synced = postSync(initialAccount as unknown as A, account as unknown as A);
          account = withAccountBalances(synced, getAccountBalances?.(synced));

          log("scanAccounts", "derivationsCache", res);

          log(
            "scanAccounts",
            `scanning ${currency.id} at ${freshAddressPath}: ${res.address} resulted of ${
              account ? `Account with ${account.operations.length} txs` : "no account"
            }`,
          );

          return account;
        }

        return accountShape$.pipe(takeUntil(teardown$), map(accountShapePipe));
      }

      async function main() {
        try {
          const addressLookup = await getAddressLookup?.(currency);
          const iterateResultBuilder =
            buildIterateResult ??
            (addressLookup
              ? lookupIterateResultBuilder(getAddressFn, addressLookup)
              : defaultIterateResultBuilder(getAddressFn));

          let derivationModes: DerivationMode[] = [];
          if (scheme === null || scheme === undefined) {
            derivationModes = getDerivationModesForCurrency(currency);
          } else {
            derivationModes = [scheme];
          }

          for (const derivationMode of derivationModes) {
            if (finished) break;
            const path = getSeedIdentifierDerivation(currency, derivationMode);
            log("scanAccounts", `scanning ${currency.id} on derivationMode=${derivationMode}`);
            const seedCacheKey = `${path}:${derivationMode}`;
            let result: GetAddressResult = derivationsCache[seedCacheKey];

            if (!result) {
              const curve = getCurveForLegacyDerivationMode(currency, derivationMode);
              try {
                result = await getAddressFn(deviceId, {
                  currency,
                  path,
                  derivationMode,
                  ...(curve && { curve }),
                });

                derivationsCache[seedCacheKey] = result;
              } catch (e) {
                if ((e as { name?: string })?.name === "UnsupportedDerivation") {
                  log("scanAccounts", "ignore derivationMode=" + derivationMode);
                  continue;
                }
                throw e;
              }
            }

            if (!result) continue;

            const seedIdentifier = result.publicKey;
            let emptyCount = 0;
            // We only ever propose ONE new (empty) account: the first empty index
            // available. Intermediate empty accounts sitting inside a gap before a
            // later used account must not be offered as creatable.
            let firstEmptyAccountEmitted = false;
            const mandatoryEmptyAccountSkip = getMandatoryEmptyAccountSkip(
              derivationMode,
              currency,
            );
            const derivationScheme = getDerivationScheme({
              derivationMode,
              currency,
            });

            const stopAt = isIterableDerivationMode(derivationMode) ? 255 : 1;
            const startsAt = getDerivationModeStartsAt(derivationMode);

            log(
              "debug",
              `start scanning account process. MandatoryEmptyAccountSkip ${mandatoryEmptyAccountSkip} / StartsAt: ${startsAt} - StopAt: ${stopAt}`,
            );

            const iterateResult = await iterateResultBuilder({
              result,
              derivationMode,
              derivationScheme,
            });

            for (let index = startsAt; index < stopAt; index++) {
              log("debug", `start to scan a new account. Index: ${index}`);

              if (finished) {
                log("debug", `new account scanning process has been finished`);
                break;
              }

              if (!derivationModeSupportsIndex(derivationMode, index)) continue;

              const res = await iterateResult({
                index,
                derivationsCache,
                derivationMode,
                derivationScheme,
                currency,
                deviceId,
              });

              if (!res) break;

              const account$ = stepAccount(index, res, derivationMode, seedIdentifier);
              const account = await lastValueFrom(account$.pipe(takeLast(1), defaultIfEmpty(null)));

              if (finished) {
                log("debug", `new account scanning process has been finished`);
                break;
              }
              if (account) {
                const showNewAccount = shouldShowNewAccount(currency, derivationMode);

                if (account.used) {
                  log("debug", `Emit 'discovered' event for a used account. Index: ${index}`);
                  outerObs.next({
                    type: "discovered",
                    account,
                  });
                  // A used account closes the current run of empty accounts: the
                  // gap limit counts *consecutive* empty accounts, so reset here.
                  // This lets discovery cross empty gaps between used accounts as
                  // long as no gap is longer than `mandatoryEmptyAccountSkip`.
                  emptyCount = 0;
                } else {
                  // Offer only the first empty account (lowest index) as creatable.
                  if (!firstEmptyAccountEmitted && showNewAccount) {
                    log(
                      "debug",
                      `Emit 'discovered' event for the first empty account. Index: ${index}`,
                    );
                    outerObs.next({
                      type: "discovered",
                      account,
                    });
                    firstEmptyAccountEmitted = true;
                  }

                  if (iterateResult.keyHasMoreAddresses?.()) continue;
                  if (emptyCount >= mandatoryEmptyAccountSkip) {
                    break; // reached the gap limit of consecutive empty accounts
                  }
                  emptyCount++;
                }
              }
            }
          }

          if (!finished) {
            outerObs.complete();
          }
        } catch (e) {
          outerObs.error(e);
        }
      }

      main();
      return unsubscribe;
    });

export function makeAccountBridgeReceive<A extends Account = Account>(
  getAddressFn: GetAddressFn,
  {
    injectGetAddressParams,
    getAddressLookup,
  }: {
    injectGetAddressParams?: (account: A) => any;
    getAddressLookup?: (currency: CryptoCurrency) => Promise<AddressLookup | undefined>;
  } = {},
) {
  return (
    account: A,
    {
      verify,
      deviceId,
      path,
    }: {
      verify?: boolean;
      deviceId: string;
      subAccountId?: string;
      path?: string;
    },
  ) => {
    const arg = {
      verify,
      currency: account.currency,
      derivationMode: account.derivationMode,
      path: path || account.freshAddressPath,
      ...(injectGetAddressParams && injectGetAddressParams(account)),
    };
    return from(
      getAddressFn(deviceId, arg).then(async r => {
        const accountAddress = account.freshAddress;
        const addressLookup = await getAddressLookup?.(account.currency);

        if (addressLookup) {
          if (verify && !addressLookup.keyControlsAccount(r.publicKey, account)) {
            throw new WrongDeviceForAccount();
          }

          // The device cannot derive this address, so `r.address` is meaningless.
          return { ...r, address: accountAddress };
        }

        if (verify && r.address !== accountAddress) {
          throw new WrongDeviceForAccount();
        }

        return r;
      }),
    );
  };
}

/**
 * Default trivial implem for updateTransaction, that keeps reference stability (for React)
 */
export function updateTransaction<T extends TransactionCommon>(t: T, patch: Partial<T>): T {
  const patched = { ...t, ...patch };
  return isEqual(t, patched) ? t : patched;
}

/**
 * Default trivial implem for getSerializedAddressParameters
 */
export function getSerializedAddressParameters(account: Account): Buffer {
  return bip32asBuffer(account.freshAddressPath);
}

/**
 * Parses a BIP32 path string (e.g. "m/84'/0'/0'") into an array of path indices.
 * Uses the bip32-path library for consistent parsing across the codebase.
 */
export function pathStringToArray(path: string): number[] {
  return path ? bippath.fromString(path).toPathArray() : [];
}

export function bip32asBuffer(path: string): Buffer {
  const pathElements = pathStringToArray(path);

  const buffer = Buffer.alloc(1 + pathElements.length * 4);
  buffer[0] = pathElements.length;
  pathElements.forEach((element, index) => {
    buffer.writeUInt32BE(element, 1 + 4 * index);
  });
  return buffer;
}
