import type { AccountReceive } from "@domain/entity-account-receive";
import { receiveGate, type AccountStatus, type AssetStatus } from "@domain/entity-account-status";

/** What the address screen shows, from the account data kinds it reads. */
export type ReceiveScreenState =
  | Readonly<{ type: "loading" }>
  | Readonly<{ type: "ready"; receive: AccountReceive }>
  /** The account must first register on its network (Canton, Concordium). */
  | Readonly<{ type: "onboardingRequired" }>
  /** The token must first be activated on the account (Hedera, Algorand, Stellar, XRP). */
  | Readonly<{ type: "activationRequired" }>
  | Readonly<{ type: "error"; error: unknown }>;

/**
 * One kind as the screen reads it: `pending` while a read is in flight, stored data or not; `error`
 * when its read failed with nothing stored.
 */
export type ReceiveKindRead<T> = Readonly<{
  data: T | undefined;
  pending: boolean;
  error: unknown;
}>;

const LOADING: ReceiveScreenState = { type: "loading" };

/**
 * The screen state, from the account's `receive` and `accountStatus` and the asset's
 * `assetStatus`. The address shows without waiting for `accountStatus`: only an account to onboard
 * has a gate there, and it has no address yet, so a failed `accountStatus` read does not hide an
 * address. Onboarding wins, and an error waits for every read in flight, as its `receive` read may
 * fail before `accountStatus` answers. Stored data shows right away. On `error`, the first failed
 * kind's error, `receive` first.
 */
export function toReceiveScreenState({
  receive,
  accountStatus,
  assetStatus,
}: Readonly<{
  receive: ReceiveKindRead<AccountReceive>;
  accountStatus: ReceiveKindRead<AccountStatus>;
  assetStatus: ReceiveKindRead<AssetStatus>;
}>): ReceiveScreenState {
  if (accountStatus.data?.gate?.type === "onboarding") return { type: "onboardingRequired" };
  const reads =
    receive.data && assetStatus.data
      ? [receive, assetStatus]
      : [receive, accountStatus, assetStatus];
  const failed = reads.find(read => read.error !== undefined);
  if (failed) {
    return reads.some(read => read.pending) ? LOADING : { type: "error", error: failed.error };
  }
  if (!assetStatus.data) return LOADING;

  const gate = accountStatus.data
    ? receiveGate(accountStatus.data, assetStatus.data)
    : assetStatus.data.gate;
  if (gate?.type === "activation") return { type: "activationRequired" };
  return receive.data ? { type: "ready", receive: receive.data } : LOADING;
}
