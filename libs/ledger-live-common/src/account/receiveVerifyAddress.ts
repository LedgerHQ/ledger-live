import invariant from "invariant";
import type { Account } from "@ledgerhq/types-live";
import type { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import type { ReceiveVerification } from "@domain/entity-account-receive";
import { fromDescriptorPath } from "@domain/entity-derivation-path";
import { loadAccountModuleForFamily } from "../coin-modules/registry";

export type DeviceShownVerification = Extract<
  ReceiveVerification,
  { type: "address" | "shieldedAddress" }
>;

/**
 * The `getAddress` call showing the verified address on the device; none for a type it cannot show.
 * The device derives a shielded address from the account's transparent path and shows both.
 */
export function toReceiveVerifyAddressOptions(
  account: Account,
  verification: DeviceShownVerification,
): Promise<GetAddressOptions>;
export function toReceiveVerifyAddressOptions(
  account: Account,
  verification: ReceiveVerification,
): Promise<GetAddressOptions | undefined>;
export async function toReceiveVerifyAddressOptions(
  account: Account,
  verification: ReceiveVerification,
): Promise<GetAddressOptions | undefined> {
  if (verification.type !== "address" && verification.type !== "shieldedAddress") return undefined;
  const accountModule = await loadAccountModuleForFamily(account.currency.family);
  if (verification.type === "shieldedAddress") {
    const shieldedParams = accountModule?.injectShieldedGetAddressParams?.(account);
    invariant(shieldedParams, `${account.currency.family} cannot show a shielded address`);
    return {
      ...shieldedParams,
      currency: account.currency,
      derivationMode: account.derivationMode,
      path: account.freshAddressPath,
      verify: true,
    };
  }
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
 * address cannot pass for it. A shielded address has no silent derivation, so the check keeps the
 * account's transparent address, which the device shows next to it.
 */
export function toReceiveVerifyAccount(
  account: Account,
  verification: DeviceShownVerification,
): Account {
  if (verification.type === "shieldedAddress") return account;
  return {
    ...account,
    freshAddress: verification.address,
    freshAddressPath: fromDescriptorPath(verification.path),
    seedIdentifier: verification.address,
  };
}
