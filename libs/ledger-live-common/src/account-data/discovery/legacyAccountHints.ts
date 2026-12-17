// Exists only for placeholderAccount's Account.seedIdentifier; deleted when `Account` is retired.
import { defer, from } from "rxjs";
import { accountDescriptorKey, type AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountCandidate } from "@features/platform-account-discovery";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import {
  asDerivationMode,
  getSeedIdentifierDerivation,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { fromDescriptorPath } from "@domain/entity-derivation-path";
import type { LegacySeedHook, RunOnTransport } from "../../coin-modules/types";
import getAddress from "../../hw/getAddress";
import { settledThenAborted } from "./settledThenAborted";

export type DerivedLegacyHints = {
  readonly seedIdentifier?: string;
  readonly publicKey?: string;
  readonly address?: string;
};

const MAX_HINTS = 2048;
const hintsByDescriptor = new Map<string, DerivedLegacyHints>();

function isDescriptor(value: unknown): value is AccountDescriptor {
  return (
    typeof value === "object" &&
    value !== null &&
    "purpose" in value &&
    "network" in value &&
    "key" in value
  );
}

/** Keeps device-derived legacy fields (seedIdentifier, account publicKey) aside for placeholderAccount. */
export function recordDerivedLegacyHints(
  descriptor: AccountDescriptor,
  hints: DerivedLegacyHints,
): void {
  if (!isDescriptor(descriptor)) return;
  if (
    hints.seedIdentifier === undefined &&
    hints.publicKey === undefined &&
    hints.address === undefined
  ) {
    return;
  }
  const key = accountDescriptorKey(descriptor);
  const existing = hintsByDescriptor.get(key);
  hintsByDescriptor.delete(key);
  hintsByDescriptor.set(key, {
    seedIdentifier: hints.seedIdentifier ?? existing?.seedIdentifier,
    publicKey: hints.publicKey || existing?.publicKey,
    address: hints.address || existing?.address,
  });
  if (hintsByDescriptor.size > MAX_HINTS) {
    const oldest = hintsByDescriptor.keys().next().value;
    if (oldest !== undefined) hintsByDescriptor.delete(oldest);
  }
}

export function readDerivedLegacyHints(
  descriptor: AccountDescriptor,
): DerivedLegacyHints | undefined {
  if (!isDescriptor(descriptor)) return undefined;
  return hintsByDescriptor.get(accountDescriptorKey(descriptor));
}

export function clearDerivedLegacyHints(): void {
  hintsByDescriptor.clear();
}

export type LegacyDerivation = {
  readonly currency: CryptoCurrency;
  readonly candidate: AccountCandidate;
  readonly signal: AbortSignal;
  readonly runner: RunOnTransport;
  readonly descriptor: AccountDescriptor;
  readonly derivedPublicKey?: string;
  readonly derivedAddress?: string;
  readonly hook?: LegacySeedHook;
};

/** Returns a recorder that reads the seed identifier of a derivation (cached per signal and mode) and records its legacy hints. */
export function createLegacyHintsRecorder(): (derivation: LegacyDerivation) => Promise<void> {
  const seedIdentifiers = new WeakMap<AbortSignal, Map<string, Promise<string | undefined>>>();
  return async ({
    currency,
    candidate,
    signal,
    runner,
    descriptor,
    derivedPublicKey,
    derivedAddress,
    hook,
  }) => {
    const derivationMode = asDerivationMode(candidate.legacyDerivationMode);
    const seedPath = getSeedIdentifierDerivation(currency, derivationMode);
    const useAddressAsSeed = hook?.identifierFrom === "address";
    const derivedSeed = useAddressAsSeed ? derivedAddress : derivedPublicKey;
    let seedCache = seedIdentifiers.get(signal);
    if (!seedCache) {
      seedCache = new Map();
      seedIdentifiers.set(signal, seedCache);
    }
    const seedKey = `${currency.id}:${derivationMode}`;
    let seedIdentifierPromise = seedCache.get(seedKey);
    if (!seedIdentifierPromise) {
      if (derivedSeed !== undefined && fromDescriptorPath(candidate.addressPath) === seedPath) {
        seedIdentifierPromise = Promise.resolve(derivedSeed);
      } else {
        const readSeed = async (): Promise<string | undefined> => {
          const res = await settledThenAborted(
            defer(() =>
              runner(transport =>
                from(
                  Promise.resolve(
                    getAddress(transport, {
                      currency,
                      path: seedPath,
                      derivationMode,
                      curve: hook?.seedCurve?.(fromDescriptorPath(candidate.addressPath)),
                    }),
                  ),
                ),
              ),
            ),
            signal,
          );
          return useAddressAsSeed ? res?.address : res?.publicKey;
        };
        const cache = seedCache;
        seedIdentifierPromise = readSeed().catch((error: unknown) => {
          cache.delete(seedKey);
          throw error;
        });
      }
      seedCache.set(seedKey, seedIdentifierPromise);
    }
    const seedIdentifier = await seedIdentifierPromise;
    recordDerivedLegacyHints(descriptor, {
      seedIdentifier,
      publicKey: useAddressAsSeed ? derivedAddress : derivedPublicKey,
      address: derivedAddress,
    });
  };
}
