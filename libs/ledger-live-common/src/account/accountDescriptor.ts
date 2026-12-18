import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { z } from "zod";
import { AccountDescriptorSchema, type AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountContext } from "@domain/entity-account-context";
import type { CompositeAccountKey } from "../coin-modules/types";
import { CryptoCurrencyIdSchema, type CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Account, DerivationMode } from "@ledgerhq/types-live";
import {
  asDerivationMode,
  derivationModeSupportsIndex,
  getDerivationModesForCurrency,
  getDerivationModeStartsAt,
  getDerivationScheme,
  runAccountDerivationScheme,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { decodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import {
  currencyIdFromNetwork,
  AddressSchema,
  type Address,
  networkFromCurrencyId,
} from "@domain/entity-network";
import { fromDescriptorPath, toDescriptorPath } from "@domain/entity-derivation-path";
import {
  getAccountDescriptorType,
  getCompositeAccountKey,
  getLegacyAccountContext,
  hasAccountReceive,
  isCoinModuleRegistered,
  loadAddressFromKeyForFamily,
} from "../coin-modules/registry";

/** Families keyed on their public key: their address cannot give back what reading the account needs. */
const PUBLIC_KEY_FAMILIES = new Set([
  "aptos",
  "canton",
  "concordium",
  "internet_computer",
  "stacks",
  "ton",
]);

/** The fields of a legacy `Account` that a descriptor can express. */
export type LegacyAccountIdentity = Pick<Account, "id" | "derivationMode" | "index" | "xpub"> & {
  currency: Pick<Account["currency"], "id">;
  freshAddress: string;
  /** Hedera keeps its device public key here, which its descriptor key holds beside the account id. */
  seedIdentifier?: string;
  /** Canton keeps its public key here: its legacy id holds the party id. */
  cantonResources?: { publicKey?: string };
};

export type LegacyAccountFields = {
  currencyId: string;
  derivationMode: DerivationMode;
  index: number;
  xpub?: string;
  freshAddress?: string;
  /** The last field of the legacy id: the account context a family keeps there (Aleo: the view key). */
  customData?: string;
  /** The key of a family keyed on its public key, in place of `freshAddress`: see `addressFromKey`. */
  publicKey?: string;
  /** The seed identifier of a family whose descriptor key holds it beside the address (Hedera: the device public key). */
  seedIdentifier?: string;
};

export class UnsupportedDescriptorPathError extends Error {
  override name = "UnsupportedDescriptorPathError";
}

export class MissingAccountXpubError extends Error {
  override name = "MissingAccountXpubError";
}

export class MissingAccountPublicKeyError extends Error {
  override name = "MissingAccountPublicKeyError";
}

/** A descriptor key that is not what its family is keyed on, as a public-key family's key written as an address. */
export class InvalidAccountKeyError extends Error {
  override name = "InvalidAccountKeyError";
}

const HEX_PUBLIC_KEY = /^([0-9a-f]{2})+$/i;

function assertPublicKey(key: string, currencyId: string): void {
  if (!HEX_PUBLIC_KEY.test(key)) {
    throw new InvalidAccountKeyError(`${currencyId} accounts are keyed on a hex public key`);
  }
}

/** The public key of the account, lowercase hex: its legacy id holds it, or an address, then `xpub` keeps it (Aptos). */
function publicKeyOf(account: LegacyAccountIdentity, family: string, currencyId: string): string {
  const candidates =
    family === "canton"
      ? [account.cantonResources?.publicKey]
      : [decodeAccountId(account.id).xpubOrAddress, account.xpub];
  const key = candidates.find(candidate => candidate && HEX_PUBLIC_KEY.test(candidate));
  if (!key) {
    throw new MissingAccountPublicKeyError(
      `${currencyId} account has no public key to identify it`,
    );
  }
  return key.toLowerCase();
}

/** A public-key family whose address is not computed from its key, but looked up on chain or held as state (Concordium, Canton). */
export class UnsupportedAddressFromKeyError extends Error {
  override name = "UnsupportedAddressFromKeyError";
}

/** The address an account is read at: its key, or the address its family computes from its public key. */
export async function addressFromKey(currencyId: string, key: string): Promise<Address> {
  const family = getCryptoCurrencyById(currencyId).family;
  const compositeKey = getCompositeAccountKey(family);
  if (compositeKey)
    return AddressSchema.parse(compositeKeyParts(compositeKey, key, currencyId).freshAddress);
  if (!PUBLIC_KEY_FAMILIES.has(family)) return AddressSchema.parse(key);
  assertPublicKey(key, currencyId);
  const derive = await loadAddressFromKeyForFamily(family);
  if (!derive) {
    throw new UnsupportedAddressFromKeyError(`${currencyId} computes no address from its key`);
  }
  return AddressSchema.parse(derive(key));
}

/** Whether the descriptor key is the address the account receives on, which the device shows at the descriptor path. */
export function keyIsReceiveAddress({ type, network }: AccountDescriptor): boolean {
  if (type !== "address") return false;
  const family = getCryptoCurrencyById(currencyIdFromNetwork(network)).family;
  return (
    isCoinModuleRegistered(family) &&
    !getCompositeAccountKey(family) &&
    !PUBLIC_KEY_FAMILIES.has(family) &&
    !hasAccountReceive(family)
  );
}

function compositeKeyParts(
  compositeKey: CompositeAccountKey,
  key: string,
  currencyId: string,
): { freshAddress: string; seedIdentifier: string } {
  const parts = compositeKey.partsOf(key);
  if (!parts) {
    throw new InvalidAccountKeyError(
      `${currencyId} accounts are keyed on their address and public key`,
    );
  }
  return parts;
}

/** The key of a derived account's descriptor: its public key for a family keyed on it, else its address. */
export function keyOfDerivedAccount(
  currencyId: string,
  { address, publicKey }: { address: string; publicKey: string },
): string {
  if (!PUBLIC_KEY_FAMILIES.has(getCryptoCurrencyById(currencyId).family)) return address;
  assertPublicKey(publicKey, currencyId);
  return publicKey.toLowerCase();
}

const stripHardened = (segment: string) => (segment.endsWith("'") ? segment.slice(0, -1) : segment);

/** Account index of `path` if it follows `scheme` (only a utxo path may stop before `<node>/<address>`), else null. */
function matchSchemeToPath(
  scheme: string,
  coinType: number,
  path: string,
  allowTruncated: boolean,
): number | null {
  const schemeSegments = scheme.split("/");
  const pathSegments = path.split("/");
  if (pathSegments.length > schemeSegments.length) return null;

  let accountIndex = 0;
  for (const [i, s] of schemeSegments.entries()) {
    const p = pathSegments[i];
    const base = stripHardened(s);
    if (p === undefined) {
      if (!allowTruncated || (base !== "<node>" && base !== "<address>")) return null;
      continue;
    }
    if (s.endsWith("'") !== p.endsWith("'")) return null;
    if (base === "<coin_type>") {
      if (Number.parseInt(stripHardened(p), 10) !== coinType) return null;
    } else if (base === "<account>") {
      accountIndex = Number.parseInt(stripHardened(p), 10);
    } else if (base !== "<node>" && base !== "<address>" && s !== p) {
      return null;
    }
  }
  return accountIndex;
}

export function fromLegacyAccount(account: LegacyAccountIdentity): AccountDescriptor {
  return AccountDescriptorSchema.parse(buildDescriptor(account));
}

function descriptorKeyOf(
  account: LegacyAccountIdentity,
  family: string,
  currencyId: string,
): string {
  const compositeKey = getCompositeAccountKey(family);
  if (compositeKey) {
    const key = compositeKey.keyOf(account);
    if (!key) {
      throw new MissingAccountPublicKeyError(
        `${currencyId} account has no public key to identify it`,
      );
    }
    return key;
  }
  return PUBLIC_KEY_FAMILIES.has(family)
    ? publicKeyOf(account, family, currencyId)
    : account.freshAddress;
}

function buildDescriptor(account: LegacyAccountIdentity): z.input<typeof AccountDescriptorSchema> {
  const currency = getCryptoCurrencyById(account.currency.id);
  const network = networkFromCurrencyId(CryptoCurrencyIdSchema.parse(account.currency.id));
  const derivationMode = asDerivationMode(account.derivationMode);
  const scheme = getDerivationScheme({ derivationMode, currency });
  const family = currency.family;

  if (getAccountDescriptorType(family) === "utxo") {
    if (!account.xpub) {
      throw new MissingAccountXpubError(`${currency.id} account has no xpub to identify it`);
    }
    return {
      purpose: "account",
      version: "2",
      type: "utxo",
      network,
      key: account.xpub,
      path: toDescriptorPath(
        runAccountDerivationScheme(scheme, currency, { account: account.index }),
      ),
    };
  }
  return {
    purpose: "account",
    version: "2",
    type: "address",
    network,
    key: descriptorKeyOf(account, family, currency.id),
    path: toDescriptorPath(
      runDerivationScheme(scheme, { coinType: currency.coinType }, { account: account.index }),
    ),
  };
}

function legacyKeyFields(
  descriptor: AccountDescriptor,
  family: string,
  currencyId: string,
): Pick<LegacyAccountFields, "xpub" | "freshAddress" | "publicKey" | "seedIdentifier"> {
  if (descriptor.type === "utxo") return { xpub: descriptor.key };
  const compositeKey = getCompositeAccountKey(family);
  if (compositeKey) return compositeKeyParts(compositeKey, descriptor.key, currencyId);
  if (PUBLIC_KEY_FAMILIES.has(family)) return { publicKey: descriptor.key };
  return { freshAddress: descriptor.key };
}

/**
 * The derivation mode and account index a path (`84'/0'/0'`) follows, the first mode of the currency
 * that matches. An account-level path matches when `accountLevel` is set (an extended key's).
 */
export function derivationOfPath(
  currency: CryptoCurrency,
  path: string,
  accountLevel: boolean,
): { derivationMode: DerivationMode; index: number } | undefined {
  for (const derivationMode of getDerivationModesForCurrency(currency)) {
    const scheme = getDerivationScheme({ derivationMode, currency });
    const index = matchSchemeToPath(scheme, currency.coinType, path, accountLevel);
    if (index === null || !derivationModeSupportsIndex(derivationMode, index)) continue;
    if (index < getDerivationModeStartsAt(derivationMode)) continue;
    return { derivationMode, index };
  }
  return undefined;
}

/** Lossy for address descriptors: the path is account-level, so `freshAddressPath` is not restored until the next sync. A public-key family gets its key, not its address. */
export function toLegacyAccount(
  input: AccountDescriptor,
  context?: AccountContext,
): LegacyAccountFields {
  const descriptor = AccountDescriptorSchema.parse(input);
  const currencyId = currencyIdFromNetwork(descriptor.network);
  const currency = getCryptoCurrencyById(currencyId);
  const family = currency.family;
  const expectedType = getAccountDescriptorType(family);
  if (descriptor.type !== expectedType) {
    throw new UnsupportedDescriptorPathError(
      `${currencyId} accounts use ${expectedType} descriptors, got ${descriptor.type}`,
    );
  }
  const customData = context && getLegacyAccountContext(family)?.toCustomData(context);
  if (PUBLIC_KEY_FAMILIES.has(family)) assertPublicKey(descriptor.key, currencyId);
  const derivation = derivationOfPath(
    currency,
    fromDescriptorPath(descriptor.path),
    descriptor.type === "utxo",
  );
  if (derivation) {
    const fields: LegacyAccountFields = {
      currencyId,
      ...derivation,
      ...legacyKeyFields(descriptor, family, currencyId),
    };
    return customData ? { ...fields, customData } : fields;
  }
  throw new UnsupportedDescriptorPathError(
    `No derivation mode of ${currencyId} matches path "${descriptor.path}"`,
  );
}

const REDACTED = "[redacted]";

/** Fields of a legacy account id before its custom data: type, version, currency, address, derivation mode. */
const LEGACY_ID_FIELDS = 5;

/** The legacy account id with its custom data hidden (Aleo: the view key), for display only. */
export function redactAccountId(accountId: string): string {
  const fields = accountId.split(":");
  if (fields.length <= LEGACY_ID_FIELDS) return accountId;
  // Custom data may hold an unescaped "+": a token suffix after it cannot be told apart, so it goes too.
  return [...fields.slice(0, LEGACY_ID_FIELDS), REDACTED].join(":");
}

/** The context a legacy account keeps in its id (Aleo: the view key), for its family to read back. */
export function accountContextOf(
  account: Pick<LegacyAccountIdentity, "id" | "currency">,
): AccountContext | undefined {
  const legacyAccountContext = getLegacyAccountContext(
    getCryptoCurrencyById(account.currency.id).family,
  );
  if (!legacyAccountContext) return undefined;
  const { customData } = decodeAccountId(account.id);
  return customData ? legacyAccountContext.fromCustomData(customData) : undefined;
}
