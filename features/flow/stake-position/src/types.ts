import type { LooseAccountId, LooseWalletApiAccountId } from "@domain/entity-account";
import type { FormattedValue } from "@ledgerhq/lumen-ui-react";
import type { EarnInterestType, EarnPosition } from "@domain/entity-earn-position";

export type StakePositionOrigin = "earn" | "account";

export type StakePositionState = "active" | "activating" | "deactivating" | "inactive";

export type StakePositionExitAction = "deactivate" | "withdraw";

export type StakePositionAction = StakePositionExitAction | "earnMore";

/** What the caller wants to do with the position: it opens the confirmation of that exit. */
export type StakePositionIntent = "deactivate" | "withdraw";

/** The intents a host receives over the Wallet API: Earn only asks for a withdrawal. */
export type StakePositionHostIntent = Extract<StakePositionIntent, "withdraw">;

export type StakePositionOpenParams = Readonly<{
  accountId: LooseWalletApiAccountId;
  positionId: string;
  intent?: StakePositionHostIntent;
}>;

export type StakePositionOpenResult = Readonly<{
  action: StakePositionAction | null;
  reason?: "unavailable";
}>;

export type StakePositionSnapshot = Readonly<{
  state: StakePositionState;
  amount: bigint;
  withdrawableAmount: bigint;
  canStake: boolean;
  canWithdraw: boolean;
}>;

export type StakePositionChainNotice = "missingAuthority";

export type StakePositionNotice = StakePositionChainNotice | "updating";

export type StakePositionChainExit = Readonly<{
  state: StakePositionState;
  action: StakePositionExitAction | null;
  notice: StakePositionChainNotice | null;
  isPending: boolean;
}>;

export type StakePositionHeading =
  | Readonly<{ kind: "details" }>
  | Readonly<{ kind: "confirm"; action: StakePositionExitAction }>
  | Readonly<{ kind: "result"; outcome: "success" | "failure" }>;

export type StakePositionAmount = Readonly<{
  crypto: string;
  fiat?: string;
}>;

export type StakePositionRate = Readonly<{
  value: string;
  type: EarnInterestType;
}>;

export type StakePositionApyAppearance = "success" | "gray";

export type StakePositionRewardsHeadline = Readonly<{
  value: number;
  formatter: (value: number) => FormattedValue;
  hidden: boolean;
}>;

export type StakePositionFormatter = Readonly<{
  amount: (baseUnits: string) => StakePositionAmount;
  rewardsHeadline: (baseUnits: string) => StakePositionRewardsHeadline | undefined;
  percent: (fraction: number) => string;
}>;

export type StakePositionPhase = "open" | "signing" | "committed" | "settled";

export type StakePositionRequestInput = Readonly<{
  accountId: LooseAccountId;
  positionId: string;
  intent?: StakePositionIntent;
}>;

export type ShownStakePositionRequest = StakePositionRequestInput &
  Readonly<{ id: number; origin: StakePositionOrigin }>;

export type ShownStakePosition = Readonly<{
  request: ShownStakePositionRequest | null;
  phase: StakePositionPhase | "closed";
}>;

export type ReadyStakePositionData = Readonly<{
  kind: "ready";
  position: EarnPosition;
  status: StakePositionState;
  isStale: boolean;
  isPolling: boolean;
}>;

export type StakePositionData =
  | Readonly<{ kind: "loading" }>
  | Readonly<{ kind: "notFound" }>
  | Readonly<{ kind: "error"; retry: () => void }>
  | Readonly<{ kind: "unavailable" }>
  | ReadyStakePositionData;

export type StakePositionTransaction = Readonly<{
  ownerAddress: string;
  positionId: string;
  action: StakePositionExitAction;
}>;
