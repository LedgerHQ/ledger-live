import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { AccountReceive } from "@domain/entity-account-receive";
import type { AccountStatus } from "@domain/entity-account-status";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { PartialFeatures } from "@shared/feature-flags";

export type CoinUIReceiveNoticeId =
  | "utxo"
  | "taproot"
  | "dashStaking"
  | "tronInactiveAccount"
  | "tezosDelegation"
  | "zcashPrivateNotEnabled"
  | "hederaTokenAssociation"
  | "xrpAddToken";

/** What a coin family adds to the receive address screen, on top of the account data kinds. */
export type CoinUIReceiveConfig = Readonly<{
  /** `false` sends the account to the legacy receive flow. */
  isSupported: boolean;
  notices: readonly CoinUIReceiveNoticeId[];
  /** Device models whose app cannot verify an address of this family. */
  unsupportedDeviceModelIds?: readonly DeviceModelId[];
  /** How the family activates an asset before receiving it, when the screen shows that gate. */
  activationMethod?: "association";
}>;

/** What a family reads to build its receive config. */
export type CoinUIReceiveConfigInput = Readonly<{
  asset: Pick<CryptoOrTokenCurrency, "id" | "type">;
  featureFlags: PartialFeatures;
  /** The account's `receive` data, absent until it is read. */
  receive?: AccountReceive;
  /** The account's `accountStatus` data, absent until it is read. */
  accountStatus?: AccountStatus;
}>;

export type CoinUIReceive = {
  /** Only what differs from the defaults; same fields as `@features/flow-receive`'s `GetReceiveFamilyConfig`, without `legacyAccount`. */
  addressConfig?: (input: CoinUIReceiveConfigInput) => Partial<CoinUIReceiveConfig>;
};
