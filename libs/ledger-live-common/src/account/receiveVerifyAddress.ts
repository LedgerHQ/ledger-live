import type { AccountEntry, AccountId } from "@domain/entity-account";
import { findCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { FlowName } from "../device-action/utils";
import type { BuildEnsureAppReadyInputParams } from "../device/use-cases/ensureAppReady/buildEnsureAppReadyInput";
import type { Account } from "@ledgerhq/types-live";
import type { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import type { ReceiveVerification } from "@domain/entity-account-receive";
import { fromDescriptorPath } from "@domain/entity-derivation";
import { getReceiveCapabilities, loadAccountModuleForFamily } from "../coin-modules/registry";

type ReceiveDeviceAccount =
  | Account
  | { currency: CryptoCurrency; type: "descriptor"; deviceAddress: (address: string) => string };

export function resolveReceiveDeviceAccount(
  entry: AccountEntry | undefined,
  findAccount: (id: AccountId) => Account | undefined,
): ReceiveDeviceAccount | undefined {
  if (!entry) return undefined;
  const { descriptor, legacyId } = entry;
  if (descriptor.purpose === "account" && descriptor.type === "address") {
    const currency = findCryptoCurrencyById(descriptor.network);
    const deviceAddress = currency && getReceiveCapabilities(currency.family)?.deviceAddress;
    if (currency && deviceAddress) return { type: "descriptor", currency, deviceAddress };
  }
  return legacyId && findAccount(legacyId);
}

/** The `getAddress` call showing an `address` verification on the device; none for any other type. */
export function toReceiveVerifyAddressOptions(
  account: ReceiveDeviceAccount,
  verification: Extract<ReceiveVerification, { type: "address" }>,
): Promise<GetAddressOptions>;
export function toReceiveVerifyAddressOptions(
  account: ReceiveDeviceAccount,
  verification: ReceiveVerification,
): Promise<GetAddressOptions | undefined>;
export async function toReceiveVerifyAddressOptions(
  account: ReceiveDeviceAccount,
  verification: ReceiveVerification,
): Promise<GetAddressOptions | undefined> {
  if (verification.type !== "address") return undefined;
  if (account.type === "descriptor") {
    return {
      currency: account.currency,
      derivationMode: "",
      path: fromDescriptorPath(verification.path),
      verify: true,
    };
  }
  const accountModule = await loadAccountModuleForFamily(account.currency.family);
  return {
    ...accountModule?.injectGetAddressParams?.(account),
    currency: account.currency,
    derivationMode: account.derivationMode,
    path: fromDescriptorPath(verification.path),
    verify: true,
  };
}

/**
 * The account the device initialization checks before the address is shown: its silent derivation
 * must give the address the screen shows, at its path, or the executor reports the wrong device.
 * The check also accepts `seedIdentifier`: it takes the address shown too, so the account's first
 * address cannot pass for it.
 */
export function toReceiveVerifyAccount(
  account: Account,
  verification: Extract<ReceiveVerification, { type: "address" }>,
): Account {
  return {
    ...account,
    freshAddress: verification.address,
    freshAddressPath: fromDescriptorPath(verification.path),
    seedIdentifier: verification.address,
  };
}

export function toReceiveVerifyInitializationParams(
  account: ReceiveDeviceAccount,
  verification: Extract<ReceiveVerification, { type: "address" }>,
  tokenCurrency?: TokenCurrency,
): BuildEnsureAppReadyInputParams {
  if (account.type === "descriptor") {
    return {
      appRequest: { currency: account.currency, tokenCurrency },
      addressToVerify: {
        path: fromDescriptorPath(verification.path),
        address: account.deviceAddress(verification.address),
        accountName: account.currency.name,
      },
      flow: FlowName.receive,
    };
  }
  return {
    appRequest: { account: toReceiveVerifyAccount(account, verification), tokenCurrency },
    flow: FlowName.receive,
  };
}
