import type { AccountReceive } from "@domain/entity-account-receive";
import {
  receiveGate,
  type AccountGateStatus,
  type AssetStatus,
} from "@domain/entity-account-status";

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
 * The screen state, from the account's `receive` and `accountGate` and the asset's
 * `assetStatus`. Onboarding wins, and an error waits for every read in flight: an account to
 * onboard has no address yet, and its `receive` read may fail before `accountGate` answers.
 * Stored data shows right away. On `error`, the first failed kind's error, `receive` first.
 */
export function toReceiveScreenState({
  receive,
  accountGate,
  assetStatus,
}: Readonly<{
  receive: ReceiveKindRead<AccountReceive>;
  accountGate: ReceiveKindRead<AccountGateStatus>;
  assetStatus: ReceiveKindRead<AssetStatus>;
}>): ReceiveScreenState {
  if (accountGate.data?.gate?.type === "onboarding") return { type: "onboardingRequired" };
  const reads = [receive, accountGate, assetStatus];
  const failed = reads.find(read => read.error !== undefined);
  if (failed) {
    return reads.some(read => read.pending) ? LOADING : { type: "error", error: failed.error };
  }
  if (!accountGate.data || !assetStatus.data) return LOADING;

  const gate = receiveGate(accountGate.data, assetStatus.data);
  if (gate?.type === "activation") return { type: "activationRequired" };
  return receive.data ? { type: "ready", receive: receive.data } : LOADING;
}
