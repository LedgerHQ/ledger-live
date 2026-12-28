import { accountsSlice, type AccountsState, type AccountUUID } from "@domain/entity-account";
import {
  selectAccountDisplayNameByUUID,
  type AccountNamesState,
} from "@domain/entity-account-name";
import {
  selectAccountReceive,
  type AccountReceive,
  type ReceiveVerification,
  type WithAccountReceives,
} from "@domain/entity-account-receive";
import { findCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { fromDescriptorPath } from "@domain/entity-derivation-path";
import type { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import invariant from "invariant";
import { getReceiveCapabilities, loadAccountModuleForFamily } from "../coin-modules/registry";
import { FlowName } from "../device-action/utils";
import type { BuildEnsureAppReadyInputParams } from "../device/use-cases/ensureAppReady/buildEnsureAppReadyInput";

export type DeviceShownVerification = Extract<
  ReceiveVerification,
  { type: "address" | "shieldedAddress" }
>;
type ReceiveDeviceAccount = {
  currency: CryptoCurrency;
  accountName: string;
  receive?: AccountReceive;
};

const { selectAccountEntry } = accountsSlice.getSelectors();

export function selectReceiveDeviceAccount(
  state: WithAccountReceives & {
    accountEntries: AccountsState;
    wallet: { accountNames: AccountNamesState };
  },
  accountUUID: AccountUUID,
): ReceiveDeviceAccount | undefined {
  const entry = selectAccountEntry(state.accountEntries, accountUUID);
  const currency = entry && findCryptoCurrencyById(entry.descriptor.network);
  if (!currency) return undefined;
  return {
    currency,
    accountName:
      selectAccountDisplayNameByUUID(
        state.wallet.accountNames,
        state.accountEntries,
        accountUUID,
      ) ?? currency.name,
    receive: selectAccountReceive(state, accountUUID),
  };
}

function silentVerification(
  receive: AccountReceive | undefined,
  verification: DeviceShownVerification,
): Extract<ReceiveVerification, { type: "address" }> {
  if (verification.type === "address") return verification;
  const shielded = receive?.shielded?.verification;
  invariant(
    shielded?.type === "shieldedAddress" &&
      shielded.address === verification.address &&
      shielded.path === verification.path,
    "The selected shielded address must match the receive data",
  );
  const transparent = receive?.verification;
  invariant(
    transparent?.type === "address",
    "Missing transparent verification for the shielded address",
  );
  return transparent;
}

export function toReceiveVerifyAddressOptions(
  account: ReceiveDeviceAccount,
  verification: DeviceShownVerification,
): Promise<GetAddressOptions>;
export function toReceiveVerifyAddressOptions(
  account: ReceiveDeviceAccount,
  verification: ReceiveVerification,
): Promise<GetAddressOptions | undefined>;
export async function toReceiveVerifyAddressOptions(
  { currency, receive }: ReceiveDeviceAccount,
  verification: ReceiveVerification,
): Promise<GetAddressOptions | undefined> {
  if (verification.type !== "address" && verification.type !== "shieldedAddress") return undefined;
  const accountModule = await loadAccountModuleForFamily(currency.family);
  const params =
    verification.type === "shieldedAddress"
      ? accountModule?.injectShieldedGetAddressParams?.({ currency })
      : accountModule?.injectGetAddressParams?.({ currency });
  invariant(
    verification.type !== "shieldedAddress" || params,
    `${currency.family} cannot show a shielded address`,
  );
  return {
    ...params,
    currency,
    path: fromDescriptorPath(silentVerification(receive, verification).path),
    verify: true,
  };
}

export async function toReceiveVerifyInitializationParams(
  { currency, accountName, receive }: ReceiveDeviceAccount,
  verification: DeviceShownVerification,
  tokenCurrency?: TokenCurrency,
): Promise<BuildEnsureAppReadyInputParams> {
  const identity = silentVerification(receive, verification);
  const normalize = getReceiveCapabilities(currency.family)?.deviceAddress;
  const accountModule = await loadAccountModuleForFamily(currency.family);
  return {
    appRequest: { currency, tokenCurrency },
    addressToVerify: {
      address: normalize ? normalize(identity.address) : identity.address,
      path: fromDescriptorPath(identity.path),
      accountName,
      getAddressParams: accountModule?.injectGetAddressParams?.({ currency }),
    },
    flow: FlowName.receive,
  };
}
