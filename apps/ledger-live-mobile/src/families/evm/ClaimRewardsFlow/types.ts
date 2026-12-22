import type { StakingValidatorItem } from "@ledgerhq/live-common/families/evm/staking/types";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { TransactionStatus } from "@ledgerhq/live-common/families/evm/types";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import BigNumber from "bignumber.js";
import { ScreenName } from "~/const";

export type EvmClaimRewardsFlowParamList = {
  [ScreenName.EvmClaimRewardsValidator]: {
    accountId: AnyAccountId;
  };
  [ScreenName.EvmClaimRewardsClaim]: {
    accountId: AnyAccountId;
    parentId?: AccountId | null;
    validator: StakingValidatorItem;
    value: BigNumber;
  };
  [ScreenName.EvmClaimRewardsSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId | null;
    transaction: Transaction;
    status: TransactionStatus;
    validator?: StakingValidatorItem;
    value?: BigNumber;
  };
  [ScreenName.EvmClaimRewardsConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId | null;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
  };
  [ScreenName.EvmClaimRewardsValidationError]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    error: Error;
  };
  [ScreenName.EvmClaimRewardsValidationSuccess]: {
    accountId: AnyAccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
};
